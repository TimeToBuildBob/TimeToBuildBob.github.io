import {
  AREA, CHECKS, CREST, DRIVE, HZ, LEVELS, RIVER_LIMIT, STAFF_VIEW, STEP, WALK,
  randomAt, storm,
} from './levels.js';
import { changesAt, COMPARE } from './evidence.js';

export const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const round = (x, places = 100) => (Math.round(x * places) + 0) / places;

// One fully open gate at the current head.
export function discharge(metres) {
  return 96 * Math.sqrt(Math.max(0, metres - 4) / (CREST - 4));
}

export function instrument(profile, tick, truth, seed) {
  const value = truth[tick];
  switch (profile.kind) {
    case 'lag': return truth[Math.max(0, tick - profile.seconds * HZ)];
    case 'stuck': return truth[Math.min(tick, profile.at * HZ)];
    case 'drift': return value + profile.rate * tick / HZ;
    case 'noisy': return value + profile.amplitude * (2 * randomAt(seed, Math.floor(tick / 4)) - 1);
    case 'offset': return value + profile.amount;
    case 'honest': return value;
    default: throw new Error('Unknown instrument');
  }
}

// A flow meter can misread its own flow. The village alarm downstream is
// wired to the river itself, so it never shares a meter's error.
export function meter(profile, value, tick) {
  if (!profile || profile.kind === 'honest' || tick < (profile.at || 0) * HZ) return value;
  switch (profile.kind) {
    case 'scale': return value * profile.factor;
    case 'offset': return Math.max(0, value + profile.amount);
    default: throw new Error('Unknown meter');
  }
}

// Upgrades bought between nights. None of them is needed to win.
export const BASE = { checks: CHECKS, walk: WALK, drive: DRIVE, view: STAFF_VIEW };

export function createSim(night = LEVELS[0], options = {}) {
  const o = { ...BASE, ...options };
  const s = {
    night, options: o, tick: 0, status: 'running', volume: night.initial * AREA,
    truth: [night.initial], readings: [], history: [],
    trueInflow: storm(night, 0), trueOutflow: discharge(night.initial) * 0.9,
    inflow: 0, outflow: 0,
    // gates: the real openings. shown: what each position indicator reports.
    gates: [30, 30, 30], shown: [30, 30, 30], commands: [30, 30, 30],
    risk: 0, damage: 0, checks: o.checks, checkAt: -1, staff: null,
    meterTotal: 0, meterLog: [0], balance: 0,
  };
  meters(s);
  sample(s);
  return s;
}

export function setGate(s, index, percent) {
  if (s.status !== 'running' || s.checkAt >= 0 || !Number.isInteger(index)
    || index < 0 || index >= 3 || !Number.isFinite(percent)) return false;
  const value = clamp(Math.round(percent / STEP) * STEP, 0, 100);
  if (s.commands[index] === value) return false;
  s.commands[index] = value;
  return true;
}

export function staffCheck(s) {
  if (s.status !== 'running' || !s.checks || s.checkAt >= 0 || s.staff) return false;
  s.checkAt = s.tick + Math.round(s.options.walk * HZ);
  s.checks--;
  return true;
}

function meters(s) {
  const m = s.night.meters || {};
  s.inflow = meter(m.inflow, s.trueInflow, s.tick);
  s.outflow = meter(m.outflow, s.trueOutflow, s.tick);
}

// The public meter integral is made from the *displayed* flow readings.
// It gives a change over time, never an absolute height.
function sample(s) {
  const { tick, night } = s;
  s.readings = night.gauges.map((profile, i) =>
    round(instrument(profile, tick, s.truth, night.seed + i * 31)));
  const inflow = round(s.inflow, 10), outflow = round(s.outflow, 10);
  if (tick) {
    s.meterTotal += (inflow - outflow) / HZ / AREA;
    s.meterLog.push(s.meterTotal);
    s.balance = round(s.meterTotal - s.meterLog[Math.max(0, tick - COMPARE * HZ)]);
  }
  s.history.push({
    tick, readings: s.readings, inflow, outflow, balance: s.balance, risk: round(s.risk),
    staff: s.staff?.tick === tick ? s.staff.value : null,
  });
  // Report-only truth, kept out of the panel history that pilots can read.
  (s.hidden ||= []).push({ inflow: s.trueInflow, outflow: s.trueOutflow, gates: s.gates.slice() });
}

// The only live information passed to either the renderer or a pilot.
// No storm schedule, fault profiles, private reservoir state or future samples.
export function observe(s) {
  const { night, tick } = s;
  return {
    id: night.id, name: night.name, duration: night.duration, floodSeconds: night.floodSeconds,
    tick, status: s.status, readings: s.readings.slice(),
    changes: changesAt(s.history, tick),
    inflow: round(s.inflow, 10), outflow: round(s.outflow, 10),
    // The alarm is wired to the threshold, even if a small excess would
    // still print as 110.0 on a one-decimal meter.
    overLimit: s.trueOutflow > RIVER_LIMIT,
    gates: s.shown.map(g => round(g, 10)), commands: s.commands.slice(),
    risk: round(s.risk), damage: Math.round(s.damage), checks: s.checks,
    walking: s.checkAt < 0 ? 0 : (s.checkAt - tick) / HZ,
    staff: s.staff && {
      ...s.staff,
      errors: s.history[s.staff.tick].readings.map(n => round(n - s.staff.value)),
    },
    balance: s.balance, walkTime: s.options.walk, drive: s.options.drive, maxChecks: s.options.checks,
  };
}

export function step(s) {
  if (s.status !== 'running') return s;
  const { night } = s;
  s.tick++;
  const drive = s.options.drive / HZ;
  for (let i = 0; i < 3; i++) {
    // The indicator follows its motor's commanded travel. A seized or slipping
    // gate leaf does not, and nothing on the panel says so directly.
    s.shown[i] += clamp(s.commands[i] - s.shown[i], -drive, drive);
    const fault = night.gateFaults?.[i];
    if (fault?.kind === 'stuck' && s.tick >= fault.at * HZ) continue;
    const speed = fault?.kind === 'slow' ? drive * fault.factor : drive;
    s.gates[i] += clamp(s.commands[i] - s.gates[i], -speed, speed);
  }
  s.trueInflow = storm(night, s.tick / HZ);
  const gateSum = s.gates[0] + s.gates[1] + s.gates[2];
  s.trueOutflow = Math.min(s.volume * HZ + s.trueInflow, gateSum * discharge(s.volume / AREA) / 100);
  s.volume += (s.trueInflow - s.trueOutflow) / HZ;
  const level = s.volume / AREA;
  s.truth.push(level);
  meters(s);

  if (s.trueOutflow > RIVER_LIMIT) {
    s.risk = Math.min(night.floodSeconds, s.risk + 1 / HZ);
    s.damage += (1 + (s.trueOutflow - RIVER_LIMIT) * 0.15) / HZ;
  } else {
    s.risk = Math.max(0, s.risk - 0.5 / HZ);
  }
  if (s.tick === s.checkAt) {
    s.staff = { tick: s.tick, value: round(level) };
    s.checkAt = -1;
  }
  if (s.staff && s.tick >= s.staff.tick + s.options.view * HZ) s.staff = null;

  if (level > CREST) s.status = 'overtop';
  else if (s.risk + 1e-8 >= night.floodSeconds) s.status = 'flood';
  else if (s.tick >= night.duration * HZ) s.status = 'dawn';
  sample(s);
  return s;
}

export function report(s) {
  if (s.status === 'running') return null;
  const trace = s.history.map(h => ({ ...h, level: s.truth[h.tick], real: s.hidden[h.tick] }));
  const instruments = s.night.gauges.map((profile, i) => {
    let peak = 0, peakIndex = 0;
    for (let j = 0; j < trace.length; j++) {
      const error = trace[j].readings[i] - trace[j].level;
      if (Math.abs(error) > Math.abs(peak)) {
        peak = error;
        peakIndex = j;
      }
    }
    // The freeze time on a stuck gauge is part of its calibration, in seconds.
    // Keep it separate from the position of its worst miss, in ticks.
    return { ...profile, peak: round(peak), peakIndex };
  });
  const won = s.status === 'dawn';
  const peak = Math.max(...s.truth);
  return {
    status: s.status, trace, instruments, peak, peakIndex: s.truth.indexOf(peak),
    floodSeconds: s.night.floodSeconds,
    peakFlow: Math.max(...trace.map(h => h.real.outflow)),
    meters: s.night.meters || {}, gateFaults: s.night.gateFaults || [],
    score: won ? Math.max(0, 1000 + s.checks * 100 - Math.round(s.damage)) : 0,
  };
}
