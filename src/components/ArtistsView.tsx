import React, { useMemo } from 'react';
import { ArrowLeft, Play, UserRound } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { TrackRow } from './TrackRow';
import type { Track } from '../../shared/types';

export const ArtistsView: React.FC = () => {
  const tracks = usePlayerStore((s) => s.tracks);
  const selectedArtist = usePlayerStore((s) => s.selectedArtist);
  const openArtist = usePlayerStore((s) => s.openArtist);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);

  const artists = useMemo(() => {
    const map = new Map<string, { name: string; tracks: Track[]; albums: Set<string>; coverFile?: string }>();
    for (const t of tracks) {
      const name = t.artist || '未知歌手';
      let item = map.get(name);
      if (!item) {
        item = { name, tracks: [], albums: new Set(), coverFile: t.coverFile };
        map.set(name, item);
      }
      item.tracks.push(t);
      if (t.album) item.albums.add(t.album);
      if (!item.coverFile && t.coverFile) item.coverFile = t.coverFile;
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  }, [tracks]);

  const active = selectedArtist ? artists.find((a) => a.name === selectedArtist) ?? null : null;

  if (active) {
    const queueIds = active.tracks.map((t) => t.id);
    const coverUrl = getCoverUrl(active.coverFile);
    return (
      <div className="h-full overflow-y-auto px-8 py-6">
        <button
          onClick={() => openArtist('')}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          返回歌手列表
        </button>

        <div className="flex items-center gap-6 mb-8">
          <div className="w-28 h-28 rounded-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center shrink-0">
            {coverUrl ? (
              <img src={coverUrl} alt={active.name} className="w-full h-full object-cover" />
            ) : (
              <UserRound className="w-10 h-10 text-[var(--text-muted)] opacity-40" />
            )}
          </div>
          <div>
            <div className="text-[11px] font-mono-tech uppercase tracking-[0.16em] text-[var(--text-muted)]">ARTIST</div>
            <h1 className="text-3xl font-bold tracking-tight mt-1">{active.name}</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {active.albums.size} 张专辑 · {active.tracks.length} 首歌曲
            </p>
            <button
              onClick={() => {
                if (queueIds[0]) void playTrack(queueIds[0], queueIds);
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              播放全部
            </button>
          </div>
        </div>

        <div className="space-y-0.5 pb-12">
          {active.tracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queueIds={queueIds} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">歌手</h1>
        <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-tech">{artists.length} 位歌手</p>
      </div>

      {artists.length === 0 ? (
        <div className="h-[50vh] flex flex-col items-center justify-center text-[var(--text-muted)]">
          <UserRound className="w-10 h-10 opacity-30 mb-3" />
          <div className="text-sm">暂无歌手</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 pb-12">
          {artists.map((artist) => {
            const coverUrl = getCoverUrl(artist.coverFile);
            return (
              <div
                key={artist.name}
                onClick={() => openArtist(artist.name)}
                className="group cursor-pointer flex flex-col items-center text-center p-4 rounded-2xl border border-transparent hover:border-[var(--border)] hover:bg-[var(--bg-surface)] transition-colors"
              >
                <div className="w-24 h-24 rounded-full overflow-hidden border border-[var(--border)] bg-[var(--bg-surface)] mb-3 flex items-center justify-center">
                  {coverUrl ? (
                    <img src={coverUrl} alt={artist.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <UserRound className="w-9 h-9 text-[var(--text-muted)] opacity-35" />
                  )}
                </div>
                <div className="text-[13px] font-semibold truncate w-full">{artist.name}</div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{artist.tracks.length} 首</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
