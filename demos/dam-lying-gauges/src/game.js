import { HZ, kit, LEVELS, STEP, UPGRADES } from './levels.js';
import { createSim, observe, report, setGate, staffCheck, step } from './sim.js';
import { contains, hitControl, sliderValue } from './layout.js';
import { traceLog, URGENT } from './evidence.js';
import { reveal, reviewPlot, scrubIndex, summarize } from './review.js';

// Real panel readings from a short example run. The first input starts a
// fresh copy of the night, so the operator always gets the full shift.
function preview(night) {
  const s = createSim(night);
  while (s.tick < 300) {
    if (s.tick === 120) setGate(s, 0, 80);
    if (s.tick === 140) setGate(s, 1, 80);
    if (s.tick === 160) setGate(s, 0, 30);
    if (s.tick === 190) setGate(s, 1, 30);
    step(s);
  }
  return s;
}

export class Game {
  constructor({
    sound = false, volume = 0.7, motion = true, scores = [], owned = [], spent = 0, notify = () => {},
  } = {}) {
    this.notify = notify;
    const ids = UPGRADES.map(u => u.id);
    this.ui = {
      screen: 'title', returnTo: 'title', gate: 0, feed: 0,
      muted: [false, false, false], sound, motion,
      volume: Number.isFinite(volume) ? Math.max(0, Math.min(1, Math.round(volume * 10) / 10)) : 0.7,
      scores: LEVELS.map((_, i) => Number.isFinite(scores[i]) && scores[i] > 0 ? scores[i] : 0),
      owned: [...new Set(Array.isArray(owned) ? owned.filter(id => ids.includes(id)) : [])],
      spent: Number.isFinite(spent) && spent > 0 ? spent : 0,
      seconds: 1, cursor: null, report: null, log: null, hover: null, pressed: null, message: '',
    };
    // The title previews, and its button starts, the first night not yet safe.
    this.sim = preview(LEVELS[this.resume() - 1]);
    this.view = observe(this.sim);
    this.fraction = 0;
    this.release();
  }

  resume() {
    const open = this.ui.scores.findIndex(n => !(n > 0));
    return open < 0 ? 1 : open + 1;
  }

  // Later nights open once the one before has reached dawn.
  unlocked(id) {
    return id === 1 || this.ui.scores[id - 2] > 0;
  }

  bank() {
    return Math.max(0, this.ui.scores.reduce((a, n) => a + n, 0) - this.ui.spent);
  }

  // The chooser and number keys only offer nights that are open.
  choose(id) {
    if (this.unlocked(id)) return this.start(id);
    this.ui.message = 'NIGHT ' + String(id).padStart(2, '0') + ' OPENS AFTER NIGHT ' + String(id - 1).padStart(2, '0');
    this.notify('locked');
  }

  start(id = this.view.id) {
    this.release();
    this.sim = createSim(LEVELS[id - 1], kit(this.ui.owned));
    this.view = observe(this.sim);
    this.fraction = 0;
    Object.assign(this.ui, {
      gate: 0, feed: 0, muted: [false, false, false], screen: 'play',
      report: null, hover: null, cursor: null, inspectGauge: null, seconds: 1, message: '',
      finishAge: 0, newBest: false, log: null, replay: false, usedLog: false, bought: null,
    });
    this.station = [];
    this.nextChime = 0;
    this.recordPanel();
    this.notify('start');
  }

  // Keep the operator's side of the story separate from the hydraulic
  // record. A changed order or feed replaces the snapshot for this tick.
  recordPanel() {
    const { tick, readings, gates, commands, walking, staff } = this.view;
    const feed = this.ui.feed;
    this.station[tick] = {
      feed, claim: staff ? staff.value : readings[feed], staff: !!staff,
      gates, commands, walking,
    };
  }

  seek(index, gauge = null) {
    const { ui } = this;
    const last = ui.report.trace.length - 1;
    ui.cursor = Math.max(0, Math.min(last, index));
    ui.inspectGauge = gauge;
    ui.replay = ui.cursor < last;
  }

  pause() {
    this.release();
    const ui = this.ui;
    ui.log = null;
    if (ui.screen === 'pause') ui.screen = ui.returnTo;
    else {
      ui.returnTo = ui.screen;
      ui.screen = 'pause';
    }
    ui.hover = null;
    this.notify('pause');
  }

  traces() {
    const { ui } = this;
    if (ui.screen === 'play') this.pause();
    if (ui.screen !== 'pause' || ui.returnTo !== 'play') return;
    this.release();
    ui.log = ui.log ? null : traceLog(this.sim.history);
    if (ui.log) ui.usedLog = true;
    ui.probe = (ui.log?.length ?? 1) - 1;
    ui.hover = null;
    this.notify('select');
  }

  tell(text) {
    this.ui.message = text;
    this.messageUntil = this.view.tick + 2.4 * HZ;
  }

  // Between nights: spend banked points on one upgrade, or keep them. start()
  // clears `bought`, so leaving for the report and coming back is still one break.
  camp() {
    this.release();
    Object.assign(this.ui, { screen: 'camp', next: this.view.id + 1, message: '' });
    this.notify('select');
  }

  buy(index) {
    const { ui } = this, u = UPGRADES[index];
    if (!u || ui.screen !== 'camp') return;
    if (ui.owned.includes(u.id)) ui.message = u.name.toUpperCase() + ' ALREADY FITTED';
    else if (ui.bought) ui.message = 'ONE UPGRADE PER BREAK';
    else if (u.cost > this.bank()) ui.message = 'NEEDS ' + u.cost + ' POINTS';
    else {
      ui.owned.push(u.id);
      ui.spent += u.cost;
      ui.bought = u.id;
      ui.message = u.name.toUpperCase() + ' FITTED';
      return this.notify('buy');
    }
    this.notify('locked');
  }

  setVolume(volume) {
    const { ui } = this;
    ui.volume = Math.max(0, Math.min(1, Math.round(volume * 10) / 10));
    ui.sound = ui.volume > 0;
    this.notify('sound');
  }

  pick(i, mute = false) {
    const { ui } = this;
    if (mute) {
      if (!ui.muted[i] && ui.muted.filter(Boolean).length === 2) {
        this.tell('KEEP ONE GAUGE ACTIVE');
        return;
      }
      ui.muted[i] = !ui.muted[i];
      if (ui.muted[ui.feed]) ui.feed = ui.muted.indexOf(false);
      this.tell('GAUGE ' + 'ABC'[i] + (ui.muted[i] ? ' MUTED' : ' RESTORED'));
    } else {
      ui.feed = i;
      ui.muted[i] = false;
      this.tell('MAP FOLLOWS GAUGE ' + 'ABC'[i]);
    }
    this.recordPanel();
    this.notify('select');
  }

  order(i, target) {
    this.ui.gate = i;
    if (!setGate(this.sim, i, target)) return;
    this.view = observe(this.sim);
    this.recordPanel();
    this.notify('motor');
  }

  press(action) {
    if (!action) return;
    const { type, index } = action, { ui } = this;
    if (type === 'sound') {
      ui.sound = !ui.sound;
      if (ui.sound && !ui.volume) ui.volume = 0.5;
      this.notify('sound');
      return;
    }
    if (type === 'louder' || type === 'quieter') {
      return this.setVolume((ui.sound ? ui.volume : 0) + (type === 'louder' ? 0.1 : -0.1));
    }
    if (type === 'buy') return this.buy(index);
    if (ui.screen === 'camp') {
      if (type === 'primary') return this.start(ui.next);
      if (type === 'secondary') {
        ui.screen = 'end';
        return this.notify('select');
      }
      return;
    }
    if (type === 'pause') return this.pause();
    if (type === 'traces') return this.traces();
    if (type === 'map' && ui.log) return this.pick(index);
    if (type === 'restart') return this.start();
    if (type === 'night') return this.choose(index + 1);
    if (type === 'inspect' && ui.screen === 'end') {
      const profile = ui.report.instruments[index];
      this.seek(profile.kind === 'honest' ? ui.report.peakIndex : profile.peakIndex, index);
      return this.notify('select');
    }
    if (type === 'primary') {
      if (ui.screen === 'pause' && ui.returnTo !== 'title') return this.pause();
      if (ui.screen === 'end' && this.view.status === 'dawn') {
        return this.view.id < LEVELS.length ? this.camp() : this.start(1);
      }
      return this.start();
    }
    if (type === 'secondary') {
      if (ui.screen === 'pause' || (this.view.status === 'dawn' && this.view.id < LEVELS.length)) {
        return this.start();
      }
      return this.pause();
    }
    if (ui.screen === 'title') {
      this.start();
      // Like Space on the title, Staff Check only starts the night: acting on
      // it would spend a check and lock gate orders at t=0.
      if (type === 'staff') return;
    }
    if (ui.screen !== 'play') return;
    if (type === 'staff') {
      if (staffCheck(this.sim)) {
        this.release();
        this.view = observe(this.sim);
        this.recordPanel();
        this.notify('walk');
      } else if (!this.view.checks) this.tell('NO STAFF CHECKS LEFT');
    } else if (type === 'plus' || type === 'minus') {
      this.order(index, this.view.commands[index] + STEP * (type === 'plus' ? 1 : -1));
    } else if (type === 'panel') {
      ui.gate = index;
      this.notify('select');
    } else if (type === 'gauge') this.pick(index);
    else if (type === 'mute') this.pick(index, true);
  }

  hit(l, x, y) {
    const { screen } = this.ui;
    if ((screen === 'pause' && !this.ui.log) || screen === 'camp') {
      const volume = screen === 'camp' ? l.campVolume : l.volume;
      if (contains(volume.minus, x, y)) return { type: 'quieter' };
      if (contains(volume.plus, x, y)) return { type: 'louder' };
    }
    if (screen === 'camp') {
      if (contains(l.primary, x, y)) return { type: 'primary' };
      if (contains(l.secondary, x, y)) return { type: 'secondary' };
      const index = l.perks.findIndex(r => contains(r, x, y));
      return index >= 0 ? { type: 'buy', index } : null;
    }
    if (screen === 'pause' || screen === 'end') {
      if (contains(l.primary, x, y)) return { type: 'primary' };
      if (contains(l.secondary, x, y)) return { type: 'secondary' };
      if (screen === 'pause') {
        if (contains(l.close, x, y)) return { type: 'pause' };
        if (this.ui.returnTo === 'play' && contains(l.tab, x, y)) return { type: 'traces' };
        if (this.ui.log) {
          const index = l.log.labels.findIndex(r => contains(r, x, y));
          if (index >= 0) return { type: 'map', index };
          if (contains(l.log.charts, x, y) || contains(l.log.seek, x, y)) return { type: 'probe' };
          return null;
        }
        const index = l.nights.findIndex(r => contains(r, x, y));
        if (index >= 0) return { type: 'night', index };
        return null;
      }
      if (contains(l.plot, x, y)) {
        const index = reviewPlot(l).labels.findIndex(r => contains(r, x, y));
        return index < 0 ? { type: 'scrub' } : { type: 'inspect', index };
      }
      return null;
    }
    return hitControl(l, x, y) ?? (screen === 'title' ? { type: 'primary' } : null);
  }

  pointer(l, x, y) {
    const action = this.hit(l, x, y);
    if (!action) return;
    this.release();
    if (this.view.walking && ['slider', 'plus', 'minus'].includes(action.type)) return;
    if (action.type === 'gauge') {
      action.priorFeed = this.ui.feed;
      action.wasMuted = this.ui.muted[action.index];
    }
    this.press(action);
    if (['slider', 'scrub', 'probe', 'plus', 'minus', 'gauge'].includes(action.type)) {
      this.ui.pressed = action;
      if (action.type === 'gauge') this.repeatIn = 0.57;
      this.drag(l, x, y);
    }
  }

  drag(l, x, y) {
    const action = this.ui.pressed;
    this.ui.hover = this.hit(l, x, y);
    if (action?.type === 'slider') {
      this.order(action.index, sliderValue(l, action.index, x, y));
    } else if (action?.type === 'scrub') {
      this.seek(scrubIndex(l, this.ui.report, x));
    } else if (action?.type === 'probe') {
      const { graph } = l.log;
      const u = Math.max(0, Math.min(1, (x - graph.x) / graph.w));
      this.ui.probe = Math.round(u * (this.ui.log.length - 1));
    } else if (action && !this.keyHeld) {
      // Sliding off a button cancels auto-repeat. Allow a little finger drift.
      const b = action.type === 'gauge' ? l.gauges[action.index] : l.gates[action.index][action.type];
      if (x < b.x - 6 || y < b.y - 6 || x > b.x + b.w + 6 || y > b.y + b.h + 6) this.release();
    }
  }

  release() {
    this.ui.pressed = null;
    this.keyHeld = null;
    this.repeatIn = 0.37;
  }

  key(key) {
    const { ui } = this;
    if (key === 'm') return this.press({ type: 'sound' });
    if (key === '-' || key === '_' || key === '[') return this.press({ type: 'quieter' });
    if (key === '=' || key === '+' || key === ']') return this.press({ type: 'louder' });
    if (ui.screen === 'camp') {
      if (/^[1-4]$/.test(key)) return this.buy(+key - 1);
      if (key === 'enter' || key === ' ') return this.press({ type: 'primary' });
      if (key === 'escape' || key === 'backspace') return this.press({ type: 'secondary' });
      return;
    }
    if (key === 'p' || key === 'escape') return this.pause();
    if (key === 'r') return this.start(this.view.id);
    if (key === 't' && (ui.screen === 'play' || ui.screen === 'pause')) {
      return ui.log ? this.pause() : this.traces();
    }
    if (ui.screen === 'pause') {
      if (ui.log) {
        if (/^[abc]$/.test(key)) return this.pick('abc'.indexOf(key));
        if (key === 'd') return this.pick(ui.feed, true);
        if (key === 'arrowleft') ui.probe = Math.max(0, ui.probe - HZ);
        if (key === 'arrowright') ui.probe = Math.min(ui.log.length - 1, ui.probe + HZ);
        if (key === 'home') ui.probe = 0;
        if (key === 'end') ui.probe = ui.log.length - 1;
        if (key === 'enter' || key === ' ') return this.pause();
        return;
      }
      if (/^[0-9]$/.test(key)) return this.choose(+key || 10);
      if (key === 'enter' || key === ' ') return this.press({ type: 'primary' });
      return;
    }
    if (ui.screen === 'end') {
      if (key === 'enter') return this.press({ type: 'primary' });
      if (/^[abc]$/.test(key)) return this.press({ type: 'inspect', index: 'abc'.indexOf(key) });
      if (key === 'arrowleft' || key === 'arrowright') {
        this.seek(ui.cursor + (key === 'arrowright' ? 1 : -1));
      }
      if (key === 'home') this.seek(0);
      if (key === 'end') this.seek(ui.report.trace.length - 1);
      return;
    }
    if (ui.screen === 'title') {
      this.start();
      if (key === ' ' || key === 'enter') return;
    }
    if (/^[1-3]$/.test(key)) {
      this.release();
      this.press({ type: 'panel', index: +key - 1 });
    } else if (['arrowup', 'arrowdown', 'w', 's'].includes(key)) {
      this.release();
      if (this.view.walking) return;
      this.keyHeld = key;
      ui.pressed = { type: key === 'arrowup' || key === 'w' ? 'plus' : 'minus', index: ui.gate };
      this.press(ui.pressed);
    } else if (key === ' ') this.press({ type: 'staff' });
    else if (key === 'd') this.pick(ui.hover?.type === 'gauge' ? ui.hover.index : ui.feed, true);
    else if (/^[abc]$/.test(key)) this.pick('abc'.indexOf(key));
  }

  advance(seconds) {
    const { ui } = this;
    if (ui.screen === 'title' || ui.screen === 'play') ui.seconds += seconds;
    if (ui.screen === 'end' && ui.motion) ui.finishAge = Math.min(3, ui.finishAge + seconds);
    if (ui.screen !== 'play') return;
    const action = ui.pressed;
    if (action && ['gauge', 'plus', 'minus'].includes(action.type)) {
      // Interleave repeats with hydraulic ticks, even on a missed frame.
      while (seconds + 1e-8 >= this.repeatIn) {
        const dt = this.repeatIn;
        this.simulate(dt);
        seconds = Math.max(0, seconds - dt);
        if (ui.screen !== 'play') return;
        if (action.type === 'gauge') {
          if (!ui.muted[action.priorFeed]) ui.feed = action.priorFeed;
          ui.muted[action.index] = action.wasMuted;
          this.pick(action.index, true);
          this.release();
          return this.simulate(seconds);
        }
        this.press(action);
        this.repeatIn = 0.16;
      }
      this.repeatIn -= seconds;
    }
    this.simulate(seconds);
  }

  simulate(seconds) {
    const { ui } = this;
    this.fraction += seconds * HZ;
    while (this.fraction + 1e-8 >= 1 && ui.screen === 'play') {
      this.fraction--;
      const last = this.view;
      step(this.sim);
      this.view = observe(this.sim);
      this.recordPanel();
      const v = this.view;
      if (v.tick >= this.messageUntil) ui.message = '';
      if (v.staff && !last.staff) this.notify('reading');
      if (v.overLimit && !last.overLimit) this.notify('river');
      // An ascending tone follows the connected gauge, including its faults.
      // Debounce large noisy jumps and give downstream warnings precedence.
      if (v.status === 'running' && !v.staff && !v.walking && !v.overLimit &&
          v.tick >= this.nextChime && v.readings[ui.feed] >= URGENT && last.readings[ui.feed] < URGENT) {
        this.nextChime = v.tick + 8 * HZ;
        this.notify('crest');
      }
      if (v.risk >= v.floodSeconds - 5 && Math.floor(v.risk) > Math.floor(last.risk)) this.notify('alarm');
      if (v.status !== 'running') {
        this.release();
        ui.screen = 'end';
        ui.report = report(this.sim);
        ui.report.station = this.station;
        ui.report.reveal = reveal(ui.report);
        ui.cursor = summarize(ui.report).inspect;
        ui.newBest = v.status === 'dawn' && ui.report.score > ui.scores[v.id - 1];
        if (ui.newBest) ui.scores[v.id - 1] = ui.report.score;
        this.notify(v.status);
      }
    }
  }
}
