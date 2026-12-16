// Original eight-bar arrangements. The audio clock runs independently of the
// animation frame, so notes stay in time when a large scene is being painted.
const Score = (() => {
  const songs = {
    roof: [98, [50, 45, 47, 43], [0, 2, 3], '0..247.9..7.4.2.4.7.9.b...974...', 'triangle'],
    street: [109, [48, 45, 41, 43], [1], '4.7..9.7..4.2.0.2..4..7.9.7...2.', 'triangle'],
    night: [81, [45, 41, 48, 40], [0, 3], '...73..0...a.7..3..0..3....5.7..', 'sine'],
    home: [72, [53, 52, 50, 48], [1, 2], '4...7..9....7.4.0......27...4...', 'sine'],
    grove: [77, [50, 55, 47, 45], [2], '..7.9.c.7...4...2.4.7.9....4.2..', 'sine'],
    shore: [104, [53, 55, 52, 57], [2, 3], '.7.9..7.4..2.0..4.7..4..9...c.9.', 'sine'],
    study: [85, [48, 50, 52, 53], [1, 2], '0...4...7..9....7...4..2....0...', 'sine'],
    club: [122, [45, 43, 41, 40], [0, 3], '..7.a.c..a.7..3..3..5.7...3...0.', 'square'],
    hustle: [130, [40, 43, 45, 41], [0, 2], '0.037.7.a.7.3..0.0..7.a.c.a.7.3.', 'square'],
    final: [92, [48, 43, 45, 41], [2], 'c...9...7..4.7..9...c...7...4...', 'triangle']
  };
  let context, bus, target, current, nextBeat, beat = 0, noise, volume = .48;
  try {
    const stored = localStorage.getItem('inkport-music');
    if (stored !== null && Number.isFinite(+stored)) volume = Math.max(0, Math.min(1, +stored));
  } catch {
  }
  function tune() {
    if (!s) return 'roof';
    if (s.ending) return 'final';
    if (s.duel) return 'hustle';
    if (!area(s) && s.x > 2250) return 'grove';
    const place = s.room || view === 'venue' ? s.location : '';
    if (place === 'home') return 'home';
    if (['bar', 'casino', 'alley', 'radio'].includes(place)) return 'club';
    if (['gym', 'ring', 'dock'].includes(place)) return 'hustle';
    if (['office', 'college', 'bank', 'hall', 'police'].includes(place)) return 'study';
    if (s.time >= 1140) return 'night';
    return area(s) ? 'shore' : 'street';
  }
  function note(midi, at, length, level, type, slide = false) {
    const voice = context.createOscillator(), envelope = context.createGain();
    voice.type = type;
    const hz = 440 * 2 ** ((midi - 69) / 12);
    voice.frequency.setValueAtTime(hz, at);
    if (slide) voice.frequency.exponentialRampToValueAtTime(47, at + .09);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + .014);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
    voice.connect(envelope);
    envelope.connect(bus);
    voice.start(at);
    voice.stop(at + length + .02);
  }
  function brush(at, level, snare) {
    const src = context.createBufferSource(), gain = context.createGain(),
          filter = context.createBiquadFilter();
    src.buffer = noise;
    filter.type = snare ? 'bandpass' : 'highpass';
    filter.frequency.value = snare ? 1850 : 6900;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(.0001, at + (snare ? .18 : .064));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(at);
  }
  function schedule() {
    if (!context) return;
    const song = muted || !volume || document.hidden ? '' : tune(), now = context.currentTime;
    if (song !== current) {
      if (bus) {
        bus.gain.setTargetAtTime(0, now, .095);
        const old = bus;
        setTimeout(() => old.disconnect(), 1200);
      }
      current = song;
      bus = null;
      if (!song) return;
      bus = context.createGain();
      bus.connect(context.destination);
      bus.gain.setValueAtTime(0, now);
      target = null;
      beat = 0;
      nextBeat = now + .04;
    }
    const level = volume * (view === 'talk' ? .18 : 1);
    if (bus && target !== level) {
      target = level;
      bus.gain.setTargetAtTime(level, now, .07);
    }
    if (!current || context.state !== 'running') return;
    const [tempo, chords, minor, melody, tone] = songs[current];
    const step = 15 / tempo, soft = ['home', 'study', 'night'].includes(current);
    if (nextBeat < now) nextBeat = now + .02;
    while (nextBeat < now + .2) {
      const pos = beat % 16, bar = Math.floor(beat / 16), root = chords[bar % 4],
            third = minor.includes(bar % 4) ? 3 : 4;
      const at = nextBeat + (pos % 2 ? step * .105 : 0);
      if (pos === 0 || pos === (soft ? 10 : 6) || (!soft && pos === 12)) {
        for (const n of [third, 7, 10 + (third === 4 ? 1 : 0)])
          note(root + n, at, step * (soft ? 12 : 6), .046, 'sine');
      }
      if ([0, 6, 8, 14].includes(pos)) note(root - 12 + (pos === 14 ? 7 : 0), at, step * 5, .135, 'triangle');
      const digit = melody[beat % 32];
      if (digit !== '.' && (bar % 4 !== 3 || pos > 5)) {
        const interval = parseInt(digit, 16);
        const pitch = root + 12 + (interval === 4 || interval === 3 ? third : interval);
        note(pitch, at, step * (soft ? 6 : 3.5), tone === 'square' ? .019 : .069, tone);
        if (bar >= 4 && pos % 4 === 0) note(pitch + 12, at + step * 1.52, step * 4, .018, 'sine');
      }
      if (pos === 0 || pos === 8 || (!soft && pos === 11)) note(47, at, .24, .14, 'sine', true);
      if (pos === 4 || pos === 12) brush(at, soft ? .035 : .105, true);
      if (pos % 4 === 2 || (!soft && pos % 2 === 0)) brush(at, .047, false);
      nextBeat += step;
      beat = (beat + 1) % 128;
    }
  }
  function start() {
    if (!context) {
      context = audio;
      noise = context.createBuffer(1, Math.floor(context.sampleRate * .2), context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      setInterval(schedule, 50);
      document.addEventListener('visibilitychange', schedule);
    }
    schedule();
  }
  function slider() {
    return '<label class="volume">Music<input type="range" min="0" max="100" step="1" value="' +
        Math.round(volume * 100) + '"><output>' + Math.round(volume * 100) + '%</output></label>';
  }
  function set(value) {
    volume = value / 100;
    try {
      localStorage.setItem('inkport-music', String(volume));
    } catch {
    }
    schedule();
  }
  return {start, slider, set, schedule, tune};
})();
