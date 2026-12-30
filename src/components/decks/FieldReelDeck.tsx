import React, { useEffect, useRef } from 'react';
import type { HardwareDeckProps } from './types';
import { audioEngine } from '../../audio/audioEngine';
import { formatTime } from '../../utils/format';
import bodyImg from '../../assets/decks/field_reel_body.png';

function drawWoundTapeCoil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createRadialGradient(0, 0, innerR * 0.7, 0, 0, outerR);
  grad.addColorStop(0, '#160f0b');
  grad.addColorStop(0.55, '#3b271c');
  grad.addColorStop(1, '#1e140e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating subtle concentric winding highlights
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(218, 178, 148, 0.22)';
  ctx.lineWidth = 1.1;
  for (let r = innerR + 4; r < outerR - 2; r += 5) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI, Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawSectorWindowReel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  angle: number,
  variant: 'cream' | 'smoked'
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft cast drop shadow onto dark chassis well
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = R * 0.08;
  ctx.shadowOffsetY = R * 0.025;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fillStyle = variant === 'cream' ? '#dcd7ca' : 'rgba(66, 54, 46, 0.62)';
  ctx.fill();
  ctx.restore();

  // Rotating 3-window flange
  ctx.save();
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  // 3 symmetrical sector cutouts
  const innerCut = R * 0.42;
  const outerCut = R * 0.85;
  const span = 0.72; // radians
  for (let i = 0; i < 3; i++) {
    const mid = (i * Math.PI * 2) / 3 - Math.PI / 2;
    const a0 = mid - span / 2;
    const a1 = mid + span / 2;
    ctx.moveTo(Math.cos(a0) * innerCut, Math.sin(a0) * innerCut);
    ctx.arc(0, 0, innerCut, a0, a1, false);
    ctx.lineTo(Math.cos(a1) * outerCut, Math.sin(a1) * outerCut);
    ctx.arc(0, 0, outerCut, a1, a0, true);
    ctx.closePath();
  }

  if (variant === 'cream') {
    ctx.fillStyle = '#ddd7ca';
  } else {
    ctx.fillStyle = 'rgba(72, 58, 48, 0.56)';
  }
  ctx.fill('evenodd');

  // Rim bevel stroke
  ctx.strokeStyle = variant === 'cream' ? 'rgba(255,255,255,0.45)' : 'rgba(255,220,190,0.28)';
  ctx.lineWidth = Math.max(1.2, R * 0.012);
  ctx.beginPath();
  ctx.arc(0, 0, R - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle crimson-orange leader tab inside smoked right reel
  if (variant === 'smoked') {
    ctx.strokeStyle = 'rgba(226, 86, 52, 0.82)';
    ctx.lineWidth = R * 0.036;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(R * 0.34, 0);
    ctx.lineTo(R * 0.68, -R * 0.14);
    ctx.stroke();
  }

  // Subtle 3 flange rivets
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    ctx.fillStyle = variant === 'cream' ? '#8c877c' : '#2a2420';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * 0.36, Math.sin(a) * R * 0.36, R * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // FIXED-ANGLE overhead studio lighting overlay (doesn't spin!)
  const light = ctx.createLinearGradient(-R, -R, R, R);
  if (variant === 'cream') {
    light.addColorStop(0, 'rgba(255,255,255,0.24)');
    light.addColorStop(0.45, 'rgba(255,255,255,0)');
    light.addColorStop(1, 'rgba(0,0,0,0.28)');
  } else {
    light.addColorStop(0, 'rgba(255,245,235,0.18)');
    light.addColorStop(0.48, 'rgba(255,255,255,0)');
    light.addColorStop(1, 'rgba(0,0,0,0.34)');
  }
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();

  // Center brushed aluminum hub & spindle lock (spins softly with reel)
  const hubR = R * 0.255;
  const hubGrad = ctx.createRadialGradient(-hubR * 0.25, -hubR * 0.25, hubR * 0.1, 0, 0, hubR);
  hubGrad.addColorStop(0, '#f0eee8');
  hubGrad.addColorStop(0.55, '#9d9a94');
  hubGrad.addColorStop(1, '#4c4a46');
  ctx.fillStyle = hubGrad;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Center stainless pin
  ctx.fillStyle = '#2b2a29';
  ctx.beginPath();
  ctx.arc(0, 0, hubR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-hubR * 0.06, -hubR * 0.06, hubR * 0.11, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const FieldReelDeck: React.FC<HardwareDeckProps> = ({
  title,
  artist,
  currentTime,
  duration,
  isPlaying,
  playbackRate,
  seekDirection,
  isRadio = false,
  mini = false,
  onTogglePlay,
  onAdjustVolume,
  onNext,
  onToggleEq,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lampRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ isPlaying, currentTime, duration, playbackRate, seekDirection });
  stateRef.current = { isPlaying, currentTime, duration, playbackRate, seekDirection };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let angleL = 0;
    let angleR = 0;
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
      if (s.seekDirection !== 0) targetVel = s.seekDirection * 6.5;
      else if (s.isPlaying) targetVel = -0.95 * s.playbackRate;
      vel += (targetVel - vel) * Math.min(1, dt * (s.seekDirection !== 0 ? 10 : s.isPlaying ? 4.5 : 2.8));

      const prog = s.duration > 0 ? Math.max(0, Math.min(1, s.currentTime / s.duration)) : 0.32;
      angleL += vel * (0.82 + prog * 0.42) * dt;
      angleR += vel * (1.22 - prog * 0.42) * dt;

      // Pixel-verified circular reel positions on field_reel_body.png (760x589)
      const lcx = w * 0.258;
      const rcx = w * 0.742;
      const cy = h * 0.36;
      const reelR = w * 0.236;
      const minCoil = reelR * 0.4;
      const maxCoil = reelR * 0.88;
      const lCoil = Math.sqrt((1 - prog) * (maxCoil ** 2 - minCoil ** 2) + minCoil ** 2);
      const rCoil = Math.sqrt(prog * (maxCoil ** 2 - minCoil ** 2) + minCoil ** 2);

      // 1. Dynamic wound copper tape coils
      drawWoundTapeCoil(ctx, lcx, cy, lCoil, minCoil * 0.8, angleL);
      drawWoundTapeCoil(ctx, rcx, cy, rCoil, minCoil * 0.8, angleR);

      // 2. Mathematically centered, zero-wobble 3-window reels
      drawSectorWindowReel(ctx, lcx, cy, reelR, angleL, 'cream');
      drawSectorWindowReel(ctx, rcx, cy, reelR, angleR, 'smoked');

      if (lampRef.current) {
        const energy = s.isPlaying ? audioEngine.getBassEnergy() : 0;
        lampRef.current.style.opacity = s.isPlaying ? String(0.55 + energy * 0.45) : '0.18';
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full max-w-[590px] mx-auto select-none">
      <div
        className="relative w-full overflow-hidden rounded-[8px]"
        style={{
          aspectRatio: '760 / 589',
          filter: 'drop-shadow(0 30px 58px rgba(0,0,0,0.68))',
        }}
      >
        <img
          src={bodyImg}
          alt="Field Reel Deck"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          draggable={false}
        />

        {/* Mathematical 60fps reels + dynamic copper tape coils */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Pixel-verified masking tape label (0.338, 0.688, 0.314, 0.098) */}
        <div
          className="absolute flex flex-col items-center justify-center px-2.5 overflow-hidden pointer-events-none text-center"
          style={{ left: '34.5%', top: '70%', width: '30%', height: '7.6%', transform: 'rotate(-0.5deg)' }}
        >
          <div
            className="text-[#23201b] font-semibold truncate w-full leading-none font-mono-tech"
            style={{ fontSize: mini ? '6px' : '9.5px' }}
          >
            {title}
          </div>
          {!mini && (
            <div className="text-[#23201b]/65 truncate w-full mt-0.5 font-mono-tech" style={{ fontSize: '7.5px' }}>
              {artist}
            </div>
          )}
        </div>

        {/* Pixel-verified 4-digit mechanical counter (0.813, 0.720, 0.092, 0.058) */}
        <div
          className="absolute flex items-center justify-center font-mono-tech font-bold text-[#e8e5db] tracking-[0.2em] pointer-events-none"
          style={{ left: '81.3%', top: '72%', width: '9.2%', height: '5.8%', fontSize: mini ? '5px' : '8px' }}
        >
          {isRadio ? 'LIVE' : formatTime(currentTime).replace(':', '')}
        </div>

        {/* Pixel-verified amber jewel indicator lamp (0.261, 0.873) */}
        <div
          ref={lampRef}
          className="absolute rounded-full pointer-events-none blur-[5px]"
          style={{
            left: '26.1%',
            top: '87.3%',
            width: '4.5%',
            aspectRatio: '1 / 1',
            background: '#ff9628',
            opacity: 0.25,
            transform: 'translate(-50%, -50%)',
          }}
        />

        {/* Pixel-verified interactive controls */}
        {!mini && (
          <>
            {/* Bottom-right CONTROL knurled knob */}
            <button
              onClick={onTogglePlay}
              onDoubleClick={onNext}
              title="点击播放 / 暂停（双击下一曲）"
              className="absolute rounded-full cursor-pointer hover:ring-2 hover:ring-[var(--accent)]/60 transition"
              style={{ left: '80.0%', top: '80.8%', width: '13.3%', height: '16.3%' }}
            />
            {/* Bottom-left VOL thumbwheel */}
            <div
              onWheel={(e) => {
                e.preventDefault();
                onAdjustVolume?.(e.deltaY < 0 ? 0.05 : -0.05);
              }}
              title="滚轮调节音量"
              className="absolute cursor-ns-resize hover:ring-1 hover:ring-[var(--accent)]/55 rounded"
              style={{ left: '5.0%', top: '76.7%', width: '5.8%', height: '15.6%' }}
            />
            {/* Bottom-left EQ thumbwheel */}
            <button
              onClick={onToggleEq}
              title="打开 10 段均衡器"
              className="absolute cursor-pointer hover:ring-1 hover:ring-[var(--accent)]/55 rounded"
              style={{ left: '12.9%', top: '76.7%', width: '5.8%', height: '15.6%' }}
            />
          </>
        )}
      </div>
    </div>
  );
};
