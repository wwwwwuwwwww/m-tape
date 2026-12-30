import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { LibraryStore } from './store';
import { loadLyricsForTrack } from './lyrics';
import { getWaveformPeaks } from './waveform';
import { FFMPEG_BIN } from './ffmpeg';

const MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg; codecs=opus',
  '.webm': 'audio/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const transcodeInFlight = new Map<string, Promise<string>>();

function transcodeToFlac(inputPath: string, outPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const tmpPath = `${outPath}.${process.pid}.tmp.flac`;
    const proc = spawn(
      FFMPEG_BIN,
      ['-v', 'error', '-y', '-i', inputPath, '-vn', '-c:a', 'flac', '-compression_level', '2', tmpPath],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    );
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.on('close', (code) => {
      if (code === 0 && fs.existsSync(tmpPath) && fs.statSync(tmpPath).size > 0) {
        fs.renameSync(tmpPath, outPath);
        resolve(outPath);
        return;
      }
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // ignore
      }
      // Fallback to high quality MP3 if FLAC fails (e.g. exotic sample format)
      const mp3Path = outPath.replace(/\.flac$/, '.mp3');
      const mp3Tmp = `${mp3Path}.${process.pid}.tmp.mp3`;
      const fallback = spawn(
        FFMPEG_BIN,
        ['-v', 'error', '-y', '-i', inputPath, '-vn', '-c:a', 'libmp3lame', '-b:a', '320k', mp3Tmp],
        { stdio: ['ignore', 'ignore', 'pipe'] }
      );
      fallback.on('close', (fbCode) => {
        if (fbCode === 0 && fs.existsSync(mp3Tmp) && fs.statSync(mp3Tmp).size > 0) {
          fs.renameSync(mp3Tmp, mp3Path);
          resolve(mp3Path);
        } else {
          try {
            if (fs.existsSync(mp3Tmp)) fs.unlinkSync(mp3Tmp);
          } catch {
            // ignore
          }
          reject(new Error(`FFmpeg transcode failed: ${stderr || code}`));
        }
      });
      fallback.on('error', reject);
    });
    proc.on('error', reject);
  });
}

export async function ensureTranscodedFile(store: LibraryStore, trackId: string, inputPath: string): Promise<string> {
  const flacOut = path.join(store.transcodeDir, `${trackId}.flac`);
  if (fs.existsSync(flacOut) && fs.statSync(flacOut).size > 0) return flacOut;
  const mp3Out = path.join(store.transcodeDir, `${trackId}.mp3`);
  if (fs.existsSync(mp3Out) && fs.statSync(mp3Out).size > 0) return mp3Out;

  const existing = transcodeInFlight.get(trackId);
  if (existing) return existing;

  const job = transcodeToFlac(inputPath, flacOut).finally(() => {
    transcodeInFlight.delete(trackId);
  });
  transcodeInFlight.set(trackId, job);
  return job;
}

function setCorsHeaders(res: http.ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
}

function streamFileWithRange(req: http.IncomingMessage, res: http.ServerResponse, filePath: string, contentType: string) {
  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.writeHead(404);
    res.end('File not found');
    return;
  }

  const total = stat.size;
  const range = req.headers.range;

  res.setHeader('Content-Type', contentType);
  res.setHeader('Accept-Ranges', 'bytes');

  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
    if (start >= total || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': end - start + 1,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Length': total });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function proxyRemoteStream(
  targetUrl: string,
  clientReq: http.IncomingMessage,
  clientRes: http.ServerResponse,
  hops = 0
) {
  if (hops > 6) {
    clientRes.writeHead(502);
    clientRes.end('Too many redirects');
    return;
  }
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    clientRes.writeHead(400);
    clientRes.end('Invalid URL');
    return;
  }
  const mod = parsed.protocol === 'https:' ? https : http;
  const headers: Record<string, string> = {
    'User-Agent': 'm-tape/2.0',
    Accept: '*/*',
  };
  if (clientReq.headers.range) headers.Range = String(clientReq.headers.range);

  const upstream = mod.get(targetUrl, { headers }, (upRes) => {
    const code = upRes.statusCode ?? 200;
    if (code >= 300 && code < 400 && upRes.headers.location) {
      const nextUrl = new URL(upRes.headers.location, targetUrl).toString();
      upRes.resume();
      proxyRemoteStream(nextUrl, clientReq, clientRes, hops + 1);
      return;
    }
    const outHeaders: Record<string, string> = {
      'Content-Type': upRes.headers['content-type'] || 'audio/mpeg',
    };
    if (upRes.headers['content-length']) outHeaders['Content-Length'] = upRes.headers['content-length'];
    if (upRes.headers['content-range']) outHeaders['Content-Range'] = upRes.headers['content-range'];
    if (upRes.headers['accept-ranges']) outHeaders['Accept-Ranges'] = upRes.headers['accept-ranges'];
    clientRes.writeHead(code, outHeaders);
    upRes.pipe(clientRes);
    clientReq.on('close', () => upstream.destroy());
  });
  upstream.on('error', () => {
    if (!clientRes.headersSent) {
      clientRes.writeHead(502);
      clientRes.end('Stream unavailable');
    } else {
      clientRes.end();
    }
  });
}

export function startMediaServer(store: LibraryStore): Promise<{ server: http.Server; url: string; port: number }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      setCorsHeaders(res);
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const rawUrl = req.url ?? '/';
      const pathname = decodeURIComponent(rawUrl.split('?')[0]);

      try {
        if (pathname.startsWith('/audio/')) {
          const trackId = pathname.slice('/audio/'.length);
          const track = store.getTrackById(trackId);
          if (!track || !fs.existsSync(track.path)) {
            if (pathname === '/radio-proxy' || pathname === '/stream-proxy') {
          const parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
          const target = parsedUrl.searchParams.get('url') ?? '';
          if (!target || !/^https?:\/\//i.test(target)) {
            res.writeHead(400);
            res.end('Missing or invalid stream URL');
            return;
          }
          proxyRemoteStream(target, req, res);
          return;
        }

        res.writeHead(404);
            res.end('Track not found');
            return;
          }

          let servePath = track.path;
          let mime = track.actualMime ?? MIME_MAP[track.ext.toLowerCase()] ?? 'application/octet-stream';
          if (track.needsTranscode) {
            servePath = await ensureTranscodedFile(store, track.id, track.path);
            const transExt = path.extname(servePath).toLowerCase();
            mime = MIME_MAP[transExt] ?? 'application/octet-stream';
          }
          streamFileWithRange(req, res, servePath, mime);
          return;
        }

        if (pathname.startsWith('/cover/')) {
          const filename = path.basename(pathname.slice('/cover/'.length));
          const full = path.join(store.coversDir, filename);
          if (!fs.existsSync(full)) {
            if (pathname === '/radio-proxy' || pathname === '/stream-proxy') {
          const parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
          const target = parsedUrl.searchParams.get('url') ?? '';
          if (!target || !/^https?:\/\//i.test(target)) {
            res.writeHead(400);
            res.end('Missing or invalid stream URL');
            return;
          }
          proxyRemoteStream(target, req, res);
          return;
        }

        res.writeHead(404);
            res.end('Cover not found');
            return;
          }
          const ext = path.extname(filename).toLowerCase();
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          res.setHeader('Content-Type', MIME_MAP[ext] ?? 'image/jpeg');
          fs.createReadStream(full).pipe(res);
          return;
        }

        if (pathname.startsWith('/waveform/')) {
          const trackId = pathname.slice('/waveform/'.length);
          const track = store.getTrackById(trackId);
          if (!track || !fs.existsSync(track.path)) {
            if (pathname === '/radio-proxy' || pathname === '/stream-proxy') {
          const parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
          const target = parsedUrl.searchParams.get('url') ?? '';
          if (!target || !/^https?:\/\//i.test(target)) {
            res.writeHead(400);
            res.end('Missing or invalid stream URL');
            return;
          }
          proxyRemoteStream(target, req, res);
          return;
        }

        res.writeHead(404);
            res.end('Track not found');
            return;
          }
          const peaks = await getWaveformPeaks(store, track);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ peaks }));
          return;
        }

        if (pathname.startsWith('/lyrics/')) {
          const trackId = pathname.slice('/lyrics/'.length);
          const track = store.getTrackById(trackId);
          if (!track) {
            if (pathname === '/radio-proxy' || pathname === '/stream-proxy') {
          const parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
          const target = parsedUrl.searchParams.get('url') ?? '';
          if (!target || !/^https?:\/\//i.test(target)) {
            res.writeHead(400);
            res.end('Missing or invalid stream URL');
            return;
          }
          proxyRemoteStream(target, req, res);
          return;
        }

        res.writeHead(404);
            res.end('Track not found');
            return;
          }
          const payload = loadLyricsForTrack(store, track);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(payload));
          return;
        }

        if (pathname === '/radio-proxy' || pathname === '/stream-proxy') {
          const parsedUrl = new URL(rawUrl, 'http://127.0.0.1');
          const target = parsedUrl.searchParams.get('url') ?? '';
          if (!target || !/^https?:\/\//i.test(target)) {
            res.writeHead(400);
            res.end('Missing or invalid stream URL');
            return;
          }
          proxyRemoteStream(target, req, res);
          return;
        }

        res.writeHead(404);
        res.end('Not found');
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to obtain server port'));
        return;
      }
      resolve({ server, port: addr.port, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}
