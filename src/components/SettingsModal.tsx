import React, { useEffect, useState } from 'react';
import { Check, FileAudio, RefreshCw, Trash2, X } from 'lucide-react';
import { HARDWARE_MODELS, LYRIC_STYLE_ORDER, type FileAssocEntry, type TapeSkin } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatBytes } from '../utils/format';

const COMMON_EXTS = ['mp3', 'flac', 'wav', 'm4a', 'aac', 'ogg', 'opus'];
const EXT_LABELS: Record<string, string> = {
  mp3: 'MP3 音频',
  flac: 'FLAC 无损',
  wav: 'WAV 无损',
  m4a: 'M4A / ALAC',
  aac: 'AAC 音频',
  ogg: 'OGG Vorbis',
  opus: 'Opus 音频',
  aiff: 'AIFF 无损',
  wma: 'WMA 音频',
  ape: 'APE 无损',
  wv: 'WavPack',
  dsf: 'DSD (DSF)',
  webm: 'WebM 音频',
};

const SKINS: Array<{ id: TapeSkin; label: string; desc: string; swatch: string }> = [
  { id: 'obsidian', label: '哑光黑曜石', desc: '喷砂铝壳 × 暖象牙贴纸', swatch: '#17171c' },
  { id: 'translucent', label: '烟熏半透明', desc: '亚克力透视双卷轴机械', swatch: '#3d3027' },
  { id: 'braun', label: '博朗暖白', desc: '经典工业象牙白机身', swatch: '#e5e0d5' },
];

function friendlyHandler(handler: string): string {
  if (!handler) return '未设置';
  const low = handler.toLowerCase();
  if (low === 'com.mtape.player') return 'm-tape';
  if (low.includes('iina')) return 'IINA';
  if (low.includes('vlc')) return 'VLC';
  if (low.includes('apple.music')) return 'Music';
  if (low.includes('quicktime')) return 'QuickTime';
  if (low.includes('ibooks')) return '图书';
  const parts = handler.split('.');
  return parts[parts.length - 1] || handler;
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-[var(--border)]/60">
      <div className="min-w-0">
        <div className="text-xs font-medium text-[var(--text-primary)]">{label}</div>
        {desc && <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{desc}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className="w-9 h-5 rounded-full relative transition-colors shrink-0 cursor-pointer"
        style={{ background: checked ? 'var(--accent)' : 'var(--border-strong)' }}
      >
        <span
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform"
          style={{ left: checked ? '18px' : '2px' }}
        />
      </button>
    </div>
  );
}

export const SettingsModal: React.FC = () => {
  const show = usePlayerStore((s) => s.showSettings);
  const tab = usePlayerStore((s) => s.settingsTab);
  const setShow = usePlayerStore((s) => s.setShowSettings);
  const showToast = usePlayerStore((s) => s.showToast);

  const theme = usePlayerStore((s) => s.theme);
  const setTheme = usePlayerStore((s) => s.setTheme);
  const adaptiveTint = usePlayerStore((s) => s.adaptiveTint);
  const toggleAdaptiveTint = usePlayerStore((s) => s.toggleAdaptiveTint);
  const hardwareModel = usePlayerStore((s) => s.hardwareModel);
  const setHardwareModel = usePlayerStore((s) => s.setHardwareModel);
  const tapeSkin = usePlayerStore((s) => s.tapeSkin);
  const setTapeSkin = usePlayerStore((s) => s.setTapeSkin);
  const showDefaultCover = usePlayerStore((s) => s.showDefaultCover);
  const setShowDefaultCover = usePlayerStore((s) => s.setShowDefaultCover);
  const ambientGlow = usePlayerStore((s) => s.ambientGlow);
  const setAmbientGlow = usePlayerStore((s) => s.setAmbientGlow);
  const swapAnimation = usePlayerStore((s) => s.swapAnimation);
  const setSwapAnimation = usePlayerStore((s) => s.setSwapAnimation);

  const lyricStyle = usePlayerStore((s) => s.lyricStyle);
  const setLyricStyle = usePlayerStore((s) => s.setLyricStyle);
  const lyricFontSize = usePlayerStore((s) => s.lyricFontSize);
  const setLyricFontSize = usePlayerStore((s) => s.setLyricFontSize);
  const autoFetchLyrics = usePlayerStore((s) => s.autoFetchLyrics);
  const setAutoFetchLyrics = usePlayerStore((s) => s.setAutoFetchLyrics);

  const miniAlwaysOnTop = usePlayerStore((s) => s.miniAlwaysOnTop);
  const setMiniAlwaysOnTop = usePlayerStore((s) => s.setMiniAlwaysOnTop);
  const miniShowLyrics = usePlayerStore((s) => s.miniShowLyrics);
  const setMiniShowLyrics = usePlayerStore((s) => s.setMiniShowLyrics);
  const menuBarShowTitle = usePlayerStore((s) => s.menuBarShowTitle);
  const setMenuBarShowTitle = usePlayerStore((s) => s.setMenuBarShowTitle);

  const crossfadeSeconds = usePlayerStore((s) => s.crossfadeSeconds);
  const setCrossfadeSeconds = usePlayerStore((s) => s.setCrossfadeSeconds);
  const resumeLastSession = usePlayerStore((s) => s.resumeLastSession);
  const setResumeLastSession = usePlayerStore((s) => s.setResumeLastSession);
  const rescanLibrary = usePlayerStore((s) => s.rescanLibrary);

  const [entries, setEntries] = useState<FileAssocEntry[]>([]);
  const [selectedExts, setSelectedExts] = useState<Set<string>>(new Set());
  const [loadingAssoc, setLoadingAssoc] = useState(false);
  const [savingAssoc, setSavingAssoc] = useState(false);

  useEffect(() => {
    if (!show || tab !== 'system') return;
    setLoadingAssoc(true);
    void window.mtape
      .getFileAssociations()
      .then((list) => {
        setEntries(list);
        const defs = new Set(list.filter((e) => e.isDefault).map((e) => e.ext));
        setSelectedExts(defs.size > 0 ? defs : new Set(COMMON_EXTS));
      })
      .finally(() => setLoadingAssoc(false));
  }, [show, tab]);

  if (!show) return null;

  const tabs: Array<{ id: typeof tab; label: string }> = [
    { id: 'appearance', label: '外观与磁带' },
    { id: 'lyrics', label: '歌词' },
    { id: 'mini', label: 'Mini 与菜单栏' },
    { id: 'system', label: '音频与系统' },
  ];

  const handleApplyAssoc = async () => {
    const exts = Array.from(selectedExts);
    if (exts.length === 0) return showToast('请至少选择一个格式');
    setSavingAssoc(true);
    try {
      const res = await window.mtape.setFileAssociations(exts);
      if (res.ok) {
        setEntries(res.entries);
        const okCount = res.entries.filter((e) => exts.includes(e.ext) && e.isDefault).length;
        showToast(`已将 ${okCount}/${exts.length} 种格式设为 m-tape 默认打开`);
      } else {
        showToast(res.error || '设置失败');
      }
    } finally {
      setSavingAssoc(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={() => setShow(false)}
    >
      <div
        className="w-[620px] max-w-[calc(100vw-32px)] max-h-[82vh] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between shrink-0">
          <h2 className="text-sm font-semibold">设置中心</h2>
          <button onClick={() => setShow(false)} className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Left vertical tab rail */}
          <div className="w-36 shrink-0 border-r border-[var(--border)] p-2 space-y-1 bg-[var(--bg-surface)]/50">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setShow(true, t.id)}
                className="w-full px-3 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer"
                style={{
                  background: tab === t.id ? 'var(--bg-elevated)' : 'transparent',
                  color: tab === t.id ? 'var(--accent)' : 'var(--text-secondary)',
                  fontWeight: tab === t.id ? 600 : 400,
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Right content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {tab === 'appearance' && (
              <>
                <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                  播放器实体机型
                </div>
                <div className="grid grid-cols-2 gap-2 pb-2">
                  {HARDWARE_MODELS.map((m) => {
                    const active = hardwareModel === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setHardwareModel(m.id)}
                        className="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                        }}
                      >
                        <div className="text-xs font-semibold">{m.label}</div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>

                {hardwareModel === 'cassette' && (
                  <>
                    <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                      卡式磁带材质皮肤
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 pb-2">
                      {SKINS.map((sk) => {
                        const active = tapeSkin === sk.id;
                        return (
                          <button
                            key={sk.id}
                            onClick={() => setTapeSkin(sk.id)}
                            className="p-3 rounded-xl border text-left transition-all cursor-pointer"
                            style={{
                              background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                              borderColor: active ? 'var(--accent)' : 'var(--border)',
                            }}
                          >
                            <div
                              className="w-full h-7 rounded-md mb-2 border border-white/10"
                              style={{ background: sk.swatch }}
                            />
                            <div className="text-xs font-semibold">{sk.label}</div>
                            <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{sk.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between py-2.5 border-b border-[var(--border)]/60">
                  <div className="text-xs font-medium">界面主题</div>
                  <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs">
                    <button
                      onClick={() => setTheme('dark')}
                      className="px-3 py-1 rounded-full cursor-pointer"
                      style={{
                        background: theme === 'dark' ? 'var(--bg-elevated)' : 'transparent',
                        color: theme === 'dark' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      深色
                    </button>
                    <button
                      onClick={() => setTheme('light')}
                      className="px-3 py-1 rounded-full cursor-pointer"
                      style={{
                        background: theme === 'light' ? 'var(--bg-elevated)' : 'transparent',
                        color: theme === 'light' ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      浅色
                    </button>
                  </div>
                </div>

                <ToggleRow
                  label="无封面时显示默认磁带图（方案 B）"
                  desc="关闭后，没有自带封面的歌曲在主界面与 Mini 磁带上都会隐藏封面区"
                  checked={showDefaultCover}
                  onChange={setShowDefaultCover}
                />
                <ToggleRow
                  label="封面自适应氛围色"
                  desc="提取当前专辑主色作为强调色"
                  checked={adaptiveTint}
                  onChange={() => toggleAdaptiveTint()}
                />
                <ToggleRow
                  label="暗房呼吸氛围光"
                  desc="播放时背景底层显现柔和低饱和度光晕"
                  checked={ambientGlow}
                  onChange={setAmbientGlow}
                />
                <ToggleRow
                  label="切歌换带微动效"
                  desc="切换曲目时 3D 磁带轻盈翻转过渡"
                  checked={swapAnimation}
                  onChange={setSwapAnimation}
                />
              </>
            )}

            {tab === 'lyrics' && (
              <>
                <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)]">
                  歌词样式（也可在首页左右滑动切换）
                </div>
                <div className="grid grid-cols-2 gap-2 pb-2">
                  {LYRIC_STYLE_ORDER.map((st) => {
                    const active = lyricStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        onClick={() => setLyricStyle(st.id)}
                        className="px-3 py-2 rounded-xl border text-xs font-medium text-left cursor-pointer transition-colors"
                        style={{
                          background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          color: active ? 'var(--accent)' : 'var(--text-primary)',
                        }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="py-2.5 border-b border-[var(--border)]/60">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium">歌词字号大小</span>
                    <span className="font-mono-tech text-[var(--accent)]">{Math.round(lyricFontSize * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.5}
                    step={0.05}
                    value={lyricFontSize}
                    onChange={(e) => setLyricFontSize(Number(e.target.value))}
                    className="mtape-slider w-full"
                  />
                </div>

                <ToggleRow
                  label="无本地歌词时自动在线搜词"
                  desc="通过免费 LRCLIB 接口自动匹配并缓存同步歌词"
                  checked={autoFetchLyrics}
                  onChange={setAutoFetchLyrics}
                />
              </>
            )}

            {tab === 'mini' && (
              <>
                <ToggleRow
                  label="Mini 窗口始终置顶"
                  desc="让 3D 磁带悬浮在其他应用窗口上方"
                  checked={miniAlwaysOnTop}
                  onChange={(v) => void setMiniAlwaysOnTop(v)}
                />
                <ToggleRow
                  label="在 Mini 磁带下方显示歌词"
                  desc="无框悬浮单/双行同步歌词"
                  checked={miniShowLyrics}
                  onChange={setMiniShowLyrics}
                />
                <ToggleRow
                  label="macOS 菜单栏显示当前歌名"
                  desc="顶部菜单栏磁带图标旁显示正在播放的曲目"
                  checked={menuBarShowTitle}
                  onChange={setMenuBarShowTitle}
                />
                <div className="pt-3">
                  <button
                    onClick={() => {
                      setShow(false);
                      void window.mtape.openMiniMode();
                    }}
                    className="px-4 py-2 rounded-full bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    立即打开 Mini 悬浮磁带
                  </button>
                </div>
              </>
            )}

            {tab === 'system' && (
              <>
                <div className="py-2 border-b border-[var(--border)]/60">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium">切歌淡入淡出 (Crossfade)</span>
                    <span className="font-mono-tech text-[var(--accent)]">
                      {crossfadeSeconds === 0 ? '关闭' : `${crossfadeSeconds} 秒`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={1}
                    value={crossfadeSeconds}
                    onChange={(e) => setCrossfadeSeconds(Number(e.target.value))}
                    className="mtape-slider w-full"
                  />
                </div>

                <ToggleRow
                  label="断点续播记忆"
                  desc="重启应用后自动恢复上次曲目、队列和播放进度"
                  checked={resumeLastSession}
                  onChange={setResumeLastSession}
                />

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <FileAudio className="w-3.5 h-3.5 text-[var(--accent)]" />
                      默认打开音乐格式
                    </div>
                    <div className="flex items-center gap-2 text-[10.5px]">
                      <button
                        onClick={() => setSelectedExts(new Set(COMMON_EXTS))}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        常用
                      </button>
                      <button
                        onClick={() => setSelectedExts(new Set(entries.map((e) => e.ext)))}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        全选
                      </button>
                      <button
                        onClick={() => setSelectedExts(new Set())}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        清空
                      </button>
                    </div>
                  </div>

                  {loadingAssoc ? (
                    <div className="py-5 text-center text-xs text-[var(--text-muted)]">读取系统关联状态…</div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 max-h-[190px] overflow-y-auto pr-1">
                      {entries.map((entry) => {
                        const checked = selectedExts.has(entry.ext);
                        return (
                          <button
                            key={entry.ext}
                            onClick={() =>
                              setSelectedExts((prev) => {
                                const next = new Set(prev);
                                if (next.has(entry.ext)) next.delete(entry.ext);
                                else next.add(entry.ext);
                                return next;
                              })
                            }
                            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left cursor-pointer"
                            style={{
                              background: checked ? 'var(--accent-soft)' : 'var(--bg-surface)',
                              borderColor: checked ? 'var(--accent)' : 'var(--border)',
                            }}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0"
                                style={{
                                  background: checked ? 'var(--accent)' : 'transparent',
                                  borderColor: checked ? 'var(--accent)' : 'var(--border-strong)',
                                }}
                              >
                                {checked && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-[11px] font-mono-tech font-semibold uppercase">.{entry.ext}</span>
                                <span className="block text-[9.5px] text-[var(--text-muted)] truncate">
                                  {EXT_LABELS[entry.ext] ?? entry.ext}
                                </span>
                              </span>
                            </span>
                            <span
                              className="text-[9.5px] font-mono-tech shrink-0 ml-1"
                              style={{ color: entry.isDefault ? 'var(--accent)' : 'var(--text-muted)' }}
                            >
                              {friendlyHandler(entry.currentHandler)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2.5 flex justify-end">
                    <button
                      onClick={() => void handleApplyAssoc()}
                      disabled={savingAssoc}
                      className="px-3.5 py-1.5 rounded-full bg-[var(--accent)] text-white text-[11.5px] font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {savingAssoc ? '应用中…' : '应用为默认播放器'}
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex items-center gap-2">
                  <button
                    onClick={() => void rescanLibrary()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    重新扫描曲库
                  </button>
                  <button
                    onClick={() =>
                      void window.mtape.clearCache().then((res) => {
                        showToast(`已清理缓存 ${formatBytes(res.freedBytes)}`);
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    清理波形与转码缓存
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
