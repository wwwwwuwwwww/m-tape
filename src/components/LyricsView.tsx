import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileUp, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { LYRIC_STYLE_ORDER } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { audioEngine } from '../audio/audioEngine';
import { formatTime } from '../utils/format';

export function useActiveLyricIndex() {
  const currentLyrics = usePlayerStore((s) => s.currentLyrics);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const lyricOffsets = usePlayerStore((s) => s.lyricOffsets);

  return useMemo(() => {
    if (!currentLyrics?.synced || currentLyrics.lines.length === 0) return -1;
    const offsetSec = (currentTrackId ? lyricOffsets[currentTrackId] ?? 0 : 0) / 1000;
    const adjusted = currentTime + offsetSec;
    let idx = -1;
    for (let i = 0; i < currentLyrics.lines.length; i++) {
      if (currentLyrics.lines[i].time <= adjusted) idx = i;
      else break;
    }
    return idx;
  }, [currentLyrics, currentTime, currentTrackId, lyricOffsets]);
}

export const LyricsView: React.FC = () => {
  const currentLyrics = usePlayerStore((s) => s.currentLyrics);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const activeRadio = usePlayerStore((s) => s.activeRadio);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const lyricOffsets = usePlayerStore((s) => s.lyricOffsets);
  const lyricStyle = usePlayerStore((s) => s.lyricStyle);
  const lyricFontSize = usePlayerStore((s) => s.lyricFontSize);
  const setLyricStyle = usePlayerStore((s) => s.setLyricStyle);
  const fetchingLyrics = usePlayerStore((s) => s.fetchingLyrics);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const adjustLyricOffset = usePlayerStore((s) => s.adjustLyricOffset);
  const resetLyricOffset = usePlayerStore((s) => s.resetLyricOffset);
  const importLrcForCurrent = usePlayerStore((s) => s.importLrcForCurrent);
  const fetchOnlineLyrics = usePlayerStore((s) => s.fetchOnlineLyrics);

  const activeIdx = useActiveLyricIndex();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [userScrolling, setUserScrolling] = useState(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  // Swipe indicator toast inside lyrics area
  const [styleToast, setStyleToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const swipeLockRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);

  // Real-time bass energy for "pulse" style
  const [bassEnergy, setBassEnergy] = useState(0);
  useEffect(() => {
    if (lyricStyle !== 'pulse' || !isPlaying) {
      setBassEnergy(0);
      return;
    }
    let rafId = 0;
    const tick = () => {
      setBassEnergy(audioEngine.getBassEnergy());
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [lyricStyle, isPlaying]);

  const offsetMs = currentTrackId ? lyricOffsets[currentTrackId] ?? 0 : 0;
  const adjustedTime = currentTime + offsetMs / 1000;

  const stepStyle = (delta: -1 | 1) => {
    const idx = LYRIC_STYLE_ORDER.findIndex((o) => o.id === lyricStyle);
    const nextIdx = (idx + delta + LYRIC_STYLE_ORDER.length) % LYRIC_STYLE_ORDER.length;
    setLyricStyle(LYRIC_STYLE_ORDER[nextIdx].id);
    setStyleToast(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStyleToast(false), 1800);
  };

  useEffect(() => {
    if (userScrolling || activeIdx < 0 || lyricStyle === 'zen') return;
    const container = scrollRef.current;
    const el = lineRefs.current[activeIdx];
    if (!container || !el) return;
    const targetTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    container.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, [activeIdx, userScrolling, lyricStyle]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    // Horizontal trackpad swipe switches lyric style smoothly
    if (Math.abs(e.deltaX) > 26 && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4) {
      const now = Date.now();
      if (now - swipeLockRef.current > 420) {
        swipeLockRef.current = now;
        stepStyle(e.deltaX > 0 ? 1 : -1);
      }
      return;
    }
    if (Math.abs(e.deltaY) > 2) {
      setUserScrolling(true);
      if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = window.setTimeout(() => setUserScrolling(false), 3200);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 72) {
      stepStyle(dx < 0 ? 1 : -1);
    }
  };

  // Compute progress percentage inside current active line for "neon" & "typewriter"
  const activeProgress = useMemo(() => {
    if (!currentLyrics?.synced || activeIdx < 0) return 0;
    const cur = currentLyrics.lines[activeIdx];
    const next = currentLyrics.lines[activeIdx + 1];
    const span = next ? Math.max(0.8, next.time - cur.time) : 4.5;
    return Math.max(0, Math.min(1, (adjustedTime - cur.time) / span));
  }, [currentLyrics, activeIdx, adjustedTime]);

  const currentStyleMeta = LYRIC_STYLE_ORDER.find((o) => o.id === lyricStyle) ?? LYRIC_STYLE_ORDER[0];
  const f = lyricFontSize;

  return (
    <div
      className="relative flex flex-col h-full w-full min-h-0 group/lyrics select-none"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {/* Frameless hover-only utility controls (no border, no box) */}
      <div className="flex items-center justify-end gap-1.5 px-4 pt-1 pb-2 shrink-0 opacity-0 group-hover/lyrics:opacity-100 transition-opacity duration-200">
        {currentLyrics?.synced && (
          <div className="inline-flex items-center gap-0.5 text-[10px] font-mono-tech text-[var(--text-muted)] mr-1">
            <button onClick={() => void adjustLyricOffset(-500)} className="p-0.5 hover:text-[var(--text-primary)] cursor-pointer" title="延后 0.5s">
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="px-1">{offsetMs === 0 ? '0.0s' : `${offsetMs > 0 ? '+' : ''}${(offsetMs / 1000).toFixed(1)}s`}</span>
            <button onClick={() => void adjustLyricOffset(500)} className="p-0.5 hover:text-[var(--text-primary)] cursor-pointer" title="提前 0.5s">
              <Plus className="w-2.5 h-2.5" />
            </button>
            {offsetMs !== 0 && (
              <button onClick={() => void resetLyricOffset()} className="p-0.5 hover:text-[var(--accent)] cursor-pointer" title="重置偏移">
                <RotateCcw className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        )}
        <button
          onClick={() => void fetchOnlineLyrics()}
          disabled={!currentTrackId || fetchingLyrics}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] text-[var(--text-muted)] hover:text-[var(--accent)] disabled:opacity-35 cursor-pointer transition-colors"
          title="从 LRCLIB 免费在线搜词"
        >
          <Sparkles className="w-3 h-3" />
          {fetchingLyrics ? '搜索中…' : '搜词'}
        </button>
        <button
          onClick={() => void importLrcForCurrent()}
          disabled={!currentTrackId}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-35 cursor-pointer transition-colors"
          title="导入本地 .lrc"
        >
          <FileUp className="w-3 h-3" />
          LRC
        </button>
      </div>

      {/* Subtle invisible left/right click arrows on hover */}
      <button
        onClick={() => stepStyle(-1)}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1.5 text-[var(--text-muted)] opacity-0 group-hover/lyrics:opacity-55 hover:!opacity-100 transition-opacity cursor-pointer"
        title="上一个歌词样式"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        onClick={() => stepStyle(1)}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1.5 text-[var(--text-muted)] opacity-0 group-hover/lyrics:opacity-55 hover:!opacity-100 transition-opacity cursor-pointer"
        title="下一个歌词样式（或左右滑动）"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Main frameless lyrics canvas */}
      {activeRadio ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
          <div className="text-[11px] font-mono-tech tracking-[0.22em] text-[var(--accent)] mb-2">
            ● LIVE RADIO
          </div>
          <div className="text-xl font-semibold tracking-tight">{activeRadio.name}</div>
          <div className="text-xs text-[var(--text-muted)] mt-2">
            {activeRadio.country || '全球网络电台'}
            {activeRadio.tags ? ` · ${activeRadio.tags.split(',').slice(0, 3).join(' / ')}` : ''}
          </div>
        </div>
      ) : !currentLyrics || currentLyrics.lines.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
          <div className="text-sm text-[var(--text-secondary)]">暂无歌词</div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
            左右滑动可预览 8 种歌词样式 · 拖入 <span className="font-mono-tech">.lrc</span> 即可同步
          </p>
          {currentTrackId && (
            <button
              onClick={() => void fetchOnlineLyrics()}
              disabled={fetchingLyrics}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {fetchingLyrics ? '正在匹配歌词…' : '免费在线自动搜词'}
            </button>
          )}
        </div>
      ) : lyricStyle === 'zen' ? (
        /* Style 8: Zen Hero — single monumental line floating cleanly */
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
          <div
            className="font-bold tracking-tight leading-snug transition-all duration-500"
            style={{
              fontSize: `${32 * f}px`,
              color: 'var(--text-primary)',
            }}
          >
            {(activeIdx >= 0 ? currentLyrics.lines[activeIdx] : currentLyrics.lines[0])?.text}
          </div>
          {(activeIdx >= 0 ? currentLyrics.lines[activeIdx] : currentLyrics.lines[0])?.translation && (
            <div
              className="mt-3 text-[var(--text-secondary)] opacity-80"
              style={{ fontSize: `${15 * f}px` }}
            >
              {(activeIdx >= 0 ? currentLyrics.lines[activeIdx] : currentLyrics.lines[0])?.translation}
            </div>
          )}
          {activeIdx >= 0 && currentLyrics.lines[activeIdx + 1] && (
            <div
              className="mt-8 text-[var(--text-muted)] opacity-35 transition-opacity"
              style={{ fontSize: `${15 * f}px` }}
            >
              {currentLyrics.lines[activeIdx + 1].text}
            </div>
          )}
        </div>
      ) : (
        <div className="relative flex-1 min-h-0">
          <div
            ref={scrollRef}
            className={`h-full overflow-y-auto px-6 py-[36%] ${lyricStyle === 'terminal' ? 'space-y-2' : 'space-y-5'}`}
            style={{
              maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
              perspective: lyricStyle === 'perspective' ? '760px' : undefined,
            }}
          >
            {currentLyrics.lines.map((line, idx) => {
              const isActive = currentLyrics.synced && idx === activeIdx;
              const dist = activeIdx >= 0 ? Math.abs(idx - activeIdx) : 2;
              const signedDist = activeIdx >= 0 ? idx - activeIdx : idx;
              const seekHere = () => {
                if (currentLyrics.synced) {
                  seekTo(Math.max(0, line.time - offsetMs / 1000));
                  setUserScrolling(false);
                }
              };

              // 1. Fluid Depth
              if (lyricStyle === 'fluid') {
                const blurPx = currentLyrics.synced ? (isActive ? 0 : Math.min(2.8, dist * 0.65)) : 0;
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="block w-full text-left transition-all duration-300 cursor-pointer px-2"
                    style={{
                      opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.2, 0.66 - dist * 0.14)) : 0.85,
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                      transform: isActive ? 'translateX(4px) scale(1.02)' : 'scale(1)',
                      transformOrigin: 'left center',
                    }}
                  >
                    <div
                      className="leading-snug tracking-tight"
                      style={{
                        fontSize: `${(isActive ? 22 : 16) * f}px`,
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {line.text}
                    </div>
                    {line.translation && (
                      <div className="mt-1 text-[var(--text-muted)]" style={{ fontSize: `${12.5 * f}px` }}>
                        {line.translation}
                      </div>
                    )}
                  </button>
                );
              }

              // 2. Neon Sweep
              if (lyricStyle === 'neon') {
                const pct = activeProgress * 100;
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="flex items-start gap-2.5 w-full text-left transition-all duration-300 cursor-pointer px-1"
                    style={{ opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.18, 0.56 - dist * 0.1)) : 0.82 }}
                  >
                    <span
                      className="mt-2.5 w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        background: isActive ? 'var(--accent)' : 'transparent',
                        boxShadow: isActive ? '0 0 12px var(--accent)' : 'none',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className="leading-snug tracking-tight font-semibold"
                        style={
                          isActive
                            ? {
                                fontSize: `${21.5 * f}px`,
                                backgroundImage: `linear-gradient(90deg, var(--accent) 0%, #ffd59e ${pct.toFixed(1)}%, var(--text-muted) ${Math.min(100, pct + 14).toFixed(1)}%)`,
                                WebkitBackgroundClip: 'text',
                                backgroundClip: 'text',
                                color: 'transparent',
                                filter: 'drop-shadow(0 0 14px rgba(255,94,26,0.32))',
                              }
                            : { fontSize: `${15.5 * f}px`, color: 'var(--text-secondary)' }
                        }
                      >
                        {line.text}
                      </div>
                      {line.translation && (
                        <div className="mt-1 text-[var(--text-muted)]" style={{ fontSize: `${12 * f}px` }}>
                          {line.translation}
                        </div>
                      )}
                    </div>
                  </button>
                );
              }

              // 3. Cinema Editorial
              if (lyricStyle === 'cinema') {
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="block w-full text-center transition-all duration-300 cursor-pointer px-3"
                    style={{ opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.16, 0.52 - dist * 0.1)) : 0.85 }}
                  >
                    {isActive && <div className="w-8 h-[2px] rounded-full bg-[var(--accent)] mx-auto mb-2.5" />}
                    <div
                      className="leading-relaxed"
                      style={{
                        fontFamily: '"Songti SC", "STSong", "Georgia", "Times New Roman", serif',
                        fontSize: `${(isActive ? 24 : 16.5) * f}px`,
                        fontWeight: isActive ? 700 : 400,
                        letterSpacing: isActive ? '0.03em' : '0.01em',
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {line.text}
                    </div>
                    {line.translation && (
                      <div className="mt-1.5 text-[var(--text-muted)] italic" style={{ fontSize: `${12.5 * f}px` }}>
                        {line.translation}
                      </div>
                    )}
                  </button>
                );
              }

              // 4. Tape Terminal
              if (lyricStyle === 'terminal') {
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="flex items-baseline gap-2.5 w-full text-left px-2.5 py-1.5 border-l-2 transition-all cursor-pointer font-mono-tech"
                    style={{
                      borderColor: isActive ? 'var(--accent)' : 'transparent',
                      opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.26, 0.65 - dist * 0.08)) : 0.85,
                    }}
                  >
                    <span className="shrink-0" style={{ fontSize: `${10.5 * f}px`, color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {isActive ? '▸' : ' '} {currentLyrics.synced ? formatTime(line.time) : String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div
                        className="leading-snug"
                        style={{
                          fontSize: `${(isActive ? 15 : 13.5) * f}px`,
                          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        {line.text}
                      </div>
                      {line.translation && (
                        <div className="text-[var(--text-muted)] mt-0.5" style={{ fontSize: `${11 * f}px` }}>
                          {line.translation}
                        </div>
                      )}
                    </div>
                  </button>
                );
              }

              // 5. 3D Perspective Stage
              if (lyricStyle === 'perspective') {
                const rotX = Math.max(-28, Math.min(28, signedDist * -7));
                const tz = isActive ? 36 : Math.max(-140, -dist * 26);
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="block w-full text-center transition-all duration-300 cursor-pointer px-4"
                    style={{
                      opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.14, 0.62 - dist * 0.14)) : 0.85,
                      transform: `translateZ(${tz}px) rotateX(${rotX}deg)`,
                      transformStyle: 'preserve-3d',
                    }}
                  >
                    <div
                      className="leading-snug font-semibold tracking-tight"
                      style={{
                        fontSize: `${(isActive ? 23 : 16) * f}px`,
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                        textShadow: isActive ? '0 8px 28px rgba(0,0,0,0.45)' : 'none',
                      }}
                    >
                      {line.text}
                    </div>
                    {line.translation && (
                      <div className="mt-1 text-[var(--text-muted)]" style={{ fontSize: `${12 * f}px` }}>
                        {line.translation}
                      </div>
                    )}
                  </button>
                );
              }

              // 6. Audio Pulse
              if (lyricStyle === 'pulse') {
                const boost = isActive ? bassEnergy : 0;
                return (
                  <button
                    key={`${idx}-${line.time}`}
                    ref={(el) => { lineRefs.current[idx] = el; }}
                    onClick={seekHere}
                    className="block w-full text-left px-2 transition-transform duration-100 cursor-pointer"
                    style={{
                      opacity: currentLyrics.synced ? (isActive ? 1 : Math.max(0.22, 0.58 - dist * 0.12)) : 0.82,
                      transform: isActive ? `scale(${(1 + boost * 0.055).toFixed(3)}) translateX(${(boost * 4).toFixed(1)}px)` : 'scale(1)',
                      transformOrigin: 'left center',
                    }}
                  >
                    <div
                      className="leading-snug tracking-tight"
                      style={{
                        fontSize: `${(isActive ? 22 : 15.5) * f}px`,
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                        textShadow: isActive ? `0 0 ${Math.round(8 + boost * 28)}px var(--accent)` : 'none',
                      }}
                    >
                      {line.text}
                    </div>
                    {line.translation && (
                      <div className="mt-1 text-[var(--text-muted)]" style={{ fontSize: `${12.5 * f}px` }}>
                        {line.translation}
                      </div>
                    )}
                  </button>
                );
              }

              // 7. Typewriter Ink
              const charCount = isActive
                ? Math.max(1, Math.ceil(line.text.length * Math.min(1, activeProgress * 1.45)))
                : line.text.length;
              const isPast = currentLyrics.synced && activeIdx >= 0 && idx < activeIdx;
              return (
                <button
                  key={`${idx}-${line.time}`}
                  ref={(el) => { lineRefs.current[idx] = el; }}
                  onClick={seekHere}
                  className="block w-full text-left px-2 transition-opacity duration-300 cursor-pointer"
                  style={{
                    opacity: currentLyrics.synced ? (isActive ? 1 : isPast ? 0.34 : Math.max(0.18, 0.45 - dist * 0.08)) : 0.85,
                  }}
                >
                  <div
                    className="leading-snug font-mono-tech"
                    style={{
                      fontSize: `${(isActive ? 19 : 14.5) * f}px`,
                      fontWeight: isActive ? 700 : 400,
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {line.text.slice(0, charCount)}
                    {isActive && (
                      <span className="inline-block w-[7px] h-[1.05em] ml-1 align-middle bg-[var(--accent)] animate-pulse" />
                    )}
                  </div>
                  {line.translation && (!isActive || charCount >= line.text.length * 0.6) && (
                    <div className="mt-1 text-[var(--text-muted)]" style={{ fontSize: `${12 * f}px` }}>
                      {line.translation}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {userScrolling && activeIdx >= 0 && (
            <button
              onClick={() => setUserScrolling(false)}
              className="absolute bottom-8 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[11px] text-[var(--text-primary)] shadow-lg cursor-pointer"
            >
              回到当前
            </button>
          )}
        </div>
      )}

      {/* Auto-fading bottom swipe dots & current style name */}
      <div
        className={`flex flex-col items-center gap-1.5 pt-2 pb-1 shrink-0 transition-opacity duration-300 ${
          styleToast ? 'opacity-100' : 'opacity-0 group-hover/lyrics:opacity-75'
        }`}
      >
        <div className="text-[10.5px] font-mono-tech tracking-wider text-[var(--accent)]">
          {currentStyleMeta.label}
        </div>
        <div className="flex items-center gap-1.5">
          {LYRIC_STYLE_ORDER.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setLyricStyle(s.id);
                setStyleToast(true);
                if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
                toastTimerRef.current = window.setTimeout(() => setStyleToast(false), 1800);
              }}
              title={s.label}
              className="h-1 rounded-full transition-all cursor-pointer"
              style={{
                width: lyricStyle === s.id ? '14px' : '5px',
                background: lyricStyle === s.id ? 'var(--accent)' : 'var(--border-strong)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
