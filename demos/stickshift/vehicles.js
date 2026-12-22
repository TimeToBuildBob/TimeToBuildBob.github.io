const fleet = {
  cars: []
};
const cityLanes = [];
let streetSeconds = 0, crashUntil = 0;

// Build each side separately. Both directions must circulate counterclockwise
// around the same island, even when reversing an itinerary.
function drivePath(route, circle) {
  const offset = (x, y, a, lateral, forward) => [x - lateral * Math.sin(a) + forward * Math.cos(a),
                                                 y + lateral * Math.cos(a) + forward * Math.sin(a)]
                                                    .join(' ');
  const corners = route.map(([x, y], i) => {
    const [u, v] = route.at(i - 1), [m, k] = route[(i + 1) % route.length];
    const a = Math.atan2(y - v, x - u), b = Math.atan2(k - y, m - x);
    const enter = t => offset(x, y, a, 25, -t), leave = t => offset(x, y, b, 25, t);
    if (circle && x === circle.x && y === circle.y) {
      const start = a + Math.PI - .54, end = b + .54, R = circle.radius;
      const arc = (angle, t) => offset(x, y, angle - Math.PI / 2, R, t);
      const large = (start - end + 2 * Math.PI) % (2 * Math.PI) > Math.PI ? 1 : 0;
      const join = 'C' + enter(98) + ' ' + arc(start, -23) + ' ' + arc(start, 0) + 'A' + R + ' ' + R + ' 0 ' +
          large + ' 0 ' + arc(end, 0) + 'C' + arc(end, 23) + ' ' + leave(98) + ' ' + leave(143);
      return [enter(143), join, leave(143)];
    }
    const turn = Math.tan(Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 2);
    return [enter(64), 'Q' + enter(25 * turn) + ' ' + leave(64), leave(64)];
  });
  return 'M' + corners.at(-1)[2] + corners.map(([p, d]) => 'L' + p + d).join('') + 'Z';
}

function lanesFor(n) {
  if (cityLanes[n]) return cityLanes[n];
  const {routes, circle} = Layout.worlds[n];
  return cityLanes[n] = routes.map(route => {
    function sample(points) {
      const d = drivePath(points, circle);
      follow(d, 0, 0, () => {});
      return tracks.get(d);
    }
    const forward = sample(route), reverse = sample([...route].reverse());
    return {
      length: forward.len,
      pose(pos, dir) {
        const {len, count, points} = dir > 0 ? forward : reverse;
        // The traffic clock runs backwards for the return commute.
        const position = pos * dir * len / forward.len;
        function point(t) {
          const f = ((t % len + len) % len) / len * count, i = Math.floor(f), p = points[i],
                q = points[i + 1];
          return [p.x + (q.x - p.x) * (f - i), p.y + (q.y - p.y) * (f - i)];
        }
        const [x, y] = point(position), [u, v] = point(position - 12), [m, k] = point(position + 12);
        const nearCircle = circle && Math.hypot(x - circle.x, y - circle.y) < 176;
        return {x, y, a: Math.atan2(k - v, m - u), speedLimit: nearCircle ? 96 : Infinity};
      }
    };
  });
}

function updateTraffic(dt) {
  streetSeconds += dt;
  const n = area(s);
  const car = Traffic.update(fleet, n, s.time, lanesFor(n), s, dt);
  if (car && streetSeconds > crashUntil) {
    const message = Sim.accident(s, car.name);
    crashUntil = streetSeconds + 1.6;
    keys.clear();
    sound('loss');
    save();
    render();
    notify(message, '', 4000);
  }
}

function driverAt(x, y) {
  return fleet.cars.find(car => {
    const dx = x - car.x, dy = y - car.y;
    return Math.abs(dx * Math.cos(car.a) + dy * Math.sin(car.a)) < car.half &&
        Math.abs(dy * Math.cos(car.a) - dx * Math.sin(car.a)) < 24;
  });
}

function traffic(n, night, t) {
  if (fleet.area !== n) return;
  for (const {x, y, a, half, kind, color, brake} of fleet.cars) {
    const cop = kind === 'patrol', bus = kind === 'bus', runner = kind === 'runner';
    const col =
        ({patrol: paper, cab: '#ffc342', bus: '#5abddd', runner: '#493464', van: '#86d5ac'})[kind] || color;
    group(x, y, 1, () => {
      if (night) path('M42 -17L152 -38V38L42 17Z', '#ffed9950');
      rect(-half + 5, -17, half * 2, 44, '#19163e60', null, 0, 12);
      for (const i of [-1, 1])
        for (const j of [-1, 1]) rect(i * (half - 20) - 9, j * 22 - 3, 18, 6, ink, null, 0, 2);
      rect(-half, -22, 2 * half, 44, col, ink, 3, 11);
      rect(-half + 13, -19, half + 16, 38, '#35314d', ink, 2, 7);
      rect(-half + 22, -16, half - 5, 32, col, ink, 2, 5);
      path('M17 -13L25 -16V16L17 13Z', runner ? '#f8889b' : '#9ae3ef');
      for (const k of [-1, 1]) {
        rect(half - 6, 13 * k - 4, 6, 8, paper, ink, 1, 2);
        rect(-half, 13 * k - 4, 6, 8, brake ? '#ff3e36' : '#b13f47', ink, 1, 2);
        if (brake) oval(-half - 2, 13 * k, 8, 6, '#ff553681');
        rect(14, k * 23 - 3, 7, 6, col, ink, 1, 2);
      }
      if (bus)
        for (let v = 0; v < 4; v++) rect(-46 + v * 15, -10, 11, 20, '#b3dfec', ink, 1, 2);
      if (cop) {
        rect(-17, -18, 24, 36, '#294f92', ink, 1, 3);
        for (let i = 0; i < 2; i++) {
          const color = i ? '#538af8' : '#ff5169';
          rect(-11, -15 + 15 * i, 12, 15, color, ink, 1, 2);
          if (Math.floor(t * 4) % 2 === i) oval(-5, i * 17 - 9, 16, 15, color + '77');
        }
        text('★', 39, 0, 20, '#324277');
      }
      if (runner) group(-6, 0, .52, () => landmark('alley'), Math.PI / 2);
      if (kind === 'cab') text('TAXI', -6, 1, 11, ink);
    }, a);
  }
}
