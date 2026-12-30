import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { usePlayerStore } from '../store/usePlayerStore';
import type { VisualizerMode } from '../../shared/types';

const MODES: Array<{ id: VisualizerMode; label: string }> = [
  { id: 'spectrum', label: '频谱' },
  { id: 'oscilloscope', label: '示波' },
  { id: 'vu', label: 'VU' },
  { id: 'radial', label: '光环' },
  { id: 'off', label: '关' },
];

export const VisualizerCanvas: React.FC<{ height?: number; showControls?: boolean }> = ({
  height = 84,
  showControls = true,
}) => {
  const mode = usePlayerStore((s) => s.visualizerMode);
  const setVisualizerMode = usePlayerStore((s) => s.setVisualizerMode);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ mode, isPlaying });
  stateRef.current = { mode, isPlaying };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const peaks = new Float32Array(64);
    let vuLeft = 0;
    let vuRight = 0;
    let rafId = 0;

    const draw = () => {
      const { mode: currentMode, isPlaying: playing } = stateRef.current;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, rect.width);
      const h = Math.max(40, rect.height);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (currentMode === 'off') {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const styles = getComputedStyle(document.documentElement);
      const accent = styles.getPropertyValue('--accent').trim() || '#ff5e1a';
      const muted = styles.getPropertyValue('--text-muted').trim() || '#78777e';
      const primary = styles.getPropertyValue('--text-primary').trim() || '#f2f0eb';
      const border = styles.getPropertyValue('--border-strong').trim() || 'rgba(255,255,255,0.14)';

      if (currentMode === 'spectrum') {
        const freq = playing ? audioEngine.getFrequencyData() : null;
        const barCount = 56;
        const gap = 3;
        const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);

        for (let i = 0; i < barCount; i++) {
          let val = 0;
          if (freq) {
            // Logarithmic frequency mapping for balanced musical response
            const startRatio = Math.pow(i / barCount, 1.85);
            const endRatio = Math.pow((i + 1) / barCount, 1.85);
            const startBin = Math.floor(startRatio * (freq.length * 0.72));
            const endBin = Math.max(startBin + 1, Math.floor(endRatio * (freq.length * 0.72)));
            let maxBin = 0;
            for (let b = startBin; b < Math.min(freq.length, endBin); b++) {
              if (freq[b] > maxBin) maxBin = freq[b];
            }
            val = maxBin / 255;
          }

          if (val >= peaks[i]) {
            peaks[i] = val;
          } else {
            peaks[i] = Math.max(0, peaks[i] - 0.012);
          }

          const barH = Math.max(2, val * (h - 14));
          const x = i * (barW + gap);
          const y = h - 4 - barH;

          ctx.fillStyle = val > 0.72 ? accent : primary;
          ctx.globalAlpha = val > 0.02 ? 0.35 + val * 0.65 : 0.16;
          ctx.beginPath();
          ctx.roundRect(x, y, barW, barH, 1.5);
          ctx.fill();

          // Peak hold dot
          const peakY = h - 6 - peaks[i] * (h - 14);
          if (peaks[i] > 0.04) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(x, peakY, barW, 1.8);
          }
        }
        ctx.globalAlpha = 1;
      } else if (currentMode === 'oscilloscope') {
        const time = playing ? audioEngine.getTimeDomainData() : null;

        // Center baseline graticule
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();

        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        if (time) {
          const slice = w / (time.length - 1);
          for (let i = 0; i < time.length; i++) {
            const v = (time[i] - 128) / 128;
            const y = h / 2 + v * (h * 0.44);
            const x = i * slice;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        } else {
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
        }
        ctx.stroke();
      } else if (currentMode === 'vu') {
        const levels = playing ? audioEngine.getStereoLevels() : { leftRms: 0, rightRms: 0, leftPeak: 0, rightPeak: 0 };
        const targetL = Math.min(1, levels.leftRms * 2.8);
        const targetR = Math.min(1, levels.rightRms * 2.8);
        vuLeft += (targetL - vuLeft) * (targetL > vuLeft ? 0.35 : 0.09);
        vuRight += (targetR - vuRight) * (targetR > vuRight ? 0.35 : 0.09);

        const drawMeter = (cx: number, width: number, val: number, label: string) => {
          const baseX = cx;
          const baseY = h - 10;
          const radius = Math.min(width * 0.46, h - 22);

          // Scale arc (-55 deg to +55 deg from vertical)
          ctx.lineWidth = 2;
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.arc(baseX, baseY, radius, -Math.PI * 0.8, -Math.PI * 0.34);
          ctx.stroke();

          // Red peak zone
          ctx.strokeStyle = accent;
          ctx.beginPath();
          ctx.arc(baseX, baseY, radius, -Math.PI * 0.34, -Math.PI * 0.2);
          ctx.stroke();

          // Tick marks
          for (let i = 0; i <= 8; i++) {
            const ang = -Math.PI * 0.8 + (i / 8) * (Math.PI * 0.6);
            const r1 = radius - 6;
            const r2 = radius + 2;
            ctx.strokeStyle = i >= 6 ? accent : muted;
            ctx.lineWidth = i % 2 === 0 ? 1.4 : 0.8;
            ctx.beginPath();
            ctx.moveTo(baseX + Math.cos(ang) * r1, baseY + Math.sin(ang) * r1);
            ctx.lineTo(baseX + Math.cos(ang) * r2, baseY + Math.sin(ang) * r2);
            ctx.stroke();
          }

          // Needle
          const needleAng = -Math.PI * 0.8 + val * (Math.PI * 0.6);
          ctx.strokeStyle = val > 0.78 ? accent : primary;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(baseX + Math.cos(needleAng) * (radius - 2), baseY + Math.sin(needleAng) * (radius - 2));
          ctx.stroke();

          // Pivot cap
          ctx.fillStyle = primary;
          ctx.beginPath();
          ctx.arc(baseX, baseY, 3, 0, Math.PI * 2);
          ctx.fill();

          // Channel label
          ctx.fillStyle = muted;
          ctx.font = '600 9px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, baseX, baseY - radius * 0.38);
        };

        const meterW = w * 0.44;
        drawMeter(w * 0.27, meterW, vuLeft, 'VU L');
        drawMeter(w * 0.73, meterW, vuRight, 'VU R');
      } else if (currentMode === 'radial') {
        const freq = playing ? audioEngine.getFrequencyData() : null;
        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.26;
        const bars = 48;

        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < bars; i++) {
          const ang = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const val = freq ? freq[Math.floor((i / bars) * 140)] / 255 : 0;
          const len = 3 + val * (Math.min(w, h) * 0.2);
          ctx.strokeStyle = val > 0.65 ? accent : primary;
          ctx.globalAlpha = 0.28 + val * 0.72;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (baseR + 2), cy + Math.sin(ang) * (baseR + 2));
          ctx.lineTo(cx + Math.cos(ang) * (baseR + 2 + len), cy + Math.sin(ang) * (baseR + 2 + len));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center w-full max-w-[580px] mx-auto">
      {mode !== 'off' && (
        <canvas
          ref={canvasRef}
          className="w-full block"
          style={{ height: `${height}px` }}
        />
      )}
      {showControls && (
        <div className="mt-2 inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] p-0.5">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setVisualizerMode(m.id)}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  background: active ? 'var(--bg-elevated)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
