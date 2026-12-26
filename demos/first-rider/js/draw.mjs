// Ink-outline drawing helpers, Bob, particles. All sizes are in the 1280x720 stage.
export const INK = "#1c1412", TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ramp = (t, a, b) => clamp((t - a) / (b - a)); // 0 before a, 1 after b
export const wob = (t, f, p = 0) => Math.sin(t * f * TAU + p);
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

const glowCache = {};
export function glow(c, x, y, r, color = "255,196,92", a = 1) {
  const k = color;
  if (!glowCache[k]) {
    const g = canvas(128, 128), q = g.getContext("2d"), z = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    z.addColorStop(0, `rgba(${color},.85)`); z.addColorStop(0.25, `rgba(${color},.35)`); z.addColorStop(1, `rgba(${color},0)`);
    q.fillStyle = z; q.fillRect(0, 0, 128, 128); glowCache[k] = g;
  }
  c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha *= clamp(a); c.drawImage(glowCache[k], x - r, y - r, r * 2, r * 2); c.restore();
}
export function ink(c, fill, lw = 3, stroke = INK) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = c.lineCap = "round"; c.stroke(); }
}
export function poly(c, pts, fill, lw = 3) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); ink(c, fill, lw); }
export function line(c, pts, color, lw) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineJoin = c.lineCap = "round"; c.strokeStyle = color; c.lineWidth = lw; c.stroke(); }
export function rope(c, pts, color, lw) { line(c, pts, INK, lw + 3.5); line(c, pts, color, lw); }
export function box(c, x, y, w, h, r, fill, lw = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); ink(c, fill, lw); }
export function disc(c, x, y, r, fill, lw = 3, ry = r) { c.beginPath(); c.ellipse(x, y, Math.abs(r), Math.abs(ry), 0, 0, TAU); ink(c, fill, lw); }
export function bulb(c, x, y, r = 5, on = 1) {
  if (on > 0.05) glow(c, x, y, r * 4.2, "255,190,80", 0.75 * on);
  c.beginPath(); c.arc(x, y, r, 0, TAU); ink(c, on > 0.5 ? "#fff0b4" : "#7d6a50", 1.5);
}
export function chain(c, x1, y1, x2, y2, lw = 3, sag = 0) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
  const go = () => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); };
  c.save(); c.lineCap = "round"; go(); c.strokeStyle = INK; c.lineWidth = lw + 2.5; c.stroke();
  c.setLineDash([lw * 1.9, lw * 1.5]); go(); c.strokeStyle = "#a39c90"; c.lineWidth = lw; c.stroke(); c.restore();
}
export function gear(c, x, y, r, a, teeth = 12, fill = "#8b8984", { missing = [], crack = false, lw = 3, hub = "#5f5b57" } = {}) {
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
  const step = TAU / teeth, ri = r * 0.82;
  for (let i = 0; i < teeth; i++) {
    const q = i * step, gone = missing.includes(i);
    c.arc(0, 0, ri, q, q + step * 0.45);
    if (gone) c.arc(0, 0, ri * 0.93, q + step * 0.5, q + step * 0.95);
    else { c.lineTo(Math.cos(q + step * 0.53) * r, Math.sin(q + step * 0.53) * r); c.lineTo(Math.cos(q + step * 0.87) * r, Math.sin(q + step * 0.87) * r); }
  }
  c.closePath(); ink(c, fill, lw);
  c.beginPath(); c.arc(0, 0, ri * 0.72, 0, TAU); ink(c, "rgba(255,255,255,.1)", lw * 0.6);
  for (let i = 0; i < 5; i++) { const q = (i * TAU) / 5; disc(c, Math.cos(q) * ri * 0.5, Math.sin(q) * ri * 0.5, r * 0.1, "#2b2523", lw * 0.6); }
  disc(c, 0, 0, r * 0.2, hub, lw * 0.8); disc(c, 0, 0, r * 0.07, "#1c1412", 0);
  if (crack) line(c, [[-r * 0.1, -r * 0.2], [r * 0.12, -r * 0.4], [-r * 0.02, -r * 0.55], [r * 0.14, -r * 0.8]], INK, lw * 1.2);
  c.restore();
}
// Light from the upper left over whatever was just drawn as a path-shaped area
export function shade(c, x, y, w, h, a = 0.25) {
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, `rgba(255,235,190,${a * 0.6})`); g.addColorStop(0.5, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(10,5,30,${a})`);
  c.fillStyle = g; c.fill();
}

// Bob. Origin: where he sits. About 105 tall with his hat on.
// mood: calm happy scared dizzy flat   arms: bar up hat wave   look: -1..1
export function bob(c, x, y, s = 1, { mood = "calm", hat = true, arms = "bar", look = 0, lookY = 0, rot = 0, t = 0, dark = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const shake = mood === "scared" ? wob(t, 17) * 1.2 : 0; c.translate(shake, 0);
  const arm = (side) => {
    const sx = side * 27, sy = -36;
    const to = { bar: [side * 21, -13], up: [side * (42 + wob(t, 5, side) * 6), -92 + wob(t, 6, side) * 5], hat: [side * 29, -86], wave: side > 0 ? [45 + wob(t, 2.2) * 9, -82] : [-21, -13] }[arms];
    const bend = arms === "bar" || (arms === "wave" && side < 0) ? [side * 41, -20] : [side * 46, -56];
    c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(bend[0], bend[1], to[0], to[1]);
    c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = "#ece6d8"; c.lineWidth = 6; c.stroke();
    disc(c, to[0], to[1], 6.5, "#c9c4b8", 2.4);
  };
  if (arms !== "bar") arm(-1), arm(1);
  c.beginPath(); c.moveTo(0, -90); c.bezierCurveTo(27, -90, 35, -52, 34, -30); c.bezierCurveTo(33, -6, 20, 2, 0, 2); c.bezierCurveTo(-20, 2, -33, -6, -34, -30); c.bezierCurveTo(-35, -52, -27, -90, 0, -90); c.closePath();
  ink(c, "#f4eee0", 3); shade(c, -34, -90, 68, 92, 0.3);
  // belt
  c.beginPath(); c.moveTo(-34, -24); c.quadraticCurveTo(0, -14, 34, -24); c.lineTo(33, -13); c.quadraticCurveTo(0, -3, -33, -13); c.closePath(); ink(c, "#7a4a2b", 2.4);
  box(c, -6, -20, 12, 11, 2, "#c99a4a", 2);
  // visor
  c.beginPath(); c.roundRect(-25, -72, 50, 29, 13); ink(c, "#0b0a0f", 2.6);
  const eye = (ex) => {
    const px = ex + look * 4, py = -58 + lookY * 3;
    c.fillStyle = c.strokeStyle = "#eafcff"; c.lineWidth = 3.4; c.lineCap = "round";
    if (mood === "happy") { c.beginPath(); c.arc(px, py + 3, 5.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (mood === "flat") { c.beginPath(); c.moveTo(px - 5.5, py); c.lineTo(px + 5.5, py); c.stroke(); }
    else if (mood === "dizzy") { c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 26; i++) { const q = i * 0.55 + t * 7, r = i * 0.3; c.lineTo(px + Math.cos(q) * r, py + Math.sin(q) * r); } c.stroke(); }
    else if (mood === "scared") { c.beginPath(); c.arc(px, py, 9.2, 0, TAU); c.fill(); c.fillStyle = "#0b0a0f"; c.beginPath(); c.arc(px + look * 3 + wob(t, 9) * 0.7, py + lookY * 3, 2.7, 0, TAU); c.fill(); }
    else { c.beginPath(); c.ellipse(px, py, 5.4, 7.2 * (t % 3.7 < 0.13 ? 0.12 : 1), 0, 0, TAU); c.fill(); }
  };
  eye(-10.5); eye(10.5);
  if (dark < 0.5) glow(c, 0, -58, 34, "190,240,255", 0.28);
  if (hat) hardhat(c, 0, -72, 1);
  if (arms === "bar") arm(-1), arm(1);
  if (arms === "hat") for (const e of [-1, 1]) disc(c, e * 29, -86, 6.5, "#c9c4b8", 2.4);
  c.restore();
}
export function hardhat(c, x, y, s = 1, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.beginPath(); c.moveTo(-29, 0); c.bezierCurveTo(-29, -38, 29, -38, 29, 0); c.closePath(); ink(c, "#f08a24", 3); shade(c, -29, -30, 58, 34, 0.35);
  c.beginPath(); c.moveTo(-7, -28); c.quadraticCurveTo(-9, -12, -8, -1); c.moveTo(7, -28); c.quadraticCurveTo(9, -12, 8, -1); ink(c, null, 2);
  c.beginPath(); c.moveTo(-37, 3); c.quadraticCurveTo(0, -9, 37, 3); c.quadraticCurveTo(0, 7, -37, 3); c.closePath(); ink(c, "#d9741a", 3);
  c.restore();
}

export class Fx {
  constructor() { this.p = []; }
  add(o) { this.p.push({ vx: 0, vy: 0, g: 0, life: 1, t: 0, r: 5, rot: Math.random() * 6, vr: 0, drag: 0, ...o }); if (this.p.length > 520) this.p.shift(); }
  burst(kind, x, y, n, { speed = 300, up = 0, spread = TAU, dir = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const a = dir + (Math.random() - 0.5) * spread, v = speed * (0.3 + Math.random() * 0.7);
      const o = { kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, vr: (Math.random() - 0.5) * 16 };
      if (kind === "spark") Object.assign(o, { g: 700, life: 0.35 + Math.random() * 0.5, r: 2 + Math.random() * 2.5 });
      if (kind === "smoke") Object.assign(o, { g: -90, life: 1.1 + Math.random() * 1.3, r: 14 + Math.random() * 20, drag: 1.8, shade: 40 + Math.random() * 60 });
      if (kind === "dust") Object.assign(o, { g: -30, life: 0.8 + Math.random() * 0.8, r: 12 + Math.random() * 16, drag: 3, shade: 0 });
      if (kind === "bolt") Object.assign(o, { g: 900, life: 2.2, r: 5 + Math.random() * 4 });
      if (kind === "popcorn") Object.assign(o, { g: 620, life: 2.4, r: 5 + Math.random() * 5 });
      if (kind === "dirt") Object.assign(o, { g: 1100, life: 1.6, r: 4 + Math.random() * 9 });
      if (kind === "drop") Object.assign(o, { g: 900, life: 1.1, r: 3 + Math.random() * 5 });
      if (kind === "plank") Object.assign(o, { g: 900, life: 2.4, r: 14 + Math.random() * 18 });
      if (kind === "star") Object.assign(o, { g: 30, life: 1 + Math.random(), r: 3 + Math.random() * 4, drag: 1.5 });
      this.add(o);
    }
  }
  step(dt) {
    for (const p of this.p) { p.t += dt; p.vy += p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.floor !== undefined && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; } }
    this.p = this.p.filter((p) => p.t < p.life);
  }
  draw(c) {
    for (const p of this.p) {
      const a = 1 - p.t / p.life;
      c.save(); c.translate(p.x, p.y);
      if (p.kind === "spark") { c.globalCompositeOperation = "lighter"; line(c, [[0, 0], [-p.vx * 0.03, -p.vy * 0.03]], `rgba(255,${160 + a * 90},${80 * a},${a})`, p.r); }
      else if (p.kind === "smoke" || p.kind === "dust") { c.globalAlpha = Math.min(0.62, a); const q = p.kind === "dust" ? "#a88f6c" : `rgb(${p.shade},${p.shade - 6},${p.shade - 4})`; c.beginPath(); c.arc(0, 0, p.r * (1 + p.t * 1.5), 0, TAU); ink(c, q, 2, "rgba(20,12,10,.45)"); }
      else {
        c.rotate(p.rot); c.globalAlpha = Math.min(1, a * 4);
        if (p.kind === "bolt") { box(c, -p.r * 0.4, -p.r * 0.5, p.r * 0.8, p.r * 2, 1, "#9a948b", 1.8); box(c, -p.r, -p.r, p.r * 2, p.r * 0.9, 2, "#c4beb2", 1.8); }
        if (p.kind === "popcorn") { c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(0, 0); c.arc(Math.cos(i * 1.6) * p.r * 0.6, Math.sin(i * 1.6) * p.r * 0.6, p.r * 0.75, 0, TAU); } ink(c, null, 3); c.fillStyle = "#fff3c9"; c.fill(); }
        if (p.kind === "dirt") poly(c, [[-p.r, -p.r * 0.4], [p.r * 0.5, -p.r], [p.r, p.r * 0.6], [-p.r * 0.4, p.r]], "#5a4330", 2);
        if (p.kind === "drop") { c.beginPath(); c.arc(0, 0, p.r, 0, TAU); ink(c, "#8fc7d6", 1.6); }
        if (p.kind === "plank") box(c, -p.r, -4, p.r * 2, 9, 1, "#8a5a34", 2.2);
        if (p.kind === "star") { c.globalCompositeOperation = "lighter"; glow(c, 0, 0, p.r * 3.2, "255,220,140", a); }
      }
      c.restore();
    }
  }
}
export function text(c, s, x, y, { size = 24, font = "Hand", color = "#2a1a12", align = "center", stroke = null, lw = 6, base = "middle", weight = "" } = {}) {
  c.font = `${weight} ${size}px ${font}, "Trebuchet MS", sans-serif`; c.textAlign = align; c.textBaseline = base;
  if (stroke) { c.lineJoin = "round"; c.strokeStyle = stroke; c.lineWidth = lw; c.strokeText(s, x, y); }
  c.fillStyle = color; c.fillText(s, x, y);
}
export function wrap(c, s, width, size, font = "Hand") {
  c.font = `${size}px ${font}, "Trebuchet MS", sans-serif`;
  const out = []; let l = "";
  for (const w of s.split(" ")) { const n = l ? `${l} ${w}` : w; if (l && c.measureText(n).width > width) { out.push(l); l = w; } else l = n; }
  if (l) out.push(l);
  return out;
}
