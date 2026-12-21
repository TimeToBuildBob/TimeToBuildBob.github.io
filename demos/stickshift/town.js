const {places, people, names, jobs, gear, endings, events, worth} = City;
const {at, area, capacity, vehicle, titles, dialogue, time, money} = Sim;
const citySize = s => Layout.worlds[area(s)].size;
const bounds = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
const buildings = s => Object.values(places).filter(p => p.area === area(s));

function camera(s) {
  const [w, h] = citySize(s), z = Math.max(.76, Math.min(W / 1150, H / 735, 1.42));
  const x = bounds(s.x, W / 2 / z - 24, w - W / 2 / z + 24),
        y = bounds(s.y, (H / 2 - 131) / z - 14, h - (H / 2 - 74) / z + 14);
  return {x: Math.round(W / 2 - x * z), y: Math.round(H / 2 - y * z), z};
}

function shade(color, v) {
  return '#' +
      color.slice(1)
          .match(/../g)
          .map(a => Math.max(0, Math.min(255, parseInt(a, 16) + v)).toString(16).padStart(2, '0'))
          .join('');
}

function tree(x, y, k) {
  group(x, y, k, () => {
    oval(4, 4, 27, 9, '#29224940');
    rect(-5, -37, 10, 39, '#9b6161', ink, 3);
    oval(0, -48, 26, 32, '#267875', ink, 3);
    oval(-3, -55, 22, 22, '#43b47e');
    oval(-9, -63, 12, 10, '#8bd572');
    line('M-3 -38L4 -43L10 -41', '#276761', 3);
  });
}

function car(x, y, k, color) {
  group(x, y, k, () => {
    rect(-37, -6, 77, 19, '#28234266', null, 0, 9);
    for (let i of [-25, 25]) oval(i, 7, 9, 10, ink);
    rect(-39, -17, 78, 25, color, ink, 3, 7);
    path('M-27 -15L-17 -32H15L27 -15Z', '#82cfe5', ink, 3);
    line('M-1 -31V-15', ink, 3);
    rect(28, -11, 11, 7, paper, ink, 2, 2);
    rect(-38, -10, 8, 7, '#ec5768');
    rect(3, -9, 7, 3, ink);
  });
}

function lamp(x, y, night) {
  group(x, y, 1, () => {
    rect(-4, -51, 8, 54, '#595171', ink, 2, 2);
    rect(-9, 0, 18, 5, ink);
    rect(-9, -64, 18, 19, night ? '#fffcb7' : paper, ink, 3, 5);
    rect(-11, -65, 22, 5, ink);
    oval(0, -69, 3, 4, ink);
  });
}

function landmark(id, col) {
  const edge = ink;
  switch (id) {
    case 'burger':
      path('M-38 0Q-35 -32 0 -31Q34 -32 38 0Z', '#ffb146', edge, 4);
      for (let i = 0; i < 5; i++) oval(i * 11 - 21, -11 - i % 2 * 9, 3, 2, paper);
      rect(-41, -3, 82, 9, '#80d56c', edge, 3, 6);
      rect(-39, 6, 78, 11, '#8f4650', edge, 3, 5);
      rect(-37, 16, 74, 10, '#ffa744', edge, 3, 6);
      break;
    case 'police':
      path('M-32 -19L0 -30L32 -19Q32 17 0 28Q-32 19 -32 -19Z', '#386bbc', ink, 4);
      text('★', 0, 0, 35, gold);
      break;
    case 'gym':
      rect(-43, -5, 86, 10, paper, edge, 4, 4);
      for (let i of [-1, 1]) {
        rect(i * 28 - 7, -23, 14, 46, '#577198', edge, 4, 4);
        rect(i * 41 - 6, -15, 12, 30, '#899dc1', edge, 4, 4);
      }
      break;
    case 'college':
      path('M-25 -9V13Q0 24 25 13V-9Z', '#7261ac', edge, 4);
      path('M-46 -7L0 -25L46 -7L0 9Z', '#634890', edge, 4);
      line('M39 -4V15', gold, 4);
      break;
    case 'mart':
    case 'shop':
    case 'pawn':
    case 'bus':
    case 'ferry':
      rect(-39, -24, 78, 46, paper, edge, 4, 8);
      text(({mart: '24/7', shop: 'SOFA', pawn: '$ $ $', bus: 'BUS', ferry: 'BUS'})[id], 0, 0, 23, edge);
      break;
    case 'casino':
    case 'ring':
      for (let i = -1; i <= 1; i++)
        group(i * 21, -3, 1, () => {
          rect(-15, -21, 30, 42, paper, edge, 3, 4);
          text(id === 'casino' ? '7' : '★', 0, 2, 26, '#ee395a');
        }, i * .22);
      break;
    case 'bank':
    case 'hall':
    case 'estate':
      path('M-62 11L0 -26L62 11Z', paper, edge, 4);
      text(id === 'bank' ? '$' : '★', 0, -2, 21, edge);
      break;
    case 'bar':
      path('M-29 -22H29L0 8Z', '#fa74b5', edge, 4);
      line('M0 10V24M-16 24H16M4 -7L23 -33', edge, 5);
      oval(5, -9, 6, 6, '#82cd57', edge, 3);
      break;
    case 'cars':
      car(0, 2, 1.03, '#ff6166');
      break;
    case 'office':
      path('M0 -37L42 15H-42Z', gold, edge, 4);
      line('M-24 -2L23 -2M-10 -18H10', edge, 3);
      break;
    case 'home':
      path('M-53 16L0 -25L53 16Z', '#ff7454', edge, 4);
      oval(0, 1, 9, 9, paper, edge, 3);
      break;
    case 'alley':
    case 'market':
      rect(-15, -27, 30, 54, '#fa618d', edge, 4, 6);
      rect(-14, -29, 28, 6, paper, edge, 3, 3);
      text('Z', 0, 2, 24, paper);
      break;
    default:
      oval(0, 0, 23, 23, paper, ink, 4);
      text(id === 'radio' ? 'FM' : id === 'pier' ? '♥' : '⚓', 0, 1, 22, ink);
  }
}

function building(p, night, s) {
  group(p.x, p.y, 1, () => {
    if (p.id === 'alley') {
      // The dealer works in the gap between two old tenements.
      rect(-107, -164, 214, 158, '#343148', ink, 4);
      path('M-105 -164L-32 -128V-44L-105 -7ZM105 -164L32 -128V-44L105 -7Z', '#554562', ink, 3);
      path('M-32 -44H32L105 -7H-105Z', '#736079');
      for (const x of [-111, 58]) {
        rect(x, -179, 53, 172, '#ae6768', ink, 4);
        for (let i = 0; i < 11; i++) {
          rect(x + 2, -172 + i * 15, 49, 2, '#8e4d59');
          rect(x + 11 + i % 2 * 22, -171 + i * 15, 2, 14, '#8e4d59');
        }
        rect(x - 5, -185, 63, 12, '#8a5665', ink, 3, 2);
        for (const y of [-156, -90]) {
          rect(x + 11, y, 31, 43, night ? '#f8b25c' : '#54466c', ink, 3);
          rect(x + 25, y, 3, 43, ink);
          rect(x + 12, y + 18, 29, 3, ink);
        }
      }
      line('M-103 -166Q0 -99 103 -166', ink, 4);
      rect(-55, -125, 110, 35, '#382442', ink, 4, 6);
      text('ALLEY', 0, -106, 23, '#ffa5e1');
      group(1, -158, .83, () => landmark('alley'), .21);
      stick(0, -29, '#896199', 1, false);
      rect(-103, -40, 48, 32, '#507a75', ink, 3);
      rect(-107, -44, 56, 8, '#75a385', ink, 3, 3);
      rect(53, -34, 29, 29, '#c1844d', ink, 3, 2);
      rect(63, -34, 6, 29, '#ffde87');
      lamp(123, -3, night);
      if (!Sim.open(s, p.id)) rect(-36, -41, 72, 17, '#ff8074', ink, 2, 3);
      if (!Sim.open(s, p.id)) text('CLOSED', 0, -32, 12, ink);
      return;
    }
    c.save();
    if (p.id === 'home') c.scale(1, .82);
    facade(p, night, s);
    c.restore();
    if (!Sim.open(s, p.id))
      group(0, -41, 1, () => {
        rect(-29, -10, 58, 20, '#fc796d', ink, 2, 2);
        text('CLOSED', 0, 1, 11, ink);
      }, -.16);
    if (['home', 'college', 'estate'].includes(p.id)) tree(-130, -2, .84);
    if (p.id === 'home' && s.car) car(-79, -3, s.car === 1 ? 1 : 1.32, s.car === 1 ? gold : '#f87165');
    lamp(p.id === 'burger' ? -110 : 125, -3, night);
  });
}

let streets = null, streetKey = '';

function stick(x, y, color, t, moving, player = false, face = 1) {
  group(x, y, player ? 1.12 : .9, () => {
    c.scale(face, 1);
    const step = moving ? Math.sin(t * 13) : .2;
    oval(0, 1, 18, 5, '#2d20414d');
    for (let i of [-1, 1]) {
      const k = i * step;
      line('M0 -22L' + (k * 7 + 3) + ' -12L' + (k * 12) + ' ' + (-2 - Math.max(0, k) * 7), ink, 6);
      oval(k * 12 + 3, -2 - Math.max(0, k) * 7, 7, 4, player ? '#fa5259' : ink, ink, 2);
      line('M0 -34l' + (-k * 13 + i * 5) + ' 13', ink, 5);
    }
    group(0, moving ? Math.abs(step) * -4 : Math.sin(t * 3) * 1.3, 1, () => {
      rect(-9, -40, 18, 23, color, ink, 3, 6);
      oval(0, -49, 17, 17, paper, ink, 3);
      if (player) {
        line('M-16 -54Q-3 -80 16 -56', ink, 4);
        oval(-15, -50, 5, 9, '#ff5d52', ink, 3);
        rect(-10, -54, 26, 8, ink, null, 0, 4);
        line('M-4 -52l-3 4M10 -52l-3 4', paper, 1);
      } else {
        oval(-3, -49, 2, 3, ink);
        oval(10, -49, 2, 3, ink);
        path('M-16 -56Q-14 -73 8 -65L18 -56Q8 -61 2 -56L-12 -52Z', color, ink, 3);
      }
      line('M3 -41q4 2 7 -1', ink, 1.7);
    });
  });
}

function drawMap(s, t, moving, face) {
  const v = camera(s), night = s.time >= 1140, key = [
    area(s), night, s.house, s.car, buildings(s).filter(p => Sim.open(s, p.id)).map(p => p.id)
  ].join('/');
  // Keep the larger landmass and background margins below 16 megapixels.
  const density = area(s) ? 1.35 : 1.12;
  if (key !== streetKey) {
    const [w, h] = citySize(s);
    streets = document.createElement('canvas');
    streets.width = (w + 800) * density;
    streets.height = (h + 540) * density;
    const real = c;
    c = streets.getContext('2d');
    c.scale(density, density);
    c.translate(400, 270);
    c.lineJoin = c.lineCap = 'round';
    paintTown(s, night);
    c = real;
    streetKey = key;
  }
  rect(0, 0, W, H, night ? '#38718e' : '#52b3c9');
  c.save();
  c.translate(v.x, v.y);
  c.scale(v.z, v.z);
  c.drawImage(streets, -400, -270, streets.width / density, streets.height / density);
  activity(area(s), t, night);
  if (!area(s)) forestLife(s, t, night);
  for (const [id, x, y] of Layout.worlds[area(s)].notes) {
    if (s.postcards.includes(id)) continue;
    oval(x, y + 3, 14, 4, '#35234652');
    group(x, y - 18 + Math.sin(3 * t + x) * 4, 1, () => {
      rect(-16, -11, 32, 22, gold, ink, 3, 4);
      line('M-14 -8L0 2L14 -8', ink, 2.4);
      star(16, -11, 8 + Math.sin(4 * t) * 3, paper);
    }, -.17);
  }
  const local = buildings(s);
  for (let i = 0; i < local.length; i++) {
    const p = local[i];
    let offset = 0;
    for (const [id, n] of Object.entries(people)) {
      if (at(s, id) !== p.id) continue;
      const x = p.x + (offset++ % 2 ? -1 : 1) * 84, y = p.y + 24;
      stick(x, y, n.color, t + i, false);
      rect(x - 24, y - 88, 48, 21, n.color, ink, 2, 7);
      text(n.name, x, y - 77, 13, ink);
    }
  }
  stick(s.x, s.y, gold, t, moving, true, face);
  group(s.x, s.y - 83 + Math.sin(t * 4) * 3, 1, () => path('M-10 -8H10L0 4Z', gold, ink, 3));
  c.restore();
}

function nearest(s) {
  return buildings(s).find(p => Math.abs(p.x - s.x) < 143 && Math.abs(p.y + 20 - s.y) < 60);
}

function movePlayer(s, dx, dy) {
  const [w, h] = citySize(s);
  const hit = (x, y) => !Layout.walkable(area(s), x, y);
  const x = bounds(s.x + dx, 4, w - 4), y = bounds(s.y + dy, 5, h - 3);
  const nx = hit(x, s.y) ? s.x : x;
  Sim.walk(s, nx, hit(nx, y) ? s.y : y);
}

// A small illustrated seal for each final edition.
function drawSeal(canvas, id) {
  const real = c;
  c = canvas.getContext('2d');
  c.scale(2, 2);
  c.translate(55, 53);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(0, 0, 45, 45, paper, ink, 4);
  oval(0, 0, 38, 38, gold, ink, 2);
  switch (id) {
    case 'president':
      for (let i = 0; i < 5; i++)
        group(0, -1, 1, () => path('M-14 -7L0 -35L14 -7Z', '#ff6664', ink, 3), i * 2 * Math.PI / 5);
      oval(0, 0, 15, 15, paper, ink, 3);
      star(0, 0, 13, ink);
      break;
    case 'castle':
      path('M-25 23V-21H-17V-12H-10V-27H-4V-20H4V-27H10V-12H17V-21H25V23Z', '#bca3f8', ink, 3);
      path('M-9 23V10Q0 -7 9 10V23Z', ink);
      break;
    case 'prison':
      stick(0, 34, gold, 0, false, true);
      for (let x = -20; x <= 20; x += 10) rect(x - 2, -30, 4, 60, ink);
      break;
    case 'boss':
      group(0, 2, 1.1, () => landmark('alley'), .35);
      break;
    case 'ceo':
      rect(-10, -23, 20, 20, null, ink, 5, 4);
      rect(-28, -13, 56, 35, '#c1835d', ink, 4, 5);
      line('M-27 4H27', ink, 4);
      rect(-6, 0, 12, 10, gold, ink, 3, 2);
      break;
    case 'love':
      path('M0 26C-58 -9 -17 -41 0 -18C20 -42 56 -7 0 26Z', '#ff668a', ink, 4);
      star(-14, -10, 8, paper);
      break;
    case 'hero':
      group(0, 0, .92, () => stick(0, 30, gold, 1, false, true));
      star(20, -15, 11, paper);
      break;
    case 'mogul':
      group(0, 0, 1, () => {
        rect(-29, -18, 58, 36, '#86ebb2', ink, 3, 3);
        oval(0, 0, 13, 14, paper, ink, 2);
        text('$', 0, 1, 20, ink);
      }, -.38);
      break;
    case 'champ':
      group(0, 0, .69, () => landmark('gym'), -.4);
      break;
    case 'drunk':
      group(0, 0, .97, () => landmark('bar'), .3);
      break;
    case 'leave':
      group(0, 0, .74, () => landmark('bus'), -.23);
      break;
  }
  star(36, -31, 17, paper);
  star(-35, 31, 10, paper);
  c = real;
}

function drawDuel(canvas, t, impact) {
  const real = c;
  c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  rect(0, 0, 460, 123, '#433466');
  rect(0, 92, 460, 31, '#af6088');
  for (let y of [42, 78]) rect(0, y, 460, 4, '#ffb298');
  for (const x of [12, 438]) rect(x, 26, 10, 78, '#62446b', ink, 3, 3);
  const punch = Math.sin(Math.PI * bounds((t - impact) / .28, 0, 1));
  const reply = Math.sin(Math.PI * bounds((t - impact - .26) / .26, 0, 1));
  const left = 148 + Math.sin(t * 5) * 8 + 80 * punch, right = 312 + Math.sin(t * 4) * 8 - 80 * reply;
  group(left, 104, 1.22, () => stick(0, 0, gold, t, true, true));
  group(right, 104, 1.55, () => stick(0, 0, '#ef5945', t, true, false, -1));
  if (punch || reply) {
    const from = punch ? left : right, x = from + (punch ? 1 : -1) * 60 * (punch || reply);
    c.beginPath();
    c.moveTo(from, 63);
    c.lineTo(x, 44);
    paint(null, ink, 9);
    oval(x, 44, 12, 10, punch ? gold : '#fa7668', ink, 3);
    star(x, 44, 22 * (punch || reply), paper);
  } else
    text('VS', 230, 56, 30, gold);
  c = real;
}

// Show purchases in the home menu. The same furniture follows both house upgrades.
