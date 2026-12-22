// The station window is a low-resolution drawing, enlarged with nearest-neighbour
// sampling. During play it accepts only a gauge claim and public flow data.
import { CREST, daylight, randomAt, RIVER_LIMIT, WALK } from './levels.js';
import { buffer } from './draw.js';

const H = 144;
const floor = Math.floor, round = Math.round;
const rng = i => randomAt(8621, i);
const mix = (x, y, a) => x + (y - x) * a;
function tint(a, b, t) {
  const part = (s, i) => parseInt(s.slice(i, i + 2), 16);
  return 'rgb(' + [1, 3, 5].map(i => round(mix(part(a, i), part(b, i), t))).join(',') + ')';
}
function rect(c, ink, x, y, w = 1, h = 1) {
  c.fillStyle = ink;
  c.fillRect(round(x), round(y), round(w), round(h));
}
function line(c, ink, x, y, u, v, size = 1) {
  const length = Math.max(1, Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v))));
  c.fillStyle = ink;
  for (let i = 0; i <= length; i++) {
    c.fillRect(round(mix(x, u, i / length)), round(mix(y, v, i / length)), size, size);
  }
}
function orb(c, ink, x, y, radius) {
  for (let dy = -radius; dy <= radius; dy++) {
    const dx = floor(Math.sqrt(radius * radius - dy * dy));
    rect(c, ink, x - dx, y + dy, 2 * dx + 1);
  }
}
function glow(c, x, y, radius, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  rect(c, g, x - radius, y - radius, radius * 2, radius * 2);
}
function vertical(c, start, end, ...inks) {
  const g = c.createLinearGradient(0, start, 0, end);
  inks.forEach((s, i) => g.addColorStop(i / (inks.length - 1), s));
  return g;
}

function pine(c, x, y, size, dark, lit, seed) {
  const length = round(size);
  rect(c, dark, x, y - length, 1, length);
  for (let i = 2; i < length - 1; i++) {
    const bough = i / length;
    const spread = Math.max(0, round(bough * (0.13 + rng(seed + i) * 0.13) * length));
    const wid = i % 4 === 0 ? round(spread * 0.48) : spread;
    rect(c, dark, x - wid, y - length + i, 2 * wid + 1);
    if (lit && i % 3 && wid > 1) rect(c, lit, x - wid, y - length + i, Math.ceil(wid * 0.5));
  }
}

function mountains(c, W, horizon, dawn) {
  // Two distant ranges, with broken ridgelines and facets lit from the right.
  for (let layer = 0; layer < 2; layer++) {
    const points = layer
      ? [[0, 25], [.09, 9], [.19, 41], [.29, 56], [.39, 42], [.46, 61],
        [.60, 53], [.69, 37], [.77, 65], [.88, 42], [.94, 29], [1, 43]]
      : [[0, 46], [.13, 30], [.21, 40], [.31, 16], [.355, 33], [.414, 14],
        [.51, 52], [.61, 35], [.66, 45], [.744, 24], [.815, 36], [.88, 14], [1, 38]];
    const base = layer ? tint('#122e46', '#493e57', dawn) : tint('#2f5976', '#925e69', dawn);
    const shade = layer ? tint('#0d263b', '#302e48', dawn) : tint('#254761', '#724c60', dawn);
    const facet = layer ? tint('#1e415b', '#70516a', dawn) : tint('#46738b', '#b88076', dawn);
    let segment = 0;
    for (let x = 0; x < W; x++) {
      if (x / W > points[segment + 1][0]) segment++;
      const [x0, y0] = points[segment], [x1, y1] = points[segment + 1];
      const u = (x / W - x0) / (x1 - x0);
      const n = Math.sin(x / 8 + layer) * 1.7 + Math.sin(x / 3.2) + rng(x + 4100 * layer) * 2;
      const y = round(mix(y0, y1, u) + n);
      const light = y1 > y0;
      rect(c, light ? base : shade, x, y, 1, horizon - y);
      if (light) {
        const d = round(3 + 3 * Math.sin(x / 3) + 10 * (1 - u));
        rect(c, facet, x, y, 1, d);
        if (y < 27 && !layer) rect(c, '#97bac4aa', x, y, 1, 1 + rng(x) * 3);
      } else if (rng(floor(x / 3)) < 0.36) {
        rect(c, base, x, y + 3, 1, 5 + rng(x) * 8);
      }
    }
  }
  rect(c, vertical(c, 38, 89, '#62a6d000', '#71b2c548', '#82c8bc19'), 0, 35, W, 56);
}

function skies(c, W, dawn) {
  const sky = vertical(c, 0, 83, tint('#07162e', '#8e6281', dawn),
    tint('#28557a', '#ffad6e', dawn), tint('#82b4bd', '#ffe4a0', dawn));
  rect(c, sky, 0, 0, W, H);
  const mx = round(W * 0.807), my = 22 + round(38 * dawn);
  c.save();
  c.globalAlpha = 1 - dawn;
  glow(c, mx, my, 66, '#8ef0ff61');
  orb(c, '#b8e3ea', mx, my, 11);
  orb(c, '#def3e9', mx - 1, my - 1, 10);
  rect(c, '#bbd7da', mx + 3, my + 4, 3, 2);
  rect(c, '#b8d5d8', mx - 5, my - 3, 3, 1);
  c.restore();
  const sunX = round(W * 0.72), sunY = round(61 - 40 * dawn);
  if (dawn) {
    glow(c, sunX, sunY, 105, '#ffb452bd');
    glow(c, sunX, sunY, 49, '#ffe578ae');
    orb(c, '#ffed91', sunX, sunY, 15);
    orb(c, '#fffbcc', sunX, sunY, 13);
    for (let i = 0; i < 13; i++) {
      rect(c, '#fff0a668', sunX - 56 + rng(i + 8) * 92, 7 + rng(i) * 31, 12 + rng(i) * 33);
    }
  }
  c.save();
  c.globalAlpha = 1 - dawn * 0.67;
  for (let i = 0; i < W * 0.3; i++) {
    const x = rng(100 + i) * W, y = floor(rng(600 + i) ** 2 * 37);
    const size = rng(i - 40) * 14 + 4;
    const ink = y < 16 ? '#0d233f80' : '#1c3c5580';
    rect(c, ink, x, y, size * 2, size * 0.3);
    rect(c, ink, x + size * 0.45, y - 2, size * 1.2, 2);
    if (i % 5 === 0) rect(c, '#87c8de42', x + size, y + 4, size);
  }
  c.restore();
  mountains(c, W, 93, dawn);
  if (dawn) {
    c.save();
    c.globalAlpha = dawn;
    glow(c, sunX, sunY, 86, '#ffbb576c');
    rect(c, vertical(c, 28, 93, '#ff995500', '#ffb46788', '#ffba7d00'), 0, 28, W, 65);
    c.restore();
  }
  for (let i = 0; i < 50; i++) {
    rect(c, '#afe8fa1a', W * rng(739 + i), 47 + rng(900 + i) * 23, 12 + rng(i + 10) * 60, 1);
  }

  for (let layer = 0; layer < 3; layer++) {
    const woods = tint(['#1b4155', '#102f42', '#0a2132'][layer],
      ['#704c5e', '#433951', '#252636'][layer], dawn);
    for (let x = 0; x < W; x += 2) {
      const t = x / W;
      const slope = 30 * Math.pow(Math.abs(Math.cos(t * 3.3)), 5);
      const bank = 80 + layer * 9 + 4 * Math.cos(t * 14 + layer) - slope;
      rect(c, woods, x, bank, 2, H - bank);
      const height = 5 + rng(x + layer * W) * (8 + 6 * layer);
      pine(c, x, bank + 1, height, woods, null, x);
    }
    if (layer < 2) rect(c, vertical(c, 56, 90, '#79c4cf00', '#75c1d02a'), 0, 56, W, 35);
  }
}

// Masonry, timber, gabled roofs, and a high clock tower above the riverbank.
function house(c, x, y, width, tall, key, far = false) {
  const w = round(width), half = floor(w / 2);
  const h = round(w * (tall ? 1.85 : 0.7)), top = y - h;
  const roof = tall ? w + 4 : half;
  const wall = far ? '#203349' : ['#694952', '#584656', '#405263', '#875445'][key % 4];
  rect(c, '#081624', x - half - 1, top - 1, w + 2, h + 1);
  rect(c, wall, x - half, top, w, h);
  rect(c, '#1b2538', x + 1, top, half, h);
  if (!tall) rect(c, '#132132', x + half - 3, top - half + 1, 2, half);
  for (let i = 0; i <= roof; i++) {
    const size = round(i * (half + 2) / roof);
    rect(c, '#091827', x - size, top - roof + i, size * 2 + 1);
    rect(c, '#4b6576', x - size, top - roof + i, 2);
    if (i > 1) rect(c, '#192d3c', x - size + 2, top - roof + i, Math.max(0, size - 1));
  }
  rect(c, '#ef9355', x - half - 1, top + 1, half + 1);
  const light = key % 3 ? '#ffca70' : '#ff9955';
  if (tall) {
    rect(c, '#101e2a', x, top - roof - 5, 1, 6);
    rect(c, '#facda3', x - 1, top - roof - 4, 3);
    orb(c, '#482d37', x, top + 5, 4);
    orb(c, '#fff0b0', x, top + 5, 3);
    rect(c, '#69414a', x, top + 3, 1, 3);
    rect(c, '#69414a', x, top + 5, 2);
    glow(c, x, top + 5, 9, '#ffa54468');
  }
  for (let i = 0; i < (tall ? 2 : 1); i++) {
    for (let j = 0; j < (w > 10 ? 3 : 2); j++) {
      if (rng(key * 30 + j * 7 + i) < 0.18) continue;
      const wx = x - half + 2 + j * round((w - 4) / (w > 10 ? 2 : 1));
      const wy = y - 5 - i * 6;
      rect(c, light, wx, wy, w > 10 ? 2 : 1, 3);
      glow(c, wx, wy, 5, '#ff962d59');
    }
  }
}
function village(c, W, end) {
  const left = end + 4;
  const land = (x, line) => 105 - 10 * line - 5 * Math.sin(x / 34) - 7 * (x / W - 0.7);
  for (let layer = 1; layer >= 0; layer--) {
    for (let x = left; x < W; x++) {
      const y = land(x, layer);
      rect(c, layer ? '#102a35' : '#12202c', x, y, 1, H - y);
    }
    for (let x = left, i = 0; x < W; i++) {
      const w = round(rng(50 + i + 40 * layer) * 5 + (layer ? 5 : 10));
      const y = round(land(x, layer));
      if (rng(471 + i + layer) < 0.32) pine(c, x, y, w * 1.7, '#061927', '#203849', i);
      else house(c, x, y, w, false, i + layer, !!layer);
      x += w + 3 + floor(rng(i + 80) * 4);
    }
    if (layer) house(c, round(mix(left, W, 0.53)), 99, 12, true, 14);
  }
  rect(c, '#091a29', left - 12, 109, W, 9);
  rect(c, '#4d6170', left - 12, 109, W, 1);
  rect(c, '#29384a', left - 12, 111, W, 2);
  for (let x = left - 6; x < W; x += 19) {
    rect(c, '#06131f', x, 101, 1, 8);
    rect(c, '#ffd384', x - 1, 101, 3, 2);
    glow(c, x, 102, 9, '#f5863e82');
    rect(c, '#141a29', x, 110, 2, 4);
  }
}

function nightSky(W, dam, dawn) {
  const out = buffer(W, H);
  const c = out.getContext('2d');
  skies(c, W, dawn);
  village(c, W, dam.end);
  // A red and white staff, bolted to a service jetty above the pool.
  const x = dam.x - 15;
  rect(c, '#101e2a', x - 2, 56, 5, 70);
  for (let y = 57; y <= 106; y += 4) rect(c, (y - 57) % 8 ? '#db5343' : '#ffecc0', x, y, 2, 4);
  rect(c, '#182533', x - 3, 53, 6, 4);
  rect(c, '#ff974d', x - 1, 54, 2, 2);
  glow(c, x, 54, 8, '#eb62256c');
  return out;
}

function bolt(c, W, strength) {
  const x = round(W * 0.37);
  c.save();
  c.globalAlpha = strength;
  const points = [[-3, 0], [1, 5], [-8, 12], [-5, 12], [-13, 21], [-7, 20], [-15, 30], [-19, 38]];
  for (let j = 1; j < points.length; j++) {
    const [a, b] = points[j - 1], [u, v] = points[j];
    line(c, '#87dfff46', x + a - 1, b - 1, x + u - 1, v - 1, 3);
    line(c, '#d6f5ff', x + a, b, x + u, v);
  }
  line(c, '#c6e8fe', x - 7, 20, x + 1, 18);
  line(c, '#c6e8fe', x + 1, 18, x + 3, 24);
  line(c, '#82dcff', x + 3, 24, x + 8, 30);
  glow(c, x - 5, 14, 29, '#5ccfff50');
  c.restore();
}

function water(c, start, end, surface, seconds, river, risk, dawn) {
  const span = end - start, height = H - surface;
  const main = tint(river ? '#286787' : '#217592', '#ed965f', dawn);
  rect(c, vertical(c, surface, H, main, tint('#124864', '#645172', dawn),
    tint('#0b2f48', '#343550', dawn), '#06182e'), start, surface, span, height);
  rect(c, '#8adbe1', start, surface, span, 1);
  rect(c, '#90fcff55', start, surface + 2, span, 1);
  const n = floor(span * height / 77);
  for (let i = 0; i < n; i++) {
    const frac = rng(85 + i) ** 1.3;
    const dx = rng(45 + i) * span + seconds * (1 + frac * 4) * (river ? 4 : 0.7);
    const x = start + dx % span;
    const y = surface + 1 + frac * height;
    const w = 1 + (0.5 + frac) * rng(i * 5) * 11;
    const color = i % 3 === 0 ? '#8ae5fc46' : i % 3 === 1 ? '#031f38a8' : '#65cfe02d';
    rect(c, color, x, y, Math.min(end - x, w));
  }
  // Fragmented reflections grow wider towards the viewer.
  const count = river ? floor(span / 18) : 1;
  for (let i = 0; i < count; i++) {
    const x = river ? start + 9 + (i + 0.2) * span / count : end - 15;
    for (let j = 0; j < 17; j++) {
      const d = (rng(i * 86 + j) * 30 + seconds * 1.3) % 27;
      const dx = Math.sin(j * 3 + seconds * 1.7) * (1 + d * 0.09);
      rect(c, j % 3 ? '#ffb46685' : '#ffe3a3b0', x + dx, surface + d, 1 + rng(j) * 4);
    }
  }
  if (risk > 0) rect(c, '#ff793944', start, surface, span, 2);
  if (river && dawn) {
    c.save();
    c.globalAlpha = dawn;
    for (let j = 0; j < 72; j++) {
      const d = (rng(343 + j) * 23 + seconds * 2.5) % 25;
      const x = end * 0.72 + (rng(j * 7) - 0.5) * (d + 40);
      rect(c, j % 4 ? '#ff8e4e9e' : '#fff696e6', x, surface + d, 2 + rng(j) * 10);
    }
    c.restore();
  }
}

function building(c, dam) {
  const { x, width, crest, dx } = dam;
  const left = round(x + width * 0.48), w = round(width * 0.305);
  const top = crest - 24;
  // The travelling gantry and instrument hut.
  rect(c, '#0b1725', x - 1, crest - 5, width + 3, 5);
  for (let u = x + 4; u < x + width; u += 7) rect(c, '#647b88', u, crest - 5, 1, 5);
  rect(c, '#9bb2b4', x, crest - 6, width);
  rect(c, '#081420', left - 3, top - 2, w + 5, 24);
  rect(c, '#446179', left, top + 1, w, 18);
  rect(c, '#263c50', left + 3, top + 11, w - 3, 8);
  rect(c, '#122439', left - 5, top - 3, w + 9, 3);
  rect(c, '#89a9b5', left - 4, top - 4, w + 7);
  for (let i = 0; i < w - 6; i += 6) {
    rect(c, '#201e27', left + 1 + i, top + 2, 6, 8);
    rect(c, i % 4 ? '#ffb451' : '#ffe493', left + i + 2, top + 3, 4, 5);
    rect(c, '#7b4824', left + i + 2, top + 5, 4, 1);
    glow(c, left + i + 4, top + 6, 8, '#ffbb4e41');
  }
  rect(c, '#172433', left + w - 8, top + 11, 6, 10);
  rect(c, '#f7ac50', left + w - 7, top + 12, 3, 3);
  // Radio mast and its guy wires.
  const mast = left + round(w * 0.33);
  line(c, '#173245', mast, top - 22, mast - 9, top - 4);
  line(c, '#173245', mast, top - 22, mast + 10, top - 4);
  rect(c, '#0d1924', mast - 1, top - 26, 2, 22);
  for (let y = top - 21; y < top - 6; y += 5) rect(c, '#69909d', mast - 3, y, 6);
  rect(c, '#fc6763', mast - 1, top - 27, 2, 2);
  glow(c, mast, top - 26, 6, '#ff3b4df5');
  for (const u of [x + 5, round(x + width * 0.345), x + width - 6]) {
    rect(c, '#102436', u, crest - 15, 2, 12);
    rect(c, '#203546', u - 2, crest - 15, 7, 2);
    rect(c, '#fff2b0', u - 1, crest - 13, 5, 2);
    glow(c, u + 1, crest - 12, 10, '#ffc248a8');
  }
  rect(c, '#080f1c', x - 2, crest - 2, width + 5, 7);
  rect(c, '#7896a3', x - 1, crest - 2, width + 3, 2);
  rect(c, '#344c61', x - 1, crest, width + 3, 2);
  for (let u = x + 2; u < x + width - 7; u += 8) {
    line(c, '#d99642', u, crest + 1, u + 3, crest - 2, 2);
  }
  line(c, '#c4dfdb', x + width + 2, crest + 1, x + width + dx + 2, 124);
}

function wall(W, dam) {
  const out = buffer(W, H), c = out.getContext('2d');
  const { x, width, crest, dx } = dam;
  const edge = x + width;
  const to = 128;
  // The dark upstream abutment and a concrete face laid in horizontal lifts.
  rect(c, '#071827', x - 4, crest, width, to - crest + 10);
  for (let y = crest; y < 135; y++) {
    const d = Math.max(0, (y - crest - 18) / (to - crest - 18));
    const off = round(dx * d);
    const light = (y - crest) / (135 - crest);
    const face = tint('#566c7b', '#253748', light);
    rect(c, '#112435', x - 3, y, off + 5);
    rect(c, face, x + off, y, width + 1);
    if ((y - crest) % 9 === 0) {
      rect(c, '#101f2d85', x - 3, y, width + off + 5);
      rect(c, '#a0b0bd35', x + off, y + 1, width + 1);
    }
    if (y < 125) rect(c, '#9fb6bf', edge + off, y, 2);
    for (let i = 0; i < 9; i++) {
      const u = x + rng(i * 67) * width;
      if (rng(i + y) < 0.87) rect(c, '#08263855', u + off, y, 2);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const px = x + i * (width - 7) / 3;
    line(c, '#142438', px, crest + 5, px, crest + 23, 7);
    line(c, '#101e31', px, crest + 21, px + dx - 1, 128, 9);
    line(c, '#485f71', px + 2, crest + 21, px + dx + 1, 128, 5);
    line(c, '#91a5a9', px + 5, crest + 21, px + dx + 4, 128, 2);
    rect(c, '#314658', px + 1, crest + 4, 6, 19);
    rect(c, '#859ba7', px + 4, crest + 4, 3, 19);
    for (let j = crest + 8; j < crest + 20; j += 5) rect(c, '#354a5a', px + 4, j, 3);
    rect(c, '#061221', px - 1, crest + 2, 10, 4);
    rect(c, '#e38a36', px + 2, crest + 4, 4, 2);
  }
  building(c, dam);
  return out;
}

function sluices(c, dam, openings, seconds) {
  const { x, width, crest, dx } = dam;
  const y0 = crest + 8, y1 = crest + 28;
  const face = (width - 7) / 3;
  for (let i = 0; i < 3; i++) {
    const x0 = round(x + 9 + i * face), span = round(face - 10);
    const open = openings[i] / 100;
    const drop = round(mix(y1 - 1, y0 + 1, open));
    rect(c, '#020e1b', x0, y0, span, y1 - y0 + 1);
    rect(c, '#223b50', x0 + 1, y0 + 1, span - 2, drop - y0);
    for (let y = y0 + 2; y < drop; y += 3) rect(c, '#486276', x0 + 1, y, span - 2);
    rect(c, '#a5b4b1', x0 + 1, drop, span - 2, 1);
    rect(c, '#091421', x0 + 1, y0 + 1, 2, drop - y0);
    rect(c, open ? '#ffc057' : '#556978', x0 + span / 2 - 2, y0 - 4, 5, 2);
    if (open) glow(c, x0 + span * 0.5, y0 - 3, 7, '#ff9b376c');

    const spray = round(span * Math.min(1, 0.17 + open * 1.34));
    const fall = 127 - y1;
    for (let j = 0; j <= fall; j++) {
      const u = j / fall;
      const offset = round(2 + dx * (0.14 + u * 0.81));
      rect(c, '#112a3e', x0 + offset - 1, y1 + j, span);
      if (!open) continue;
      const wx = x0 + offset + floor((span - spray) / 2);
      const base = j < 4 ? '#72e3ea' : '#41a6c1';
      rect(c, base, wx, y1 + j, spray);
      rect(c, '#c1f5ee', wx, y1 + j);
      rect(c, '#277796', wx + 1, y1 + j, Math.max(1, spray * 0.14));
      rect(c, '#9ce7ed', wx + spray - 2, y1 + j, 2);
      const phase = floor(seconds * (24 + open * 22 + i * 2));
      for (let k = 0; k < spray - 3; k += 3) {
        const n = rng(i * 10 + k * 322 + floor((j - phase + k) / 6));
        if (n > 0.48) rect(c, n > 0.65 ? '#b5f6f7' : '#297991', wx + k + 1, y1 + j, 2);
      }
    }
    if (!open) continue;
    const foam = x0 + dx + span / 2;
    for (let j = 0; j < 90; j++) {
      const f = (rng(j * 8) + seconds * (0.7 + rng(j + 17) * 0.6)) % 1;
      const spread = rng(j * 14 + i) - 0.5;
      const xx = foam + spread * (spray + 16 * f) + 8 * f;
      const yy = 126 + 6 * f - 17 * f * (1 - f) * (0.9 + open) * rng(i * 32 + j);
      rect(c, j % 3 ? '#b8efeb' : '#61c4d7', xx, yy, 1 + f * 5, j % 4 ? 1 : 2);
    }
    for (let j = 0; j < 17; j++) {
      const t = (rng(j + i * 3) + seconds * 1.8) % 1;
      const xx = foam + (rng(j * 2) - 0.5) * (spray + 11) + 7 * t;
      rect(c, '#ddfbf4', xx, 126 - t * (1 - t) * (21 + open * 33));
    }
  }
}

function staffWalk(c, dam, seconds, walking, staff, walkTime = WALK) {
  const pillar = dam.x - 15;
  if (walking) {
    // At the instant the marker reaches the staff, the sample is taken
    // and the console unlocks. A lantern shows progress even at phone scale.
    const u = 1 - walking / walkTime;
    const x = mix(dam.x + dam.width * 0.62, pillar + 4, u);
    const y = dam.crest - 2;
    const stride = Math.sin(seconds * 22);
    rect(c, '#102232', pillar - 2, y - 1, 21, 3);
    rect(c, '#a08a6d', pillar - 2, y - 1, 21, 1);
    line(c, '#071421', x - 1, y - 4, x - stride * 3, y - 1, 2);
    line(c, '#071421', x + 1, y - 4, x + stride * 3, y - 1, 2);
    rect(c, '#071421', x - 3, y - 11, 7, 9);
    rect(c, '#f49a31', x - 2, y - 9, 5, 6);
    rect(c, '#ffd676', x - 2, y - 6, 5);
    rect(c, '#ffd1a3', x - 2, y - 11, 3, 3);
    rect(c, '#ffb338', x - 2, y - 13, 5, 2);
    rect(c, '#ffdf74', x - 3, y - 12, 6);
    line(c, '#ec912f', x, y - 8, x - 5, y - 7, 2);
    rect(c, '#fffa9d', x - 6, y - 7, 2, 4);
    glow(c, x - 5, y - 5, 12, '#ffc937a0');
  }
  if (staff) {
    glow(c, pillar + 1, dam.crest + 2, 25, '#ffc442aa');
    rect(c, '#fff8c5', pillar - 3, dam.crest - 5, 7, 3);
  }
}

// The live station and the report have different aspect ratios. Keep the two
// most recent panels separate so dragging a report doesn't rebuild the sky.
const scenes = [null, null];
function prepare(W, light, ending) {
  const slot = ending ? 1 : 0;
  let cache = scenes[slot];
  if (cache?.W !== W) {
    const x = round(W * 0.43);
    const width = Math.min(161, round(W * 0.235));
    const dx = round(width * 0.17);
    const dam = { x, width, crest: 57, dx, end: x + width + dx + 5 };
    scenes[slot] = cache = { W, dam, frame: buffer(W, H), masonry: wall(W, dam) };
  }
  if (cache.light !== light) {
    cache.sky = nightSky(W, cache.dam, light);
    cache.light = light;
  }
  return cache;
}

// A sheet spilling over the service deck only appears after a confirmed loss.
function overtopping(c, dam, seconds) {
  const { x, crest, width, dx } = dam;
  for (let j = 0; j < width * 0.64; j++) {
    const u = x - 5 + j;
    const y = crest - 4 + Math.sin(j * 0.4 + seconds * 7) * 1.8;
    const length = Math.min(74, 14 + (1 - j / (width * 0.64)) * 100 + 18 * rng(j));
    const ink = j % 4 ? '#53c6d9d9' : '#b5ebead9';
    line(c, ink, u, y, u + dx * (length / 76), y + length, 2);
    rect(c, '#eaffff', u, y, 2, 1 + rng(j) * 3);
    if (j % 3) {
      const fall = (seconds * 48 + rng(j * 7) * 80) % length;
      rect(c, '#c2faffca', u + dx * (fall / 76), y + fall, 2, 3 + rng(j) * 9);
    }
    if (j % 2) rect(c, '#c0ffff', u - 3, y - 1 - rng(j) * 6, 2, 2);
  }
}

// A bad indication can go above the deck or below the zero mark. Limit
// the diagram only at the physical edges of the pixel canvas.
export function poolSurface(crestY, metres) {
  return Math.max(2, Math.min(H - 3, round(crestY + (CREST - metres) * 6.1)));
}

export function drawLandscape(ctx, bounds, data) {
  const { x, y, w, h } = bounds;
  const W = Math.max(344, Math.min(1060, round(w / h * H)));
  const { seconds, toDawn, inflow, outflow, openings, claim, title, risk, motion, ending } = data;
  const dawn = daylight(toDawn);
  const { frame, dam, sky, masonry } = prepare(W, round(dawn * 12) / 12, ending);
  const c = frame.getContext('2d');
  const t = motion ? seconds : 1;
  c.drawImage(sky, 0, 0);
  const flash = title ? 0.86 : motion && t % 21.3 < 0.23 && inflow > 96 ? 0.78 : 0;
  if (flash) bolt(c, W, flash);
  // The pool is a *diagram*. Only the selected claim controls its height.
  const surface = n => poolSurface(dam.crest, n);
  const pool = surface(claim);
  water(c, 0, dam.x, pool, t, false, 0, dawn);
  const river = ending === 'flood' ? 91 : round(122 - Math.min(1.45, outflow / RIVER_LIMIT) * 5 - risk * 10);
  water(c, dam.x - 2, W, river, t, true, risk, dawn);
  if (ending === 'flood') {
    for (let i = 0; i < W * 0.3; i++) {
      const dx = (rng(202 + i) * W + seconds * 27) % (W - dam.end);
      rect(c, i % 3 ? '#affbff88' : '#ffffffca', dam.end + dx, river + rng(i) * 10, 1 + rng(i * 3) * 5);
    }
  }
  c.drawImage(masonry, 0, 0);
  sluices(c, dam, openings, t);
  if (ending === 'overtop') overtopping(c, dam, t);
  staffWalk(c, dam, t, data.walking, data.staff, data.walkTime);

  for (let i = 0; i < 11; i++) {
    const px = W - 1 - rng(i) * Math.min(38, W * 0.09);
    pine(c, px, H + 4, 21 + 60 * rng(i + 14), '#06131e', '#102838', i);
  }
  for (let i = 0; i < 5; i++) pine(c, i * 5, H + 3, 54 * rng(i * 3) + 12, '#04121d', '#122635', i);
  const drops = round(W * (0.12 + inflow / 485) * (1 - dawn));
  for (let i = 0; i < drops; i++) {
    const speed = 64 + 116 * rng(i + 20);
    const u = ((rng(i + 530) * W - t * speed * 0.32) % W + W) % W;
    const v = (rng(i + 500) * H + t * speed) % H;
    const ink = i % 4 ? '#b7e5ff36' : '#b7e5ff66';
    rect(c, ink, u, v, 1, 2);
    if (i % 3) rect(c, ink, u - 1, v + 2, 1, 2);
    if (u < dam.x && v > pool && i % 3 === 0) rect(c, '#acf0fd7e', u - 1, v, 3);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(frame, x, y, w, h);
  ctx.restore();
  return {
    waterY: y + pool / H * h, crestY: y + dam.crest / H * h, damX: x + w * dam.x / W,
    levelY: n => y + surface(n) / H * h,
  };
}
