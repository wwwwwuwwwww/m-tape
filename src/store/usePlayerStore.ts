import { create } from 'zustand';
import {
  DEFAULT_SETTINGS,
  EQ_PRESETS,
  type AppSettings,
  type DeckMode,
  type HardwareModel,
  type LibraryData,
  type LyricStyle,
  type LyricsPayload,
  type MiniSnapshot,
  type NavSection,
  type OnlineTrack,
  type PlayHistoryEntry,
  type Playlist,
  type PodcastFeed,
  type RadioStation,
  type RepeatMode,
  type ScanProgress,
  type TapeSkin,
  type ThemeMode,
  type Track,
  type TrackMetaPatch,
  type VisualizerMode,
} from '../../shared/types';
import { audioEngine } from '../audio/audioEngine';
import { extractAccentColor } from '../utils/color';
import { formatSpecBadge } from '../utils/format';
import defaultCoverImg from '../assets/default-cover.jpg';

interface PlayerState {
  ready: boolean;
  serverUrl: string;
  folders: string[];
  tracks: Track[];
  playlists: Playlist[];
  favorites: string[];
  playHistory: PlayHistoryEntry[];
  playCounts: Record<string, number>;
  lyricOffsets: Record<string, number>;
  savedRadioStations: RadioStation[];
  savedOnlineTracks: OnlineTrack[];
  savedPodcasts: PodcastFeed[];

  scanning: boolean;
  scanProgress: ScanProgress | null;
  toast: string | null;
  fetchingLyrics: boolean;

  // Playback
  queue: string[];
  queueIndex: number;
  currentTrackId: string | null;
  activeRadio: RadioStation | null;
  activeOnlineTrack: OnlineTrack | null;
  onlineQueue: OnlineTrack[];
  isPlaying: boolean;
  isLoadingAudio: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  crossfadeSeconds: number;
  resumeLastSession: boolean;
  isSeeking: boolean;
  seekDirection: -1 | 0 | 1;
  abLoop: { a: number | null; b: number | null };

  // Audio tools
  eqEnabled: boolean;
  eqPreset: string;
  eqBands: number[];
  sleepTimerEndAt: number | null;
  sleepAfterCurrentTrack: boolean;

  // Lyrics & waveform
  currentLyrics: LyricsPayload | null;
  waveformPeaks: number[];
  waveformLoading: boolean;

  // UI & Appearance
  activeNav: NavSection;
  selectedAlbumKey: string | null;
  selectedArtist: string | null;
  selectedPlaylistId: string | null;
  deckMode: DeckMode;
  hardwareModel: HardwareModel;
  tapeSkin: TapeSkin;
  showDefaultCover: boolean;
  ambientGlow: boolean;
  swapAnimation: boolean;
  lyricStyle: LyricStyle;
  lyricFontSize: number;
  autoFetchLyrics: boolean;
  visualizerMode: VisualizerMode;
  theme: ThemeMode;
  adaptiveTint: boolean;
  adaptiveColor: string | null;
  miniAlwaysOnTop: boolean;
  miniShowLyrics: boolean;
  menuBarShowTitle: boolean;
  showQueue: boolean;
  showEq: boolean;
  showSearch: boolean;
  showSettings: boolean;
  settingsTab: 'appearance' | 'lyrics' | 'mini' | 'system';
  inspectTrackId: string | null;

  // Actions
  init: () => Promise<void>;
  showToast: (msg: string) => void;
  setActiveNav: (nav: NavSection) => void;
  openAlbum: (albumKey: string) => void;
  openArtist: (artist: string) => void;
  openPlaylist: (id: string) => void;
  setDeckMode: (mode: DeckMode) => void;
  setHardwareModel: (model: HardwareModel) => void;
  setTapeSkin: (skin: TapeSkin) => void;
  setShowDefaultCover: (show: boolean) => void;
  setAmbientGlow: (enabled: boolean) => void;
  setSwapAnimation: (enabled: boolean) => void;
  setLyricStyle: (style: LyricStyle) => void;
  setLyricFontSize: (scale: number) => void;
  setAutoFetchLyrics: (enabled: boolean) => void;
  setCrossfadeSeconds: (sec: number) => void;
  setResumeLastSession: (enabled: boolean) => void;
  setMiniAlwaysOnTop: (flag: boolean) => Promise<void>;
  setMiniShowLyrics: (show: boolean) => void;
  setMenuBarShowTitle: (show: boolean) => void;
  setVisualizerMode: (mode: VisualizerMode) => void;
  cycleVisualizerMode: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleAdaptiveTint: () => void;
  toggleQueue: () => void;
  toggleEq: () => void;
  setShowSearch: (open: boolean) => void;
  setShowSettings: (open: boolean, tab?: 'appearance' | 'lyrics' | 'mini' | 'system') => void;
  setInspectTrackId: (id: string | null) => void;

  // Library actions
  addFolders: () => Promise<void>;
  addDroppedPaths: (paths: string[]) => Promise<void>;
  removeFolder: (folderPath: string) => Promise<void>;
  rescanLibrary: () => Promise<void>;
  toggleFavorite: (trackId: string) => Promise<void>;
  updateTrackMeta: (trackId: string, patch: TrackMetaPatch, pickCover?: boolean) => Promise<void>;
  createPlaylist: (name: string) => Promise<Playlist | undefined>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  addTracksToPlaylist: (id: string, trackIds: string[]) => Promise<void>;
  removeTrackFromPlaylist: (id: string, trackId: string) => Promise<void>;
  reorderPlaylistTracks: (id: string, trackIds: string[]) => Promise<void>;

  // Radio & Online actions
  playRadioStation: (station: RadioStation) => Promise<void>;
  saveRadioStation: (station: RadioStation) => Promise<void>;
  removeRadioStation: (id: string) => Promise<void>;
  playOnlineTrack: (track: OnlineTrack, queue?: OnlineTrack[]) => Promise<void>;
  saveOnlineTrack: (track: OnlineTrack) => Promise<void>;
  removeOnlineTrack: (id: string) => Promise<void>;
  subscribePodcast: (feed: PodcastFeed) => Promise<void>;
  unsubscribePodcast: (id: string) => Promise<void>;
  downloadOnlineTrack: (track: OnlineTrack) => Promise<void>;

  // Playback actions
  playTrack: (trackId: string, newQueue?: string[]) => Promise<void>;
  togglePlay: () => Promise<void>;
  nextTrack: (fromEnded?: boolean) => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setSeekingState: (seeking: boolean, direction?: -1 | 0 | 1) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  cycleRepeatMode: () => void;
  toggleShuffle: () => void;
  cycleAbLoop: () => void;
  clearAbLoop: () => void;
  enqueueNext: (trackId: string) => void;
  enqueueEnd: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;

  // EQ & Sleep timer
  setEqEnabled: (enabled: boolean) => void;
  setEqPreset: (presetId: string) => void;
  setEqBand: (index: number, gain: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  setSleepAfterCurrent: (enabled: boolean) => void;

  // Lyrics
  reloadCurrentLyrics: () => Promise<void>;
  fetchOnlineLyrics: (trackId?: string) => Promise<void>;
  adjustLyricOffset: (deltaMs: number) => Promise<void>;
  resetLyricOffset: () => Promise<void>;
  importLrcForCurrent: () => Promise<void>;

  // Helpers
  getCoverUrl: (coverFile?: string) => string | null;
  buildMiniSnapshot: () => MiniSnapshot;
}

let toastTimer: number | null = null;
let audioListenersBound = false;
let lastRecordedTrackId: string | null = null;
let sleepCheckInterval: number | null = null;
let lastSessionSaveTs = 0;
let crossfadeTriggeredForId: string | null = null;
let lastMiniBroadcastTs = 0;

function applyThemeToDom(theme: ThemeMode, adaptiveTint: boolean, adaptiveColor: string | null) {
  document.documentElement.setAttribute('data-theme', theme);
  if (adaptiveTint && adaptiveColor) {
    document.documentElement.style.setProperty('--accent', adaptiveColor);
  } else {
    document.documentElement.style.removeProperty('--accent');
  }
}

export function makeAlbumKey(track: Track): string {
  return `${track.album || '未知专辑'}__${track.albumArtist || track.artist || '未知歌手'}`;
}

export function getActiveLyricFromPayload(
  payload: LyricsPayload | null,
  currentTime: number,
  offsetMs: number
): { text: string; translation: string } {
  if (!payload?.synced || payload.lines.length === 0) return { text: '', translation: '' };
  const adjusted = currentTime + offsetMs / 1000;
  let idx = -1;
  for (let i = 0; i < payload.lines.length; i++) {
    if (payload.lines[i].time <= adjusted) idx = i;
    else break;
  }
  if (idx < 0) return { text: '', translation: '' };
  const line = payload.lines[idx];
  return { text: line.text || '', translation: line.translation || '' };
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  const persistSettings = (patch: Partial<AppSettings>) => {
    void window.mtape?.saveSettings(patch);
  };

  const broadcastMiniAndTray = (force = false) => {
    const now = Date.now();
    if (!force && now - lastMiniBroadcastTs < 120) return;
    lastMiniBroadcastTs = now;
    const snap = get().buildMiniSnapshot();
    window.mtape?.broadcastMiniState(snap);
    window.mtape?.updateTrayState({
      title: snap.title && snap.title !== 'm-tape · 待机' ? snap.title : undefined,
      isPlaying: snap.isPlaying,
    });
  };

  const updateMediaSession = (title: string, artist: string, album: string, coverUrl: string | null) => {
    if (!('mediaSession' in navigator)) return;
    try {
      const safeArt =
        coverUrl && /^(https?:|data:|blob:)/i.test(coverUrl)
          ? [{ src: coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [];
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album,
        artwork: safeArt,
      });
      navigator.mediaSession.setActionHandler('play', () => void get().togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => void get().togglePlay());
      navigator.mediaSession.setActionHandler('nexttrack', () => void get().nextTrack(false));
      navigator.mediaSession.setActionHandler('previoustrack', () => void get().prevTrack());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') get().seekTo(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('seekbackward', () => get().seekTo(get().currentTime - 5));
      navigator.mediaSession.setActionHandler('seekforward', () => get().seekTo(get().currentTime + 5));
    } catch {
      // ignore unsupported handlers
    }
  };

  const bindAudioEvents = () => {
    if (audioListenersBound) return;
    audioListenersBound = true;
    const audio = audioEngine.audio;

    audio.addEventListener('timeupdate', () => {
      const s = get();
      if (!s.isSeeking) {
        const cur = audio.currentTime;
        const patch: Partial<PlayerState> = { currentTime: cur };
        if (
          !s.activeRadio &&
          Number.isFinite(audio.duration) &&
          audio.duration > 1 &&
          Math.abs(audio.duration - s.duration) > 0.5
        ) {
          patch.duration = audio.duration;
        }
        set(patch);

        // AB Loop check
        if (!s.activeRadio && s.abLoop.a !== null && s.abLoop.b !== null && cur >= s.abLoop.b) {
          audioEngine.seek(s.abLoop.a);
          set({ currentTime: s.abLoop.a });
          return;
        }

        // Crossfade auto-advance
        if (
          !s.activeRadio &&
          s.isPlaying &&
          s.crossfadeSeconds > 0 &&
          s.duration > 10 &&
          s.repeatMode !== 'one' &&
          s.currentTrackId &&
          crossfadeTriggeredForId !== s.currentTrackId &&
          s.duration - cur <= s.crossfadeSeconds
        ) {
          crossfadeTriggeredForId = s.currentTrackId;
          void get().nextTrack(true);
          return;
        }

        // Persist session position every ~4s
        if (s.resumeLastSession && s.currentTrackId && !s.activeRadio && Date.now() - lastSessionSaveTs > 4000) {
          lastSessionSaveTs = Date.now();
          persistSettings({
            lastTrackId: s.currentTrackId,
            lastPosition: cur,
            lastQueue: s.queue.slice(0, 200),
          });
        }

        broadcastMiniAndTray(false);
      }
    });

    audio.addEventListener('loadedmetadata', () => {
      if (!get().activeRadio && Number.isFinite(audio.duration) && audio.duration > 1) {
        set({ duration: audio.duration });
      }
    });
    audio.addEventListener('durationchange', () => {
      if (!get().activeRadio && Number.isFinite(audio.duration) && audio.duration > 1) {
        set({ duration: audio.duration });
      }
    });
    audio.addEventListener('playing', () => {
      set({ isPlaying: true, isLoadingAudio: false });
      broadcastMiniAndTray(true);
      const cid = get().currentTrackId;
      if (cid && !get().activeRadio && cid !== lastRecordedTrackId) {
        lastRecordedTrackId = cid;
        void window.mtape.recordPlay(cid).then(({ playHistory, playCounts }) => {
          set({ playHistory, playCounts });
        });
      }
    });
    audio.addEventListener('pause', () => {
      set({ isPlaying: false });
      broadcastMiniAndTray(true);
    });
    audio.addEventListener('waiting', () => set({ isLoadingAudio: true }));
    audio.addEventListener('canplay', () => set({ isLoadingAudio: false }));
    audio.addEventListener('ended', () => {
      if (get().activeRadio) return;
      if (get().sleepAfterCurrentTrack) {
        set({ sleepAfterCurrentTrack: false, isPlaying: false });
        get().showToast('已按定时在曲末停止播放');
        return;
      }
      void get().nextTrack(true);
    });
    audio.addEventListener('error', () => {
      set({ isPlaying: false, isLoadingAudio: false });
      get().showToast(get().activeRadio ? '电台流连接失败' : '音频解码或读取失败');
    });

    if (sleepCheckInterval === null) {
      sleepCheckInterval = window.setInterval(() => {
        const endAt = get().sleepTimerEndAt;
        if (endAt && Date.now() >= endAt) {
          audioEngine.pause();
          set({ sleepTimerEndAt: null, isPlaying: false });
          get().showToast('睡眠定时已到，已暂停播放');
        }
      }, 1000);
    }
  };

  const applyLibrary = (lib: LibraryData) => {
    set({
      folders: lib.folders,
      tracks: lib.tracks,
      playlists: lib.playlists,
      favorites: lib.favorites,
      playHistory: lib.playHistory,
      playCounts: lib.playCounts,
      lyricOffsets: lib.lyricOffsets,
      savedRadioStations: lib.savedRadioStations ?? [],
      savedOnlineTracks: lib.savedOnlineTracks ?? [],
      savedPodcasts: lib.savedPodcasts ?? [],
    });
  };

  const loadTrackExtras = async (track: Track) => {
    const serverUrl = get().serverUrl;
    set({ waveformLoading: true, waveformPeaks: [], currentLyrics: null });

    fetch(`${serverUrl}/lyrics/${encodeURIComponent(track.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((payload: LyricsPayload | null) => {
        if (get().currentTrackId === track.id) {
          set({ currentLyrics: payload });
          broadcastMiniAndTray(true);
          if (payload?.source === 'none' && get().autoFetchLyrics) {
            void get().fetchOnlineLyrics(track.id);
          }
        }
      })
      .catch(() => {
        if (get().currentTrackId === track.id) set({ currentLyrics: null });
      });

    fetch(`${serverUrl}/waveform/${encodeURIComponent(track.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { peaks?: number[] } | null) => {
        if (get().currentTrackId === track.id) {
          set({ waveformPeaks: Array.isArray(data?.peaks) ? data.peaks : [], waveformLoading: false });
        }
      })
      .catch(() => {
        if (get().currentTrackId === track.id) {
          set({ waveformPeaks: [], waveformLoading: false });
        }
      });

    if (track.coverFile && get().serverUrl) {
      const coverUrl = `${get().serverUrl}/cover/${encodeURIComponent(track.coverFile)}`;
      extractAccentColor(coverUrl).then((color) => {
        if (get().currentTrackId === track.id) {
          set({ adaptiveColor: color });
          applyThemeToDom(get().theme, get().adaptiveTint, color);
        }
      });
    } else {
      set({ adaptiveColor: null });
      applyThemeToDom(get().theme, get().adaptiveTint, null);
    }
  };

  return {
    ready: false,
    serverUrl: '',
    folders: [],
    tracks: [],
    playlists: [],
    favorites: [],
    playHistory: [],
    playCounts: {},
    lyricOffsets: {},
    savedRadioStations: [],
    savedOnlineTracks: [],
    savedPodcasts: [],

    scanning: false,
    scanProgress: null,
    toast: null,
    fetchingLyrics: false,

    queue: [],
    queueIndex: -1,
    currentTrackId: null,
    activeRadio: null,
    activeOnlineTrack: null,
    onlineQueue: [],
    isPlaying: false,
    isLoadingAudio: false,
    currentTime: 0,
    duration: 0,
    volume: DEFAULT_SETTINGS.volume,
    muted: DEFAULT_SETTINGS.muted,
    playbackRate: DEFAULT_SETTINGS.playbackRate,
    repeatMode: DEFAULT_SETTINGS.repeatMode,
    shuffle: DEFAULT_SETTINGS.shuffle,
    crossfadeSeconds: DEFAULT_SETTINGS.crossfadeSeconds,
    resumeLastSession: DEFAULT_SETTINGS.resumeLastSession,
    isSeeking: false,
    seekDirection: 0,
    abLoop: { a: null, b: null },

    eqEnabled: DEFAULT_SETTINGS.eqEnabled,
    eqPreset: DEFAULT_SETTINGS.eqPreset,
    eqBands: [...DEFAULT_SETTINGS.eqBands],
    sleepTimerEndAt: null,
    sleepAfterCurrentTrack: false,

    currentLyrics: null,
    waveformPeaks: [],
    waveformLoading: false,

    activeNav: 'deck',
    selectedAlbumKey: null,
    selectedArtist: null,
    selectedPlaylistId: null,
    deckMode: DEFAULT_SETTINGS.deckMode,
    hardwareModel: DEFAULT_SETTINGS.hardwareModel,
    tapeSkin: DEFAULT_SETTINGS.tapeSkin,
    showDefaultCover: DEFAULT_SETTINGS.showDefaultCover,
    ambientGlow: DEFAULT_SETTINGS.ambientGlow,
    swapAnimation: DEFAULT_SETTINGS.swapAnimation,
    lyricStyle: DEFAULT_SETTINGS.lyricStyle,
    lyricFontSize: DEFAULT_SETTINGS.lyricFontSize,
    autoFetchLyrics: DEFAULT_SETTINGS.autoFetchLyrics,
    visualizerMode: DEFAULT_SETTINGS.visualizerMode,
    theme: DEFAULT_SETTINGS.theme,
    adaptiveTint: DEFAULT_SETTINGS.adaptiveTint,
    adaptiveColor: null,
    miniAlwaysOnTop: DEFAULT_SETTINGS.miniAlwaysOnTop,
    miniShowLyrics: DEFAULT_SETTINGS.miniShowLyrics,
    menuBarShowTitle: DEFAULT_SETTINGS.menuBarShowTitle,
    showQueue: false,
    showEq: false,
    showSearch: false,
    showSettings: false,
    settingsTab: 'appearance',
    inspectTrackId: null,

    init: async () => {
      bindAudioEvents();
      const [serverUrl, lib] = await Promise.all([
        window.mtape.getServerUrl(),
        window.mtape.getLibrary(),
      ]);
      const s = { ...DEFAULT_SETTINGS, ...(lib.settings ?? {}) };
      audioEngine.setVolume(s.volume);
      audioEngine.setMuted(s.muted);
      audioEngine.setPlaybackRate(s.playbackRate);
      audioEngine.setEq(s.eqEnabled, s.eqBands);
      applyThemeToDom(s.theme, s.adaptiveTint, null);

      applyLibrary(lib);
      const validIds = new Set(lib.tracks.map((t) => t.id));
      const initialQueue =
        s.lastQueue && s.lastQueue.length > 0
          ? s.lastQueue.filter((id) => validIds.has(id))
          : lib.tracks.map((t) => t.id);

      set({
        ready: true,
        serverUrl,
        theme: s.theme,
        adaptiveTint: s.adaptiveTint,
        hardwareModel: s.hardwareModel ?? DEFAULT_SETTINGS.hardwareModel,
        tapeSkin: s.tapeSkin,
        showDefaultCover: s.showDefaultCover,
        ambientGlow: s.ambientGlow,
        swapAnimation: s.swapAnimation,
        deckMode: s.deckMode,
        lyricStyle: s.lyricStyle,
        lyricFontSize: s.lyricFontSize,
        autoFetchLyrics: s.autoFetchLyrics,
        visualizerMode: s.visualizerMode,
        volume: s.volume,
        muted: s.muted,
        playbackRate: s.playbackRate,
        repeatMode: s.repeatMode,
        shuffle: s.shuffle,
        crossfadeSeconds: s.crossfadeSeconds,
        resumeLastSession: s.resumeLastSession,
        miniAlwaysOnTop: s.miniAlwaysOnTop,
        miniShowLyrics: s.miniShowLyrics,
        menuBarShowTitle: s.menuBarShowTitle,
        eqEnabled: s.eqEnabled,
        eqPreset: s.eqPreset,
        eqBands: [...s.eqBands],
        queue: initialQueue,
      });

      // Restore last played track & timestamp (paused)
      if (s.resumeLastSession && s.lastTrackId && validIds.has(s.lastTrackId)) {
        const track = lib.tracks.find((t) => t.id === s.lastTrackId);
        if (track) {
          const pos = Math.max(0, Math.min(track.duration || 0, s.lastPosition ?? 0));
          set({
            currentTrackId: track.id,
            queueIndex: initialQueue.indexOf(track.id),
            currentTime: pos,
            duration: track.duration || 0,
          });
          void audioEngine.loadSourceOnly(`${serverUrl}/audio/${encodeURIComponent(track.id)}`, pos);
          void loadTrackExtras(track);
          updateMediaSession(track.title, track.artist, track.album, get().getCoverUrl(track.coverFile));
        }
      }

      broadcastMiniAndTray(true);

      window.mtape.onScanProgress((progress) => set({ scanProgress: progress }));
      window.mtape.onOpenAndPlayTrack(({ library, trackId }) => {
        applyLibrary(library);
        set({ activeNav: 'deck' });
        void get().playTrack(trackId);
      });
      window.mtape.onMiniAction((action) => {
        if (action === 'togglePlay') void get().togglePlay();
        else if (action === 'prev') void get().prevTrack();
        else if (action === 'next') void get().nextTrack(false);
        else if (action === 'togglePin') void get().setMiniAlwaysOnTop(!get().miniAlwaysOnTop);
      });
    },

    showToast: (msg) => {
      if (toastTimer) window.clearTimeout(toastTimer);
      set({ toast: msg });
      toastTimer = window.setTimeout(() => set({ toast: null }), 2600);
    },

    setActiveNav: (nav) => set({ activeNav: nav }),
    openAlbum: (albumKey) => set({ activeNav: 'albums', selectedAlbumKey: albumKey }),
    openArtist: (artist) => set({ activeNav: 'artists', selectedArtist: artist }),
    openPlaylist: (id) => set({ activeNav: 'playlist', selectedPlaylistId: id }),

    setDeckMode: (mode) => {
      set({ deckMode: mode });
      persistSettings({ deckMode: mode });
    },
    setHardwareModel: (model) => {
      set({ hardwareModel: model });
      persistSettings({ hardwareModel: model });
      broadcastMiniAndTray(true);
    },
    setTapeSkin: (skin) => {
      set({ tapeSkin: skin });
      persistSettings({ tapeSkin: skin });
      broadcastMiniAndTray(true);
    },
    setShowDefaultCover: (show) => {
      set({ showDefaultCover: show });
      persistSettings({ showDefaultCover: show });
      broadcastMiniAndTray(true);
    },
    setAmbientGlow: (enabled) => {
      set({ ambientGlow: enabled });
      persistSettings({ ambientGlow: enabled });
    },
    setSwapAnimation: (enabled) => {
      set({ swapAnimation: enabled });
      persistSettings({ swapAnimation: enabled });
    },
    setLyricStyle: (style) => {
      set({ lyricStyle: style });
      persistSettings({ lyricStyle: style });
    },
    setLyricFontSize: (scale) => {
      const clamped = Math.max(0.8, Math.min(1.5, Number(scale.toFixed(2))));
      set({ lyricFontSize: clamped });
      persistSettings({ lyricFontSize: clamped });
    },
    setAutoFetchLyrics: (enabled) => {
      set({ autoFetchLyrics: enabled });
      persistSettings({ autoFetchLyrics: enabled });
    },
    setCrossfadeSeconds: (sec) => {
      const clamped = Math.max(0, Math.min(5, Math.round(sec)));
      set({ crossfadeSeconds: clamped });
      persistSettings({ crossfadeSeconds: clamped });
    },
    setResumeLastSession: (enabled) => {
      set({ resumeLastSession: enabled });
      persistSettings({ resumeLastSession: enabled });
    },
    setMiniAlwaysOnTop: async (flag) => {
      set({ miniAlwaysOnTop: flag });
      await window.mtape.setMiniAlwaysOnTop(flag);
      broadcastMiniAndTray(true);
    },
    setMiniShowLyrics: (show) => {
      set({ miniShowLyrics: show });
      persistSettings({ miniShowLyrics: show });
      broadcastMiniAndTray(true);
    },
    setMenuBarShowTitle: (show) => {
      set({ menuBarShowTitle: show });
      persistSettings({ menuBarShowTitle: show });
      broadcastMiniAndTray(true);
    },
    setVisualizerMode: (mode) => {
      set({ visualizerMode: mode });
      persistSettings({ visualizerMode: mode });
    },
    cycleVisualizerMode: () => {
      const order: VisualizerMode[] = ['spectrum', 'oscilloscope', 'vu', 'radial', 'off'];
      const cur = order.indexOf(get().visualizerMode);
      get().setVisualizerMode(order[(cur + 1) % order.length]);
    },
    setTheme: (theme) => {
      set({ theme });
      applyThemeToDom(theme, get().adaptiveTint, get().adaptiveColor);
      persistSettings({ theme });
      broadcastMiniAndTray(true);
    },
    toggleAdaptiveTint: () => {
      const next = !get().adaptiveTint;
      set({ adaptiveTint: next });
      applyThemeToDom(get().theme, next, get().adaptiveColor);
      persistSettings({ adaptiveTint: next });
    },
    toggleQueue: () => set((s) => ({ showQueue: !s.showQueue })),
    toggleEq: () => set((s) => ({ showEq: !s.showEq })),
    setShowSearch: (open) => set({ showSearch: open }),
    setShowSettings: (open, tab) =>
      set((s) => ({ showSettings: open, settingsTab: tab ?? s.settingsTab })),
    setInspectTrackId: (id) => set({ inspectTrackId: id }),

    addFolders: async () => {
      set({ scanning: true, scanProgress: null });
      try {
        const { library, addedTracks } = await window.mtape.addFolders();
        applyLibrary(library);
        if (addedTracks > 0) get().showToast(`已导入 ${addedTracks} 首歌曲`);
      } finally {
        set({ scanning: false, scanProgress: null });
      }
    },

    addDroppedPaths: async (paths) => {
      const lrcFiles = paths.filter((p) => p.toLowerCase().endsWith('.lrc'));
      const otherPaths = paths.filter((p) => !p.toLowerCase().endsWith('.lrc'));

      if (lrcFiles.length > 0 && get().currentTrackId) {
        const ok = await window.mtape.bindLrcPathToTrack(get().currentTrackId!, lrcFiles[0]);
        if (ok) {
          await get().reloadCurrentLyrics();
          get().showToast('已为当前曲目绑定歌词');
        }
      }

      if (otherPaths.length > 0) {
        set({ scanning: true, scanProgress: null });
        try {
          const { library, addedTracks } = await window.mtape.addPaths(otherPaths);
          applyLibrary(library);
          get().showToast(addedTracks > 0 ? `已添加 ${addedTracks} 首歌曲` : '未发现新的音频文件');
        } finally {
          set({ scanning: false, scanProgress: null });
        }
      }
    },

    removeFolder: async (folderPath) => {
      const lib = await window.mtape.removeFolder(folderPath);
      applyLibrary(lib);
      get().showToast('已移除文件夹');
    },

    rescanLibrary: async () => {
      set({ scanning: true, scanProgress: null });
      try {
        const { library, addedTracks } = await window.mtape.rescanLibrary();
        applyLibrary(library);
        get().showToast(addedTracks > 0 ? `扫描完成，新增 ${addedTracks} 首` : '媒体库已是最新');
      } finally {
        set({ scanning: false, scanProgress: null });
      }
    },

    toggleFavorite: async (trackId) => {
      const favorites = await window.mtape.toggleFavorite(trackId);
      set({ favorites });
    },

    updateTrackMeta: async (trackId, patch, pickCover) => {
      const res = await window.mtape.updateTrackMeta(trackId, patch, pickCover);
      if (res.ok) {
        applyLibrary(res.library);
        broadcastMiniAndTray(true);
        get().showToast(pickCover && res.updatedCover ? '已更新封面与信息' : '已保存歌曲信息');
      }
    },

    createPlaylist: async (name) => {
      const playlists = await window.mtape.createPlaylist(name);
      set({ playlists });
      return playlists[playlists.length - 1];
    },
    renamePlaylist: async (id, name) => {
      set({ playlists: await window.mtape.renamePlaylist(id, name) });
    },
    deletePlaylist: async (id) => {
      const playlists = await window.mtape.deletePlaylist(id);
      set((s) => ({
        playlists,
        selectedPlaylistId: s.selectedPlaylistId === id ? null : s.selectedPlaylistId,
        activeNav: s.activeNav === 'playlist' && s.selectedPlaylistId === id ? 'albums' : s.activeNav,
      }));
    },
    addTracksToPlaylist: async (id, trackIds) => {
      set({ playlists: await window.mtape.addTracksToPlaylist(id, trackIds) });
      get().showToast('已加入歌单');
    },
    removeTrackFromPlaylist: async (id, trackId) => {
      set({ playlists: await window.mtape.removeTrackFromPlaylist(id, trackId) });
    },
    reorderPlaylistTracks: async (id, trackIds) => {
      set({ playlists: await window.mtape.reorderPlaylistTracks(id, trackIds) });
    },

    playRadioStation: async (station) => {
      set({
        activeRadio: station,
        activeOnlineTrack: null,
        currentTrackId: null,
        currentTime: 0,
        duration: 0,
        currentLyrics: null,
        waveformPeaks: [],
        abLoop: { a: null, b: null },
        isLoadingAudio: true,
        activeNav: 'deck',
      });
      updateMediaSession(station.name, station.country || '全球网络电台', 'LIVE RADIO', null);
      broadcastMiniAndTray(true);
      try {
        const proxyUrl = `${get().serverUrl}/radio-proxy?url=${encodeURIComponent(station.url)}`;
        await audioEngine.loadAndPlay(proxyUrl, 0, 0.25);
        set({ isPlaying: true, isLoadingAudio: false });
        broadcastMiniAndTray(true);
      } catch {
        set({ isPlaying: false, isLoadingAudio: false });
        get().showToast('该电台流暂时无法连接');
      }
    },

    saveRadioStation: async (station) => {
      const list = await window.mtape.saveRadioStation(station);
      set({ savedRadioStations: list });
      get().showToast('已收藏电台');
    },

    removeRadioStation: async (id) => {
      const list = await window.mtape.removeRadioStation(id);
      set({ savedRadioStations: list });
    },

    playOnlineTrack: async (track, queue) => {
      set({
        activeOnlineTrack: track,
        onlineQueue: queue && queue.length > 0 ? queue : [track],
        activeRadio: null,
        currentTrackId: null,
        currentTime: 0,
        duration: track.duration || 0,
        currentLyrics: null,
        waveformPeaks: [],
        abLoop: { a: null, b: null },
        isLoadingAudio: true,
        activeNav: 'deck',
      });
      updateMediaSession(track.title, track.artist, track.album || track.source.toUpperCase(), track.coverUrl ?? null);
      broadcastMiniAndTray(true);
      try {
        const proxyUrl = `${get().serverUrl}/stream-proxy?url=${encodeURIComponent(track.streamUrl)}`;
        await audioEngine.loadAndPlay(proxyUrl, 0, 0.2);
        set({ isPlaying: true, isLoadingAudio: false });
        broadcastMiniAndTray(true);
      } catch {
        set({ isPlaying: false, isLoadingAudio: false });
        get().showToast('在线音轨加载失败，请重试或换一首');
      }
    },

    saveOnlineTrack: async (track) => {
      set({ savedOnlineTracks: await window.mtape.saveOnlineTrack(track) });
      get().showToast('已收藏到在线音乐');
    },
    removeOnlineTrack: async (id) => {
      set({ savedOnlineTracks: await window.mtape.removeOnlineTrack(id) });
    },
    subscribePodcast: async (feed) => {
      set({ savedPodcasts: await window.mtape.savePodcast(feed) });
      get().showToast(`已订阅「${feed.title}」`);
    },
    unsubscribePodcast: async (id) => {
      set({ savedPodcasts: await window.mtape.removePodcast(id) });
    },
    downloadOnlineTrack: async (track) => {
      get().showToast('正在下载到本地曲库…');
      const res = await window.mtape.downloadOnlineTrack(track);
      if (res.ok && res.library) {
        applyLibrary(res.library);
        get().showToast('已下载并加入本地曲库（~/Music/m-tape Downloads）');
      } else {
        get().showToast(res.error ? `下载失败：${res.error}` : '下载失败');
      }
    },

    playTrack: async (trackId, newQueue) => {
      const track = get().tracks.find((t) => t.id === trackId);
      if (!track) return;

      let queue = get().queue;
      if (newQueue && newQueue.length > 0) queue = [...newQueue];
      else if (!queue.includes(trackId)) queue = [...queue, trackId];
      const queueIndex = queue.indexOf(trackId);

      lastRecordedTrackId = null;
      crossfadeTriggeredForId = null;
      set({
        queue,
        queueIndex,
        currentTrackId: trackId,
        activeRadio: null,
        activeOnlineTrack: null,
        currentTime: 0,
        duration: track.duration || 0,
        abLoop: { a: null, b: null },
        isLoadingAudio: true,
      });

      persistSettings({ lastTrackId: trackId, lastPosition: 0, lastQueue: queue.slice(0, 200) });
      updateMediaSession(track.title, track.artist, track.album, get().getCoverUrl(track.coverFile));
      void loadTrackExtras(track);
      broadcastMiniAndTray(true);

      try {
        const audioUrl = `${get().serverUrl}/audio/${encodeURIComponent(track.id)}`;
        const fadeSec = get().crossfadeSeconds > 0 ? Math.min(1.5, get().crossfadeSeconds * 0.45) : 0.16;
        await audioEngine.loadAndPlay(audioUrl, 0, fadeSec);
        set({ isPlaying: true, isLoadingAudio: false });
        broadcastMiniAndTray(true);
      } catch {
        set({ isPlaying: false, isLoadingAudio: false });
        get().showToast('无法播放该音频文件');
      }
    },

    togglePlay: async () => {
      const { currentTrackId, activeRadio, activeOnlineTrack, isPlaying, queue, tracks } = get();
      if (activeRadio || activeOnlineTrack) {
        if (isPlaying) {
          audioEngine.pause();
          set({ isPlaying: false });
        } else {
          await audioEngine.play();
          set({ isPlaying: true });
        }
        return;
      }
      if (!currentTrackId) {
        const firstId = queue[0] ?? tracks[0]?.id;
        if (firstId) await get().playTrack(firstId);
        return;
      }
      if (isPlaying) {
        audioEngine.pause();
        set({ isPlaying: false });
      } else {
        try {
          await audioEngine.play();
          set({ isPlaying: true });
        } catch {
          await get().playTrack(currentTrackId);
        }
      }
    },

    nextTrack: async (fromEnded = false) => {
      const { activeOnlineTrack, onlineQueue, queue, queueIndex, repeatMode, shuffle, currentTrackId } = get();
      if (activeOnlineTrack && onlineQueue.length > 0) {
        const idx = onlineQueue.findIndex((t) => t.id === activeOnlineTrack.id);
        const nextIdx = (idx + 1) % onlineQueue.length;
        if (nextIdx === 0 && fromEnded && repeatMode === 'off') {
          set({ isPlaying: false });
          return;
        }
        await get().playOnlineTrack(onlineQueue[nextIdx], onlineQueue);
        return;
      }
      if (queue.length === 0) return;

      if (fromEnded && repeatMode === 'one' && currentTrackId) {
        crossfadeTriggeredForId = null;
        audioEngine.seek(0);
        set({ currentTime: 0 });
        await audioEngine.play();
        return;
      }

      if (shuffle && queue.length > 1) {
        let nextIdx = queueIndex;
        while (nextIdx === queueIndex) nextIdx = Math.floor(Math.random() * queue.length);
        await get().playTrack(queue[nextIdx]);
        return;
      }

      const nextIdx = queueIndex + 1;
      if (nextIdx < queue.length) await get().playTrack(queue[nextIdx]);
      else if (repeatMode === 'all' || !fromEnded) await get().playTrack(queue[0]);
      else set({ isPlaying: false });
    },

    prevTrack: async () => {
      const { activeOnlineTrack, onlineQueue, queue, queueIndex, currentTime } = get();
      if (activeOnlineTrack && onlineQueue.length > 0) {
        if (currentTime > 3) {
          get().seekTo(0);
          return;
        }
        const idx = onlineQueue.findIndex((t) => t.id === activeOnlineTrack.id);
        const prevIdx = (idx - 1 + onlineQueue.length) % onlineQueue.length;
        await get().playOnlineTrack(onlineQueue[prevIdx], onlineQueue);
        return;
      }
      if (queue.length === 0) return;
      if (currentTime > 3) {
        get().seekTo(0);
        return;
      }
      await get().playTrack(queue[(queueIndex - 1 + queue.length) % queue.length]);
    },

    seekTo: (seconds) => {
      if (get().activeRadio) return;
      const dur = get().duration || 0;
      const clamped = Math.max(0, Math.min(dur > 0 ? dur : seconds, seconds));
      audioEngine.seek(clamped);
      set({ currentTime: clamped });
      broadcastMiniAndTray(true);
    },

    setSeekingState: (seeking, direction = 0) => {
      set({ isSeeking: seeking, seekDirection: direction });
      broadcastMiniAndTray(true);
    },

    setVolume: (v) => {
      const clamped = Math.max(0, Math.min(1, v));
      audioEngine.setVolume(clamped);
      const muted = clamped === 0;
      audioEngine.setMuted(muted);
      set({ volume: clamped, muted });
      persistSettings({ volume: clamped, muted });
    },
    toggleMute: () => {
      const muted = !get().muted;
      audioEngine.setMuted(muted);
      set({ muted });
      persistSettings({ muted });
    },
    setPlaybackRate: (rate) => {
      audioEngine.setPlaybackRate(rate);
      set({ playbackRate: rate });
      persistSettings({ playbackRate: rate });
    },
    cycleRepeatMode: () => {
      const order: RepeatMode[] = ['all', 'one', 'off'];
      const next = order[(order.indexOf(get().repeatMode) + 1) % order.length];
      set({ repeatMode: next });
      persistSettings({ repeatMode: next });
    },
    toggleShuffle: () => {
      const next = !get().shuffle;
      set({ shuffle: next });
      persistSettings({ shuffle: next });
    },

    cycleAbLoop: () => {
      const { abLoop, currentTime, activeRadio, currentTrackId } = get();
      if (activeRadio || !currentTrackId) return;
      if (abLoop.a === null) {
        set({ abLoop: { a: currentTime, b: null } });
        get().showToast(`已标记循环起点 A：${Math.floor(currentTime / 60)}:${String(Math.floor(currentTime % 60)).padStart(2, '0')}`);
      } else if (abLoop.b === null) {
        if (currentTime > abLoop.a + 0.5) {
          set({ abLoop: { a: abLoop.a, b: currentTime } });
          get().showToast('已开启 A-B 片段循环');
        } else {
          get().showToast('B 点需晚于 A 点');
        }
      } else {
        set({ abLoop: { a: null, b: null } });
        get().showToast('已取消 A-B 循环');
      }
    },
    clearAbLoop: () => set({ abLoop: { a: null, b: null } }),

    enqueueNext: (trackId) => {
      set((s) => {
        const q = s.queue.filter((id) => id !== trackId);
        const insertAt = Math.min(q.length, s.queueIndex + 1);
        q.splice(insertAt, 0, trackId);
        return { queue: q, queueIndex: s.currentTrackId ? q.indexOf(s.currentTrackId) : s.queueIndex };
      });
      get().showToast('已设为下一首播放');
    },
    enqueueEnd: (trackId) => {
      set((s) => (s.queue.includes(trackId) ? s : { queue: [...s.queue, trackId] }));
      get().showToast('已加入播放列表');
    },
    removeFromQueue: (index) => {
      set((s) => {
        const q = s.queue.filter((_, i) => i !== index);
        return { queue: q, queueIndex: s.currentTrackId ? q.indexOf(s.currentTrackId) : -1 };
      });
    },
    moveQueueItem: (fromIndex, toIndex) => {
      set((s) => {
        if (toIndex < 0 || toIndex >= s.queue.length || fromIndex === toIndex) return s;
        const q = [...s.queue];
        const [item] = q.splice(fromIndex, 1);
        q.splice(toIndex, 0, item);
        return { queue: q, queueIndex: s.currentTrackId ? q.indexOf(s.currentTrackId) : -1 };
      });
    },
    clearQueue: () => {
      const cur = get().currentTrackId;
      set({ queue: cur ? [cur] : [], queueIndex: cur ? 0 : -1 });
    },

    setEqEnabled: (enabled) => {
      audioEngine.setEq(enabled, get().eqBands);
      set({ eqEnabled: enabled });
      persistSettings({ eqEnabled: enabled });
    },
    setEqPreset: (presetId) => {
      const preset = EQ_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      audioEngine.setEq(true, preset.bands);
      set({ eqEnabled: true, eqPreset: presetId, eqBands: [...preset.bands] });
      persistSettings({ eqEnabled: true, eqPreset: presetId, eqBands: [...preset.bands] });
    },
    setEqBand: (index, gain) => {
      const bands = [...get().eqBands];
      bands[index] = Math.max(-12, Math.min(12, gain));
      audioEngine.setEq(true, bands);
      set({ eqEnabled: true, eqPreset: 'custom', eqBands: bands });
      persistSettings({ eqEnabled: true, eqPreset: 'custom', eqBands: bands });
    },

    setSleepTimer: (minutes) => {
      if (minutes === null) {
        set({ sleepTimerEndAt: null, sleepAfterCurrentTrack: false });
        get().showToast('已取消睡眠定时');
      } else {
        set({ sleepTimerEndAt: Date.now() + minutes * 60_000, sleepAfterCurrentTrack: false });
        get().showToast(`将在 ${minutes} 分钟后暂停播放`);
      }
    },
    setSleepAfterCurrent: (enabled) => {
      set({ sleepAfterCurrentTrack: enabled, sleepTimerEndAt: null });
      get().showToast(enabled ? '将在本曲播放完毕后暂停' : '已取消曲末暂停');
    },

    reloadCurrentLyrics: async () => {
      const cid = get().currentTrackId;
      if (!cid) return;
      try {
        const res = await fetch(`${get().serverUrl}/lyrics/${encodeURIComponent(cid)}`);
        if (res.ok) {
          const payload = (await res.json()) as LyricsPayload;
          if (get().currentTrackId === cid) {
            set({ currentLyrics: payload });
            broadcastMiniAndTray(true);
          }
        }
      } catch {
        // ignore
      }
    },

    fetchOnlineLyrics: async (targetId) => {
      const cid = targetId ?? get().currentTrackId;
      if (!cid) return;
      set({ fetchingLyrics: true });
      try {
        const res = await window.mtape.fetchOnlineLyrics(cid);
        if (res.ok && res.found) {
          await get().reloadCurrentLyrics();
          get().showToast(res.synced ? '已自动匹配同步歌词' : '已获取纯文本歌词');
        } else {
          get().showToast(res.error ? `搜词失败：${res.error}` : '未在线搜到匹配歌词');
        }
      } finally {
        set({ fetchingLyrics: false });
      }
    },

    adjustLyricOffset: async (deltaMs) => {
      const cid = get().currentTrackId;
      if (!cid) return;
      const next = (get().lyricOffsets[cid] ?? 0) + deltaMs;
      set({ lyricOffsets: await window.mtape.setLyricOffset(cid, next) });
      get().showToast(`歌词偏移 ${next >= 0 ? '+' : ''}${(next / 1000).toFixed(1)}s`);
    },
    resetLyricOffset: async () => {
      const cid = get().currentTrackId;
      if (!cid) return;
      set({ lyricOffsets: await window.mtape.setLyricOffset(cid, 0) });
      get().showToast('歌词偏移已重置');
    },
    importLrcForCurrent: async () => {
      const cid = get().currentTrackId;
      if (!cid) return;
      const ok = await window.mtape.importLrcForTrack(cid);
      if (ok) {
        await get().reloadCurrentLyrics();
        get().showToast('歌词导入成功');
      }
    },

    getCoverUrl: (coverFile) => {
      if (coverFile && get().serverUrl) {
        return `${get().serverUrl}/cover/${encodeURIComponent(coverFile)}`;
      }
      return get().showDefaultCover ? defaultCoverImg : null;
    },

    buildMiniSnapshot: () => {
      const s = get();
      if (s.activeRadio) {
        return {
          title: s.activeRadio.name,
          artist: s.activeRadio.country || '全球网络电台',
          album: 'LIVE RADIO',
          specText: s.activeRadio.bitrate ? `STREAM · ${s.activeRadio.bitrate}kbps` : 'LIVE STREAM',
          coverUrl: null,
          isPlaying: s.isPlaying,
          currentTime: s.currentTime,
          duration: 0,
          playbackRate: 1,
          seekDirection: 0,
          activeLyricText: '',
          activeLyricTranslation: '',
          hardwareModel: s.hardwareModel,
          tapeSkin: s.tapeSkin,
          theme: s.theme,
          miniShowLyrics: s.miniShowLyrics,
          miniAlwaysOnTop: s.miniAlwaysOnTop,
          isRadio: true,
        };
      }
      if (s.activeOnlineTrack) {
        const t = s.activeOnlineTrack;
        return {
          title: t.title,
          artist: t.artist,
          album: t.album || t.source.toUpperCase(),
          specText: `${t.source.toUpperCase()} · ${t.format || 'STREAM'}`,
          coverUrl: t.coverUrl ?? (s.showDefaultCover ? defaultCoverImg : null),
          isPlaying: s.isPlaying,
          currentTime: s.currentTime,
          duration: s.duration,
          playbackRate: s.playbackRate,
          seekDirection: s.seekDirection,
          activeLyricText: '',
          activeLyricTranslation: '',
          hardwareModel: s.hardwareModel,
          tapeSkin: s.tapeSkin,
          theme: s.theme,
          miniShowLyrics: s.miniShowLyrics,
          miniAlwaysOnTop: s.miniAlwaysOnTop,
          isRadio: false,
        };
      }
      const track = s.tracks.find((t) => t.id === s.currentTrackId) ?? null;
      const offsetMs = track ? s.lyricOffsets[track.id] ?? 0 : 0;
      const lyric = getActiveLyricFromPayload(s.currentLyrics, s.currentTime, offsetMs);
      return {
        title: track?.title ?? 'm-tape · 待机',
        artist: track?.artist ?? '放入本地音乐开始播放',
        album: track?.album ?? '',
        specText: track ? formatSpecBadge(track) : 'READY · HI-FI',
        coverUrl: track ? s.getCoverUrl(track.coverFile) : null,
        isPlaying: s.isPlaying,
        currentTime: s.currentTime,
        duration: s.duration,
        playbackRate: s.playbackRate,
        seekDirection: s.seekDirection,
        activeLyricText: lyric.text,
        activeLyricTranslation: lyric.translation,
        hardwareModel: s.hardwareModel,
        tapeSkin: s.tapeSkin,
        theme: s.theme,
        miniShowLyrics: s.miniShowLyrics,
        miniAlwaysOnTop: s.miniAlwaysOnTop,
        isRadio: false,
      };
    },
  };
});
