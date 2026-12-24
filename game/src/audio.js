// Tiny WebAudio synth: chimes, footsteps of the UI, scooter putter, river hush.
// Created lazily on the first user gesture; silent in screenshot mode.
'use strict';
const AudioBox = {
  ctx: null, master: null, engine: null, engineGain: null, muted: false,
  ensure() {
    if (this.ctx || typeof window === 'undefined') return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    } catch (err) { this.ctx = null; }
  },
  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  pickup() { this.tone(880, 0.12, 'sine', 0.4); this.tone(1318, 0.18, 'sine', 0.35, null, 0.07); },
  questDone() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.45, null, i * 0.09)); },
  talk() { this.tone(660, 0.08, 'triangle', 0.3, 880); },
  splash() { this.tone(300, 0.25, 'sine', 0.25, 120); },
  bump() { this.tone(140, 0.12, 'square', 0.18, 90); },
  fanfare() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.5, null, i * 0.13)); },
  setEngine(on, speedRatio = 0) {
    if (!this.ctx) return;
    if (on && !this.engine) {
      this.engine = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engine.type = 'sawtooth';
      this.engine.frequency.value = 55;
      this.engineGain.gain.value = 0.0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      this.engine.connect(filter); filter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engine.start();
    }
    if (this.engine) {
      const target = on && !this.muted ? 0.05 + speedRatio * 0.07 : 0;
      this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      this.engine.frequency.setTargetAtTime(55 + speedRatio * 95, this.ctx.currentTime, 0.08);
    }
  },
};
