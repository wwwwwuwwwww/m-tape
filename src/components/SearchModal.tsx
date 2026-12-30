import React, { useMemo, useState } from 'react';
import { Disc3, Music2, Search, UserRound } from 'lucide-react';
import { makeAlbumKey, usePlayerStore } from '../store/usePlayerStore';

export const SearchModal: React.FC = () => {
  const showSearch = usePlayerStore((s) => s.showSearch);
  const setShowSearch = usePlayerStore((s) => s.setShowSearch);
  const tracks = usePlayerStore((s) => s.tracks);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const openAlbum = usePlayerStore((s) => s.openAlbum);
  const openArtist = usePlayerStore((s) => s.openArtist);

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        tracks: tracks.slice(0, 8),
        albums: [] as Array<{ key: string; album: string; artist: string }>,
        artists: [] as string[],
      };
    }
    const matchedTracks = tracks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      )
      .slice(0, 10);

    const albumMap = new Map<string, { key: string; album: string; artist: string }>();
    const artistSet = new Set<string>();
    for (const t of tracks) {
      if (t.album.toLowerCase().includes(q)) {
        const key = makeAlbumKey(t);
        if (!albumMap.has(key)) albumMap.set(key, { key, album: t.album, artist: t.albumArtist || t.artist });
      }
      if (t.artist.toLowerCase().includes(q)) artistSet.add(t.artist);
    }

    return {
      tracks: matchedTracks,
      albums: Array.from(albumMap.values()).slice(0, 5),
      artists: Array.from(artistSet).slice(0, 5),
    };
  }, [query, tracks]);

  if (!showSearch) return null;

  const close = () => {
    setShowSearch(false);
    setQuery('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] bg-black/55 backdrop-blur-sm" onClick={close}>
      <div
        className="w-[540px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search className="w-4 h-4 text-[var(--text-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') close();
              if (e.key === 'Enter' && results.tracks[0]) {
                void playTrack(results.tracks[0].id);
                close();
              }
            }}
            placeholder="搜索歌曲、专辑、歌手…"
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <span className="text-[10px] font-mono-tech text-[var(--text-muted)] px-1.5 py-0.5 rounded border border-[var(--border)]">
            ESC
          </span>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {results.albums.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                专辑
              </div>
              {results.albums.map((a) => (
                <button
                  key={a.key}
                  onClick={() => {
                    openAlbum(a.key);
                    close();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <Disc3 className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="text-xs font-medium truncate">{a.album}</span>
                  <span className="text-[11px] text-[var(--text-muted)] truncate">{a.artist}</span>
                </button>
              ))}
            </div>
          )}

          {results.artists.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                歌手
              </div>
              {results.artists.map((artist) => (
                <button
                  key={artist}
                  onClick={() => {
                    openArtist(artist);
                    close();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2.5 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <UserRound className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="text-xs font-medium truncate">{artist}</span>
                </button>
              ))}
            </div>
          )}

          {results.tracks.length > 0 ? (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                歌曲
              </div>
              {results.tracks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    void playTrack(t.id);
                    close();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Music2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-xs font-medium truncate">{t.title}</span>
                      <span className="block text-[10.5px] text-[var(--text-muted)] truncate">
                        {t.artist} · {t.album}
                      </span>
                    </span>
                  </span>
                  <span className="text-[10px] font-mono-tech text-[var(--text-muted)] shrink-0">
                    {t.ext.replace('.', '').toUpperCase()}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">未找到匹配结果</div>
          )}
        </div>
      </div>
    </div>
  );
};
