import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { ArchiveCollection, OnlineTrack, PodcastFeed } from '../shared/types';
import type { LibraryStore } from './store';
import { scanPathsIntoStore } from './scanner';

// ==================== AUDIUS (Free Open Music Streaming) ====================
const AUDIUS_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://api.audius.co',
];

export async function fetchAudiusTracks(query: string, genre?: string): Promise<OnlineTrack[]> {
  for (const host of AUDIUS_HOSTS) {
    try {
      const q = query.trim();
      const params = new URLSearchParams({ app_name: 'mtape' });
      let url: string;
      if (q) {
        params.set('query', q);
        url = `${host}/v1/tracks/search?${params.toString()}`;
      } else {
        if (genre && genre !== 'All') params.set('genre', genre);
        params.set('limit', '30');
        url = `${host}/v1/tracks/trending?${params.toString()}`;
      }
      const res = await fetch(url, {
        headers: { 'User-Agent': 'm-tape/2.0' },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        data?: Array<{
          id?: string;
          track_id?: number;
          title?: string;
          duration?: number;
          genre?: string;
          user?: { name?: string };
          artwork?: { '480x480'?: string; '150x150'?: string };
        }>;
      };
      const rows = Array.isArray(json.data) ? json.data : [];
      return rows
        .filter((r) => (r.id || r.track_id) && r.title)
        .slice(0, 30)
        .map((r) => {
          const tid = String(r.id ?? r.track_id);
          return {
            id: `audius_${tid}`,
            source: 'audius' as const,
            title: r.title || 'Untitled',
            artist: r.user?.name || 'Audius Artist',
            album: r.genre || 'Audius',
            duration: Number(r.duration) || 0,
            streamUrl: `${host}/v1/tracks/${encodeURIComponent(tid)}/stream?app_name=mtape`,
            coverUrl: r.artwork?.['480x480'] || r.artwork?.['150x150'],
            format: 'MP3',
          };
        });
    } catch {
      continue;
    }
  }
  return [];
}

// ==================== INTERNET ARCHIVE (Public Domain & Lossless) ====================
export async function searchArchiveCollections(
  query: string,
  category?: string
): Promise<ArchiveCollection[]> {
  try {
    const parts = ['mediatype:audio', 'format:("VBR MP3" OR "FLAC" OR "Ogg Vorbis")'];
    if (query.trim()) {
      parts.push(`(title:(${query.trim()}) OR creator:(${query.trim()}) OR subject:(${query.trim()}))`);
    } else if (category) {
      parts.push(`subject:(${category})`);
    } else {
      parts.push('subject:(classical OR jazz)');
    }
    const q = parts.join(' AND ');
    const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads&sort[]=downloads+desc&rows=24&output=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'm-tape/2.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      response?: {
        docs?: Array<{
          identifier?: string;
          title?: string;
          creator?: string | string[];
          year?: string | number;
          downloads?: number;
        }>;
      };
    };
    const docs = data.response?.docs ?? [];
    return docs
      .filter((d) => d.identifier && d.title)
      .map((d) => ({
        identifier: d.identifier!,
        title: d.title!,
        creator: Array.isArray(d.creator) ? d.creator[0] : d.creator,
        year: d.year ? String(d.year) : undefined,
        coverUrl: `https://archive.org/services/img/${encodeURIComponent(d.identifier!)}`,
        downloads: d.downloads,
      }));
  } catch {
    return [];
  }
}

export async function fetchArchiveTracks(
  identifier: string,
  albumTitle?: string,
  creator?: string
): Promise<OnlineTrack[]> {
  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
      headers: { 'User-Agent': 'm-tape/2.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      files?: Array<{
        name?: string;
        title?: string;
        artist?: string;
        format?: string;
        length?: string | number;
      }>;
    };
    const files = data.files ?? [];
    const audioFiles = files.filter((f) => {
      const name = (f.name ?? '').toLowerCase();
      return name.endsWith('.mp3') || name.endsWith('.flac') || name.endsWith('.ogg');
    });

    // Prefer FLAC or MP3 without duplicating the same basename
    const byBase = new Map<string, typeof audioFiles[number]>();
    for (const f of audioFiles) {
      const base = (f.name ?? '').replace(/\.[^.]+$/, '');
      const prev = byBase.get(base);
      if (!prev || (f.name?.toLowerCase().endsWith('.mp3') && !prev.name?.toLowerCase().endsWith('.mp3'))) {
        byBase.set(base, f);
      }
    }

    const coverUrl = `https://archive.org/services/img/${encodeURIComponent(identifier)}`;
    return Array.from(byBase.values())
      .slice(0, 40)
      .map((f, idx) => {
        const fname = f.name!;
        const ext = path.extname(fname).replace('.', '').toUpperCase() || 'MP3';
        let dur = 0;
        if (typeof f.length === 'number') dur = f.length;
        else if (typeof f.length === 'string') {
          if (f.length.includes(':')) {
            const segs = f.length.split(':').map(Number);
            dur = segs.reduce((acc, v) => acc * 60 + (Number.isFinite(v) ? v : 0), 0);
          } else {
            dur = Number(f.length) || 0;
          }
        }
        return {
          id: `archive_${identifier}_${idx}`,
          source: 'archive' as const,
          title: f.title || path.parse(fname).name.replace(/[_-]+/g, ' '),
          artist: f.artist || creator || 'Internet Archive',
          album: albumTitle || identifier,
          duration: dur,
          streamUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(fname)}`,
          coverUrl,
          format: ext,
        };
      });
  } catch {
    return [];
  }
}

// ==================== APPLE PODCASTS + RSS ====================
export async function searchPodcasts(term: string): Promise<PodcastFeed[]> {
  try {
    const q = term.trim() || '音乐';
    const url = `https://itunes.apple.com/search?media=podcast&limit=24&term=${encodeURIComponent(q)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'm-tape/2.0' },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: Array<{
        collectionId?: number;
        collectionName?: string;
        artistName?: string;
        feedUrl?: string;
        artworkUrl600?: string;
        artworkUrl100?: string;
        primaryGenreName?: string;
      }>;
    };
    return (data.results ?? [])
      .filter((r) => r.feedUrl && r.collectionName)
      .map((r) => ({
        id: `pod_${r.collectionId ?? r.feedUrl}`,
        title: r.collectionName!,
        author: r.artistName || 'Podcast',
        feedUrl: r.feedUrl!,
        coverUrl: r.artworkUrl600 || r.artworkUrl100,
        genre: r.primaryGenreName,
      }));
  } catch {
    return [];
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function parseDurationTag(val: string): number {
  const s = val.trim();
  if (!s) return 0;
  if (s.includes(':')) {
    return s.split(':').reduce((acc, part) => acc * 60 + (parseInt(part, 10) || 0), 0);
  }
  return parseInt(s, 10) || 0;
}

export async function fetchPodcastEpisodes(
  feedUrl: string,
  fallbackTitle?: string,
  fallbackCover?: string
): Promise<OnlineTrack[]> {
  try {
    const res = await fetch(feedUrl, {
      headers: { 'User-Agent': 'm-tape/2.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.split(/<item[\s>]/i).slice(1, 26);
    const tracks: OnlineTrack[] = [];

    for (let i = 0; i < items.length; i++) {
      const chunk = items[i];
      const encMatch = chunk.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
      if (!encMatch?.[1]) continue;
      const streamUrl = decodeXmlEntities(encMatch[1]);
      if (!/^https?:\/\//i.test(streamUrl)) continue;
      const titleMatch = chunk.match(/<title>([\s\S]*?)<\/title>/i);
      const durMatch = chunk.match(/<itunes:duration>([\s\S]*?)<\/itunes:duration>/i);
      const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : `Episode ${i + 1}`;
      tracks.push({
        id: `ep_${Buffer.from(streamUrl).toString('base64').slice(0, 14)}_${i}`,
        source: 'podcast',
        title,
        artist: fallbackTitle || 'Podcast',
        album: fallbackTitle || 'Podcast',
        duration: durMatch ? parseDurationTag(decodeXmlEntities(durMatch[1])) : 0,
        streamUrl,
        coverUrl: fallbackCover,
        format: streamUrl.toLowerCase().includes('.m4a') ? 'M4A' : 'MP3',
      });
    }
    return tracks;
  } catch {
    return [];
  }
}

// ==================== ONE-CLICK DOWNLOAD TO LOCAL LIBRARY ====================
export async function downloadOnlineTrackToLibrary(
  store: LibraryStore,
  track: OnlineTrack
): Promise<{ ok: boolean; library?: ReturnType<LibraryStore['get']>; savedPath?: string; error?: string }> {
  try {
    const downloadDir = path.join(os.homedir(), 'Music', 'm-tape Downloads');
    fs.mkdirSync(downloadDir, { recursive: true });
    const safeName = `${track.artist} - ${track.title}`.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 110);
    const ext = (track.format || 'mp3').toLowerCase().includes('flac') ? '.flac' : '.mp3';
    const outPath = path.join(downloadDir, `${safeName}${ext}`);

    const res = await fetch(track.streamUrl, {
      headers: { 'User-Agent': 'm-tape/2.0' },
      redirect: 'follow',
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(outPath, buf);

    await scanPathsIntoStore(store, [outPath], { registerFolders: false });
    return { ok: true, library: store.get(), savedPath: outPath };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
