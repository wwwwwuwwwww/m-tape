import React, { useEffect, useRef } from 'react';
import type { HardwareDeckProps } from './types';
import { audioEngine } from '../../audio/audioEngine';
import { formatTime } from '../../utils/format';
import bodyImg from '../../assets/decks/studio_reel_body.png';

function drawNabReel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  angle: number,
  coilR: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // 1. Dynamic dark copper magnetic tape coil underneath
  const minCoil = R * 0.42;
  const cg = ctx.createRadialGradient(0, 0, minCoil * 0.75, 0, 0, coilR);
  cg.addColorStop(0, '#160f0b');
  cg.addColorStop(0.55, '#3d281c');
  cg.addColorStop(1, '#20140e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 0, coilR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle spinning concentric sheen inside cutout windows
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(220, 180, 150, 0.2)';
  ctx.lineWidth = 1.1;
  for (let r = minCoil + 4; r < coilR - 2; r += 5) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 0.5);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Brushed champagne-silver 3-spoke NAB flange (rotating)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = R * 0.08;
  ctx.shadowOffsetY = R * 0.025;
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  // 3 symmetrical trapezoidal NAB cutouts
  const innerCut = R * 0.46;
  const outerCut = R * 0.87;
  const span = 0.56;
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
  ctx.fillStyle = '#cfcdc6';
  ctx.fill('evenodd');
  ctx.restore();

  // 3. FIXED-ANGLE brushed metallic studio sheen (does NOT spin!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  for (let i = 0; i < 3; i++) {
    const mid = (i * Math.PI * 2) / 3 - Math.PI / 2 + angle;
    const a0 = mid - span / 2;
    const a1 = mid + span / 2;
    ctx.moveTo(Math.cos(a0) * innerCut, Math.sin(a0) * innerCut);
    ctx.arc(0, 0, innerCut, a0, a1, false);
    ctx.lineTo(Math.cos(a1) * outerCut, Math.sin(a1) * outerCut);
    ctx.arc(0, 0, outerCut, a1, a0, true);
    ctx.closePath();
  }
  ctx.clip('evenodd');

  const conic = ctx.createConicGradient(-Math.PI / 3, 0, 0);
  conic.addColorStop(0.0, 'rgba(255,255,255,0.28)');
  conic.addColorStop(0.22, 'rgba(0,0,0,0.08)');
  conic.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  conic.addColorStop(0.7, 'rgba(0,0,0,0.16)');
  conic.addColorStop(1.0, 'rgba(255,255,255,0.28)');
  ctx.fillStyle = conic;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.restore();

  // Crisp metallic outer rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = Math.max(1.2, R * 0.01);
  ctx.beginPath();
  ctx.arc(0, 0, R - 1, 0, Math.PI * 2);
  ctx.stroke();

  // 4. Machined NAB center lock hub (3-prong)
  const hubR = R * 0.255;
  const hg = ctx.createRadialGradient(-hubR * 0.25, -hubR * 0.25, hubR * 0.1, 0, 0, hubR);
  hg.addColorStop(0, '#f5f4f0');
  hg.addColorStop(0.55, '#9e9c96');
  hg.addColorStop(1, '#3d3c39');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = '#1e1d1c';
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * hubR * 0.62, Math.sin(a) * hubR * 0.62, hubR * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = '#252422';
  ctx.beginPath();
  ctx.arc(0, 0, hubR * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const StudioReelDeck: React.FC<HardwareDeckProps> = ({
  title,
  artist,
  specText,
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
    let vuL = 0.08;
    let vuR = 0.08;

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
      else if (s.isPlaying) targetVel = -0.9 * s.playbackRate;
      vel += (targetVel - vel) * Math.min(1, dt * (s.seekDirection !== 0 ? 10 : s.isPlaying ? 4.5 : 2.8));

      const prog = s.duration > 0 ? Math.max(0, Math.min(1, s.currentTime / s.duration)) : 0.35;
      angleL += vel * (0.8 + prog * 0.42) * dt;
      angleR += vel * (1.24 - prog * 0.42) * dt;

      // Pixel-verified NAB reel centers on studio_reel_body.png (832x756)
      const reelR = w * 0.24;
      const minCoil = reelR * 0.42;
      const maxCoil = reelR * 0.88;
      const lCoil = Math.sqrt((1 - prog) * (maxCoil ** 2 - minCoil ** 2) + minCoil ** 2);
      const rCoil = Math.sqrt(prog * (maxCoil ** 2 - minCoil ** 2) + minCoil ** 2);

      drawNabReel(ctx, w * 0.2668, h * 0.2943, reelR, angleL, lCoil);
      drawNabReel(ctx, w * 0.7332, h * 0.2943, reelR, angleR, rCoil);

      // Pixel-verified dual analog stereo VU meter needles inside amber housings
      const levels = s.isPlaying ? audioEngine.getStereoLevels() : { leftRms: 0, rightRms: 0, leftPeak: 0, rightPeak: 0 };
      const tL = Math.min(1, levels.leftRms * 2.9);
      const tR = Math.min(1, levels.rightRms * 2.9);
      vuL += (tL - vuL) * (tL > vuL ? 0.36 : 0.09);
      vuR += (tR - vuR) * (tR > vuR ? 0.36 : 0.09);

      const drawNeedle = (px: number, py: number, len: number, val: number) => {
        const ang = -Math.PI * 0.76 + val * Math.PI * 0.52;
        ctx.save();
        ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        ctx.lineWidth = Math.max(1.8, w * 0.004);
        ctx.beginPath();
        ctx.moveTo(px + 1, py + 1);
        ctx.lineTo(px + 1 + Math.cos(ang) * len, py + 1 + Math.sin(ang) * len);
        ctx.stroke();

        ctx.strokeStyle = '#1b120d';
        ctx.lineWidth = Math.max(1.4, w * 0.003);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
        ctx.stroke();
        ctx.restore();
      };

      drawNeedle(w * 0.168, h * 0.872, h * 0.068, vuL);
      drawNeedle(w * 0.356, h * 0.872, h * 0.068, vuR);

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full max-w-[540px] mx-auto select-none">
      <div
        className="relative w-full"
        style={{
          aspectRatio: '832 / 756',
          filter: 'drop-shadow(0 30px 58px rgba(0,0,0,0.68))',
        }}
      >
        <img
          src={bodyImg}
          alt="Studio Hi-Fi Reel"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          draggable={false}
        />

        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Pixel-verified black magnetic head block cover (0.210, 0.582, 0.246, 0.114) */}
        <div
          onClick={mini ? undefined : onTogglePlay}
          className={`absolute flex flex-col items-center justify-center text-center px-2 overflow-hidden ${mini ? 'pointer-events-none' : 'cursor-pointer'}`}
          style={{ left: '21.0%', top: '58.2%', width: '24.6%', height: '11.4%' }}
          title="点击播放 / 暂停"
        >
          <div className="text-[#ece8df] font-semibold truncate w-full" style={{ fontSize: mini ? '6px' : '10.5px' }}>
            {title}
          </div>
          <div className="text-[#b6b1a7] truncate w-full mt-0.5 font-mono-tech" style={{ fontSize: mini ? '5px' : '8px' }}>
            {isRadio ? 'LIVE STREAM' : `${artist} · ${formatTime(currentTime)}`}
          </div>
          {!mini && (
            <div className="text-[#ff8547] truncate w-full mt-0.5 font-mono-tech tracking-wider" style={{ fontSize: '7.2px' }}>
              {specText}
            </div>
          )}
        </div>

        {/* Pixel-verified dual rotary aluminum volume knobs (0.442, 0.784, 0.201, 0.112) */}
        {!mini && (
          <div
            onWheel={(e) => {
              e.preventDefault();
              onAdjustVolume?.(e.deltaY < 0 ? 0.05 : -0.05);
            }}
            title="滚轮调节音量"
            className="absolute rounded-full cursor-ns-resize hover:ring-2 hover:ring-[var(--accent)]/50 transition"
            style={{ left: '44.2%', top: '78.4%', width: '20.1%', height: '11.2%' }}
          />
        )}
      </div>
    </div>
  );
};
