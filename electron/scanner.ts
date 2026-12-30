import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { ScanProgress, Track } from '../shared/types';
import type { LibraryStore } from './store';
import { FFPROBE_BIN } from './ffmpeg';
import { deleteWaveformCache } from './waveform';

const execFileAsync = promisify(execFile);

export const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.flac',
  '.wav',
  '.m4a',
  '.aac',
  '.ogg',
  '.opus',
  '.webm',
  '.alac',
  '.ape',
  '.wma',
  '.aiff',
  '.aif',
  '.wv',
  '.dsf',
  '.dff',
  '.tta',
  '.mka',
  '.amr',
  '.ac3',
  '.mpc',
]);

const NATIVE_CODECS = new Set(['mp3', 'flac', 'aac', 'vorbis', 'opus', 'pcm_s16le', 'pcm_u8', 'pcm_f32le']);
const LOSSLESS_EXTENSIONS = new Set([
  '.flac',
  '.wav',
  '.alac',
  '.ape',
  '.aiff',
  '.aif',
  '.wv',
  '.dsf',
  '.dff',
  '.tta',
]);
const COVER_CANDIDATE_NAMES = ['cover', 'folder', 'front', 'album', 'artwork'];
const COVER_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

export function computeTrackId(filePath: string): string {
  return crypto.createHash('sha1').update(path.resolve(filePath)).digest('hex').slice(0, 16);
}

function collectAudioFiles(targetPath: string, out: string[]): void {
  let stat: fs.Stats;
  try {
    stat = fs.statSync(targetPath);
  } catch {
    return;
  }
  if (stat.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (SUPPORTED_AUDIO_EXTENSIONS.has(ext)) {
      out.push(path.resolve(targetPath));
    }
    return;
  }
  if (!stat.isDirectory()) return;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(targetPath, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      collectAudioFiles(full, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SUPPORTED_AUDIO_EXTENSIONS.has(ext)) {
        out.push(path.resolve(full));
      }
    }
  }
}

function findFolderCover(dir: string, coversDir: string): string | undefined {
  let entries: string[];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return undefined;
  }
  const lowerMap = new Map(entries.map((e) => [e.toLowerCase(), e]));
  for (const base of COVER_CANDIDATE_NAMES) {
    for (const ext of COVER_EXTENSIONS) {
      const found = lowerMap.get(base + ext);
      if (found) {
        const srcPath = path.join(dir, found);
        try {
          const hash = crypto.createHash('sha1').update(srcPath).digest('hex').slice(0, 16);
          const outName = `dir_${hash}${ext}`;
          const outPath = path.join(coversDir, outName);
          if (!fs.existsSync(outPath)) {
            fs.copyFileSync(srcPath, outPath);
          }
          return outName;
        } catch {
          return undefined;
        }
      }
    }
  }
  return undefined;
}

function extFromMime(mime?: string): string {
  const m = (mime ?? '').toLowerCase();
  if (m.includes('png')) return '.png';
  if (m.includes('webp')) return '.webp';
  return '.jpg';
}

function findSiblingLrc(filePath: string): string | undefined {
  const parsed = path.parse(filePath);
  const direct = path.join(parsed.dir, `${parsed.name}.lrc`);
  if (fs.existsSync(direct)) return direct;
  try {
    const entries = fs.readdirSync(parsed.dir);
    const targetLower = `${parsed.name.toLowerCase()}.lrc`;
    const match = entries.find((e) => e.toLowerCase() === targetLower);
    if (match) return path.join(parsed.dir, match);
  } catch {
    // ignore
  }
  return undefined;
}

interface FfprobeInfo {
  duration?: number;
  codec?: string;
  formatName?: string;
  bitrate?: number;
  sampleRate?: number;
  bitsPerSample?: number;
  channels?: number;
  tags: Record<string, string>;
}

function mimeFromFormatName(formatName?: string, ext?: string): string {
  const f = (formatName ?? '').toLowerCase();
  if (f.includes('mp4') || f.includes('m4a') || f.includes('mov')) return 'audio/mp4';
  if (f.includes('mp3')) return 'audio/mpeg';
  if (f.includes('flac')) return 'audio/flac';
  if (f.includes('ogg')) return 'audio/ogg';
  if (f.includes('webm') || f.includes('matroska')) return 'audio/webm';
  if (f.includes('wav')) return 'audio/wav';
  const fallback: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.flac': 'audio/flac',
    '.wav': 'audio/wav',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/ogg; codecs=opus',
    '.webm': 'audio/webm',
  };
  return fallback[(ext ?? '').toLowerCase()] ?? 'application/octet-stream';
}

function isNativeContainerAndCodec(formatName?: string, codec?: string): boolean {
  const c = (codec ?? '').toLowerCase();
  const f = (formatName ?? '').toLowerCase();
  if (!c || !f) return false;
  if (!NATIVE_CODECS.has(c)) return false;
  return (
    f.includes('mp3') ||
    f.includes('flac') ||
    f.includes('mp4') ||
    f.includes('m4a') ||
    f.includes('mov') ||
    f.includes('ogg') ||
    f.includes('webm') ||
    f.includes('wav')
  );
}

async function probeWithFfprobe(filePath: string): Promise<FfprobeInfo | null> {
  try {
    const { stdout } = await execFileAsync(
      FFPROBE_BIN,
      ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath],
      { maxBuffer: 8 * 1024 * 1024 }
    );
    const parsed = JSON.parse(stdout);
    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const audioStream = streams.find((s: { codec_type?: string }) => s.codec_type === 'audio');
    const format = parsed.format ?? {};
    const tags: Record<string, string> = {};
    for (const [k, v] of Object.entries(format.tags ?? {})) {
      if (typeof v === 'string') tags[k.toLowerCase()] = v;
    }
    return {
      duration: format.duration
        ? Number(format.duration)
        : audioStream?.duration
          ? Number(audioStream.duration)
          : undefined,
      codec: audioStream?.codec_name,
      formatName: format.format_name,
      bitrate: audioStream?.bit_rate
        ? Number(audioStream.bit_rate)
        : format.bit_rate
          ? Number(format.bit_rate)
          : undefined,
      sampleRate: audioStream?.sample_rate ? Number(audioStream.sample_rate) : undefined,
      bitsPerSample:
        audioStream?.bits_per_raw_sample && Number(audioStream.bits_per_raw_sample) > 0
          ? Number(audioStream.bits_per_raw_sample)
          : audioStream?.bits_per_sample && Number(audioStream.bits_per_sample) > 0
            ? Number(audioStream.bits_per_sample)
            : undefined,
      channels: audioStream?.channels ? Number(audioStream.channels) : undefined,
      tags,
    };
  } catch {
    return null;
  }
}

let musicMetadataLoader: Promise<{
  parseFile: (filePath: string, options?: { duration?: boolean; skipCovers?: boolean }) => Promise<{
    common: {
      title?: string;
      artist?: string;
      albumartist?: string;
      album?: string;
      year?: number;
      track?: { no: number | null };
      disk?: { no: number | null };
      genre?: string[];
      picture?: Array<{ format: string; data: Uint8Array }>;
      lyrics?: Array<string | { text?: string }>;
    };
    format: {
      duration?: number;
      bitrate?: number;
      sampleRate?: number;
      bitsPerSample?: number;
      numberOfChannels?: number;
      codec?: string;
      container?: string;
      lossless?: boolean;
    };
    native?: Record<string, Array<{ id: string; value: unknown }>>;
  }>;
}> | null = null;
function loadMusicMetadata() {
  if (!musicMetadataLoader) {
    // Keep runtime dynamic import so ESM-only music-metadata loads cleanly in CJS Electron main
    const dynamicImport = new Function('specifier', 'return import(specifier)') as (
      specifier: string
    ) => Promise<unknown>;
    musicMetadataLoader = dynamicImport('music-metadata') as NonNullable<typeof musicMetadataLoader>;
  }
  return musicMetadataLoader;
}

export async function parseAudioTrack(filePath: string, store: LibraryStore): Promise<Track | null> {
  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return null;
  }

  const id = computeTrackId(filePath);
  const dir = path.dirname(filePath);
  const filename = path.basename(filePath);
  const ext = path.extname(filename).toLowerCase();
  const baseName = path.parse(filename).name;
  const parentFolder = path.basename(dir) || '未知专辑';

  let title = baseName;
  let artist = '未知歌手';
  let albumArtist = '';
  let album = parentFolder;
  let year: number | undefined;
  let trackNo: number | undefined;
  let discNo: number | undefined;
  let genre: string | undefined;
  let duration = 0;
  let bitrate: number | undefined;
  let sampleRate: number | undefined;
  let bitsPerSample: number | undefined;
  let channels: number | undefined;
  let codec = ext.replace('.', '').toUpperCase();
  let container = ext.replace('.', '').toUpperCase();
  let lossless = LOSSLESS_EXTENSIONS.has(ext);
  let coverFile: string | undefined;
  let embeddedLyricsText = '';

  try {
    const mm = await loadMusicMetadata();
    const meta = await mm.parseFile(filePath, { duration: true, skipCovers: false });
    const c = meta.common;
    const f = meta.format;

    if (c.title?.trim()) title = c.title.trim();
    if (c.artist?.trim()) artist = c.artist.trim();
    if (c.albumartist?.trim()) albumArtist = c.albumartist.trim();
    if (c.album?.trim()) album = c.album.trim();
    if (c.year) year = c.year;
    if (c.track?.no) trackNo = c.track.no;
    if (c.disk?.no) discNo = c.disk.no;
    if (c.genre && c.genre[0]) genre = c.genre[0];

    if (f.duration && Number.isFinite(f.duration)) duration = f.duration;
    if (f.bitrate) bitrate = Math.round(f.bitrate);
    if (f.sampleRate) sampleRate = f.sampleRate;
    if (f.bitsPerSample) bitsPerSample = f.bitsPerSample;
    if (f.numberOfChannels) channels = f.numberOfChannels;
    if (f.codec) codec = f.codec;
    if (f.container) container = f.container;
    if (typeof f.lossless === 'boolean') lossless = f.lossless;

    // Embedded cover art
    const pic = c.picture?.[0];
    if (pic && pic.data?.length > 0) {
      const hash = crypto.createHash('sha1').update(pic.data).digest('hex').slice(0, 16);
      const picExt = extFromMime(pic.format);
      const outName = `emb_${hash}${picExt}`;
      const outPath = path.join(store.coversDir, outName);
      if (!fs.existsSync(outPath)) {
        fs.writeFileSync(outPath, pic.data);
      }
      coverFile = outName;
    }

    // Embedded lyrics
    if (Array.isArray(c.lyrics) && c.lyrics.length > 0) {
      embeddedLyricsText = c.lyrics
        .map((l) => {
          if (typeof l === 'string') return l;
          return (l as { text?: string }).text ?? '';
        })
        .filter(Boolean)
        .join('\n')
        .trim();
    }
    if (!embeddedLyricsText && meta.native) {
      outer: for (const tags of Object.values(meta.native)) {
        for (const tag of tags) {
          const tid = tag.id.toUpperCase();
          if (tid === 'USLT' || tid === 'SYLT' || tid === 'LYRICS' || tid === '©LYR' || tid === 'UNSYNCEDLYRICS') {
            if (typeof tag.value === 'string' && tag.value.trim()) {
              embeddedLyricsText = tag.value.trim();
              break outer;
            }
            if (tag.value && typeof tag.value === 'object' && 'text' in tag.value) {
              const t = (tag.value as { text?: unknown }).text;
              if (typeof t === 'string' && t.trim()) {
                embeddedLyricsText = t.trim();
                break outer;
              }
            }
          }
        }
      }
    }
  } catch {
    // Fallback to ffprobe below
  }

  // Always run ffprobe authoritatively so disguised containers (e.g. AAC-in-MP4 renamed to .mp3) report true duration & codec
  const probed = await probeWithFfprobe(filePath);
  if (probed) {
    if (probed.duration && Number.isFinite(probed.duration) && probed.duration > 0) {
      duration = probed.duration;
    }
    if (probed.codec) codec = probed.codec.toUpperCase();
    if (probed.formatName) container = probed.formatName.split(',')[0].toUpperCase();
    if (probed.bitrate) bitrate = Math.round(probed.bitrate);
    if (probed.sampleRate) sampleRate = probed.sampleRate;
    if (probed.bitsPerSample) bitsPerSample = probed.bitsPerSample;
    if (probed.channels) channels = probed.channels;
    if (title === baseName && probed.tags.title) title = probed.tags.title;
    if (artist === '未知歌手' && probed.tags.artist) artist = probed.tags.artist;
    if (album === parentFolder && probed.tags.album) album = probed.tags.album;
    if (!embeddedLyricsText && probed.tags.lyrics) embeddedLyricsText = probed.tags.lyrics;
    if (probed.codec?.toLowerCase().includes('alac')) lossless = true;
    if (probed.codec?.toLowerCase().includes('flac')) lossless = true;
    if (probed.codec?.toLowerCase().includes('aac')) lossless = false;
  }

  if (!coverFile) {
    coverFile = findFolderCover(dir, store.coversDir);
  }

  let hasEmbeddedLyrics = false;
  if (embeddedLyricsText) {
    fs.writeFileSync(path.join(store.lyricsCacheDir, `${id}.txt`), embeddedLyricsText, 'utf8');
    hasEmbeddedLyrics = true;
  }

  const lrcPath = findSiblingLrc(filePath);
  const actualMime = probed ? mimeFromFormatName(probed.formatName, ext) : mimeFromFormatName(undefined, ext);
  const needsTranscode = probed
    ? !isNativeContainerAndCodec(probed.formatName, probed.codec)
    : !['.mp3', '.flac', '.wav', '.ogg', '.opus', '.webm', '.m4a'].includes(ext);

  return {
    id,
    path: filePath,
    dir,
    filename,
    ext,
    title,
    artist,
    albumArtist: albumArtist || artist,
    album,
    year,
    trackNo,
    discNo,
    genre,
    duration,
    bitrate,
    sampleRate,
    bitsPerSample,
    channels,
    codec,
    container,
    actualMime,
    lossless,
    needsTranscode,
    size: stat.size,
    mtimeMs: stat.mtimeMs,
    coverFile,
    hasEmbeddedLyrics,
    hasExternalLrc: Boolean(lrcPath),
    lrcPath,
    addedAt: Date.now(),
  };
}

export async function repairInvalidTracks(store: LibraryStore): Promise<number> {
  const lib = store.get();
  let repaired = 0;
  for (let i = 0; i < lib.tracks.length; i++) {
    const t = lib.tracks[i];
    if (!fs.existsSync(t.path)) continue;
    const looksBroken = (t.duration < 1 && t.size > 50_000) || !t.actualMime;
    if (!looksBroken) continue;
    const fresh = await parseAudioTrack(t.path, store);
    if (fresh) {
      deleteWaveformCache(store, t.id);
      lib.tracks[i] = { ...fresh, addedAt: t.addedAt };
      repaired++;
    }
  }
  if (repaired > 0) store.save();
  return repaired;
}

export async function scanPathsIntoStore(
  store: LibraryStore,
  inputPaths: string[],
  options?: {
    registerFolders?: boolean;
    pruneMissingInFolders?: boolean;
    onProgress?: (progress: ScanProgress) => void;
  }
): Promise<{ addedTracks: number }> {
  const lib = store.get();
  if (options?.registerFolders) {
    for (const p of inputPaths) {
      const resolved = path.resolve(p);
      try {
        if (fs.statSync(resolved).isDirectory() && !lib.folders.includes(resolved)) {
          lib.folders.push(resolved);
        }
      } catch {
        // ignore
      }
    }
  }

  const fileSet = new Set<string>();
  const collected: string[] = [];
  for (const p of inputPaths) {
    collectAudioFiles(p, collected);
  }
  for (const f of collected) fileSet.add(f);
  const files = Array.from(fileSet);

  const existingByPath = new Map<string, Track>();
  for (const t of lib.tracks) {
    existingByPath.set(t.path, t);
  }

  let addedTracks = 0;
  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    options?.onProgress?.({
      current: i + 1,
      total: files.length,
      currentFile: path.basename(filePath),
    });

    const prev = existingByPath.get(filePath);
    if (prev) {
      try {
        const stat = fs.statSync(filePath);
        if (stat.mtimeMs === prev.mtimeMs && stat.size === prev.size) {
          // Refresh sibling lrc status cheaply
          const lrcPath = findSiblingLrc(filePath);
          prev.hasExternalLrc = Boolean(lrcPath);
          prev.lrcPath = lrcPath;
          continue;
        }
      } catch {
        continue;
      }
    }

    const parsed = await parseAudioTrack(filePath, store);
    if (!parsed) continue;

    if (prev) {
      const idx = lib.tracks.findIndex((t) => t.id === prev.id);
      if (idx >= 0) lib.tracks[idx] = { ...parsed, addedAt: prev.addedAt };
    } else {
      lib.tracks.push(parsed);
      existingByPath.set(filePath, parsed);
      addedTracks++;
    }
  }

  if (options?.pruneMissingInFolders) {
    lib.tracks = lib.tracks.filter((t) => fs.existsSync(t.path));
  }

  store.save();
  return { addedTracks };
}
