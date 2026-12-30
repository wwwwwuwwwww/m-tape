import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatTime } from '../utils/format';

export const WaveformScrubber: React.FC = () => {
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const peaks = usePlayerStore((s) => s.waveformPeaks);
  const abLoop = usePlayerStore((s) => s.abLoop);
  const activeRadio = usePlayerStore((s) => s.activeRadio);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setSeekingState = usePlayerStore((s) => s.setSeekingState);
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [draggingRatio, setDraggingRatio] = useState<number | null>(null);

  const displayPeaks = useMemo(() => {
    if (peaks.length > 0) return peaks;
    return Array.from({ length: 180 }, (_, i) => {
      const wave = 0.16 + 0.08 * Math.sin(i * 0.27) + 0.04 * Math.cos(i * 0.71);
      return currentTrackId || activeRadio ? wave : 0.12;
    });
  }, [peaks, currentTrackId, activeRadio]);

  const progress =
    draggingRatio !== null
      ? draggingRatio
      : !activeRadio && duration > 0
        ? Math.max(0, Math.min(1, currentTime / duration))
        : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(100, rect.width);
      const h = Math.max(24, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue('--accent').trim() || '#ff5e1a';
      const unplayed = styles.getPropertyValue('--wave-unplayed').trim() || 'rgba(255,255,255,0.17)';
      const hover = styles.getPropertyValue('--wave-hover').trim() || 'rgba(255,255,255,0.36)';

      // Draw AB Loop shaded zone if set
      if (!activeRadio && duration > 0 && abLoop.a !== null) {
        const ax = (abLoop.a / duration) * w;
        if (abLoop.b !== null) {
          const bx = (abLoop.b / duration) * w;
          ctx.fillStyle = accent;
          ctx.globalAlpha = 0.14;
          ctx.fillRect(ax, 0, Math.max(2, bx - ax), h);
          ctx.globalAlpha = 0.9;
          ctx.fillRect(bx - 1, 0, 2, h);
        }
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(ax - 1, 0, 2, h);
        ctx.globalAlpha = 1;
      }

      const barW = 2;
      const gap = 2;
      const step = barW + gap;
      const barCount = Math.max(20, Math.floor(w / step));

      for (let i = 0; i < barCount; i++) {
        const ratio = i / barCount;
        const srcIdx = Math.min(displayPeaks.length - 1, Math.floor(ratio * displayPeaks.length));
        const amp = displayPeaks[srcIdx] ?? 0.15;
        const barH = Math.max(2.5, amp * (h - 4));
        const x = i * step;
        const y = (h - barH) / 2;

        if (ratio <= progress) ctx.fillStyle = accent;
        else if (hoverRatio !== null && ratio <= hoverRatio) ctx.fillStyle = hover;
        else ctx.fillStyle = unplayed;

        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 1);
        ctx.fill();
      }
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [displayPeaks, progress, hoverRatio, abLoop, duration, activeRadio]);

  const ratioFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeRadio || !currentTrackId || duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = ratioFromClientX(e.clientX);
    setDraggingRatio(r);
    setSeekingState(true, r >= progress ? 1 : -1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = ratioFromClientX(e.clientX);
    setHoverRatio(r);
    if (draggingRatio !== null) {
      setDraggingRatio(r);
      setSeekingState(true, r >= draggingRatio ? 1 : -1);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRatio === null) return;
    const r = ratioFromClientX(e.clientX);
    seekTo(r * duration);
    setDraggingRatio(null);
    setSeekingState(false, 0);
  };

  return (
    <div
      ref={containerRef}
      className={`relative h-8 w-full ${activeRadio ? 'cursor-default' : 'cursor-pointer'} select-none flex items-center`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        if (draggingRatio === null) setHoverRatio(null);
      }}
    >
      <canvas ref={canvasRef} className="w-full h-7 block" />
      {hoverRatio !== null && !activeRadio && duration > 0 && (
        <div
          className="pointer-events-none absolute -top-7 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[10px] font-mono-tech text-[var(--text-primary)] shadow-md"
          style={{
            left: `clamp(20px, ${hoverRatio * 100}%, calc(100% - 20px))`,
            transform: 'translateX(-50%)',
          }}
        >
          {formatTime(hoverRatio * duration)}
        </div>
      )}
    </div>
  );
};
