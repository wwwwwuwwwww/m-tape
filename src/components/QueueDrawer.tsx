import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ListMusic,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

export const QueueDrawer: React.FC = () => {
  const showQueue = usePlayerStore((s) => s.showQueue);
  const toggleQueue = usePlayerStore((s) => s.toggleQueue);
  const queue = usePlayerStore((s) => s.queue);
  const tracks = usePlayerStore((s) => s.tracks);
  const playlists = usePlayerStore((s) => s.playlists);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const enqueueEnd = usePlayerStore((s) => s.enqueueEnd);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const moveQueueItem = usePlayerStore((s) => s.moveQueueItem);
  const clearQueue = usePlayerStore((s) => s.clearQueue);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const addTracksToPlaylist = usePlayerStore((s) => s.addTracksToPlaylist);
  const openPlaylist = usePlayerStore((s) => s.openPlaylist);
  const showToast = usePlayerStore((s) => s.showToast);

  const [tab, setTab] = useState<'queue' | 'playlists'>('queue');
  const [showPicker, setShowPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const pickerCandidates = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const inQueue = new Set(queue);
    return tracks
      .filter((t) => !inQueue.has(t.id))
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [tracks, queue, pickerQuery]);

  const handleSaveAsPlaylist = async () => {
    if (queue.length === 0) return;
    const name = `播放列表 ${new Date().toLocaleDateString('zh-CN')}`;
    const pl = await createPlaylist(name);
    if (pl) {
      await addTracksToPlaylist(pl.id, queue);
      showToast(`已存为歌单「${pl.name}」`);
    }
  };

  return (
    <>
      {/* Sleek collapsed pull-tab anchored to the far right edge */}
      <button
        onClick={toggleQueue}
        title={showQueue ? '收起播放列表' : '展开播放列表'}
        className="fixed top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 py-3 px-1.5 rounded-l-xl border border-r-0 border-[var(--border-strong)] bg-[var(--bg-elevated)]/92 backdrop-blur-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/60 shadow-xl transition-all cursor-pointer"
        style={{
          right: showQueue ? '332px' : '0px',
        }}
      >
        {showQueue ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 text-[var(--accent)]" />
        )}
        <ListMusic className="w-3.5 h-3.5" />
        <span
          className="text-[10px] font-mono-tech font-semibold"
          style={{ writingMode: 'vertical-rl' }}
        >
          {queue.length}
        </span>
      </button>

      {/* Slide-in Right Playlist Drawer (collapsed by default) */}
      <aside
        className="fixed top-0 right-0 bottom-[92px] z-40 w-[332px] border-l border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-xl flex flex-col shadow-2xl transition-transform duration-300 ease-out"
        style={{
          transform: showQueue ? 'translateX(0)' : 'translateX(100%)',
          pointerEvents: showQueue ? 'auto' : 'none',
        }}
      >
        {/* Header with tabs */}
        <div className="h-12 px-3.5 border-b border-[var(--border)] flex items-center justify-between shrink-0">
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-base)]/70 p-0.5">
            <button
              onClick={() => setTab('queue')}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors"
              style={{
                background: tab === 'queue' ? 'var(--bg-elevated)' : 'transparent',
                color: tab === 'queue' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              播放列表 ({queue.length})
            </button>
            <button
              onClick={() => setTab('playlists')}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors"
              style={{
                background: tab === 'playlists' ? 'var(--bg-elevated)' : 'transparent',
                color: tab === 'playlists' ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              歌单 ({playlists.length})
            </button>
          </div>

          <button
            onClick={toggleQueue}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            title="收起"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'queue' ? (
          <>
            {/* Quick toolbar */}
            <div className="px-3 py-2 border-b border-[var(--border)]/60 flex items-center justify-between shrink-0">
              <button
                onClick={() => setShowPicker((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/60 cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[var(--accent)]" />
                {showPicker ? '完成添加' : '添加歌曲'}
              </button>
              <div className="flex items-center gap-2 text-[11px]">
                {queue.length > 0 && (
                  <button
                    onClick={() => void handleSaveAsPlaylist()}
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    title="保存为新歌单"
                  >
                    <Save className="w-3 h-3" />
                    存为歌单
                  </button>
                )}
                {queue.length > 1 && (
                  <button
                    onClick={clearQueue}
                    className="text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                  >
                    清空
                  </button>
                )}
              </div>
            </div>

            {/* Inline track picker */}
            {showPicker && (
              <div className="border-b border-[var(--border)] bg-[var(--bg-base)]/50 p-2.5 max-h-[210px] flex flex-col shrink-0">
                <div className="relative mb-2">
                  <Search className="w-3 h-3 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="从媒体库添加歌曲…"
                    className="w-full pl-7 pr-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[11px] outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="overflow-y-auto space-y-0.5">
                  {pickerCandidates.length === 0 ? (
                    <div className="py-3 text-center text-[11px] text-[var(--text-muted)]">
                      {tracks.length === 0 ? '媒体库为空' : '全部匹配歌曲已在列表中'}
                    </div>
                  ) : (
                    pickerCandidates.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => enqueueEnd(t.id)}
                        className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[var(--bg-hover)] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-medium truncate">{t.title}</div>
                          <div className="text-[10px] text-[var(--text-muted)] truncate">{t.artist}</div>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Queue list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {queue.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-xs text-[var(--text-muted)] px-6 text-center gap-1.5">
                  <ListMusic className="w-7 h-7 opacity-30" />
                  <span>播放列表为空</span>
                  <span className="text-[11px] opacity-75">点击上方「添加歌曲」或在曲库点 + 加入</span>
                </div>
              ) : (
                queue.map((id, idx) => {
                  const t = byId.get(id);
                  if (!t) return null;
                  const isCurrent = id === currentTrackId;
                  return (
                    <div
                      key={`${id}-${idx}`}
                      className="group flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                      style={{ background: isCurrent ? 'var(--accent-soft)' : undefined }}
                    >
                      <button
                        onClick={() => void playTrack(t.id)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className="text-xs font-medium truncate"
                          style={{ color: isCurrent ? 'var(--accent)' : 'var(--text-primary)' }}
                        >
                          {t.title}
                        </div>
                        <div className="text-[10.5px] text-[var(--text-muted)] truncate">{t.artist}</div>
                      </button>
                      <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)] group-hover:hidden">
                        {formatTime(t.duration)}
                      </span>
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          onClick={() => moveQueueItem(idx, idx - 1)}
                          disabled={idx === 0}
                          className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => moveQueueItem(idx, idx + 1)}
                          disabled={idx === queue.length - 1}
                          className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => removeFromQueue(idx)}
                          className="p-0.5 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {playlists.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-xs text-[var(--text-muted)]">
                暂无自定义歌单
              </div>
            ) : (
              playlists.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => {
                    openPlaylist(pl.id);
                    toggleQueue();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/60 hover:border-[var(--border-strong)] flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{pl.name}</div>
                    <div className="text-[10.5px] font-mono-tech text-[var(--text-muted)] mt-0.5">
                      {pl.trackIds.length} 首歌曲
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                </button>
              ))
            )}
          </div>
        )}
      </aside>
    </>
  );
};
