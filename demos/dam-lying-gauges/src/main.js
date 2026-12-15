import { Game } from './game.js';
import { controlLayout } from './layout.js';
import { render } from './render.js';
import { Radio } from './sound.js';
import { GAUGES, HZ, LEVELS } from './levels.js';
import { clockText } from './draw.js';
import { diagnosis, replayEvidence, reviewPlot, summarize } from './review.js';

const root = document.querySelector('#station');
const canvas = document.querySelector('#panel');
const actions = document.querySelector('#actions');
const output = document.querySelector('#readout');
const c = canvas.getContext('2d', { alpha: false });
const radio = new Radio();
const storageKey = 'dam.gauges.v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* Optional local bests. */ }

function notify(event) {
  const { ui, view } = game;
  dirty = true;
  if (event === 'sound' || event === 'dawn') {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ sound: ui.sound, scores: ui.scores }));
    } catch { /* Continue without storage in private browsing. */ }
  }
  if (event === 'sound' && ui.sound) radio.unlock();
  radio.update(ui.sound, view, ui.screen === 'play');
  if (ui.sound) radio.play(event);
  say();
}
const game = new Game({
  sound: saved?.sound === true, scores: Array.isArray(saved?.scores) ? saved.scores : [],
  motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, notify,
});
let layout, pointerId = null, controlKey = '', dirty = true;
let last = performance.now(), painted = -Infinity, lastTick = -1;

function resize() {
  const w = root.clientWidth, h = root.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  if (layout?.width === w && layout.height === h &&
      canvas.width === Math.round(dpr * w) && canvas.height === Math.round(dpr * h)) return;
  canvas.width = Math.round(dpr * w);
  canvas.height = Math.round(dpr * h);
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  layout = controlLayout(w, h);
  controlKey = '';
  pointerId = null;
  game.release();
  paint();
}

function say() {
  const { view: v, ui } = game;
  if (ui.screen === 'title') {
    output.textContent = 'Press Enter or tap to start. P opens the field guide.';
  } else if (ui.log) {
    const row = ui.log[ui.probe];
    output.textContent = ['Trace log', clockText(row.tick / HZ), 'Flow change ' + row.balance,
      'Gauge changes ' + row.changes.join(', '), 'Map ' + GAUGES[ui.feed]].join('. ');
  } else if (ui.screen === 'pause') {
    output.textContent = 'Paused. Press P to return, R to restart or 1 to 5 to start a night.';
  } else if (ui.screen === 'end') {
    const { title, cause, hint } = summarize(ui.report);
    const faults = ui.report.instruments.map((p, i) => GAUGES[i] + ' ' + p.kind).join(', ');
    const note = ui.inspectGauge == null ? hint : diagnosis(ui.report, ui.inspectGauge);
    if (ui.replay) {
      const { channel, balance, change } = replayEvidence(ui.report, ui.cursor, ui.inspectGauge);
      const panel = ui.report.station[ui.cursor];
      output.textContent = ['Replay at ' + ui.cursor / HZ + ' seconds',
        'True level ' + ui.report.trace[ui.cursor].level.toFixed(2),
        (panel.staff ? 'Staff ' : 'Map ' + GAUGES[panel.feed] + ' ') + panel.claim,
        'Flow change ' + balance, GAUGES[channel] + ' change ' + change,
        'Gate openings ' + panel.gates.map(Math.round).join(', '), note].join('. ');
    } else {
      const result = [title, cause, faults, note, ui.report.score + ' points'];
      if (ui.report.status === 'dawn' && ui.scores.every(n => n > 0)) {
        result.push('All five nights safe', 'Best total ' + ui.scores.reduce((a, n) => a + n, 0));
      }
      output.textContent = result.join('. ');
    }
  } else {
    const staff = v.staff ? 'Staff ' + v.staff.value + ' metres. Gauge errors ' + v.staff.errors.join(', ')
      : v.walking ? 'Walking to staff.' : 'Map ' + GAUGES[ui.feed];
    output.textContent = [
      'Night ' + v.id, clockText(Math.ceil(v.duration - v.tick / HZ)) + ' to dawn',
      'A, B and C ' + v.readings.join(', ') + ' metres', 'In ' + v.inflow, 'out ' + v.outflow,
      'Flood clock ' + (v.floodSeconds - v.risk).toFixed(1), 'Gate commands ' + v.commands.join(', '),
      staff,
    ].join('. ');
  }
}

// Transparent native buttons give the drawn controls semantic names, keyboard
// focus and assistive activation without a second set of layout calculations.
function rebuildControls() {
  const { ui, view: v } = game;
  const key = [ui.screen, ui.returnTo, !!ui.log, ui.sound, v.id, v.status].join('/');
  if (key === controlKey) return;
  controlKey = key;
  actions.replaceChildren();
  const add = (label, r, type, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px';
    button.addEventListener('click', event => {
      // Pointer input was dispatched on press so that holds and drags work.
      if (event.detail !== 0) return;
      if (ui.sound) radio.unlock();
      game.press({ type, index });
      paint();
    });
    actions.append(button);
  };
  if (ui.screen === 'pause') {
    add('Return', layout.close, 'pause');
    if (ui.returnTo === 'play') add(ui.log ? 'Field guide' : 'Trace log', layout.tab, 'traces');
    if (ui.log) {
      layout.log.labels.forEach((b, i) => add('Map ' + GAUGES[i] + ' reading', b, 'map', i));
    } else {
      layout.nights.forEach((b, i) => add('Start night ' + (i + 1) + ', ' + LEVELS[i].name, b, 'night', i));
    }
    add('Restart', layout.secondary, 'secondary');
    add(ui.returnTo === 'end' ? 'Report' : ui.returnTo === 'title' ? 'Start' : 'Resume', layout.primary, 'primary');
  } else if (ui.screen === 'end') {
    const won = v.status === 'dawn';
    add(won ? v.id === 5 ? 'Play again' : 'Next night' : 'Retry', layout.primary, 'primary');
    add(won && v.id < 5 ? 'Replay night' : 'Night selection', layout.secondary, 'secondary');
    reviewPlot(layout).labels.forEach((b, i) => add('Inspect ' + GAUGES[i] + ' reading', b, 'inspect', i));
  } else {
    if (ui.screen === 'title') add('Start night one', layout.start, 'primary');
    layout.gates.forEach((g, i) => {
      add('Open gate ' + (i + 1), g.plus, 'plus', i);
      add('Close gate ' + (i + 1), g.minus, 'minus', i);
    });
    add('Staff check', layout.staff, 'staff');
    layout.gauges.forEach((r, i) => add('Show gauge ' + GAUGES[i] + ' on the map', r, 'gauge', i));
    add(ui.sound ? 'Mute sound' : 'Enable sound', layout.sound, 'sound');
    add('Pause and field guide', layout.pause, 'pause');
  }
  say();
}

function paint() {
  if (!layout) return;
  rebuildControls();
  render(c, layout, game.view, game.sim.history, game.ui);
  dirty = false;
}

function frame(now) {
  const dt = Math.max(0, now - last) / 1000;
  last = now;
  const { ui } = game;
  if (!document.hidden) {
    // Background tabs never consume a shift. Also stop on a long system stall.
    if (dt > 2 && ui.screen === 'play') game.pause();
    else game.advance(dt);
    if (lastTick !== game.view.tick) {
      lastTick = game.view.tick;
      if (lastTick % (HZ * 4) === 0) say();
      if (ui.sound && lastTick % 5 === 0) radio.update(true, game.view, ui.screen === 'play');
      dirty = true;
    }
    const animate = ui.motion && (ui.screen === 'play' || ui.screen === 'title'
      || (ui.screen === 'end' && ui.finishAge < 3));
    if (dirty || (animate && now - painted >= 1000 / 30 - 0.1)) {
      paint();
      painted = now;
    }
  }
  requestAnimationFrame(frame);
}

function point(event) {
  const b = root.getBoundingClientRect();
  return [event.clientX - b.left, event.clientY - b.top];
}
root.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointerId !== null || !layout) return;
  event.preventDefault();
  if (game.ui.sound) radio.unlock();
  pointerId = event.pointerId;
  try { root.setPointerCapture?.(pointerId); } catch { /* Window release is also handled. */ }
  game.pointer(layout, ...point(event));
  paint();
});
root.addEventListener('pointermove', event => {
  if ((pointerId !== null && pointerId !== event.pointerId) || !layout) return;
  game.drag(layout, ...point(event));
  const hit = game.ui.hover?.type;
  root.style.cursor = !hit ? 'default' : hit === 'slider' ? (layout.vertical ? 'ns-resize' : 'ew-resize')
    : hit === 'scrub' || hit === 'probe' ? 'crosshair' : 'pointer';
  dirty = true;
});
root.addEventListener('pointerleave', () => {
  game.ui.hover = null;
  dirty = true;
});
function endPointer(event) {
  if (event.pointerId !== pointerId) return;
  pointerId = null;
  game.release();
  if (event.pointerType === 'touch') game.ui.hover = null;
  dirty = true;
}
root.addEventListener('lostpointercapture', endPointer);
for (const name of ['pointerup', 'pointercancel']) {
  root.addEventListener(name, endPointer);
  window.addEventListener(name, endPointer);
}
root.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const key = event.key.toLowerCase();
  if (event.target.tagName === 'BUTTON' && (key === ' ' || key === 'enter')) return;
  if (key.length !== 1 && !['enter', 'escape', 'arrowup', 'arrowdown', 'arrowleft',
    'arrowright', 'home', 'end'].includes(key)) return;
  event.preventDefault();
  if (event.repeat && !['arrowleft', 'arrowright'].includes(key)) return;
  if (game.ui.sound) radio.unlock();
  game.key(key);
  if (game.ui.log || game.ui.screen === 'end') say();
  paint();
});
window.addEventListener('keyup', event => {
  if (game.keyHeld === event.key.toLowerCase()) {
    game.release();
    dirty = true;
  }
});
function suspend() {
  game.release();
  pointerId = null;
  if (game.ui.screen === 'play') game.pause();
  dirty = true;
}
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
  last = performance.now();
});
window.addEventListener('resize', resize);
if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
resize();
requestAnimationFrame(frame);
