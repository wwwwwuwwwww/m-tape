import React, { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { LYRIC_STYLE_ORDER } from '../shared/types';
import { usePlayerStore } from './store/usePlayerStore';
import { Sidebar } from './components/Sidebar';
import { DeckStage } from './components/DeckStage';
import { AlbumsView } from './components/AlbumsView';
import { ArtistsView } from './components/ArtistsView';
import { SongsView } from './components/SongsView';
import { FoldersView } from './components/FoldersView';
import { OnlineMusicView } from './components/OnlineMusicView';
import { SmartOrPlaylistView } from './components/PlaylistView';
import { TransportBar } from './components/TransportBar';
import { QueueDrawer } from './components/QueueDrawer';
import { EqualizerPopover } from './components/EqualizerPopover';
import { SearchModal } from './components/SearchModal';
import { TrackInfoModal } from './components/TrackInfoModal';
import { SettingsModal } from './components/SettingsModal';

export const App: React.FC = () => {
  const init = usePlayerStore((s) => s.init);
  const activeNav = usePlayerStore((s) => s.activeNav);
  const scanning = usePlayerStore((s) => s.scanning);
  const scanProgress = usePlayerStore((s) => s.scanProgress);
  const toast = usePlayerStore((s) => s.toast);
  const addDroppedPaths = usePlayerStore((s) => s.addDroppedPaths);

  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    void init();
  }, [init]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        usePlayerStore.getState().setShowSearch(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        void window.mtape.openMiniMode();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        usePlayerStore.getState().setShowSettings(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        const s = usePlayerStore.getState();
        s.setLyricFontSize(s.lyricFontSize + 0.05);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '-') {
        e.preventDefault();
        const s = usePlayerStore.getState();
        s.setLyricFontSize(s.lyricFontSize - 0.05);
        return;
      }

      if (inInput) return;

      const s = usePlayerStore.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        void s.togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        s.seekTo(s.currentTime + (e.shiftKey ? 15 : 5));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        s.seekTo(s.currentTime - (e.shiftKey ? 15 : 5));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        s.setVolume(s.volume + 0.05);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        s.setVolume(s.volume - 0.05);
      } else if (e.key.toLowerCase() === 'm') {
        s.toggleMute();
      } else if (e.key.toLowerCase() === 'l') {
        const idx = LYRIC_STYLE_ORDER.findIndex((o) => o.id === s.lyricStyle);
        const next = LYRIC_STYLE_ORDER[(idx + 1) % LYRIC_STYLE_ORDER.length];
        s.setActiveNav('deck');
        s.setLyricStyle(next.id);
        s.showToast(`歌词样式：${next.label}`);
      } else if (e.key.toLowerCase() === 'v') {
        s.cycleVisualizerMode();
      } else if (e.key.toLowerCase() === 'q') {
        s.toggleQueue();
      } else if (e.key.toLowerCase() === 'f' && s.currentTrackId) {
        void s.toggleFavorite(s.currentTrackId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    const paths = files.map((f) => window.mtape.getPathForFile(f)).filter(Boolean);
    if (paths.length > 0) {
      void addDroppedPaths(paths);
    }
  };

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--bg-base)] text-[var(--text-primary)] relative"
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragOver) setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="h-7 shrink-0 drag-region" />
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeNav === 'deck' && <DeckStage />}
            {activeNav === 'albums' && <AlbumsView />}
            {activeNav === 'artists' && <ArtistsView />}
            {activeNav === 'songs' && <SongsView />}
            {activeNav === 'folders' && <FoldersView />}
            {activeNav === 'radio' && <OnlineMusicView />}
            {activeNav === 'favorites' && <SmartOrPlaylistView mode="favorites" />}
            {activeNav === 'recent' && <SmartOrPlaylistView mode="recent" />}
            {activeNav === 'mostPlayed' && <SmartOrPlaylistView mode="mostPlayed" />}
            {activeNav === 'playlist' && <SmartOrPlaylistView mode="playlist" />}
          </div>
        </main>
      </div>

      <TransportBar />

      <QueueDrawer />
      <EqualizerPopover />
      <SearchModal />
      <TrackInfoModal />
      <SettingsModal />

      {dragOver && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="px-10 py-8 rounded-3xl border-2 border-dashed border-[var(--accent)] bg-[var(--bg-surface)] flex flex-col items-center gap-3">
            <Upload className="w-8 h-8 text-[var(--accent)]" />
            <div className="text-sm font-semibold">松开导入音乐文件、文件夹或 .lrc 歌词</div>
          </div>
        </div>
      )}

      {scanning && (
        <div className="fixed top-4 right-5 z-50 px-3.5 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-xl text-xs font-mono-tech flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
          <span>
            扫描中 {scanProgress ? `${scanProgress.current}/${scanProgress.total}` : '…'}
          </span>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-[106px] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-xl text-xs font-medium pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
};
export default App;
