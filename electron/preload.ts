import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  AppSettings,
  LibraryData,
  MiniAction,
  MiniSnapshot,
  MtapeAPI,
  OnlineTrack,
  PodcastFeed,
  RadioStation,
  ScanProgress,
  TrackMetaPatch,
} from '../shared/types';

const api: MtapeAPI = {
  getServerUrl: () => ipcRenderer.invoke('app:getServerUrl'),
  getLibrary: () => ipcRenderer.invoke('library:get'),
  addFolders: () => ipcRenderer.invoke('library:addFolders'),
  addPaths: (paths: string[]) => ipcRenderer.invoke('library:addPaths', paths),
  removeFolder: (folderPath: string) => ipcRenderer.invoke('library:removeFolder', folderPath),
  rescanLibrary: () => ipcRenderer.invoke('library:rescan'),
  toggleFavorite: (trackId: string) => ipcRenderer.invoke('library:toggleFavorite', trackId),
  recordPlay: (trackId: string) => ipcRenderer.invoke('library:recordPlay', trackId),
  saveSettings: (patch: Partial<AppSettings>) => ipcRenderer.invoke('library:saveSettings', patch),
  setLyricOffset: (trackId: string, offsetMs: number) =>
    ipcRenderer.invoke('library:setLyricOffset', trackId, offsetMs),
  importLrcForTrack: (trackId: string) => ipcRenderer.invoke('library:importLrcForTrack', trackId),
  bindLrcPathToTrack: (trackId: string, lrcPath: string) =>
    ipcRenderer.invoke('library:bindLrcPathToTrack', trackId, lrcPath),
  fetchOnlineLyrics: (trackId: string) => ipcRenderer.invoke('lyrics:fetchOnline', trackId),
  updateTrackMeta: (trackId: string, patch: TrackMetaPatch, pickCover?: boolean) =>
    ipcRenderer.invoke('track:updateMeta', trackId, patch, pickCover),
  clearCache: () => ipcRenderer.invoke('library:clearCache'),
  createPlaylist: (name: string) => ipcRenderer.invoke('playlist:create', name),
  renamePlaylist: (id: string, name: string) => ipcRenderer.invoke('playlist:rename', id, name),
  deletePlaylist: (id: string) => ipcRenderer.invoke('playlist:delete', id),
  addTracksToPlaylist: (id: string, trackIds: string[]) =>
    ipcRenderer.invoke('playlist:addTracks', id, trackIds),
  removeTrackFromPlaylist: (id: string, trackId: string) =>
    ipcRenderer.invoke('playlist:removeTrack', id, trackId),
  reorderPlaylistTracks: (id: string, trackIds: string[]) =>
    ipcRenderer.invoke('playlist:reorder', id, trackIds),
  searchRadioStations: (query: string, tag?: string) =>
    ipcRenderer.invoke('radio:search', query, tag),
  saveRadioStation: (station: RadioStation) => ipcRenderer.invoke('radio:save', station),
  removeRadioStation: (id: string) => ipcRenderer.invoke('radio:remove', id),
  fetchAudiusTracks: (query: string, genre?: string) => ipcRenderer.invoke('online:audius', query, genre),
  searchArchiveCollections: (query: string, category?: string) =>
    ipcRenderer.invoke('online:archiveSearch', query, category),
  fetchArchiveTracks: (identifier: string, albumTitle?: string, creator?: string) =>
    ipcRenderer.invoke('online:archiveTracks', identifier, albumTitle, creator),
  searchPodcasts: (term: string) => ipcRenderer.invoke('online:podcastSearch', term),
  fetchPodcastEpisodes: (feedUrl: string, fallbackTitle?: string, fallbackCover?: string) =>
    ipcRenderer.invoke('online:podcastEpisodes', feedUrl, fallbackTitle, fallbackCover),
  saveOnlineTrack: (track: OnlineTrack) => ipcRenderer.invoke('online:saveTrack', track),
  removeOnlineTrack: (id: string) => ipcRenderer.invoke('online:removeTrack', id),
  savePodcast: (feed: PodcastFeed) => ipcRenderer.invoke('online:savePodcast', feed),
  removePodcast: (id: string) => ipcRenderer.invoke('online:removePodcast', id),
  downloadOnlineTrack: (track: OnlineTrack) => ipcRenderer.invoke('online:downloadTrack', track),
  revealInFinder: (filePath: string) => ipcRenderer.invoke('shell:revealInFinder', filePath),
  getFileAssociations: () => ipcRenderer.invoke('assoc:get'),
  setFileAssociations: (exts: string[]) => ipcRenderer.invoke('assoc:set', exts),
  openMiniMode: () => ipcRenderer.invoke('mini:open'),
  closeMiniMode: () => ipcRenderer.invoke('mini:close'),
  setMiniAlwaysOnTop: (flag: boolean) => ipcRenderer.invoke('mini:setAlwaysOnTop', flag),
  broadcastMiniState: (snapshot: MiniSnapshot) => ipcRenderer.send('mini:state', snapshot),
  sendMiniAction: (action: MiniAction) => ipcRenderer.send('mini:action', action),
  onMiniState: (cb: (snapshot: MiniSnapshot) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, snapshot: MiniSnapshot) => cb(snapshot);
    ipcRenderer.on('mini:state', listener);
    return () => {
      ipcRenderer.removeListener('mini:state', listener);
    };
  },
  onMiniAction: (cb: (action: MiniAction) => void) => {
    const listener = (_e: Electron.IpcRendererEvent, action: MiniAction) => cb(action);
    ipcRenderer.on('mini:action', listener);
    return () => {
      ipcRenderer.removeListener('mini:action', listener);
    };
  },
  updateTrayState: (payload: { title?: string; isPlaying: boolean }) =>
    ipcRenderer.send('tray:update', payload),
  getPathForFile: (file: File) => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return (file as File & { path?: string }).path ?? '';
    }
  },
  onScanProgress: (cb: (progress: ScanProgress) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: ScanProgress) => cb(progress);
    ipcRenderer.on('library:scanProgress', listener);
    return () => {
      ipcRenderer.removeListener('library:scanProgress', listener);
    };
  },
  onOpenAndPlayTrack: (cb: (payload: { library: LibraryData; trackId: string }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: { library: LibraryData; trackId: string }) =>
      cb(payload);
    ipcRenderer.on('app:openAndPlayTrack', listener);
    return () => {
      ipcRenderer.removeListener('app:openAndPlayTrack', listener);
    };
  },
};

contextBridge.exposeInMainWorld('mtape', api);
