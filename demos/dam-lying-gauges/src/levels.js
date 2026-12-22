// One game second is ten fixed hydraulic steps. All flow rates are in m³/s.
export const HZ = 10;
export const AREA = 360;            // m², constant cross-section
export const CREST = 10;            // m
export const RIVER_LIMIT = 110;     // m³/s
export const STEP = 10;             // percentage points per command
export const DRIVE = 3.5;           // percentage points per second, per gate
export const WALK = 4;
export const STAFF_VIEW = 3;
export const CHECKS = 3;
export const GAUGES = ['Tower', 'Pier', 'Float'];
// Bought between nights with banked points. One per break. Every night is
// winnable without them; they buy time and margin, never information.
export const UPGRADES = [
  { id: 'visit', name: 'Extra staff visit', brief: '4 checks a night', cost: 600, options: { checks: CHECKS + 1 } },
  { id: 'path', name: 'Lit staff path', brief: 'Walk in 2.5 s', cost: 700, options: { walk: 2.5 } },
  { id: 'lamp', name: 'Staff lamp', brief: 'Reading stays 6 s', cost: 500, options: { view: 6 } },
  { id: 'motors', name: 'Strong motors', brief: '10% in 2.4 s', cost: 900, options: { drive: 4.2 } },
];
export const kit = owned => Object.assign({}, ...UPGRADES.filter(u => owned.includes(u.id)).map(u => u.options));
// The storm clears during the last 24 seconds of the shift.
export const daylight = secondsLeft => Math.max(0, Math.min(1, (24 - secondsLeft) / 24));

const honest = { kind: 'honest' };
const lag = seconds => ({ kind: 'lag', seconds });
const stuck = at => ({ kind: 'stuck', at });
const drift = rate => ({ kind: 'drift', rate });
const noisy = amplitude => ({ kind: 'noisy', amplitude });
const offset = amount => ({ kind: 'offset', amount });
// Flow meters and gate leaves for nights 6 to 10.
const scale = (factor, at = 0) => ({ kind: 'scale', factor, at });
const seized = at => ({ kind: 'stuck', at });

// Knots describe the broad front. Each seeded pulse adds a local surge on
// top of it. The same night always has the same weather and instrument faults.
export const LEVELS = [
  {
    id: 1, name: 'First rain', seed: 1712, duration: 180, initial: 6.25, floodSeconds: 13,
    gauges: [lag(15), honest, honest],
    front: [[0, 57], [28, 93], [58, 102], [93, 42], [128, 105], [160, 82], [180, 39]],
    pulses: [[12, 12, 59], [55, 13, 40], [83, 15, 44], [128, 16, 69], [152, 8, 39]],
  },
  {
    id: 2, name: 'Dead line', seed: 458, duration: 195, initial: 6.4, floodSeconds: 18,
    gauges: [honest, honest, stuck(10)],
    front: [[0, 62], [44, 87], [70, 65], [121, 106], [164, 87], [195, 48]],
    pulses: [[13, 13, 66], [38, 15, 67], [80, 14, 64], [120, 14, 57], [155, 16, 62]],
  },
  {
    // The high middle front tests accumulated head even between downpours.
    id: 3, name: 'Crosswind', seed: 9621, duration: 210, initial: 6.55, floodSeconds: 22,
    gauges: [drift(-0.027), honest, honest],
    front: [[0, 60], [42, 97], [68, 100], [84, 109], [98, 104], [122, 103], [154, 103], [173, 98], [210, 47]],
    pulses: [[13, 12, 64], [47, 15, 50], [80, 9, 9], [100, 14, 16], [127, 10, 9], [147, 15, 11], [173, 14, 65]],
  },
  {
    id: 4, name: 'White noise', seed: 4478, duration: 225, initial: 6.7, floodSeconds: 30,
    gauges: [honest, noisy(3.2), honest],
    front: [[0, 61], [47, 99], [88, 65], [120, 109], [160, 87], [190, 100], [225, 47]],
    pulses: [[15, 13, 78], [43, 13, 62], [81, 11, 62], [110, 17, 68], [146, 11, 76], [183, 12, 47], [207, 11, 79]],
  },
  {
    // Close-spaced peaks and little time above the downstream limit make
    // spending the village allowance on every downpour unsustainable.
    id: 5, name: 'Blackwater', seed: 5750, duration: 240, initial: 6.8, floodSeconds: 13,
    gauges: [drift(-0.022), lag(11), honest],
    front: [[0, 62], [39, 90], [82, 98], [123, 98], [162, 89], [194, 88], [218, 91], [240, 40]],
    pulses: [[12, 12, 65], [42, 14, 66], [76, 11, 53], [105, 12, 35], [131, 12, 47], [161, 11, 57], [193, 14, 58], [217, 10, 38]],
  },
  // From night 6 the lies attack the evidence itself: the flow meters, the
  // gate indicators and the idea that agreeing gauges must be right.
  {
    id: 6, name: 'Proud meter', seed: 3307, duration: 195, initial: 6.4, floodSeconds: 18,
    gauges: [honest, honest, honest],
    meters: { outflow: scale(1.24) },
    front: [[0, 60], [40, 92], [72, 70], [118, 104], [160, 86], [195, 46]],
    pulses: [[14, 13, 64], [40, 14, 60], [82, 13, 58], [118, 15, 60], [154, 14, 58]],
  },
  {
    id: 7, name: 'Seized leaf', seed: 8123, duration: 210, initial: 6.5, floodSeconds: 20,
    gauges: [honest, honest, honest],
    gateFaults: [null, seized(24), null],
    front: [[0, 61], [44, 94], [76, 72], [120, 105], [164, 90], [210, 46]],
    pulses: [[14, 12, 62], [44, 14, 64], [84, 13, 60], [122, 15, 62], [160, 14, 60], [190, 11, 52]],
  },
  {
    id: 8, name: 'Twin floats', seed: 2741, duration: 210, initial: 6.5, floodSeconds: 20,
    gauges: [drift(-0.024), drift(-0.025), honest],
    front: [[0, 60], [42, 95], [74, 70], [118, 104], [160, 90], [210, 46]],
    pulses: [[13, 12, 62], [42, 14, 64], [82, 13, 60], [120, 15, 62], [158, 14, 58], [188, 11, 50]],
  },
  {
    id: 9, name: 'Short count', seed: 6619, duration: 225, initial: 6.6, floodSeconds: 22,
    gauges: [lag(20), honest, honest],
    meters: { inflow: scale(0.8) },
    front: [[0, 61], [46, 96], [84, 68], [122, 106], [164, 88], [194, 98], [225, 46]],
    pulses: [[14, 12, 64], [44, 13, 62], [84, 12, 60], [116, 15, 64], [150, 12, 66], [186, 12, 50], [208, 10, 60]],
  },
  {
    id: 10, name: 'The long night', seed: 9049, duration: 240, initial: 6.7, floodSeconds: 20,
    gauges: [offset(-1.4), offset(-1.4), honest],
    meters: { outflow: scale(1.2) },
    front: [[0, 60], [40, 92], [80, 90], [122, 94], [162, 88], [196, 90], [218, 92], [240, 42]],
    pulses: [[13, 12, 60], [42, 14, 58], [78, 11, 48], [106, 12, 36], [132, 12, 46], [160, 11, 50], [192, 14, 52], [216, 10, 38]],
  },
];

// A stateless integer hash keeps weather, jitter and visuals independent.
export function randomAt(seed, index) {
  let n = (seed + Math.imul(index + 1, 0x9e3779b9)) | 0;
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

export function storm(level, seconds) {
  const { front, pulses, seed } = level;
  const t = Math.max(0, Math.min(level.duration, seconds));
  let i = 1;
  while (i < front.length - 1 && t > front[i][0]) i++;
  const [a, low] = front[i - 1], [b, high] = front[i];
  const u = (t - a) / (b - a);
  let flow = low + (high - low) * u * u * (3 - 2 * u);
  for (let j = 0; j < pulses.length; j++) {
    const [center, width, gain] = pulses[j];
    const distance = Math.abs(t - center + 4 * randomAt(seed, j * 2) - 2);
    if (distance < width) {
      const strength = gain * (0.95 + 0.1 * randomAt(seed, j * 2 + 1));
      flow += strength * 0.5 * (1 + Math.cos(Math.PI * distance / width));
    }
  }
  return flow;
}
