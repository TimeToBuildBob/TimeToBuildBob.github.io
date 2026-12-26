// The machine under each ride, drawn open. Six parts in the order of PARTS, left to right.
// Nothing here ever shows a fault: that takes a LOOK or a LISTEN.
import { INK, TAU, ink, line, box, disc, gear, chain, glow, shade, bulb, wob, poly, text, clamp } from "./draw.mjs";
import { PARTS } from "./rules.mjs";

export const BOX = { x: 254, y: 398, w: 690, h: 206 }; // on the inspection stage
export const CELL = BOX.w / 6;
export const cell = (part) => { const i = PARTS.indexOf(part); return { x: BOX.x + i * CELL, y: BOX.y, w: CELL, h: BOX.h, cx: BOX.x + (i + 0.5) * CELL, cy: BOX.y + 98 }; };
const TRIM = { carousel: "#a8322a", ferris: "#2c6f73", ghost: "#5a4372", waltzer: "#a8622a", comet: "#7b2b26" };
const STEEL = "#8d9294", DARK = "#55595c";

export function drawMachine(c, { kind, t = 0, a = 0, run = 0, hot = null, off = {}, lit = 1 }) {
  const { x, y, w, h } = BOX, jig = run ? (n) => wob(t, 11, n) * 1.4 * run : () => 0;
  c.save(); c.translate(0, jig(0) * 0.6);
  // cabinet
  box(c, x - 26, y - 14, w + 52, h + 32, 10, TRIM[kind], 4); shade(c, x - 26, y - 14, w + 52, h + 32, 0.35);
  for (let i = 0; i < 25; i++) bulb(c, x - 12 + i * ((w + 24) / 24), y - 3, 4.4, lit * (wob(t, 1.3, i * 1.3) > -0.4));
  for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) disc(c, x - 14 + i * (w + 28), y + 34 + k * 46, 4, "#d9a441", 2);
  box(c, x, y + 8, w, h - 4, 5, "#241a1b", 4);
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(0.5, "rgba(120,84,50,.28)"); g.addColorStop(1, "rgba(0,0,0,.35)"); c.fillStyle = g; c.fillRect(x + 2, y + 10, w - 4, h - 8);
  for (let i = 0; i < 13; i++) line(c, [[x + 8 + i * 59, y + 12], [x + 8 + i * 59, y + h]], "rgba(0,0,0,.28)", 2);
  c.save(); c.beginPath(); c.rect(x + 2, y + 10, w - 4, h - 8); c.clip();
  glow(c, x + w / 2, y + 50, 420, "255,170,90", 0.28);
  // the shaft everything sits on
  const cy = y + 98; box(c, x - 10, cy - 8, w + 20, 16, 2, "#6c7174", 3); line(c, [[x, cy - 3], [x + w, cy - 3]], "rgba(255,255,255,.28)", 2.4);
  box(c, x - 6, y + h - 34, w + 12, 40, 2, "#4a3a30", 3); for (let i = 0; i < 15; i++) disc(c, x + 24 + i * 48, y + h - 22, 3.5, "#8d8478", 1.8);
  for (const p of PARTS) {
    const q = cell(p); c.save();
    if (hot === p) glow(c, q.cx, q.cy, 118, "255,214,140", 0.75);
    if (off[p]) c.translate(0, 0);
    c.translate(q.cx + jig(q.cx), q.cy + jig(q.cx + 2)); DRAW[p](c, a, t, run); c.restore();
  }
  c.restore(); c.restore();
}
const foot = (c, w = 34) => poly(c, [[-w * 0.6, 26], [w * 0.6, 26], [w, 76], [-w, 76]], DARK, 3);
const DRAW = {
  motor(c, a, t, run) {
    box(c, -46, 40, 92, 34, 4, "#3f5a3d", 3);
    box(c, -52, -50, 88, 100, 18, "#5b8a4d", 3.4); shade(c, -52, -50, 88, 100, 0.45);
    for (let i = 0; i < 5; i++) box(c, -40 + i * 14, -54, 7, 108, 3, "#47703c", 2.2);
    box(c, 34, -20, 20, 40, 4, STEEL, 3); box(c, -24, -70, 34, 20, 3, "#3b4a39", 3); line(c, [[-8, -70], [-10, -98]], INK, 7); line(c, [[-8, -70], [-10, -98]], "#b7762e", 3.4);
    box(c, -34, -12, 40, 22, 3, "#e7d7a8", 2); for (let i = 0; i < 3; i++) line(c, [[-29, -6 + i * 5], [0 - i * 6, -6 + i * 5]], "#6d5b45", 1.6);
    if (run) glow(c, 0, 0, 60, "255,170,80", 0.18 + 0.1 * wob(t, 7));
  },
  belt(c, a) {
    foot(c, 26); const r1 = 45, r2 = 20, y2 = -66;
    c.beginPath(); c.moveTo(-r1, 0); c.lineTo(-r2, y2); c.arc(0, y2, r2, Math.PI, 0); c.lineTo(r1, 0); c.arc(0, 0, r1, 0, Math.PI); c.closePath();
    ink(c, null, 15); c.strokeStyle = "#a5673a"; c.lineWidth = 9; c.stroke(); c.save(); c.setLineDash([3, 11]); c.lineDashOffset = -a * r1; c.strokeStyle = "#5c3519"; c.lineWidth = 9; c.lineCap = "butt"; c.stroke(); c.restore();
    wheel(c, 0, 0, 38, a, 5); wheel(c, 0, y2, 13, a * 2.1, 3);
  },
  cog(c, a) { gear(c, 26, 58, 27, -a * 2 + 0.2, 9, "#6d6a66"); gear(c, 0, 0, 54, a, 16, "#94918b"); },
  bearing(c, a) {
    foot(c, 34); disc(c, 0, 0, 50, "#aeb4b6"); disc(c, 0, 0, 41, "#3a3534", 2.6);
    for (let i = 0; i < 9; i++) { const q = a * 0.45 + (i * TAU) / 9; disc(c, Math.cos(q) * 31.5, Math.sin(q) * 31.5, 8.6, "#d5dadb", 2.4); disc(c, Math.cos(q) * 31.5 - 2.5, Math.sin(q) * 31.5 - 2.5, 2.4, "#fff", 0); }
    disc(c, 0, 0, 22, "#9aa0a2", 2.8); disc(c, 0, 0, 13, "#6c7174", 2.6); line(c, [[0, 0], [Math.cos(a) * 11, Math.sin(a) * 11]], INK, 3);
  },
  chain(c, a) {
    const r = 33, y2 = -62; gear(c, 0, 0, r + 5, a, 12, "#77716a"); gear(c, 0, y2, 17, a * 2, 8, "#77716a");
    const path = () => { c.beginPath(); c.moveTo(-r - 3, 0); c.lineTo(-17, y2); c.arc(0, y2, 17, Math.PI, 0); c.lineTo(r + 3, 0); c.arc(0, 0, r + 3, 0, Math.PI); c.closePath(); };
    path(); c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.save(); c.lineCap = "butt"; c.setLineDash([10, 5]); c.lineDashOffset = -a * r; path(); c.strokeStyle = "#c2c7c8"; c.lineWidth = 7.5; c.stroke(); c.setLineDash([3, 12]); c.lineDashOffset = -a * r - 3.5; path(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.restore();
  },
  brake(c, a) {
    foot(c, 26); disc(c, 0, 0, 48, "#8f9396"); for (let i = 0; i < 12; i++) { const q = a + (i * TAU) / 12; disc(c, Math.cos(q) * 34, Math.sin(q) * 34, 3.4, "#33302f", 0); } disc(c, 0, 0, 20, "#5d6063", 2.6); disc(c, 0, 0, 7, INK, 0);
    c.beginPath(); c.arc(0, 0, 54, -0.75, 0.75); c.arc(0, 0, 33, 0.75, -0.75, true); c.closePath(); ink(c, "#6b4a33", 3); for (const q of [-0.45, 0, 0.45]) disc(c, Math.cos(q) * 43, Math.sin(q) * 43, 3.4, "#d9a441", 1.6);
    c.save(); c.rotate(0.95); line(c, [[34, 0], [84, 0]], INK, 13); line(c, [[34, 0], [84, 0]], "#c43a2d", 7.5); c.restore();
  },
};
function wheel(c, x, y, r, a, n) { disc(c, x, y, r, "#5f6467"); disc(c, x, y, r * 0.78, "#2d2726", 2.4); for (let i = 0; i < n; i++) { const q = a + (i * TAU) / n; line(c, [[x, y], [x + Math.cos(q) * r * 0.8, y + Math.sin(q) * r * 0.8]], "#7f8588", r * 0.2); } disc(c, x, y, r * 0.26, "#a3a8aa", 2.4); }

// What LISTEN draws. One shape per sound; the same function draws the crib sheet.
export function sound(kind, u) { // u in seconds, result -1..1
  const turn = 0.86, p = ((u % turn) + turn) % turn / turn, chuff = Math.exp(-(((u * 4) / turn) % 1) * 5) * 0.16 * Math.sin(u * 150);
  if (kind === "squeal") return chuff + (p < 0.55 ? Math.sin((p / 0.55) * Math.PI) * 0.95 * Math.sin(u * 190) : 0);
  if (kind === "tick") { const q = (p * 2) % 1; for (const at of [0.14, 0.36]) if (Math.abs(q - at) < 0.035) return (1 - Math.abs(q - at) / 0.035) * (at < 0.3 ? 1 : -1); return chuff * 0.8; }
  if (kind === "hum") return 0.62 * Math.sin(u * 21) + 0.16 * Math.sin(u * 47);
  return chuff * 1.5;
}
export function wave(c, x, y, w, h, kind, { from = 0, span = 2.2, color = "#1f6a57", lw = 2.4, upto = 1 } = {}) {
  c.beginPath(); const n = Math.round(w * 1.5);
  for (let i = 0; i <= n * clamp(upto); i++) c.lineTo(x + (i / n) * w, y - sound(kind, from + (i / n) * span) * h * 0.5);
  c.lineJoin = "round"; c.lineCap = "round"; c.strokeStyle = color; c.lineWidth = lw; c.stroke();
}
export function partIcon(c, part, x, y, r) { c.save(); c.translate(x, y); c.scale(r / 60, r / 60); if (part === "belt" || part === "chain") c.translate(0, 18); DRAW[part](c, 0.3, 0, 0); c.restore(); }
void chain; void text;
