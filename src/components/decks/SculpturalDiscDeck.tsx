import React, { useEffect, useRef } from 'react';
import type { HardwareDeckProps } from './types';
import { audioEngine } from '../../audio/audioEngine';
import { formatTime } from '../../utils/format';
import bodyImg from '../../assets/decks/disc_body.png';

export const SculpturalDiscDeck: React.FC<HardwareDeckProps> = ({
  title,
  artist,
  specText,
  coverUrl,
  currentTime,
  duration,
  isPlaying,
  playbackRate,
  seekDirection,
  isRadio = false,
  mini = false,
  onTogglePlay,
  onAdjustVolume,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLImageElement | null>(null);
  const stateRef = useRef({ isPlaying, playbackRate, seekDirection });
  stateRef.current = { isPlaying, playbackRate, seekDirection };

  useEffect(() => {
    if (!coverUrl) {
      coverRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      coverRef.current = img;
    };
    img.src = coverUrl;
  }, [coverUrl]);

  // Measured coral platter ellipse inside disc_body.png (crop 92..1060, 165..760 -> 968x595)
  // center: (475.5-92)/968 = 0.3962, (392-165)/595 = 0.3815, rx/w = 221.5/968 = 0.2288, ry/h = 105/595 = 0.1765
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let angle = 0;
    let vel = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const s = stateRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(80, rect.width);
      const h = Math.max(60, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let targetVel = 0;
      if (s.seekDirection !== 0) targetVel = s.seekDirection * 5.2;
      else if (s.isPlaying) targetVel = 0.72 * s.playbackRate;
      vel += (targetVel - vel) * Math.min(1, dt * (s.isPlaying ? 4.2 : 2.6));
      angle += vel * dt;

      const cx = w * 0.3962;
      const cy = h * 0.3815;
      const rx = w * 0.2288;
      const ry = h * 0.1765;

      // Subtle spinning grooves / sheen sweeping across the coral disc
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);

      // Optional circular album art label right around the spindle when song has a real cover
      if (coverRef.current && coverRef.current.complete && coverRef.current.naturalWidth > 0) {
        const lr = rx * 0.42;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.arc(0, 0, lr, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(coverRef.current, -lr, -lr, lr * 2, lr * 2);
        ctx.restore();
      }

      // Rotating faint groove marks so rotation is unmistakably alive even without cover art
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = 'rgba(255, 232, 220, 0.22)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(0, 0, rx * 0.74, a, a + 0.55);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(90, 20, 10, 0.16)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-rx * 0.92, 0);
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Breathing 4 pinpoint warm-orange LED dots along front-right aluminum bezel
      const energy = s.isPlaying ? audioEngine.getBassEnergy() : 0;
      const glowAlpha = s.isPlaying ? 0.38 + energy * 0.48 : 0.1;
      for (let i = 0; i < 4; i++) {
        const lx = w * (0.688 + i * 0.0258);
        const ly = h * 0.652;
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, w * 0.018);
        g.addColorStop(0, `rgba(255, 130, 62, ${glowAlpha.toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 94, 26, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, w * 0.018, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full max-w-[640px] mx-auto select-none">
      <div
        className="relative w-full"
        style={{
          aspectRatio: '968 / 595',
          filter: 'drop-shadow(0 30px 58px rgba(0,0,0,0.68))',
        }}
      >
        <img src={bodyImg} alt="Space-Gray Concept Turntable" className="absolute inset-0 w-full h-full object-contain pointer-events-none" draggable={false} />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Interactive hit zones */}
        {!mini && (
          <>
            <button
              onClick={onTogglePlay}
              title="点击播放 / 暂停"
              className="absolute rounded-full cursor-pointer"
              style={{ left: '16.5%', top: '20%', width: '46%', height: '36%' }}
            />
            <button
              onClick={onTogglePlay}
              title="播放 / 暂停"
              className="absolute rounded-full cursor-pointer hover:ring-2 hover:ring-[var(--accent)]/60 transition"
              style={{ left: '81.5%', top: '62%', width: '7.5%', height: '6.5%' }}
            />
            <div
              onWheel={(e) => {
                e.preventDefault();
                onAdjustVolume?.(e.deltaY < 0 ? 0.05 : -0.05);
              }}
              title="滚轮调节音量"
              className="absolute rounded-full cursor-ns-resize hover:ring-1 hover:ring-[var(--accent)]/40 transition"
              style={{ left: '66%', top: '12%', width: '20%', height: '24%' }}
            />
          </>
        )}
      </div>

      {!mini && (
        <div className="mt-1.5 text-center pointer-events-none">
          <div className="text-sm font-semibold truncate">{title}</div>
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)] mt-0.5 truncate">
            {artist} · {specText} · {isRadio ? 'LIVE' : `${formatTime(currentTime)} / ${formatTime(duration)}`}
          </div>
        </div>
      )}
    </div>
  );
};
