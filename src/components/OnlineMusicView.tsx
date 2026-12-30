import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Download,
  Globe,
  Headphones,
  Heart,
  Music2,
  Play,
  Plus,
  Radio,
  Search,
  Trash2,
} from 'lucide-react';
import type { ArchiveCollection, OnlineTrack, PodcastFeed, RadioStation } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

type OnlineTab = 'audius' | 'archive' | 'podcast' | 'radio';

const AUDIUS_GENRES = ['All', 'Electronic', 'Lo-Fi', 'Hip-Hop/Rap', 'Pop', 'Ambient', 'Jazz', 'Classical', 'Rock'];
const ARCHIVE_CATS = [
  { id: 'classical', label: '古典' },
  { id: 'jazz', label: '爵士' },
  { id: 'vinyl', label: '黑胶' },
  { id: 'live', label: '现场' },
  { id: 'ambient', label: '氛围' },
  { id: 'piano', label: '钢琴' },
];
const RADIO_TAGS = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'jazz', label: '爵士' },
  { id: 'classical', label: '古典' },
  { id: 'ambient', label: '氛围' },
  { id: 'piano', label: '钢琴' },
  { id: 'pop', label: '流行' },
];

export const OnlineMusicView: React.FC = () => {
  const activeOnlineTrack = usePlayerStore((s) => s.activeOnlineTrack);
  const activeRadio = usePlayerStore((s) => s.activeRadio);
  const savedOnlineTracks = usePlayerStore((s) => s.savedOnlineTracks);
  const savedPodcasts = usePlayerStore((s) => s.savedPodcasts);
  const savedRadioStations = usePlayerStore((s) => s.savedRadioStations);
  const playOnlineTrack = usePlayerStore((s) => s.playOnlineTrack);
  const saveOnlineTrack = usePlayerStore((s) => s.saveOnlineTrack);
  const removeOnlineTrack = usePlayerStore((s) => s.removeOnlineTrack);
  const downloadOnlineTrack = usePlayerStore((s) => s.downloadOnlineTrack);
  const subscribePodcast = usePlayerStore((s) => s.subscribePodcast);
  const unsubscribePodcast = usePlayerStore((s) => s.unsubscribePodcast);
  const playRadioStation = usePlayerStore((s) => s.playRadioStation);
  const saveRadioStation = usePlayerStore((s) => s.saveRadioStation);
  const removeRadioStation = usePlayerStore((s) => s.removeRadioStation);
  const showToast = usePlayerStore((s) => s.showToast);

  const [tab, setTab] = useState<OnlineTab>('audius');

  // Audius state
  const [audiusQuery, setAudiusQuery] = useState('');
  const [audiusGenre, setAudiusGenre] = useState('All');
  const [audiusTracks, setAudiusTracks] = useState<OnlineTrack[]>([]);
  const [audiusLoading, setAudiusLoading] = useState(false);

  // Archive.org state
  const [archQuery, setArchQuery] = useState('');
  const [archCat, setArchCat] = useState('classical');
  const [archItems, setArchItems] = useState<ArchiveCollection[]>([]);
  const [archLoading, setArchLoading] = useState(false);
  const [openArch, setOpenArch] = useState<ArchiveCollection | null>(null);
  const [archTracks, setArchTracks] = useState<OnlineTrack[]>([]);

  // Podcasts state
  const [podQuery, setPodQuery] = useState('');
  const [podFeeds, setPodFeeds] = useState<PodcastFeed[]>([]);
  const [podLoading, setPodLoading] = useState(false);
  const [openPod, setOpenPod] = useState<PodcastFeed | null>(null);
  const [podEpisodes, setPodEpisodes] = useState<OnlineTrack[]>([]);

  // Radio state
  const [radioQuery, setRadioQuery] = useState('');
  const [radioTag, setRadioTag] = useState('lofi');
  const [radioList, setRadioList] = useState<RadioStation[]>([]);
  const [radioLoading, setRadioLoading] = useState(false);
  const [showCustomRadio, setShowCustomRadio] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  // Auto-load initial free music cleanly per tab
  useEffect(() => {
    if (tab === 'audius' && audiusTracks.length === 0) {
      setAudiusLoading(true);
      void window.mtape
        .fetchAudiusTracks('', audiusGenre)
        .then(setAudiusTracks)
        .finally(() => setAudiusLoading(false));
    }
    if (tab === 'archive' && archItems.length === 0) {
      setArchLoading(true);
      void window.mtape
        .searchArchiveCollections('', archCat)
        .then(setArchItems)
        .finally(() => setArchLoading(false));
    }
    if (tab === 'podcast' && podFeeds.length === 0) {
      setPodLoading(true);
      void window.mtape
        .searchPodcasts('音乐')
        .then(setPodFeeds)
        .finally(() => setPodLoading(false));
    }
    if (tab === 'radio' && radioList.length === 0) {
      setRadioLoading(true);
      void window.mtape
        .searchRadioStations('', radioTag)
        .then(setRadioList)
        .finally(() => setRadioLoading(false));
    }
  }, [tab]);

  const tabs: Array<{ id: OnlineTab; label: string; icon: React.ReactNode }> = [
    { id: 'audius', label: '免费曲库', icon: <Music2 className="w-3.5 h-3.5" /> },
    { id: 'archive', label: '无损档案', icon: <Archive className="w-3.5 h-3.5" /> },
    { id: 'podcast', label: '免费播客', icon: <Headphones className="w-3.5 h-3.5" /> },
    { id: 'radio', label: '全球电台', icon: <Radio className="w-3.5 h-3.5" /> },
  ];

  const renderTrackRow = (track: OnlineTrack, queue: OnlineTrack[], idx: number) => {
    const active = activeOnlineTrack?.id === track.id;
    const saved = savedOnlineTracks.some((t) => t.id === track.id);
    return (
      <div
        key={track.id}
        onDoubleClick={() => void playOnlineTrack(track, queue)}
        className="group flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[var(--bg-hover)] transition-colors"
        style={{ background: active ? 'var(--accent-soft)' : undefined }}
      >
        <button
          onClick={() => void playOnlineTrack(track, queue)}
          className="w-6 shrink-0 flex items-center justify-center text-xs font-mono-tech text-[var(--text-muted)] cursor-pointer"
        >
          <span className="group-hover:hidden">{String(idx + 1).padStart(2, '0')}</span>
          <Play className="w-3.5 h-3.5 hidden group-hover:block text-[var(--accent)] fill-current" />
        </button>

        <div className="w-9 h-9 rounded-md overflow-hidden bg-[var(--bg-surface)] border border-[var(--border)] shrink-0 flex items-center justify-center">
          {track.coverUrl ? (
            <img src={track.coverUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <Music2 className="w-4 h-4 text-[var(--text-muted)] opacity-40" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium truncate" style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}>
            {track.title}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate">
            {track.artist} {track.album ? `· ${track.album}` : ''}
          </div>
        </div>

        {track.format && (
          <span className="hidden sm:inline px-1.5 py-0.5 rounded border border-[var(--border)] text-[9.5px] font-mono-tech text-[var(--text-muted)]">
            {track.format}
          </span>
        )}

        <button
          onClick={() => (saved ? void removeOnlineTrack(track.id) : void saveOnlineTrack(track))}
          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
          style={{ color: saved ? 'var(--accent)' : undefined }}
          title={saved ? '取消收藏' : '收藏'}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>
        <button
          onClick={() => void downloadOnlineTrack(track)}
          className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          title="下载到本地曲库"
        >
          <Download className="w-3.5 h-3.5" />
        </button>

        <span className="w-11 text-right text-[11px] font-mono-tech text-[var(--text-muted)] shrink-0">
          {track.duration > 0 ? formatTime(track.duration) : '—'}
        </span>
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto px-8 py-5">
      {/* Header + 4-source switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-[var(--accent)]" />
            在线音乐
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            全部免费、免登录、即点即听，支持直接下载收入本地曲库
          </p>
        </div>

        <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] p-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              style={{
                background: tab === t.id ? 'var(--bg-elevated)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* === TAB 1: AUDIUS === */}
      {tab === 'audius' && (
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAudiusLoading(true);
                void window.mtape
                  .fetchAudiusTracks(audiusQuery, audiusGenre)
                  .then(setAudiusTracks)
                  .finally(() => setAudiusLoading(false));
              }}
              className="relative"
            >
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={audiusQuery}
                onChange={(e) => setAudiusQuery(e.target.value)}
                placeholder="搜索 Audius 免费曲库…"
                className="pl-8 pr-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs outline-none w-56"
              />
            </form>
            {AUDIUS_GENRES.map((g) => (
              <button
                key={g}
                onClick={() => {
                  setAudiusGenre(g);
                  setAudiusQuery('');
                  setAudiusLoading(true);
                  void window.mtape
                    .fetchAudiusTracks('', g)
                    .then(setAudiusTracks)
                    .finally(() => setAudiusLoading(false));
                }}
                className="px-2.5 py-1 rounded-full text-[11px] border cursor-pointer"
                style={{
                  background: audiusGenre === g && !audiusQuery ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: audiusGenre === g && !audiusQuery ? 'var(--accent)' : 'var(--border)',
                  color: audiusGenre === g && !audiusQuery ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {g === 'All' ? '热门' : g}
              </button>
            ))}
          </div>

          {audiusLoading ? (
            <div className="py-16 text-center text-xs text-[var(--text-muted)]">正在加载免费音乐…</div>
          ) : (
            <div className="space-y-0.5 pb-12">
              {audiusTracks.map((t, i) => renderTrackRow(t, audiusTracks, i))}
            </div>
          )}
        </div>
      )}

      {/* === TAB 2: INTERNET ARCHIVE === */}
      {tab === 'archive' && (
        openArch ? (
          <div>
            <button
              onClick={() => { setOpenArch(null); setArchTracks([]); }}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回档案列表
            </button>
            <div className="flex items-center gap-4 mb-5">
              <img src={openArch.coverUrl} alt="" className="w-20 h-20 rounded-xl object-cover border border-[var(--border)]" />
              <div>
                <h2 className="text-lg font-bold">{openArch.title}</h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">{openArch.creator || 'Internet Archive'} {openArch.year ? `· ${openArch.year}` : ''}</p>
              </div>
            </div>
            {archLoading ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">正在读取音轨…</div>
            ) : (
              <div className="space-y-0.5 pb-12">{archTracks.map((t, i) => renderTrackRow(t, archTracks, i))}</div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setArchLoading(true);
                  void window.mtape
                    .searchArchiveCollections(archQuery, '')
                    .then(setArchItems)
                    .finally(() => setArchLoading(false));
                }}
                className="relative"
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={archQuery}
                  onChange={(e) => setArchQuery(e.target.value)}
                  placeholder="搜索古典、爵士、黑胶…"
                  className="pl-8 pr-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs outline-none w-56"
                />
              </form>
              {ARCHIVE_CATS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setArchCat(c.id);
                    setArchQuery('');
                    setArchLoading(true);
                    void window.mtape
                      .searchArchiveCollections('', c.id)
                      .then(setArchItems)
                      .finally(() => setArchLoading(false));
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] border cursor-pointer"
                  style={{
                    background: archCat === c.id && !archQuery ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    borderColor: archCat === c.id && !archQuery ? 'var(--accent)' : 'var(--border)',
                    color: archCat === c.id && !archQuery ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {archLoading ? (
              <div className="py-16 text-center text-xs text-[var(--text-muted)]">正在搜索 Archive.org…</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pb-12">
                {archItems.map((item) => (
                  <button
                    key={item.identifier}
                    onClick={() => {
                      setOpenArch(item);
                      setArchLoading(true);
                      void window.mtape
                        .fetchArchiveTracks(item.identifier, item.title, item.creator)
                        .then(setArchTracks)
                        .finally(() => setArchLoading(false));
                    }}
                    className="text-left group cursor-pointer"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-surface)] mb-2">
                      <img src={item.coverUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                    </div>
                    <div className="text-xs font-semibold truncate">{item.title}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)] truncate">{item.creator || 'Public Domain'}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )
      )}

      {/* === TAB 3: PODCASTS === */}
      {tab === 'podcast' && (
        openPod ? (
          <div>
            <button
              onClick={() => { setOpenPod(null); setPodEpisodes([]); }}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] mb-4 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回播客列表
            </button>
            <div className="flex items-center gap-4 mb-5">
              {openPod.coverUrl && <img src={openPod.coverUrl} alt="" className="w-20 h-20 rounded-xl object-cover border border-[var(--border)]" />}
              <div>
                <h2 className="text-lg font-bold">{openPod.title}</h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">{openPod.author}</p>
              </div>
            </div>
            {podLoading ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">正在解析播客 RSS…</div>
            ) : (
              <div className="space-y-0.5 pb-12">{podEpisodes.map((ep, i) => renderTrackRow(ep, podEpisodes, i))}</div>
            )}
          </div>
        ) : (
          <div>
            {savedPodcasts.length > 0 && (
              <div className="mb-6">
                <div className="text-[10.5px] font-mono-tech uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  已订阅播客 ({savedPodcasts.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {savedPodcasts.map((f) => (
                    <div key={f.id} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs">
                      <button
                        onClick={() => {
                          setOpenPod(f);
                          setPodLoading(true);
                          void window.mtape.fetchPodcastEpisodes(f.feedUrl, f.title, f.coverUrl).then(setPodEpisodes).finally(() => setPodLoading(false));
                        }}
                        className="cursor-pointer hover:text-[var(--accent)]"
                      >
                        {f.title}
                      </button>
                      <button onClick={() => void unsubscribePodcast(f.id)} className="text-[var(--text-muted)] hover:text-red-400 cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPodLoading(true);
                void window.mtape.searchPodcasts(podQuery).then(setPodFeeds).finally(() => setPodLoading(false));
              }}
              className="relative mb-5 w-64"
            >
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={podQuery}
                onChange={(e) => setPodQuery(e.target.value)}
                placeholder="搜索中英文免费播客…"
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs outline-none"
              />
            </form>

            {podLoading ? (
              <div className="py-16 text-center text-xs text-[var(--text-muted)]">正在搜索播客…</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pb-12">
                {podFeeds.map((f) => {
                  const sub = savedPodcasts.some((p) => p.id === f.id);
                  return (
                    <div key={f.id} className="group flex flex-col">
                      <button
                        onClick={() => {
                          setOpenPod(f);
                          setPodLoading(true);
                          void window.mtape.fetchPodcastEpisodes(f.feedUrl, f.title, f.coverUrl).then(setPodEpisodes).finally(() => setPodLoading(false));
                        }}
                        className="aspect-square rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg-surface)] mb-2 cursor-pointer"
                      >
                        {f.coverUrl ? (
                          <img src={f.coverUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                        ) : (
                          <Headphones className="w-8 h-8 text-[var(--text-muted)] m-auto opacity-30" />
                        )}
                      </button>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{f.title}</div>
                          <div className="text-[10.5px] text-[var(--text-muted)] truncate">{f.author}</div>
                        </div>
                        <button
                          onClick={() => (sub ? void unsubscribePodcast(f.id) : void subscribePodcast(f))}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                          style={{ color: sub ? 'var(--accent)' : undefined }}
                          title={sub ? '取消订阅' : '订阅'}
                        >
                          <Heart className={`w-3.5 h-3.5 ${sub ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )
      )}

      {/* === TAB 4: RADIO BROWSER === */}
      {tab === 'radio' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRadioLoading(true);
                  void window.mtape.searchRadioStations(radioQuery, '').then(setRadioList).finally(() => setRadioLoading(false));
                }}
                className="relative"
              >
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={radioQuery}
                  onChange={(e) => setRadioQuery(e.target.value)}
                  placeholder="搜索全球电台…"
                  className="pl-8 pr-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-xs outline-none w-52"
                />
              </form>
              {RADIO_TAGS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setRadioTag(t.id);
                    setRadioQuery('');
                    setRadioLoading(true);
                    void window.mtape.searchRadioStations('', t.id).then(setRadioList).finally(() => setRadioLoading(false));
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] border cursor-pointer"
                  style={{
                    background: radioTag === t.id && !radioQuery ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    borderColor: radioTag === t.id && !radioQuery ? 'var(--accent)' : 'var(--border)',
                    color: radioTag === t.id && !radioQuery ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowCustomRadio((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] text-[11px] cursor-pointer"
            >
              <Plus className="w-3 h-3 text-[var(--accent)]" />
              自定义流
            </button>
          </div>

          {showCustomRadio && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!/^https?:\/\//i.test(customUrl.trim())) return showToast('请输入有效的流地址');
                const st: RadioStation = {
                  id: `custom_${Date.now()}`,
                  name: customName.trim() || '自定义电台',
                  url: customUrl.trim(),
                  country: '自定义流',
                  isCustom: true,
                };
                await saveRadioStation(st);
                setCustomName('');
                setCustomUrl('');
                setShowCustomRadio(false);
                void playRadioStation(st);
              }}
              className="mb-4 p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] flex flex-wrap gap-2"
            >
              <input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="名称" className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-base)] text-xs flex-1 min-w-[140px] outline-none" />
              <input value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://..." className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-base)] text-xs font-mono-tech flex-[2] min-w-[220px] outline-none" />
              <button type="submit" className="px-4 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold cursor-pointer">播放</button>
            </form>
          )}

          {radioLoading ? (
            <div className="py-16 text-center text-xs text-[var(--text-muted)]">正在加载电台…</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pb-12">
              {radioList.map((st) => {
                const active = activeRadio?.id === st.id;
                const saved = savedRadioStations.some((s) => s.id === st.id || s.url === st.url);
                return (
                  <div
                    key={st.id}
                    onClick={() => void playRadioStation(st)}
                    className="group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border cursor-pointer"
                    style={{
                      background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{st.name}</div>
                      <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                        {st.country || 'International'} {st.bitrate ? `· ${st.bitrate}kbps` : ''}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void (saved ? removeRadioStation(st.id) : saveRadioStation(st));
                      }}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer shrink-0"
                      style={{ color: saved ? 'var(--accent)' : undefined }}
                    >
                      <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
