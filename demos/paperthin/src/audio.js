// Tiny Web Audio synthesiser — every sound is generated in code, no files.
const MUTE_KEY = 'paperthin_muted_v1';
const MUSIC_KEY = 'paperthin_music_v1';
let ctx = null;
let muted = false;
let musicOn = true;
let musicVol = 0.5;
let musicScene = 'title';
let musicNight = false;
let musicGain = null;
let musicTimer = null;
let musicNext = 0;
let musicStep = 0;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* ignore */ }
try {
  const raw = JSON.parse(localStorage.getItem(MUSIC_KEY) || 'null');
  if (raw && typeof raw === 'object') {
    if (typeof raw.on === 'boolean') musicOn = raw.on;
    if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) musicVol = Math.max(0, Math.min(1, raw.volume));
  }
} catch (e) { /* ignore */ }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  const c = ac();
  if (c) startMusic(c);
}
export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
  if (!muted) sfx('click');
  applyMusicGain();
  return muted;
}

// ---------------------------------------------------------------- soundtrack
// A small generative band: every place has its own tempo, scale, chord progression and timbre.
// Nothing is downloaded — notes are scheduled a little ahead on the Web Audio clock.
const MUSIC_SCENES = {
  title:    { bpm: 70, root: 57, scale: [0, 2, 4, 7, 9, 12], chords: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], lead: 'triangle', bass: 'sine', pad: 'sine', drums: 'none', swing: 0.12 },
  ending:   { bpm: 66, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]], lead: 'triangle', bass: 'sine', pad: 'sine', drums: 'none', swing: 0.08 },
  home:     { bpm: 74, root: 60, scale: [0, 2, 4, 7, 9, 12], chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], lead: 'sine', bass: 'sine', pad: 'triangle', drums: 'none', swing: 0.1 },
  maple:    { bpm: 86, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'triangle', bass: 'sine', pad: 'sine', drums: 'brush', swing: 0.06 },
  civic:    { bpm: 80, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'triangle', bass: 'triangle', pad: 'sine', drums: 'tick', swing: 0.04 },
  neon:     { bpm: 104, root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [8, 12, 15], [10, 14, 17], [5, 8, 12]], lead: 'sawtooth', bass: 'sawtooth', pad: 'triangle', drums: 'synth', swing: 0 },
  rookery:  { bpm: 78, root: 52, scale: [0, 3, 5, 6, 7, 10], chords: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [0, 3, 7]], lead: 'square', bass: 'triangle', pad: 'sawtooth', drums: 'hat', swing: 0.14 },
  park:     { bpm: 72, root: 62, scale: [0, 2, 4, 7, 9, 12], chords: [[0, 4, 7], [2, 5, 9], [7, 11, 14], [5, 9, 12]], lead: 'sine', bass: 'sine', pad: 'triangle', drums: 'none', swing: 0.16 },
  river:    { bpm: 64, root: 53, scale: [0, 2, 4, 7, 9, 11], chords: [[0, 4, 7], [2, 7, 9], [5, 9, 12], [0, 4, 7]], lead: 'sine', bass: 'sine', pad: 'sine', drums: 'none', swing: 0.2 },
  whisperwood: { bpm: 68, root: 55, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [2, 5, 9]], lead: 'triangle', bass: 'sine', pad: 'triangle', drums: 'none', swing: 0.22 },
  rusthaven:{ bpm: 84, root: 50, scale: [0, 2, 3, 7, 10], chords: [[0, 3, 7], [0, 5, 8], [3, 7, 10], [5, 8, 12]], lead: 'triangle', bass: 'sawtooth', pad: 'sawtooth', drums: 'metal', swing: 0 },
  mart:     { bpm: 96, root: 60, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], lead: 'square', bass: 'triangle', pad: 'sine', drums: 'tick', swing: 0 },
  burger:   { bpm: 100, root: 62, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]], lead: 'triangle', bass: 'triangle', pad: 'sine', drums: 'brush', swing: 0.05 },
  bar:      { bpm: 88, root: 55, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [5, 8, 12], [7, 10, 14], [0, 3, 7]], lead: 'triangle', bass: 'triangle', pad: 'sine', drums: 'brush', swing: 0.18 },
  gym:      { bpm: 112, root: 52, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [0, 3, 7], [5, 8, 12], [3, 7, 10]], lead: 'square', bass: 'sawtooth', pad: 'triangle', drums: 'synth', swing: 0 },
  uni:      { bpm: 76, root: 57, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 4, 7], [5, 9, 12], [2, 5, 9], [7, 11, 14]], lead: 'sine', bass: 'sine', pad: 'triangle', drums: 'none', swing: 0.08 },
  office:   { bpm: 92, root: 58, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]], lead: 'triangle', bass: 'triangle', pad: 'sine', drums: 'tick', swing: 0 },
  bank:     { bpm: 78, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], lead: 'triangle', bass: 'sine', pad: 'sine', drums: 'tick', swing: 0.04 },
  casino:   { bpm: 108, root: 57, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [5, 8, 12], [0, 3, 7], [7, 10, 14]], lead: 'square', bass: 'triangle', pad: 'sawtooth', drums: 'synth', swing: 0.1 },
  police:   { bpm: 82, root: 53, scale: [0, 2, 3, 5, 7, 10], chords: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [0, 3, 7]], lead: 'triangle', bass: 'triangle', pad: 'sine', drums: 'hat', swing: 0 },
  warehouse:{ bpm: 88, root: 50, scale: [0, 3, 5, 7, 10], chords: [[0, 3, 7], [0, 5, 8], [5, 8, 12], [3, 7, 10]], lead: 'square', bass: 'sawtooth', pad: 'triangle', drums: 'metal', swing: 0 },
};
const SCENE_ALIAS = {
  foundry: 'rusthaven', hilltop: 'rusthaven', track: 'rusthaven', estate: 'civic',
  furniture: 'maple', pawn: 'rookery', cars: 'maple', shady: 'rookery', cityhall: 'civic',
  letwig: 'civic', estates: 'civic', downs: 'park', fightpit: 'rookery', depot: 'rusthaven', build: 'warehouse',
  apartment: 'home', lodge: 'whisperwood',
};
function sceneDef(name) {
  const key = MUSIC_SCENES[name] ? name : (SCENE_ALIAS[name] && MUSIC_SCENES[SCENE_ALIAS[name]] ? SCENE_ALIAS[name] : 'title');
  return MUSIC_SCENES[key];
}
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function saveMusicPrefs() {
  try { localStorage.setItem(MUSIC_KEY, JSON.stringify({ on: musicOn, volume: musicVol })); } catch (e) { /* ignore */ }
}
export function isMusicOn() { return musicOn; }
export function getMusicVolume() { return musicVol; }
export function setMusicOn(on) {
  musicOn = !!on;
  saveMusicPrefs();
  const c = ac();
  if (musicOn && c) startMusic(c);
  applyMusicGain();
  return musicOn;
}
export function toggleMusic() { return setMusicOn(!musicOn); }
export function setMusicVolume(v) {
  musicVol = Math.max(0, Math.min(1, Math.round(Number(v) * 100) / 100));
  saveMusicPrefs();
  applyMusicGain();
  return musicVol;
}
export function adjustMusicVolume(delta) { return setMusicVolume(musicVol + delta); }
export function getMusicScene() { return musicScene; }
export function setMusicScene(scene, opts = {}) {
  const night = !!opts.night;
  if (scene === musicScene && night === musicNight) return;
  musicScene = scene || 'title';
  musicNight = night;
  musicStep = 0;
  if (ctx) musicNext = ctx.currentTime + 0.06;
}

function applyMusicGain() {
  if (!musicGain || !ctx) return;
  const target = musicOn && !muted ? musicVol * 0.32 : 0;
  const t = ctx.currentTime;
  try {
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setTargetAtTime(target, t, 0.12);
  } catch (e) { /* ignore */ }
}
function startMusic(c) {
  if (!musicGain) {
    musicGain = c.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(c.destination);
    applyMusicGain();
  }
  if (!musicTimer) {
    musicNext = c.currentTime + 0.08;
    musicTimer = setInterval(tickMusic, 180);
  }
}
function noteAt(c, midi, when, dur, type, vol, attack = 0.03) {
  if (!musicGain) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(midiHz(midi), when);
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g).connect(musicGain);
  osc.start(when);
  osc.stop(when + dur + 0.05);
}
function percAt(c, when, kind) {
  if (!musicGain) return;
  const len = Math.max(1, Math.floor(c.sampleRate * (kind === 'kick' ? 0.14 : 0.06)));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = kind === 'kick' ? 'lowpass' : 'highpass';
  f.frequency.value = kind === 'kick' ? 180 : (kind === 'metal' ? 3200 : 5200);
  const g = c.createGain();
  const vol = kind === 'kick' ? 0.28 : (kind === 'metal' ? 0.11 : 0.06);
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + len / c.sampleRate);
  src.connect(f).connect(g).connect(musicGain);
  src.start(when);
}
function tickMusic() {
  const c = ctx;
  if (!c || !musicOn || muted || !musicGain || c.state !== 'running') return;
  const def = sceneDef(musicScene);
  const night = musicNight;
  const stepDur = 60 / def.bpm / 2 * (night ? 1.12 : 1);
  if (musicNext < c.currentTime - 0.4) musicNext = c.currentTime + 0.05;
  let guard = 0;
  while (musicNext < c.currentTime + 0.55 && guard++ < 8) {
    const s = musicStep;
    const when = musicNext + (s % 2 === 1 ? def.swing * stepDur : 0);
    const bar = Math.floor(s / 16) % def.chords.length;
    const inBar = s % 16;
    const chord = def.chords[bar];
    // pad: soft chord at each bar line
    if (inBar === 0) {
      for (let i = 0; i < chord.length; i++) {
        noteAt(c, def.root + chord[i] + (night ? -12 : 0), when, stepDur * 16, def.pad, 0.035, 0.35);
      }
    }
    // bass: root / fifth pattern
    if ([0, 4, 8, 12].includes(inBar) || (night && inBar === 10)) {
      const off = inBar === 8 ? chord[2] : chord[0];
      const oct = night ? -24 : -12;
      noteAt(c, def.root + off + oct, when, stepDur * 3.4, def.bass, inBar === 0 ? 0.11 : 0.075, 0.02);
    }
    // melody: sparse pentatonic phrases, deterministic per scene+step
    const phrase = (s * 7 + def.root * 3 + (night ? 5 : 0) + (musicScene.length * 11)) % 13;
    const rest = night ? phrase < 5 : phrase < 3;
    if (!rest && (inBar % 2 === 0 || phrase % 5 === 0)) {
      const deg = def.scale[(phrase * 3 + bar * 2 + Math.floor(inBar / 4)) % def.scale.length];
      const oct = (phrase % 4 === 0 ? 12 : 0) + (night ? -12 : 0);
      noteAt(c, def.root + deg + oct, when, stepDur * (phrase % 3 === 0 ? 2.6 : 1.4), def.lead, 0.055, 0.025);
    }
    // gentle percussion
    const d = def.drums;
    if (d === 'brush' && (inBar === 0 || inBar === 8)) percAt(c, when, 'soft');
    else if (d === 'tick' && (inBar % 4 === 2)) percAt(c, when, 'hat');
    else if ((d === 'hat' || d === 'synth' || d === 'metal') && inBar % 2 === 1) percAt(c, when, d === 'metal' ? 'metal' : 'hat');
    if ((d === 'synth' || d === 'hat' || d === 'metal') && (inBar === 0 || inBar === 8)) {
      if (d === 'synth' || inBar === 0) percAt(c, when, 'kick');
    }
    musicNext += stepDur;
    musicStep++;
  }
}

function tone(c, { freq = 440, type = 'square', dur = 0.12, vol = 0.12, slideTo = null, delay = 0, attack = 0.008 }) {
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noise(c, { dur = 0.08, vol = 0.1, delay = 0, freq = 1200, q = 1 }) {
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export function sfx(name) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    switch (name) {
      case 'click': tone(c, { freq: 660, type: 'square', dur: 0.05, vol: 0.06 }); break;
      case 'open': tone(c, { freq: 392, dur: 0.07, vol: 0.08 }); tone(c, { freq: 587, dur: 0.09, vol: 0.08, delay: 0.06 }); break;
      case 'close': tone(c, { freq: 440, dur: 0.06, vol: 0.06 }); tone(c, { freq: 330, dur: 0.08, vol: 0.06, delay: 0.05 }); break;
      case 'error': tone(c, { freq: 180, type: 'sawtooth', dur: 0.16, vol: 0.09, slideTo: 120 }); break;
      case 'cash': tone(c, { freq: 988, type: 'triangle', dur: 0.09, vol: 0.13 }); tone(c, { freq: 1319, type: 'triangle', dur: 0.16, vol: 0.13, delay: 0.07 }); break;
      case 'cashBig': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, { freq: f, type: 'triangle', dur: 0.14, vol: 0.13, delay: i * 0.06 })); break;
      case 'lose': tone(c, { freq: 330, type: 'sawtooth', dur: 0.14, vol: 0.08, slideTo: 160 }); break;
      case 'stat': tone(c, { freq: 523, type: 'triangle', dur: 0.1, vol: 0.12 }); tone(c, { freq: 784, type: 'triangle', dur: 0.18, vol: 0.12, delay: 0.08 }); break;
      case 'jump': tone(c, { freq: 440, type: 'square', dur: 0.09, vol: 0.07, slideTo: 880 }); break;
      case 'hurt': tone(c, { freq: 240, type: 'sawtooth', dur: 0.2, vol: 0.11, slideTo: 90 }); noise(c, { dur: 0.1, vol: 0.1, freq: 500 }); break;
      case 'punch': noise(c, { dur: 0.07, vol: 0.18, freq: 900, q: 0.7 }); tone(c, { freq: 140, type: 'square', dur: 0.08, vol: 0.1, slideTo: 70 }); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(c, { freq: f, type: 'square', dur: 0.13, vol: 0.09, delay: i * 0.08 })); break;
      case 'bigwin': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(c, { freq: f, type: 'triangle', dur: 0.16, vol: 0.13, delay: i * 0.08 })); break;
      case 'slot': for (let i = 0; i < 5; i++) tone(c, { freq: 300 + i * 40, type: 'square', dur: 0.03, vol: 0.05, delay: i * 0.07 }); break;
      case 'reel': tone(c, { freq: 200, type: 'square', dur: 0.04, vol: 0.08 }); break;
      case 'card': noise(c, { dur: 0.06, vol: 0.11, freq: 2400, q: 0.8 }); break;
      case 'alert': tone(c, { freq: 880, type: 'square', dur: 0.1, vol: 0.09 }); tone(c, { freq: 880, type: 'square', dur: 0.1, vol: 0.09, delay: 0.16 }); break;
      case 'door': tone(c, { freq: 220, type: 'triangle', dur: 0.1, vol: 0.1 }); noise(c, { dur: 0.07, vol: 0.06, freq: 400 }); break;
      case 'step': noise(c, { dur: 0.03, vol: 0.022, freq: 350, q: 1.5 }); break;
      case 'heart': tone(c, { freq: 660, type: 'sine', dur: 0.14, vol: 0.12 }); tone(c, { freq: 880, type: 'sine', dur: 0.2, vol: 0.12, delay: 0.12 }); break;
      case 'wedding': [523, 523, 523, 659, 587, 659, 784].forEach((f, i) => tone(c, { freq: f, type: 'triangle', dur: 0.2, vol: 0.11, delay: i * 0.16 })); break;
      case 'jail': tone(c, { freq: 150, type: 'square', dur: 0.25, vol: 0.1 }); noise(c, { dur: 0.25, vol: 0.12, freq: 300, delay: 0.05 }); noise(c, { dur: 0.25, vol: 0.12, freq: 340, delay: 0.3 }); break;
      case 'promote': [392, 523, 659, 784].forEach((f, i) => tone(c, { freq: f, type: 'square', dur: 0.14, vol: 0.09, delay: i * 0.09 })); break;
      case 'ending': [523, 659, 784, 1047, 1319, 1047, 1319, 1568].forEach((f, i) => tone(c, { freq: f, type: 'triangle', dur: 0.34, vol: 0.14, delay: i * 0.2 })); break;
      default: tone(c, { freq: 520, dur: 0.06, vol: 0.07 });
    }
  } catch (e) { /* audio should never break the game */ }
}
