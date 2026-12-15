// A small set of Canvas primitives shared by the console and night report.
export const P = {
  ground: '#060f17', body: '#172936', dark: '#081621', line: '#354d5b',
  edge: '#526b76', white: '#f0f3e8', cream: '#fff1cb', faint: '#7795a4',
  muted: '#a3bbc4', teal: '#52e4ce', ice: '#8adbff', amber: '#ffbc57',
  gold: '#ffe1a0', red: '#ff7967', orange: '#ff9c5e', black: '#06101a',
  gauges: ['#64e4ed', '#ffd176', '#c4abff'],
};
export const clip = (x, a, b) => Math.max(a, Math.min(b, x));
export const cx = b => b.x + b.w / 2;
export const cy = b => b.y + b.h / 2;
export const right = b => b.x + b.w;
export const end = b => b.y + b.h;
export const inset = (r, px, py = px) => ({ x: r.x + px, y: r.y + py, w: r.w - px * 2, h: r.h - py * 2 });
export const box = (x, y, w, h) => ({ x, y, w, h });
export const pad2 = n => String(n).padStart(2, '0');
export const clockText = seconds => pad2(Math.floor(seconds / 60)) + ':' + pad2(Math.floor(seconds) % 60);
export const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2);
export const letter = i => 'ABC'[i];

export function buffer(w, h) {
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h)
    : document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

export function fill(c, r, color) {
  c.fillStyle = color;
  c.fillRect(r.x, r.y, r.w, r.h);
}
export function line(c, x1, y1, x2, y2, color, size = 1) {
  c.strokeStyle = color;
  c.lineWidth = size;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
export function path(c, points, ink, size = 1, solid = false) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  if (solid) {
    c.closePath();
    c.fillStyle = ink;
    c.fill();
  } else {
    c.lineWidth = size;
    c.strokeStyle = ink;
    c.stroke();
  }
}
export function disk(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
export function fade(c, r, a, b, horizontal = false) {
  const g = c.createLinearGradient(r.x, r.y, horizontal ? right(r) : r.x, horizontal ? r.y : end(r));
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
export function stroke(c, r, color, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.strokeRect(r.x + width / 2, r.y + width / 2, r.w - width, r.h - width);
}
export function scissor(c, r) {
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
}
export function type(c, text, x, y, size, color, align = 'left', max = 10000, mono = false, weight = 700) {
  if (max <= 0 || size <= 0) return;
  const font = mono ? '"DejaVu Sans Mono", Consolas, monospace' : 'Arial, Helvetica, sans-serif';
  c.font = weight + ' ' + (Math.round(size * 10) / 10) + 'px ' + font;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(String(text), x, y, max);
}
export function number(c, text, x, y, size, color, align, max) {
  type(c, text, x, y, size, color, align, max, true);
}
export function recessed(c, b, color = P.dark) {
  fill(c, b, color);
  stroke(c, b, '#030c14');
  line(c, b.x + 1, end(b) - 0.5, right(b) - 1, end(b) - 0.5, '#354b59');
}
export function metal(c, b, border = P.line, bright = false) {
  fill(c, b, fade(c, b, bright ? '#284556' : '#203645', bright ? '#183141' : '#152735'));
  stroke(c, b, border);
  line(c, b.x + 1, b.y + 1.5, right(b) - 1, b.y + 1.5, '#93c8e11e');
  line(c, b.x, end(b) - 1.5, right(b), end(b) - 1.5, '#00000042');
}
export function screw(c, x, y, r = 3) {
  disk(c, x, y + 0.8, r + 0.75, '#617480');
  disk(c, x, y, r + 1, '#09121a');
  disk(c, x, y, r - 0.35, '#344b59');
  line(c, x - r * 0.52, y + r * 0.52, x + r * 0.52, y - r * 0.52, '#0f202d', 1.2);
}
export function button(c, b, tone = 'steel', hover = false, down = false) {
  const bright = tone === 'gold', alert = tone === 'red';
  const low = bright ? '#996228' : alert ? '#8a372a' : '#071723';
  const h = Math.min(4, b.h * 0.076);
  const plate = box(b.x + 1, b.y + 1 + (down ? h : 0), b.w - 2, b.h - h - 2);
  fill(c, b, '#050e15');
  fill(c, inset(b, 1), low);
  const hi = bright ? hover ? '#ffe4a0' : '#ffda82'
    : alert ? '#ffae87' : hover ? '#486376' : '#354f61';
  const lo = bright ? '#ffac3a' : alert ? '#ff745e' : hover ? '#263c50' : '#203443';
  fill(c, plate, fade(c, plate, down ? lo : hi, down ? hi : lo));
  stroke(c, plate, bright ? '#ffe89c' : alert ? '#ffe0c5' : hover ? '#97bcca' : '#496071');
  line(c, plate.x + 1, plate.y + 1.5, right(plate) - 1, plate.y + 1.5, '#ffffff28');
  return plate;
}
export function stripes(c, r, color, step = 9) {
  scissor(c, r);
  for (let x = r.x - r.h; x < right(r); x += step) {
    line(c, x, end(r) + 1, x + r.h + 2, r.y - 1, color, step * 0.36);
  }
  c.restore();
}
export function icon(c, id, x, y, s, color) {
  c.save();
  c.translate(x, y);
  c.scale(s / 24, s / 24);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const seg = (...pts) => path(c, pts, color, 2.2);
  const tile = (a, b, w, h) => fill(c, box(a, b, w, h), color);
  if (id === 'pause') {
    tile(-7, -8, 5, 16);
    tile(2, -8, 5, 16);
  } else if (id === 'play') {
    path(c, [[-6, -9], [9, 0], [-6, 9]], color, 1, true);
  } else if (id === 'speaker' || id === 'mute') {
    path(c, [[-10, -3], [-6, -3], [0, -8], [0, 8], [-6, 3], [-10, 3]], color, 1, true);
    if (id === 'mute') {
      seg([4, -3], [10, 3]);
      seg([4, 3], [10, -3]);
    } else {
      seg([4, -4], [6, 0], [4, 4]);
      seg([7, -7], [9, -4], [10, 0], [9, 4], [7, 7]);
    }
  } else if (id === 'rain') {
    seg([-9, 2], [-11, -1], [-10, -5], [-6, -6], [-3, -10], [2, -10],
      [5, -6], [9, -5], [11, -1], [9, 2], [-9, 2]);
    for (let i = -4; i < 10; i += 6) seg([i, 6], [i - 2, 10]);
  } else if (id === 'staff') {
    seg([-6, 8], [-6, -10], [4, -10], [4, 8]);
    for (let i = -6; i <= 5; i += 4) seg([-6, i], [-2, i]);
    seg([-11, 9], [-7, 7], [-2, 9], [3, 7], [8, 9], [11, 7]);
  } else if (id === 'sun') {
    seg([-11, 5], [11, 5]);
    seg([-6, 5], [-5, 0], [0, -2], [5, 0], [6, 5]);
    seg([0, -6], [0, -10]);
    seg([-9, -6], [-6, -4]);
    seg([9, -6], [6, -4]);
    seg([-6, 9], [6, 9]);
  } else if (id === 'in' || id === 'out') {
    const d = id === 'in' ? 1 : -1;
    seg([0, -10 * d], [0, 3 * d]);
    seg([-6, -2 * d], [0, 4 * d], [6, -2 * d]);
    seg([-8, 6 * d], [-8, 9 * d], [8, 9 * d], [8, 6 * d]);
  } else if (id === 'home') {
    seg([-10, 0], [0, -9], [10, 0]);
    seg([-7, -1], [-7, 8], [7, 8], [7, -1]);
    tile(-2, 2, 4, 6);
  } else if (id === 'chart') {
    seg([-10, -8], [-10, 8], [10, 8]);
    seg([-7, 2], [-3, -2], [1, 1], [6, -7], [10, -4]);
  } else if (id === 'plus' || id === 'minus') {
    tile(-8, -1.5, 16, 3);
    if (id === 'plus') tile(-1.5, -8, 3, 16);
  } else if (id === 'close') {
    seg([-7, -7], [7, 7]);
    seg([-7, 7], [7, -7]);
  } else if (id === 'restart') {
    seg([-10, 0], [-6, -6], [0, -8], [7, -5], [9, 1], [6, 7], [0, 9], [-6, 7]);
    seg([-10, -7], [-10, 0], [-3, 0]);
  }
  c.restore();
}
