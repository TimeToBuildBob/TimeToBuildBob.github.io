import { world } from "./world.js";
export const DT = 1 / 60,
  DUSK = 240,
  RADIUS = 21,
  GATE = 15;
const RIDGE_DEPTH = GATE - 4;
export function create(seed = 42) {
  return {
    seed,
    islands: world(seed),
    x: 0,
    z: 0,
    y: 52,
    heading: 0,
    bank: 0,
    pitch: 0,
    speed: 16,
    ticks: 0,
    phase: "flight",
    carrying: true,
    revived: 0,
    lift: false,
    ridge: false,
  };
}
export function restart(s) {
  Object.assign(s, create(s.seed));
}
export const distance = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
export function target(s) {
  return s.islands
    .filter((i) => i.alive !== s.carrying)
    .map((i) => (s.carrying ? i : i.tree))
    .sort((a, b) => distance(s, a) - distance(s, b))[0];
}
// A light tap starts at 15%. Only continuous pressure in the same
// direction builds up to full bank. Stick input bypasses this ramp.
export function keyboardBank(previous, direction) {
  if (!direction) return 0;
  const start = previous * direction > 0 ? Math.abs(previous) : 0.15;
  return direction * Math.min(1, start + DT * 0.5);
}
const clamp = (v) => Math.max(-1, Math.min(1, v));
export function step(s, bank = 0, pitch = 0) {
  if (s.phase === "win") {
    for (const i of s.islands) i.growth = Math.min(1, i.growth + DT * 0.8);
    return;
  }
  if (s.phase !== "flight") return;
  s.ticks++;
  s.bank += (clamp(bank) - s.bank) * 0.115;
  s.pitch += (clamp(pitch) - s.pitch) * 0.085;
  // Full bank turns 11 degrees during a 350 ms reaction delay.
  s.heading += s.bank * DT * 0.55;
  // Spend kinetic energy to climb. Only a dive can recharge above trim.
  const climb =
    s.pitch * (s.pitch > 0 ? Math.min(7, (s.speed - 10) * 1.5) : 11);
  const energy = s.speed ** 2 - 2 * 9.81 * climb * DT;
  s.speed = Math.min(31, Math.sqrt(energy));
  s.speed += (16 - s.speed) * DT * (s.pitch > 0 ? 0.05 : 0.39);
  const oldX = s.x,
    oldZ = s.z;
  const travel = Math.sqrt(s.speed ** 2 - climb ** 2) * DT;
  s.x += Math.sin(s.heading) * travel;
  s.z += Math.cos(s.heading) * travel;
  s.lift = s.islands.some((i) => i.alive && distance(s, i.thermal) < RADIUS);
  // Air rising along a dead island's rim can lift a slow glider just
  // inside the hoop. Only the thermal can carry it above the island.
  const rim = s.islands.find(
    (i) => !i.alive && i.y - s.y > RIDGE_DEPTH && distance(s, i) < 50
  );
  s.ridge = !!rim;
  const ridgeLift = rim ? Math.min(3, rim.y - RIDGE_DEPTH - s.y) : 0;
  const lift = s.lift ? 5.3 : ridgeLift;
  s.y = Math.min(
    125,
    s.y + DT * (climb - 0.22 - 0.37 * s.bank ** 2 + lift)
  );
  if (s.y <= 0) {
    s.y = 0;
    s.phase = "crash";
    return;
  }
  if (s.ticks >= DUSK / DT) {
    s.phase = "dusk";
    return;
  }
  for (const i of s.islands) {
    if (i.alive) {
      i.growth = Math.min(1, i.growth + DT * 0.8);
      if (!s.carrying && Math.hypot(distance(s, i.tree), s.y - i.y) < 16)
        s.carrying = true;
    } else if (s.carrying && Math.hypot(distance(s, i), s.y - i.y) < GATE) {
      // A close flyby on the same side of the hoop is not a delivery.
      const side = (x, z) =>
        (x - i.x) * Math.sin(i.angle) + (z - i.z) * Math.cos(i.angle);
      if (side(oldX, oldZ) * side(s.x, s.z) > 0) continue;
      i.alive = true;
      s.carrying = false;
      if (++s.revived === s.islands.length - 1) s.phase = "win";
    }
  }
}
