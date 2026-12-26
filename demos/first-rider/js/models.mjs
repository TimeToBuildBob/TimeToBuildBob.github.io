// The five rides, drawn from separate parts. Origin: middle of the base, on the ground; up is negative.
import { INK, TAU, clamp, lerp, wob, ink, poly, line, rope, box, disc, bulb, chain, gear, shade, bob, glow, text } from "./draw.mjs";

const RED = "#b5342b", CREAM = "#efd9a7", WOOD = "#8a5a34", DARKWOOD = "#5d3a24", STEEL = "#7f8588", TEAL = "#2c6f73", GOLD = "#d9a441";
const stripe = (i) => (i % 2 ? RED : CREAM);

// ---------- swing carousel ----------
export function seat(c, x, y, s, b, { rot = 0, front = true } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  box(c, -34, -42, 68, 46, 7, "#6b4529", 3); // back rest
  if (b) bob(c, 0, 6, 0.92, b);
  if (front) { box(c, -38, -8, 76, 31, 6, RED, 3); shade(c, -38, -8, 76, 31, 0.35); box(c, -29, -2, 58, 18, 4, CREAM, 2); disc(c, 0, 7, 6, GOLD, 2); }
  c.restore();
}
export function carousel(c, st) {
  const { rot = 0, swing = 0.05, H = 385, L = 170, tilt = 0, lit = 1, off = null, bobSeat = null, gone = null, snapped = false, noRoof = false, wrap = 0, t = 0 } = st;
  const R = 235, ry = 36, n = 10, seats = [];
  const base = () => {
    disc(c, 0, -8, 205, "#4b3a35", 3, 34); disc(c, 0, -20, 205, "#8d6b4b", 3, 34);
    poly(c, [[-92, -22], [92, -22], [70, -110], [-70, -110]], RED); for (const k of [-0.55, 0, 0.55]) poly(c, [[k * 92 - 15, -22], [k * 92 + 15, -22], [k * 70 + 11, -110], [k * 70 - 11, -110]], CREAM, 2);
    for (let i = 0; i < 9; i++) bulb(c, -84 + i * 21, -114, 4.4, lit * (0.5 + 0.5 * wob(t, 1.5, i)));
    poly(c, [[-42, -112], [42, -112], [30, -H], [-30, -H]], "#a8442f"); for (let y = -140; y > -H; y -= 56) poly(c, [[-40, y], [40, y - 26], [39, y - 44], [-39, y - 18]], CREAM, 2);
  };
  const place = () => { c.translate(off?.x ?? 0, -H + (off?.y ?? 0)); c.rotate(tilt + (off?.rot ?? 0)); c.scale(off?.s ?? 1, off?.s ?? 1); };
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n, dx = Math.cos(a), dz = Math.sin(a), LL = L * (1 - wrap * 0.75);
    const ax = R * 0.88 * dx, ay = ry * 0.88 * dz + 4, out = Math.sin(swing) * LL - wrap * R * 0.62;
    seats.push({ i, dz, ax, ay, x: ax + out * dx, y: ay + Math.cos(swing) * LL + out * dz * 0.16, s: 0.74 + 0.17 * dz });
  }
  const drawSeat = (q) => {
    const mine = q.i === 0 && bobSeat, w = 17 * q.s, lean = Math.atan2(q.ax - q.x, q.y - q.ay);
    if (q.i === 0 && gone) { chain(c, q.ax - w, q.ay, q.ax - w + 26 * wob(t, 1.6), q.ay + 85, 3); if (!snapped) chain(c, q.ax + w, q.ay, q.ax + w - 20 * wob(t, 1.4), q.ay + 120, 3); return; }
    chain(c, q.ax - w, q.ay, q.x - w * 1.5, q.y - 14, 3); chain(c, q.ax + w, q.ay, q.x + w * 1.5, q.y - 14, 3);
    seat(c, q.x, q.y, q.s, mine ? bobSeat : null, { rot: lean });
    if (mine) st.at = toStage(c, q.x, q.y - 40);
  };
  const roof = () => {
    const pt = (a, y = 0, k = 1) => [R * k * Math.cos(a), ry * k * Math.sin(a) + y], seg = 20;
    const order = [...Array(seg).keys()].sort((a, b) => Math.sin(rot * 0.999 + ((a + 0.5) * TAU) / seg) - Math.sin(rot * 0.999 + ((b + 0.5) * TAU) / seg));
    for (const i of order) { const a = rot + (i * TAU) / seg, b = a + TAU / seg; poly(c, [[0, -172], pt(a, -58), pt(b, -58)], stripe(i), 2); }
    c.beginPath(); c.moveTo(0, -172); c.lineTo(-R, -58); c.quadraticCurveTo(0, -58 + ry * 2, R, -58); c.closePath(); shade(c, -R, -172, R * 2, 150, 0.4);
    for (const i of order) {
      const a = rot + (i * TAU) / seg, b = a + TAU / seg; if (Math.sin((a + b) / 2) < -0.05) continue;
      const [x1, y1] = pt(a), [x2, y2] = pt(b), m = [(x1 + x2) / 2, (y1 + y2) / 2];
      c.beginPath(); c.moveTo(x1, y1 - 62); c.quadraticCurveTo(m[0], m[1] - 82, x2, y2 - 62); c.lineTo(x2, y2 + 6); c.lineTo(x1, y1 + 6); c.closePath(); ink(c, i % 2 ? "#8f2a26" : "#c79a5a", 2.6);
      disc(c, m[0], m[1] - 28, Math.max(2, Math.abs(x2 - x1) * 0.28), i % 2 ? GOLD : RED, 2, 15);
      bulb(c, x1, y1 + 4, 4.6, lit * (wob(t, 2, i * 2.1) > -0.35)); bulb(c, m[0], m[1] - 71, 4.2, lit * (wob(t, 2, i * 2.1 + 2) > -0.35));
    }
    line(c, [[0, -172], [0, -214]], INK, 5); poly(c, [[2, -214], [44 + wob(t, 1.2) * 4, -202], [2, -190]], RED, 2.4);
  };
  base();
  c.save(); place();
  if (!noRoof) seats.filter((q) => q.dz < 0).sort((a, b) => a.dz - b.dz).forEach(drawSeat);
  c.restore();
  c.save(); if (!off) { poly(c, [[-37, -118], [37, -118], [30, -H], [-30, -H]], "#a8442f"); for (let y = -140; y > -H; y -= 56) poly(c, [[-37, y], [37, y - 24], [36, y - 42], [-36, y - 18]], CREAM, 2); } c.restore();
  c.save(); place(); roof(); seats.filter((q) => q.dz >= 0).sort((a, b) => a.dz - b.dz).forEach(drawSeat); c.restore();
}
export function toStage(c, x, y) { const m = c.getTransform().multiply(new DOMMatrix([1, 0, 0, 1, x, y])); return [m.e, m.f]; }

// ---------- Ferris wheel ----------
export const WHEEL_R = 225;
export function gondola(c, x, y, s, b, { rot = 0, color = TEAL } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); // hangs from its origin
  line(c, [[-37, 22], [-33, 74]], INK, 6); line(c, [[37, 22], [33, 74]], INK, 6); line(c, [[0, 0], [0, 14]], INK, 6);
  c.beginPath(); c.moveTo(-48, 26); c.quadraticCurveTo(0, -14, 48, 26); c.closePath(); ink(c, CREAM); c.beginPath(); c.moveTo(-20, 26); c.quadraticCurveTo(0, -30, 20, 26); c.closePath(); ink(c, RED, 2.4);
  if (b) bob(c, 0, 92, 0.86, b);
  c.beginPath(); c.moveTo(-46, 70); c.lineTo(46, 70); c.quadraticCurveTo(44, 122, 0, 124); c.quadraticCurveTo(-44, 122, -46, 70); c.closePath(); ink(c, color); shade(c, -46, 70, 92, 54, 0.35);
  box(c, -50, 64, 100, 11, 5, GOLD, 2.6);
  c.restore();
}
export function ferris(c, st) {
  const { rot = 0, sway = () => 0, lit = 1, t = 0, wheel = null, bobSeat = null, gone = false, hub = [0, -300], legsOnly = false } = st;
  const n = 8, R = WHEEL_R, leg = (s) => { rope(c, [[s * 150, 0], [0, -300]], "#8f3a2c", 11); rope(c, [[s * 98, -105], [-s * 98, -105]], "#8f3a2c", 6); };
  box(c, -190, -26, 380, 30, 4, WOOD); for (let i = 0; i < 9; i++) line(c, [[-150 + i * 38, -24], [-150 + i * 38, 2]], INK, 2);
  leg(-1);
  const w = wheel ?? { x: hub[0], y: hub[1], rot };
  const drawWheel = () => {
    c.save(); c.translate(w.x, w.y); c.save(); c.rotate(w.rot);
    for (const r of [R, R * 0.86]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); ink(c, null, 9); ink(c, null, 4.5, "#c98a45"); }
    for (let i = 0; i < n; i++) { const a = (i * TAU) / n; rope(c, [[0, 0], [Math.cos(a) * R, Math.sin(a) * R]], "#a86c38", 4); const b = a + TAU / n / 2; line(c, [[Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86], [Math.cos(b) * R, Math.sin(b) * R], [Math.cos(a + TAU / n) * R * 0.86, Math.sin(a + TAU / n) * R * 0.86]], INK, 3.4); }
    for (let i = 0; i < 40; i++) { const a = (i * TAU) / 40; bulb(c, Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, 3.8, lit * (wob(t, 1.4, i * 0.8) > -0.4)); }
    disc(c, 0, 0, 34, RED); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; disc(c, Math.cos(a) * 24, Math.sin(a) * 24, 4, GOLD, 1.6); } disc(c, 0, 0, 12, STEEL);
    c.restore();
    for (let i = 0; i < n; i++) {
      if ((i === 0 && gone) || st.dropped?.includes(i)) continue;
      const a = w.rot + (i * TAU) / n, x = Math.cos(a) * R, y = Math.sin(a) * R;
      gondola(c, x, y - 4, 0.72, i === 0 ? bobSeat : null, { rot: sway(i, a), color: [TEAL, "#8c4a6b", "#b7762e", "#47603a"][i % 4] });
      if (i === 0) st.at = toStage(c, x, y + 45);
    }
    c.restore();
  };
  if (!legsOnly) drawWheel();
  c.save(); leg(1); c.restore();
  if (!wheel) { disc(c, hub[0], hub[1], 15, "#4a4542"); disc(c, hub[0], hub[1], 5, GOLD, 2); }
}

// ---------- waltzer ----------
export function tub(c, x, y, s, a, b, { rot = 0, color = RED, hood = true } = {}) {
  // a: which way the tub faces. 0 = towards us
  const face = Math.cos(a), side = Math.sin(a);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const back = () => { if (!hood) return; c.beginPath(); c.ellipse(-side * 13, -26, 56, 52, 0, Math.PI, TAU); c.lineTo(56 - side * 13, 2); c.lineTo(-56 - side * 13, 2); c.closePath(); ink(c, color); shade(c, -60, -80, 120, 84, 0.4); for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-side * 13, -78); c.quadraticCurveTo(-56 + i * 22 - side * 13, -50, -58 + i * 23 - side * 13, 2); ink(c, null, 1.8); } };
  const front = () => { c.beginPath(); c.moveTo(-58, -14); c.quadraticCurveTo(0, -2 + 6 * face, 58, -14); c.quadraticCurveTo(54, 25, 0, 28); c.quadraticCurveTo(-54, 25, -58, -14); c.closePath(); ink(c, CREAM); shade(c, -58, -14, 116, 42, 0.35); disc(c, side * 32, 9, 9 * Math.max(0.25, Math.abs(face)), GOLD, 2.4, 9); };
  if (face >= 0) { back(); if (b) bob(c, side * 8, 6, 0.86, { ...b, look: side }); front(); }
  else { front(); if (b) bob(c, side * 8, 0, 0.8, { ...b, look: side }); c.save(); c.translate(0, 9); back(); c.restore(); }
  c.restore();
}
export const TUBS = 6;
export function waltzer(c, st) {
  const { rot = 0, spin = [], lit = 1, t = 0, tilt = 0, sink = 0, bobSeat = null, gone = false, wave = 1, slide = 0, roof = true, hood = () => true, away = () => null } = st;
  const RX = 285, RY = 74, cy = -62;
  const post = (x, y) => rope(c, [[x, y], [x, -345]], "#a8442f", 8);
  if (roof) { post(-250, -110); post(250, -110); }
  c.save(); c.translate(0, sink); c.rotate(tilt);
  if (sink > 0) { c.beginPath(); c.rect(-700, -900, 1400, 900 - sink - 8); c.clip(); }
  disc(c, 0, cy + 48, RX + 46, "#3b2c2a", 3, RY + 20); disc(c, 0, cy + 30, RX + 46, DARKWOOD, 3, RY + 20);
  const hill = (a) => (wob(a / TAU, 3, rot * 1.0) * 9 + wob(a / TAU, 2) * 7) * wave;
  for (let i = 0; i < 24; i++) { const a = rot + (i * TAU) / 24, b = a + TAU / 24; poly(c, [[0, cy + 20], [Math.cos(a) * (RX + 34), cy + 20 + Math.sin(a) * (RY + 13) + hill(a)], [Math.cos(b) * (RX + 34), cy + 20 + Math.sin(b) * (RY + 13) + hill(b)]], i % 2 ? "#8a5a34" : "#b07a48", 2); }
  for (let i = 0; i < 22; i++) { const a = (i * TAU) / 22; if (Math.sin(a) > -0.1) bulb(c, Math.cos(a) * (RX + 44), cy + 38 + Math.sin(a) * (RY + 18), 4.4, lit * (wob(t, 2.2, i) > -0.3)); }
  box(c, -26, cy - 90, 52, 104, 10, "#a8442f"); disc(c, 0, cy - 96, 34, GOLD, 3, 17); for (let i = 0; i < 6; i++) bulb(c, Math.cos((i * TAU) / 6 + rot) * 25, cy - 96 + Math.sin((i * TAU) / 6 + rot) * 11, 4, lit);
  const cars = Array.from({ length: TUBS }, (_, i) => {
    let a = rot + (i * TAU) / TUBS; if (slide) a = lerp(a, Math.PI * (tilt > 0 ? 0.02 : 0.98) + (i - 2.5) * 0.3, slide);
    return { i, a, x: Math.cos(a) * RX * 0.8, y: cy + 8 + Math.sin(a) * RY * 0.8 + hill(a), s: 0.78 + 0.2 * Math.sin(a), ...(away(i) ?? {}) };
  }).sort((p, q) => p.y - q.y);
  for (const q of cars) {
    if (q.i === 0 && gone) continue; if (q.hide) continue;
    tub(c, q.x, q.y, q.s, spin[q.i] ?? 0, q.i === 0 ? bobSeat : null, { color: [RED, TEAL, "#b7762e", "#6d4a7d", "#47603a", "#a34d62"][q.i], hood: hood(q.i), rot: q.rot ?? 0 });
    if (q.i === 0) st.at = toStage(c, q.x, q.y - 35);
  }
  c.restore();
  if (roof) {
    const ox = st.roofOff?.x ?? 0, oy = st.roofOff?.y ?? 0; c.save(); c.translate(ox, oy); c.rotate(st.roofOff?.rot ?? 0);
    for (let i = 0; i < 12; i++) { const a = -340 + (i * 680) / 12, b = a + 680 / 12; poly(c, [[a * 0.12, -452], [b * 0.12, -452], [b, -352], [a, -352]], stripe(i), 2.4); }
    c.beginPath(); c.moveTo(-41, -452); c.lineTo(41, -452); c.lineTo(340, -352); c.lineTo(-340, -352); c.closePath(); shade(c, -340, -452, 680, 100, 0.4);
    for (let i = 0; i < 12; i++) { const a = -340 + (i * 680) / 12; c.beginPath(); c.moveTo(a, -353); c.quadraticCurveTo(a + 28, -312, a + 56.6, -353); c.closePath(); ink(c, stripe(i + 1), 2.4); bulb(c, a + 28, -350, 4.8, lit * (wob(t, 2, i * 1.7) > -0.3)); }
    c.restore();
  }
}

// ---------- ghost train ----------
export function cart(c, x, y, s, b, { rot = 0, wheels = [1, 1], t = 0, spin = 0, flip = 1 } = {}) { // origin: on the rail
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * flip, s);
  c.beginPath(); c.moveTo(-74, -22); c.lineTo(-84, -104); c.quadraticCurveTo(-82, -126, -62, -120); c.lineTo(-50, -56); c.closePath(); ink(c, "#4b2d57"); // back rest
  if (b) bob(c, -12, -32, 0.98, b);
  c.beginPath(); c.moveTo(-76, -58); c.lineTo(34, -58); c.quadraticCurveTo(92, -66, 96, -22); c.lineTo(88, -14); c.lineTo(-74, -14); c.closePath(); ink(c, "#6d3f7d"); shade(c, -76, -66, 172, 52, 0.4);
  c.beginPath(); c.moveTo(50, -46); c.quadraticCurveTo(66, -58, 82, -42); ink(c, null, 3); disc(c, 62, -36, 5.5, "#f3e6b2", 2); disc(c, 79, -32, 4.5, "#f3e6b2", 2); // the grin
  c.beginPath(); c.moveTo(48, -26); c.lineTo(56, -20); c.lineTo(63, -26); c.lineTo(70, -20); c.lineTo(77, -26); c.lineTo(84, -20); ink(c, null, 3);
  [-46, 56].forEach((wx, i) => wheels[i] && (disc(c, wx, -8, 15, "#3b3634"), line(c, [[wx - Math.cos(spin) * 12, -8 - Math.sin(spin) * 12], [wx + Math.cos(spin) * 12, -8 + Math.sin(spin) * 12]], STEEL, 4), disc(c, wx, -8, 4.5, GOLD, 2)));
  c.restore(); void t;
}
export function ghost(c, x, y, s, { t = 0, face = "boo", rot = 0, alpha = 1 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha *= alpha;
  glow(c, 0, -60, 120, "150,235,200", 0.3 * alpha);
  c.beginPath(); c.moveTo(-42, 0); c.lineTo(-42, -70); c.bezierCurveTo(-42, -128, 42, -128, 42, -70); c.lineTo(42, 0);
  for (let i = 0; i < 4; i++) c.quadraticCurveTo(42 - i * 21 - 5, -15 + wob(t, 1.6, i) * 5, 42 - (i + 1) * 21, 0); c.closePath(); ink(c, "#dff0e2", 3); shade(c, -42, -120, 84, 120, 0.25);
  if (face === "boo") { disc(c, -15, -76, 7, INK, 0, 10); disc(c, 15, -76, 7, INK, 0, 10); disc(c, 0, -46, 10, INK, 0, 14); }
  else { disc(c, -15, -74, 4.6, INK, 0); disc(c, 15, -74, 4.6, INK, 0); c.beginPath(); c.arc(0, -62, 11, 0.25, Math.PI - 0.25); ink(c, null, 3.4); }
  for (const e of [-1, 1]) { c.beginPath(); c.ellipse(e * 47, -52 + wob(t, 1.3, e) * 5, 11, 17, e * -0.6, 0, TAU); ink(c, "#dff0e2", 3); }
  c.restore();
}
export function ghostHouse(c, st) { // from outside
  const { t = 0, lit = 1, spin = 0, bobSeat = null, cartX = 105 } = st;
  poly(c, [[-265, 0], [-265, -250], [-190, -300], [-120, -262], [-60, -345], [0, -395], [60, -345], [120, -262], [190, -300], [265, -250], [265, 0]], "#4a3a5e");
  for (let i = -4; i <= 4; i++) line(c, [[i * 58, -2], [i * 58, -240]], "rgba(20,10,20,.35)", 2.4);
  c.beginPath(); c.ellipse(0, -225, 118, 108, 0, 0, TAU); ink(c, "#a9bd7c"); shade(c, -118, -333, 236, 216, 0.45);
  for (const e of [-1, 1]) { disc(c, e * 44, -252, 27, "#fbf3cf"); disc(c, e * 44 + wob(t, 0.23) * 11, -250, 10, lit ? "#c2321f" : INK, 2); if (lit) glow(c, e * 44, -250, 46, "255,190,90", 0.5); }
  poly(c, [[-12, -222], [12, -222], [0, -200]], "#6f8050", 2.6);
  c.beginPath(); c.moveTo(-86, -182); c.lineTo(86, -182); c.lineTo(72, 0); c.lineTo(-72, 0); c.closePath(); ink(c, "#1b1119"); // the mouth is the door
  for (let i = 0; i < 6; i++) poly(c, [[-80 + i * 27, -182], [-54 + i * 27, -182], [-67 + i * 27, -152]], CREAM, 2.4);
  for (const e of [-1, 1]) { box(c, e * 185 - 34, -190, 68, 92, 32, lit ? "#e7b04c" : "#33283d"); line(c, [[e * 185, -188], [e * 185, -100]], INK, 3.4); line(c, [[e * 185 - 32, -145], [e * 185 + 32, -145]], INK, 3.4); }
  if (lit) ghost(c, 185, -98, 0.62, { t, face: wob(t, 0.2) > 0 ? "boo" : "smile" });
  box(c, 185 - 40, -104, 80, 8, 2, DARKWOOD, 2.4);
  box(c, -150, -418 + 26, 300, 46, 6, "#7b2b26"); text(c, "GHOST TRAIN", 0, -368, { size: 27, font: "Rye", color: "#ffdf9a" });
  for (let i = 0; i < 13; i++) { bulb(c, -144 + i * 24, -394, 4, lit * (wob(t, 1.8, i) > -0.3)); bulb(c, -144 + i * 24, -344, 4, lit * (wob(t, 1.8, i + 1.6) > -0.3)); }
  rope(c, [[-290, -2], [290, -2]], STEEL, 5); cart(c, cartX, -3, 0.86, bobSeat, { spin });
  st.at = toStage(c, cartX, -60);
}

// ---------- the Comet ----------
export function car(c, x, y, s, b, { rot = 0, wheels = [1, 1], spin = 0, shell = true } = {}) { // origin: on the rail
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  if (shell) { c.beginPath(); c.moveTo(-70, -24); c.lineTo(-84, -98); c.lineTo(-62, -102); c.lineTo(-48, -50); c.closePath(); ink(c, DARKWOOD); }
  else box(c, -62, -34, 100, 12, 3, WOOD);
  if (b) bob(c, -10, -34, 0.98, b);
  if (shell) {
    c.beginPath(); c.moveTo(-74, -56); c.lineTo(40, -56); c.quadraticCurveTo(88, -54, 104, -18); c.lineTo(-70, -16); c.closePath(); ink(c, "#c2452d"); shade(c, -74, -56, 178, 40, 0.4);
    poly(c, [[-72, -42], [74, -42], [86, -33], [-71, -33]], CREAM, 2); star(c, 52, -37, 15, GOLD);
  }
  [-44, 54].forEach((wx, i) => wheels[i] && (disc(c, wx, -9, 14, "#3b3634"), line(c, [[wx - Math.cos(spin) * 11, -9 - Math.sin(spin) * 11], [wx + Math.cos(spin) * 11, -9 + Math.sin(spin) * 11]], STEEL, 4), disc(c, wx, -9, 4, GOLD, 2)));
  c.restore();
}
export function star(c, x, y, r, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); ink(c, fill, 2.4); }
export function trestle(c, h, x0, x1, ground, { lit = 1, t = 0, step = 62, gapAt = null } = {}) { // h(x): height of the rail above the ground
  const a0 = Math.floor(x0 / step) * step;
  for (let x = a0; x <= x1 + step; x += step) {
    if (gapAt && x > gapAt[0] && x < gapAt[1]) continue;
    const y = ground - h(x), y2 = ground - h(x + step);
    line(c, [[x, y], [x, ground]], INK, 11); line(c, [[x, y], [x, ground]], WOOD, 6.5);
    for (let k = 1; ground - k * 95 > y + 12; k++) { const yy = ground - k * 95; if (yy > y2) { line(c, [[x, yy], [x + step, yy]], INK, 7); line(c, [[x, yy], [x + step, yy]], "#6f4729", 4); } line(c, [[x, yy], [x + step, Math.min(ground, yy + 95)]], INK, 6); line(c, [[x, yy], [x + step, Math.min(ground, yy + 95)]], "#6f4729", 3.2); }
  }
  const rail = (dy, w, col) => { let open = false; c.beginPath(); for (let x = x0; x <= x1; x += 9) { if (gapAt && x > gapAt[0] && x < gapAt[1]) { open = false; continue; } const y = ground - h(x) + dy; if (open) c.lineTo(x, y); else c.moveTo(x, y); open = true; } c.lineCap = "butt"; c.lineJoin = "round"; c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  rail(9, 15, INK); rail(9, 9, "#9a6a3c"); rail(0, 8, INK); rail(0, 4, "#a9adac");
  for (let x = a0; x <= x1; x += step) if (!(gapAt && x > gapAt[0] && x < gapAt[1])) bulb(c, x + step / 2, ground - h(x + step / 2) + 22, 4.6, lit * (wob(t, 1.7, x) > -0.3));
}
export function comet(c, st) { // the whole ride from afar
  const { t = 0, lit = 1, pos = -150, bobSeat = null } = st;
  const h = (x) => { const u = (x + 290) / 580; if (u < 0.08) return 26; if (u < 0.4) return 26 + 285 * (1 - Math.cos((Math.PI * (u - 0.08)) / 0.32)) / 2; if (u < 0.62) return 60 + 251 * (1 + Math.cos((Math.PI * (u - 0.4)) / 0.22)) / 2; if (u < 0.8) return 60 + 105 * Math.sin((Math.PI * (u - 0.62)) / 0.18) ** 2; return lerp(60, 26, clamp((u - 0.8) / 0.12)); };
  trestle(c, h, -290, 290, 0, { lit, t, step: 45 });
  const a = Math.atan2(h(pos - 12) - h(pos + 12), 24); car(c, pos, -h(pos), 0.6, bobSeat, { rot: a, spin: pos / 9 }); st.at = toStage(c, pos, -h(pos) - 40);
  c.save(); c.translate(105, -330); c.rotate(-0.06); for (const x of [-72, 72]) rope(c, [[x, 16], [x, 330]], "#6f4729", 6); poly(c, [[-150, -12], [-92, -28], [-92, 30], [-150, 44], [-128, 14]], GOLD, 2.6); box(c, -96, -34, 200, 62, 8, "#7b2b26"); text(c, "COMET", 4, -2, { size: 40, font: "Rye", color: "#ffdf9a" }); for (let i = 0; i < 9; i++) { bulb(c, -88 + i * 23, -30, 4.2, lit * (wob(t, 2, i) > -0.3)); bulb(c, -88 + i * 23, 25, 4.2, lit * (wob(t, 2, i + 2) > -0.3)); } c.restore();
}

export function popcornCart(c, x, y, s = 1, { t = 0, lit = 1, hit = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(hit * 0.12 * wob(t, 3)); c.scale(s, s);
  for (const e of [-1, 1]) line(c, [[e * 50, -36], [e * 50, -168]], INK, 6);
  box(c, -50, -140, 100, 62, 4, "rgba(255,226,150,.55)"); c.beginPath(); c.moveTo(-48, -80); for (let i = 0; i < 9; i++) c.arc(-44 + i * 11, -94 - (i % 3) * 5, 9, Math.PI, 0); c.lineTo(48, -80); c.closePath(); ink(c, "#fff0c4", 2.4);
  box(c, -58, -80, 116, 52, 5, RED); for (let i = 0; i < 4; i++) box(c, -46 + i * 26, -78, 13, 48, 0, CREAM, 1.6);
  for (let i = 0; i < 6; i++) poly(c, [[-66 + i * 22, -162], [-44 + i * 22, -162], [-48 + i * 22, -190], [-60 + i * 21, -190]], stripe(i), 2.4);
  text(c, "POPCORN", 0, -150, { size: 17, font: "Rye", color: "#fff0c4" }); if (lit) glow(c, 0, -108, 80, "255,196,92", 0.5);
  for (const e of [-1, 1]) { disc(c, e * 36, -16, 17, "#5d3a24"); disc(c, e * 36, -16, 5, GOLD, 2); }
  c.restore();
}
export const MODELS = { carousel, ferris, ghost: ghostHouse, waltzer, comet };
export const RIDE_NAMES = { carousel: "Swing Carousel", ferris: "Big Wheel", ghost: "Ghost Train", waltzer: "Waltzer", comet: "The Comet" };
void WOOD;
