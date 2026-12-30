import React from 'react';
import { X } from 'lucide-react';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../../shared/types';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatFreqLabel } from '../utils/format';

export const EqualizerPopover: React.FC = () => {
  const showEq = usePlayerStore((s) => s.showEq);
  const toggleEq = usePlayerStore((s) => s.toggleEq);
  const eqEnabled = usePlayerStore((s) => s.eqEnabled);
  const setEqEnabled = usePlayerStore((s) => s.setEqEnabled);
  const eqPreset = usePlayerStore((s) => s.eqPreset);
  const setEqPreset = usePlayerStore((s) => s.setEqPreset);
  const eqBands = usePlayerStore((s) => s.eqBands);
  const setEqBand = usePlayerStore((s) => s.setEqBand);

  if (!showEq) return null;

  return (
    <div className="fixed bottom-[102px] right-6 z-50 w-[440px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold tracking-wide">10 段图形均衡器</span>
          <button
            onClick={() => setEqEnabled(!eqEnabled)}
            className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-semibold cursor-pointer transition-colors"
            style={{
              background: eqEnabled ? 'var(--accent)' : 'var(--bg-surface)',
              color: eqEnabled ? '#fff' : 'var(--text-muted)',
            }}
          >
            {eqEnabled ? 'ON' : 'BYPASS'}
          </button>
        </div>
        <button onClick={toggleEq} className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {EQ_PRESETS.map((p) => {
          const active = eqEnabled && eqPreset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setEqPreset(p.id)}
              className="px-2.5 py-1 rounded-full text-[11px] border transition-colors cursor-pointer"
              style={{
                background: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: active ? 'var(--accent)' : 'var(--border)',
                color: active ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Vertical sliders */}
      <div className="grid grid-cols-10 gap-1 items-center pt-1 pb-2">
        {EQ_FREQUENCIES.map((freq, idx) => {
          const val = eqBands[idx] ?? 0;
          return (
            <div key={freq} className="flex flex-col items-center gap-1.5">
              <span className="text-[9.5px] font-mono-tech text-[var(--text-muted)]">
                {val > 0 ? `+${val.toFixed(0)}` : val.toFixed(0)}
              </span>
              <div className="h-[110px] flex items-center justify-center">
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  onChange={(e) => setEqBand(idx, Number(e.target.value))}
                  className="mtape-slider w-[100px] -rotate-90 origin-center"
                />
              </div>
              <span className="text-[9.5px] font-mono-tech text-[var(--text-muted)]">{formatFreqLabel(freq)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
