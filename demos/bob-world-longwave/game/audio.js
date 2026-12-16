// Bob World V2 · Longwave
// The four notes from the garage (F♯ A E D) become the station call, then
// the reply from orbit. No samples, streaming or musical time in game state.
(() => {
  'use strict';

  let ctx, master, music, effects, noise, waves, timer, pauseTimer;
  let muted = false,
    paused = false,
    phase = 0,
    half = 0,
    nextPhrase = 0,
    foot = 0;
  let zone = 'home',
    chapter = 0,
    cities = 0,
    rotation = 0;
  const position = { home: 0, town: 0, forest: 0, atlas: 0 };
  const last = {};
  const cooldown = {
    step: 0.11,
    fly: 0.19,
    click: 0.045,
    patch: 0.043,
    broadcast: 2,
    win: 2,
    signal: 0.46,
    story: 0.32,
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const hz = (key) => 440 * 2 ** ((key - 69) / 12);
  const at = () => ctx.currentTime + 0.008;

  function gain(out, value) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(out);
    return node;
  }

  function setup() {
    master = gain(ctx.destination, 0);
    music = gain(master, 1);
    effects = gain(master, 1);

    // Dark stereo reflections. The moving synth voices also have a timed echo.
    const reverb = ctx.createConvolver();
    const room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.45), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = room.getChannelData(ch);
      let value = 0;
      for (let i = Math.floor(ctx.sampleRate * 0.018); i < data.length; i++) {
        value = value * 0.78 + rand(-1, 1) * 0.22;
        data[i] = value * (1 - i / data.length) ** 4;
      }
    }
    reverb.buffer = room;
    music.connect(reverb);
    effects.connect(gain(reverb, 0.52));
    reverb.connect(gain(master, 0.33));

    function wave(harmonics) {
      return ctx.createPeriodicWave(new Float32Array(harmonics.length + 1), [0, ...harmonics]);
    }
    waves = {
      pad: wave([1, 0.28, 0.12, 0.055, 0.084, 0.045, 0.017, 0.022]),
      halo: wave([1, 0.1, 0.2, 0.019, 0.035, 0.011, 0.008, 0.016, 0.021]),
      glass: wave([1, 0.04, 0.21, 0.012, 0.014, 0, 0.031, 0.01]),
      reed: wave([1, 0.17, 0.09, 0.018, 0.035]),
      bass: wave([1, 0.3, 0.18, 0.04, 0.06]),
      harp: wave([1, 0.26, 0.13, 0.16, 0.055, 0.035, 0.01, 0.04]),
      bell: wave([1, 0.06, 0.015, 0.095, 0.01, 0, 0.016]),
      chip: wave([1, 0.07, 0.22, 0.03, 0.08, 0, 0.03]),
    };
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = rand(-1, 1);
    nextPhrase = at() + 0.15;
  }

  // Every source owns an envelope and an explicit end time, even in a hidden tab.
  function envelope(out, t, dur, level, attack, hold, pan) {
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(out);
      out = panner;
    }
    const node = gain(out, 0);
    node.gain.setValueAtTime(0, t);
    node.gain.linearRampToValueAtTime(level, t + attack);
    if (hold) node.gain.linearRampToValueAtTime(level * 0.76, t + hold);
    node.gain.exponentialRampToValueAtTime(0.00005, t + dur);
    return node;
  }

  function tone(out, voice, t, freq, dur, level, pan = 0, end = 0) {
    const osc = ctx.createOscillator();
    if (waves[voice]) osc.setPeriodicWave(waves[voice]);
    else osc.type = voice;
    osc.frequency.setValueAtTime(freq, t);
    if (end) osc.frequency.exponentialRampToValueAtTime(end, t + dur * 0.81);
    const swell = voice === 'pad' || voice === 'halo';
    const legato = voice === 'reed' && dur > 0.25;
    if (legato) {
      osc.detune.setValueAtTime(-15, t);
      osc.detune.linearRampToValueAtTime(0, t + 0.065);
      for (let i = 0.2; i < dur; i += 0.1) osc.detune.linearRampToValueAtTime(Math.sin(i * 31 + 1) * 5, t + i);
    }
    const attack = swell ? dur * 0.22 : legato ? 0.052 : voice === 'bass' ? 0.024 : 0.007;
    if (swell) {
      // The oscillators drift in opposite directions and meet in the middle.
      const bend = voice === 'halo' ? 7 : -6;
      osc.detune.setValueAtTime(bend, t);
      osc.detune.linearRampToValueAtTime(0, t + dur * 0.44);
      osc.detune.linearRampToValueAtTime(-bend, t + dur);
    }
    osc.connect(envelope(out, t, dur, level, attack, swell ? dur * 0.58 : legato ? dur * 0.62 : 0, pan));
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  function rustle(out, t, dur, freq, level, pan, attack = 0.01) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.88;
    source.connect(filter);
    filter.connect(envelope(out, t, dur, level, attack, 0, pan));
    source.start(t, rand(0, 2 - dur));
    source.stop(t + dur + 0.01);
  }

  // One clock across four locations. Each bar starts with a chord symbol.
  // Eight eighths in D major, 1 = D4, 8 = D5, '-' holds and '.' rests.
  const scale = [61, 62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81];
  const chords = {
    D: [38, 50, 57, 62, 66, 69],
    B: [35, 47, 54, 62, 66, 73],
    G: [43, 50, 55, 59, 66, 69],
    A: [45, 52, 57, 61, 64, 71],
    F: [42, 49, 57, 61, 64, 69],
    E: [40, 47, 55, 59, 62, 66],
    C: [36, 48, 55, 59, 64, 67],
    S: [45, 52, 57, 62, 64, 71],
    H: [42, 50, 57, 62, 66, 69],
    P: [38, 50, 55, 59, 62, 69],
  };
  // Four bars per line.
  // prettier-ignore
  const tracks = {
    home: [
      'D3--52-1-', 'B6---5-..', 'G4--63-2-', 'S2---...2',
      'H3--58--7', 'E6--.4-2-', 'A3--20-2-', 'D1----...',
      'B8--.7--6', 'H5-3-..5-', 'G6--58-6-', 'D3----...',
      'E2--.4-6-', 'B5--32-3-', 'G4---3-1-', 'A2----...',
      'D........', 'H..5---..', 'G........', 'E..6---..',
      'D..3-5-..', 'A..2-5-..', 'B1----...', 'S........',
    ],
    town: [
      'F..5-3..2', 'G...16--5', 'D...32..1', 'A0---....',
      'F..5-7..5', 'G...68--9', 'E8--76..4', 'S5---....',
      'B...8..7-', 'A5--.2---', 'G...6..3-', 'H1---....',
      'B..6-8..7', 'A5--.2-..', 'C4-..2-..', 'G1---....',
      'E2--43--2', 'F3---..5-', 'G6---5--3', 'A2---....',
      'B8--9a--9', 'H8---..5-', 'E4---2---', 'S........',
    ],
    forest: [
      'E2----..1', 'B....6---', 'G3--4-..1', 'F0----...',
      'E2--4-..6', 'B5----...', 'C4-2-1---', 'G........',
      'E.6---.5-', 'G4----.6-', 'B3--1-..0', 'A2----...',
      'C.5---.4-', 'G3---.1--', 'P2-----..', 'S........',
      'B8----.7-', 'F5----.3-', 'E4--3-..1', 'G6---....',
      'B8----.9-', 'F7----.5-', 'G6---3---', 'S2---....',
    ],
    atlas: [
      'B6-----..', 'G...58---', 'D9----..8', 'A7-----..',
      'B6---.3--', 'G4---.6--', 'E8-----..', 'S9-----..',
      'G3--52--1', 'H5----..3', 'E2--14--6', 'B5-----..',
      'G8--79--8', 'H5---.3--', 'C4-----..', 'S2-----..',
      'B........', 'A...79---', 'G........', 'H...58---',
      'E6---.4--', 'F5---.3--', 'G4-----..', 'S........',
    ],
    firstLight: [
      'D3--52--1', 'P6----..5', 'B8--9a--8', 'A9-----..',
      'G6--58--9', 'H8---.5--', 'E4---.6--', 'S5-----..',
      'G8---..9-', 'Ha---..8-', 'E9-8-6---', 'B5-----..',
      'G8---..9-', 'Ha---..c-', 'E9---8---', 'S........',
      'D3--52--1', 'B6-----5-', 'G4--63--2', 'A2-----..',
      'E4--68--9', 'G8---.6--', 'S5---2---', 'D1-----..',
    ],
  };
  const sequences = {
    home: ['.2.34.3.', '..324...', '.2..3.42', '..23....'],
    town: ['.32.4.23', '.234.3.2', '.32.5.43', '.24..3..'],
    forest: ['..35..4.', '...2..3.', '..34.2..', '.2...4..'],
    atlas: ['.2....3.', '...3....', '..2...4.', '..3.....'],
  };
  // Each station occupies one subdivision and a fixed stereo position.
  // Their independent pulses resolve into a broken chord as cities join.
  const stations = [
    [0, 2, -0.52],
    [4, 3, 0.54],
    [3, 4, -0.2],
    [6, 5, 0.22],
    [1, 3, 0.72],
    [7, 4, -0.68],
  ];

  function ambience(t, bar) {
    const pan = rand(-0.74, 0.74);
    if (zone === 'atlas') {
      if (bar % 4 === 1) {
        rustle(music, t, 1.84, 1250, 0.014, pan, 0.71);
        const f = hz([81, 76, 78][Math.floor(bar / 4) % 3]);
        [0, 0.12, 0.41].forEach((dt, i) => tone(music, 'sine', t + dt, f, i === 2 ? 0.52 : 0.18, 0.012, pan));
      }
      return;
    }
    const sea = zone === 'town';
    const pine = zone === 'forest';
    if (sea || pine || bar % 2 === 0)
      rustle(music, t + rand(0, 0.5), 1.88, sea ? 380 : rand(640, 1160), sea ? 0.071 : pine ? 0.055 : 0.036, pan, 0.73);
    if (sea) {
      if (bar % 8 === 1) {
        tone(music, 'pad', t, 146.83, 2.38, 0.022, pan);
        tone(music, 'halo', t + 0.045, 219, 2.15, 0.013, pan);
      }
    } else if (bar % (pine ? 3 : 5) === 0) {
      if (phase === 3) {
        for (let i = 0; i < 7; i++) tone(music, 'sine', t + i * 0.063, 2890, 0.05, 0.007, pan, 2970);
      } else {
        const f = pine ? rand(830, 1150) : rand(1400, 1870);
        tone(music, 'sine', t, f, 0.21, 0.018, pan, f * 1.58);
        tone(music, 'sine', t + 0.18, f * 1.32, 0.19, 0.014, pan, f * 0.86);
        if (pine || phase === 0) tone(music, 'sine', t + 0.46, f, 0.16, 0.012, pan, f * 1.36);
      }
    }
  }

  // Schedule half a bar ahead so a crossing never cuts a note in half.
  function phrase(t) {
    const orbit = zone === 'atlas',
      port = zone === 'town',
      woods = zone === 'forest';
    const dawn = orbit && chapter === 4;
    const bar = position[zone],
      track = tracks[dawn ? 'firstLight' : zone];
    const line = track[bar % track.length],
      notes = chords[line[0]];
    const count = [0.319, 0.299, 0.309, 0.344][phase] * (port ? 0.92 : orbit ? 1.08 : 1);
    const variation = Math.floor(bar / track.length);
    const pattern = sequences[zone][(bar + variation) % 4];
    const width = count * 8;
    const night = phase === 3;
    if (!half) {
      ambience(t + 0.26, bar);
      // A slow string onset leaves room for the precisely clocked attacks.
      tone(music, 'bass', t, hz(notes[0]), width * 1.11, port ? 0.088 : 0.072);
      tone(music, 'pad', t, hz(notes[1]), width * 1.51, 0.026);
      const voices = orbit ? 4 : woods || chapter > 1 ? 3 : 2;
      for (let i = 0; i < voices; i++) {
        const pan = i % 2 ? 0.55 : -0.55;
        const f = hz(notes[i + 2]);
        tone(music, i % 2 ? 'halo' : 'pad', t + i * 0.024, f, width * 1.55, orbit ? 0.022 : 0.014, pan);
        if (orbit && (i === 0 || dawn)) tone(music, 'halo', t + 0.12, f * 0.998, width * 1.48, 0.012, -pan);
      }
    }
    for (let step = half * 4; step < half * 4 + 4; step++) {
      const when = t + count * (step % 4);
      const pick = pattern[step];
      if (pick !== '.' && !(night && step === 1)) {
        const key = notes[pick];
        const voice = zone === 'home' ? 'harp' : port ? 'chip' : 'glass';
        tone(music, voice, when, hz(key), port ? 0.61 : 1.32, port ? 0.041 : 0.035, -0.38);
        if (woods || orbit || chapter > 1) tone(music, 'sine', when + count * 1.5, hz(key) * 1.002, 0.92, 0.016, 0.46);
      }
      if (orbit) {
        for (let i = 0; i < cities; i++) {
          const [slot, key, pan] = stations[i];
          if (step === slot) tone(music, 'glass', when, hz(notes[key] + 12), 1.47, 0.031, pan);
        }
      }
      // The clock first sounds like a relay. In Vik it drives the percussion.
      if ((port || (orbit && cities > 2)) && step % 4 === 0) {
        tone(music, 'sine', when, 126, 0.54, 0.072, 0, 41);
        if (port) tone(music, 'bass', when + count * 1.5, hz(notes[1]), 0.61, 0.046);
      }
      if (port && (step === 2 || step === 6)) rustle(music, when, 0.26, 1760, 0.077, 0.17);
      if ((step === 4 || (port && step % 2 === 1)) && !woods && !orbit) {
        rustle(music, when, 0.078, 2960, 0.042, -0.21);
        tone(music, 'glass', when, hz(notes[4] + 12), 0.092, 0.017, -0.21);
      }
      const note = scale[parseInt(line[step + 1], 16)];
      if (note === undefined) continue;
      let length = 1;
      while (line[step + 1 + length] === '-') length++;
      const dur = length * count;
      const voice = port ? 'harp' : !woods && night ? 'bell' : 'glass';
      const legato = orbit || (woods && (variation + phase) % 2 === 1);
      const f = hz(note);
      tone(
        music,
        legato ? 'reed' : voice,
        when,
        f,
        legato ? dur + 0.18 : dur + 1.38,
        legato ? 0.036 : port ? 0.071 : 0.062,
        0.14,
      );
      tone(music, 'sine', when + count * 1.5, f * 0.998, dur + 0.53, 0.016, -0.55);
      if (dawn || (orbit && length >= 4)) tone(music, 'bell', when, f * 2.003, dur + 0.82, 0.024, 0.43);
      if (orbit || woods) tone(music, 'sine', when + count * 3, f, dur + 0.54, 0.011, 0.66);
    }
    half = 1 - half;
    if (!half) position[zone]++;
    return t + count * 4;
  }

  function place(next, stage, linked) {
    if (!Object.hasOwn(position, next)) return;
    if (next !== zone || (stage === 4) !== (chapter === 4) || stage < chapter) {
      half = 0;
      if (stage < chapter) Object.keys(position).forEach((id) => (position[id] = 0));
      else if (stage === 4 && chapter !== 4) position.atlas = 0;
      zone = next;
    }
    chapter = stage;
    cities = Math.max(0, Math.min(6, linked));
  }

  function schedule() {
    if (paused || muted || ctx.state !== 'running') return;
    if (nextPhrase < ctx.currentTime + 0.25) nextPhrase = phrase(Math.max(nextPhrase, at()));
  }

  function play(name) {
    if (!ctx || muted || paused) return;
    const t = at();
    if (t - (last[name] ?? -1) < (cooldown[name] || 0.07)) return;
    last[name] = t;
    const fx = (voice, freq, duration, level, delay = 0, end = 0, pan = 0) =>
      tone(effects, voice, t + delay, freq, duration, level, pan, end);
    const run = (notes, spacing, voice = 'bell', duration = 0.58, level = 0.136) =>
      notes.forEach((note, i) => fx(voice, hz(note), duration, level, i * spacing));
    const sweep = (delay, duration, freq, level) => rustle(effects, t + delay, duration, freq, level, 0);
    function duck(duration) {
      music.gain.cancelScheduledValues(t);
      music.gain.setTargetAtTime(0.16, t, 0.05);
      music.gain.setTargetAtTime(1, t + duration, 0.48);
    }
    switch (name) {
      case 'click':
        fx('harp', 650, 0.11, 0.11, 0, 480);
        break;
      case 'open':
        run([66, 74], 0.064, 'harp', 0.36);
        break;
      case 'close':
        run([69, 62], 0.055, 'harp', 0.28, 0.1);
        break;
      case 'step':
        foot = 1 - foot;
        fx('triangle', rand(155, 190) + 32 * foot, 0.1, 0.071, 0, 78, foot ? 0.13 : -0.13);
        sweep(0, 0.083, rand(660, 1500), 0.094);
        fx('sine', foot ? 870 : 810, 0.062, 0.027, 0.012, 550);
        break;
      case 'fly':
        rustle(effects, t, 0.36, 655, 0.081, 0, 0.11);
        fx('triangle', 175, 0.27, 0.043, 0, 294);
        break;
      case 'work':
        [490, 570, 780].forEach((freq, i) => {
          sweep(i * 0.126, 0.135, 1920, 0.16);
          fx('chip', freq, 0.17, 0.089, i * 0.126, freq * 0.86);
        });
        break;
      case 'travel':
        // Two moving bands cross as the receiver retunes on the far shore.
        rustle(effects, t, 0.81, 930, 0.122, -0.5, 0.24);
        rustle(effects, t + 0.14, 0.85, 460, 0.146, 0.54, 0.17);
        fx('halo', 440, 0.78, 0.041, 0, 147, -0.45);
        fx('pad', 110, 0.91, 0.065, 0.06, 294, 0.38);
        fx('bell', hz(74), 0.88, 0.07, 0.37);
        break;
      case 'patch':
        rotation = (rotation + 1) % 4;
        sweep(0, 0.068, 1830, 0.182);
        fx('triangle', 395, 0.092, 0.122, 0, 160);
        fx('glass', hz([74, 78, 81, 76][rotation]), 0.192, 0.071, 0.02);
        break;
      case 'connect':
        sweep(0, 0.23, 970, 0.113);
        run([62, 69, 76, 81], 0.068, 'chip', 0.29, 0.09);
        fx('bell', hz(86), 1.15, 0.102, 0.29);
        fx('pad', hz(50), 1.12, 0.083, 0.115);
        break;
      case 'signal':
        // The call plays from one channel, the remote station answers.
        sweep(0, 0.41, 1330, 0.081);
        [78, 81, 76, 74].forEach((n, i) => {
          fx('chip', hz(n), 0.198, 0.068, i * 0.095, 0, -0.38);
          fx('glass', hz(n - 12), 0.51, 0.093, 0.49 + i * 0.104, 0, 0.58);
        });
        break;
      case 'broadcast':
        duck(2.42);
        rustle(effects, t, 1.73, 941, 0.087, 0, 0.42);
        [38, 50, 57, 62, 69, 76].forEach((n, i) =>
          fx(i % 2 ? 'halo' : 'pad', hz(n), 2.71, 0.044, i * 0.037, 0, i % 2 ? 0.55 : -0.55),
        );
        run([66, 69, 64, 62], 0.21, 'glass', 1.27, 0.085);
        for (let i = 0; i < cities; i++)
          fx('bell', hz([74, 81, 78, 86, 88, 90][i]), 1.38, 0.066, 0.86 + i * 0.161, 0, stations[i][2]);
        break;
      case 'story':
        // Opening the squelch on a voice channel.
        sweep(0, 0.26, 1210, 0.12);
        fx('sine', 660, 0.13, 0.069, 0.045);
        fx('sine', 880, 0.19, 0.067, 0.136);
        fx('halo', 294, 1.26, 0.056, 0.04);
        break;
      case 'coins':
        run([81, 86], 0.09, 'bell', 0.56, 0.108);
        run([93, 98], 0.09, 'sine', 0.29, 0.028);
        break;
      case 'ask':
        fx('chip', 392, 0.16, 0.091, 0, 330);
        fx('reed', 450, 0.32, 0.086, 0.103, 685);
        break;
      case 'repair':
        sweep(0, 0.28, 900, 0.2);
        run([57, 62, 66, 73, 74], 0.085, 'chip', 0.37, 0.101);
        break;
      case 'build':
        [0, 0.125].forEach((delay) => {
          sweep(delay, 0.17, 1220, 0.25);
          fx('triangle', 210, 0.2, 0.18, delay, 90);
        });
        [62, 69, 74, 78, 81].forEach((n, i) => fx('harp', hz(n), 1, 0.13, 0.24 + i * 0.11));
        break;
      case 'swap':
        fx('chip', 810, 0.13, 0.093, 0, 190);
        fx('chip', 280, 0.27, 0.093, 0.085, 940);
        fx('sine', hz(81), 0.41, 0.086, 0.228);
        break;
      case 'error':
        run([50, 49], 0.098, 'chip', 0.22, 0.127);
        break;
      case 'cat':
        fx('reed', 445, 0.166, 0.12, 0, 765);
        fx('reed', 765, 0.42, 0.089, 0.084, 392);
        fx('chip', 1530, 0.29, 0.019, 0.1, 880);
        break;
      case 'chime':
        run([74, 81, 85], 0.136, 'bell', 1.02, 0.102);
        break;
      case 'sleep':
        duck(1.3);
        run([78, 74, 69, 66, 62], 0.18, 'bell', 1.26, 0.099);
        break;
      case 'win':
        duck(3.55);
        [38, 57, 62, 66].forEach((n, i) => fx('pad', hz(n), 3.64, 0.044, i * 0.039, 0, 0.24 * (i - 1.5)));
        run([50, 57, 62, 66, 69, 74], 0.124, 'glass', 1.73, 0.089);
        [78, 81, 76, 74].forEach((n, i) => fx('bell', hz(n), i === 3 ? 2.42 : 1.03, 0.11, [0.82, 1.24, 1.47, 1.92][i]));
        [50, 57, 66, 71, 73].forEach((n, i) => fx('harp', hz(n), 2.83, 0.071, 1.77 + 0.057 * i));
        break;
      case 'fail':
        duck(3.2);
        run([66, 62, 61, 59], 0.38, 'reed', 0.57, 0.094);
        [47, 54, 62].forEach((n, i) => fx('harp', hz(n), 2.4, 0.108, 1.1 + i * 0.07));
        break;
    }
  }

  function sync() {
    if (!ctx) return;
    clearTimeout(pauseTimer);
    const quiet = paused || muted;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(quiet ? 0 : 1.38, ctx.currentTime, 0.017);
    if (quiet) {
      clearInterval(timer);
      timer = 0;
      pauseTimer = setTimeout(() => ctx.suspend().catch(() => {}), 98);
    } else {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (!timer) {
        schedule();
        timer = setInterval(schedule, 120);
      }
    }
  }

  function start() {
    if (paused || muted) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio();
        setup();
      } catch {
        if (ctx) ctx.close().catch(() => {});
        ctx = null;
        return;
      }
    }
    if (!timer || ctx.state !== 'running') sync();
  }

  window.Sound = {
    start,
    play,
    place,
    get enabled() {
      return !muted;
    },
    set enabled(on) {
      muted = !on;
      sync();
    },
    toggle() {
      muted = !muted;
      if (ctx) sync();
      else start();
      return !muted;
    },
    pause(value) {
      if (paused === !!value) return;
      paused = !!value;
      sync();
    },
    time(value) {
      if ([0, 1, 2, 3].includes(value)) phase = value;
    },
  };
})();
