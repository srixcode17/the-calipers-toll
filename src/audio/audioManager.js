export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.cooldowns = new Map();

    try {
      const saved = localStorage.getItem("calipers_toll_muted");
      if (saved === "true") this.muted = true;
    } catch {
      // Ignore storage restrictions
    }
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.ratio.value = 6;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;

      this.sfxGain.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.muted && !this.ctx) {
      this.unlock();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.015);
    }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("calipers_toll_muted", String(this.muted));
      }
    } catch {
      // Ignore storage restrictions
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  suspend() {
    if (this.ctx && this.ctx.state === "running") {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended" && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  _canPlay(key, minIntervalSec) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return false;
    const now = this.ctx.currentTime;
    const last = this.cooldowns.get(key) || 0;
    if (now - last < minIntervalSec) return false;
    this.cooldowns.set(key, now);
    return true;
  }

  _tone({ type = "sine", freq = 440, freqEnd = null, duration = 0.12, gain = 0.18, delay = 0 }) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  _noise({ duration = 0.15, gain = 0.14, filterFreq = 1200 }) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;

    const g = this.ctx.createGain();
    g.gain.value = gain;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  jawTick() {
    if (!this._canPlay("jaw", 0.055)) return;
    const pitch = 780 + (Math.random() - 0.5) * 90;
    this._tone({ type: "triangle", freq: pitch, freqEnd: pitch * 0.85, duration: 0.035, gain: 0.06 });
  }

  brassClick() {
    if (!this._canPlay("click", 0.06)) return;
    this._tone({ type: "sine", freq: 1120, freqEnd: 680, duration: 0.05, gain: 0.12 });
  }

  partSlide() {
    if (!this._canPlay("slide", 0.25)) return;
    this._noise({ duration: 0.12, gain: 0.06, filterFreq: 600 });
  }

  sortSuccess(streak = 1, isExact = false) {
    if (!this._canPlay("sort_ok", 0.08)) return;
    const step = Math.min(Math.max(0, streak - 1), 6);
    const base = 523.25 * Math.pow(1.059463, step);
    this._tone({ type: "triangle", freq: base, duration: 0.12, gain: 0.16 });
    this._tone({ type: "sine", freq: base * 1.5, duration: 0.18, gain: 0.14, delay: 0.05 });
    if (isExact) {
      this._tone({ type: "sine", freq: base * 2, duration: 0.2, gain: 0.1, delay: 0.09 });
    }
  }

  sortFail() {
    if (!this._canPlay("sort_fail", 0.1)) return;
    this._tone({ type: "sawtooth", freq: 175, freqEnd: 110, duration: 0.2, gain: 0.14 });
    this._noise({ duration: 0.14, gain: 0.1, filterFreq: 420 });
  }

  beamCreak() {
    if (!this._canPlay("creak", 0.35)) return;
    this._tone({ type: "triangle", freq: 130, freqEnd: 95, duration: 0.16, gain: 0.05 });
  }

  pendulumTick(accent = false) {
    if (!this._canPlay("tick", 0.2)) return;
    this._tone({
      type: "sine",
      freq: accent ? 940 : 620,
      freqEnd: accent ? 720 : 480,
      duration: 0.035,
      gain: accent ? 0.09 : 0.05
    });
  }

  dampenerArm() {
    if (!this._canPlay("arm", 0.4)) return;
    this._tone({ type: "triangle", freq: 340, freqEnd: 460, duration: 0.06, gain: 0.06 });
  }

  dampenerStrike() {
    if (!this._canPlay("strike", 0.15)) return;
    this._tone({ type: "sine", freq: 140, freqEnd: 48, duration: 0.24, gain: 0.26 });
    this._noise({ duration: 0.18, gain: 0.18, filterFreq: 350 });
  }

  stabilizeSuccess() {
    if (!this._canPlay("stab_ok", 0.12)) return;
    this._tone({ type: "sine", freq: 660, duration: 0.14, gain: 0.15 });
    this._tone({ type: "sine", freq: 990, duration: 0.22, gain: 0.14, delay: 0.04 });
  }

  stabilizeMistime() {
    if (!this._canPlay("stab_bad", 0.12)) return;
    this._tone({ type: "square", freq: 210, freqEnd: 140, duration: 0.16, gain: 0.12 });
  }

  crystalWarn() {
    if (!this._canPlay("warn", 0.85)) return;
    this._tone({ type: "sine", freq: 1280, freqEnd: 1020, duration: 0.14, gain: 0.08 });
  }

  crystalShatter() {
    if (!this._canPlay("shatter", 0.3)) return;
    this._noise({ duration: 0.35, gain: 0.25, filterFreq: 2400 });
    this._tone({ type: "sawtooth", freq: 880, freqEnd: 180, duration: 0.28, gain: 0.16 });
    this._tone({ type: "triangle", freq: 1320, freqEnd: 310, duration: 0.24, gain: 0.14, delay: 0.04 });
  }

  levelComplete() {
    if (!this._canPlay("lvl_win", 0.4)) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this._tone({ type: "triangle", freq: n, duration: 0.22, gain: 0.15, delay: idx * 0.09 });
    });
  }

  gameOver() {
    if (!this._canPlay("lose", 0.4)) return;
    const notes = [293.66, 246.94, 196.0, 146.83];
    notes.forEach((n, idx) => {
      this._tone({ type: "sawtooth", freq: n, duration: 0.26, gain: 0.12, delay: idx * 0.11 });
    });
  }
}
