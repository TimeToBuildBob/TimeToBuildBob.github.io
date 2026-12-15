// Local Web Audio only. Audio is opt-in and unlocked by an input gesture.
import { daylight, HZ } from './levels.js';

export class Radio {
  unlock() {
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const ctx = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(ctx.destination);
        const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        let seed = 63;
        for (let i = 0; i < samples.length; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[i] = seed / 0x80000000 - 1;
        }
        const rain = ctx.createBufferSource();
        rain.buffer = noise;
        rain.loop = true;
        this.filter = ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 1350;
        this.wet = ctx.createGain();
        this.wet.gain.value = 0;
        rain.connect(this.filter).connect(this.wet).connect(this.master);
        rain.start();
        this.ctx = ctx;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* The game is also fully visual. */ }
  }

  update(enabled, { inflow, duration, tick }, active) {
    if (!this.ctx || !this.wet) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(enabled ? 0.28 : 0, t, 0.035);
    const rain = (0.04 + inflow * 0.0007) * (1 - daylight(duration - tick / HZ));
    this.wet.gain.setTargetAtTime(enabled && active ? rain : 0, t, 0.3);
    this.filter.frequency.setTargetAtTime(420 + inflow * 7, t, 0.4);
  }

  note(from, to, start, duration, level, wave = 'sine') {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator(), envelope = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = wave;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.linearRampToValueAtTime(level, t + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(envelope).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  play(event) {
    const tone = (...args) => this.note(...args);
    switch (event) {
      case 'motor':
        tone(186, 55, 0, 0.21, 0.57, 'triangle');
        tone(814, 193, 0.03, 0.1, 0.11, 'square');
        break;
      case 'walk':
        tone(310, 196, 0, 0.3, 0.42, 'triangle');
        break;
      case 'reading':
        tone(520, 520, 0, 0.36, 0.31);
        tone(784, 784, 0.13, 0.62, 0.28);
        break;
      case 'river':
        tone(262, 196, 0, 0.4, 0.32, 'triangle');
        break;
      case 'crest':
        tone(392, 659, 0, 0.26, 0.34, 'triangle');
        tone(523, 784, 0.18, 0.25, 0.3, 'triangle');
        break;
      case 'alarm':
        tone(392, 330, 0, 0.35, 0.31, 'square');
        break;
      case 'flood':
      case 'overtop':
        [220, 164.81, 110].forEach((f, i) => tone(f, f * 0.5, i * 0.23, 1.5, 0.52, 'triangle'));
        break;
      case 'dawn':
        [293.66, 369.99, 440, 554.37, 659.25].forEach((f, i) => tone(f, f, i * 0.14, 1.4, 0.37));
        break;
      case 'start':
        tone(196, 392, 0, 0.43, 0.36);
        tone(587, 587, 0.18, 0.45, 0.21);
        break;
      default:
        tone(440, 620, 0, 0.1, 0.24);
    }
  }
}
