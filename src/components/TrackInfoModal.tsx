import React, { useEffect, useState } from 'react';
import { FolderOpen, ImagePlus, Pencil, Save, X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatBytes, formatTime } from '../utils/format';

export const TrackInfoModal: React.FC = () => {
  const inspectTrackId = usePlayerStore((s) => s.inspectTrackId);
  const setInspectTrackId = usePlayerStore((s) => s.setInspectTrackId);
  const tracks = usePlayerStore((s) => s.tracks);
  const updateTrackMeta = usePlayerStore((s) => s.updateTrackMeta);

  const track = inspectTrackId ? tracks.find((t) => t.id === inspectTrackId) ?? null : null;

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [year, setYear] = useState('');
  const [applyCoverToAlbum, setApplyCoverToAlbum] = useState(true);

  useEffect(() => {
    if (!track) return;
    setTitle(track.title);
    setArtist(track.artist);
    setAlbum(track.album);
    setYear(track.year ? String(track.year) : '');
    setEditing(false);
  }, [track]);

  if (!track) return null;

  const rows = [
    ['编码 / 容器', `${track.codec} / ${track.container}`],
    ['无损状态', track.lossless ? '无损 (Lossless)' : '有损 (Lossy)'],
    ['解码方式', track.needsTranscode ? 'FFmpeg 透明解码' : '原生零损直出'],
    ['采样率', track.sampleRate ? `${(track.sampleRate / 1000).toFixed(1)} kHz` : '—'],
    ['位深', track.bitsPerSample ? `${track.bitsPerSample} bit` : '—'],
    ['比特率', track.bitrate ? `${Math.round(track.bitrate / 1000)} kbps` : '—'],
    ['声道', track.channels ? `${track.channels} ch` : '—'],
    ['时长', formatTime(track.duration)],
    ['文件大小', formatBytes(track.size)],
    ['歌词来源', track.hasExternalLrc ? '同目录 .lrc' : track.hasEmbeddedLyrics ? '内嵌歌词' : '无'],
  ];

  const handleSave = async () => {
    await updateTrackMeta(track.id, {
      title,
      artist,
      album,
      year: year.trim() ? Number(year) : undefined,
    });
    setEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm"
      onClick={() => setInspectTrackId(null)}
    >
      <div
        className="w-[480px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold">音频信息与标签编辑</h3>
          <div className="flex items-center gap-1.5">
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-[11px] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                编辑标签
              </button>
            ) : (
              <button
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent)] text-white text-[11px] font-semibold cursor-pointer"
              >
                <Save className="w-3 h-3" />
                保存
              </button>
            )}
            <button onClick={() => setInspectTrackId(null)} className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Editable tags */}
        <div className="space-y-2 mb-4">
          {editing ? (
            <div className="grid grid-cols-1 gap-2">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="歌名" className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs outline-none" />
              <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="歌手" className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs outline-none" />
              <div className="grid grid-cols-[1fr_100px] gap-2">
                <input value={album} onChange={(e) => setAlbum(e.target.value)} placeholder="专辑" className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs outline-none" />
                <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="年份" className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-mono-tech outline-none" />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-4 border-b border-[var(--border)]/60 pb-1.5">
                <span className="text-[var(--text-muted)]">标题</span>
                <span className="font-medium truncate">{track.title}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--border)]/60 pb-1.5">
                <span className="text-[var(--text-muted)]">歌手</span>
                <span className="truncate">{track.artist}</span>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--border)]/60 pb-1.5">
                <span className="text-[var(--text-muted)]">专辑</span>
                <span className="truncate">{track.album}{track.year ? ` (${track.year})` : ''}</span>
              </div>
            </div>
          )}
        </div>

        {/* Technical specs */}
        <div className="space-y-1.5 text-xs">
          {rows.map(([label, val]) => (
            <div key={label} className="flex items-center justify-between gap-4 border-b border-[var(--border)]/45 pb-1">
              <span className="text-[var(--text-muted)] shrink-0">{label}</span>
              <span className="font-mono-tech text-[var(--text-secondary)] text-right truncate">{val}</span>
            </div>
          ))}
        </div>

        <div className="mt-3 p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border)] text-[10px] font-mono-tech text-[var(--text-muted)] break-all">
          {track.path}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => void updateTrackMeta(track.id, { applyCoverToAlbum }, true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              更换本地封面
            </button>
            <label className="inline-flex items-center gap-1 text-[10.5px] text-[var(--text-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={applyCoverToAlbum}
                onChange={(e) => setApplyCoverToAlbum(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              同步整张专辑
            </label>
          </div>
          <button
            onClick={() => void window.mtape.revealInFinder(track.path)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Finder
          </button>
        </div>
      </div>
    </div>
  );
};
