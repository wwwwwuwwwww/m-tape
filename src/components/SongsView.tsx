import React, { useMemo, useState } from 'react';
import { Music2, Play, Search } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { TrackRow } from './TrackRow';

export const SongsView: React.FC = () => {
  const tracks = usePlayerStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'artist' | 'album' | 'duration' | 'format'>('title');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q
      ? tracks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.artist.toLowerCase().includes(q) ||
            t.album.toLowerCase().includes(q)
        )
      : [...tracks];

    list.sort((a, b) => {
      if (sortBy === 'artist') return a.artist.localeCompare(b.artist, 'zh-CN');
      if (sortBy === 'album') return a.album.localeCompare(b.album, 'zh-CN');
      if (sortBy === 'duration') return (b.duration || 0) - (a.duration || 0);
      if (sortBy === 'format') return a.ext.localeCompare(b.ext);
      return a.title.localeCompare(b.title, 'zh-CN');
    });
    return list;
  }, [tracks, filter, sortBy]);

  const queueIds = filtered.map((t) => t.id);

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">全部歌曲</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-tech">{filtered.length} 首曲目</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="筛选歌名、歌手、专辑…"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-xs outline-none focus:border-[var(--border-strong)] w-52"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
          >
            <option value="title">按歌名</option>
            <option value="artist">按歌手</option>
            <option value="album">按专辑</option>
            <option value="format">按格式</option>
            <option value="duration">按时长</option>
          </select>
          {queueIds.length > 0 && (
            <button
              onClick={() => void playTrack(queueIds[0], queueIds)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              播放
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="h-[50vh] flex flex-col items-center justify-center text-[var(--text-muted)]">
          <Music2 className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-sm">{tracks.length === 0 ? '尚未导入本地音乐' : '没有匹配的歌曲'}</div>
        </div>
      ) : (
        <div className="space-y-0.5 pb-12">
          {filtered.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queueIds={queueIds} />
          ))}
        </div>
      )}
    </div>
  );
};
