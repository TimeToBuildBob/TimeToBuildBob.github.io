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
// The storm clears during the last 24 seconds of the shift.
export const daylight = secondsLeft => Math.max(0, Math.min(1, (24 - secondsLeft) / 24));

const honest = { kind: 'honest' };
const lag = seconds => ({ kind: 'lag', seconds });
const stuck = at => ({ kind: 'stuck', at });
const drift = rate => ({ kind: 'drift', rate });
const noisy = amplitude => ({ kind: 'noisy', amplitude });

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
