import { EQ_FREQUENCIES } from '../../shared/types';

export interface StereoLevels {
  leftRms: number;
  rightRms: number;
  leftPeak: number;
  rightPeak: number;
}

class AudioEngine {
  public readonly audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private preampGain: GainNode | null = null;
  private fadeGain: GainNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private leftAnalyser: AnalyserNode | null = null;
  private rightAnalyser: AnalyserNode | null = null;

  private freqBuffer = new Uint8Array(1024);
  private timeBuffer = new Uint8Array(1024);
  private leftBuffer = new Float32Array(512);
  private rightBuffer = new Float32Array(512);

  private eqEnabled = false;
  private eqBands: number[] = EQ_FREQUENCIES.map(() => 0);
  private pauseTimer: number | null = null;

  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'metadata';
  }

  private ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const source = ctx.createMediaElementSource(this.audio);

    const filters = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = ctx.createBiquadFilter();
      if (idx === 0) filter.type = 'lowshelf';
      else if (idx === EQ_FREQUENCIES.length - 1) filter.type = 'highshelf';
      else {
        filter.type = 'peaking';
        filter.Q.value = 1.4;
      }
      filter.frequency.value = freq;
      filter.gain.value = 0;
      return filter;
    });

    const preamp = ctx.createGain();
    preamp.gain.value = 1;

    const fade = ctx.createGain();
    fade.gain.value = 1;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    const splitter = ctx.createChannelSplitter(2);
    const leftAn = ctx.createAnalyser();
    leftAn.fftSize = 512;
    const rightAn = ctx.createAnalyser();
    rightAn.fftSize = 512;

    let prev: AudioNode = source;
    for (const f of filters) {
      prev.connect(f);
      prev = f;
    }
    prev.connect(preamp);
    preamp.connect(fade);
    fade.connect(analyser);
    analyser.connect(ctx.destination);

    fade.connect(splitter);
    splitter.connect(leftAn, 0);
    splitter.connect(rightAn, 1);

    this.ctx = ctx;
    this.sourceNode = source;
    this.eqFilters = filters;
    this.preampGain = preamp;
    this.fadeGain = fade;
    this.masterAnalyser = analyser;
    this.leftAnalyser = leftAn;
    this.rightAnalyser = rightAn;

    this.freqBuffer = new Uint8Array(analyser.frequencyBinCount);
    this.timeBuffer = new Uint8Array(analyser.fftSize);
    this.leftBuffer = new Float32Array(leftAn.fftSize);
    this.rightBuffer = new Float32Array(rightAn.fftSize);

    this.applyEq();
    return ctx;
  }

  private applyEq() {
    if (!this.ctx || this.eqFilters.length === 0) return;
    const now = this.ctx.currentTime;
    let maxBoost = 0;
    this.eqFilters.forEach((filter, idx) => {
      const gain = this.eqEnabled ? (this.eqBands[idx] ?? 0) : 0;
      if (gain > maxBoost) maxBoost = gain;
      filter.gain.setTargetAtTime(gain, now, 0.02);
    });
    const preampDb = this.eqEnabled && maxBoost > 1 ? -maxBoost * 0.45 : 0;
    const linear = Math.pow(10, preampDb / 20);
    this.preampGain?.gain.setTargetAtTime(linear, now, 0.03);
  }

  public setEq(enabled: boolean, bands: number[]) {
    this.eqEnabled = enabled;
    this.eqBands = [...bands];
    this.applyEq();
  }

  private cancelPendingPause() {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private rampFade(target: number, durationSec: number) {
    if (!this.ctx || !this.fadeGain) return;
    const now = this.ctx.currentTime;
    this.fadeGain.gain.cancelScheduledValues(now);
    this.fadeGain.gain.setValueAtTime(Math.max(0.0001, this.fadeGain.gain.value), now);
    this.fadeGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + durationSec);
  }

  public async loadSourceOnly(url: string, startTime = 0): Promise<void> {
    this.cancelPendingPause();
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    if (startTime > 0) {
      const applyTime = () => {
        try {
          this.audio.currentTime = startTime;
        } catch {
          // ignore
        }
        this.audio.removeEventListener('loadedmetadata', applyTime);
      };
      this.audio.addEventListener('loadedmetadata', applyTime);
    }
  }

  public async loadAndPlay(url: string, startTime = 0, fadeSec = 0.16): Promise<void> {
    this.cancelPendingPause();
    this.ensureContext();
    if (this.fadeGain && this.ctx) {
      this.fadeGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.fadeGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    }
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    if (startTime > 0) {
      const onLoaded = () => {
        try {
          this.audio.currentTime = startTime;
        } catch {
          // ignore
        }
        this.audio.removeEventListener('loadedmetadata', onLoaded);
      };
      this.audio.addEventListener('loadedmetadata', onLoaded);
    }
    await this.audio.play();
    this.rampFade(1, Math.max(0.06, fadeSec));
  }

  public async play(): Promise<void> {
    this.cancelPendingPause();
    this.ensureContext();
    if (this.fadeGain && this.ctx) {
      this.fadeGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.fadeGain.gain.setValueAtTime(Math.max(0.001, this.fadeGain.gain.value), this.ctx.currentTime);
    }
    await this.audio.play();
    this.rampFade(1, 0.15);
  }

  public pause(): void {
    this.cancelPendingPause();
    if (this.ctx && this.fadeGain && !this.audio.paused) {
      this.rampFade(0.001, 0.12);
      this.pauseTimer = window.setTimeout(() => {
        this.audio.pause();
        this.pauseTimer = null;
      }, 130);
    } else {
      this.audio.pause();
    }
  }

  public seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(this.audio.duration || seconds, seconds));
    try {
      this.audio.currentTime = clamped;
    } catch {
      // ignore if metadata not ready
    }
  }

  public setVolume(v: number): void {
    this.audio.volume = Math.max(0, Math.min(1, v));
  }

  public setMuted(muted: boolean): void {
    this.audio.muted = muted;
  }

  public setPlaybackRate(rate: number): void {
    this.audio.playbackRate = Math.max(0.5, Math.min(2, rate));
  }

  public getFrequencyData(): Uint8Array | null {
    if (!this.masterAnalyser) return null;
    this.masterAnalyser.getByteFrequencyData(this.freqBuffer);
    return this.freqBuffer;
  }

  public getTimeDomainData(): Uint8Array | null {
    if (!this.masterAnalyser) return null;
    this.masterAnalyser.getByteTimeDomainData(this.timeBuffer);
    return this.timeBuffer;
  }

  public getBassEnergy(): number {
    const data = this.getFrequencyData();
    if (!data) return 0;
    let sum = 0;
    const count = 14;
    for (let i = 1; i <= count; i++) {
      sum += data[i];
    }
    return sum / (count * 255);
  }

  public getStereoLevels(): StereoLevels {
    if (!this.leftAnalyser || !this.rightAnalyser) {
      return { leftRms: 0, rightRms: 0, leftPeak: 0, rightPeak: 0 };
    }
    this.leftAnalyser.getFloatTimeDomainData(this.leftBuffer);
    this.rightAnalyser.getFloatTimeDomainData(this.rightBuffer);

    let sumL = 0;
    let peakL = 0;
    for (let i = 0; i < this.leftBuffer.length; i++) {
      const s = this.leftBuffer[i];
      sumL += s * s;
      const a = Math.abs(s);
      if (a > peakL) peakL = a;
    }
    let sumR = 0;
    let peakR = 0;
    for (let i = 0; i < this.rightBuffer.length; i++) {
      const s = this.rightBuffer[i];
      sumR += s * s;
      const a = Math.abs(s);
      if (a > peakR) peakR = a;
    }

    return {
      leftRms: Math.sqrt(sumL / this.leftBuffer.length),
      rightRms: Math.sqrt(sumR / this.rightBuffer.length),
      leftPeak: peakL,
      rightPeak: peakR,
    };
  }

  public isInitialized(): boolean {
    return this.ctx !== null && this.sourceNode !== null;
  }
}

export const audioEngine = new AudioEngine();
