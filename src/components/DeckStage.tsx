import React from 'react';
import { FolderPlus, PictureInPicture2 } from 'lucide-react';
import { HARDWARE_MODELS } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { HardwareDeck } from './decks/HardwareDeck';
import { VisualizerCanvas } from './VisualizerCanvas';
import { LyricsView } from './LyricsView';
import { formatSpecBadge } from '../utils/format';

export const DeckStage: React.FC = () => {
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const activeRadio = usePlayerStore((s) => s.activeRadio);
  const activeOnlineTrack = usePlayerStore((s) => s.activeOnlineTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const seekDirection = usePlayerStore((s) => s.seekDirection);
  const hardwareModel = usePlayerStore((s) => s.hardwareModel);
  const setHardwareModel = usePlayerStore((s) => s.setHardwareModel);
  const tapeSkin = usePlayerStore((s) => s.tapeSkin);
  const ambientGlow = usePlayerStore((s) => s.ambientGlow);
  const swapAnimation = usePlayerStore((s) => s.swapAnimation);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);
  const addFolders = usePlayerStore((s) => s.addFolders);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const toggleEq = usePlayerStore((s) => s.toggleEq);

  const track = tracks.find((t) => t.id === currentTrackId) ?? null;
  const coverUrl = activeOnlineTrack?.coverUrl ?? (track ? getCoverUrl(track.coverFile) : null);

  const title = activeRadio
    ? activeRadio.name
    : activeOnlineTrack
      ? activeOnlineTrack.title
      : track?.title ?? 'm-tape · 放入一盘磁带';
  const artist = activeRadio
    ? activeRadio.country || '全球网络电台'
    : activeOnlineTrack
      ? activeOnlineTrack.artist
      : track?.artist ?? '拖入音频文件或添加本地音乐文件夹';
  const album = activeRadio
    ? 'LIVE RADIO'
    : activeOnlineTrack
      ? activeOnlineTrack.album || activeOnlineTrack.source.toUpperCase()
      : track?.album ?? '';
  const specText = activeRadio
    ? activeRadio.bitrate
      ? `STREAM · ${activeRadio.bitrate}kbps`
      : 'LIVE STREAM'
    : activeOnlineTrack
      ? `${activeOnlineTrack.source.toUpperCase()} · ${activeOnlineTrack.format || 'STREAM'}`
      : track
        ? formatSpecBadge(track)
        : 'READY · HI-FI';

  return (
    <div className="relative h-full w-full px-6 xl:px-10 pt-1 pb-4 flex flex-col overflow-hidden">
      {/* Subtle darkroom ambient breathing background glow */}
      {ambientGlow && (
        <div
          className="pointer-events-none absolute -top-24 -left-16 w-[58%] h-[110%] rounded-full blur-[120px] transition-opacity duration-700"
          style={{
            background: 'radial-gradient(circle, var(--accent) 0%, transparent 65%)',
            opacity: isPlaying ? 0.11 : 0.045,
          }}
        />
      )}

      {/* Minimal top header with 4-model quick switcher */}
      <div className="relative z-10 flex items-center justify-between gap-3 shrink-0 mb-1">
        <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)]/80 backdrop-blur-md p-0.5 no-drag">
          {HARDWARE_MODELS.map((m) => {
            const active = hardwareModel === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setHardwareModel(m.id)}
                className="px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {m.short}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 no-drag">
          {tracks.length === 0 && (
            <button
              onClick={() => void addFolders()}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:opacity-80 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              导入音乐
            </button>
          )}
          <button
            onClick={() => void window.mtape.openMiniMode()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--bg-surface)]/70 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer transition-colors"
            title="进入 Mini 悬浮模式 (⌘⇧M)"
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            Mini 模式
          </button>
        </div>
      </div>

      {/* Unified open layout: Photorealistic Hardware Deck (Left) + Frameless Swipeable Lyrics (Right) */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(440px,1.2fr)_minmax(320px,0.8fr)] gap-6 xl:gap-10 items-center">
        <div className="flex flex-col items-center justify-center gap-3 min-w-0 h-full overflow-hidden py-1">
          <div className="w-full flex items-center justify-center min-h-0">
            <HardwareDeck
              model={hardwareModel}
              skin={tapeSkin}
              title={title}
              artist={artist}
              album={album}
              specText={specText}
              coverUrl={coverUrl}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={activeRadio ? 0 : duration}
              playbackRate={playbackRate}
              seekDirection={seekDirection}
              swapAnimation={swapAnimation}
              isRadio={Boolean(activeRadio)}
              onTogglePlay={() => void togglePlay()}
              onAdjustVolume={(d) => setVolume(volume + d)}
              onNext={() => void nextTrack(false)}
              onToggleEq={toggleEq}
            />
          </div>
          <VisualizerCanvas height={68} />
        </div>

        {/* Completely frameless floating lyrics area */}
        <div className="h-full min-h-[260px] overflow-hidden flex flex-col">
          <LyricsView />
        </div>
      </div>
    </div>
  );
};
