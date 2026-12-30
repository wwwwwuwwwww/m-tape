import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { Track } from '../shared/types';
import type { LibraryStore } from './store';
import { FFMPEG_BIN } from './ffmpeg';

const PEAK_COUNT = 260;
const MAX_CONCURRENT = 2;

const inFlight = new Map<string, Promise<number[]>>();
let activeCount = 0;
const waitQueue: Array<() => void> = [];

function acquire(): Promise<void> {
  if (activeCount < MAX_CONCURRENT) {
    activeCount++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waitQueue.push(resolve));
}

function release(): void {
  activeCount--;
  const next = waitQueue.shift();
  if (next) {
    activeCount++;
    next();
  }
}

async function computePeaks(filePath: string): Promise<number[]> {
  await acquire();
  try {
    return await new Promise<number[]>((resolve) => {
      const sampleRate = 8000;
      const windowSize = 400; // 50ms windows at 8kHz mono

      // Always collect 50ms peak windows so disguised containers / wrong durations never distort the waveform
      const rawWindows: number[] = [];
      let remainder: Buffer | null = null;
      let currentWindowMax = 0;
      let currentWindowCount = 0;

      const proc = spawn(
        FFMPEG_BIN,
        ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', String(sampleRate), '-f', 's16le', '-'],
        { stdio: ['ignore', 'pipe', 'ignore'] }
      );

      proc.stdout.on('data', (chunk: Buffer) => {
        const data = remainder ? Buffer.concat([remainder, chunk]) : chunk;
        const evenLen = data.length - (data.length % 2);
        remainder = evenLen < data.length ? data.subarray(evenLen) : null;

        for (let i = 0; i < evenLen; i += 2) {
          const sample = Math.abs(data.readInt16LE(i)) / 32768;
          if (sample > currentWindowMax) currentWindowMax = sample;
          currentWindowCount++;
          if (currentWindowCount >= windowSize) {
            rawWindows.push(currentWindowMax);
            currentWindowMax = 0;
            currentWindowCount = 0;
          }
        }
      });

      proc.on('close', () => {
        if (currentWindowCount > 0) rawWindows.push(currentWindowMax);
        if (rawWindows.length === 0) {
          resolve(new Array(PEAK_COUNT).fill(0.18));
          return;
        }

        const out = new Array(PEAK_COUNT).fill(0);
        for (let i = 0; i < PEAK_COUNT; i++) {
          const start = Math.floor((i / PEAK_COUNT) * rawWindows.length);
          const end = Math.max(start + 1, Math.floor(((i + 1) / PEAK_COUNT) * rawWindows.length));
          let m = 0;
          for (let j = start; j < Math.min(rawWindows.length, end); j++) {
            if (rawWindows[j] > m) m = rawWindows[j];
          }
          out[i] = m;
        }

        const maxVal = Math.max(0.01, ...out);
        const normalized = out.map((v) => {
          const scaled = Math.pow(v / maxVal, 0.75);
          return Number(Math.max(0.05, Math.min(1, scaled)).toFixed(3));
        });
        resolve(normalized);
      });

      proc.on('error', () => {
        resolve(new Array(PEAK_COUNT).fill(0.2));
      });
    });
  } finally {
    release();
  }
}

export async function getWaveformPeaks(store: LibraryStore, track: Track): Promise<number[]> {
  const cachePath = path.join(store.waveformsDir, `${track.id}.json`);
  if (fs.existsSync(cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (Array.isArray(cached) && cached.length > 0) return cached;
    } catch {
      // recompute
    }
  }

  const existing = inFlight.get(track.id);
  if (existing) return existing;

  const task = computePeaks(track.path)
    .then((peaks) => {
      try {
        fs.writeFileSync(cachePath, JSON.stringify(peaks), 'utf8');
      } catch {
        // ignore cache write failure
      }
      return peaks;
    })
    .finally(() => {
      inFlight.delete(track.id);
    });

  inFlight.set(track.id, task);
  return task;
}

export function deleteWaveformCache(store: LibraryStore, trackId: string): void {
  const cachePath = path.join(store.waveformsDir, `${trackId}.json`);
  try {
    if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);
  } catch {
    // ignore
  }
}
