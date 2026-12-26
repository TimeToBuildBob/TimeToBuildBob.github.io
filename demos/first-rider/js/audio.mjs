// All sound: recorded voices, and music and noises made here in Web Audio.
let ctx, master, musicBus, voiceBus, sfxBus, wet, noiseBuf;
const settings = { volume: 0.8, muted: false };
export const audio = { get ready() { return !!ctx; }, settings, get ctx() { return ctx; }, get voiceNode() { return voiceBus; } };

export function start() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9; limit.ratio.value = 8; limit.attack.value = 0.004; limit.release.value = 0.18;
  master.connect(limit); limit.connect(ctx.destination);
  const bus = (g) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); return n; };
  musicBus = bus(0.9); voiceBus = bus(1.25); sfxBus = bus(0.8);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; }
  wet = ctx.createConvolver(); wet.buffer = ir;
  const wg = ctx.createGain(); wg.gain.value = 0.22; wet.connect(wg); wg.connect(musicBus);
  applyVolume();
  music.begin();
}
export function applyVolume() {
  if (ctx) master.gain.setTargetAtTime(settings.muted ? 0 : settings.volume ** 1.6 * 1.1, ctx.currentTime, 0.03);
}

// ---------- voices ----------
const clips = new Map();
export function preload(ids) { for (const id of ids) if (!clips.has(id)) load(id).catch(() => {}); }
function load(id) {
  const p = fetch(`assets/voice/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(`voice ${id}: ${r.status}`); return r.arrayBuffer(); })
    .then((b) => (ctx ? ctx.decodeAudioData(b.slice(0)) : b));
  clips.set(id, p); p.catch(() => { if (clips.get(id) === p) clips.delete(id); }); // a lost request may be asked again
  return p;
}
let playing = null, turn = 0;
export function hush() { turn++; if (playing) { const p = playing; playing = null; p.end(); } }
// Plays one recording. onLevel gets the loudness while it plays, so that mouths can move with it.
export async function say(id) {
  if (!ctx) return false;
  hush(); const mine = turn; // a clip that finishes loading after the next hush() stays silent
  if (!clips.has(id)) load(id);
  let buf = await clips.get(id);
  if (buf instanceof ArrayBuffer) { buf = await ctx.decodeAudioData(buf.slice(0)); clips.set(id, Promise.resolve(buf)); }
  if (mine !== turn) return false;
  return new Promise((done) => {
    const src = ctx.createBufferSource(); src.buffer = buf;
    const meter = ctx.createAnalyser(); meter.fftSize = 512;
    src.connect(meter); meter.connect(voiceBus); src.start();
    music.duck(true);
    const me = { meter, data: new Float32Array(512), end: () => { src.onended = null; try { src.stop(); } catch { /* already over */ } fin(false); } };
    const fin = (ok) => { if (playing === me) playing = null; if (!playing) music.duck(false); done(ok); };
    src.onended = () => fin(true);
    playing = me;
  });
}
export function level() {
  if (!playing) return 0;
  playing.meter.getFloatTimeDomainData(playing.data);
  let s = 0; for (const x of playing.data) s += x * x;
  return Math.min(1, Math.sqrt(s / playing.data.length) * 5);
}

// ---------- building blocks ----------
function env(g, t, a, peak, d, end = 0.0001) {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function tone(t, f, { type = "sine", a = 0.005, d = 0.2, v = 0.3, to = null, out = sfxBus } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
  env(g, t, a, v, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + 0.05);
}
function hiss(t, { f = 1000, q = 1, a = 0.005, d = 0.2, v = 0.3, to = null, type = "bandpass", out = sfxBus } = {}) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d);
  env(g, t, a, v, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
}
const SFX = {
  click: (t) => { hiss(t, { f: 2600, q: 2, d: 0.03, v: 0.35 }); tone(t, 420, { d: 0.05, v: 0.12, type: "triangle" }); },
  paper: (t) => { hiss(t, { f: 3800, q: 0.7, a: 0.02, d: 0.13, v: 0.22 }); hiss(t + 0.07, { f: 5200, q: 0.8, a: 0.01, d: 0.09, v: 0.14 }); },
  stamp: (t) => { tone(t, 130, { to: 38, d: 0.32, v: 0.95 }); hiss(t, { f: 320, q: 0.8, d: 0.09, v: 0.8 }); hiss(t + 0.02, { f: 1800, q: 1, d: 0.05, v: 0.3 }); tone(t + 0.16, 190, { type: "triangle", d: 0.05, v: 0.14 }); },
  coin: (t) => { tone(t, 1980, { type: "triangle", d: 0.09, v: 0.16 }); tone(t + 0.06, 2640, { type: "triangle", d: 0.24, v: 0.16 }); },
  pay: (t) => { tone(t, 700, { type: "triangle", to: 420, d: 0.14, v: 0.16 }); hiss(t, { f: 4500, d: 0.05, v: 0.12 }); },
  good: (t) => [784, 988, 1175].forEach((f, i) => tone(t + i * 0.07, f, { type: "triangle", d: 0.3, v: 0.14 })),
  bad: (t) => { tone(t, 196, { type: "sawtooth", to: 150, d: 0.35, v: 0.12 }); tone(t, 208, { type: "sawtooth", to: 155, d: 0.35, v: 0.12 }); },
  wrench: (t) => [0, 0.13, 0.26, 0.45].forEach((x, i) => { hiss(t + x, { f: 2300 + i * 260, q: 6, d: 0.05, v: 0.6 }); tone(t + x, 900 + i * 130, { type: "square", d: 0.03, v: 0.06 }); }),
  bell: (t) => [0, 0.28, 0.56].forEach((x) => { tone(t + x, 1318, { d: 0.7, v: 0.2 }); tone(t + x, 3520, { d: 0.3, v: 0.07 }); }),
  gate: (t) => { hiss(t, { f: 700, to: 1900, q: 9, a: 0.3, d: 0.7, v: 0.35 }); tone(t + 0.95, 90, { d: 0.2, v: 0.4 }); },
  clank: (t) => { tone(t, 340, { type: "square", to: 230, d: 0.09, v: 0.16 }); hiss(t, { f: 2900, q: 5, d: 0.12, v: 0.55 }); tone(t, 1130, { d: 0.28, v: 0.09 }); },
  snap: (t) => { hiss(t, { f: 3400, q: 0.6, d: 0.06, v: 1 }); tone(t, 900, { to: 160, type: "sawtooth", d: 0.16, v: 0.3 }); hiss(t + 0.05, { f: 1500, to: 5000, q: 4, a: 0.02, d: 0.3, v: 0.3 }); },
  boom: (t) => { tone(t, 110, { to: 26, d: 0.8, v: 1 }); hiss(t, { f: 700, to: 90, q: 0.4, d: 0.75, v: 0.95, type: "lowpass" }); [0.12, 0.2, 0.33, 0.5].forEach((x) => hiss(t + x, { f: 1500 + Math.random() * 2500, q: 5, d: 0.09, v: 0.35 })); },
  thud: (t) => { tone(t, 95, { to: 36, d: 0.24, v: 0.8 }); hiss(t, { f: 420, q: 0.7, d: 0.1, v: 0.5 }); },
  bonk: (t) => { tone(t, 520, { to: 270, type: "triangle", d: 0.13, v: 0.4 }); hiss(t, { f: 1200, d: 0.04, v: 0.3 }); },
  whoosh: (t) => hiss(t, { f: 300, to: 2200, q: 1.2, a: 0.25, d: 0.45, v: 0.5 }),
  fall: (t) => tone(t, 1500, { to: 230, a: 0.05, d: 1.25, v: 0.13 }),
  rise: (t) => tone(t, 240, { to: 1700, a: 0.1, d: 1.4, v: 0.1, type: "triangle" }),
  splash: (t) => { hiss(t, { f: 900, to: 3800, q: 0.5, a: 0.02, d: 0.7, v: 0.7 }); [0.2, 0.32, 0.4].forEach((x, i) => tone(t + x, 500 + i * 190, { to: 900 + i * 200, d: 0.09, v: 0.12 })); },
  pop: (t) => { for (let i = 0; i < 16; i++) { const x = t + (i / 16) ** 1.4 * 1.1; tone(x, 500 + Math.random() * 700, { to: 1500, d: 0.03, v: 0.16 }); hiss(x, { f: 2600, q: 2, d: 0.02, v: 0.25 }); } },
  spark: (t) => { for (let i = 0; i < 7; i++) hiss(t + Math.random() * 0.35, { f: 4000 + Math.random() * 4000, q: 3, d: 0.03, v: 0.22 }); },
  screech: (t) => { hiss(t, { f: 2700, to: 1900, q: 14, a: 0.05, d: 0.9, v: 0.65 }); tone(t, 2350, { type: "sawtooth", to: 1750, a: 0.05, d: 0.8, v: 0.035 }); },
  slip: (t) => tone(t, 300, { type: "sine", to: 900, d: 0.18, v: 0.2 }),
  boo: (t) => { [220, 277, 330].forEach((f) => tone(t, f, { type: "triangle", to: f * 1.5, a: 0.15, d: 0.5, v: 0.12 })); },
  gasp: (t) => { for (let i = 0; i < 5; i++) hiss(t + i * 0.02, { f: 800 + i * 330, to: 1500 + i * 420, q: 5, a: 0.12, d: 0.3, v: 0.3 }); },
  cheer: (t) => { for (let i = 0; i < 9; i++) hiss(t + Math.random() * 0.3, { f: 600 + Math.random() * 1500, q: 3, a: 0.25, d: 0.9, v: 0.13 }); for (let i = 0; i < 26; i++) hiss(t + 0.2 + Math.random() * 1.2, { f: 1500 + Math.random() * 900, q: 1.5, d: 0.02, v: 0.28 }); },
  cricket: (t) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) tone(t + k * 0.55 + i * 0.045, 4300, { d: 0.025, v: 0.05 }); },
  owl: (t) => { tone(t, 390, { to: 350, a: 0.06, d: 0.25, v: 0.2 }); tone(t + 0.42, 400, { to: 330, a: 0.08, d: 0.5, v: 0.2 }); },
  bird: (t) => [0, 0.12, 0.3].forEach((x) => tone(t + x, 2700, { to: 3500, d: 0.07, v: 0.09 })),
  strike: (t) => { SFX.boom(t); for (let i = 0; i < 9; i++) tone(t + Math.random() * 0.3, 600 + Math.random() * 500, { type: "triangle", d: 0.09, v: 0.17 }); },
  engine: (t) => { tone(t, 60, { type: "sawtooth", to: 330, a: 0.2, d: 2.2, v: 0.13 }); hiss(t, { f: 200, to: 1600, q: 1, a: 0.3, d: 2, v: 0.22 }); },
  winddown: (t) => { tone(t, 330, { type: "sawtooth", to: 32, a: 0.02, d: 1.5, v: 0.11 }); hiss(t, { f: 900, to: 80, q: 1, a: 0.02, d: 1.4, v: 0.22 }); },
};
export function sfx(name, delay = 0) { if (ctx && !settings.muted) SFX[name]?.(ctx.currentTime + delay + 0.005); }
export const sfxNames = Object.keys(SFX);

// The machine turning over. kind: fine | squeal | tick | hum. Returns a function that stops it.
export function machine(kind, seconds) {
  if (!ctx) return () => {};
  const t0 = ctx.currentTime + 0.05, out = ctx.createGain(); out.gain.value = 0; out.connect(sfxBus);
  out.gain.linearRampToValueAtTime(0.95, t0 + 0.25);
  const end = t0 + seconds, turn = 0.86;
  for (let t = t0; t < end - 0.2; t += turn / 4) { // every machine chuffs
    hiss(t, { f: 170, q: 0.9, a: 0.02, d: 0.13, v: 0.34, out }); tone(t, 62, { d: 0.1, v: 0.22, out });
  }
  if (kind === "squeal") for (let t = t0 + 0.25; t < end - 0.3; t += turn) {
    for (const [f, v] of [[2150, 0.11], [3240, 0.05]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), m = ctx.createOscillator(), mg = ctx.createGain();
      o.frequency.setValueAtTime(f * 0.82, t); o.frequency.linearRampToValueAtTime(f, t + 0.16); o.frequency.linearRampToValueAtTime(f * 0.87, t + 0.44);
      m.frequency.value = 27; mg.gain.value = 60; m.connect(mg); mg.connect(o.frequency);
      env(g, t, 0.07, v, 0.38); o.connect(g); g.connect(out); o.start(t); m.start(t); o.stop(t + 0.5); m.stop(t + 0.5);
    }
  }
  if (kind === "tick") for (let t = t0 + 0.2; t < end - 0.2; t += turn / 2) {
    for (const dt of [0, 0.085]) { hiss(t + dt, { f: 3100, q: 7, a: 0.001, d: 0.04, v: 1.1, out }); tone(t + dt, 1480, { type: "square", a: 0.001, d: 0.03, v: 0.11, out }); }
  }
  if (kind === "hum") {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    f.type = "lowpass"; f.frequency.value = 520; g.gain.value = 0.2; lfo.frequency.value = 1.2; lg.gain.value = 0.12; lfo.connect(lg); lg.connect(g.gain);
    for (const x of [98, 101.5, 147, 196]) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = x; o.connect(f); o.start(t0); o.stop(end); }
    f.connect(g); g.connect(out); lfo.start(t0); lfo.stop(end);
  }
  out.gain.setValueAtTime(0.95, end - 0.3); out.gain.linearRampToValueAtTime(0, end);
  return () => { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); };
}

// ---------- the organ ----------
const N = { C: 0, "C#": 1, D: 2, Eb: 3, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };
const hz = (n) => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] - 9) / 12 + (+m[2] - 4)); };
// chord | melody (note:beats). An original waltz in G with a middle part in E minor.
const TUNE = `
G|B4:1 D5:1 G5:1
G|F#5:2 G5:1
D7|E5:1 D5:1 C5:1
D7|A4:3
D7|A4:1 C5:1 F#5:1
D7|E5:2 F#5:1
G|D5:1 C5:1 B4:1
G|G4:3
G|B4:1 D5:1 G5:1
E7|G#5:2 B5:1
Am|A5:1 E5:1 C5:1
Am|A4:3
Cm|C5:1 Eb5:1 G5:1
G|D5:2 B4:1
D7|A4:1 B4:1 C5:1
G|G4:2 -:1
Em|E5:1.5 F#5:.5 G5:1
Em|B4:3
B7|D#5:1.5 E5:.5 F#5:1
B7|B4:3
Am|C5:1 E5:1 A5:1
Em|G5:2 E5:1
B7|F#5:1 D#5:1 B4:1
Em|E5:3
C|E5:1 G5:1 C6:1
G|B5:2 G5:1
A7|C#5:1 E5:1 A5:1
D7|F#5:3
C|E5:1 D5:1 C5:1
A7|E5:1 G5:1 Bb5:1
D7|A5:2 F#5:1
D7|D5:1 E5:1 F#5:1`.trim().split("\n").map((l) => { const [c, m] = l.split("|"); return { c, m: m.split(" ").map((x) => x.split(":")) }; });
const CHORD = {
  G: ["G2", "D2", "B3 D4 G4"], D7: ["D2", "A2", "C4 D4 F#4"], E7: ["E2", "B2", "B3 D4 G#4"], Am: ["A2", "E2", "A3 C4 E4"], Cm: ["C2", "G2", "C4 Eb4 G4"],
  Em: ["E2", "B2", "B3 E4 G4"], B7: ["B2", "F#2", "A3 B3 D#4"], C: ["C2", "G2", "C4 E4 G4"], A7: ["A2", "E2", "A3 C#4 G4"],
};
export const music = {
  layers: 1, bar: 0, next: 0, bend: 0, beat: 60 / 158, target: 0.9, timer: null, ducked: false, mode: "play",
  begin() {
    const wave = (h) => ctx.createPeriodicWave(new Float32Array(h.length), new Float32Array(h));
    this.w = { reed: wave([0, 1, 0.7, 0.55, 0.32, 0.26, 0.12, 0.1]), pipe: wave([0, 1, 0.12, 0.3, 0.04, 0.1]), flute: wave([0, 1, 0.18, 0.04]), brass: wave([0, 1, 0.85, 0.7, 0.5, 0.35, 0.25, 0.15]) };
    this.next = ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 60);
  },
  duck(on) { this.ducked = on; this.gain(); },
  gain() { if (ctx) musicBus.gain.setTargetAtTime(this.target * (this.ducked ? 0.42 : 1), ctx.currentTime, 0.12); },
  volume(v) { this.target = v; this.gain(); },
  set(n) { this.layers = Math.max(0, Math.min(6, n)); },
  // The bellows run out: the tune sinks and stops. rise() blows them up again.
  sink() { this.mode = "sink"; this.sinkAt = ctx?.currentTime ?? 0; },
  rise() { if (this.mode !== "play") { this.mode = "play"; this.bar -= this.bar % 8; if (ctx) this.next = Math.max(this.next, ctx.currentTime + 0.15); } },
  schedule() {
    if (ctx.state !== "running") return;
    if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime + 0.1; // the tab was asleep
    while (this.next < ctx.currentTime + 0.3) {
      const s = this.mode === "sink" ? Math.min(1, (this.next - this.sinkAt) / 2.6) : 0;
      if (s >= 1) { this.next += 0.2; continue; }
      const beat = this.beat * (1 + s * 1.6);
      this.playBar(this.next, beat, s);
      this.next += beat * 3;
    }
  },
  note(t, f, len, v, wave, { cents = 0, a = 0.012, sag = 0, trem = 0 } = {}) {
    const g = ctx.createGain(); g.connect(musicBus); g.connect(wet);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, len - 0.05)); g.gain.linearRampToValueAtTime(0, t + len + 0.05);
    for (const d of [cents - 6, cents + 7]) { // two pipes that never quite agree
      const o = ctx.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = f; o.detune.setValueAtTime(d - sag * 700, t);
      if (sag) o.detune.linearRampToValueAtTime(d - sag * 700 - 300, t + len);
      if (trem) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6.2; lg.gain.value = trem; l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + len + 0.1); }
      o.connect(g); o.start(t); o.stop(t + len + 0.1);
    }
  },
  playBar(t, b, sag) {
    const { c, m } = TUNE[this.bar % TUNE.length], [root, fifth, triad] = CHORD[c], L = this.layers, second = this.bar % 2, pass = Math.floor(this.bar / TUNE.length);
    this.bar++;
    const o = { sag };
    this.note(t, hz(second ? fifth : root), b * 0.8, 0.16, this.w.pipe, { ...o, cents: 3 });
    for (const k of [1, 2]) for (const n of triad.split(" ")) this.note(t + b * k, hz(n), b * 0.38, 0.032, this.w.reed, { ...o, cents: -8 });
    let x = 0;
    for (const [n, len] of m) {
      if (n !== "-") {
        const f = hz(n), at = t + x * b, d = len * b;
        this.note(at, f, d * 0.92, L >= 1 ? 0.062 : 0.035, L >= 1 ? this.w.reed : this.w.flute, { ...o, trem: 9 });
        if (L >= 2) { tone(at, f * 4, { d: 0.5, v: 0.045, out: musicBus }); tone(at, f * 10.8, { d: 0.09, v: 0.012, out: musicBus }); } // glockenspiel
        if (L >= 5) this.note(at, f / 2, d * 0.85, 0.045, this.w.brass, { ...o, a: 0.04 });
      }
      x += +len;
    }
    if (L >= 3) triad.split(" ").concat(triad.split(" ")[1]).slice(0, 4).forEach((n, i) => this.note(t + b * (i * 0.5 + 1), hz(n) * 2, b * 0.4, 0.028, this.w.flute, { ...o, cents: 11 }));
    if (L >= 4) {
      tone(t, 82, { to: 44, d: 0.16, v: 0.36, out: musicBus });
      for (const k of [1, 2]) hiss(t + b * k, { f: 5200, q: 0.8, d: 0.07, v: 0.09, out: musicBus });
      if (second) hiss(t + b * 2.5, { f: 5200, q: 0.8, d: 0.05, v: 0.06, out: musicBus });
    }
    if (L >= 6 && pass % 2 === 0 && this.bar % 4 === 0) [0, 0.5, 1, 1.5].forEach((k, i) => this.note(t + b * (1 + k), hz(triad.split(" ")[i % 3]) * 4, b * 0.3, 0.02, this.w.flute, o));
  },
};
