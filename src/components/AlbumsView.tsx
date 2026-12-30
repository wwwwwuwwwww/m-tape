import React, { useMemo, useState } from 'react';
import { ArrowLeft, Disc3, Play, Shuffle } from 'lucide-react';
import { makeAlbumKey, usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../../shared/types';
import { TrackRow } from './TrackRow';
import { formatTotalDuration } from '../utils/format';

interface AlbumGroup {
  key: string;
  album: string;
  artist: string;
  year?: number;
  coverFile?: string;
  tracks: Track[];
  totalDuration: number;
}

export const AlbumsView: React.FC = () => {
  const tracks = usePlayerStore((s) => s.tracks);
  const selectedAlbumKey = usePlayerStore((s) => s.selectedAlbumKey);
  const openAlbum = usePlayerStore((s) => s.openAlbum);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);

  const [sortBy, setSortBy] = useState<'name' | 'artist' | 'year' | 'count'>('name');

  const albums = useMemo(() => {
    const map = new Map<string, AlbumGroup>();
    for (const t of tracks) {
      const key = makeAlbumKey(t);
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          album: t.album || '未知专辑',
          artist: t.albumArtist || t.artist || '未知歌手',
          year: t.year,
          coverFile: t.coverFile,
          tracks: [],
          totalDuration: 0,
        };
        map.set(key, group);
      }
      group.tracks.push(t);
      group.totalDuration += t.duration || 0;
      if (!group.coverFile && t.coverFile) group.coverFile = t.coverFile;
      if (!group.year && t.year) group.year = t.year;
    }

    const arr = Array.from(map.values());
    for (const a of arr) {
      a.tracks.sort((x, y) => {
        const d = (x.discNo ?? 1) - (y.discNo ?? 1);
        if (d !== 0) return d;
        const n = (x.trackNo ?? 999) - (y.trackNo ?? 999);
        if (n !== 0) return n;
        return x.title.localeCompare(y.title, 'zh-CN');
      });
    }

    arr.sort((a, b) => {
      if (sortBy === 'artist') return a.artist.localeCompare(b.artist, 'zh-CN');
      if (sortBy === 'year') return (b.year ?? 0) - (a.year ?? 0);
      if (sortBy === 'count') return b.tracks.length - a.tracks.length;
      return a.album.localeCompare(b.album, 'zh-CN');
    });
    return arr;
  }, [tracks, sortBy]);

  const activeAlbum = selectedAlbumKey ? albums.find((a) => a.key === selectedAlbumKey) ?? null : null;

  if (activeAlbum) {
    const coverUrl = getCoverUrl(activeAlbum.coverFile);
    const queueIds = activeAlbum.tracks.map((t) => t.id);

    return (
      <div className="h-full overflow-y-auto px-8 py-6">
        <button
          onClick={() => openAlbum('')}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回专辑列表
        </button>

        <div className="flex flex-col sm:flex-row gap-7 mb-8">
          <div
            className="w-48 h-48 rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] shrink-0 flex items-center justify-center"
            style={{ boxShadow: 'var(--shadow-deck)' }}
          >
            {coverUrl ? (
              <img src={coverUrl} alt={activeAlbum.album} className="w-full h-full object-cover" />
            ) : (
              <Disc3 className="w-14 h-14 text-[var(--text-muted)] opacity-35" />
            )}
          </div>
          <div className="flex flex-col justify-end min-w-0">
            <div className="text-[11px] font-mono-tech uppercase tracking-[0.16em] text-[var(--text-muted)]">
              ALBUM
            </div>
            <h1 className="text-3xl font-bold tracking-tight mt-1.5 truncate">{activeAlbum.album}</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {activeAlbum.artist}
              {activeAlbum.year ? ` · ${activeAlbum.year}` : ''}
              {` · ${activeAlbum.tracks.length} 首 · ${formatTotalDuration(activeAlbum.totalDuration)}`}
            </p>
            <div className="flex items-center gap-2.5 mt-5">
              <button
                onClick={() => {
                  if (queueIds[0]) void playTrack(queueIds[0], queueIds);
                }}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                播放专辑
              </button>
              <button
                onClick={() => {
                  if (queueIds.length === 0) return;
                  const rand = queueIds[Math.floor(Math.random() * queueIds.length)];
                  toggleShuffle();
                  void playTrack(rand, queueIds);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                随机播放
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-0.5 pb-12">
          {activeAlbum.tracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queueIds={queueIds} showCover={false} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">专辑</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-tech">{albums.length} 张专辑</p>
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] outline-none cursor-pointer"
        >
          <option value="name">按专辑名</option>
          <option value="artist">按歌手</option>
          <option value="year">按年份</option>
          <option value="count">按曲目数</option>
        </select>
      </div>

      {albums.length === 0 ? (
        <div className="h-[50vh] flex flex-col items-center justify-center text-center text-[var(--text-muted)]">
          <Disc3 className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-sm">媒体库还是空的</div>
          <p className="text-xs mt-1">点击左下角「添加文件夹」或直接拖入音乐文件</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 pb-12">
          {albums.map((album) => {
            const coverUrl = getCoverUrl(album.coverFile);
            return (
              <div
                key={album.key}
                onClick={() => openAlbum(album.key)}
                className="group cursor-pointer flex flex-col"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-surface)] mb-2.5 flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5">
                  {coverUrl ? (
                    <img src={coverUrl} alt={album.album} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <Disc3 className="w-12 h-12 text-[var(--text-muted)] opacity-30" />
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const ids = album.tracks.map((t) => t.id);
                      if (ids[0]) void playTrack(ids[0], ids);
                    }}
                    className="absolute right-2.5 bottom-2.5 w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                    title="播放专辑"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                </div>
                <div className="text-[13px] font-semibold truncate">{album.album}</div>
                <div className="text-[11.5px] text-[var(--text-muted)] truncate mt-0.5">
                  {album.artist} · {album.tracks.length} 首
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
