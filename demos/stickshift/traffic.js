// Cars use world pixels and seconds. Game minutes determine who is on the
// street. Lane positions are supplied by the city, so braking also runs in Node.
(function(root) {
const paint = ['#f57562', '#f3c146', '#63bbee', '#89ddac', '#cd88ea', '#fbf3cd'];
function roster(area, minute) {
  const people = [];
  function driver(name, job, line, dir, slot, kind = 'sedan', speed = 152) {
    people.push({
      name,
      job,
      line: area ? 0 : line,
      dir,
      slot,
      kind,
      speed,
      color: paint[name.charCodeAt(1) % paint.length]
    });
  }
  driver('Oona', 'Night and day patrol', area ? 0 : 1, 1, .04, 'patrol', 137);
  driver('Mack', 'Night bus', 0, -1, .42, 'bus', 121);
  if (minute < 1430) {
    driver('Lyle', 'Taxi', 0, 1, .29, 'cab', 165);
    driver('Vera', 'Taxi', 0, -1, .84, 'cab', 147);
    if (!area) {
      driver('Bert', 'Eastbank deliveries', 2, 1, .28, 'van', 130);
      driver('Flo', 'Campus shuttle', 3, -1, .3, 'bus', 112);
      driver('Inez', 'Harbor patrol', 2, -1, .79, 'patrol', 150);
      driver('Des', 'Flower delivery', 3, 1, .13, 'van', 144);
    }
  }
  const commuters = area ?
      [
        ['Kai', 'Pier'], ['Dana', 'Arena'], ['Ty', 'Radio'], ['Nina', 'Market'], ['Frank', 'Realty'],
        ['Etta', 'Bus depot']
      ] :
      [
        ['Wes', 'Bank'], ['Hazel', 'Burgers'], ['Lea', 'Docks'], ['Joel', 'College'], ['Jay', 'Office'],
        ['Eli', 'Pawn shop'], ['Min', 'Bus depot'], ['Rae', 'Precinct'], ['Jules', 'City Hall'],
        ['Vik', 'Bar'], ['Nell', 'Motors'], ['Leo', 'Gym'], ['Ken', 'Furniture'], ['Sal', 'Casino'],
        ['Ren', 'Freight Club'], ['Fran', 'Mini Mart']
      ];
  commuters.forEach(([name, job], i) => {
    const start = 392 + (i * 19) % 117, end = 976 + (i * 31) % 120;
    const am = minute >= start && minute < start + 104, pm = minute >= end && minute < end + 115;
    if (am || pm)
      driver(
          name, am ? 'To ' + job : 'Home from ' + job, i % 4, (i % 3 ? 1 : -1) * (am ? 1 : -1),
          (i * .348 + .16) % 1, 'sedan', 140 + i % 5 * 11);
  });
  if (minute >= 1140) {
    driver('Ash', 'Fizz runner', 1, -1, .34, 'runner', 186);
    driver('Cricket', 'Getaway driver', 0, 1, .74, 'runner', 193);
    if (!area) driver('Rip', 'Fizz courier', 2, -1, .48, 'runner', 175);
  }
  return people;
}
const size = kind => kind === 'bus' ? 74 : kind === 'van' ? 58 : 51;
function update(fleet, area, minute, lanes, player, dt) {
  if (fleet.area !== area) {
    fleet.cars = [];
    fleet.area = area;
    fleet.time = -1;
  }
  if (fleet.time !== minute) {
    const drivers = roster(area, minute);
    fleet.cars = fleet.cars.filter(c => drivers.some(d => d.name === c.name && d.dir === c.dir));
    for (const d of drivers) {
      if (fleet.cars.some(c => c.name === d.name)) continue;
      const lane = lanes[d.line];
      for (let j = 0; j < 20; j++) {
        const pos = (d.slot + j * .071) * lane.length;
        const body = lane.pose(pos, d.dir);
        if (Math.hypot(body.x - player.x, body.y - player.y) < 180 ||
            fleet.cars.some(c => Math.hypot(body.x - c.x, body.y - c.y) < 145))
          continue;
        fleet.cars.push({...d, ...body, pos, v: d.speed, half: size(d.kind)});
        break;
      }
    }
    fleet.time = minute;
  }
  return step(fleet.cars, lanes, player, dt);
}

function step(cars, lanes, player, dt) {
  let hit = null;
  for (const car of cars) {
    const lane = lanes[car.line], cos = Math.cos(car.a), sin = Math.sin(car.a);
    let limit = Math.min(car.speed, car.speedLimit ?? Infinity);
    const stopping = car.v ** 2 / (2 * 265);
    // Look down the lane, including past a bend, then brake within a
    // finite distance. A late step into a moving bumper still costs a hit.
    for (let i = car.half; i < car.half + stopping + 94; i += 12) {
      const look = lane.pose(car.pos + i * car.dir, car.dir);
      const dx = player.x - look.x, dy = player.y - look.y;
      if (dx * dx + dy * dy < 33 * 33) {
        limit = Math.min(limit, Math.sqrt(Math.max(0, i - car.half - 12) * 2 * 205));
        break;
      }
    }
    const dx = player.x - car.x, dy = player.y - car.y, along = dx * cos + dy * sin,
          side = Math.abs(dy * cos - dx * sin);
    if (side < 31 && along >= 0 && along < car.half + 11 + car.v * dt) {
      if (car.v > 65) hit = car;
      limit = 0;
      car.v = 0;
    }
    for (const other of cars) {
      if (car === other) continue;
      const dx = other.x - car.x, dy = other.y - car.y;
      const ahead = dx * cos + dy * sin, lateral = Math.abs(dy * cos - dx * sin);
      if (ahead <= 0 || ahead > 240 || lateral > 44) continue;
      const parallel = Math.cos(car.a - other.a);
      if (parallel < -.55) continue;
      if (parallel < .6 && car.name < other.name) continue;
      const gap = ahead - car.half - (parallel > .7 ? other.half : 24) - 16;
      limit = Math.min(limit, Math.sqrt(Math.max(0, gap) * 2 * 245));
    }
    car.brake = limit < car.v - 2 || limit < 10;
    car.v = Math.max(0, car.v + Math.max(-265 * dt, Math.min(89 * dt, limit - car.v)));
  }
  for (const car of cars) {
    const lane = lanes[car.line];
    car.pos = (car.pos + car.dir * car.v * dt + lane.length) % lane.length;
    Object.assign(car, lane.pose(car.pos, car.dir));
  }
  return hit;
}
root.Traffic = {
  step,
  update,
  roster
};
})(typeof module === 'object' ? module.exports : window);
