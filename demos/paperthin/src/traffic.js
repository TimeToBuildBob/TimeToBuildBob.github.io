// PAPERTHIN traffic — the town's own people driving around on schedules.
// Pure logic (no DOM): the browser steps it every frame, and tests can drive it in Node.
// Cars are much bigger than stick figures (roughly 106×48 px vs a ~45 px tall person), keep to
// the right-hand lane, brake for people and other cars ahead (after a short reaction time), and
// a fast car that cannot stop in time still hits you.

export const TRAFFIC_ROUTES = {
  paperthin: [
    { id: 'maple', axis: 'h', pos: 400, a: -40, b: 1330, w: 56 },
    { id: 'plaza', axis: 'h', pos: 400, a: 1440, b: 2255, w: 56 },
    { id: 'main', axis: 'h', pos: 790, a: -40, b: 1860, w: 76 },
    { id: 'civic_n', axis: 'v', pos: 1385, a: -40, b: 345, w: 56 },
    { id: 'civic_s', axis: 'v', pos: 1385, a: 455, b: 790, w: 56 },
    { id: 'neon', axis: 'v', pos: 2255, a: -40, b: 1630, w: 64 },
    { id: 'arcade', axis: 'h', pos: 706, a: 1500, b: 2720, w: 56 },
    { id: 'east', axis: 'h', pos: 1098, a: 2255, b: 3630, w: 56 },
    // loops round the Civic Circus island (cars circulate counter-clockwise, right-hand traffic)
    { id: 'circus', axis: 'ring', cx: 1385, cy: 400, radius: 37.5, island: 20, outer: 55, lane: 35, w: 35, theta0: 0 },
    { id: 'rookery', axis: 'h', pos: 1630, a: -40, b: 2720, w: 76 },
    { id: 'motor', axis: 'h', pos: 990, a: 1900, b: 2255, w: 52 },
    { id: 'cut', axis: 'v', pos: 900, a: 790, b: 1630, w: 52 },
  ],
  rusthaven: [
    { id: 'foundry', axis: 'h', pos: 492, a: -40, b: 850, w: 66 },
    { id: 'foundry_e', axis: 'h', pos: 492, a: 950, b: 1560, w: 66 },
    { id: 'hilltop', axis: 'v', pos: 1420, a: -40, b: 1040, w: 58 },
    { id: 'estate', axis: 'h', pos: 868, a: 900, b: 1560, w: 62 },
    { id: 'track', axis: 'h', pos: 960, a: -40, b: 850, w: 64 },
    { id: 'trackup', axis: 'v', pos: 900, a: 542, b: 925, w: 60 },
    { id: 'gear', axis: 'ring', cx: 900, cy: 492, radius: 37, island: 18, outer: 56, lane: 38, w: 38, theta0: 0 },
  ],
};

const RUSH_AM = [7 * 60, 9 * 60 + 30];
const RUSH_PM = [16 * 60 + 30, 18 * 60 + 30];
const DAY = [7 * 60, 19 * 60];
const EVE = [17 * 60, 24 * 60];
const NIGHT = [21 * 60, 4 * 60];
const LATE = [22 * 60, 5 * 60];
const EARLY = [5 * 60 + 30, 9 * 60];

// Each vehicle has a job-like schedule: commuters crowd the roads in the rush hours, taxis and
// deliveries work the day, criminals prowl the Rookery at night, police patrol around the clock.
export const FLEET = [
  // ---- Paperthin commuters
  { id: 'c1', map: 'paperthin', route: 'maple', dir: 1, speed: 108, len: 104, wid: 40, color: '#d0483f', kind: 'sedan', shifts: [RUSH_AM, RUSH_PM], off: 0.08, who: 'commuter' },
  { id: 'c2', map: 'paperthin', route: 'maple', dir: -1, speed: 112, len: 108, wid: 40, color: '#3f6fa3', kind: 'sedan', shifts: [RUSH_AM, RUSH_PM], off: 0.55, who: 'commuter' },
  { id: 'c3', map: 'paperthin', route: 'main', dir: 1, speed: 116, len: 110, wid: 40, color: '#e0b13f', kind: 'hatch', shifts: [RUSH_AM, RUSH_PM], off: 0.3, who: 'commuter' },
  { id: 'c4', map: 'paperthin', route: 'main', dir: -1, speed: 110, len: 106, wid: 40, color: '#4f8f5c', kind: 'sedan', shifts: [RUSH_AM, RUSH_PM], off: 0.78, who: 'commuter' },
  { id: 'c5', map: 'paperthin', route: 'plaza', dir: 1, speed: 114, len: 106, wid: 40, color: '#8a5a9c', kind: 'coupe', shifts: [RUSH_AM, RUSH_PM], off: 0.18, who: 'commuter' },
  { id: 'c6', map: 'paperthin', route: 'neon', dir: 1, speed: 118, len: 108, wid: 40, color: '#c94f86', kind: 'coupe', shifts: [RUSH_AM, RUSH_PM], off: 0.42, who: 'commuter' },
  { id: 'c7', map: 'paperthin', route: 'civic_n', dir: -1, speed: 104, len: 104, wid: 40, color: '#5d7f9c', kind: 'sedan', shifts: [DAY], off: 0.25, who: 'commuter' },
  { id: 'c8', map: 'paperthin', route: 'plaza', dir: -1, speed: 106, len: 104, wid: 40, color: '#b5643a', kind: 'hatch', shifts: [DAY], off: 0.62, who: 'commuter' },
  { id: 'c9', map: 'paperthin', route: 'maple', dir: 1, speed: 100, len: 104, wid: 40, color: '#7c8d9c', kind: 'sedan', shifts: [DAY, EARLY], off: 0.85, who: 'commuter' },
  { id: 'c10', map: 'paperthin', route: 'neon', dir: -1, speed: 108, len: 112, wid: 40, color: '#3f8d84', kind: 'sedan', shifts: [DAY, RUSH_PM], off: 0.9, who: 'commuter' },
  { id: 'c11', map: 'paperthin', route: 'arcade', dir: 1, speed: 100, len: 108, wid: 40, color: '#d9c15a', kind: 'hatch', shifts: [DAY, RUSH_PM], off: 0.12, who: 'commuter' },
  { id: 'c12', map: 'paperthin', route: 'rookery', dir: 1, speed: 110, len: 110, wid: 40, color: '#9c4a3a', kind: 'pickup', shifts: [EARLY, DAY], off: 0.35, who: 'worker' },
  { id: 'c13', map: 'paperthin', route: 'rookery', dir: -1, speed: 104, len: 112, wid: 42, color: '#6f7a86', kind: 'van', shifts: [DAY], off: 0.7, who: 'worker' },
  // ---- taxis
  { id: 't1', map: 'paperthin', route: 'main', dir: 1, speed: 112, len: 108, wid: 40, color: '#f2c14e', kind: 'taxi', shifts: [DAY, EVE], off: 0.12, who: 'taxi' },
  { id: 't2', map: 'paperthin', route: 'neon', dir: -1, speed: 112, len: 108, wid: 40, color: '#f2c14e', kind: 'taxi', shifts: [EVENING_ONLY()], off: 0.5, who: 'taxi' },
  // ---- night life drivers
  { id: 'n1', map: 'paperthin', route: 'neon', dir: 1, speed: 122, len: 108, wid: 40, color: '#c0392b', kind: 'coupe', shifts: [LATE], off: 0.22, who: 'nightlife' },
  { id: 'n2', map: 'paperthin', route: 'arcade', dir: -1, speed: 118, len: 106, wid: 40, color: '#7b52c9', kind: 'coupe', shifts: [LATE], off: 0.66, who: 'nightlife' },
  { id: 'n3', map: 'paperthin', route: 'plaza', dir: 1, speed: 116, len: 106, wid: 40, color: '#2f8fbf', kind: 'hatch', shifts: [LATE], off: 0.8, who: 'nightlife' },
  // ---- criminals out at night (dark vans, fast, in the seedy parts of town)
  { id: 'x1', map: 'paperthin', route: 'rookery', dir: 1, speed: 158, len: 118, wid: 42, color: '#24232c', kind: 'criminal', shifts: [NIGHT], off: 0.15, who: 'criminal' },
  { id: 'x2', map: 'paperthin', route: 'cut', dir: -1, speed: 150, len: 114, wid: 42, color: '#2c2733', kind: 'criminal', shifts: [[23 * 60, 3 * 60 + 30]], off: 0.6, who: 'criminal' },
  { id: 'x3', map: 'paperthin', route: 'arcade', dir: 1, speed: 154, len: 116, wid: 42, color: '#1f2430', kind: 'criminal', shifts: [[22 * 60 + 30, 3 * 60]], off: 0.45, who: 'criminal' },
  // ---- police patrols (around the clock; more at night)
  { id: 'p1', map: 'paperthin', route: 'main', dir: -1, speed: 102, len: 112, wid: 40, color: '#f4f1e6', kind: 'police', shifts: [[0, 1440]], off: 0.05, who: 'police' },
  { id: 'p2', map: 'paperthin', route: 'neon', dir: 1, speed: 104, len: 112, wid: 40, color: '#f4f1e6', kind: 'police', shifts: [DAY, EVE], off: 0.72, who: 'police' },
  { id: 'p3', map: 'paperthin', route: 'rookery', dir: -1, speed: 108, len: 112, wid: 40, color: '#f4f1e6', kind: 'police', shifts: [LATE, NIGHT], off: 0.33, who: 'police' },
  { id: 'p4', map: 'paperthin', route: 'civic_s', dir: 1, speed: 98, len: 110, wid: 40, color: '#f4f1e6', kind: 'police', shifts: [RUSH_AM, DAY, EVE], off: 0.62, who: 'police' },
  // ---- Rusthaven
  { id: 'r1', map: 'rusthaven', route: 'foundry', dir: 1, speed: 104, len: 128, wid: 44, color: '#8a5a2e', kind: 'truck', shifts: [EARLY, DAY], off: 0.2, who: 'worker' },
  { id: 'r2', map: 'rusthaven', route: 'foundry_e', dir: -1, speed: 100, len: 112, wid: 40, color: '#4f6f8f', kind: 'pickup', shifts: [DAY, RUSH_PM], off: 0.7, who: 'commuter' },
  { id: 'r3', map: 'rusthaven', route: 'track', dir: 1, speed: 110, len: 108, wid: 40, color: '#b5643a', kind: 'pickup', shifts: [DAY, EVE], off: 0.45, who: 'commuter' },
  { id: 'r4', map: 'rusthaven', route: 'estate', dir: -1, speed: 90, len: 108, wid: 40, color: '#2f3b4a', kind: 'sedan', shifts: [DAY], off: 0.5, who: 'commuter' },
  { id: 'r5', map: 'rusthaven', route: 'hilltop', dir: 1, speed: 96, len: 128, wid: 44, color: '#6d4a2c', kind: 'truck', shifts: [EARLY, DAY], off: 0.4, who: 'worker' },
  { id: 'rp1', map: 'rusthaven', route: 'foundry', dir: -1, speed: 98, len: 112, wid: 40, color: '#f4f1e6', kind: 'police', shifts: [[0, 1440]], off: 0.4, who: 'police' },
  // ---- roundabouts: one car loops the small ring at a time, changing over between day and evening
  { id: 'rb1', map: 'paperthin', route: 'circus', dir: -1, speed: 82, len: 104, wid: 38, color: '#4f8f5c', kind: 'hatch', shifts: [EARLY, DAY], off: 0.1, who: 'commuter' },
  { id: 'rb2', map: 'paperthin', route: 'circus', dir: -1, speed: 86, len: 106, wid: 38, color: '#c94f86', kind: 'coupe', shifts: [[19 * 60, 4 * 60]], off: 0.58, who: 'nightlife' },
  // ---- the road out of town, over Whisperwood Bridge and towards the forest
  { id: 'e1', map: 'paperthin', route: 'east', dir: 1, speed: 104, len: 110, wid: 40, color: '#6f8f4f', kind: 'pickup', shifts: [EARLY, DAY], off: 0.22, who: 'worker' },
  { id: 'e2', map: 'paperthin', route: 'east', dir: -1, speed: 100, len: 106, wid: 40, color: '#b5643a', kind: 'hatch', shifts: [DAY, EVE], off: 0.68, who: 'commuter' },
  { id: 'rr1', map: 'rusthaven', route: 'gear', dir: -1, speed: 82, len: 108, wid: 40, color: '#b5643a', kind: 'pickup', shifts: [EARLY, DAY], off: 0.3, who: 'worker' },
  { id: 'rr2', map: 'rusthaven', route: 'gear', dir: -1, speed: 86, len: 106, wid: 38, color: '#4f6f8f', kind: 'sedan', shifts: [[19 * 60, 4 * 60]], off: 0.72, who: 'nightlife' },
  { id: 'r6', map: 'rusthaven', route: 'trackup', dir: 1, speed: 96, len: 110, wid: 40, color: '#7a5a3a', kind: 'pickup', shifts: [DAY], off: 0.5, who: 'commuter' },
];
function EVENING_ONLY() { return [17 * 60, 23 * 60]; }

export function isShiftActive(shifts, tod) {
  return shifts.some(([s, e]) => (s < e ? tod >= s && tod < e : tod >= s || tod < e));
}

// Which vehicles should be out on a map at a given time of day.
export function activeDefs(mapId, tod) {
  return FLEET.filter(f => f.map === mapId && isShiftActive(f.shifts, tod));
}

// Describe what traffic looks like at a given time (used by tests and the HUD/debug).
export function trafficSummary(mapId, tod) {
  const act = activeDefs(mapId, tod);
  const by = {};
  for (const f of act) by[f.who] = (by[f.who] || 0) + 1;
  return { total: act.length, ...by };
}

const ACCEL = 90;        // px/s²
const BRAKE = 320;       // px/s²
const REACT = 0.26;      // seconds before a driver reacts to a newly seen obstacle
const HIT_SPEED = 34;    // below this a car just waits; at or above it, contact hurts

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

export function routeSpan(route) {
  return route.axis === 'ring' ? 2 * Math.PI * route.radius : route.b - route.a;
}

export function makeCar(def, route, posOverride) {
  const span = routeSpan(route);
  const car = {
    def, route, span,
    pos: posOverride ?? hashStr(def.id) * span,
    dir: def.dir, v: def.speed, desired: def.speed,
    braking: false, seeT: 0, seenObstacle: null, stun: 0,
    x: 0, y: 0, dx: def.dir, dy: 0, angle: 0, lane: route.axis === 'ring' ? 0 : Math.round(route.w * 0.18),
  };
  placeCar(car);
  return car;
}

export function createTraffic(mapId) {
  return { map: mapId, cars: [] };
}

const SPAWN_CLEARANCE = 280;

// Make sure `traffic` matches the map and the clock: spawn newly active cars, drop off-shift ones.
export function syncTraffic(traffic, mapId, tod, player) {
  if (traffic.map !== mapId) { traffic.map = mapId; traffic.cars.length = 0; }
  const defs = activeDefs(mapId, tod);
  const want = new Map(defs.map(d => [d.id, d]));
  for (let i = traffic.cars.length - 1; i >= 0; i--) {
    if (!want.has(traffic.cars[i].def.id)) traffic.cars.splice(i, 1);
  }
  const have = new Set(traffic.cars.map(c => c.def.id));
  const routes = TRAFFIC_ROUTES[mapId] || [];
  for (const def of defs) {
    if (have.has(def.id)) continue;
    const r = routes.find(x => x.id === def.route);
    if (!r) continue;
    const span = routeSpan(r);
    const car = {
      def, route: r, span,
      pos: hashStr(def.id) * span,
      dir: def.dir, v: def.speed, desired: def.speed,
      braking: false, seeT: 0, seenObstacle: null, stun: 0,
      x: 0, y: 0, dx: def.dir, dy: 0, angle: 0, lane: r.axis === 'ring' ? 0 : Math.round(r.w * 0.18),
    };
    placeCar(car);
    // never pop a fast car into existence on top of the player: it could not brake in time.
    // Retried every frame, so the car appears once the player has moved off its spawn point.
    if (player && Math.hypot(car.x - player.x, car.y - player.y) < SPAWN_CLEARANCE) continue;
    traffic.cars.push(car);
  }
}

// World position / heading for a car from its position along the route and direction.
export function placeCar(car) {
  const r = car.route, lane = car.lane;
  if (r.axis === 'h') {
    car.x = r.a + car.pos;
    car.y = r.pos + car.dir * lane;
    car.dx = car.dir; car.dy = 0;
  } else if (r.axis === 'v') {
    car.x = r.pos - car.dir * lane;
    car.y = r.a + car.pos;
    car.dx = 0; car.dy = car.dir;
  } else {
    // ring route: pos is arc length around the island; dir -1 circulates counter-clockwise on screen (right-hand traffic)
    const th = (r.theta0 || 0) - car.dir * (car.pos / r.radius);
    car.x = r.cx + Math.cos(th) * r.radius;
    car.y = r.cy + Math.sin(th) * r.radius;
    car.dx = -Math.sin(th) * car.dir;
    car.dy = Math.cos(th) * car.dir;
  }
  car.angle = Math.atan2(car.dy, car.dx);
}

// Distance to another car ahead along the route, in this car's direction of travel (wraps on rings).
function forwardDelta(car, o) {
  let d = (o.pos - car.pos) * car.dir;
  if (car.route.axis === 'ring') {
    d = ((d % car.span) + car.span) % car.span;
    if (d === 0) d = car.span;
  }
  return d;
}

// Advance traffic by dt seconds against the player (px,py). Returns an array of hit events.
export function stepTraffic(traffic, mapId, tod, dt, player, opts = {}) {
  syncTraffic(traffic, mapId, tod, player);
  return stepCars(traffic, dt, player, opts);
}

// Step only the cars already present (no schedule sync) — handy for focused simulations.
export function stepCars(traffic, dt, player, opts = {}) {
  const hits = [];
  const cars = traffic.cars;
  for (const car of cars) {
    const def = car.def;
    if (car.stun > 0) { car.stun = Math.max(0, car.stun - dt); car.v = Math.min(car.v, 22); }
    placeCar(car);
    const rx = car.dx, ry = car.dy;              // forward
    const sx = -ry, sy = rx;                     // right
    // --- find the nearest obstacle ahead: the player, or another car in the same lane
    let gap = Infinity, obId = null;
    if (player) {
      const px = player.x - car.x, py = player.y - car.y;
      const ahead = px * rx + py * ry;
      const lat = Math.abs(px * sx + py * sy);
      if (ahead > -def.len / 2 && ahead < def.len / 2 + 170 && lat < def.wid / 2 + 13) {
        const g = ahead - def.len / 2 - 9;
        if (g < gap) { gap = g; obId = 'player'; }
      }
    }
    for (const o of cars) {
      if (o === car || o.route.id !== car.route.id || o.dir !== car.dir) continue;
      const d = forwardDelta(car, o);
      if (d > 0 && d < 190) {
        const g = d - (def.len + o.def.len) / 2 - 12;
        if (g < gap) { gap = g; obId = 'car:' + o.def.id; }
      }
    }
    if (obId !== car.seenObstacle) { car.seenObstacle = obId; car.seeT = 0; }
    if (obId) car.seeT += dt;
    // --- accelerate / brake
    car.desired = def.speed * (car.stun > 0 ? 0.2 : 1);
    let braking = false;
    if (obId && (car.seeT >= REACT || gap < (car.v * car.v) / (2 * BRAKE) + 6)) {
      // Start braking early enough to settle to a stop with room to spare, then hold.
      const stopDist = (car.v * car.v) / (2 * BRAKE) + 58;
      if (gap < stopDist) braking = true;
    }
    if (braking) {
      car.v = Math.max(0, car.v - BRAKE * dt);
    } else {
      car.v = Math.min(car.desired, car.v + ACCEL * dt);
    }
    car.braking = braking || car.stun > 0;
    // --- move, U-turn at the ends of the route (rings just wrap round)
    car.pos += car.dir * car.v * dt;
    if (car.route.axis === 'ring') {
      car.pos = ((car.pos % car.span) + car.span) % car.span;
    } else if (car.pos >= car.span) { car.pos = car.span; car.dir = -1; }
    else if (car.pos <= 0) { car.pos = 0; car.dir = 1; }
    placeCar(car);
    // --- collision with the player
    if (player && opts.hits !== false) {
      const px = player.x - car.x, py = player.y - car.y;
      const along = Math.abs(px * car.dx + py * car.dy);
      const across = Math.abs(px * -car.dy + py * car.dx);
      if (along < def.len / 2 + 8 && across < def.wid / 2 + 8) {
        if (car.v >= HIT_SPEED && !opts.invuln) {
          hits.push({ car, speed: car.v, x: car.x, y: car.y, dx: car.dx, dy: car.dy });
          car.v = Math.min(car.v, 18);
          car.stun = 1.5;
          car.braking = true;
        }
      }
    }
  }
  // simple separation so cars queued at the lights/player don't overlap
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (a.route.id !== b.route.id || a.dir !== b.dir) continue;
    const d = forwardDelta(a, b);
    const minD = (a.def.len + b.def.len) / 2 + 8;
    const gap = Math.abs(d);
    if (gap < minD) {
      // d > 0 means b is ahead of a, so a is the one that must give way.
      const behind = d > 0 ? a : b;
      behind.pos -= behind.dir * (minD - gap);
      if (behind.route.axis === 'ring') behind.pos = ((behind.pos % behind.span) + behind.span) % behind.span;
      else { if (behind.pos < 0) behind.pos = 0; if (behind.pos > behind.span) behind.pos = behind.span; }
      placeCar(behind);
    }
  }
  return hits;
}
