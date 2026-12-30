export type ThemeMode = 'dark' | 'light';
export type RepeatMode = 'off' | 'all' | 'one';
export type DeckMode = 'cassette' | 'cover' | 'lyrics';
export type TapeSkin = 'obsidian' | 'translucent' | 'braun';
export type HardwareModel = 'cassette' | 'field-reel' | 'studio-reel' | 'sculptural-disc';

export const HARDWARE_MODELS: Array<{ id: HardwareModel; label: string; short: string; desc: string }> = [
  { id: 'cassette', label: '卡式磁带', short: '卡带', desc: '哑光黑 / 烟熏透明 / 博朗暖白' },
  { id: 'field-reel', label: '复古手记开盘机', short: '复古开盘', desc: '米白与烟熏双盘 · 胶带歌名条' },
  { id: 'studio-reel', label: '经典银铝开盘机', short: '银铝开盘', desc: '胡桃木侧板 · 暖光双模拟 VU' },
  { id: 'sculptural-disc', label: '深空灰概念唱机', short: '概念唱机', desc: '珊瑚橙圆盘 · 琥珀玻璃唱臂' },
];
export type LyricStyle =
  | 'fluid'
  | 'neon'
  | 'cinema'
  | 'terminal'
  | 'perspective'
  | 'pulse'
  | 'typewriter'
  | 'zen';

export type VisualizerMode = 'spectrum' | 'oscilloscope' | 'vu' | 'radial' | 'off';
export type NavSection =
  | 'deck'
  | 'albums'
  | 'artists'
  | 'songs'
  | 'folders'
  | 'radio'
  | 'favorites'
  | 'recent'
  | 'mostPlayed'
  | 'playlist';

export const LYRIC_STYLE_ORDER: Array<{ id: LyricStyle; label: string }> = [
  { id: 'fluid', label: '流体景深' },
  { id: 'neon', label: '流光逐行' },
  { id: 'cinema', label: '电影排版' },
  { id: 'terminal', label: '磁带终端' },
  { id: 'perspective', label: '空间透视' },
  { id: 'pulse', label: '声波律动' },
  { id: 'typewriter', label: '打字机' },
  { id: 'zen', label: '极简巨幕' },
];

export interface Track {
  id: string;
  path: string;
  dir: string;
  filename: string;
  ext: string;
  title: string;
  artist: string;
  albumArtist: string;
  album: string;
  year?: number;
  trackNo?: number;
  discNo?: number;
  genre?: string;
  duration: number;
  bitrate?: number;
  sampleRate?: number;
  bitsPerSample?: number;
  channels?: number;
  codec: string;
  container: string;
  actualMime?: string;
  lossless: boolean;
  needsTranscode: boolean;
  size: number;
  mtimeMs: number;
  coverFile?: string;
  hasEmbeddedLyrics: boolean;
  hasExternalLrc: boolean;
  lrcPath?: string;
  addedAt: number;
}

export interface RadioStation {
  id: string;
  name: string;
  url: string;
  country?: string;
  tags?: string;
  favicon?: string;
  bitrate?: number;
  isCustom?: boolean;
}

export type OnlineSource = 'audius' | 'archive' | 'podcast';

export interface OnlineTrack {
  id: string;
  source: OnlineSource;
  title: string;
  artist: string;
  album?: string;
  duration: number;
  streamUrl: string;
  coverUrl?: string;
  format?: string;
}

export interface ArchiveCollection {
  identifier: string;
  title: string;
  creator?: string;
  year?: string;
  coverUrl: string;
  downloads?: number;
}

export interface PodcastFeed {
  id: string;
  title: string;
  author: string;
  feedUrl: string;
  coverUrl?: string;
  genre?: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PlayHistoryEntry {
  trackId: string;
  playedAt: number;
}

export interface FileAssocEntry {
  ext: string;
  uti: string;
  currentHandler: string;
  isDefault: boolean;
}

export interface MiniBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MiniSnapshot {
  title: string;
  artist: string;
  album: string;
  specText: string;
  coverUrl: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  seekDirection: -1 | 0 | 1;
  activeLyricText: string;
  activeLyricTranslation: string;
  hardwareModel: HardwareModel;
  tapeSkin: TapeSkin;
  theme: ThemeMode;
  miniShowLyrics: boolean;
  miniAlwaysOnTop: boolean;
  isRadio: boolean;
}

export type MiniAction =
  | 'togglePlay'
  | 'prev'
  | 'next'
  | 'togglePin'
  | 'exitMini'
  | 'openMini'
  | 'showMain'
  | 'quit';

export interface AppSettings {
  theme: ThemeMode;
  adaptiveTint: boolean;
  hardwareModel: HardwareModel;
  tapeSkin: TapeSkin;
  showDefaultCover: boolean;
  ambientGlow: boolean;
  swapAnimation: boolean;
  visualizerMode: VisualizerMode;
  deckMode: DeckMode;
  lyricStyle: LyricStyle;
  lyricFontSize: number;
  autoFetchLyrics: boolean;
  volume: number;
  muted: boolean;
  playbackRate: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  crossfadeSeconds: number;
  resumeLastSession: boolean;
  lastTrackId?: string;
  lastPosition?: number;
  lastQueue?: string[];
  miniAlwaysOnTop: boolean;
  miniShowLyrics: boolean;
  miniBounds?: MiniBounds;
  menuBarShowTitle: boolean;
  eqEnabled: boolean;
  eqPreset: string;
  eqBands: number[];
}

export interface LibraryData {
  folders: string[];
  tracks: Track[];
  playlists: Playlist[];
  favorites: string[];
  playHistory: PlayHistoryEntry[];
  playCounts: Record<string, number>;
  lyricOffsets: Record<string, number>;
  customLyrics: Record<string, string>;
  savedRadioStations: RadioStation[];
  savedOnlineTracks: OnlineTrack[];
  savedPodcasts: PodcastFeed[];
  settings: AppSettings;
}

export interface LyricWord {
  time: number;
  text: string;
}

export interface LyricLine {
  time: number;
  text: string;
  translation?: string;
  words?: LyricWord[];
}

export interface LyricsPayload {
  synced: boolean;
  lines: LyricLine[];
  raw: string;
  source: 'custom' | 'lrc' | 'embedded' | 'none';
  offsetMs: number;
}

export interface ScanProgress {
  current: number;
  total: number;
  currentFile: string;
}

export interface TrackMetaPatch {
  title?: string;
  artist?: string;
  album?: string;
  year?: number;
  applyCoverToAlbum?: boolean;
}

export interface MtapeAPI {
  getServerUrl: () => Promise<string>;
  getLibrary: () => Promise<LibraryData>;
  addFolders: () => Promise<{ library: LibraryData; addedTracks: number }>;
  addPaths: (paths: string[]) => Promise<{
    library: LibraryData;
    addedTracks: number;
    boundLrcForTrackId?: string;
  }>;
  removeFolder: (folderPath: string) => Promise<LibraryData>;
  rescanLibrary: () => Promise<{ library: LibraryData; addedTracks: number }>;
  toggleFavorite: (trackId: string) => Promise<string[]>;
  recordPlay: (trackId: string) => Promise<{
    playHistory: PlayHistoryEntry[];
    playCounts: Record<string, number>;
  }>;
  saveSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  setLyricOffset: (trackId: string, offsetMs: number) => Promise<Record<string, number>>;
  importLrcForTrack: (trackId: string) => Promise<boolean>;
  bindLrcPathToTrack: (trackId: string, lrcPath: string) => Promise<boolean>;
  fetchOnlineLyrics: (trackId: string) => Promise<{ ok: boolean; found: boolean; synced?: boolean; error?: string }>;
  updateTrackMeta: (
    trackId: string,
    patch: TrackMetaPatch,
    pickCover?: boolean
  ) => Promise<{ ok: boolean; library: LibraryData; updatedCover?: string }>;
  clearCache: () => Promise<{ ok: boolean; freedBytes: number }>;
  createPlaylist: (name: string) => Promise<Playlist[]>;
  renamePlaylist: (id: string, name: string) => Promise<Playlist[]>;
  deletePlaylist: (id: string) => Promise<Playlist[]>;
  addTracksToPlaylist: (id: string, trackIds: string[]) => Promise<Playlist[]>;
  removeTrackFromPlaylist: (id: string, trackId: string) => Promise<Playlist[]>;
  reorderPlaylistTracks: (id: string, trackIds: string[]) => Promise<Playlist[]>;
  searchRadioStations: (query: string, tag?: string) => Promise<RadioStation[]>;
  saveRadioStation: (station: RadioStation) => Promise<RadioStation[]>;
  removeRadioStation: (id: string) => Promise<RadioStation[]>;
  fetchAudiusTracks: (query: string, genre?: string) => Promise<OnlineTrack[]>;
  searchArchiveCollections: (query: string, category?: string) => Promise<ArchiveCollection[]>;
  fetchArchiveTracks: (identifier: string, albumTitle?: string, creator?: string) => Promise<OnlineTrack[]>;
  searchPodcasts: (term: string) => Promise<PodcastFeed[]>;
  fetchPodcastEpisodes: (feedUrl: string, fallbackTitle?: string, fallbackCover?: string) => Promise<OnlineTrack[]>;
  saveOnlineTrack: (track: OnlineTrack) => Promise<OnlineTrack[]>;
  removeOnlineTrack: (id: string) => Promise<OnlineTrack[]>;
  savePodcast: (feed: PodcastFeed) => Promise<PodcastFeed[]>;
  removePodcast: (id: string) => Promise<PodcastFeed[]>;
  downloadOnlineTrack: (track: OnlineTrack) => Promise<{ ok: boolean; library?: LibraryData; savedPath?: string; error?: string }>;
  revealInFinder: (filePath: string) => Promise<void>;
  getFileAssociations: () => Promise<FileAssocEntry[]>;
  setFileAssociations: (exts: string[]) => Promise<{ ok: boolean; entries: FileAssocEntry[]; error?: string }>;
  openMiniMode: () => Promise<void>;
  closeMiniMode: () => Promise<void>;
  setMiniAlwaysOnTop: (flag: boolean) => Promise<void>;
  broadcastMiniState: (snapshot: MiniSnapshot) => void;
  sendMiniAction: (action: MiniAction) => void;
  onMiniState: (cb: (snapshot: MiniSnapshot) => void) => () => void;
  onMiniAction: (cb: (action: MiniAction) => void) => () => void;
  updateTrayState: (payload: { title?: string; isPlaying: boolean }) => void;
  getPathForFile: (file: File) => string;
  onScanProgress: (cb: (progress: ScanProgress) => void) => () => void;
  onOpenAndPlayTrack: (cb: (payload: { library: LibraryData; trackId: string }) => void) => () => void;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  adaptiveTint: false,
  hardwareModel: 'cassette',
  tapeSkin: 'obsidian',
  showDefaultCover: false,
  ambientGlow: true,
  swapAnimation: true,
  visualizerMode: 'spectrum',
  deckMode: 'cassette',
  lyricStyle: 'fluid',
  lyricFontSize: 1.0,
  autoFetchLyrics: false,
  volume: 0.85,
  muted: false,
  playbackRate: 1.0,
  repeatMode: 'all',
  shuffle: false,
  crossfadeSeconds: 0,
  resumeLastSession: true,
  miniAlwaysOnTop: true,
  miniShowLyrics: true,
  menuBarShowTitle: true,
  eqEnabled: false,
  eqPreset: 'flat',
  eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
};

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const EQ_PRESETS: Array<{ id: string; label: string; bands: number[] }> = [
  { id: 'flat', label: '平直', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'warm-tape', label: '暖磁带', bands: [2.5, 2, 1.5, 0.5, 0, 0.5, 0, -1, -2, -3] },
  { id: 'bass', label: '低音增强', bands: [6, 5, 3.5, 1.5, 0, 0, 0, 0, 0, 0] },
  { id: 'vocal', label: '人声清澈', bands: [-1.5, -1, 0, 1.5, 3.5, 4, 3, 1.5, 0, -0.5] },
  { id: 'jazz', label: '爵士', bands: [3, 2, 1, 2, -1, -1, 0, 1.5, 2.5, 3] },
  { id: 'classical', label: '古典', bands: [3.5, 2.5, 1.5, 0, -0.5, 0, 1, 2, 3, 3.5] },
  { id: 'electronic', label: '电子', bands: [5, 4, 2, 0, -1.5, 0.5, 2, 3.5, 4, 4.5] },
  { id: 'acoustic', label: '原声', bands: [2.5, 2, 1, 0, 1.5, 1.5, 2, 2.5, 2, 1] },
  { id: 'late-night', label: '深夜', bands: [3, 2, 0.5, -1, -1.5, -1, 0, 1, 1.5, 0.5] },
];

declare global {
  interface Window {
    mtape: MtapeAPI;
  }
}
