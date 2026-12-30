import React, { useMemo, useState } from 'react';
import { Clock, Flame, Heart, ListMusic, Pencil, Play, Trash2 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { TrackRow } from './TrackRow';

export const SmartOrPlaylistView: React.FC<{ mode: 'favorites' | 'recent' | 'mostPlayed' | 'playlist' }> = ({
  mode,
}) => {
  const tracks = usePlayerStore((s) => s.tracks);
  const favorites = usePlayerStore((s) => s.favorites);
  const playHistory = usePlayerStore((s) => s.playHistory);
  const playCounts = usePlayerStore((s) => s.playCounts);
  const playlists = usePlayerStore((s) => s.playlists);
  const selectedPlaylistId = usePlayerStore((s) => s.selectedPlaylistId);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const renamePlaylist = usePlayerStore((s) => s.renamePlaylist);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);
  const removeTrackFromPlaylist = usePlayerStore((s) => s.removeTrackFromPlaylist);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const playlist = mode === 'playlist' ? playlists.find((p) => p.id === selectedPlaylistId) ?? null : null;

  const list = useMemo(() => {
    const byId = new Map(tracks.map((t) => [t.id, t]));
    if (mode === 'favorites') {
      return favorites.map((id) => byId.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    }
    if (mode === 'recent') {
      return playHistory.map((h) => byId.get(h.trackId)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    }
    if (mode === 'mostPlayed') {
      return tracks
        .filter((t) => (playCounts[t.id] ?? 0) > 0)
        .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0));
    }
    if (playlist) {
      return playlist.trackIds.map((id) => byId.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
    }
    return [];
  }, [mode, tracks, favorites, playHistory, playCounts, playlist]);

  const title =
    mode === 'favorites'
      ? '我喜欢的'
      : mode === 'recent'
        ? '最近播放'
        : mode === 'mostPlayed'
          ? '最常播放'
          : playlist?.name ?? '歌单';

  const Icon =
    mode === 'favorites'
      ? Heart
      : mode === 'recent'
        ? Clock
        : mode === 'mostPlayed'
          ? Flame
          : ListMusic;

  const queueIds = list.map((t) => t.id);

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            {editingName && playlist ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void renamePlaylist(playlist.id, nameDraft);
                  setEditingName(false);
                }}
              >
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={() => {
                    void renamePlaylist(playlist.id, nameDraft);
                    setEditingName(false);
                  }}
                  className="text-2xl font-bold bg-transparent border-b border-[var(--accent)] outline-none"
                />
              </form>
            ) : (
              <h1 className="text-2xl font-bold tracking-tight truncate">{title}</h1>
            )}
            <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-tech">{list.length} 首歌曲</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {playlist && (
            <>
              <button
                onClick={() => {
                  setNameDraft(playlist.name);
                  setEditingName(true);
                }}
                className="p-2 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                title="重命名歌单"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => void deletePlaylist(playlist.id)}
                className="p-2 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                title="删除歌单"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {queueIds.length > 0 && (
            <button
              onClick={() => void playTrack(queueIds[0], queueIds)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              播放全部
            </button>
          )}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="h-[46vh] flex flex-col items-center justify-center text-[var(--text-muted)]">
          <Icon className="w-9 h-9 opacity-25 mb-3" />
          <div className="text-sm">这里还没有歌曲</div>
        </div>
      ) : (
        <div className="space-y-0.5 pb-12">
          {list.map((track, idx) => (
            <TrackRow
              key={`${track.id}-${idx}`}
              track={track}
              index={idx}
              queueIds={queueIds}
              onRemoveFromPlaylist={
                playlist ? () => void removeTrackFromPlaylist(playlist.id, track.id) : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
