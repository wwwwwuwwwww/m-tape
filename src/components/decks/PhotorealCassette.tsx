import React, { useEffect, useRef } from 'react';
import type { HardwareDeckProps } from './types';
import { formatTime } from '../../utils/format';
import obsidianImg from '../../assets/decks/cassette_obsidian.png';
import braunImg from '../../assets/decks/cassette_braun.png';
import translucentImg from '../../assets/decks/cassette_translucent.png';

function drawCoilTexture(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  angle: number
) {
  if (outerR <= innerR + 1) return;
  ctx.save();
  ctx.translate(cx, cy);

  // Base dark magnetic ribbon disc
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.arc(0, 0, innerR, 0, Math.PI * 2, true);
  ctx.fillStyle = '#241913';
  ctx.fill();

  // Rotating radial sheen markings so motion reads effortlessly
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(218, 178, 148, 0.2)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, innerR + (outerR - innerR) * 0.55, a, a + 0.34);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 224, 198, 0.14)';
  ctx.lineWidth = 1.1;
  for (let r = innerR + 5; r < outerR - 2; r += 5) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Fixed-angle studio overhead shading (light stays locked!)
  const sheen = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(0.45, 'rgba(0,0,0,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpoolHub(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  angle: number,
  toothColor: string,
  ringColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Dark inner well
  ctx.fillStyle = '#0c0c10';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // 6 precision drive teeth
  ctx.strokeStyle = toothColor;
  ctx.lineWidth = r * 0.16;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.45), Math.sin(a) * (r * 0.45));
    ctx.lineTo(Math.cos(a) * (r * 0.84), Math.sin(a) * (r * 0.84));
    ctx.stroke();
  }

  // Accent inner ring
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  // Center spindle cap
  ctx.fillStyle = '#1d1d22';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const PhotorealCassette: React.FC<HardwareDeckProps> = ({
  skin,
  title,
  artist,
  album,
  specText,
  coverUrl,
  isPlaying,
  currentTime,
  duration,
  playbackRate,
  seekDirection,
  isRadio = false,
  mini = false,
  onTogglePlay,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ isPlaying, currentTime, duration, playbackRate, seekDirection, skin });
  stateRef.current = { isPlaying, currentTime, duration, playbackRate, seekDirection, skin };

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
      const h = Math.max(50, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let targetVel = 0;
      if (s.seekDirection !== 0) targetVel = s.seekDirection * 9.5;
      else if (s.isPlaying) targetVel = -1.75 * s.playbackRate;
      const ease = s.seekDirection !== 0 ? 12 : s.isPlaying ? 5 : 3;
      vel += (targetVel - vel) * Math.min(1, dt * ease);

      const prog = s.duration > 0 ? Math.max(0, Math.min(1, s.currentTime / s.duration)) : 0.35;
      angleL += vel * (0.8 + prog * 0.45) * dt;
      angleR += vel * (1.25 - prog * 0.45) * dt;

      if (s.skin === 'obsidian') {
        // Precise glass window coordinates measured from cassette_obsidian.png
        const winX = w * 0.088;
        const winY = h * 0.312;
        const winW = w * 0.824;
        const winH = h * 0.358;
        const lcx = w * 0.285;
        const rcx = w * 0.715;
        const cy = h * 0.49;
        const hubR = w * 0.062;
        const minR = hubR * 1.18;
        const maxR = h * 0.245;
        const lr = Math.sqrt((1 - prog) * (maxR ** 2 - minR ** 2) + minR ** 2);
        const rr = Math.sqrt(prog * (maxR ** 2 - minR ** 2) + minR ** 2);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, w * 0.025);
        ctx.clip();

        // Dark cavity base
        ctx.fillStyle = '#0d0d11';
        ctx.fillRect(winX, winY, winW, winH);

        drawCoilTexture(ctx, lcx, cy, lr, hubR * 0.96, angleL);
        drawCoilTexture(ctx, rcx, cy, rr, hubR * 0.96, angleR);
        drawSpoolHub(ctx, lcx, cy, hubR, angleL, '#dcd9d2', 'rgba(255,94,26,0.72)');
        drawSpoolHub(ctx, rcx, cy, hubR, angleR, '#dcd9d2', 'rgba(255,94,26,0.72)');

        // Fixed diagonal glass reflection sheen
        const glare = ctx.createLinearGradient(winX, winY, winX + winW * 0.55, winY + winH);
        glare.addColorStop(0, 'rgba(255,255,255,0.11)');
        glare.addColorStop(0.42, 'rgba(255,255,255,0.02)');
        glare.addColorStop(0.43, 'rgba(255,255,255,0)');
        glare.addColorStop(1, 'rgba(255,255,255,0.03)');
        ctx.fillStyle = glare;
        ctx.fillRect(winX, winY, winW, winH);
        ctx.restore();
      } else if (s.skin === 'braun') {
        // Precise twin hub positions measured from cassette_braun.png
        const lcx = w * 0.276;
        const rcx = w * 0.724;
        const cy = h * 0.455;
        const hubR = w * 0.072;
        drawSpoolHub(ctx, lcx, cy, hubR, angleL, '#18181c', '#e54d14');
        drawSpoolHub(ctx, rcx, cy, hubR, angleR, '#18181c', '#c8c8cf');
      } else {
        // Translucent smoked glass isometric: subtle glowing pulsing center aura
        if (s.isPlaying) {
          const pulse = 0.08 + Math.sin(now * 0.005) * 0.035;
          const g = ctx.createRadialGradient(w * 0.48, h * 0.48, 4, w * 0.48, h * 0.48, w * 0.34);
          g.addColorStop(0, `rgba(255, 130, 50, ${pulse.toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 94, 26, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const imgSrc = skin === 'obsidian' ? obsidianImg : skin === 'braun' ? braunImg : translucentImg;
  const aspect = skin === 'obsidian' ? '744 / 490' : skin === 'braun' ? '796 / 520' : '824 / 635';

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mini || !tiltRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (0.5 - (e.clientY - rect.top) / rect.height) * 7;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 9;
    tiltRef.current.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };
  const handleLeave = () => {
    if (tiltRef.current) tiltRef.current.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <div
      className="relative w-full max-w-[600px] mx-auto select-none"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <div
        ref={tiltRef}
        onClick={mini ? undefined : onTogglePlay}
        className={`relative w-full transition-transform duration-300 ease-out ${mini ? '' : 'cursor-pointer'}`}
        style={{
          aspectRatio: aspect,
          filter: 'drop-shadow(0 28px 55px rgba(0,0,0,0.62))',
        }}
      >
        {/* Photorealistic studio shell */}
        <img
          src={imgSrc}
          alt="Cassette Deck"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          draggable={false}
        />

        {/* 60fps mechanical canvas layer */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

        {/* Live dynamic label typography aligned onto the photographed label bar */}
        {skin === 'obsidian' && (
          <>
            <div
              className="absolute flex items-center gap-2.5 px-3 overflow-hidden pointer-events-none"
              style={{ left: '9%', top: '8.8%', width: '82%', height: '14.5%' }}
            >
              {coverUrl && (
                <img
                  src={coverUrl}
                  alt=""
                  className="h-[80%] aspect-square rounded-[4px] object-cover border border-black/20 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[#17161a] font-bold truncate leading-tight" style={{ fontSize: mini ? '10px' : '15px' }}>
                  {title}
                </div>
                <div className="text-[#17161a]/65 truncate mt-0.5" style={{ fontSize: mini ? '8px' : '11px' }}>
                  {album ? `${artist} · ${album}` : artist}
                </div>
              </div>
              <div className="text-right shrink-0 font-mono-tech text-[#17161a]">
                <div className="opacity-55 font-bold" style={{ fontSize: mini ? '6px' : '8.5px' }}>
                  {isRadio ? 'LIVE' : 'SIDE A'}
                </div>
                <div className="font-bold" style={{ fontSize: mini ? '7.5px' : '11.5px' }}>
                  {isRadio ? 'FM' : formatTime(currentTime)}
                </div>
              </div>
            </div>
            {/* Orange stripe readout */}
            <div
              className="absolute flex items-center justify-between px-3 font-mono-tech font-bold text-white pointer-events-none"
              style={{
                left: '9%',
                top: '23.1%',
                width: '82%',
                height: '3.2%',
                fontSize: mini ? '5.5px' : '8px',
                letterSpacing: '0.12em',
              }}
            >
              <span className="truncate">{specText}</span>
              <span>{isPlaying ? '● PLAYING' : seekDirection !== 0 ? (seekDirection > 0 ? '» FFWD' : '« REW') : '❚❚ PAUSED'}</span>
            </div>
          </>
        )}

        {skin === 'braun' && (
          <div
            className="absolute flex items-center justify-between px-4 overflow-hidden pointer-events-none"
            style={{ left: '12%', top: '13%', width: '76%', height: '14%' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              {coverUrl && (
                <img src={coverUrl} alt="" className="h-8 w-8 rounded object-cover border border-black/15 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-[#19181c] font-bold truncate" style={{ fontSize: mini ? '9px' : '13px' }}>
                  {title}
                </div>
                <div className="text-[#19181c]/60 truncate" style={{ fontSize: mini ? '7px' : '10px' }}>
                  {artist}
                </div>
              </div>
            </div>
            <span className="font-mono-tech font-bold text-[#19181c]/75 shrink-0" style={{ fontSize: mini ? '7px' : '10.5px' }}>
              {isRadio ? 'LIVE' : formatTime(currentTime)}
            </span>
          </div>
        )}
      </div>

      {/* Subtle caption under translucent isometric skin */}
      {skin === 'translucent' && !mini && (
        <div className="mt-2 text-center pointer-events-none">
          <div className="text-sm font-semibold truncate">{title}</div>
          <div className="text-[11px] font-mono-tech text-[var(--text-muted)] mt-0.5 truncate">
            {artist} · {specText} · {isRadio ? 'LIVE' : `${formatTime(currentTime)} / ${formatTime(duration)}`}
          </div>
        </div>
      )}
    </div>
  );
};
