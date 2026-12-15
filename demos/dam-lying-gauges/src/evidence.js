import { AREA, CREST, HZ } from './levels.js';

export const SPAN = 30;
export const COMPARE = 10;
export const HIGH = 8.4;
export const URGENT = 9.4;

export const earliest = tick => Math.max(0, tick - SPAN * HZ);

export function changesAt(history, tick) {
  const before = history[Math.max(0, tick - COMPARE * HZ)].readings;
  return history[tick].readings.map((n, i) => (Math.round((n - before[i]) * 100) + 0) / 100);
}

// Archive only the indications a player can read at the panel. In particular,
// a staff reading is not available here, even if it is in the event history.
export function traceLog(history) {
  const start = earliest(history.length - 1);
  return history.slice(start).map(({ tick, readings, inflow, outflow, balance }) => {
    return { tick, readings: readings.slice(), inflow, outflow, balance, changes: changesAt(history, tick) };
  });
}

// Keep a common scale across rows. Muting a wild trace gives the others
// their resolution back. A staff check briefly needs every comparison pin.
export function levelRange(channels, muted, staff) {
  let low = 5.7, high = CREST + 0.25;
  for (const [i, channel] of channels.entries()) {
    if (muted[i] && !staff) continue;
    low = Math.min(low, ...channel.measured);
    high = Math.max(high, ...channel.measured);
  }
  if (staff) {
    low = Math.min(low, staff.value);
    high = Math.max(high, staff.value);
  }
  return {
    base: Math.floor(low * 2) / 2 - 0.22,
    ceiling: Math.ceil(high * 2) / 2 + 0.1,
  };
}

export function changeRange(log, muted) {
  let low = -0.15, high = 0.15;
  for (const { changes, balance } of log) {
    low = Math.min(low, balance);
    high = Math.max(high, balance);
    for (let i = 0; i < changes.length; i++) {
      if (muted[i]) continue;
      low = Math.min(low, changes[i]);
      high = Math.max(high, changes[i]);
    }
  }
  return { low: low - 0.1, high: high + 0.1 };
}

// A strip chart has no absolute reference. Start each comparison at that
// instrument's own claim ten seconds ago, then integrate only the displayed
// inflow and outflow samples. A false starting height stays false.
export function stripData(history) {
  const count = Math.min(history.length, SPAN * HZ + 1);
  const samples = history.slice(-count);
  const start = Math.max(0, count - 1 - COMPARE * HZ);
  const times = samples.map((_, i) => 1 - (count - 1 - i) / (SPAN * HZ));
  const motion = [0];
  for (let i = start + 1; i < count; i++) {
    const { inflow, outflow } = samples[i];
    motion.push(motion.at(-1) + (inflow - outflow) / (AREA * HZ));
  }
  const channels = samples[start].readings.map((anchor, i) => ({
    measured: samples.map(s => s.readings[i]),
    expected: motion.map(change => anchor + change),
  }));
  return { samples, times, start, channels };
}
