import fs from 'node:fs';
import path from 'node:path';
import iconv from 'iconv-lite';
import type { LyricLine, LyricsPayload, LyricWord, Track } from '../shared/types';
import type { LibraryStore } from './store';

export function decodeLyricsBuffer(buf: Buffer): string {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8');
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return iconv.decode(buf.subarray(2), 'utf16le');
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return iconv.decode(buf.subarray(2), 'utf16be');
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return iconv.decode(buf, 'gb18030');
  }
}

export function readLyricsFile(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return decodeLyricsBuffer(buf);
}

const TIMESTAMP_RE = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
const OFFSET_RE = /\[offset:\s*([+-]?\d+)\s*\]/i;
const ENHANCED_WORD_RE = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>([^<]*)/g;

function parseTimeParts(minStr: string, secStr: string, fracStr?: string): number {
  const min = parseInt(minStr, 10);
  const sec = parseInt(secStr, 10);
  let frac = 0;
  if (fracStr) {
    if (fracStr.length === 1) frac = parseInt(fracStr, 10) / 10;
    else if (fracStr.length === 2) frac = parseInt(fracStr, 10) / 100;
    else frac = parseInt(fracStr.slice(0, 3), 10) / 1000;
  }
  return min * 60 + sec + frac;
}

export function parseLrc(raw: string, extraOffsetMs = 0): { synced: boolean; lines: LyricLine[] } {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');

  let lrcOffsetMs = 0;
  const parsed: Array<{ time: number; text: string; words?: LyricWord[] }> = [];
  const plainLines: string[] = [];

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const offsetMatch = trimmed.match(OFFSET_RE);
    if (offsetMatch) {
      lrcOffsetMs = parseInt(offsetMatch[1], 10) || 0;
      continue;
    }

    // Skip metadata tags like [ar:...], [ti:...], [al:...], [by:...]
    if (/^\[[a-zA-Z]+:.*\]$/.test(trimmed) && !TIMESTAMP_RE.test(trimmed)) {
      TIMESTAMP_RE.lastIndex = 0;
      continue;
    }
    TIMESTAMP_RE.lastIndex = 0;

    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = TIMESTAMP_RE.exec(trimmed)) !== null) {
      timestamps.push(parseTimeParts(match[1], match[2], match[3]));
    }

    if (timestamps.length === 0) {
      plainLines.push(trimmed);
      continue;
    }

    const contentRaw = trimmed.replace(TIMESTAMP_RE, '').trim();
    let words: LyricWord[] | undefined;
    let cleanText = contentRaw;

    if (/<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/.test(contentRaw)) {
      const wList: LyricWord[] = [];
      let wMatch: RegExpExecArray | null;
      ENHANCED_WORD_RE.lastIndex = 0;
      while ((wMatch = ENHANCED_WORD_RE.exec(contentRaw)) !== null) {
        wList.push({
          time: parseTimeParts(wMatch[1], wMatch[2], wMatch[3]),
          text: wMatch[4],
        });
      }
      if (wList.length > 0) {
        words = wList;
        cleanText = wList.map((w) => w.text).join('').trim();
      }
    }

    if (!cleanText) continue;

    for (const ts of timestamps) {
      parsed.push({
        time: Math.max(0, ts),
        text: cleanText,
        words,
      });
    }
  }

  if (parsed.length === 0) {
    return {
      synced: false,
      lines: plainLines.map((text, idx) => ({ time: idx, text })),
    };
  }

  // Sort by timestamp while preserving original order for identical timestamps
  parsed.sort((a, b) => a.time - b.time);

  // Merge bilingual lines sharing nearly identical timestamps (<= 50ms)
  const merged: LyricLine[] = [];
  for (const item of parsed) {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(prev.time - item.time) <= 0.05 && !prev.translation && prev.text !== item.text) {
      prev.translation = item.text;
    } else {
      merged.push({
        time: item.time,
        text: item.text,
        words: item.words,
      });
    }
  }

  // Note: actual offset is applied dynamically during rendering/sync, return raw offset metadata
  void lrcOffsetMs;
  void extraOffsetMs;

  return { synced: true, lines: merged };
}

export function loadLyricsForTrack(store: LibraryStore, track: Track): LyricsPayload {
  const offsetMs = store.get().lyricOffsets[track.id] ?? 0;

  // 1. Custom imported LRC bound to this track
  const custom = store.get().customLyrics[track.id];
  if (custom) {
    const { synced, lines } = parseLrc(custom, offsetMs);
    return { synced, lines, raw: custom, source: 'custom', offsetMs };
  }

  // 2. Sibling .lrc file
  const siblingLrc =
    track.lrcPath && fs.existsSync(track.lrcPath)
      ? track.lrcPath
      : path.join(track.dir, `${path.parse(track.filename).name}.lrc`);
  if (fs.existsSync(siblingLrc)) {
    try {
      const raw = readLyricsFile(siblingLrc);
      const { synced, lines } = parseLrc(raw, offsetMs);
      return { synced, lines, raw, source: 'lrc', offsetMs };
    } catch {
      // fall through
    }
  }

  // 3. Cached embedded lyrics
  const embeddedPath = path.join(store.lyricsCacheDir, `${track.id}.txt`);
  if (fs.existsSync(embeddedPath)) {
    try {
      const raw = fs.readFileSync(embeddedPath, 'utf8');
      if (raw.trim()) {
        const { synced, lines } = parseLrc(raw, offsetMs);
        return { synced, lines, raw, source: 'embedded', offsetMs };
      }
    } catch {
      // ignore
    }
  }

  return { synced: false, lines: [], raw: '', source: 'none', offsetMs };
}

function cleanTrackTitleForSearch(title: string): string {
  return title
    .replace(/\([^)]*(cover|live|remaster|version|edit|feat\.?[^)]*|official|audio)[^)]*\)/gi, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchOnlineLyricsFromLrclib(
  store: LibraryStore,
  track: Track
): Promise<{ ok: boolean; found: boolean; synced?: boolean; error?: string }> {
  try {
    const cleanTitle = cleanTrackTitleForSearch(track.title);
    const params = new URLSearchParams();
    params.set('track_name', cleanTitle);
    if (track.artist && track.artist !== '未知歌手') {
      params.set('artist_name', track.artist);
    }

    const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
      headers: { 'User-Agent': 'm-tape/2.0 (macOS local music player)' },
    });
    if (!res.ok) {
      return { ok: false, found: false, error: `HTTP ${res.status}` };
    }
    const items = (await res.json()) as Array<{
      trackName?: string;
      artistName?: string;
      syncedLyrics?: string;
      plainLyrics?: string;
    }>;

    if (!Array.isArray(items) || items.length === 0) {
      // Fallback: broad q search
      const qRes = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle)}`, {
        headers: { 'User-Agent': 'm-tape/2.0 (macOS local music player)' },
      });
      if (!qRes.ok) return { ok: true, found: false };
      const qItems = (await qRes.json()) as typeof items;
      if (!Array.isArray(qItems) || qItems.length === 0) return { ok: true, found: false };
      const best = qItems.find((i) => i.syncedLyrics) ?? qItems.find((i) => i.plainLyrics);
      if (!best) return { ok: true, found: false };
      const text = (best.syncedLyrics || best.plainLyrics || '').trim();
      if (!text) return { ok: true, found: false };
      store.setCustomLyrics(track.id, text);
      return { ok: true, found: true, synced: Boolean(best.syncedLyrics) };
    }

    const best = items.find((i) => i.syncedLyrics) ?? items.find((i) => i.plainLyrics);
    if (!best) return { ok: true, found: false };
    const text = (best.syncedLyrics || best.plainLyrics || '').trim();
    if (!text) return { ok: true, found: false };
    store.setCustomLyrics(track.id, text);
    return { ok: true, found: true, synced: Boolean(best.syncedLyrics) };
  } catch (err) {
    return { ok: false, found: false, error: err instanceof Error ? err.message : String(err) };
  }
}
