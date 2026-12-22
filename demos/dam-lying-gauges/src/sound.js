// Local Web Audio only: no samples, no network. The context is created on the
// first input gesture. Everything here is synthesized from oscillators and a
// seeded noise buffer, so the same night always gets the same score.
import { daylight, HZ, randomAt } from './levels.js';

// An original score in D. Each chord lasts two bars. The calm set drifts
// between minor colours; the surge set leans on the flat second; the dawn set
// resolves into D major. Numbers are semitones above D3.
const ROOT = 146.83;
const hz = semis => ROOT * 2 ** (semis / 12);
export const PROGRESSIONS = {
  calm: [[0, 7, 10, 15, 21], [-4, 3, 7, 10, 14], [3, 10, 14, 15, 19], [-2, 5, 9, 12, 16]],
  surge: [[0, 7, 10, 15, 19], [1, 8, 13, 17, 20], [0, 7, 10, 14, 15], [-2, 5, 10, 14, 17]],
  dawn: [[0, 7, 12, 16, 19], [5, 12, 17, 21, 24], [7, 14, 19, 23, 26], [0, 7, 12, 16, 21]],
  dirge: [[-12, -5, 0, 3], [-16, -9, -4, 0], [-12, -5, 0, 3], [-14, -7, -2, 2]],
};
// Each night has its own key centre and the pulse creeps up across the
// campaign, 68 to 86 bpm. N10 comes home to D. From N6, when the meters and
// gate indicators start lying too, the top line gets a faint detuned twin.
export const KEYS = [0, 3, -2, 5, -4, 1, -3, 4, -1, 0];
export const tempo = night => 68 + 2 * (Math.max(1, Math.min(10, night || 1)) - 1);
const BAR = 8;               // eighths per bar
const CHORD = 2 * BAR;       // eighths per chord
const AHEAD = 0.3;           // seconds scheduled in advance

// What the music should do now, from the public panel only.
export function mood(ui, v) {
  const night = v.id || 1;
  if (ui.screen === 'end') return { mode: v.status === 'dawn' ? 'dawn' : 'dirge', tension: 0, duck: 1, night };
  // Between nights: the morning theme, softly, already in the next night's key.
  if (ui.screen === 'camp') return { mode: 'dawn', tension: 0, duck: 0.55, night: ui.next || night };
  if (ui.screen !== 'play') return { mode: 'calm', tension: 0.05, duck: ui.screen === 'pause' ? 0.45 : 0.8, night };
  const claim = v.staff ? v.staff.value : v.readings[ui.feed] ?? v.readings[0];
  const water = Math.max(0, Math.min(1, (claim - 7.3) / 2.4));
  const rain = Math.max(0, Math.min(1, (v.inflow - 70) / 80));
  const village = v.risk / v.floodSeconds;
  const tension = Math.min(1, Math.max(water, 0.65 * rain, village));
  const light = daylight(v.duration - v.tick / HZ);
  return { mode: light > 0.35 ? 'dawn' : tension > 0.55 ? 'surge' : 'calm', tension: tension * (1 - light), duck: 1,
    night };
}

// Master gain at full volume. Measured in Chrome at 70%: about -20 dBFS RMS,
// peaks near -6 dBFS after the limiter, no clipped samples (was -35 dBFS RMS at 0.4).
const GAIN = 1.6;

export class Radio {
  constructor(seed = 77) {
    this.seed = seed;
    this.step = 0;
    this.next = 0;
    this.state = { mode: 'calm', tension: 0, duck: 1 };
  }

  unlock() {
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const ctx = new Audio();
        this.master = ctx.createGain();
        this.master.gain.value = 0;
        // A limiter keeps the louder mix from clipping when cues land on a chord.
        const limit = ctx.createDynamicsCompressor?.();
        if (limit) {
          limit.threshold.value = -8;
          limit.knee.value = 4;
          limit.ratio.value = 12;
          limit.attack.value = 0.003;
          limit.release.value = 0.2;
          this.master.connect(limit).connect(ctx.destination);
        } else this.master.connect(ctx.destination);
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
        // The score sits under the rain and the cues.
        this.music = ctx.createGain();
        this.music.gain.value = 0.5;
        this.music.connect(this.master);
        this.tone = ctx.createBiquadFilter();
        this.tone.type = 'lowpass';
        this.tone.frequency.value = 900;
        this.tone.connect(this.music);
        this.ctx = ctx;
        this.next = ctx.currentTime + 0.05;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* The game is also fully visual. */ }
  }

  update(enabled, { inflow, duration, tick }, active, volume = 0.7) {
    if (!this.ctx || !this.wet) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(enabled ? GAIN * volume : 0, t, 0.035);
    const rain = (0.04 + inflow * 0.0007) * (1 - daylight(duration - tick / HZ));
    this.wet.gain.setTargetAtTime(enabled && active ? rain : 0, t, 0.3);
    this.filter.frequency.setTargetAtTime(420 + inflow * 7, t, 0.4);
  }

  // Called every frame. Schedules the next fraction of a second of score.
  score(state) {
    if (!this.ctx || !this.music) return;
    const ctx = this.ctx, now = ctx.currentTime;
    this.state = state;
    this.music.gain.setTargetAtTime(0.5 * state.duck, now, 0.4);
    this.tone.frequency.setTargetAtTime(700 + 2300 * state.tension, now, 0.8);
    // After a stall (hidden tab, suspended context) restart on the grid.
    if (this.next < now - 0.5) this.next = now + 0.05;
    const eighth = 30 / tempo(state.night);
    let scheduled = 0;
    while (this.next < now + AHEAD && scheduled < 16) {
      this.beat(this.step, this.next - now, eighth);
      this.step++;
      this.next += eighth;
      scheduled++;
    }
  }

  beat(step, at, eighth) {
    const { mode, tension, night = 1 } = this.state;
    const quarter = 2 * eighth;
    const key = KEYS[(Math.max(1, night) - 1) % KEYS.length];
    const chords = PROGRESSIONS[mode];
    const chord = chords[Math.floor(step / CHORD) % chords.length].map(n => n + key);
    const inBar = step % BAR;
    const r = randomAt(this.seed, step);
    if (step % CHORD === 0) {
      // A slow pad for the whole chord, voiced low and wide.
      const length = CHORD * eighth + 0.6;
      chord.forEach((n, i) => this.voice(hz(n), at, length, 0.05 - i * 0.004, i % 2 ? 'sine' : 'triangle',
        this.tone, 1.4, 1.6));
    }
    if (inBar === 0 || (inBar === 4 && mode !== 'dirge')) {
      this.voice(hz(chord[0] - 12), at, quarter * (mode === 'dirge' ? 6 : 2.6), 0.16, 'sine', this.music, 0.03, 0.9);
    }
    // The pulse quickens with the water: off-beat bass ticks in a surge.
    if (mode === 'surge' && inBar % 2 === 1 && r < 0.35 + 0.6 * tension) {
      this.voice(hz(chord[0] - 12), at, eighth * 0.7, 0.07 + 0.05 * tension, 'triangle', this.music, 0.01, 0.12);
    }
    // A sparse arpeggio over the top. Dawn sings; a loss is nearly silent.
    const density = { calm: 0.22, surge: 0.35 + 0.5 * tension, dawn: 0.62, dirge: 0.06 }[mode];
    if (r < density) {
      const pick = Math.floor(randomAt(this.seed + 1, step) * chord.length);
      const lift = mode === 'dawn' ? 24 : 12;
      const level = 0.035 + 0.02 * tension, length = eighth * (mode === 'dawn' ? 3 : 1.8);
      this.voice(hz(chord[pick] + lift), at, length, level, 'sine', this.tone, 0.012, 0.5);
      if (night >= 6 && mode !== 'dawn') {
        this.voice(hz(chord[pick] + lift + 0.22), at + eighth * 0.06, length, level * 0.45, 'sine', this.tone, 0.02, 0.5);
      }
    }
  }

  voice(frequency, start, duration, level, wave, out, attack, release) {
    const ctx = this.ctx, t = ctx.currentTime + start;
    const osc = ctx.createOscillator(), envelope = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(frequency, t);
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.linearRampToValueAtTime(level, t + attack);
    envelope.gain.setValueAtTime(level, t + Math.max(attack, duration - release));
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(envelope).connect(out);
    osc.start(t);
    osc.stop(t + duration + 0.05);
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
      case 'buy':
        [440, 554.37, 659.25].forEach((f, i) => tone(f, f, i * 0.09, 0.5, 0.3, 'triangle'));
        break;
      case 'locked':
        tone(196, 185, 0, 0.22, 0.28, 'square');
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
