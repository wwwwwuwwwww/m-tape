import React, { useState } from 'react';
import {
  Clock,
  Disc3,
  Flame,
  Folder,
  FolderPlus,
  Globe,
  Heart,
  ListMusic,
  Moon,
  Music2,
  Plus,
  Radio,
  Search,
  Settings,
  Sun,
  UserRound,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import type { NavSection } from '../../shared/types';
import logoImg from '../assets/logo.png';

export const Sidebar: React.FC = () => {
  const activeNav = usePlayerStore((s) => s.activeNav);
  const setActiveNav = usePlayerStore((s) => s.setActiveNav);
  const openPlaylist = usePlayerStore((s) => s.openPlaylist);
  const selectedPlaylistId = usePlayerStore((s) => s.selectedPlaylistId);
  const playlists = usePlayerStore((s) => s.playlists);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const addFolders = usePlayerStore((s) => s.addFolders);
  const setShowSearch = usePlayerStore((s) => s.setShowSearch);
  const setShowSettings = usePlayerStore((s) => s.setShowSettings);
  const theme = usePlayerStore((s) => s.theme);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const tracks = usePlayerStore((s) => s.tracks);
  const favorites = usePlayerStore((s) => s.favorites);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const navItems: Array<{ id: NavSection; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'deck', label: '正在播放', icon: <Radio className="w-4 h-4" /> },
    { id: 'albums', label: '专辑', icon: <Disc3 className="w-4 h-4" /> },
    { id: 'artists', label: '歌手', icon: <UserRound className="w-4 h-4" /> },
    { id: 'songs', label: '全部歌曲', icon: <Music2 className="w-4 h-4" />, count: tracks.length || undefined },
    { id: 'folders', label: '文件夹', icon: <Folder className="w-4 h-4" /> },
    { id: 'radio', label: '在线音乐', icon: <Globe className="w-4 h-4" /> },
  ];

  const smartItems: Array<{ id: NavSection; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'favorites', label: '我喜欢的', icon: <Heart className="w-4 h-4" />, count: favorites.length || undefined },
    { id: 'recent', label: '最近播放', icon: <Clock className="w-4 h-4" /> },
    { id: 'mostPlayed', label: '最常播放', icon: <Flame className="w-4 h-4" /> },
  ];

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim() || '新建歌单';
    const created = await createPlaylist(name);
    setNewName('');
    setCreating(false);
    if (created) openPlaylist(created.id);
  };

  return (
    <aside className="w-[224px] shrink-0 h-full flex flex-col border-r border-[var(--border)] bg-[var(--bg-surface)]">
      {/* macOS traffic light drag region */}
      <div className="h-11 shrink-0 drag-region flex items-center justify-end gap-1.5 pr-4">
        <img src={logoImg} alt="m-tape" className="w-[18px] h-[18px] rounded-[4px] opacity-90" />
        <span className="text-[10.5px] font-mono-tech tracking-[0.22em] text-[var(--text-muted)] uppercase">
          m-tape
        </span>
      </div>

      {/* Quick search */}
      <div className="px-3 mb-3 shrink-0">
        <button
          onClick={() => setShowSearch(true)}
          className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-base)]/60 text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            搜索…
          </span>
          <span className="font-mono-tech text-[10px] opacity-70">⌘K</span>
        </button>
      </div>

      {/* Scrollable navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 space-y-5">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                <span className="flex items-center gap-2.5">
                  <span style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}>{item.icon}</span>
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">{item.count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <div className="px-2.5 mb-1 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-[var(--text-muted)]">
            智能分类
          </div>
          {smartItems.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                <span className="flex items-center gap-2.5">
                  <span style={{ color: active ? 'var(--accent)' : 'var(--text-muted)' }}>{item.icon}</span>
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)]">{item.count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <div className="px-2.5 mb-1 flex items-center justify-between">
            <span className="text-[10px] font-mono-tech uppercase tracking-[0.16em] text-[var(--text-muted)]">
              歌单
            </span>
            <button
              onClick={() => setCreating(true)}
              className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              title="新建歌单"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creating && (
            <form onSubmit={handleCreatePlaylist} className="px-2 py-1">
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={() => setCreating(false)}
                placeholder="歌单名称…"
                className="w-full px-2 py-1 rounded-md border border-[var(--accent)] bg-[var(--bg-base)] text-xs outline-none"
              />
            </form>
          )}

          {playlists.map((pl) => {
            const active = activeNav === 'playlist' && selectedPlaylistId === pl.id;
            return (
              <button
                key={pl.id}
                onClick={() => openPlaylist(pl.id)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ListMusic className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                  <span className="truncate">{pl.name}</span>
                </span>
                <span className="text-[10.5px] font-mono-tech text-[var(--text-muted)] shrink-0 ml-1">
                  {pl.trackIds.length}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom utilities */}
      <div className="p-3 border-t border-[var(--border)] space-y-2 shrink-0">
        <button
          onClick={() => void addFolders()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-medium hover:border-[var(--border-strong)] transition-colors cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[var(--accent)]" />
          添加音乐文件夹
        </button>
        <div className="flex items-center justify-between px-1">
          <button
            onClick={() => setShowSettings(true, 'appearance')}
            className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            title="打开设置中心"
          >
            <Settings className="w-3.5 h-3.5" />
            设置
          </button>
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            title="切换深/浅主题"
          >
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {theme === 'dark' ? '深色' : '浅色'}
          </button>
        </div>
      </div>
    </aside>
  );
};
