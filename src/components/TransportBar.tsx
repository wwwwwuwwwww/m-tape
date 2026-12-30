import React, { useState } from 'react';
import {
  Heart,
  ListMusic,
  Moon,
  Music2,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { WaveformScrubber } from './WaveformScrubber';
import { formatTime } from '../utils/format';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export const TransportBar: React.FC = () => {
  const tracks = usePlayerStore((s) => s.tracks);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const activeRadio = usePlayerStore((s) => s.activeRadio);
  const activeOnlineTrack = usePlayerStore((s) => s.activeOnlineTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const abLoop = usePlayerStore((s) => s.abLoop);
  const favorites = usePlayerStore((s) => s.favorites);
  const showEq = usePlayerStore((s) => s.showEq);
  const showQueue = usePlayerStore((s) => s.showQueue);
  const eqEnabled = usePlayerStore((s) => s.eqEnabled);
  const sleepTimerEndAt = usePlayerStore((s) => s.sleepTimerEndAt);
  const sleepAfterCurrentTrack = usePlayerStore((s) => s.sleepAfterCurrentTrack);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setPlaybackRate = usePlayerStore((s) => s.setPlaybackRate);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleAbLoop = usePlayerStore((s) => s.cycleAbLoop);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const toggleEq = usePlayerStore((s) => s.toggleEq);
  const toggleQueue = usePlayerStore((s) => s.toggleQueue);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const setSleepAfterCurrent = usePlayerStore((s) => s.setSleepAfterCurrent);
  const setActiveNav = usePlayerStore((s) => s.setActiveNav);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);

  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);

  const track = tracks.find((t) => t.id === currentTrackId) ?? null;
  const coverUrl = activeOnlineTrack?.coverUrl ?? (track ? getCoverUrl(track.coverFile) : null);
  const isFav = track ? favorites.includes(track.id) : false;
  const hasSleep = Boolean(sleepTimerEndAt || sleepAfterCurrentTrack);

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    setPlaybackRate(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  const abActive = abLoop.a !== null;
  const abLabel = abLoop.a !== null && abLoop.b !== null ? 'A-B' : abLoop.a !== null ? 'A-' : 'A-B';

  return (
    <footer className="h-[92px] shrink-0 border-t border-[var(--border)] bg-[var(--bg-surface)]/92 backdrop-blur-xl flex flex-col justify-between px-5 pt-1 pb-2.5 z-30">
      <div className="flex items-center gap-3">
        <span className="w-10 text-[10.5px] font-mono-tech text-[var(--text-muted)] text-right shrink-0">
          {activeRadio ? 'LIVE' : formatTime(currentTime)}
        </span>
        <div className="flex-1 min-w-0">
          <WaveformScrubber />
        </div>
        <span className="w-10 text-[10.5px] font-mono-tech text-[var(--text-muted)] shrink-0">
          {activeRadio ? 'FM' : formatTime(duration)}
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setActiveNav('deck')}
            className="w-10 h-10 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg-elevated)] shrink-0 flex items-center justify-center cursor-pointer"
          >
            {activeRadio ? (
              <Radio className="w-4 h-4 text-[var(--accent)]" />
            ) : coverUrl ? (
              <img src={coverUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <Music2 className="w-4 h-4 text-[var(--text-muted)] opacity-50" />
            )}
          </button>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold truncate">
              {activeRadio ? activeRadio.name : activeOnlineTrack ? activeOnlineTrack.title : track?.title ?? '未在播放'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {activeRadio ? activeRadio.country || '全球网络电台' : activeOnlineTrack ? activeOnlineTrack.artist : track?.artist ?? 'm-tape'}
            </div>
          </div>
          {track && (
            <button
              onClick={() => void toggleFavorite(track.id)}
              className="p-1.5 ml-1 rounded-full cursor-pointer transition-colors"
              style={{ color: isFav ? 'var(--accent)' : 'var(--text-muted)' }}
              title={isFav ? '取消喜欢' : '喜欢'}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3.5">
          <button
            onClick={toggleShuffle}
            className="p-1.5 rounded-full cursor-pointer transition-colors"
            style={{ color: shuffle ? 'var(--accent)' : 'var(--text-muted)' }}
            title="随机播放"
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button
            onClick={() => void prevTrack()}
            className="p-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer transition-colors"
            title="上一曲"
          >
            <SkipBack className="w-4.5 h-4.5 fill-current" />
          </button>
          <button
            onClick={() => void togglePlay()}
            className="w-10 h-10 rounded-full bg-[var(--text-primary)] text-[var(--bg-base)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-md"
            title={isPlaying ? '暂停 (Space)' : '播放 (Space)'}
          >
            {isPlaying ? <Pause className="w-4.5 h-4.5 fill-current" /> : <Play className="w-4.5 h-4.5 fill-current ml-0.5" />}
          </button>
          <button
            onClick={() => void nextTrack(false)}
            className="p-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] cursor-pointer transition-colors"
            title="下一曲"
          >
            <SkipForward className="w-4.5 h-4.5 fill-current" />
          </button>
          <button
            onClick={cycleRepeatMode}
            className="p-1.5 rounded-full cursor-pointer transition-colors"
            style={{ color: repeatMode === 'off' ? 'var(--text-muted)' : 'var(--accent)' }}
            title={repeatMode === 'one' ? '单曲循环' : repeatMode === 'all' ? '列表循环' : '顺序播放'}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={cycleAbLoop}
            disabled={Boolean(activeRadio) || !track}
            className="px-1.5 py-0.5 rounded border text-[10px] font-mono-tech cursor-pointer disabled:opacity-30 transition-colors"
            style={{
              borderColor: abActive ? 'var(--accent)' : 'var(--border)',
              color: abActive ? 'var(--accent)' : 'var(--text-muted)',
              background: abActive ? 'var(--accent-soft)' : 'transparent',
            }}
            title="A-B 片段循环（点1次设A，点2次设B，点3次取消）"
          >
            {abLabel}
          </button>

          <button
            onClick={cycleSpeed}
            className="px-2 py-0.5 rounded border border-[var(--border)] text-[10.5px] font-mono-tech text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            title="切换倍速"
          >
            {playbackRate}x
          </button>

          <div className="relative">
            <button
              onClick={() => setSleepMenuOpen((o) => !o)}
              className="p-1.5 rounded-lg cursor-pointer transition-colors"
              style={{ color: hasSleep ? 'var(--accent)' : 'var(--text-muted)' }}
              title="睡眠定时"
            >
              <Moon className="w-4 h-4" />
            </button>
            {sleepMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setSleepMenuOpen(false)} />
                <div className="absolute right-0 bottom-9 z-50 w-36 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl py-1.5 text-xs">
                  {[15, 30, 45, 60].map((min) => (
                    <button
                      key={min}
                      onClick={() => {
                        setSleepTimer(min);
                        setSleepMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      {min} 分钟后暂停
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      setSleepAfterCurrent(true);
                      setSleepMenuOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    播完本曲暂停
                  </button>
                  {hasSleep && (
                    <>
                      <div className="my-1 border-t border-[var(--border)]" />
                      <button
                        onClick={() => {
                          setSleepTimer(null);
                          setSleepMenuOpen(false);
                        }}
                        className="w-full px-3 py-1.5 text-left text-red-400 hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        取消定时
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          <button
            onClick={toggleEq}
            className="p-1.5 rounded-lg cursor-pointer transition-colors"
            style={{ color: showEq || eqEnabled ? 'var(--accent)' : 'var(--text-muted)' }}
            title="均衡器"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <button
            onClick={() => void window.mtape.openMiniMode()}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            title="Mini 悬浮磁带模式"
          >
            <PictureInPicture2 className="w-4 h-4" />
          </button>

          <button
            onClick={toggleQueue}
            className="p-1.5 rounded-lg cursor-pointer transition-colors"
            style={{ color: showQueue ? 'var(--accent)' : 'var(--text-muted)' }}
            title="播放列表 (Q)"
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 ml-0.5">
            <button
              onClick={toggleMute}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              title="静音 (M)"
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="mtape-slider w-18"
            />
          </div>
        </div>
      </div>
    </footer>
  );
};
