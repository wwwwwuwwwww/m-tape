import React, { useMemo, useState } from 'react';
import { Folder, FolderPlus, RefreshCw, Trash2 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { TrackRow } from './TrackRow';

export const FoldersView: React.FC = () => {
  const folders = usePlayerStore((s) => s.folders);
  const tracks = usePlayerStore((s) => s.tracks);
  const addFolders = usePlayerStore((s) => s.addFolders);
  const removeFolder = usePlayerStore((s) => s.removeFolder);
  const rescanLibrary = usePlayerStore((s) => s.rescanLibrary);
  const scanning = usePlayerStore((s) => s.scanning);

  const [selectedDir, setSelectedDir] = useState<string | null>(null);

  const dirGroups = useMemo(() => {
    const map = new Map<string, typeof tracks>();
    for (const t of tracks) {
      const arr = map.get(t.dir) ?? [];
      arr.push(t);
      map.set(t.dir, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [tracks]);

  const activeDir = selectedDir && dirGroups.some(([d]) => d === selectedDir) ? selectedDir : dirGroups[0]?.[0] ?? null;
  const activeTracks = activeDir ? dirGroups.find(([d]) => d === activeDir)?.[1] ?? [] : [];
  const queueIds = activeTracks.map((t) => t.id);

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">本地文件夹</h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-tech">
            {folders.length} 个已关联目录 · {tracks.length} 首曲目
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void rescanLibrary()}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs hover:bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            重新扫描
          </button>
          <button
            onClick={() => void addFolders()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            添加文件夹
          </button>
        </div>
      </div>

      {/* Registered root folders */}
      {folders.length > 0 && (
        <div className="mb-6 space-y-1.5">
          {folders.map((folder) => (
            <div
              key={folder}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Folder className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span className="text-xs font-mono-tech truncate">{folder}</span>
              </div>
              <button
                onClick={() => void removeFolder(folder)}
                className="p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                title="移除文件夹"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {dirGroups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5 pb-12">
          <div className="space-y-1">
            {dirGroups.map(([dir, list]) => {
              const name = dir.split('/').filter(Boolean).pop() || dir;
              const isActive = dir === activeDir;
              return (
                <button
                  key={dir}
                  onClick={() => setSelectedDir(dir)}
                  className="w-full px-3 py-2 rounded-lg text-left transition-colors cursor-pointer"
                  style={{
                    background: isActive ? 'var(--accent-soft)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-primary)',
                  }}
                >
                  <div className="text-xs font-medium truncate">{name}</div>
                  <div className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">{list.length} 首</div>
                </button>
              );
            })}
          </div>
          <div className="space-y-0.5 min-w-0">
            {activeTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queueIds={queueIds} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
