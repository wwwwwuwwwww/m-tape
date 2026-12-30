import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

function findBinary(name: string): string {
  const candidates = [
    `/opt/homebrew/bin/${name}`,
    `/usr/local/bin/${name}`,
    `/opt/local/bin/${name}`,
    `/usr/bin/${name}`,
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      // ignore
    }
  }
  try {
    const out = execFileSync('which', [name], { encoding: 'utf8' }).trim();
    if (out) return out;
  } catch {
    // ignore
  }
  return name;
}

export const FFMPEG_BIN = findBinary('ffmpeg');
export const FFPROBE_BIN = findBinary('ffprobe');
