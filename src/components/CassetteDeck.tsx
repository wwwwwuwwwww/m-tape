import React, { useEffect, useRef, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { audioEngine } from '../audio/audioEngine';
import { formatSpecBadge, formatTime } from '../utils/format';

const SPOOL_LEFT_X = 162;
const SPOOL_RIGHT_X = 358;
const SPOOL_Y = 178;
const HUB_RADIUS = 25;
const MIN_COIL_RADIUS = 31;
const MAX_COIL_RADIUS = 66;

function SpoolHub({ cx, cy, idSuffix }: { cx: number; cy: number; idSuffix: string }) {
  const teeth = [0, 60, 120, 180, 240, 300];
  return (
    <g>
      {/* Metallic outer collar */}
      <circle
        cx={cx}
        cy={cy}
        r={HUB_RADIUS}
        fill={`url(#hubMetal-${idSuffix})`}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1"
      />
      {/* Recessed inner well */}
      <circle cx={cx} cy={cy} r={HUB_RADIUS - 4.5} fill="#0b0b0e" />
      {/* Phosphor orange precision ring */}
      <circle
        cx={cx}
        cy={cy}
        r={HUB_RADIUS - 6.2}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.2"
        opacity="0.72"
      />
      {/* 6 sculpted drive teeth */}
      {teeth.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * 10.5;
        const y1 = cy + Math.sin(rad) * 10.5;
        const x2 = cx + Math.cos(rad) * 18.8;
        const y2 = cy + Math.sin(rad) * 18.8;
        return (
          <line
            key={`${idSuffix}-${deg}`}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#e9e6de"
            strokeWidth="3.6"
            strokeLinecap="round"
            opacity="0.92"
          />
        );
      })}
      {/* Center spindle bevel */}
      <circle cx={cx} cy={cy} r={10.2} fill="#18181d" stroke="rgba(255,255,255,0.24)" strokeWidth="0.9" />
      <circle cx={cx} cy={cy} r={4.2} fill="var(--accent)" opacity="0.9" />
      <circle cx={cx - 1.2} cy={cy - 1.2} r={1.2} fill="rgba(255,255,255,0.6)" />
    </g>
  );
}

export const CassetteDeck: React.FC = () => {
  const currentTrackId = usePlayerStore((s) => s.currentTrackId);
  const tracks = usePlayerStore((s) => s.tracks);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const seekDirection = usePlayerStore((s) => s.seekDirection);
  const getCoverUrl = usePlayerStore((s) => s.getCoverUrl);

  const track = tracks.find((t) => t.id === currentTrackId) ?? null;
  const coverUrl = track ? getCoverUrl(track.coverFile) : null;
  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  // Dynamic magnetic tape coil radii: left empties, right fills as track plays
  const leftArea = (1 - progress) * (MAX_COIL_RADIUS ** 2 - MIN_COIL_RADIUS ** 2) + MIN_COIL_RADIUS ** 2;
  const rightArea = progress * (MAX_COIL_RADIUS ** 2 - MIN_COIL_RADIUS ** 2) + MIN_COIL_RADIUS ** 2;
  const leftCoilR = Math.sqrt(leftArea);
  const rightCoilR = Math.sqrt(rightArea);

  const leftHubRef = useRef<SVGGElement | null>(null);
  const rightHubRef = useRef<SVGGElement | null>(null);
  const leftCoilTexRef = useRef<SVGGElement | null>(null);
  const rightCoilTexRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<SVGLineElement | null>(null);
  const ledRef = useRef<SVGCircleElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const [hovered, setHovered] = useState(false);

  const stateRef = useRef({ isPlaying, playbackRate, seekDirection, progress, hovered });
  stateRef.current = { isPlaying, playbackRate, seekDirection, progress, hovered };

  const targetTiltRef = useRef({ rx: 0, ry: 0, sx: 50, sy: 50 });

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let angleLeft = 0;
    let angleRight = 0;
    let velocity = 0;
    let ribbonOffset = 0;
    let curRx = 0;
    let curRy = 0;
    let curSx = 50;
    let curSy = 50;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const {
        isPlaying: playing,
        playbackRate: rate,
        seekDirection: seekDir,
        progress: prog,
        hovered: isHovered,
      } = stateRef.current;

      let targetVelocity = 0;
      if (seekDir !== 0) {
        targetVelocity = seekDir * 440;
      } else if (playing) {
        targetVelocity = -62 * rate;
      }

      const ease = seekDir !== 0 ? 12 : playing ? 5.2 : 3.0;
      velocity += (targetVelocity - velocity) * Math.min(1, dt * ease);

      const leftFactor = 0.78 + prog * 0.48;
      const rightFactor = 1.28 - prog * 0.48;
      angleLeft = (angleLeft + velocity * leftFactor * dt) % 360;
      angleRight = (angleRight + velocity * rightFactor * dt) % 360;

      if (leftHubRef.current) {
        leftHubRef.current.setAttribute('transform', `rotate(${angleLeft} ${SPOOL_LEFT_X} ${SPOOL_Y})`);
      }
      if (rightHubRef.current) {
        rightHubRef.current.setAttribute('transform', `rotate(${angleRight} ${SPOOL_RIGHT_X} ${SPOOL_Y})`);
      }
      if (leftCoilTexRef.current) {
        leftCoilTexRef.current.setAttribute('transform', `rotate(${angleLeft} ${SPOOL_LEFT_X} ${SPOOL_Y})`);
      }
      if (rightCoilTexRef.current) {
        rightCoilTexRef.current.setAttribute('transform', `rotate(${angleRight} ${SPOOL_RIGHT_X} ${SPOOL_Y})`);
      }

      if (ribbonRef.current && Math.abs(velocity) > 0.5) {
        ribbonOffset = (ribbonOffset + velocity * dt * 0.42) % 24;
        ribbonRef.current.setAttribute('stroke-dashoffset', String(ribbonOffset));
      }

      const energy = playing ? audioEngine.getBassEnergy() : 0;

      if (glowRef.current) {
        const opacity = playing ? 0.14 + energy * 0.28 : 0.06;
        const scale = playing ? 1 + energy * 0.08 : 0.96;
        glowRef.current.style.opacity = opacity.toFixed(3);
        glowRef.current.style.transform = `scale(${scale.toFixed(3)})`;
      }

      if (ledRef.current) {
        if (playing) {
          const pulse = 0.72 + Math.sin(now * 0.006) * 0.22 + energy * 0.25;
          ledRef.current.setAttribute('opacity', String(Math.min(1, pulse)));
        } else {
          ledRef.current.setAttribute('opacity', '0.28');
        }
      }

      // Subtle living micro-float when playing and not hovered, plus smooth 3D pointer tilt
      const floatRx = isHovered ? targetTiltRef.current.rx : playing ? Math.sin(now * 0.0007) * 1.4 : 0;
      const floatRy = isHovered ? targetTiltRef.current.ry : playing ? Math.cos(now * 0.00055) * 1.8 : 0;
      const tiltEase = Math.min(1, dt * 7);
      curRx += (floatRx - curRx) * tiltEase;
      curRy += (floatRy - curRy) * tiltEase;
      curSx += (targetTiltRef.current.sx - curSx) * tiltEase;
      curSy += (targetTiltRef.current.sy - curSy) * tiltEase;

      if (tiltRef.current) {
        tiltRef.current.style.transform = `perspective(1100px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
      }
      if (sheenRef.current) {
        sheenRef.current.style.background = `radial-gradient(circle at ${curSx.toFixed(1)}% ${curSy.toFixed(1)}%, rgba(255,255,255,0.11) 0%, transparent 56%)`;
        sheenRef.current.style.opacity = isHovered ? '1' : '0.35';
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    targetTiltRef.current = {
      rx: (0.5 - ny) * 9,
      ry: (nx - 0.5) * 11,
      sx: nx * 100,
      sy: ny * 100,
    };
  };

  const handleMouseLeave = () => {
    setHovered(false);
    targetTiltRef.current = { rx: 0, ry: 0, sx: 50, sy: 35 };
  };

  const specText = track ? formatSpecBadge(track) : 'READY · HI-FI';
  const counterLeft = formatTime(currentTime);
  const counterRight = formatTime(duration);

  return (
    <div
      className="relative flex flex-col items-center justify-center w-full max-w-[600px] mx-auto select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Reactive ambient bass aura */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute -inset-10 rounded-full blur-[78px]"
        style={{
          background: 'radial-gradient(circle, var(--accent) 0%, transparent 66%)',
          opacity: 0.08,
        }}
      />

      {/* 3D Tilt Wrapper */}
      <div
        ref={tiltRef}
        className="relative w-full will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Realistic extruded bottom thickness lip */}
        <div
          className="relative w-full rounded-[24px] p-[1.5px]"
          style={{
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 36%, rgba(0,0,0,0.45) 100%)',
            boxShadow:
              '0 36px 80px rgba(0,0,0,0.72), 0 12px 24px rgba(0,0,0,0.45), 0 4px 0 rgba(10,10,12,0.95), 0 1px 0 rgba(255,255,255,0.14) inset',
          }}
        >
          {/* Specular dynamic light sheen overlay */}
          <div
            ref={sheenRef}
            className="pointer-events-none absolute inset-0 rounded-[23px] z-10 transition-opacity duration-300"
          />

          <svg viewBox="0 0 520 326" className="block w-full h-auto rounded-[22px]" aria-label="3D Cassette deck">
            <defs>
              <linearGradient id="shellGrad3D" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--cassette-shell-hi)" />
                <stop offset="52%" stopColor="var(--cassette-shell)" />
                <stop offset="100%" stopColor="#0d0d11" />
              </linearGradient>
              <radialGradient id="coilGrad" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#3c2b21" />
                <stop offset="55%" stopColor="#241913" />
                <stop offset="100%" stopColor="#120c09" />
              </radialGradient>
              <linearGradient id="hubMetal-L" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#52525b" />
                <stop offset="50%" stopColor="#232329" />
                <stop offset="100%" stopColor="#3f3f46" />
              </linearGradient>
              <linearGradient id="hubMetal-R" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#52525b" />
                <stop offset="50%" stopColor="#232329" />
                <stop offset="100%" stopColor="#3f3f46" />
              </linearGradient>
              <linearGradient id="windowGlass3D" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.14)" />
                <stop offset="28%" stopColor="rgba(255,255,255,0.02)" />
                <stop offset="52%" stopColor="rgba(255,255,255,0.0)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
              </linearGradient>
              <linearGradient id="labelSheen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f5f1e8" />
                <stop offset="100%" stopColor="#ded8ca" />
              </linearGradient>
              <filter id="innerWindowShadow" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000000" floodOpacity="0.8" />
              </filter>
              <clipPath id="tapeWindowClip3D">
                <rect x="82" y="112" width="356" height="130" rx="15" />
              </clipPath>
              <clipPath id="coverClip3D">
                <rect x="52" y="34" width="52" height="52" rx="7" />
              </clipPath>
            </defs>

            {/* Main sculpted shell */}
            <rect x="0" y="0" width="520" height="326" rx="22" fill="url(#shellGrad3D)" />
            {/* Side machined recess notches */}
            <rect x="0" y="196" width="6" height="90" rx="2" fill="rgba(0,0,0,0.45)" />
            <rect x="514" y="196" width="6" height="90" rx="2" fill="rgba(0,0,0,0.45)" />
            {/* Subtle outer bezel chamfer */}
            <rect
              x="7"
              y="7"
              width="506"
              height="312"
              rx="18"
              fill="none"
              stroke="rgba(255,255,255,0.055)"
              strokeWidth="1"
            />

            {/* Top anodized grip grooves */}
            <g opacity="0.22">
              {Array.from({ length: 16 }).map((_, i) => (
                <rect key={i} x={164 + i * 12} y="6.5" width="4.5" height="5.5" rx="1.2" fill="#000" />
              ))}
            </g>

            {/* Machined Phillips corner screws */}
            {[
              [21, 21],
              [499, 21],
              [21, 305],
              [499, 305],
            ].map(([sx, sy], idx) => (
              <g key={idx}>
                <circle cx={sx} cy={sy} r="6.8" fill="rgba(0,0,0,0.65)" />
                <circle
                  cx={sx}
                  cy={sy}
                  r="5.6"
                  fill="#26262d"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="0.9"
                />
                <line x1={sx - 2.9} y1={sy} x2={sx + 2.9} y2={sy} stroke="rgba(0,0,0,0.75)" strokeWidth="1.4" strokeLinecap="round" />
                <line x1={sx} y1={sy - 2.9} x2={sx} y2={sy + 2.9} stroke="rgba(0,0,0,0.75)" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx={sx - 1.7} cy={sy - 1.7} r="1" fill="rgba(255,255,255,0.28)" />
              </g>
            ))}

            {/* Warm ivory top label sticker with recessed shadow */}
            <rect x="35" y="21" width="450" height="80" rx="11" fill="rgba(0,0,0,0.45)" />
            <rect x="36" y="22" width="448" height="78" rx="10" fill="url(#labelSheen)" />
            {/* Phosphor orange industrial bottom stripe */}
            <rect x="36" y="87" width="448" height="13" rx="2" fill="var(--accent)" />
            <line x1="36" y1="87" x2="484" y2="87" stroke="rgba(0,0,0,0.18)" strokeWidth="0.7" />

            {/* Album cover thumbnail */}
            {coverUrl ? (
              <image
                href={coverUrl}
                x="52"
                y="34"
                width="52"
                height="52"
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#coverClip3D)"
              />
            ) : (
              <g>
                <rect x="52" y="34" width="52" height="52" rx="7" fill="rgba(0,0,0,0.11)" />
                <circle cx="78" cy="60" r="13" fill="none" stroke="#17161a" strokeWidth="1.4" opacity="0.32" />
                <circle cx="78" cy="60" r="3" fill="#17161a" opacity="0.38" />
              </g>
            )}
            <rect x="52" y="34" width="52" height="52" rx="7" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />

            {/* Side A & Live LED */}
            <circle ref={ledRef} cx="422" cy="41.5" r="3" fill="var(--accent)" opacity="0.35" />
            <text
              x="466"
              y="45"
              textAnchor="end"
              fill="#17161a"
              fontSize="10"
              fontWeight="700"
              letterSpacing="0.18em"
              opacity="0.68"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
            >
              SIDE A
            </text>

            {/* Format badge & status readout on stripe */}
            <text
              x="52"
              y="97"
              fill="#ffffff"
              fontSize="8.6"
              fontWeight="700"
              letterSpacing="0.14em"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
            >
              {specText}
            </text>
            <text
              x="466"
              y="97"
              textAnchor="end"
              fill="#ffffff"
              fontSize="8.6"
              fontWeight="700"
              letterSpacing="0.12em"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}
            >
              {isPlaying ? '● PLAYING' : seekDirection !== 0 ? (seekDirection > 0 ? '» FFWD' : '« REW') : '❚❚ STANDBY'}
            </text>

            {/* Track Title & Artist */}
            <foreignObject x="116" y="34" width="288" height="48">
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#17161a',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    fontSize: '15px',
                    fontWeight: 700,
                    letterSpacing: '-0.015em',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    lineHeight: 1.25,
                  }}
                >
                  {track ? track.title : 'm-tape · 放入一盘磁带'}
                </div>
                <div
                  style={{
                    fontSize: '11.5px',
                    opacity: 0.68,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: '3px',
                  }}
                >
                  {track ? `${track.artist}  ·  ${track.album}` : '拖入音频文件或添加本地音乐文件夹'}
                </div>
              </div>
            </foreignObject>

            {/* Tape counter */}
            <text
              x="466"
              y="73"
              textAnchor="end"
              fill="#17161a"
              fontSize="12"
              fontWeight="700"
              opacity="0.82"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontVariantNumeric: 'tabular-nums' }}
            >
              {counterLeft}
            </text>

            {/* Deep recessed transparent tape window */}
            <rect
              x="80"
              y="110"
              width="360"
              height="134"
              rx="16"
              fill="#09090c"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="1.2"
              filter="url(#innerWindowShadow)"
            />

            <g clipPath="url(#tapeWindowClip3D)">
              {/* Internal brushed depth plate */}
              <rect x="82" y="112" width="356" height="130" fill="#0d0d11" />

              {/* Center measurement scale */}
              <g stroke="rgba(255,255,255,0.16)" strokeWidth="1">
                {Array.from({ length: 19 }).map((_, i) => (
                  <line key={i} x1={206 + i * 6} y1={174} x2={206 + i * 6} y2={i % 3 === 0 ? 183 : 179} />
                ))}
              </g>

              {/* Magnetic tape ribbon */}
              <line
                x1={SPOOL_LEFT_X}
                y1={SPOOL_Y + leftCoilR - 2}
                x2={SPOOL_RIGHT_X}
                y2={SPOOL_Y + rightCoilR - 2}
                stroke="#2c1f18"
                strokeWidth="3"
              />
              <line
                ref={ribbonRef}
                x1={88}
                y1={232}
                x2={432}
                y2={232}
                stroke="rgba(255,205,170,0.18)"
                strokeWidth="1.6"
                strokeDasharray="6 18"
              />

              {/* Left magnetic tape coil with rotating sheen lines */}
              <circle cx={SPOOL_LEFT_X} cy={SPOOL_Y} r={leftCoilR} fill="url(#coilGrad)" />
              <g ref={leftCoilTexRef} opacity="0.22">
                <circle
                  cx={SPOOL_LEFT_X}
                  cy={SPOOL_Y}
                  r={Math.max(HUB_RADIUS + 4, leftCoilR - 6)}
                  fill="none"
                  stroke="#d6b49d"
                  strokeWidth="1.2"
                  strokeDasharray="18 28"
                />
                <circle
                  cx={SPOOL_LEFT_X}
                  cy={SPOOL_Y}
                  r={Math.max(HUB_RADIUS + 2, leftCoilR * 0.78)}
                  fill="none"
                  stroke="#9c7a64"
                  strokeWidth="0.9"
                  strokeDasharray="12 22"
                />
              </g>
              <circle cx={SPOOL_LEFT_X} cy={SPOOL_Y} r={leftCoilR} fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth="1.6" />

              {/* Right magnetic tape coil with rotating sheen lines */}
              <circle cx={SPOOL_RIGHT_X} cy={SPOOL_Y} r={rightCoilR} fill="url(#coilGrad)" />
              <g ref={rightCoilTexRef} opacity="0.22">
                <circle
                  cx={SPOOL_RIGHT_X}
                  cy={SPOOL_Y}
                  r={Math.max(HUB_RADIUS + 4, rightCoilR - 6)}
                  fill="none"
                  stroke="#d6b49d"
                  strokeWidth="1.2"
                  strokeDasharray="18 28"
                />
                <circle
                  cx={SPOOL_RIGHT_X}
                  cy={SPOOL_Y}
                  r={Math.max(HUB_RADIUS + 2, rightCoilR * 0.78)}
                  fill="none"
                  stroke="#9c7a64"
                  strokeWidth="0.9"
                  strokeDasharray="12 22"
                />
              </g>
              <circle cx={SPOOL_RIGHT_X} cy={SPOOL_Y} r={rightCoilR} fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth="1.6" />

              {/* Spinning 3D machined hubs */}
              <g ref={leftHubRef}>
                <SpoolHub cx={SPOOL_LEFT_X} cy={SPOOL_Y} idSuffix="L" />
              </g>
              <g ref={rightHubRef}>
                <SpoolHub cx={SPOOL_RIGHT_X} cy={SPOOL_Y} idSuffix="R" />
              </g>

              {/* Diagonal glass window reflection */}
              <polygon points="82,112 250,112 185,242 82,242" fill="rgba(255,255,255,0.045)" pointerEvents="none" />
              <rect x="82" y="112" width="356" height="130" rx="15" fill="url(#windowGlass3D)" pointerEvents="none" />
            </g>

            {/* Bottom sculpted trapezoid capstan bridge */}
            <path
              d="M 98 326 L 120 256 Q 123 249 131 249 L 389 249 Q 397 249 400 256 L 422 326 Z"
              fill="rgba(0,0,0,0.34)"
              stroke="rgba(255,255,255,0.085)"
              strokeWidth="1.1"
            />

            {/* Mechanical drive & alignment holes */}
            <circle cx="152" cy="292" r="9.5" fill="#070709" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
            <circle cx="368" cy="292" r="9.5" fill="#070709" stroke="rgba(255,255,255,0.12)" strokeWidth="1.1" />
            <rect x="202" y="283" width="14" height="14" rx="3" fill="#070709" stroke="rgba(255,255,255,0.1)" />
            <rect x="304" y="283" width="14" height="14" rx="3" fill="#070709" stroke="rgba(255,255,255,0.1)" />
            <circle cx="260" cy="272" r="5.2" fill="#0c0c10" stroke="rgba(255,255,255,0.18)" strokeWidth="0.9" />

            {/* Crisp digital counter readout */}
            <text
              x="260"
              y="309"
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="9.8"
              fontWeight="600"
              letterSpacing="0.18em"
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontVariantNumeric: 'tabular-nums' }}
            >
              {counterLeft} / {counterRight}
            </text>
          </svg>
        </div>
      </div>

      {!track && (
        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Disc3 className="w-3.5 h-3.5" />
          <span>支持 FLAC · MP3 · WAV · M4A · ALAC · APE · WMA · AIFF · DSF · OGG · OPUS</span>
        </div>
      )}
    </div>
  );
};
