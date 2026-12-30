import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { app } from 'electron';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type LibraryData,
  type OnlineTrack,
  type Playlist,
  type PodcastFeed,
  type RadioStation,
  type TrackMetaPatch,
} from '../shared/types';

function createEmptyLibrary(): LibraryData {
  return {
    folders: [],
    tracks: [],
    playlists: [],
    favorites: [],
    playHistory: [],
    playCounts: {},
    lyricOffsets: {},
    customLyrics: {},
    savedRadioStations: [],
    savedOnlineTracks: [],
    savedPodcasts: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export class LibraryStore {
  private dataDir: string;
  private filePath: string;
  public cacheDir: string;
  public coversDir: string;
  public waveformsDir: string;
  public transcodeDir: string;
  public lyricsCacheDir: string;
  private data: LibraryData;

  constructor(customDataDir?: string) {
    this.dataDir = customDataDir ?? app.getPath('userData');
    this.filePath = path.join(this.dataDir, 'library.json');
    this.cacheDir = path.join(this.dataDir, 'cache');
    this.coversDir = path.join(this.cacheDir, 'covers');
    this.waveformsDir = path.join(this.cacheDir, 'waveforms');
    this.transcodeDir = path.join(this.cacheDir, 'transcode');
    this.lyricsCacheDir = path.join(this.cacheDir, 'lyrics');
    for (const dir of [
      this.dataDir,
      this.cacheDir,
      this.coversDir,
      this.waveformsDir,
      this.transcodeDir,
      this.lyricsCacheDir,
    ]) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.data = this.load();
  }

  private load(): LibraryData {
    try {
      if (!fs.existsSync(this.filePath)) return createEmptyLibrary();
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LibraryData>;
      return {
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        tracks: Array.isArray(parsed.tracks) ? parsed.tracks : [],
        playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        playHistory: Array.isArray(parsed.playHistory) ? parsed.playHistory : [],
        playCounts: parsed.playCounts && typeof parsed.playCounts === 'object' ? parsed.playCounts : {},
        lyricOffsets:
          parsed.lyricOffsets && typeof parsed.lyricOffsets === 'object' ? parsed.lyricOffsets : {},
        customLyrics:
          parsed.customLyrics && typeof parsed.customLyrics === 'object' ? parsed.customLyrics : {},
        savedRadioStations: Array.isArray(parsed.savedRadioStations) ? parsed.savedRadioStations : [],
        savedOnlineTracks: Array.isArray(parsed.savedOnlineTracks) ? parsed.savedOnlineTracks : [],
        savedPodcasts: Array.isArray(parsed.savedPodcasts) ? parsed.savedPodcasts : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings ?? {}),
        },
      };
    } catch {
      return createEmptyLibrary();
    }
  }

  public save(): void {
    const tmp = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }

  public get(): LibraryData {
    return this.data;
  }

  public getTrackById(id: string) {
    return this.data.tracks.find((t) => t.id === id);
  }

  public saveSettings(patch: Partial<AppSettings>): AppSettings {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.data.settings;
  }

  public toggleFavorite(trackId: string): string[] {
    const idx = this.data.favorites.indexOf(trackId);
    if (idx >= 0) {
      this.data.favorites.splice(idx, 1);
    } else {
      this.data.favorites.unshift(trackId);
    }
    this.save();
    return [...this.data.favorites];
  }

  public recordPlay(trackId: string) {
    const now = Date.now();
    this.data.playHistory = [
      { trackId, playedAt: now },
      ...this.data.playHistory.filter((entry) => entry.trackId !== trackId),
    ].slice(0, 200);
    this.data.playCounts[trackId] = (this.data.playCounts[trackId] ?? 0) + 1;
    this.save();
    return {
      playHistory: [...this.data.playHistory],
      playCounts: { ...this.data.playCounts },
    };
  }

  public setLyricOffset(trackId: string, offsetMs: number): Record<string, number> {
    if (offsetMs === 0) {
      delete this.data.lyricOffsets[trackId];
    } else {
      this.data.lyricOffsets[trackId] = Math.round(offsetMs);
    }
    this.save();
    return { ...this.data.lyricOffsets };
  }

  public setCustomLyrics(trackId: string, rawText: string): void {
    this.data.customLyrics[trackId] = rawText;
    this.save();
  }

  public createPlaylist(name: string): Playlist[] {
    const now = Date.now();
    const playlist: Playlist = {
      id: crypto.randomUUID(),
      name: name.trim() || '新建歌单',
      trackIds: [],
      createdAt: now,
      updatedAt: now,
    };
    this.data.playlists.push(playlist);
    this.save();
    return [...this.data.playlists];
  }

  public renamePlaylist(id: string, name: string): Playlist[] {
    const p = this.data.playlists.find((item) => item.id === id);
    if (p) {
      p.name = name.trim() || p.name;
      p.updatedAt = Date.now();
      this.save();
    }
    return [...this.data.playlists];
  }

  public deletePlaylist(id: string): Playlist[] {
    this.data.playlists = this.data.playlists.filter((item) => item.id !== id);
    this.save();
    return [...this.data.playlists];
  }

  public addTracksToPlaylist(id: string, trackIds: string[]): Playlist[] {
    const p = this.data.playlists.find((item) => item.id === id);
    if (p) {
      const existing = new Set(p.trackIds);
      for (const tid of trackIds) {
        if (!existing.has(tid)) {
          p.trackIds.push(tid);
          existing.add(tid);
        }
      }
      p.updatedAt = Date.now();
      this.save();
    }
    return [...this.data.playlists];
  }

  public removeTrackFromPlaylist(id: string, trackId: string): Playlist[] {
    const p = this.data.playlists.find((item) => item.id === id);
    if (p) {
      p.trackIds = p.trackIds.filter((tid) => tid !== trackId);
      p.updatedAt = Date.now();
      this.save();
    }
    return [...this.data.playlists];
  }

  public reorderPlaylistTracks(id: string, trackIds: string[]): Playlist[] {
    const p = this.data.playlists.find((item) => item.id === id);
    if (p) {
      p.trackIds = [...trackIds];
      p.updatedAt = Date.now();
      this.save();
    }
    return [...this.data.playlists];
  }

  public saveRadioStation(station: RadioStation): RadioStation[] {
    const exists = this.data.savedRadioStations.some((s) => s.id === station.id || s.url === station.url);
    if (!exists) {
      this.data.savedRadioStations.unshift(station);
      this.save();
    }
    return [...this.data.savedRadioStations];
  }

  public removeRadioStation(id: string): RadioStation[] {
    this.data.savedRadioStations = this.data.savedRadioStations.filter((s) => s.id !== id);
    this.save();
    return [...this.data.savedRadioStations];
  }

  public saveOnlineTrack(track: OnlineTrack): OnlineTrack[] {
    if (!this.data.savedOnlineTracks.some((t) => t.id === track.id)) {
      this.data.savedOnlineTracks.unshift(track);
      this.save();
    }
    return [...this.data.savedOnlineTracks];
  }

  public removeOnlineTrack(id: string): OnlineTrack[] {
    this.data.savedOnlineTracks = this.data.savedOnlineTracks.filter((t) => t.id !== id);
    this.save();
    return [...this.data.savedOnlineTracks];
  }

  public savePodcast(feed: PodcastFeed): PodcastFeed[] {
    if (!this.data.savedPodcasts.some((p) => p.id === feed.id || p.feedUrl === feed.feedUrl)) {
      this.data.savedPodcasts.unshift(feed);
      this.save();
    }
    return [...this.data.savedPodcasts];
  }

  public removePodcast(id: string): PodcastFeed[] {
    this.data.savedPodcasts = this.data.savedPodcasts.filter((p) => p.id !== id);
    this.save();
    return [...this.data.savedPodcasts];
  }

  public updateTrackMetadata(
    trackId: string,
    patch: TrackMetaPatch,
    coverFile?: string
  ): void {
    const target = this.data.tracks.find((t) => t.id === trackId);
    if (!target) return;
    const oldAlbum = target.album;
    if (typeof patch.title === 'string' && patch.title.trim()) target.title = patch.title.trim();
    if (typeof patch.artist === 'string' && patch.artist.trim()) target.artist = patch.artist.trim();
    if (typeof patch.album === 'string' && patch.album.trim()) target.album = patch.album.trim();
    if (typeof patch.year === 'number' && Number.isFinite(patch.year)) target.year = patch.year;
    if (coverFile) {
      target.coverFile = coverFile;
      if (patch.applyCoverToAlbum && oldAlbum) {
        for (const t of this.data.tracks) {
          if (t.album === oldAlbum) t.coverFile = coverFile;
        }
      }
    }
    this.save();
  }

  public clearCache(): number {
    let freed = 0;
    const dirList = [this.waveformsDir, this.transcodeDir];
    for (const dir of dirList) {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        try {
          const st = fs.statSync(full);
          if (st.isFile()) {
            freed += st.size;
            fs.unlinkSync(full);
          }
        } catch {
          // ignore
        }
      }
    }
    return freed;
  }
}
