import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell, Tray } from 'electron';
import { LibraryStore } from './store';
import { startMediaServer } from './mediaServer';
import { computeTrackId, repairInvalidTracks, scanPathsIntoStore } from './scanner';
import { fetchOnlineLyricsFromLrclib, readLyricsFile } from './lyrics';
import {
  downloadOnlineTrackToLibrary,
  fetchArchiveTracks,
  fetchAudiusTracks,
  fetchPodcastEpisodes,
  searchArchiveCollections,
  searchPodcasts,
} from './online';
import type {
  AppSettings,
  FileAssocEntry,
  MiniAction,
  MiniSnapshot,
  OnlineTrack,
  PodcastFeed,
  RadioStation,
  TrackMetaPatch,
} from '../shared/types';

const execFileAsync = promisify(execFile);
const BUNDLE_ID = 'com.mtape.player';

let mainWindow: BrowserWindow | null = null;
let miniWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let store: LibraryStore;
let serverUrl = '';
let mediaServerClose: (() => void) | null = null;
let pendingOpenFiles: string[] = [];
let rendererReady = false;
let lastMiniSnapshot: MiniSnapshot | null = null;
let isQuitting = false;

function resolveResource(name: string): string {
  const candidates = [
    path.join(process.resourcesPath, name),
    path.join(__dirname, '../build', name),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return '';
}

function resolveAppBundlePath(): string {
  if (app.isPackaged) {
    return path.resolve(process.execPath, '../../..');
  }
  const built = path.join(__dirname, '../release/mac-arm64/m-tape.app');
  if (fs.existsSync(built)) return built;
  return '';
}

async function handleOpenFiles(filePaths: string[]) {
  const clean = filePaths.filter((p) => typeof p === 'string' && fs.existsSync(p));
  if (clean.length === 0) return;

  if (!store || !rendererReady || !mainWindow) {
    pendingOpenFiles.push(...clean);
    return;
  }

  await scanPathsIntoStore(store, clean, { registerFolders: false });
  const firstId = computeTrackId(clean[0]);
  mainWindow.webContents.send('app:openAndPlayTrack', {
    library: store.get(),
    trackId: firstId,
  });
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  void handleOpenFiles([filePath]);
});

app.on('before-quit', () => {
  isQuitting = true;
  mediaServerClose?.();
});

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1020,
    minHeight: 660,
    backgroundColor: '#0B0B0D',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 18, y: 18 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.on('did-finish-load', () => {
    rendererReady = true;
    if (pendingOpenFiles.length > 0) {
      const queued = [...pendingOpenFiles];
      pendingOpenFiles = [];
      void handleOpenFiles(queued);
    }
  });

  mainWindow.on('close', (e) => {
    if (process.platform === 'darwin' && !isQuitting && miniWindow && !miniWindow.isDestroyed() && miniWindow.isVisible()) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    rendererReady = false;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    await mainWindow.loadURL(devUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

async function openMiniWindow() {
  const s = store.get().settings;
  if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.setAlwaysOnTop(s.miniAlwaysOnTop, 'floating');
    miniWindow.show();
    miniWindow.focus();
    mainWindow?.hide();
    if (lastMiniSnapshot) miniWindow.webContents.send('mini:state', lastMiniSnapshot);
    return;
  }

  const saved = s.miniBounds;
  miniWindow = new BrowserWindow({
    x: saved?.x,
    y: saved?.y,
    width: saved?.width ?? 420,
    height: saved?.height ?? 310,
    minWidth: 260,
    minHeight: 190,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    resizable: true,
    alwaysOnTop: s.miniAlwaysOnTop,
    skipTaskbar: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });

  if (s.miniAlwaysOnTop) {
    miniWindow.setAlwaysOnTop(true, 'floating');
  }
  miniWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const saveBounds = () => {
    if (!miniWindow || miniWindow.isDestroyed()) return;
    const b = miniWindow.getBounds();
    store.saveSettings({ miniBounds: { x: b.x, y: b.y, width: b.width, height: b.height } });
  };
  miniWindow.on('moved', saveBounds);
  miniWindow.on('resized', saveBounds);

  miniWindow.webContents.on('did-finish-load', () => {
    if (lastMiniSnapshot && miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.webContents.send('mini:state', lastMiniSnapshot);
    }
    miniWindow?.show();
    mainWindow?.hide();
  });

  miniWindow.on('closed', () => {
    miniWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    await miniWindow.loadURL(`${devUrl}?mini=1`);
  } else {
    await miniWindow.loadFile(path.join(__dirname, '../dist/index.html'), { query: { mini: '1' } });
  }
}

function closeMiniWindow() {
  if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.hide();
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else {
    void createWindow();
  }
}

function buildTrayMenu(isPlaying: boolean) {
  return Menu.buildFromTemplate([
    {
      label: isPlaying ? '暂停播放' : '继续播放',
      click: () => mainWindow?.webContents.send('mini:action', 'togglePlay'),
    },
    { label: '上一曲', click: () => mainWindow?.webContents.send('mini:action', 'prev') },
    { label: '下一曲', click: () => mainWindow?.webContents.send('mini:action', 'next') },
    { type: 'separator' },
    {
      label: '打开 Mini 磁带',
      click: () => void openMiniWindow(),
    },
    {
      label: '显示主窗口',
      click: () => closeMiniWindow(),
    },
    { type: 'separator' },
    {
      label: '退出 m-tape',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
}

function setupTray() {
  if (process.platform !== 'darwin') return;
  const iconPath = resolveResource('trayTemplate.png');
  if (!iconPath) return;
  const img = nativeImage.createFromPath(iconPath);
  img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip('m-tape');
  tray.setContextMenu(buildTrayMenu(false));
}

async function queryRadioBrowser(query: string, tag?: string): Promise<RadioStation[]> {
  const mirrors = [
    'https://de1.api.radio-browser.info',
    'https://at1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
  ];
  const params = new URLSearchParams({
    limit: '32',
    hidebroken: 'true',
    order: 'clickcount',
    reverse: 'true',
  });
  if (query.trim()) params.set('name', query.trim());
  if (tag?.trim()) params.set('tag', tag.trim());

  for (const base of mirrors) {
    try {
      const res = await fetch(`${base}/json/stations/search?${params.toString()}`, {
        headers: { 'User-Agent': 'm-tape/2.0' },
      });
      if (!res.ok) continue;
      const raw = (await res.json()) as Array<{
        stationuuid: string;
        name: string;
        url_resolved?: string;
        url?: string;
        country?: string;
        tags?: string;
        favicon?: string;
        bitrate?: number;
      }>;
      return raw
        .filter((s) => (s.url_resolved || s.url) && /^https?:\/\//i.test(s.url_resolved || s.url || ''))
        .map((s) => ({
          id: s.stationuuid,
          name: (s.name || '未命名电台').trim(),
          url: (s.url_resolved || s.url || '').trim(),
          country: s.country || '',
          tags: s.tags || '',
          favicon: s.favicon || '',
          bitrate: s.bitrate || 0,
        }));
    } catch {
      continue;
    }
  }
  return [];
}

function registerIpc() {
  ipcMain.handle('app:getServerUrl', () => serverUrl);
  ipcMain.handle('library:get', () => store.get());

  ipcMain.handle('library:addFolders', async () => {
    if (!mainWindow) return { library: store.get(), addedTracks: 0 };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '添加音乐文件夹',
      properties: ['openDirectory', 'multiSelections'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { library: store.get(), addedTracks: 0 };
    }
    const { addedTracks } = await scanPathsIntoStore(store, result.filePaths, {
      registerFolders: true,
      onProgress: (p) => mainWindow?.webContents.send('library:scanProgress', p),
    });
    return { library: store.get(), addedTracks };
  });

  ipcMain.handle('library:addPaths', async (_e, paths: string[]) => {
    const cleanPaths = paths.filter((p) => typeof p === 'string' && p.length > 0);
    if (cleanPaths.length === 0) return { library: store.get(), addedTracks: 0 };
    const { addedTracks } = await scanPathsIntoStore(store, cleanPaths, {
      registerFolders: true,
      onProgress: (p) => mainWindow?.webContents.send('library:scanProgress', p),
    });
    return { library: store.get(), addedTracks };
  });

  ipcMain.handle('library:removeFolder', (_e, folderPath: string) => {
    const lib = store.get();
    const normalized = path.resolve(folderPath);
    lib.folders = lib.folders.filter((f) => path.resolve(f) !== normalized);
    lib.tracks = lib.tracks.filter(
      (t) => !t.path.startsWith(normalized + path.sep) && path.dirname(t.path) !== normalized
    );
    store.save();
    return store.get();
  });

  ipcMain.handle('library:rescan', async () => {
    const folders = [...store.get().folders];
    if (folders.length === 0) return { library: store.get(), addedTracks: 0 };
    const { addedTracks } = await scanPathsIntoStore(store, folders, {
      registerFolders: false,
      pruneMissingInFolders: true,
      onProgress: (p) => mainWindow?.webContents.send('library:scanProgress', p),
    });
    return { library: store.get(), addedTracks };
  });

  ipcMain.handle('library:toggleFavorite', (_e, trackId: string) => store.toggleFavorite(trackId));
  ipcMain.handle('library:recordPlay', (_e, trackId: string) => store.recordPlay(trackId));
  ipcMain.handle('library:saveSettings', (_e, patch: Partial<AppSettings>) => store.saveSettings(patch));
  ipcMain.handle('library:setLyricOffset', (_e, trackId: string, offsetMs: number) =>
    store.setLyricOffset(trackId, offsetMs)
  );
  ipcMain.handle('library:clearCache', () => ({ ok: true, freedBytes: store.clearCache() }));

  ipcMain.handle('library:importLrcForTrack', async (_e, trackId: string) => {
    if (!mainWindow) return false;
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '导入 LRC 歌词文件',
      properties: ['openFile'],
      filters: [{ name: 'Lyrics', extensions: ['lrc', 'txt'] }],
    });
    if (result.canceled || !result.filePaths[0]) return false;
    try {
      const content = readLyricsFile(result.filePaths[0]);
      store.setCustomLyrics(trackId, content);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('library:bindLrcPathToTrack', (_e, trackId: string, lrcPath: string) => {
    if (!lrcPath || !fs.existsSync(lrcPath)) return false;
    try {
      const content = readLyricsFile(lrcPath);
      store.setCustomLyrics(trackId, content);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('lyrics:fetchOnline', async (_e, trackId: string) => {
    const track = store.getTrackById(trackId);
    if (!track) return { ok: false, found: false, error: '未找到曲目' };
    return fetchOnlineLyricsFromLrclib(store, track);
  });

  ipcMain.handle(
    'track:updateMeta',
    async (_e, trackId: string, patch: TrackMetaPatch, pickCover?: boolean) => {
      let updatedCover: string | undefined;
      if (pickCover && mainWindow) {
        const res = await dialog.showOpenDialog(mainWindow, {
          title: '选择封面图片',
          properties: ['openFile'],
          filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
        });
        if (!res.canceled && res.filePaths[0]) {
          const buf = fs.readFileSync(res.filePaths[0]);
          const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
          const ext = path.extname(res.filePaths[0]).toLowerCase() || '.jpg';
          const outName = `usr_${hash}${ext}`;
          fs.writeFileSync(path.join(store.coversDir, outName), buf);
          updatedCover = outName;
        }
      }
      store.updateTrackMetadata(trackId, patch, updatedCover);
      return { ok: true, library: store.get(), updatedCover };
    }
  );

  ipcMain.handle('playlist:create', (_e, name: string) => store.createPlaylist(name));
  ipcMain.handle('playlist:rename', (_e, id: string, name: string) => store.renamePlaylist(id, name));
  ipcMain.handle('playlist:delete', (_e, id: string) => store.deletePlaylist(id));
  ipcMain.handle('playlist:addTracks', (_e, id: string, trackIds: string[]) =>
    store.addTracksToPlaylist(id, trackIds)
  );
  ipcMain.handle('playlist:removeTrack', (_e, id: string, trackId: string) =>
    store.removeTrackFromPlaylist(id, trackId)
  );
  ipcMain.handle('playlist:reorder', (_e, id: string, trackIds: string[]) =>
    store.reorderPlaylistTracks(id, trackIds)
  );

  ipcMain.handle('radio:search', (_e, query: string, tag?: string) => queryRadioBrowser(query, tag));
  ipcMain.handle('radio:save', (_e, station: RadioStation) => store.saveRadioStation(station));
  ipcMain.handle('radio:remove', (_e, id: string) => store.removeRadioStation(id));

  ipcMain.handle('online:audius', (_e, query: string, genre?: string) => fetchAudiusTracks(query, genre));
  ipcMain.handle('online:archiveSearch', (_e, query: string, category?: string) =>
    searchArchiveCollections(query, category)
  );
  ipcMain.handle('online:archiveTracks', (_e, identifier: string, albumTitle?: string, creator?: string) =>
    fetchArchiveTracks(identifier, albumTitle, creator)
  );
  ipcMain.handle('online:podcastSearch', (_e, term: string) => searchPodcasts(term));
  ipcMain.handle('online:podcastEpisodes', (_e, feedUrl: string, fallbackTitle?: string, fallbackCover?: string) =>
    fetchPodcastEpisodes(feedUrl, fallbackTitle, fallbackCover)
  );
  ipcMain.handle('online:saveTrack', (_e, track: OnlineTrack) => store.saveOnlineTrack(track));
  ipcMain.handle('online:removeTrack', (_e, id: string) => store.removeOnlineTrack(id));
  ipcMain.handle('online:savePodcast', (_e, feed: PodcastFeed) => store.savePodcast(feed));
  ipcMain.handle('online:removePodcast', (_e, id: string) => store.removePodcast(id));
  ipcMain.handle('online:downloadTrack', (_e, track: OnlineTrack) =>
    downloadOnlineTrackToLibrary(store, track)
  );

  ipcMain.handle('shell:revealInFinder', (_e, filePath: string) => {
    if (filePath && fs.existsSync(filePath)) {
      shell.showItemInFolder(filePath);
    }
  });

  ipcMain.handle('assoc:get', async (): Promise<FileAssocEntry[]> => {
    const helper = resolveResource('mtape-assoc');
    if (!helper) return [];
    try {
      const { stdout } = await execFileAsync(helper, ['status', BUNDLE_ID]);
      return JSON.parse(stdout) as FileAssocEntry[];
    } catch {
      return [];
    }
  });

  ipcMain.handle('assoc:set', async (_e, exts: string[]) => {
    const helper = resolveResource('mtape-assoc');
    if (!helper) return { ok: false, entries: [], error: '未找到系统关联工具' };
    const appPath = resolveAppBundlePath();
    try {
      const clean = exts.filter((x) => typeof x === 'string' && x.length > 0);
      const { stdout } = await execFileAsync(helper, ['set', BUNDLE_ID, appPath, ...clean]);
      const entries = JSON.parse(stdout) as FileAssocEntry[];
      return { ok: true, entries };
    } catch (err) {
      return { ok: false, entries: [], error: err instanceof Error ? err.message : String(err) };
    }
  });

  // Mini mode & tray IPC
  ipcMain.handle('mini:open', () => openMiniWindow());
  ipcMain.handle('mini:close', () => closeMiniWindow());
  ipcMain.handle('mini:setAlwaysOnTop', (_e, flag: boolean) => {
    store.saveSettings({ miniAlwaysOnTop: flag });
    if (miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.setAlwaysOnTop(flag, 'floating');
    }
  });

  ipcMain.on('mini:state', (_e, snapshot: MiniSnapshot) => {
    lastMiniSnapshot = snapshot;
    if (miniWindow && !miniWindow.isDestroyed()) {
      miniWindow.webContents.send('mini:state', snapshot);
    }
  });

  ipcMain.on('mini:action', (_e, action: MiniAction) => {
    if (action === 'exitMini' || action === 'showMain') {
      closeMiniWindow();
      return;
    }
    if (action === 'openMini') {
      void openMiniWindow();
      return;
    }
    if (action === 'quit') {
      isQuitting = true;
      app.quit();
      return;
    }
    mainWindow?.webContents.send('mini:action', action);
  });

  ipcMain.on('tray:update', (_e, payload: { title?: string; isPlaying: boolean }) => {
    if (!tray) return;
    const showTitle = store.get().settings.menuBarShowTitle;
    if (showTitle && payload.title) {
      const short = payload.title.length > 22 ? `${payload.title.slice(0, 22)}…` : payload.title;
      tray.setTitle(` ${short}`);
    } else {
      tray.setTitle('');
    }
    tray.setContextMenu(buildTrayMenu(payload.isPlaying));
  });
}

app.whenReady().then(async () => {
  const devIcon = path.join(__dirname, '../build/icon.png');
  if (process.platform === 'darwin' && fs.existsSync(devIcon)) {
    app.dock?.setIcon(devIcon);
  }
  store = new LibraryStore();
  await repairInvalidTracks(store);
  const { server, url } = await startMediaServer(store);
  serverUrl = url;
  mediaServerClose = () => server.close();
  registerIpc();
  setupTray();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
