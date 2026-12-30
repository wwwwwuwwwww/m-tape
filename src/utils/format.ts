export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatSpecBadge(track: {
  codec?: string;
  ext: string;
  sampleRate?: number;
  bitsPerSample?: number;
  bitrate?: number;
  lossless?: boolean;
}): string {
  const fmt = (track.codec || track.ext.replace('.', '')).toUpperCase().replace(/^MPEG 1 LAYER 3$/, 'MP3');
  const shortFmt =
    fmt.includes('FLAC') ? 'FLAC' :
    fmt.includes('MP3') ? 'MP3' :
    fmt.includes('ALAC') ? 'ALAC' :
    fmt.includes('AAC') ? 'AAC' :
    fmt.includes('OPUS') ? 'OPUS' :
    fmt.includes('VORBIS') ? 'OGG' :
    fmt.includes('PCM') || fmt.includes('WAV') ? 'WAV' :
    fmt.length > 6 ? track.ext.replace('.', '').toUpperCase() : fmt;

  if (track.lossless && track.sampleRate) {
    const khz = Number((track.sampleRate / 1000).toFixed(1));
    const bits = track.bitsPerSample ? `${track.bitsPerSample}bit / ` : '';
    return `${shortFmt} · ${bits}${khz}kHz`;
  }
  if (track.bitrate) {
    const kbps = Math.round(track.bitrate / 1000);
    return `${shortFmt} · ${kbps}kbps`;
  }
  return shortFmt;
}

export function formatTotalDuration(totalSeconds: number): string {
  const total = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h} 小时 ${m} 分钟`;
  if (m > 0) return `${m} 分 ${s} 秒`;
  return `${s} 秒`;
}

export function formatFreqLabel(hz: number): string {
  return hz >= 1000 ? `${hz / 1000}k` : String(hz);
}
