import React, { useState } from 'react';
import {
  FolderOpen,
  Heart,
  Info,
  ListPlus,
  MoreHorizontal,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Track } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatSpecBadge, formatTime } from '../utils/format';

interface TrackRowProps {
  track: Track;
  index?: number;
  queueIds: string[];
  showCover?: boolean;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  queueIds,
  showCover = true,
  onRemoveFromPlaylist,
}) => {
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const favorites = usePlayerStore((s) => s.favorites);
  const playlists = usePlayerStore((s) => s.playlists);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const enqueueNext = usePlayerStore((s) => s.enqueueNext);
  const enqueueEnd = usePlayerStore((s) => s.enqueueEnd);
  const addTracksToPlaylist = usePlayerStore((s) => s.addTracksToPlaylist);
  const setInspectTrackId = usePlayerStore((s) => s.setInspectTrackId);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentTrackId === track.id;
  const isFav = favorites.includes(track.id);
  const coverUrl = showCover ? getCoverUrl(track.coverFile) : null;

  return (
    <div
      onDoubleClick={() => void playTrack(track.id, queueIds)}
      className="relative group flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-[var(--bg-hover)]"
      style={{
        background: isCurrent ? 'var(--accent-soft)' : undefined,
      }}
    >
      {/* Index / play indicator */}
      <button
        onClick={() => void playTrack(track.id, queueIds)}
        className="w-6 shrink-0 flex items-center justify-center text-xs font-mono-tech cursor-pointer"
        style={{ color: isCurrent ? 'var(--accent)' : 'var(--text-muted)' }}
      >
        <span className="group-hover:hidden">
          {isCurrent && isPlaying ? '▮▮' : index !== undefined ? String(index + 1).padStart(2, '0') : '·'}
        </span>
        <Play className="w-3.5 h-3.5 hidden group-hover:block fill-current" />
      </button>

      {/* Cover */}
      {showCover && (
        <div className="w-9 h-9 rounded-md overflow-hidden bg-[var(--bg-surface)] border border-[var(--border)] shrink-0 flex items-center justify-center">
          {coverUrl ? (
            <img src={coverUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <span className="text-[10px] font-mono-tech text-[var(--text-muted)]">
              {track.ext.replace('.', '').toUpperCase()}
            </span>
          )}
        </div>
      )}

      {/* Title & Artist */}
      <div className="flex-1 min-w-0">
        <div
          className="text-[13px] font-medium truncate"
          style={{ color: isCurrent ? 'var(--accent)' : 'var(--text-primary)' }}
        >
          {track.title}
        </div>
        <div className="text-[11.5px] text-[var(--text-muted)] truncate">
          {track.artist}
          {track.album ? ` · ${track.album}` : ''}
        </div>
      </div>

      {/* Spec badge */}
      <div className="hidden md:flex items-center px-2 py-0.5 rounded border border-[var(--border)] text-[10px] font-mono-tech text-[var(--text-muted)] shrink-0">
        {formatSpecBadge(track)}
      </div>

      {/* Quick add to right playlist */}
      <button
        onClick={() => enqueueEnd(track.id)}
        className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--accent)] transition-opacity cursor-pointer"
        title="加入播放列表"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>

      {/* Favorite */}
      <button
        onClick={() => void toggleFavorite(track.id)}
        className={`p-1.5 rounded-full transition-opacity cursor-pointer ${
          isFav ? 'opacity-100 text-[var(--accent)]' : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
        title={isFav ? '取消喜欢' : '喜欢'}
      >
        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
      </button>

      {/* Duration */}
      <div className="w-11 text-right text-[11.5px] font-mono-tech text-[var(--text-muted)] shrink-0">
        {formatTime(track.duration)}
      </div>

      {/* Context menu button */}
      <div className="relative">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
          }}
          className="p-1 rounded opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-7 z-50 w-48 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl py-1.5 text-xs">
              <button
                onClick={() => {
                  enqueueNext(track.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
              >
                <ListPlus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                下一首播放
              </button>
              <button
                onClick={() => {
                  enqueueEnd(track.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                添加到播放队列
              </button>

              {playlists.length > 0 && (
                <>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <div className="px-3 py-1 text-[10px] text-[var(--text-muted)]">添加到歌单</div>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={() => {
                        void addTracksToPlaylist(pl.id, [track.id]);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 text-left truncate hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {pl.name}
                    </button>
                  ))}
                </>
              )}

              <div className="my-1 border-t border-[var(--border)]" />
              <button
                onClick={() => {
                  setInspectTrackId(track.id);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                音频信息
              </button>
              <button
                onClick={() => {
                  void window.mtape.revealInFinder(track.path);
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                在 Finder 中显示
              </button>
              {onRemoveFromPlaylist && (
                <>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    onClick={() => {
                      onRemoveFromPlaylist();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-[var(--bg-hover)] text-left text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    从歌单移除
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
