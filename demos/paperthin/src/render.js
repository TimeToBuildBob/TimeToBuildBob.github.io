// Canvas renderer: draws the stick city, figures, lighting. Pure view — reads state, never mutates it.
// The viewport is the whole browser window (see resize()); the camera scrolls across hand-placed maps
// made of districts, curving road polylines, scenery and ambient townsfolk.
import {
  MAPS, BUILDINGS, STREET_NPCS, STREET_PROPS, ROMANCE, ROMANCE_IDS,
  buildingRect, buildingDoor, doorApproach, buildingsInMap, isOpenNow,
} from './data.js';
import { npcLocation } from './sim.js';

const timeOfDay = (state) => state.absMinutes % 1440;

const KIND_ICON = {
  apartment: '🏠', store: '🛒', food: '🍔', bar: '🍸', gym: '🏋️', uni: '🎓', office: '🏢', build: '🔨',
  bank: '🏦', casino: '🎰', pawn: '♻️', cars: '🚗', furniture: '🛋️', cityhall: '🏛️', depot: '🚌', shady: '🕶️',
  police: '🚓', fightpit: '🥊', letwig: '🍽️', estates: '🏰', downs: '🐕',
};

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// Deterministic pseudo-random for decorative scatter
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function nightAmount(timeOfDayMin) {
  const h = timeOfDayMin / 60;
  if (h >= 7.5 && h < 18) return 0;
  if (h >= 18 && h < 20.5) return (h - 18) / 2.5 * 0.58;
  if (h >= 20.5 || h < 5) return 0.58;
  if (h >= 5 && h < 6.5) return 0.58 * (1 - (h - 5) / 1.5);
  return 0; // 6:30–7:30
}
export function duskAmount(timeOfDayMin) {
  const h = timeOfDayMin / 60;
  if (h >= 17.5 && h < 19.5) return Math.sin((h - 17.5) / 2 * Math.PI);
  if (h >= 5.5 && h < 7) return Math.sin((h - 5.5) / 1.5 * Math.PI) * 0.8;
  return 0;
}

export function drawStick(ctx, x, y, opts = {}) {
  const {
    color = '#1c1b22', accent = null, phase = 0, moving = false, scale = 1,
    shadow = true, hat = null, cap = null, cup = null, facing = 1, stocky = false,
  } = opts;
  const s = scale;
  const lw = (stocky ? 4.4 : 3.2) * s;
  const bob = moving ? Math.abs(Math.sin(phase * 2)) * 2.4 * s : Math.sin(phase * 0.7) * 0.8 * s;
  const hipY = y - 15 * s - bob;
  const shY = y - 29 * s - bob;
  const headY = y - 38.5 * s - bob;
  const legSwing = moving ? Math.sin(phase * 2) * 6.5 * s : 1.5 * s;
  const armSwing = moving ? Math.sin(phase * 2 + Math.PI) * 5.5 * s : 0;

  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5, 11 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;

  // legs
  ctx.beginPath();
  ctx.moveTo(x, hipY); ctx.lineTo(x - legSwing, y - 0.5); ctx.lineTo(x - legSwing - 3 * s * facing, y - 0.5);
  ctx.moveTo(x, hipY); ctx.lineTo(x + legSwing, y - 0.5); ctx.lineTo(x + legSwing + 3 * s * facing, y - 0.5);
  ctx.stroke();
  // body
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x, shY); ctx.stroke();
  // arms
  ctx.beginPath();
  ctx.moveTo(x, shY + 3 * s); ctx.lineTo(x - 8 * s - armSwing, shY + 10 * s);
  ctx.moveTo(x, shY + 3 * s); ctx.lineTo(x + 8 * s + armSwing, shY + 10 * s);
  ctx.stroke();
  // accent (scarf / shirt band)
  if (accent) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = lw + 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(x - 5.5 * s, shY + 2.5 * s); ctx.lineTo(x + 5.5 * s, shY + 2.5 * s);
    ctx.stroke();
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath(); ctx.moveTo(x + 3 * s * facing, shY + 3 * s); ctx.lineTo(x + 5 * s * facing, shY + 11 * s); ctx.stroke();
  }
  // head
  ctx.fillStyle = '#fbf6e8';
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(x, headY, 7.2 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // eyes
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x + 2.2 * s * facing, headY - 1 * s, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 5 * s * facing, headY - 1 * s, 1.1 * s, 0, Math.PI * 2); ctx.fill();
  // hats
  if (cap) {
    ctx.fillStyle = cap;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.arc(x, headY - 2.5 * s, 7.4 * s, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, headY - 3 * s); ctx.lineTo(x + 12 * s * facing, headY - 3 * s); ctx.stroke();
  }
  if (hat === 'hair') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(x, headY - 3 * s, 6.5 * s, Math.PI * 1.15, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5 * s, headY - 7 * s); ctx.lineTo(x - 8 * s, headY - 11 * s); ctx.stroke();
  }
  if (hat === 'longhair') {
    ctx.strokeStyle = accent || color;
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(x - 6.5 * s, headY - 4 * s); ctx.quadraticCurveTo(x - 10 * s, headY + 2 * s, x - 7 * s, headY + 9 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6.5 * s, headY - 4 * s); ctx.quadraticCurveTo(x + 10 * s, headY + 2 * s, x + 7 * s, headY + 9 * s); ctx.stroke();
  }
  if (cup) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.rect(x + 8 * s, shY + 8 * s, 7 * s, 8 * s); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

const ROMANCE_COLOR = { penny: '#e0567d', vex: '#b8862f', ada: '#5a7fd6', bianca: '#9c4fc4' };
const ROMANCE_HAT = { penny: 'longhair', vex: 'hair', ada: 'longhair', bianca: 'longhair' };

// ------------------------------------------------------------------ helpers
function tracePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}

function drawLight(ctx, x, y, r, alpha, rgb) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.5, `rgba(${rgb},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(r + amt, 0, 255); g = clamp(g + amt, 0, 255); b = clamp(b + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// ------------------------------------------------------------------ districts & ground
const scatterCache = {};
function scatterFor(map, d) {
  const key = map.id + ':' + d.id;
  if (scatterCache[key]) return scatterCache[key];
  const arr = [];
  const n = Math.round(d.w * d.h / 9000);
  for (let i = 0; i < n; i++) {
    arr.push({
      x: d.x + hash(i * 1.31 + d.x * 0.01) * d.w,
      y: d.y + hash(i * 2.73 + d.y * 0.02 + 5) * d.h,
      rx: 5 + hash(i * 5.1) * 12, ry: 3 + hash(i * 7.7) * 5,
      a: 0.10 + hash(i * 3.3) * 0.13,
    });
  }
  scatterCache[key] = arr;
  return arr;
}

function drawDistricts(ctx, map, vis, t) {
  for (const d of map.districts) {
    if (d.x > vis.x1 || d.x + d.w < vis.x0 || d.y > vis.y1 || d.y + d.h < vis.y0) continue;
    ctx.fillStyle = d.ground;
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.save();
    ctx.beginPath(); ctx.rect(d.x, d.y, d.w, d.h); ctx.clip();
    if (d.id === 'civic') {
      // plaza slabs
      ctx.strokeStyle = 'rgba(60,50,35,0.13)'; ctx.lineWidth = 2;
      for (let x = d.x; x < d.x + d.w; x += 80) { ctx.beginPath(); ctx.moveTo(x, d.y); ctx.lineTo(x, d.y + d.h); ctx.stroke(); }
      for (let y = d.y; y < d.y + d.h; y += 80) { ctx.beginPath(); ctx.moveTo(d.x, y); ctx.lineTo(d.x + d.w, y); ctx.stroke(); }
    } else if (d.id === 'park' || d.id === 'maple' || d.id === 'hilltop') {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      for (let y = d.y; y < d.y + d.h; y += 56) ctx.fillRect(d.x, y, d.w, 28);
      if (d.id === 'park') {
        // walking loop around the pond
        ctx.strokeStyle = 'rgba(205,185,140,0.9)'; ctx.lineWidth = 26;
        ctx.beginPath(); ctx.ellipse(480, 1040, 215, 114, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(120,95,60,0.35)'; ctx.lineWidth = 2;
        ctx.setLineDash([8, 10]);
        ctx.beginPath(); ctx.ellipse(480, 1040, 202, 101, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(480, 1040, 228, 127, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (d.id === 'neon') {
      // dark checker tiles
      ctx.fillStyle = 'rgba(0,0,0,0.10)';
      for (let y = d.y, j = 0; y < d.y + d.h; y += 64, j++) {
        for (let x = d.x + (j % 2 ? 32 : 0); x < d.x + d.w; x += 64) ctx.fillRect(x, y, 32, 32);
      }
    } else if (d.id === 'rookery' || d.id === 'foundry') {
      ctx.strokeStyle = 'rgba(0,0,0,0.10)'; ctx.lineWidth = 2;
      for (let x = d.x; x < d.x + d.w; x += 160) { ctx.beginPath(); ctx.moveTo(x, d.y); ctx.lineTo(x + 20, d.y + d.h); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      for (let i = 0; i < 26; i++) {
        const sx = d.x + hash(i * 3.1 + d.x) * d.w, sy = d.y + hash(i * 5.7 + d.y) * d.h;
        ctx.beginPath(); ctx.ellipse(sx, sy, 20 + hash(i) * 40, 10 + hash(i * 2) * 16, hash(i * 9) * 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (d.id === 'track') {
      ctx.strokeStyle = 'rgba(90,60,30,0.14)'; ctx.lineWidth = 3;
      for (let y = d.y + 14; y < d.y + d.h; y += 22) { ctx.beginPath(); ctx.moveTo(d.x, y); ctx.lineTo(d.x + d.w, y + 4); ctx.stroke(); }
    } else if (d.id === 'river') {
      // slow current, flowing glints and shadowed banks
      ctx.lineCap = 'round';
      for (let i = 0; i < 54; i++) {
        const bx0 = d.x + 14 + hash(i * 3.3 + 1.7) * (d.w - 28);
        const by0 = d.y + hash(i * 5.9 + 0.3) * d.h;
        const drift = Math.sin(t * 0.35 + i * 1.7) * 10;
        const len = 22 + hash(i * 2.1) * 54;
        ctx.strokeStyle = `rgba(214,240,250,${0.07 + hash(i * 7.1) * 0.12})`; ctx.lineWidth = 2 + (i % 3);
        ctx.beginPath(); ctx.moveTo(bx0 + drift, by0); ctx.quadraticCurveTo(bx0 + drift + len * 0.5, by0 - 5, bx0 + drift + len, by0 + 1); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(18,58,84,0.14)'; ctx.fillRect(d.x + d.w * 0.28, d.y, d.w * 0.44, d.h);
      const bg = ctx.createLinearGradient(d.x, 0, d.x + d.w, 0);
      bg.addColorStop(0, 'rgba(218,208,172,0.42)'); bg.addColorStop(0.045, 'rgba(0,0,0,0)'); bg.addColorStop(0.955, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(218,208,172,0.42)');
      ctx.fillStyle = bg; ctx.fillRect(d.x, d.y, d.w, d.h);
      for (let i = 0; i < 22; i++) {
        const sx = d.x + 30 + hash(i * 9.1) * (d.w - 60), sy = d.y + hash(i * 4.7 + 2) * d.h;
        const tw = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.3);
        ctx.fillStyle = `rgba(255,255,255,${0.16 * tw})`; ctx.beginPath(); ctx.ellipse(sx, sy, 5 + hash(i) * 8, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (d.id === 'whisperwood') {
      // mossy hollows, fern shadows and dappled light between the pines
      for (let i = 0; i < 26; i++) {
        const sx = d.x + hash(i * 3.9 + d.x) * d.w, sy = d.y + hash(i * 6.1 + d.y) * d.h;
        ctx.fillStyle = `rgba(18,46,28,${0.08 + hash(i * 2.3) * 0.09})`;
        ctx.beginPath(); ctx.ellipse(sx, sy, 40 + hash(i * 1.7) * 74, 22 + hash(i * 4.2) * 36, hash(i * 8.3) * 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(205,190,145,0.10)'; ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const sx = d.x + 80 + hash(i * 2.7 + 4) * (d.w - 160), sy = d.y + 80 + hash(i * 7.9 + 1) * (d.h - 160);
        ctx.beginPath(); ctx.moveTo(sx - 46, sy); ctx.quadraticCurveTo(sx, sy - 18, sx + 46, sy); ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const sx = d.x + hash(i * 4.4 + 2) * d.w, sy = d.y + hash(i * 8.2 + 5) * d.h;
        ctx.fillStyle = `rgba(200,220,140,${0.06 + hash(i) * 0.08})`; ctx.beginPath(); ctx.ellipse(sx, sy, 10 + hash(i * 2) * 18, 4 + hash(i * 3) * 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // ground speckles
    const green = d.id === 'maple' || d.id === 'park' || d.id === 'hilltop' || d.id === 'whisperwood';
    const sc = scatterFor(map, d);
    for (let i = 0; i < sc.length; i++) {
      const s = sc[i];
      ctx.fillStyle = green ? `rgba(60,105,55,${s.a})` : `rgba(0,0,0,${s.a * 0.7})`;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ roads & lamps
function drawRoads(ctx, map, th, vis) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of map.roads) {
    if (r.kind === 'alley' || r.kind === 'trail') continue;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = r.w + 24; tracePoly(ctx, r.pts); ctx.stroke();
  }
  for (const r of map.roads) {
    if (r.kind === 'alley' || r.kind === 'trail') continue;
    ctx.strokeStyle = th.sidewalk; ctx.lineWidth = r.w + 18; tracePoly(ctx, r.pts); ctx.stroke();
  }
  for (const r of map.roads) {
    if (r.kind !== 'alley') continue;
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = r.w + 8; tracePoly(ctx, r.pts); ctx.stroke();
  }
  for (const r of map.roads) {
    if (r.kind === 'trail') continue;
    ctx.strokeStyle = r.kind === 'alley' ? (th.alley || '#45434b') : th.road;
    ctx.lineWidth = r.w; tracePoly(ctx, r.pts); ctx.stroke();
  }
  // woodland trails: packed earth with a soft verge
  for (const r of map.roads) {
    if (r.kind !== 'trail') continue;
    ctx.strokeStyle = 'rgba(40,28,16,0.30)'; ctx.lineWidth = r.w + 10; tracePoly(ctx, r.pts); ctx.stroke();
  }
  for (const r of map.roads) {
    if (r.kind !== 'trail') continue;
    ctx.strokeStyle = '#8a7450'; ctx.lineWidth = r.w; tracePoly(ctx, r.pts); ctx.stroke();
    ctx.strokeStyle = 'rgba(70,52,32,0.42)'; ctx.lineWidth = 2; ctx.setLineDash([4, 16]); tracePoly(ctx, r.pts); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(55,40,24,0.45)'; ctx.lineWidth = 2;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1], len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let d = 14; d < len; d += 30) { const px = ax + ux * d, py = ay + uy * d; ctx.beginPath(); ctx.moveTo(px - uy * 9, py + ux * 9); ctx.lineTo(px + uy * 9, py - ux * 9); ctx.stroke(); }
    }
  }
  for (const r of map.roads) {
    if (r.kind === 'alley' || r.kind === 'trail') continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = r.w * 0.5; tracePoly(ctx, r.pts); ctx.stroke();
  }
  ctx.strokeStyle = th.roadLine; ctx.lineWidth = 3; ctx.setLineDash([16, 20]);
  for (const r of map.roads) { if (r.kind !== 'street') continue; tracePoly(ctx, r.pts); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(245,240,225,0.5)';
  for (const cw of map.crosswalks || []) {
    if (cw.x < vis.x0 - 40 || cw.x > vis.x1 + 40 || cw.y < vis.y0 - 40 || cw.y > vis.y1 + 40) continue;
    if (cw.dir === 'h') { for (let i = -3; i <= 3; i++) ctx.fillRect(cw.x + i * 9 - 3, cw.y - 25, 5, 50); }
    else { for (let i = -3; i <= 3; i++) ctx.fillRect(cw.x - 25, cw.y + i * 9 - 3, 50, 5); }
  }
  ctx.restore();
}


// ------------------------------------------------------------------ roundabouts & bridges
function drawGiveWay(ctx, gx, gy, orient, roadW) {
  ctx.fillStyle = 'rgba(245,240,225,0.5)';
  if (orient === 'v') {
    for (let yy = gy - roadW / 2 + 8; yy < gy + roadW / 2 - 10; yy += 11) ctx.fillRect(gx - 2.5, yy, 5, 6);
  } else {
    for (let xx = gx - roadW / 2 + 8; xx < gx + roadW / 2 - 10; xx += 11) ctx.fillRect(xx, gy - 2.5, 6, 5);
  }
}

function drawRoundabouts(ctx, map, th, t, lights, night) {
  for (const rb of map.roundabouts || []) {
    const x = rb.x, y = rb.y, island = rb.island, lane = rb.lane;
    const outer = island + lane, rad = island + lane / 2;
    // grounded shadow + pavement apron
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.arc(x + 5, y + 7, outer + 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = th.sidewalk; ctx.beginPath(); ctx.arc(x, y, outer + 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.5; ctx.stroke();
    // circular carriageway
    ctx.fillStyle = th.road; ctx.beginPath(); ctx.arc(x, y, outer, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = lane * 0.55;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
    // dashed circulating lane guide
    ctx.strokeStyle = 'rgba(245,240,225,0.28)'; ctx.lineWidth = 2; ctx.setLineDash([9, 15]);
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    // counter-clockwise arrows painted on the tarmac
    ctx.fillStyle = 'rgba(245,240,225,0.36)';
    for (const a of [0.55, 2.1, 3.7, 5.25]) {
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      const tx = Math.sin(a), ty = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(px + tx * 11, py + ty * 11);
      ctx.lineTo(px - tx * 4 + nx * 6, py - ty * 4 + ny * 6);
      ctx.lineTo(px - tx * 4 - nx * 6, py - ty * 4 - ny * 6); ctx.closePath(); ctx.fill();
    }
    // give-way bars where each street meets the ring
    for (const road of map.roads) {
      if (road.kind !== 'street') continue;
      for (let i = 0; i + 1 < road.pts.length; i++) {
        const [ax, ay] = road.pts[i], [bx, by] = road.pts[i + 1];
        if (ay === by && Math.abs(ay - y) <= lane + 6) {
          const lo = Math.min(ax, bx), hi = Math.max(ax, bx);
          if (lo < x - outer) drawGiveWay(ctx, x - outer - 13, y, 'v', road.w);
          if (hi > x + outer) drawGiveWay(ctx, x + outer + 13, y, 'v', road.w);
        }
        if (ax === bx && Math.abs(ax - x) <= lane + 6) {
          const lo = Math.min(ay, by), hi = Math.max(ay, by);
          if (lo < y - outer) drawGiveWay(ctx, x, y - outer - 13, 'h', road.w);
          if (hi > y + outer) drawGiveWay(ctx, x, y + outer + 13, 'h', road.w);
        }
      }
    }
    // island kerb
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(x, y, island + 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = th.sidewalk; ctx.beginPath(); ctx.arc(x, y, island + 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
    if (rb.style === 'gear') {
      // cobbled island with a great rusted gear turning over a plinth
      ctx.fillStyle = '#6a6054'; ctx.beginPath(); ctx.arc(x, y, island, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.arc(x + Math.cos(a) * island * 0.72, y + Math.sin(a) * island * 0.72, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#8a8274'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
      roundRect(ctx, x - 13, y - 5, 26, 13, 4); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(x, y - 14); ctx.rotate(t * 0.35);
      ctx.fillStyle = '#b5702e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
      const R = island * 0.62;
      for (let k = 0; k < 10; k++) { ctx.save(); ctx.rotate(k * Math.PI / 5); ctx.fillRect(-3.2, -R - 4.5, 6.4, 7); ctx.strokeRect(-3.2, -R - 4.5, 6.4, 7); ctx.restore(); }
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a4a3c'; ctx.beginPath(); ctx.arc(0, 0, R * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      // green island with a flower bed and a little working fountain
      ctx.fillStyle = '#6f9459'; ctx.beginPath(); ctx.arc(x, y, island, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.stroke();
      const cols = ['#e0567d', '#f2c14e', '#fdf6e3', '#b678ff'];
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + 0.2;
        ctx.fillStyle = cols[k % 4]; ctx.beginPath(); ctx.arc(x + Math.cos(a) * island * 0.76, y + Math.sin(a) * island * 0.76, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#d8d2c0'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(x, y, island * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5e93b0'; ctx.beginPath(); ctx.arc(x, y, island * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b6ad96'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      roundRect(ctx, x - 4, y - 13, 8, 15, 2); ctx.fill(); ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const kk = (k / 6 + t * 0.55) % 1, a = k * 1.05 + 0.4;
        ctx.fillStyle = `rgba(225,244,252,${0.85 * (1 - kk)})`;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * kk * 15, y - 14 + Math.sin(kk * Math.PI) * 12 * 0.6 + kk * 9, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (night > 0.15) for (const a of [-Math.PI * 0.75, Math.PI * 0.25]) {
      lights.push({ x: x + Math.cos(a) * (outer + 10), y: y + Math.sin(a) * (outer + 10) - 48, r: 100, rgb: '255,226,160', a: 0.18, base: 0.03 });
    }
  }
}

function drawBridges(ctx, map, th, vis) {
  for (const br of map.bridges || []) {
    const { x1, x2, y, w } = br;
    if (x2 < vis.x0 - 100 || x1 > vis.x1 + 100 || y + w < vis.y0 - 240 || y - w > vis.y1 + 240) continue;
    const hw = w / 2, len = x2 - x1;
    // shadow cast on the river below
    ctx.fillStyle = 'rgba(0,0,0,0.26)'; roundRect(ctx, x1 - 18, y - hw - 10 + 16, len + 36, w + 24, 8); ctx.fill();
    // stone abutments at both landings
    for (const ax of [x1 - 16, x2 - 12]) {
      ctx.fillStyle = '#a59c88'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
      roundRect(ctx, ax, y - hw - 18, 28, w + 36, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.6;
      for (let yy = y - hw - 8; yy < y + hw + 14; yy += 16) { ctx.beginPath(); ctx.moveTo(ax + 2, yy); ctx.lineTo(ax + 26, yy); ctx.stroke(); }
    }
    // deck slab + sidewalks + asphalt
    ctx.fillStyle = '#989080'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    roundRect(ctx, x1 - 8, y - hw - 12, len + 16, w + 24, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = th.sidewalk; ctx.fillRect(x1, y - hw - 11, len, 11); ctx.fillRect(x1, y + hw, len, 11);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x1, y - hw); ctx.lineTo(x2, y - hw); ctx.moveTo(x1, y + hw); ctx.lineTo(x2, y + hw); ctx.stroke();
    ctx.fillStyle = th.road; ctx.fillRect(x1, y - hw, len, w);
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fillRect(x1, y - hw + 4, len, w * 0.4);
    // edge lines + double centre line
    ctx.fillStyle = 'rgba(245,240,225,0.42)'; ctx.fillRect(x1, y - hw + 5, len, 2.5); ctx.fillRect(x1, y + hw - 7.5, len, 2.5);
    ctx.fillStyle = th.roadLine; ctx.fillRect(x1, y - 3.6, len, 2.4); ctx.fillRect(x1, y + 1.2, len, 2.4);
    // pavement seams + expansion joints
    ctx.strokeStyle = 'rgba(0,0,0,0.24)'; ctx.lineWidth = 2;
    for (let xx = x1 + 40; xx < x2; xx += 60) {
      ctx.beginPath(); ctx.moveTo(xx, y - hw - 11); ctx.lineTo(xx, y - hw); ctx.moveTo(xx, y + hw); ctx.lineTo(xx, y + hw + 11); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo((x1 + x2) / 2, y - hw); ctx.lineTo((x1 + x2) / 2, y + hw); ctx.stroke();
    // railings on both edges: painted iron posts and rails
    for (const side of [-1, 1]) {
      const ry = y + side * (hw + 11);
      const lift = side < 0 ? 18 : -2;
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, ry + lift); ctx.lineTo(x2, ry + lift); ctx.stroke();
      ctx.strokeStyle = '#a54536'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, ry + lift); ctx.lineTo(x2, ry + lift); ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, ry + lift + 8); ctx.lineTo(x2, ry + lift + 8); ctx.stroke();
      ctx.strokeStyle = '#7a3a2e'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x1, ry + lift + 8); ctx.lineTo(x2, ry + lift + 8); ctx.stroke();
      for (let xx = x1 + 10; xx <= x2 - 6; xx += 46) {
        ctx.fillStyle = '#8a3a2e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2;
        roundRect(ctx, xx - 4, ry + lift - 5, 8, 20, 2); ctx.fill(); ctx.stroke();
      }
    }
    // name plaque on the south railing
    paintSign(ctx, 'WHISPERWOOD BRIDGE', (x1 + x2) / 2, y + hw + 27, { bg: '#f3ead4', fg: '#3b2c1e', font: '900 12px Georgia, serif', h: 22, padX: 16, radius: 3 });
    // chevrons on the forest road pointing the way
    ctx.fillStyle = 'rgba(245,240,225,0.42)';
    for (let k = 0; k < 3; k++) { const cx = x2 + 24 + k * 16; ctx.beginPath(); ctx.moveTo(cx, y - 8); ctx.lineTo(cx + 9, y); ctx.lineTo(cx, y + 8); ctx.lineTo(cx + 4, y); ctx.closePath(); ctx.fill(); }
  }
}

// stone suspension pylons standing along the north edge of the bridge (y-sorted with the townsfolk)
function drawBridgeTowers(ctx, br, t) {
  const { x1, x2, y, w } = br, hw = w / 2;
  for (const tx of [x1 + 78, x2 - 78]) {
    const baseY = y - hw - 12;
    // cables sweep from the tower top down to deck anchors
    for (const dir of [-1, 1]) {
      const ex = tx + dir * 74;
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(tx, baseY - 98); ctx.quadraticCurveTo(tx + dir * 34, baseY - 12, ex, baseY + 2); ctx.stroke();
      ctx.strokeStyle = '#8f8a80'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tx, baseY - 98); ctx.quadraticCurveTo(tx + dir * 34, baseY - 12, ex, baseY + 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(28,27,34,0.8)'; ctx.lineWidth = 2;
      for (let k = 1; k <= 3; k++) {
        const kk = k / 4, hx = tx + dir * 74 * kk;
        const hy = (1 - kk) * (1 - kk) * (baseY - 98) + 2 * (1 - kk) * kk * (baseY - 12) + kk * kk * (baseY + 2);
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, baseY + 2); ctx.stroke();
      }
    }
    // tapering stone pylon
    ctx.fillStyle = '#b0a690'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(tx - 21, baseY); ctx.lineTo(tx - 15, baseY - 104); ctx.lineTo(tx + 15, baseY - 104); ctx.lineTo(tx + 21, baseY); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.6;
    for (let yy = baseY - 12; yy > baseY - 100; yy -= 14) { ctx.beginPath(); ctx.moveTo(tx - 19, yy); ctx.lineTo(tx + 19, yy); ctx.stroke(); }
    // shadowed arch window
    archPath(ctx, tx - 8, baseY - 82, 16, 36); ctx.fillStyle = '#2a394d'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.stroke();
    // cap, pyramid roof, gold finial lamp
    ctx.fillStyle = '#8a8274'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.fillRect(tx - 20, baseY - 116, 40, 13); ctx.strokeRect(tx - 20, baseY - 116, 40, 13);
    ctx.fillStyle = '#7a3a2e'; ctx.beginPath(); ctx.moveTo(tx - 24, baseY - 116); ctx.lineTo(tx, baseY - 136); ctx.lineTo(tx + 24, baseY - 116); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, baseY - 136); ctx.lineTo(tx, baseY - 152); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ffe38a' : '#b89a50'; ctx.beginPath(); ctx.arc(tx, baseY - 154, 4, 0, Math.PI * 2); ctx.fill();
  }
}

// ------------------------------------------------------------------ street props (bus stop, pier, campfire, berry patch)
function drawStreetProp(ctx, p, env) {
  const { t, lights, night } = env;
  const x = p.x, y = p.y;
  if (p.kind === 'busstop') {
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 42); ctx.stroke();
    ctx.fillStyle = '#2f6fa3'; roundRect(ctx, x - 20, y - 60, 40, 22, 5); ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 12px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BUS', x, y - 48);
  } else if (p.kind === 'fishing') {
    // stool, tackle box, bucket and two rods cast into the lake
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a3a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
    roundRect(ctx, x - 30, y - 16, 22, 6, 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 27, y - 10, 4, 12); ctx.strokeRect(x - 27, y - 10, 4, 12); ctx.fillRect(x - 15, y - 10, 4, 12); ctx.strokeRect(x - 15, y - 10, 4, 12);
    // bucket
    ctx.fillStyle = '#6f8fa3'; ctx.beginPath(); ctx.moveTo(x - 2, y - 14); ctx.lineTo(x + 14, y - 14); ctx.lineTo(x + 11, y + 2); ctx.lineTo(x + 1, y + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 6, y - 14, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#9fd8e8'; ctx.beginPath(); ctx.ellipse(x + 6, y - 12, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    // rods
    for (const [ox, len, col] of [[18, -34, '#c9a26a'], [26, -26, '#7a5a38']]) {
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + ox, y - 2); ctx.quadraticCurveTo(x + ox + 14, y - 26, x + ox + len, y - 44); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + ox, y - 2); ctx.quadraticCurveTo(x + ox + 14, y - 26, x + ox + len, y - 44); ctx.stroke();
      const tx2 = x + ox + len, ty2 = y - 44, bob = Math.sin(t * 2 + ox) * 3;
      ctx.strokeStyle = 'rgba(240,240,230,0.65)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx2, ty2); ctx.lineTo(tx2 + 6, y + 24 + bob); ctx.stroke();
      ctx.fillStyle = '#e04848'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(tx2 + 6, y + 24 + bob, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7f1e1'; ctx.beginPath(); ctx.arc(tx2 + 6, y + 24 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(220,240,250,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(tx2 + 6, y + 24 + bob, 8 + (1 - (Math.sin(t * 2 + ox) + 1) / 2) * 6, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // a little hand-painted sign
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 44, y); ctx.lineTo(x - 44, y - 34); ctx.stroke();
    paintSign(ctx, 'FISHING', x - 44, y - 42, { bg: '#f3ead4', fg: '#3b2c1e', font: '900 10px "Trebuchet MS", sans-serif', h: 18, padX: 8, radius: 3 });
  } else if (p.kind === 'campfire') {
    // ring of stones, crossed logs, leaping flames, embers and smoke
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 40, 13, 0, 0, Math.PI * 2); ctx.fill();
    // two log seats
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#7a5a38'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
      roundRect(ctx, x + s * 56 - 20, y - 2, 40, 14, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a36a'; ctx.beginPath(); ctx.ellipse(x + s * 56 + s * 18, y + 5, 5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // ash bed
    ctx.fillStyle = '#3a3430'; ctx.beginPath(); ctx.ellipse(x, y, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
    // logs
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 18, y + 4); ctx.lineTo(x + 16, y - 6); ctx.moveTo(x - 16, y - 6); ctx.lineTo(x + 18, y + 4); ctx.stroke();
    ctx.strokeStyle = '#6b4426'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 18, y + 4); ctx.lineTo(x + 16, y - 6); ctx.moveTo(x - 16, y - 6); ctx.lineTo(x + 18, y + 4); ctx.stroke();
    // stones
    for (let k = 0; k < 9; k++) {
      const a = k * Math.PI * 2 / 9 + 0.2;
      const sx = x + Math.cos(a) * 31, sy = y + Math.sin(a) * 12 + 2;
      ctx.fillStyle = k % 2 ? '#8a8a86' : '#767672'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(sx, sy, 7.5, 5.2, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // flames (layered, flickering)
    const fl = Math.sin(t * 9) * 2, fl2 = Math.sin(t * 7 + 1.3) * 2.4;
    for (const [h, w2, col, dx, ph] of [[38, 15, '#e85a2a', 0, 0], [28, 11, '#ff9a3a', -3, 1.2], [22, 9, '#ffd65a', 3, 2.4], [13, 6, '#fff3c4', 0, 3.1]]) {
      const wob = Math.sin(t * 8 + ph);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - w2, y - 2);
      ctx.quadraticCurveTo(x - w2 * 0.7 + wob * 2, y - h * 0.55, x + dx + wob * 3 + fl * (h / 38), y - h - fl2 * 0.4);
      ctx.quadraticCurveTo(x + w2 * 0.7 + wob * 2, y - h * 0.55, x + w2, y - 2); ctx.closePath(); ctx.fill();
    }
    // smoke & embers
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.32 + k / 3) % 1;
      ctx.fillStyle = `rgba(220,214,204,${0.26 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(t + k * 2) * 10 * ph + ph * 12, y - 44 - ph * 52, 6 + ph * 14, 0, Math.PI * 2); ctx.fill();
    }
    for (let k = 0; k < 5; k++) {
      const ph = (t * 0.8 + k * 0.2) % 1;
      ctx.fillStyle = `rgba(255,190,90,${0.9 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(k * 2.4 + t * 2) * 10 * ph, y - 24 - ph * 46, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    lights.push({ x, y: y - 16, r: 190, rgb: '255,150,70', a: 0.42, base: 0.2 });
  } else if (p.kind === 'forage') {
    // three berry-laden bushes and a woven basket
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (const [ox, oy, sc] of [[-24, 0, 1], [2, 4, 1.15], [26, -2, 0.9]]) {
      ctx.fillStyle = '#3a6b45'; ctx.beginPath(); ctx.ellipse(x + ox - 10 * sc, y + oy - 12 * sc, 14 * sc, 11 * sc, 0, 0, Math.PI * 2); ctx.ellipse(x + ox + 10 * sc, y + oy - 13 * sc, 15 * sc, 12 * sc, 0, 0, Math.PI * 2); ctx.ellipse(x + ox, y + oy - 20 * sc, 15 * sc, 14 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4f8f58'; ctx.beginPath(); ctx.arc(x + ox - 4 * sc, y + oy - 26 * sc, 6 * sc, 0, Math.PI * 2); ctx.fill();
      const berries = [[-12, -12], [-2, -22], [8, -10], [14, -22], [0, -10], [-8, -24], [12, -26]];
      berries.forEach(([bx2, by2], k) => { ctx.fillStyle = k % 3 === 0 ? '#6b4fa3' : '#d9405a'; ctx.beginPath(); ctx.arc(x + ox + bx2 * sc, y + oy + by2 * sc, 3.2 * sc, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.2; ctx.stroke(); });
    }
    // basket
    ctx.fillStyle = '#b08950'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x + 30, y + 6); ctx.lineTo(x + 52, y + 6); ctx.lineTo(x + 49, y - 6); ctx.lineTo(x + 33, y - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 41, y - 6, 9, Math.PI, 0); ctx.stroke();
    for (const [ox, col] of [[-4, '#d9405a'], [0, '#6b4fa3'], [4, '#d9405a']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 41 + ox, y - 4, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = 'rgba(60,40,20,0.4)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 34, y + 1); ctx.lineTo(x + 48, y + 1); ctx.stroke();
  }
}

const lampCache = {};
function lampsFor(map) {
  if (lampCache[map.id]) return lampCache[map.id];
  const out = [];
  const bs = buildingsInMap(map.id);
  for (const r of map.roads) {
    if (r.kind === 'alley' || r.kind === 'trail') continue;
    let acc = 60 + ((r.name.length * 37) % 50);
    let side = 1;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay); if (len < 1) continue;
      const ux = (bx - ax) / len, uy = (by - ay) / len, nx = -uy, ny = ux;
      let d = acc;
      while (d < len) {
        const px = ax + ux * d + nx * side * (r.w / 2 + 10);
        const py = ay + uy * d + ny * side * (r.w / 2 + 10);
        if (px > 16 && px < map.worldW - 16 && py > 16 && py < map.worldH - 16) {
          let blocked = false;
          for (const b of bs) {
            const br = buildingRect(b);
            if (px > br.x - 10 && px < br.x + br.w + 10 && py > br.y - 10 && py < br.y + br.h + 8) { blocked = true; break; }
          }
          for (const rb of map.roundabouts || []) {
            if (Math.hypot(px - rb.x, py - rb.y) < rb.island + rb.lane + 18) { blocked = true; break; }
          }
          if (!blocked) out.push({ x: px, y: py });
        }
        side = -side; d += 150;
      }
      acc = d - len;
    }
  }
  // neat lamp posts around each roundabout island and along bridges
  for (const rb of map.roundabouts || []) {
    for (const a of [-Math.PI * 0.75, Math.PI * 0.25]) {
      out.push({ x: rb.x + Math.cos(a) * (rb.island + rb.lane + 10), y: rb.y + Math.sin(a) * (rb.island + rb.lane + 10), soft: true });
    }
  }
  for (const br of map.bridges || []) {
    const len = br.x2 - br.x1, n = Math.max(2, Math.round(len / 130));
    for (let i = 0; i < n; i++) {
      const bx = br.x1 + (i + 0.5) * (len / n);
      out.push({ x: bx, y: br.y + (i % 2 ? 1 : -1) * (br.w / 2 + 8) });
    }
  }
  lampCache[map.id] = out;
  return out;
}

function drawLampPost(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23222b'; ctx.fillRect(x - 2.5, y - 50, 5, 50);
  ctx.fillStyle = '#3a3945'; roundRect(ctx, x - 13, y - 58, 26, 8, 4); ctx.fill();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(x, y - 50, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
}

// ------------------------------------------------------------------ flat scenery
function drawFlatScenery(ctx, s, th, t) {
  if (s.k === 'pond') {
    const { x, y, rx, ry } = s;
    ctx.fillStyle = '#3f6d86'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8cfa8'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = 'rgba(120,180,205,0.45)'; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.8, ry * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.15 + i / 3) % 1;
      ctx.strokeStyle = `rgba(225,242,250,${0.4 * (1 - k)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x + rx * 0.18 * Math.sin(i * 2 + t * 0.4), y + ry * 0.15 * Math.cos(i * 1.3), rx * 0.32 * (0.3 + k), ry * 0.34 * (0.3 + k), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#4f8f58';
    for (const [lx, ly] of [[x - rx * 0.45, y - ry * 0.2], [x + rx * 0.35, y + ry * 0.25], [x + rx * 0.5, y - ry * 0.3]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    // a duck paddling in circles
    const dx = x + Math.cos(t * 0.25) * rx * 0.4, dy = y + Math.sin(t * 0.25) * ry * 0.4 + 4;
    ctx.fillStyle = '#f7f1e1'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(dx, dy, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(dx + 5, dy - 5, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8a13b'; ctx.fillRect(dx + 8, dy - 5.5, 4, 2);
  } else if (s.k === 'puddle') {
    ctx.fillStyle = 'rgba(42,54,72,0.5)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(190,215,235,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s.x - s.rx * 0.2, s.y - s.ry * 0.2, s.rx * 0.45, s.ry * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (s.k === 'dock') {
    const { x1, y1, x2, y2, w } = s;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    // shadow on the water + reflection posts
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = w + 8; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x1 + 5, y1 + 8); ctx.lineTo(x2 + 5, y2 + 8); ctx.stroke();
    for (let d = 20; d <= len; d += 46) for (const side of [-1, 1]) {
      const px = x1 + ux * d + nx * side * (w / 2 - 2), py = y1 + uy * d + ny * side * (w / 2 - 2);
      ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 10); ctx.stroke();
      ctx.strokeStyle = '#2a1e12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px, py + 10); ctx.stroke();
    }
    // deck
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = w + 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#a67c4a'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,220,180,0.22)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1 + nx * 5, y1 + ny * 5); ctx.lineTo(x2 + nx * 5, y2 + ny * 5); ctx.stroke();
    // plank seams
    ctx.strokeStyle = 'rgba(50,32,16,0.5)'; ctx.lineWidth = 2;
    for (let d = 8; d < len; d += 14) {
      const px = x1 + ux * d, py = y1 + uy * d;
      ctx.beginPath(); ctx.moveTo(px - nx * (w / 2 - 2), py - ny * (w / 2 - 2)); ctx.lineTo(px + nx * (w / 2 - 2), py + ny * (w / 2 - 2)); ctx.stroke();
    }
    // end posts and mooring rope
    for (const side of [-1, 1]) {
      const px = x2 - ux * 4 + nx * side * (w / 2 - 2), py = y2 - uy * 4 + ny * side * (w / 2 - 2);
      ctx.fillStyle = '#5a3e24'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
      roundRect(ctx, px - 5, py - 16, 10, 22, 3); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x2 - 4, y2 - 10); ctx.quadraticCurveTo(x2 + 16, y2 + 6, x2 + 6, y2 + 15); ctx.stroke();
    // little floating ring
    ctx.strokeStyle = '#e0563c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x2 + 2, y2 + 12, 6, 0, Math.PI * 2); ctx.stroke();
  } else if (s.k === 'rail') {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#5b544c'; ctx.lineWidth = 30; tracePoly(ctx, s.pts); ctx.stroke();
    ctx.strokeStyle = '#3c2f25'; ctx.lineWidth = 4;
    for (let i = 0; i < s.pts.length - 1; i++) {
      const [ax, ay] = s.pts[i], [bx, by] = s.pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let d = 12; d < len; d += 34) {
        const px = ax + ux * d, py = ay + uy * d;
        ctx.beginPath(); ctx.moveTo(px + uy * 15, py - ux * 15); ctx.lineTo(px - uy * 15, py + ux * 15); ctx.stroke();
      }
    }
    for (const off of [-7, 7]) {
      ctx.strokeStyle = '#9a958f'; ctx.lineWidth = 3.5;
      for (let i = 0; i < s.pts.length - 1; i++) {
        const [ax, ay] = s.pts[i], [bx, by] = s.pts[i + 1];
        const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
        ctx.beginPath(); ctx.moveTo(ax + nx * off, ay + ny * off); ctx.lineTo(bx + nx * off, by + ny * off); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------------ upright scenery
function drawSceneryItem(ctx, s, env) {
  const { t, th, lights, night } = env;
  const x = s.x, y = s.y;
  switch (s.k) {
    case 'tree': {
      const sw = Math.sin(t * 1.1 + x * 0.05) * 2;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d4630'; ctx.fillRect(x - 4, y - 32, 8, 32);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(x - 4, y - 32, 8, 32);
      ctx.fillStyle = shade(th.tree, -18);
      ctx.beginPath(); ctx.arc(x - 14, y - 42, 20, 0, Math.PI * 2); ctx.arc(x + 15, y - 44, 21, 0, Math.PI * 2); ctx.arc(x, y - 54, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = th.tree;
      ctx.beginPath(); ctx.arc(x - 12 + sw * 0.5, y - 46, 16, 0, Math.PI * 2); ctx.arc(x + 12 + sw * 0.5, y - 48, 17, 0, Math.PI * 2); ctx.arc(x + sw, y - 60, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = th.treeHi;
      ctx.beginPath(); ctx.arc(x - 7 + sw, y - 66, 9, 0, Math.PI * 2); ctx.arc(x + 11 + sw, y - 58, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pine': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d4630'; ctx.fillRect(x - 3, y - 16, 6, 16);
      for (let i = 0; i < 3; i++) {
        const by = y - 12 - i * 20, hw = 24 - i * 5, top = by - 28;
        ctx.fillStyle = i === 2 ? th.treeHi : shade(th.tree, -10 + i * 5);
        ctx.beginPath(); ctx.moveTo(x - hw, by); ctx.lineTo(x + hw, by); ctx.lineTo(x, top); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      }
      break;
    }
    case 'bush': {
      ctx.fillStyle = th.tree; ctx.beginPath(); ctx.ellipse(x - 9, y - 9, 13, 9, 0, 0, Math.PI * 2); ctx.ellipse(x + 9, y - 10, 14, 10, 0, 0, Math.PI * 2); ctx.ellipse(x, y - 14, 12, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = th.treeHi; ctx.beginPath(); ctx.arc(x - 3, y - 19, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'flowers': {
      ctx.fillStyle = '#7a6a50'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
      const cols = ['#f2c14e', '#e0567d', '#fdf6e3', '#b678ff', '#ff8b5a'];
      for (let i = 0; i < 5; i++) {
        const fx = x - 12 + i * 6, h = 10 + ((i * 5 + Math.round(x)) % 7), sw = Math.sin(t * 1.6 + i + x) * 1.6;
        ctx.strokeStyle = '#3f6b3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + sw, y - h); ctx.stroke();
        ctx.fillStyle = cols[(i + i * i + Math.abs(Math.round(x)) % 5) % 5];
        ctx.beginPath(); ctx.arc(fx + sw, y - h, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'bench': {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x, y, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d2c33'; ctx.fillRect(x - 19, y - 13, 4, 13); ctx.fillRect(x + 15, y - 13, 4, 13);
      ctx.fillStyle = '#b0783f'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      roundRect(ctx, x - 23, y - 21, 46, 8, 3); ctx.fill(); ctx.stroke();
      roundRect(ctx, x - 23, y - 37, 46, 7, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2d2c33'; ctx.fillRect(x - 19, y - 30, 4, 10); ctx.fillRect(x + 15, y - 30, 4, 10);
      break;
    }
    case 'hydrant': {
      ctx.fillStyle = '#c4453c'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      roundRect(ctx, x - 6, y - 18, 12, 18, 3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 18, 6, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillRect(x - 10, y - 13, 20, 4);
      break;
    }
    case 'bin': {
      ctx.fillStyle = '#59606a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      roundRect(ctx, x - 9, y - 22, 18, 22, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#767e88'; roundRect(ctx, x - 11, y - 27, 22, 6, 3); ctx.fill(); ctx.stroke();
      break;
    }
    case 'mailbox': {
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - 2.5, y - 20, 5, 20);
      ctx.fillStyle = '#2f6fa3'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      roundRect(ctx, x - 11, y - 36, 22, 17, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7f1e1'; ctx.fillRect(x - 6, y - 30, 12, 3);
      break;
    }
    case 'fountain': {
      const R = 42;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 2, R + 4, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9c1ac'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y - 6, R, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5e93b0'; ctx.beginPath(); ctx.ellipse(x, y - 6, R - 9, 10.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b6ad96'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - 8, y - 34, 16, 26, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y - 36, 13, 5, 0, 0, Math.PI * 2); ctx.fillStyle = '#c9c1ac'; ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const k = (i * 0.37 + t * 0.6) % 1;
        const ang = i * Math.PI / 3 + 0.3;
        const dx = Math.cos(ang) * (4 + k * 22);
        const dy = -Math.sin(k * Math.PI) * 22 + k * 16;
        ctx.fillStyle = `rgba(215,240,250,${0.8 - 0.5 * k})`;
        ctx.beginPath(); ctx.arc(x + dx, y - 42 + dy + 8, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        const k = (i * 0.25 + t * 0.9) % 1;
        ctx.fillStyle = `rgba(225,244,252,${0.6 * (1 - k)})`;
        ctx.beginPath(); ctx.ellipse(x, y - 6, 8 + k * 28, 2 + k * 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'statue': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9a948a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - 16, y - 18, 32, 18, 3); ctx.fill(); ctx.stroke();
      drawStick(ctx, x, y - 17, { color: '#6f6a62', accent: '#8f8a80', scale: 0.86, phase: 0, shadow: false, hat: 'hair', facing: 1 });
      break;
    }
    case 'flagpole': {
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 66); ctx.stroke();
      ctx.strokeStyle = '#d8d4c8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 66); ctx.stroke();
      const w1 = Math.sin(t * 3 + x * 0.1) * 4;
      ctx.fillStyle = s.color || '#d6483b'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.quadraticCurveTo(x + 16, y - 68 + w1, x + 32, y - 60 + w1);
      ctx.quadraticCurveTo(x + 16, y - 52 - w1 * 0.5, x, y - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.beginPath(); ctx.arc(x, y - 67, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'crates': {
      const flip = hash(x + y) > 0.5;
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 4, y, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
      const box = (bx, by, bw, bh) => {
        ctx.fillStyle = '#a67c4a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2;
        roundRect(ctx, bx, by, bw, bh, 3); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx + 3, by + 3); ctx.lineTo(bx + bw - 3, by + bh - 3); ctx.moveTo(bx + bw - 3, by + 3); ctx.lineTo(bx + 3, by + bh - 3); ctx.stroke();
      };
      box(x + (flip ? -26 : -14), y - 26, 28, 26);
      box(x + (flip ? 4 : 16), y - 18, 16, 18);
      box(x - 8, y - 46, 22, 20);
      break;
    }
    case 'dumpster': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f7a52'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - 26, y - 36, 52, 36, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2f5d3e'; ctx.beginPath(); ctx.moveTo(x - 28, y - 36); ctx.lineTo(x + 28, y - 36); ctx.lineTo(x + 22, y - 46); ctx.lineTo(x - 22, y - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 14, y - 32); ctx.lineTo(x - 14, y - 4); ctx.moveTo(x + 8, y - 32); ctx.lineTo(x + 8, y - 4); ctx.stroke();
      break;
    }
    case 'car':
    case 'truck': {
      // Parked cars are real-car sized: clearly longer and taller than a 45px stick figure.
      const big = s.k === 'truck';
      const L = big ? 62 : 52, H = big ? 34 : 27, cabH = big ? 16 : 19;
      const flip = hash(x) > 0.5 ? 1 : -1;
      ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.beginPath(); ctx.ellipse(x, y + 3, L + 6, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1b22';
      for (const wx of [-L * 0.58, L * 0.58]) { ctx.beginPath(); ctx.arc(x + wx, y - 9, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9a948a'; ctx.beginPath(); ctx.arc(x + wx, y - 9, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#1c1b22'; }
      ctx.fillStyle = s.color || '#b84a3e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      roundRect(ctx, x - L, y - 10 - H, L * 2, H, 9); ctx.fill(); ctx.stroke();
      const cabW = big ? 46 : 58, cabX = big ? -L * 0.52 * (flip > 0 ? 1 : -1) : L * 0.12 * flip;
      roundRect(ctx, x + cabX - cabW / 2, y - 10 - H - cabH, cabW, cabH + 5, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bfe0ee';
      roundRect(ctx, x + cabX - cabW / 2 + 6, y - 8 - H - cabH, cabW - 12, cabH - 4, 3); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + cabX, y - 8 - H - cabH); ctx.lineTo(x + cabX, y - 6 - H); ctx.stroke();
      ctx.fillStyle = '#ffe38a';
      ctx.fillRect(x + (L - 9) * flip - 2, y - 10 - H + 5, 7, 6); ctx.fillRect(x - (L - 9) * flip - 5, y - 10 - H + 5, 7, 6);
      break;
    }
    case 'billboard': {
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x - 48, y); ctx.lineTo(x - 48, y - 74); ctx.moveTo(x + 48, y); ctx.lineTo(x + 48, y - 74); ctx.stroke();
      ctx.strokeStyle = '#6b5a48'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 48, y); ctx.lineTo(x - 48, y - 74); ctx.moveTo(x + 48, y); ctx.lineTo(x + 48, y - 74); ctx.stroke();
      ctx.fillStyle = '#2a2832'; ctx.strokeStyle = '#f7f1e1'; ctx.lineWidth = 3;
      roundRect(ctx, x - 88, y - 142, 176, 68, 5); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe08a'; ctx.font = '900 18px Georgia, serif';
      ctx.fillText(s.lines[0], x, y - 120);
      ctx.fillStyle = '#f7f1e1'; ctx.font = '700 11px "Trebuchet MS", sans-serif';
      ctx.fillText(s.lines[1], x, y - 96);
      lights.push({ x, y: y - 106, r: 110, rgb: '255,220,150', a: 0.26, base: 0.08 });
      break;
    }
    case 'neon': {
      // free-standing neon sign on a little stand
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.moveTo(x - 14, y); ctx.lineTo(x, y - 12); ctx.moveTo(x + 14, y); ctx.lineTo(x, y - 12); ctx.stroke();
      const pulse = 0.75 + 0.25 * Math.sin(t * 4 + x * 0.3);
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 22px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(s.text).width + 26;
      ctx.fillStyle = 'rgba(22,20,28,0.85)'; ctx.strokeStyle = s.color; ctx.lineWidth = 2.5;
      roundRect(ctx, x - tw / 2, y - 74, tw, 32, 7); ctx.fill(); ctx.stroke();
      ctx.shadowColor = s.color; ctx.shadowBlur = 18 * pulse;
      ctx.fillStyle = s.color; ctx.fillText(s.text, x, y - 57);
      ctx.shadowBlur = 0;
      ctx.restore();
      lights.push({ x, y: y - 58, r: 90, rgb: hexToRgb(s.color), a: 0.34, base: 0.1 });
      break;
    }
    case 'signpost': {
      ctx.fillStyle = '#6b4f33'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      ctx.fillRect(x - 4, y - 52, 8, 52); ctx.strokeRect(x - 4, y - 52, 8, 52);
      ctx.font = '900 12.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = Math.max(96, ctx.measureText(s.text).width + 24);
      ctx.fillStyle = '#f3ead4'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - tw / 2, y - 84, tw, 38, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.fillText(s.text, x, y - 72);
      ctx.font = 'italic 600 10px "Trebuchet MS", sans-serif'; ctx.fillStyle = '#5a4a3a';
      ctx.fillText(s.sub, x, y - 56);
      break;
    }
    case 'noticeboard': {
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x - 30, y - 46, 5, 46); ctx.fillRect(x + 25, y - 46, 5, 46);
      ctx.fillStyle = '#8a6a45'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - 40, y - 82, 80, 50, 4); ctx.fill(); ctx.stroke();
      const papers = [[-28, -74, '#f7f1e1'], [-8, -68, '#ffe9b8'], [12, -75, '#e8f1f8'], [2, -60, '#f7d9e2']];
      for (const [ox, oy, col] of papers) {
        ctx.fillStyle = col; ctx.fillRect(x + ox, y + oy, 16, 12);
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + ox, y + oy, 16, 12);
        ctx.fillRect(x + ox + 3, y + oy + 3, 10, 1.5); ctx.fillRect(x + ox + 3, y + oy + 6, 7, 1.5);
      }
      break;
    }
    case 'boat': {
      const bob = Math.sin(t * 1.3 + x * 0.02) * 3, tilt = Math.sin(t * 1.1 + x * 0.01) * 0.05;
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(4, 9, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = s.color || '#b5523b'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-22, 15, 0, 15); ctx.quadraticCurveTo(26, 15, 36, 0); ctx.quadraticCurveTo(8, 6, -34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b98a'; ctx.beginPath(); ctx.ellipse(0, 3, 25, 4.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#8a6a45'; ctx.fillRect(-16, -2, 15, 5); ctx.strokeRect(-16, -2, 15, 5);
      ctx.strokeStyle = '#6b4f33'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, 2); ctx.lineTo(26, -13); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(32, -15, 7, 4, 0.4, 0, Math.PI * 2); ctx.fillStyle = '#6b4f33'; ctx.fill();
      ctx.restore();
      break;
    }
    case 'rock': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a8a86'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x - 18, y - 18); ctx.lineTo(x - 2, y - 26); ctx.lineTo(x + 14, y - 20); ctx.lineTo(x + 24, y - 5); ctx.lineTo(x + 18, y + 2); ctx.lineTo(x - 14, y + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8a8a2'; ctx.beginPath(); ctx.moveTo(x - 16, y - 16); ctx.lineTo(x - 2, y - 23); ctx.lineTo(x + 8, y - 18); ctx.lineTo(x - 4, y - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c8a52'; ctx.beginPath(); ctx.ellipse(x + 10, y - 6, 8, 4, 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'log': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5a38'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      roundRect(ctx, x - 32, y - 18, 62, 18, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a36a'; ctx.beginPath(); ctx.ellipse(x + 30, y - 9, 6, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x + 30, y - 9, 3, 5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#4f8f52'; ctx.beginPath(); ctx.ellipse(x - 12, y - 18, 16, 4, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d94a3a'; for (const [ox, oy] of [[-18, -22], [-6, -20], [4, -22]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 3, Math.PI, 0); ctx.fill(); }
      break;
    }
    case 'stump': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b4a2c'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.lineTo(x - 12, y - 18); ctx.lineTo(x + 12, y - 18); ctx.lineTo(x + 16, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a36a'; ctx.beginPath(); ctx.ellipse(x, y - 18, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y - 18, 6, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#4f8f52'; ctx.beginPath(); ctx.ellipse(x - 12, y - 3, 5, 7, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d94a3a'; ctx.beginPath(); ctx.arc(x + 14, y - 6, 4, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#f7f1e1'; ctx.beginPath(); ctx.arc(x + 12, y - 7, 1, 0, Math.PI * 2); ctx.arc(x + 16, y - 7, 1, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'mushroom': {
      for (const [ox, oy, sc] of [[-10, 0, 0.8], [8, 2, 1], [0, -8, 0.65]]) {
        ctx.fillStyle = '#f2ead8'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
        ctx.fillRect(x + ox - 3 * sc, y + oy - 10 * sc, 6 * sc, 10 * sc); ctx.strokeRect(x + ox - 3 * sc, y + oy - 10 * sc, 6 * sc, 10 * sc);
        ctx.fillStyle = '#d6483b'; ctx.beginPath(); ctx.ellipse(x + ox, y + oy - 11 * sc, 10 * sc, 7 * sc, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f7f1e1'; ctx.beginPath(); ctx.arc(x + ox - 4 * sc, y + oy - 14 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.arc(x + ox + 3 * sc, y + oy - 15 * sc, 1.5 * sc, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'reeds': {
      for (let i = 0; i < 6; i++) {
        const ox = -18 + i * 7, h = 26 + ((i * 7 + Math.round(x)) % 16), sw = Math.sin(t * 1.4 + i * 0.9 + x * 0.05) * 4;
        ctx.strokeStyle = '#4f7d45'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.quadraticCurveTo(x + ox + sw * 0.4, y - h * 0.6, x + ox + sw, y - h); ctx.stroke();
        if (i % 2 === 0) { ctx.fillStyle = '#6b4a2c'; roundRect(ctx, x + ox + sw - 2.5, y - h - 7, 5, 11, 2.5); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.4; ctx.stroke(); }
        else { ctx.strokeStyle = '#5f9552'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + ox, y - 4); ctx.lineTo(x + ox - 7 + sw * 0.5, y - h * 0.75); ctx.stroke(); }
      }
      break;
    }
    case 'cat': {
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2a30'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y - 10, 10, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 24, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 6, y - 28); ctx.lineTo(x - 5, y - 36); ctx.lineTo(x - 1, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 6, y - 28); ctx.lineTo(x + 5, y - 36); ctx.lineTo(x + 1, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#2b2a30'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 8, y - 4); ctx.quadraticCurveTo(x + 22, y - 4 + Math.sin(t * 1.5) * 4, x + 18, y - 16 + Math.sin(t * 1.5) * 3); ctx.stroke();
      ctx.fillStyle = '#ffe38a';
      ctx.beginPath(); ctx.arc(x - 2.5, y - 25, 1.3, 0, Math.PI * 2); ctx.arc(x + 2.5, y - 25, 1.3, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function drawStringLights(ctx, s, t, lights) {
  const mx = (s.x1 + s.x2) / 2, my = (s.y1 + s.y2) / 2;
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.quadraticCurveTo(mx, my + 44, s.x2, s.y2); ctx.stroke();
  const cols = ['#ffe08a', '#ff8b5a', '#8fe1ff', '#ff9bd2', '#b6ff9e'];
  for (let i = 1; i <= 9; i++) {
    const k = i / 10;
    const bx = (1 - k) * (1 - k) * s.x1 + 2 * (1 - k) * k * mx + k * k * s.x2;
    const by = (1 - k) * (1 - k) * s.y1 + 2 * (1 - k) * k * (my + 44) + k * k * s.y2 + 3;
    const col = cols[i % cols.length];
    const tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7);
    ctx.fillStyle = col; ctx.globalAlpha = 0.55 + 0.45 * tw;
    ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  lights.push({ x: s.x1 + (s.x2 - s.x1) * 0.25, y: my + 18, r: 100, rgb: '255,190,150', a: 0.26, base: 0.06 });
  lights.push({ x: s.x1 + (s.x2 - s.x1) * 0.75, y: my + 18, r: 100, rgb: '255,190,150', a: 0.26, base: 0.06 });
}

function drawLittleDog(ctx, x, y, t, facing) {
  ctx.save();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const bounce = Math.abs(Math.sin(t * 9)) * 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 8 - bounce); ctx.lineTo(x + 9, y - 8 - bounce);
  ctx.moveTo(x - 7, y - 8 - bounce); ctx.lineTo(x - 9 - Math.sin(t * 9) * 3, y);
  ctx.moveTo(x + 7, y - 8 - bounce); ctx.lineTo(x + 9 + Math.sin(t * 9) * 3, y);
  ctx.moveTo(x + 9 * facing, y - 8 - bounce); ctx.lineTo(x + 13 * facing, y - 15 - bounce);
  ctx.stroke();
  ctx.fillStyle = '#fbf6e8'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 14 * facing, y - 18 - bounce, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ ambient pedestrians
const PED_CACHE = new WeakMap();
function pedSegments(p) {
  let res = PED_CACHE.get(p);
  if (res) return res;
  const pts = p.pts; const segs = []; let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.01) continue;
    segs.push({ a, b, len, s0: total }); total += len;
  }
  res = { segs, total };
  PED_CACHE.set(p, res);
  return res;
}
function pedPos(p, idx, t) {
  const { segs, total } = pedSegments(p);
  if (!total || !segs.length) return { x: p.pts[0][0], y: p.pts[0][1], facing: 1, phase: 0 };
  const d = ((t * p.speed + idx * 211 + p.pts[0][0] * 3) % total + total) % total;
  let seg = segs[segs.length - 1];
  for (const s of segs) if (d >= s.s0 && d < s.s0 + s.len) { seg = s; break; }
  const k = (d - seg.s0) / seg.len;
  const dx = seg.b[0] - seg.a[0];
  return {
    x: seg.a[0] + dx * k, y: seg.a[1] + (seg.b[1] - seg.a[1]) * k,
    facing: dx >= -0.001 ? 1 : -1, phase: d * 0.13,
  };
}

// ------------------------------------------------------------------ buildings
// Every style below is its own piece of architecture: different massing and roofline, different
// wall material, window shapes, entrance and signage. Nothing is one template recoloured.
function brickFill(ctx, r, step = 24, row = 13, alpha = 0.16) {
  ctx.strokeStyle = `rgba(0,0,0,${alpha})`; ctx.lineWidth = 1.4;
  let n = 0;
  for (let yy = r.y + row; yy < r.y + r.h; yy += row, n++) {
    ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke();
    for (let xx = r.x + (n % 2 ? 0 : step / 2); xx < r.x + r.w; xx += step) {
      ctx.beginPath(); ctx.moveTo(xx, yy - row); ctx.lineTo(xx, yy); ctx.stroke();
    }
  }
}
function clapboardFill(ctx, r, step = 15, alpha = 0.13) {
  ctx.strokeStyle = `rgba(0,0,0,${alpha})`; ctx.lineWidth = 1.6;
  for (let yy = r.y + step; yy < r.y + r.h; yy += step) { ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke(); }
  ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.7})`; ctx.lineWidth = 1;
  for (let yy = r.y + step - 2; yy < r.y + r.h; yy += step) { ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke(); }
}
function ashlarFill(ctx, r, bw = 52, bh = 26, alpha = 0.13) {
  ctx.strokeStyle = `rgba(0,0,0,${alpha})`; ctx.lineWidth = 1.5;
  let n = 0;
  for (let yy = r.y + bh; yy < r.y + r.h; yy += bh, n++) {
    ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke();
    for (let xx = r.x + (n % 2 ? 0 : bw / 2); xx < r.x + r.w; xx += bw) { ctx.beginPath(); ctx.moveTo(xx, yy - bh); ctx.lineTo(xx, yy); ctx.stroke(); }
  }
}
function corrugatedFill(ctx, r, step = 12) {
  ctx.fillStyle = 'rgba(0,0,0,0.11)';
  for (let xx = r.x; xx < r.x + r.w; xx += step) ctx.fillRect(xx, r.y, step * 0.45, r.h);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let xx = r.x + step * 0.5; xx < r.x + r.w; xx += step) ctx.fillRect(xx, r.y, 2.5, r.h);
}
function archPath(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h); ctx.closePath();
}
function pointPath(ctx, x, y, w, h) {
  // gothic pointed arch
  ctx.beginPath(); ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x, y + h * 0.3, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y + h * 0.3, x + w, y + h); ctx.closePath();
}
function glassPane(ctx, x, y, w, h, lit, dark, rad = 3, lw = 2.5) {
  roundRect(ctx, x, y, w, h, rad); ctx.fillStyle = lit ? '#ffe38a' : dark; ctx.fill();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = lw; ctx.stroke();
}
function paintSign(ctx, text, cx, cy, o = {}) {
  ctx.font = o.font || '900 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width, w = tw + (o.padX ?? 20) * 2, h = o.h ?? 28;
  const x = o.align === 'left' ? cx : cx - w / 2, y = cy - h / 2;
  if (o.bg) { roundRect(ctx, x, y, w, h, o.radius ?? 6); ctx.fillStyle = o.bg; ctx.fill(); }
  if (o.border !== null) { roundRect(ctx, x, y, w, h, o.radius ?? 6); ctx.strokeStyle = o.border || '#1c1b22'; ctx.lineWidth = o.lw ?? 2.5; ctx.stroke(); }
  ctx.fillStyle = o.fg || '#f7f1e1'; ctx.fillText(text, x + w / 2, cy + 1);
  return { x, y, w, h };
}
function finishDoor(ctx, d, sideDoor, open, hl, lights) {
  if (sideDoor) {
    ctx.fillStyle = open ? '#1f7a45' : '#a82f25';
    ctx.beginPath(); ctx.arc(d.x + (d.side === 'right' ? 16 : -16), d.y + 42, 5, 0, Math.PI * 2); ctx.fill();
    if (hl) {
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.ellipse(d.x + (d.side === 'right' ? 10 : -10), d.y, 17, 38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (open) lights.push({ x: d.x, y: d.y, r: 76 });
  } else {
    ctx.fillStyle = open ? '#1f7a45' : '#a82f25';
    ctx.beginPath(); ctx.arc(d.x + 36, d.y - 16, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = open ? '#d8f5df' : '#ffd9d2'; ctx.lineWidth = 1.5; ctx.stroke();
    if (hl) {
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.ellipse(d.x, d.y + 7, 44, 15, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (open) lights.push({ x: d.x, y: d.y - 8, r: 78 });
  }
}
function steps(ctx, cx, y, halfW, n, color = '#cfc8b6') {
  for (let i = 0; i < n; i++) {
    const w = halfW * 2 - i * 6;
    ctx.fillStyle = i % 2 ? shade(color, -8) : color;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    ctx.fillRect(cx - w / 2, y - 1 + i * 5, w, 5); ctx.strokeRect(cx - w / 2, y - 1 + i * 5, w, 5);
  }
}

function drawBuilding(ctx, b, env) {
  const { tod, night, hl, lights, t, th } = env;
  const r = buildingRect(b);
  const style = b.style || 'block';
  const open = isOpenNow(b.hours, tod);
  const bx = b.x * 0.13 + b.y * 0.07;
  const d = buildingDoor(b);
  const sideDoor = d.side === 'left' || d.side === 'right';
  const litAt = (x, y) => night > 0.15 && hash(bx + Math.round(y) * 0.71 + Math.round(x) * 0.37) > 0.3;
  const spark = (x, y, rad = 46) => { if (night > 0.15) lights.push({ x, y, r: rad }); };
  const clipTo = (rad = 8) => { roundRect(ctx, r.x, r.y, r.w, r.h, rad); ctx.clip(); };
  const baseFacade = (rad = 8, top = b.color, bottom = shade(b.color, -24)) => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, r.x + 7, r.y + 9, r.w, r.h, rad); ctx.fill();
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    roundRect(ctx, r.x, r.y, r.w, r.h, rad); ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5; ctx.stroke();
  };
  const sidewalkPad = (rad = 12) => {
    ctx.fillStyle = th.sidewalk;
    roundRect(ctx, r.x - 10, r.y - 8, r.w + 20, r.h + 22, rad); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  };
  const iconX = r.x + r.w / 2;

  // ================================================================ HOUSE (clapboard cottage + porch)
  if (style === 'house') {
    sidewalkPad();
    // pitched gable roof with chimney
    ctx.fillStyle = shade(b.roof, -24); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.fillRect(r.x + r.w - 112, r.y - 72, 30, 54); ctx.strokeRect(r.x + r.w - 112, r.y - 72, 30, 54);
    ctx.fillStyle = '#d9d2c0'; ctx.fillRect(r.x + r.w - 116, r.y - 78, 38, 9); ctx.strokeRect(r.x + r.w - 116, r.y - 78, 38, 9);
    ctx.fillStyle = b.roof;
    ctx.beginPath(); ctx.moveTo(r.x - 20, r.y + 12); ctx.lineTo(r.x + r.w + 20, r.y + 12); ctx.lineTo(r.x + r.w / 2, r.y - 54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(r.x - 10 + i * 8, r.y - 44 + i * 12); ctx.lineTo(r.x + r.w + 10 - i * 8, r.y - 44 + i * 12); ctx.stroke(); }
    ctx.restore();
    // attic round window in gable
    ctx.fillStyle = '#f3ecd8'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(r.x + r.w * 0.42, r.y - 14, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#33465a'; ctx.beginPath(); ctx.arc(r.x + r.w * 0.42, r.y - 14, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.42 - 9, r.y - 14); ctx.lineTo(r.x + r.w * 0.42 + 9, r.y - 14); ctx.moveTo(r.x + r.w * 0.42, r.y - 23); ctx.lineTo(r.x + r.w * 0.42, r.y - 5); ctx.stroke();
    // facade
    baseFacade(6);
    ctx.save(); clipTo(6); clapboardFill(ctx, r, 14, 0.14);
    // painted gable-side trim / eave shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(r.x, r.y, r.w, 10);
    ctx.fillStyle = shade(b.color, 18); ctx.fillRect(r.x, r.y, r.w, 5);
    // two sash windows with shutters & flower boxes (skip the one behind the door)
    for (const [wx, wy] of [[r.x + 36, r.y + 44], [r.x + r.w - 118, r.y + 44]]) {
      if (!sideDoor && Math.abs(wx + 36 - d.x) < 78) continue;
      const lit = litAt(wx + 36, wy + 26) || (open && night > 0.1);
      ctx.fillStyle = '#f3ecd8'; ctx.fillRect(wx - 5, wy - 5, 82, 66);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(wx - 5, wy - 5, 82, 66);
      glassPane(ctx, wx, wy, 72, 56, lit, '#2e4257', 2); spark(wx + 36, wy + 28, 44);
      ctx.strokeStyle = '#f3ecd8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(wx + 36, wy); ctx.lineTo(wx + 36, wy + 56); ctx.moveTo(wx, wy + 28); ctx.lineTo(wx + 72, wy + 28); ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(wx + 36, wy); ctx.lineTo(wx + 36, wy + 56); ctx.moveTo(wx, wy + 28); ctx.lineTo(wx + 72, wy + 28); ctx.stroke();
      // shutters
      ctx.fillStyle = shade(b.roof, 10); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      ctx.fillRect(wx - 20, wy - 3, 14, 60); ctx.strokeRect(wx - 20, wy - 3, 14, 60);
      ctx.fillRect(wx + 78, wy - 3, 14, 60); ctx.strokeRect(wx + 78, wy - 3, 14, 60);
      // flower box
      ctx.fillStyle = '#8a5a34'; ctx.fillRect(wx - 4, wy + 62, 80, 10); ctx.strokeRect(wx - 4, wy + 62, 80, 10);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = ['#e0567d', '#f2c14e', '#fdf6e3', '#ff8b5a', '#e0567d'][k]; ctx.beginPath(); ctx.arc(wx + 6 + k * 16, wy + 60 + Math.sin(t * 2 + k) * 1.2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3f6b3a'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    ctx.restore();

    // gabled porch over the door
    const px = d.x, py = d.y;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(px - 46, py - 62, 92, 62);
    ctx.fillStyle = '#f3ecd8'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
    for (const s of [-1, 1]) { roundRect(ctx, px + s * 40 - 4, py - 64, 8, 64, 2); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#b0783f';
    roundRect(ctx, px - 52, py - 6, 104, 7, 2); ctx.fill(); ctx.stroke();
    // door
    ctx.fillStyle = open ? '#7a4b2a' : '#5a3a22';
    roundRect(ctx, px - 22, py - 54, 44, 54, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.strokeRect(px - 16, py - 46, 13, 18); ctx.strokeRect(px + 3, py - 46, 13, 18); ctx.strokeRect(px - 16, py - 24, 13, 18); ctx.strokeRect(px + 3, py - 24, 13, 18);
    ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(px + 13, py - 27, 3, 0, Math.PI * 2); ctx.fill();
    // porch roof
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px - 60, py - 60); ctx.lineTo(px + 60, py - 60); ctx.lineTo(px, py - 98); ctx.closePath(); ctx.fill(); ctx.stroke();
    paintSign(ctx, b.short, px, py - 62, { bg: '#f3ecd8', fg: '#3b2c1e', font: '900 12px Georgia, serif', h: 20, padX: 10, radius: 3 });
    // little picket fence at the corners
    ctx.fillStyle = '#f3ecd8'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6;
    for (const bx0 of [r.x + 4, r.x + r.w - 74]) for (let k = 0; k < 6; k++) { const fx = bx0 + k * 13; ctx.beginPath(); ctx.moveTo(fx, py - 2); ctx.lineTo(fx, py - 20); ctx.lineTo(fx + 4, py - 25); ctx.lineTo(fx + 8, py - 20); ctx.lineTo(fx + 8, py - 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ STORE (grocery shopfront + full-width awning)
  if (style === 'store') {
    sidewalkPad();
    // rooftop sign box + AC unit
    ctx.fillStyle = '#8f8a7c'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    roundRect(ctx, r.x + 24, r.y - 24, 52, 30, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b5f66'; for (let k = 0; k < 4; k++) ctx.fillRect(r.x + 31 + k * 10, r.y - 19, 5, 20);
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, r.x + r.w / 2 - 118, r.y - 48, 236, 54, 6); ctx.fill(); ctx.stroke();
    paintSign(ctx, b.short, r.x + r.w / 2, r.y - 21, { bg: '#f7f1e1', fg: b.roof, font: '900 28px "Trebuchet MS", sans-serif', h: 38, padX: 30, border: b.roof, lw: 3 });
    baseFacade(6);
    ctx.save(); clipTo(6);
    clapboardFill(ctx, r, 18, 0.06);
    // fascia band across the top with the shop name
    ctx.fillStyle = b.roof; ctx.fillRect(r.x, r.y, r.w, 42);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 42); ctx.lineTo(r.x + r.w, r.y + 42); ctx.stroke();
    ctx.fillStyle = '#f7f1e1'; ctx.fillRect(r.x + 4, r.y + 5, r.w - 8, 3); ctx.fillRect(r.x + 4, r.y + 34, r.w - 8, 3);
    paintSign(ctx, b.short + ' · FRESH DAILY', r.x + r.w / 2, r.y + 21, { fg: '#f7f1e1', font: '900 19px Georgia, serif', border: null });
    // striped awning with scalloped valance
    const awY = r.y + 46, awH = 22, nStripe = Math.ceil((r.w - 12) / 30);
    for (let i = 0; i < nStripe; i++) {
      const sx = r.x + 6 + i * 30, sw = Math.min(30, r.x + r.w - 6 - sx);
      ctx.fillStyle = i % 2 ? '#f7f1e1' : b.color;
      ctx.fillRect(sx, awY, sw, awH);
      ctx.beginPath(); ctx.arc(sx + sw / 2, awY + awH, sw / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(r.x + 6, awY, r.w - 12, awH);
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(r.x + 6, awY + awH + 15, r.w - 12, 8);
    // big shopfront windows with stocked shelves
    const winY = r.y + 90, winH = r.h - 110;
    const doorHalf = sideDoor ? 0 : 40;
    const spans = sideDoor ? [[r.x + 22, r.w - 44]] : [[r.x + 22, d.x - doorHalf - 18 - (r.x + 22)], [d.x + doorHalf + 18, r.x + r.w - 22 - (d.x + doorHalf + 18)]];
    for (const [wx0, ww] of spans) {
      if (ww < 40) continue;
      const lit = night > 0.15 || open;
      glassPane(ctx, wx0, winY, ww, winH, false, lit ? '#f4d98a' : '#27403b', 4, 3);
      ctx.fillStyle = lit ? 'rgba(190,120,40,0.35)' : 'rgba(220,235,240,0.12)';
      for (let sy = winY + 14; sy < winY + winH - 18; sy += 22) ctx.fillRect(wx0 + 6, sy, ww - 12, 5);
      ctx.fillStyle = 'rgba(50,34,20,0.55)';
      for (let sy = winY + 10; sy < winY + winH - 26; sy += 22) for (let k = 0; k < Math.floor((ww - 18) / 14); k++) {
        const col = ['#e0567d', '#f2c14e', '#4f9a58', '#e8a13b', '#8f6fd0', '#e04848'][(k + Math.round(sy)) % 6];
        ctx.fillStyle = col; ctx.globalAlpha = 0.75; roundRect(ctx, wx0 + 10 + k * 14, sy + 4, 8, 11 - ((k * 3 + sy) % 4), 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(wx0 + ww * 0.25, winY + 4); ctx.lineTo(wx0 + ww * 0.45, winY + winH - 4); ctx.moveTo(wx0 + ww * 0.4, winY + 4); ctx.lineTo(wx0 + ww * 0.57, winY + winH - 4); ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx0 + ww / 2, winY); ctx.lineTo(wx0 + ww / 2, winY + winH); ctx.stroke();
      if (lit) lights.push({ x: wx0 + ww / 2, y: winY + winH / 2, r: 100 });
    }
    // sliding glass entrance
    if (!sideDoor) {
      ctx.fillStyle = '#3b2c1e'; ctx.fillRect(d.x - 34, d.y - 58, 68, 58);
      glassPane(ctx, d.x - 30, d.y - 54, 28, 54, false, open ? '#cfe8e2' : '#56707a', 3, 2.5);
      glassPane(ctx, d.x + 2, d.y - 54, 28, 54, false, open ? '#cfe8e2' : '#56707a', 3, 2.5);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 34, d.y - 58, 68, 58);
      ctx.fillStyle = '#f7f1e1'; ctx.fillRect(d.x - 8, d.y - 30, 3, 14); ctx.fillRect(d.x + 5, d.y - 30, 3, 14);
      ctx.fillStyle = open ? '#1f7a45' : '#a82f25'; roundRect(ctx, d.x - 18, d.y - 44, 36, 14, 3); ctx.fill();
      ctx.fillStyle = '#f7f1e1'; ctx.font = '800 8px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? 'OPEN' : 'CLOSED', d.x, d.y - 36);
    }
    // brick kickplate along the bottom
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(r.x, d.y - 12, r.w, 12);
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ GYM (red-brick mill with water tank, arched windows, barbell)
  if (style === 'gym') {
    sidewalkPad();
    // rooftop water tank on legs
    const tkx = r.x + 78;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tkx - 24, r.y); ctx.lineTo(tkx - 18, r.y - 26); ctx.moveTo(tkx + 24, r.y); ctx.lineTo(tkx + 18, r.y - 26); ctx.moveTo(tkx, r.y); ctx.lineTo(tkx, r.y - 26); ctx.stroke();
    ctx.fillStyle = '#8a6a48'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    ctx.fillRect(tkx - 30, r.y - 64, 60, 40); ctx.strokeRect(tkx - 30, r.y - 64, 60, 40);
    ctx.fillStyle = '#5d4a36'; ctx.beginPath(); ctx.moveTo(tkx - 34, r.y - 64); ctx.lineTo(tkx + 34, r.y - 64); ctx.lineTo(tkx, r.y - 84); ctx.closePath(); ctx.fill(); ctx.stroke();
    // steel truss sign frame over the right shoulder
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 156, r.y); ctx.lineTo(r.x + r.w - 146, r.y - 36); ctx.moveTo(r.x + r.w - 26, r.y); ctx.lineTo(r.x + r.w - 36, r.y - 36); ctx.moveTo(r.x + r.w - 150, r.y - 20); ctx.lineTo(r.x + r.w - 32, r.y - 20); ctx.stroke();
    ctx.fillStyle = '#2b2a30'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    roundRect(ctx, r.x + r.w - 166, r.y - 60, 150, 32, 4); ctx.fill(); ctx.stroke();
    paintSign(ctx, b.short, r.x + r.w - 91, r.y - 43, { fg: '#ffd24a', font: '900 22px "Trebuchet MS", sans-serif', border: null, padX: 0 });
    baseFacade(4);
    ctx.save(); clipTo(4);
    brickFill(ctx, r, 26, 14, 0.2);
    // dark roof edge + concrete base
    ctx.fillStyle = b.roof; ctx.fillRect(r.x, r.y, r.w, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(r.x, r.y + 18, r.w, 4);
    ctx.fillStyle = '#b9b2a0'; ctx.fillRect(r.x, r.y + r.h - 16, r.w, 16);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 16); ctx.lineTo(r.x + r.w, r.y + r.h - 16); ctx.stroke();
    // tall arched industrial windows
    const nWin = sideDoor ? 4 : 3;
    const gapW = (r.w - 60) / nWin;
    for (let i = 0; i < nWin; i++) {
      const wx = r.x + 30 + i * gapW + gapW / 2 - 24;
      if (!sideDoor && Math.abs(wx + 24 - d.x) < 60) continue;
      const lit = litAt(wx + 24, r.y + 74);
      archPath(ctx, wx, r.y + 34, 48, 96);
      ctx.fillStyle = lit ? '#ffe38a' : '#26323d'; ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = lit ? '#7a6a3c' : '#55606b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(wx + 24, r.y + 34); ctx.lineTo(wx + 24, r.y + 130); ctx.moveTo(wx, r.y + 74); ctx.lineTo(wx + 48, r.y + 74); ctx.moveTo(wx, r.y + 102); ctx.lineTo(wx + 48, r.y + 102); ctx.stroke();
      // stone sill
      ctx.fillStyle = '#cfc7b0'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.fillRect(wx - 5, r.y + 130, 58, 7); ctx.strokeRect(wx - 5, r.y + 130, 58, 7);
      spark(wx + 24, r.y + 82, 50);
    }
    // faded painted wall sign stacked in the brick column left of the first window
    ctx.save();
    ctx.font = '900 22px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(247,241,225,0.86)'; ctx.fillText('IRON', r.x + 18, r.y + 56); ctx.fillText('WILL', r.x + 18, r.y + 78);
    ctx.font = '700 9px "Trebuchet MS", sans-serif'; ctx.fillStyle = 'rgba(247,241,225,0.66)'; ctx.fillText('STRENGTH · STEEL', r.x + 19, r.y + 94);
    ctx.restore();
    // barbell emblem above the entrance
    if (!sideDoor) {
      const by = d.y - 84;
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(d.x - 42, by); ctx.lineTo(d.x + 42, by); ctx.stroke();
      ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(d.x - 42, by); ctx.lineTo(d.x + 42, by); ctx.stroke();
      ctx.fillStyle = '#2b2a30'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      for (const s of [-1, 1]) { roundRect(ctx, d.x + s * 42 - 7, by - 16, 14, 32, 3); ctx.fill(); ctx.stroke(); roundRect(ctx, d.x + s * 54 - 5, by - 11, 10, 22, 3); ctx.fill(); ctx.stroke(); }
    }
    // heavy riveted steel double doors
    if (!sideDoor) {
      ctx.fillStyle = '#4b4f58'; ctx.fillRect(d.x - 38, d.y - 64, 76, 64);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 38, d.y - 64, 76, 64);
      ctx.fillStyle = open ? '#6f7682' : '#3c4048'; ctx.fillRect(d.x - 32, d.y - 58, 31, 58); ctx.fillRect(d.x + 1, d.y - 58, 31, 58);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 32, d.y - 58, 31, 58); ctx.strokeRect(d.x + 1, d.y - 58, 31, 58);
      ctx.fillStyle = '#b9b2a0'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(d.x - 26, d.y - 48 + k * 17, 2, 0, Math.PI * 2); ctx.arc(d.x + 26, d.y - 48 + k * 17, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.fillRect(d.x - 7, d.y - 32, 4, 10); ctx.fillRect(d.x + 3, d.y - 32, 4, 10);
      ctx.fillStyle = '#2b2a30'; ctx.fillRect(d.x - 48, d.y - 70, 96, 8); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 48, d.y - 70, 96, 8);
    } else {
      const dx = d.side === 'right' ? d.x - 22 : d.x - 2;
      ctx.fillStyle = '#4b4f58'; ctx.fillRect(dx, d.y - 34, 24, 68); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(dx, d.y - 34, 24, 68);
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(dx + 12, d.y, 3, 0, Math.PI * 2); ctx.fill();
    }
    // little promo posters
    for (const [ox, col] of [[r.x + r.w - 84, '#f2c14e'], [r.x + r.w - 54, '#f7f1e1']]) {
      ctx.save(); ctx.translate(ox, r.y + 62); ctx.rotate(-0.04);
      ctx.fillStyle = col; ctx.fillRect(0, 0, 22, 30); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, 22, 30);
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(4, 5, 14, 3); ctx.fillRect(4, 11, 10, 2); ctx.fillRect(4, 16, 13, 2); ctx.restore();
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ SHOWROOM (glass display wall + modern fascia)
  if (style === 'showroom') {
    sidewalkPad();
    // floating fascia slab with raised letters
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, r.x - 10, r.y - 32, r.w + 20, 40, 5); ctx.fill(); ctx.stroke();
    paintSign(ctx, 'Sofas & Such', r.x + r.w / 2, r.y - 12, { fg: '#fdf1f4', font: 'italic 900 24px Georgia, serif', border: null, padX: 0 });
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(r.x - 4, r.y - 28, r.w + 8, 3);
    baseFacade(4, shade(b.color, 8), shade(b.color, -18));
    ctx.save(); clipTo(4);
    // vertical stucco ribs
    ctx.strokeStyle = 'rgba(0,0,0,0.09)'; ctx.lineWidth = 2;
    for (let xx = r.x + 12; xx < r.x + r.w; xx += 22) { ctx.beginPath(); ctx.moveTo(xx, r.y); ctx.lineTo(xx, r.y + r.h); ctx.stroke(); }
    // canopy shadow strip under the fascia
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(r.x, r.y, r.w, 14);
    // one enormous display window
    const wx = r.x + 22, wy = r.y + 40, ww = r.w - 44, wh = r.h - 62;
    const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    grad.addColorStop(0, night > 0.15 ? '#ffe3a0' : '#f4d7e2'); grad.addColorStop(1, night > 0.15 ? '#f2c06a' : '#d9a8bb');
    roundRect(ctx, wx, wy, ww, wh, 5); ctx.fillStyle = grad; ctx.fill();
    ctx.save(); roundRect(ctx, wx, wy, ww, wh, 5); ctx.clip();
    // showroom floor + rug
    ctx.fillStyle = '#b98a5a'; ctx.fillRect(wx, wy + wh - 26, ww, 26);
    ctx.fillStyle = '#8f5a6a'; ctx.beginPath(); ctx.ellipse(wx + ww * 0.42, wy + wh - 10, ww * 0.26, 12, 0, 0, Math.PI * 2); ctx.fill();
    // sofa silhouette
    const sfx = wx + ww * 0.18, sfy = wy + wh - 62;
    ctx.fillStyle = '#6b3f78'; ctx.strokeStyle = '#2a1c30'; ctx.lineWidth = 3;
    roundRect(ctx, sfx, sfy, 118, 34, 9); ctx.fill(); ctx.stroke();
    roundRect(ctx, sfx + 6, sfy - 16, 106, 22, 8); ctx.fill(); ctx.stroke();
    roundRect(ctx, sfx - 8, sfy - 6, 16, 42, 6); ctx.fill(); ctx.stroke();
    roundRect(ctx, sfx + 110, sfy - 6, 16, 42, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8f5aa0'; roundRect(ctx, sfx + 22, sfy - 10, 30, 16, 5); ctx.fill(); roundRect(ctx, sfx + 62, sfy - 10, 30, 16, 5); ctx.fill();
    // floor lamp
    const lx = wx + ww * 0.56;
    ctx.strokeStyle = '#2a1c30'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx, wy + wh - 26); ctx.lineTo(lx, wy + 26); ctx.stroke();
    ctx.fillStyle = night > 0.15 ? '#fff3c4' : '#f2c14e'; ctx.beginPath(); ctx.moveTo(lx - 22, wy + 30); ctx.lineTo(lx + 22, wy + 30); ctx.lineTo(lx + 14, wy + 6); ctx.lineTo(lx - 14, wy + 6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a1c30'; ctx.lineWidth = 3; ctx.stroke();
    // armchair
    const ax = wx + ww - 112, ay = wy + wh - 56;
    ctx.fillStyle = '#c9738f'; ctx.strokeStyle = '#2a1c30'; ctx.lineWidth = 3;
    roundRect(ctx, ax, ay - 14, 64, 46, 14); ctx.fill(); ctx.stroke();
    // price tags
    ctx.fillStyle = '#fdf6e3'; ctx.font = '800 10px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    roundRect(ctx, sfx + 36, sfy - 38, 46, 16, 3); ctx.fill(); ctx.strokeStyle = '#2a1c30'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#2a1c30'; ctx.fillText('SALE', sfx + 59, sfy - 30);
    // glass glare
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(wx + ww * 0.1, wy + wh); ctx.lineTo(wx + ww * 0.28, wy); ctx.moveTo(wx + ww * 0.17, wy + wh); ctx.lineTo(wx + ww * 0.35, wy); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; roundRect(ctx, wx, wy, ww, wh, 5); ctx.stroke();
    // mullions
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    for (const m of [0.34, 0.68]) { ctx.beginPath(); ctx.moveTo(wx + ww * m, wy); ctx.lineTo(wx + ww * m, wy + wh); ctx.stroke(); }
    if (night > 0.15) lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 130 });
    // slim canopy + track lights
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
    roundRect(ctx, r.x + 10, r.y + 14, r.w - 20, 12, 4); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 5; k++) { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(r.x + 44 + k * ((r.w - 88) / 4), r.y + 31, 3.5, 0, Math.PI * 2); ctx.fill(); }
    // glass sliding entrance set into the display front
    if (!sideDoor) {
      ctx.fillStyle = open ? '#fff3cf' : '#e8c6d1';
      roundRect(ctx, d.x - 32, d.y - 60, 64, 60, 3); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d.x, d.y - 60); ctx.lineTo(d.x, d.y); ctx.moveTo(d.x - 32, d.y - 32); ctx.lineTo(d.x + 32, d.y - 32); ctx.stroke();
      ctx.fillStyle = '#8f8a94'; ctx.fillRect(d.x - 6, d.y - 34, 3, 14); ctx.fillRect(d.x + 3, d.y - 34, 3, 14);
      ctx.fillStyle = open ? '#1f7a45' : '#a82f25'; roundRect(ctx, d.x - 20, d.y - 82, 40, 16, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 9px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? 'OPEN' : 'CLOSED', d.x, d.y - 73);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ COLLEGE (gothic stone, steep slate roof, clock tower)
  if (style === 'college') {
    sidewalkPad();
    // steep slate roof behind the parapet
    ctx.fillStyle = shade(b.roof, -8); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(r.x - 4, r.y + 8); ctx.lineTo(r.x + 40, r.y - 48); ctx.lineTo(r.x + r.w - 40, r.y - 48); ctx.lineTo(r.x + r.w + 4, r.y + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(r.x + 44 - k * 6, r.y - 32 + k * 14); ctx.lineTo(r.x + r.w - 44 + k * 6, r.y - 32 + k * 14); ctx.stroke(); }
    // clock tower on the left shoulder
    const tx = r.x + 28, tw = 82;
    ctx.fillStyle = shade(b.color, -6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.fillRect(tx, r.y - 76, tw, 90); ctx.strokeRect(tx, r.y - 76, tw, 90);
    // pinnacles
    ctx.fillStyle = b.color;
    for (const px of [tx - 9, tx + tw - 5, r.x + r.w - 34]) { ctx.beginPath(); ctx.moveTo(px, r.y - 36); ctx.lineTo(px + 7, r.y - 66); ctx.lineTo(px + 14, r.y - 36); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = b.roof;
    ctx.beginPath(); ctx.moveTo(tx - 10, r.y - 76); ctx.lineTo(tx + tw + 10, r.y - 76); ctx.lineTo(tx + tw / 2, r.y - 128); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8c98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx + tw / 2, r.y - 128); ctx.lineTo(tx + tw / 2, r.y - 144); ctx.stroke();
    const cx = tx + tw / 2, cy = r.y - 42;
    ctx.fillStyle = '#f7f1e1'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); ctx.lineTo(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19); ctx.stroke(); }
    const ha = (tod % 720) / 720 * Math.PI * 2;
    const ma = (tod % 60) / 60 * Math.PI * 2;
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ha) * 12, cy - Math.cos(ha) * 12); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(ma) * 7, cy - Math.cos(ma) * 7); ctx.stroke();
    baseFacade(4);
    ctx.save(); clipTo(4);
    ashlarFill(ctx, r, 54, 24, 0.16);
    // stone parapet & name frieze
    ctx.fillStyle = shade(b.color, 22); ctx.fillRect(r.x, r.y, r.w, 34);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 34); ctx.lineTo(r.x + r.w, r.y + 34); ctx.stroke();
    paintSign(ctx, 'PAPERTHIN UNIVERSITY', r.x + r.w / 2 + 20, r.y + 18, { fg: '#f2e2a6', font: '900 15px Georgia, serif', border: null, padX: 0 });
    // buttresses between gothic windows
    const nWin = sideDoor ? 4 : 4, span = (r.w - 70) / nWin;
    for (let i = 0; i < nWin; i++) {
      const wx = r.x + 38 + i * span + span / 2 - 19;
      if (!sideDoor && Math.abs(wx + 19 - d.x) < 58) continue;
      const lit = litAt(wx + 19, r.y + 80);
      pointPath(ctx, wx, r.y + 48, 38, 86); ctx.fillStyle = lit ? '#ffe38a' : '#223349'; ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = lit ? '#7a6a3c' : '#4c5d73'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(wx + 19, r.y + 48); ctx.lineTo(wx + 19, r.y + 134); ctx.moveTo(wx, r.y + 84); ctx.lineTo(wx + 38, r.y + 84); ctx.stroke();
      // stone surround
      ctx.strokeStyle = shade(b.color, 26); ctx.lineWidth = 4; pointPath(ctx, wx - 4, r.y + 44, 46, 94); ctx.stroke();
      spark(wx + 19, r.y + 86, 48);
    }
    for (let i = 0; i <= nWin; i++) { const bx0 = r.x + 30 + i * span; ctx.fillStyle = shade(b.color, 12); ctx.fillRect(bx0 - 5, r.y + 40, 10, r.h - 76); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(bx0 - 5, r.y + 40, 10, r.h - 76); }
    // gothic pointed-arch portal
    if (!sideDoor) {
      pointPath(ctx, d.x - 40, d.y - 78, 80, 78); ctx.fillStyle = shade(b.color, -14); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      pointPath(ctx, d.x - 30, d.y - 64, 60, 64); ctx.fillStyle = open ? '#5a3a22' : '#3d2a1c'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(d.x, d.y - 64); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = '#b9b2a0'; for (const ox of [-16, 16]) for (const oy of [-44, -22]) { ctx.fillRect(d.x + ox - 8, d.y + oy - 2, 16, 4); }
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(d.x - 5, d.y - 26, 2.6, 0, Math.PI * 2); ctx.arc(d.x + 5, d.y - 26, 2.6, 0, Math.PI * 2); ctx.fill();
      steps(ctx, d.x, d.y, 56, 3, '#cfc8b6');
      // carved plaque over the portal
      paintSign(ctx, b.short, d.x, r.y + 26, { bg: shade(b.color, 30), fg: '#3a2c14', font: '900 14px Georgia, serif', h: 22, padX: 16, radius: 2 });
    }
    // ivy on the right corner
    ctx.fillStyle = '#3f7d4a';
    for (let k = 0; k < 12; k++) { const ix = r.x + r.w - 26 - (k % 3) * 10, iy = r.y + 40 + k * 13; ctx.beginPath(); ctx.arc(ix + Math.sin(k * 1.7) * 6, iy, 8 + (k % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ CIVIC (marble city hall: dome, pediment, colonnade)
  if (style === 'civic') {
    sidewalkPad();
    // dome + drum + lantern
    const cx = r.x + r.w / 2;
    ctx.fillStyle = '#b9b096'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.fillRect(cx - 94, r.y - 26, 188, 40); ctx.strokeRect(cx - 94, r.y - 26, 188, 40);
    ctx.fillStyle = '#d8d2c0';
    ctx.beginPath(); ctx.ellipse(cx, r.y - 26, 80, 62, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
    for (const k of [-0.55, -0.2, 0.2, 0.55]) { ctx.beginPath(); ctx.moveTo(cx + k * 80, r.y - 26); ctx.quadraticCurveTo(cx + k * 60, r.y - 70, cx + k * 26, r.y - 86); ctx.stroke(); }
    ctx.fillStyle = '#e2dccb'; ctx.fillRect(cx - 13, r.y - 108, 26, 28); ctx.strokeRect(cx - 13, r.y - 108, 26, 28);
    ctx.beginPath(); ctx.ellipse(cx, r.y - 108, 15, 13, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#c9c1ac'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, r.y - 121); ctx.lineTo(cx, r.y - 146); ctx.stroke();
    const fw = Math.sin(t * 3 + 1) * 4;
    ctx.fillStyle = '#d6483b'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, r.y - 144); ctx.quadraticCurveTo(cx + 14, r.y - 146 + fw, cx + 28, r.y - 140 + fw); ctx.quadraticCurveTo(cx + 14, r.y - 134 - fw * 0.5, cx, r.y - 128); ctx.closePath(); ctx.fill(); ctx.stroke();
    baseFacade(4, shade(b.color, 6), shade(b.color, -16));
    ctx.save(); clipTo(4);
    ashlarFill(ctx, r, 64, 30, 0.12);
    // attic frieze
    ctx.fillStyle = '#e6e0cf'; ctx.fillRect(r.x, r.y, r.w, 42);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 42); ctx.lineTo(r.x + r.w, r.y + 42); ctx.stroke();
    ctx.fillStyle = '#b9b096'; for (let xx = r.x + 10; xx < r.x + r.w - 10; xx += 22) ctx.fillRect(xx, r.y + 34, 12, 7);
    paintSign(ctx, 'CITY HALL', cx, r.y + 20, { fg: '#7a5a1e', font: '900 21px Georgia, serif', border: null, padX: 0 });
    // giant pilasters
    for (const k of [0.06, 0.24, 0.76, 0.94]) {
      const px = r.x + r.w * k - 9;
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(px, r.y + 44, 18, r.h - 60); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(px, r.y + 44, 18, r.h - 60);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px + 6, r.y + 50); ctx.lineTo(px + 6, r.y + r.h - 22); ctx.moveTo(px + 12, r.y + 50); ctx.lineTo(px + 12, r.y + r.h - 22); ctx.stroke();
    }
    // tall narrow windows
    for (const k of [0.15, 0.33, 0.67, 0.85]) {
      const wx = r.x + r.w * k - 13, wy = r.y + 62, ww = 26, wh = 76;
      if (!sideDoor && Math.abs(wx + 13 - d.x) < 90) continue;
      const lit = litAt(wx, wy + 30);
      archPath(ctx, wx, wy, ww, wh); ctx.fillStyle = lit ? '#ffe38a' : '#2a394d'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = lit ? '#7a6a3c' : '#53657c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(wx + 13, wy + 8); ctx.lineTo(wx + 13, wy + wh); ctx.moveTo(wx, wy + 40); ctx.lineTo(wx + ww, wy + 40); ctx.stroke();
      ctx.fillStyle = '#cfc8b6'; ctx.fillRect(wx - 4, wy + wh, ww + 8, 6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8; ctx.strokeRect(wx - 4, wy + wh, ww + 8, 6);
      spark(wx + 13, wy + 44, 40);
    }
    // portico: pediment, entablature, four columns
    if (!sideDoor) {
      const pw = 168, ptop = d.y - 126;
      ctx.fillStyle = '#e6e0cf'; ctx.fillRect(d.x - pw / 2, ptop + 26, pw, 18); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - pw / 2, ptop + 26, pw, 18);
      ctx.fillStyle = '#e8e2d2';
      ctx.beginPath(); ctx.moveTo(d.x - pw / 2 - 8, ptop + 26); ctx.lineTo(d.x + pw / 2 + 8, ptop + 26); ctx.lineTo(d.x, ptop - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x, ptop + 16, 20, Math.PI, 0); ctx.stroke();
      for (const ox of [-60, -22, 22, 60]) {
        const cxx = d.x + ox;
        ctx.fillStyle = '#f0eadb'; ctx.fillRect(cxx - 8, ptop + 44, 16, 76); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(cxx - 8, ptop + 44, 16, 76);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cxx + 2, ptop + 44, 6, 76);
        ctx.fillStyle = '#e6e0cf'; ctx.fillRect(cxx - 11, ptop + 50, 22, 6); ctx.strokeRect(cxx - 11, ptop + 50, 22, 6); ctx.fillRect(cxx - 11, ptop + 112, 22, 7); ctx.strokeRect(cxx - 11, ptop + 112, 22, 7);
      }
      // bronze doors with fanlight
      archPath(ctx, d.x - 32, d.y - 82, 64, 82); ctx.fillStyle = open ? '#6a4a24' : '#46321a'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(d.x, d.y - 66); ctx.lineTo(d.x, d.y); ctx.moveTo(d.x - 32, d.y - 66); ctx.lineTo(d.x + 32, d.y - 66); ctx.stroke();
      ctx.fillStyle = '#e8c56a'; ctx.beginPath(); ctx.arc(d.x - 6, d.y - 34, 3, 0, Math.PI * 2); ctx.arc(d.x + 6, d.y - 34, 3, 0, Math.PI * 2); ctx.fill();
      // steps and red runner
      steps(ctx, d.x, d.y, 78, 4, '#d6cfbd');
      ctx.fillStyle = '#a8322b'; ctx.fillRect(d.x - 16, d.y - 1, 32, 20);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ BANK (temple front: pediment, columns, vault window)
  if (style === 'bank') {
    sidewalkPad();
    // triangular pediment above the portico
    const cx = r.x + r.w / 2;
    ctx.fillStyle = '#e6ddc6'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx - 130, r.y - 4); ctx.lineTo(cx + 130, r.y - 4); ctx.lineTo(cx, r.y - 56); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - 100, r.y - 10); ctx.lineTo(cx + 100, r.y - 10); ctx.moveTo(cx - 70, r.y - 18); ctx.lineTo(cx + 70, r.y - 18); ctx.stroke();
    ctx.fillStyle = '#c9a44a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, r.y - 12, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a5a1e'; ctx.font = '900 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', cx, r.y - 11);
    baseFacade(4, shade(b.color, 8), shade(b.color, -20));
    ctx.save(); clipTo(4);
    ashlarFill(ctx, r, 58, 26, 0.16);
    // entablature band
    ctx.fillStyle = '#d8d0b8'; ctx.fillRect(r.x, r.y, r.w, 30);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 30); ctx.lineTo(r.x + r.w, r.y + 30); ctx.stroke();
    paintSign(ctx, 'FIRST BANK', cx, r.y + 15, { fg: '#2c2413', font: '900 16px Georgia, serif', border: null, padX: 0 });
    // engaged columns flanking the entrance
    for (const ox of [-108, -70, 70, 108]) {
      if (sideDoor) break;
      const cxx = d.x + ox;
      if (cxx < r.x + 18 || cxx > r.x + r.w - 18) continue;
      ctx.fillStyle = '#e8e0cc'; ctx.fillRect(cxx - 8, r.y + 34, 16, r.h - 64); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(cxx - 8, r.y + 34, 16, r.h - 64);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.5; for (const fx of [-3, 3]) { ctx.beginPath(); ctx.moveTo(cxx + fx, r.y + 44); ctx.lineTo(cxx + fx, r.y + r.h - 36); ctx.stroke(); }
      ctx.fillStyle = '#d8d0b8'; ctx.fillRect(cxx - 12, r.y + 36, 24, 7); ctx.strokeRect(cxx - 12, r.y + 36, 24, 7); ctx.fillRect(cxx - 12, r.y + r.h - 38, 24, 8); ctx.strokeRect(cxx - 12, r.y + r.h - 38, 24, 8);
    }
    // round vault-door window on the left
    const vx = r.x + 68, vy = r.y + 88;
    ctx.fillStyle = night > 0.15 ? '#ffe38a' : '#16302a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(vx, vy, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c9a44a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(vx, vy, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c9a44a'; ctx.beginPath(); ctx.arc(vx, vy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(vx + Math.cos(a) * 8, vy + Math.sin(a) * 8); ctx.lineTo(vx + Math.cos(a) * 26, vy + Math.sin(a) * 26); ctx.stroke(); }
    spark(vx, vy, 56);
    // tall narrow windows with grilles on the right
    for (const ox of [68, 104]) {
      const wx = (sideDoor ? r.x + r.w - 120 : r.x + r.w - 176) + ox - 46, wy = r.y + 48, ww = 24, wh = 72;
      if (!sideDoor && Math.abs(wx + 12 - d.x) < 70) continue;
      const lit = litAt(wx, wy + 20);
      archPath(ctx, wx, wy, ww, wh); ctx.fillStyle = lit ? '#ffe38a' : '#172f28'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = '#c9a44a'; ctx.lineWidth = 1.6; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wx + k * ww / 4, wy + 6); ctx.lineTo(wx + k * ww / 4, wy + wh); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(wx, wy + 36); ctx.lineTo(wx + ww, wy + 36); ctx.stroke();
      spark(wx + 12, wy + 40, 40);
    }
    // bronze double doors + brass plaque
    if (!sideDoor) {
      ctx.fillStyle = '#d8d0b8'; ctx.fillRect(d.x - 44, d.y - 80, 88, 80); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 44, d.y - 80, 88, 80);
      archPath(ctx, d.x - 32, d.y - 70, 64, 70); ctx.fillStyle = open ? '#7a5a26' : '#4d3815'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(d.x, d.y - 58); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = '#f0d27a'; ctx.beginPath(); ctx.arc(d.x - 6, d.y - 30, 3, 0, Math.PI * 2); ctx.arc(d.x + 6, d.y - 30, 3, 0, Math.PI * 2); ctx.fill();
      paintSign(ctx, b.short, d.x, d.y - 92, { bg: '#c9a44a', fg: '#2c2413', font: '900 13px Georgia, serif', h: 20, padX: 16, radius: 2 });
      steps(ctx, d.x, d.y, 64, 3, '#d6cfbd');
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ PRECINCT (crenellated fortress station with blue lamp)
  if (style === 'precinct') {
    sidewalkPad();
    // crenellated parapet
    ctx.fillStyle = shade(b.color, 18); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2;
    for (let xx = r.x + 6; xx < r.x + r.w - 26; xx += 46) { ctx.fillRect(xx, r.y - 16, 28, 24); ctx.strokeRect(xx, r.y - 16, 28, 24); }
    ctx.fillRect(r.x, r.y - 4, r.w, 12); ctx.strokeRect(r.x, r.y - 4, r.w, 12);
    // central raised sign block
    ctx.fillStyle = b.roof; roundRect(ctx, r.x + r.w / 2 - 116, r.y - 46, 232, 40, 4); ctx.fill(); ctx.stroke();
    paintSign(ctx, '★ PAPERTHIN P.D. ★', r.x + r.w / 2, r.y - 26, { fg: '#f2e6b8', font: '900 15px Georgia, serif', border: null, padX: 0 });
    baseFacade(4);
    ctx.save(); clipTo(4);
    ashlarFill(ctx, r, 60, 26, 0.17);
    // stone base course
    ctx.fillStyle = shade(b.color, -12); ctx.fillRect(r.x, r.y + r.h - 22, r.w, 22);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 22); ctx.lineTo(r.x + r.w, r.y + r.h - 22); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(r.x, r.y, r.w, 10);
    // tall barred windows
    for (const k of [0.12, 0.27, 0.72, 0.88]) {
      const wx = r.x + r.w * k - 15, wy = r.y + 40, ww = 30, wh = 66;
      if (!sideDoor && Math.abs(wx + 15 - d.x) < 66) continue;
      const lit = litAt(wx, wy + 20);
      glassPane(ctx, wx, wy, ww, wh, lit, '#1f2c40', 3, 2.8);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; for (let b2 = 1; b2 < 4; b2++) { ctx.beginPath(); ctx.moveTo(wx + b2 * ww / 4, wy); ctx.lineTo(wx + b2 * ww / 4, wy + wh); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      ctx.fillStyle = '#cfc8b6'; ctx.fillRect(wx - 4, wy + wh, ww + 8, 6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(wx - 4, wy + wh, ww + 8, 6);
      spark(wx + 15, wy + 34, 40);
    }
    // blue lamp + heavy double doors
    if (!sideDoor) {
      const lx = d.x, ly = d.y - 92;
      const on = Math.sin(t * 2.4) > -0.5;
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(lx - 5, ly - 14, 10, 16);
      ctx.fillStyle = on ? '#6fb7ff' : '#2d5f9e'; ctx.beginPath(); ctx.arc(lx, ly - 16, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
      lights.push({ x: lx, y: ly - 16, r: 100, rgb: '120,180,255', a: on ? 0.42 : 0.16, base: 0.08 });
      // door surround + steel double doors
      ctx.fillStyle = '#cfc8b6'; ctx.fillRect(d.x - 46, d.y - 72, 92, 72); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 46, d.y - 72, 92, 72);
      ctx.fillStyle = open ? '#5a6a82' : '#3d4a5e'; ctx.fillRect(d.x - 36, d.y - 62, 35, 62); ctx.fillRect(d.x + 1, d.y - 62, 35, 62);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 36, d.y - 62, 35, 62); ctx.strokeRect(d.x + 1, d.y - 62, 35, 62);
      ctx.fillStyle = '#bfe0ee'; roundRect(ctx, d.x - 28, d.y - 54, 19, 20, 2); ctx.fill(); ctx.stroke(); roundRect(ctx, d.x + 9, d.y - 54, 19, 20, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(d.x - 5, d.y - 28, 2.6, 0, Math.PI * 2); ctx.arc(d.x + 5, d.y - 28, 2.6, 0, Math.PI * 2); ctx.fill();
      // gold shield beside the entrance
      const sx2 = d.x + 72, sy2 = d.y - 46;
      ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(sx2 - 11, sy2 - 12); ctx.lineTo(sx2 + 11, sy2 - 12); ctx.lineTo(sx2 + 11, sy2 + 2); ctx.quadraticCurveTo(sx2, sy2 + 16, sx2 - 11, sy2 + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#243f70'; ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', sx2, sy2 - 1);
      steps(ctx, d.x, d.y, 58, 3, '#cfc8b6');
    }
    // wanted poster board
    ctx.fillStyle = '#6b4f33'; ctx.fillRect(r.x + 16, r.y + 64, 44, 4);
    ctx.fillStyle = '#f3ead4'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.fillRect(r.x + 20, r.y + 68, 16, 20); ctx.strokeRect(r.x + 20, r.y + 68, 16, 20); ctx.fillRect(r.x + 40, r.y + 72, 16, 18); ctx.strokeRect(r.x + 40, r.y + 72, 16, 18);
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ TOWER (glass curtain wall, setbacks, side lobby entrance)
  if (style === 'tower') {
    sidewalkPad();
    // setbacks + antenna
    ctx.fillStyle = shade(b.color, 16); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, r.x + r.w * 0.14, r.y - 44, r.w * 0.72, 60, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shade(b.color, -8);
    roundRect(ctx, r.x + r.w * 0.3, r.y - 82, r.w * 0.4, 44, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.5, r.y - 82); ctx.lineTo(r.x + r.w * 0.5, r.y - 122); ctx.stroke();
    const blink = Math.sin(t * 3) > 0;
    ctx.fillStyle = blink ? '#ff5a4a' : '#7d2a24'; ctx.beginPath(); ctx.arc(r.x + r.w * 0.5, r.y - 124, 5, 0, Math.PI * 2); ctx.fill();
    if (blink) lights.push({ x: r.x + r.w * 0.5, y: r.y - 124, r: 70, rgb: '255,90,70', a: 0.5, base: 0.15 });
    // rooftop crown logo
    paintSign(ctx, b.short, r.x + r.w / 2, r.y - 18, { fg: '#eaf8ff', font: '900 20px "Trebuchet MS", sans-serif', border: null, padX: 0 });
    // blue glass curtain wall
    baseFacade(3, shade(b.color, 10), shade(b.color, -26));
    ctx.save(); clipTo(3);
    const gx0 = r.x + 12, gy0 = r.y + 10, gw = r.w - 24, gh = r.h - 74;
    const cols = 6, rows = 5, pw = gw / cols, ph = gh / rows;
    for (let row = 0; row < rows; row++) for (let i = 0; i < cols; i++) {
      const px = gx0 + i * pw, py = gy0 + row * ph;
      const lit = litAt(px + pw / 2, py + ph / 2);
      const tint = (i * 7 + row * 13 + Math.floor(bx * 10)) % 5;
      ctx.fillStyle = lit ? '#ffe38a' : ['#9fd8e8', '#7fc3d8', '#b9e4ef', '#6aa9c2', '#8fd0de'][tint];
      ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
      if (!lit) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(px + 3, py + ph - 4); ctx.lineTo(px + pw * 0.55, py + 3); ctx.lineTo(px + pw * 0.8, py + 3); ctx.lineTo(px + 3, py + ph * 0.7); ctx.closePath(); ctx.fill(); }
      // blinds
      if (!lit && (row + i) % 3 === 0) { ctx.fillStyle = 'rgba(30,60,80,0.25)'; ctx.fillRect(px + 3, py + 3, pw - 6, ph * 0.3); }
      ctx.strokeStyle = '#183240'; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph);
    }
    // horizontal spandrel bands
    ctx.fillStyle = 'rgba(20,50,66,0.5)';
    for (let row = 0; row <= rows; row++) ctx.fillRect(r.x, gy0 + row * ph - 3, r.w, 6);
    // floor glow
    for (let row = 0; row < rows; row++) for (let i = 0; i < cols; i++) {
      const px = gx0 + i * pw, py = gy0 + row * ph;
      if (litAt(px + pw / 2, py + ph / 2) && night > 0.15 && (i + row) % 4 === 0) lights.push({ x: px + pw / 2, y: py + ph / 2, r: 60 });
    }
    // glazed lobby across the ground floor
    ctx.fillStyle = '#1c2a33'; ctx.fillRect(r.x, r.y + r.h - 64, r.w, 64);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 64); ctx.lineTo(r.x + r.w, r.y + r.h - 64); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const lx = r.x + 14 + i * ((r.w - 28) / 5), lw = (r.w - 28) / 5 - 6;
      const lit = night > 0.15 || open;
      ctx.fillStyle = lit ? '#ffe9a8' : '#3d5666'; roundRect(ctx, lx, r.y + r.h - 56, lw, 46, 2); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.stroke();
      if (i === 1) { ctx.fillStyle = 'rgba(40,30,20,0.45)'; ctx.fillRect(lx + lw * 0.25, r.y + r.h - 22, lw * 0.5, 12); }
      if (night > 0.15) lights.push({ x: lx + lw / 2, y: r.y + r.h - 34, r: 60 });
    }
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(r.x, r.y + r.h - 62, r.w, 4);
    // glass revolving side entrance on the right wall with a floating canopy
    if (sideDoor) {
      const dx = d.side === 'right' ? d.x - 24 : d.x - 2;
      ctx.fillStyle = open ? '#bfe9f2' : '#6d95a6'; roundRect(ctx, dx, d.y - 40, 26, 80, 4); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#e8f6fa'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx + 13, d.y - 38); ctx.lineTo(dx + 13, d.y + 38); ctx.moveTo(dx, d.y); ctx.lineTo(dx + 26, d.y); ctx.stroke();
      ctx.fillStyle = '#1c2a33'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
      roundRect(ctx, dx - 12, d.y - 52, 50, 12, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = open ? '#ffe08a' : '#8a8f96'; ctx.font = '800 9px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LOBBY', dx + 13, d.y - 46);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ DINER (pill-shaped retro burger joint, chrome trim, ribbon windows)
  if (style === 'diner') {
    sidewalkPad(38);
    // rooftop burger sign on posts
    const sx = r.x + r.w - 74;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx - 26, r.y - 4); ctx.lineTo(sx - 26, r.y - 42); ctx.moveTo(sx + 26, r.y - 4); ctx.lineTo(sx + 26, r.y - 42); ctx.stroke();
    ctx.fillStyle = '#f7f1e1'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, sx - 54, r.y - 90, 108, 50, 12); ctx.fill(); ctx.stroke();
    // drawn burger
    ctx.fillStyle = '#e8a13b'; ctx.beginPath(); ctx.ellipse(sx, r.y - 68, 24, 10, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#4f9a58'; ctx.beginPath(); ctx.ellipse(sx, r.y - 66, 25, 5, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#7a3f22'; roundRect(ctx, sx - 23, r.y - 64, 46, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8a13b'; ctx.beginPath(); ctx.ellipse(sx, r.y - 56, 23, 7, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; for (const ox of [-10, 0, 10]) { ctx.beginPath(); ctx.ellipse(sx + ox, r.y - 72, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill(); }
    lights.push({ x: sx, y: r.y - 66, r: 86, rgb: '255,190,90', a: 0.3, base: 0.05 });
    // pill-shaped chrome-trimmed facade
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; roundRect(ctx, r.x + 7, r.y + 9, r.w, r.h, 38); ctx.fill();
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grad.addColorStop(0, '#f7ecd4'); grad.addColorStop(0.55, '#f2dfc0'); grad.addColorStop(1, shade(b.color, -6));
    roundRect(ctx, r.x, r.y, r.w, r.h, 38); ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.stroke();
    ctx.save(); clipTo(38);
    // chrome trim bands
    for (const yy of [r.y + 40, r.y + r.h - 26]) {
      const cg = ctx.createLinearGradient(r.x, yy, r.x, yy + 8);
      cg.addColorStop(0, '#8f959c'); cg.addColorStop(0.5, '#f4f7fa'); cg.addColorStop(1, '#8f959c');
      ctx.fillStyle = cg; ctx.fillRect(r.x, yy, r.w, 8);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8; ctx.strokeRect(r.x, yy, r.w, 8);
    }
    // red-orange roof stripe
    ctx.fillStyle = b.color; ctx.fillRect(r.x, r.y, r.w, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(r.x, r.y + 4, r.w, 4);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.x, r.y + 24); ctx.lineTo(r.x + r.w, r.y + 24); ctx.stroke();
    paintSign(ctx, b.short, r.x + 96, r.y + 13, { fg: '#fff6dc', font: 'italic 900 20px Georgia, serif', border: null, padX: 0 });
    // neon script name across the top
    ctx.save();
    ctx.font = 'italic 900 21px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const nOn = 0.75 + 0.25 * Math.sin(t * 3.4);
    ctx.shadowColor = '#ff5a7a'; ctx.shadowBlur = 12 * nOn;
    ctx.fillStyle = '#ffdfe6'; ctx.fillText('BURGER BLOT', r.x + r.w / 2 - 20, r.y + 56);
    ctx.restore();
    lights.push({ x: r.x + r.w / 2 - 20, y: r.y + 56, r: 110, rgb: '255,110,140', a: 0.26, base: 0.08 });
    // three rounded ribbon windows
    const winY = r.y + 72, winH = 34;
    const doorSlot = sideDoor ? -1 : Math.max(0, Math.min(2, Math.round((d.x - r.x - 60) / 82)));
    for (let i = 0; i < 3; i++) {
      const wx = r.x + 30 + i * 82;
      if (i === doorSlot) continue;
      const lit = night > 0.15 || open;
      roundRect(ctx, wx, winY, 66, winH, 17);
      ctx.fillStyle = lit ? '#ffe6a0' : '#4f6a7a'; ctx.fill();
      ctx.strokeStyle = '#8a9098'; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; roundRect(ctx, wx + 6, winY + 4, 24, 5, 3); ctx.fill();
      // booth + bottle silhouettes
      ctx.fillStyle = 'rgba(60,40,30,0.4)'; ctx.fillRect(wx + 10, winY + winH - 9, 46, 7);
      ctx.beginPath(); ctx.arc(wx + 22, winY + winH - 12, 6, 0, Math.PI * 2); ctx.arc(wx + 46, winY + winH - 12, 6, 0, Math.PI * 2); ctx.fill();
      if (lit) lights.push({ x: wx + 33, y: winY + winH / 2, r: 56 });
    }
    // door with chrome frame & striped small awning
    if (!sideDoor) {
      ctx.fillStyle = '#8a9098'; roundRect(ctx, d.x - 26, d.y - 60, 52, 60, 8); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = open ? '#ffe6a0' : '#5a7686'; roundRect(ctx, d.x - 20, d.y - 54, 40, 54, 6); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = b.color; ctx.fillRect(d.x - 3, d.y - 54, 6, 54);
      ctx.fillStyle = '#fff'; ctx.font = '900 11px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PUSH', d.x, d.y - 34);
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(d.x + 12, d.y - 26, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // checker band along the bumper
    for (let i = 0, xx = r.x + 16; xx < r.x + r.w - 16; xx += 16, i++) {
      ctx.fillStyle = i % 2 ? '#f7f1e1' : '#2b2a30'; ctx.fillRect(xx, r.y + r.h - 16, 16, 8);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ CLUB (dark brick nightclub, vertical neon blade, lit marquee)
  if (style === 'club') {
    sidewalkPad();
    // vertical neon blade sign rising above the roof
    const blx = r.x + 44, bly = r.y - 96;
    ctx.fillStyle = '#221a2c'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    roundRect(ctx, blx - 20, bly, 40, 108, 5); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.font = '900 26px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const pulse = 0.72 + 0.28 * Math.sin(t * 4.2);
    ctx.shadowColor = '#ff6fb5'; ctx.shadowBlur = 16 * pulse; ctx.fillStyle = '#ffc4e0';
    ctx.fillText('B', blx, bly + 20); ctx.fillText('A', blx, bly + 52); ctx.fillText('R', blx, bly + 84);
    ctx.restore();
    lights.push({ x: blx, y: bly + 54, r: 100, rgb: '255,110,180', a: 0.34, base: 0.1 });
    // rooftop water tank
    ctx.fillStyle = '#2a2233'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    ctx.fillRect(r.x + r.w - 78, r.y - 46, 44, 36); ctx.strokeRect(r.x + r.w - 78, r.y - 46, 44, 36);
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 82, r.y - 46); ctx.lineTo(r.x + r.w - 56, r.y - 62); ctx.lineTo(r.x + r.w - 30, r.y - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    baseFacade(4, shade(b.color, 4), shade(b.color, -34));
    ctx.save(); clipTo(4);
    brickFill(ctx, r, 26, 14, 0.26);
    // dark painted upper band + neon roofline
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(r.x, r.y, r.w, 30);
    ctx.save(); ctx.strokeStyle = '#ff6fb5'; ctx.lineWidth = 4; ctx.shadowColor = '#ff6fb5'; ctx.shadowBlur = 12 * (0.7 + 0.3 * Math.sin(t * 5)); ctx.strokeRect(r.x + 6, r.y + 8, r.w - 12, 14); ctx.restore();
    // tinted windows with neon reflections
    const nWin = sideDoor ? 4 : 3, span = (r.w - 70) / nWin;
    for (let i = 0; i < nWin; i++) {
      const wx = r.x + 36 + i * span + span / 2 - 23;
      if (!sideDoor && Math.abs(wx + 23 - d.x) < 76) continue;
      const lit = litAt(wx + 23, r.y + 62) || night > 0.15;
      glassPane(ctx, wx, r.y + 42, 46, 56, false, lit ? '#2f2140' : '#1a1a24', 4, 3);
      // neon streaks reflected in the glass
      ctx.strokeStyle = i % 2 ? '#7fe3ff' : '#ff8cc4'; ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 3 + i);
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + 8, r.y + 84); ctx.lineTo(wx + 20, r.y + 52); ctx.moveTo(wx + 20, r.y + 84); ctx.lineTo(wx + 32, r.y + 52); ctx.stroke();
      ctx.globalAlpha = 1;
      // silhouette of a dancer/patron
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(wx + 33, r.y + 68, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(wx + 29, r.y + 74, 8, 20);
    }
    // entrance: marquee box, rope stanchions, velvet doors
    if (!sideDoor) {
      const my = d.y - 86;
      ctx.fillStyle = '#2b1a33'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2;
      roundRect(ctx, d.x - 68, my, 136, 38, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd9ea'; ctx.font = '900 17px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VELVET ERASER', d.x, my + 20);
      for (let k = 0; k < 9; k++) {
        const on = Math.sin(t * 6 + k * 1.2) > -0.3;
        ctx.fillStyle = on ? '#fff0b8' : '#7d6a48';
        for (const ox of [-60 + k * 15]) { ctx.beginPath(); ctx.arc(d.x + ox, my + 4, 3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(d.x + ox, my + 34, 3, 0, Math.PI * 2); ctx.fill(); }
      }
      lights.push({ x: d.x, y: my + 18, r: 110, rgb: '255,170,215', a: 0.3, base: 0.08 });
      // doorway
      ctx.fillStyle = '#1c1424'; ctx.fillRect(d.x - 36, d.y - 48, 72, 48); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 36, d.y - 48, 72, 48);
      ctx.fillStyle = open ? '#a43a78' : '#4f2a48'; ctx.fillRect(d.x - 31, d.y - 44, 29, 44); ctx.fillRect(d.x + 2, d.y - 44, 29, 44);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 31, d.y - 44, 29, 44); ctx.strokeRect(d.x + 2, d.y - 44, 29, 44);
      ctx.fillStyle = open ? '#ffe08a' : '#6a5a70'; ctx.beginPath(); ctx.arc(d.x - 8, d.y - 24, 7, 0, Math.PI * 2); ctx.arc(d.x + 8, d.y - 24, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      // red carpet + rope stanchions
      ctx.fillStyle = '#8f2434'; ctx.fillRect(d.x - 42, d.y - 3, 84, 14);
      ctx.fillStyle = '#e8c56a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { const px = d.x + s * 58; ctx.fillRect(px - 2.5, d.y - 30, 5, 30); ctx.beginPath(); ctx.arc(px, d.y - 32, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = '#b5324a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x - 58, d.y - 26); ctx.quadraticCurveTo(d.x - 44, d.y - 14, d.x - 36, d.y - 30); ctx.moveTo(d.x + 58, d.y - 26); ctx.quadraticCurveTo(d.x + 44, d.y - 14, d.x + 36, d.y - 30); ctx.stroke();
      // poster frames
      for (const px of [r.x + r.w - 70, r.x + r.w - 38]) { ctx.fillStyle = '#ffe38a'; ctx.fillRect(px, r.y + 112, 22, 30); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(px, r.y + 112, 22, 30); ctx.fillStyle = '#7a2a6a'; ctx.fillRect(px + 4, r.y + 118, 14, 8); ctx.fillStyle = '#3a2a4a'; ctx.fillRect(px + 4, r.y + 130, 14, 2); ctx.fillRect(px + 4, r.y + 135, 10, 2); }
    }
    // string of purple neon along the pavement
    ctx.save(); ctx.strokeStyle = '#b678ff'; ctx.shadowColor = '#b678ff'; ctx.shadowBlur = 10; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(r.x + 20, r.y + r.h - 14); ctx.lineTo(r.x + r.w - 20, r.y + r.h - 14); ctx.stroke(); ctx.restore();
    lights.push({ x: r.x + r.w / 2, y: r.y + r.h - 14, r: 120, rgb: '182,120,255', a: 0.28, base: 0.08 });
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ DEALERSHIP (glass garage showroom, bunting, roof pylon sign)
  if (style === 'dealership') {
    sidewalkPad();
    // pylon sign on the roof
    const sx = r.x + r.w - 70;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, r.y); ctx.lineTo(sx, r.y - 40); ctx.stroke();
    ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(sx, r.y); ctx.lineTo(sx, r.y - 40); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2;
    roundRect(ctx, sx - 50, r.y - 82, 100, 46, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1c1b22'; ctx.font = '900 22px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.short, sx, r.y - 64);
    // tiny car glyph
    roundRect(ctx, sx - 20, r.y - 54, 40, 9, 4); ctx.fill(); ctx.beginPath(); ctx.arc(sx - 11, r.y - 44, 4, 0, Math.PI * 2); ctx.arc(sx + 11, r.y - 44, 4, 0, Math.PI * 2); ctx.fill();
    // bunting flags along the roofline
    for (let i = 0, k = 0; i < r.w - 14; i += 26, k++) {
      ctx.fillStyle = ['#e04848', '#f2c14e', '#3f9d5a', '#3a7bd5'][k % 4];
      ctx.beginPath(); ctx.moveTo(r.x + 10 + i, r.y - 2); ctx.lineTo(r.x + 26 + i, r.y - 2); ctx.lineTo(r.x + 18 + i, r.y + 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    baseFacade(4, shade(b.color, 8), shade(b.color, -18));
    ctx.save(); clipTo(4);
    // vertical metal panel ribs
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; for (let xx = r.x + 10; xx < r.x + r.w; xx += 20) ctx.fillRect(xx, r.y, 7, r.h);
    // top fascia band
    ctx.fillStyle = b.roof; ctx.fillRect(r.x, r.y, r.w, 34);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 34); ctx.lineTo(r.x + r.w, r.y + 34); ctx.stroke();
    paintSign(ctx, 'CARKEEY MOTORS', r.x + r.w / 2, r.y + 17, { fg: '#f7f1e1', font: '900 17px Georgia, serif', border: null, padX: 0 });
    // big showroom window with car silhouettes
    const wx = r.x + 22, wy = r.y + 46, ww = r.w - 132, wh = r.h - 70;
    ctx.fillStyle = night > 0.15 ? '#cfe9ee' : '#7fb7c4'; roundRect(ctx, wx, wy, ww, wh, 3); ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5; roundRect(ctx, wx, wy, ww, wh, 3); ctx.stroke();
    ctx.save(); roundRect(ctx, wx, wy, ww, wh, 3); ctx.clip();
    ctx.fillStyle = '#d9d2c0'; ctx.fillRect(wx, wy + wh - 14, ww, 14);
    for (const [cx0, col] of [[wx + 24, '#c4453c'], [wx + ww * 0.56, '#2f5f9e']]) {
      const cw = 62, ch = 20, cy0 = wy + wh - 38;
      ctx.fillStyle = col; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6;
      roundRect(ctx, cx0, cy0, cw, ch, 7); ctx.fill(); ctx.stroke();
      roundRect(ctx, cx0 + 12, cy0 - 13, cw - 28, 15, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bfe0ee'; roundRect(ctx, cx0 + 16, cy0 - 10, cw * 0.36 - 6, 9, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.beginPath(); ctx.arc(cx0 + 14, cy0 + ch, 8, 0, Math.PI * 2); ctx.arc(cx0 + cw - 14, cy0 + ch, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9a948a'; ctx.beginPath(); ctx.arc(cx0 + 14, cy0 + ch, 3, 0, Math.PI * 2); ctx.arc(cx0 + cw - 14, cy0 + ch, 3, 0, Math.PI * 2); ctx.fill();
    }
    // hanging pennant + glare
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx + ww * 0.1, wy + wh); ctx.lineTo(wx + ww * 0.24, wy); ctx.moveTo(wx + ww * 0.16, wy + wh); ctx.lineTo(wx + ww * 0.3, wy); ctx.stroke();
    ctx.restore();
    if (night > 0.15) lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 120 });
    // glass sliding doors
    if (!sideDoor) {
      ctx.fillStyle = open ? '#d8f0f3' : '#7fb7c4'; roundRect(ctx, d.x - 30, d.y - 58, 60, 58, 2); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d.x, d.y - 58); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x - 6, d.y - 34, 3, 12); ctx.fillRect(d.x + 3, d.y - 34, 3, 12);
    }
    // service bay roller shutter on the right
    const rx0 = r.x + r.w - 96, ry0 = r.y + 48, rww = 76, rhh = r.h - 66;
    ctx.fillStyle = '#4a4e56'; ctx.fillRect(rx0, ry0, rww, rhh); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(rx0, ry0, rww, rhh);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; for (let yy = ry0 + 10; yy < ry0 + rhh; yy += 10) { ctx.beginPath(); ctx.moveTo(rx0 + 2, yy); ctx.lineTo(rx0 + rww - 2, yy); ctx.stroke(); }
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? '#f2c14e' : '#2b2a30'; ctx.fillRect(rx0, ry0 + rhh - 10 + (k % 2 ? 5 : 0), rww, 5); }
    paintSign(ctx, 'SERVICE', rx0 + rww / 2, ry0 - 8, { bg: '#f2c14e', fg: '#1c1b22', font: '900 10px "Trebuchet MS", sans-serif', h: 16, padX: 8, radius: 3 });
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ CASINO (art-deco ziggurat, gold fluting, bulb marquee)
  if (style === 'casino') {
    sidewalkPad();
    // stepped ziggurat crown
    const cx = r.x + r.w / 2;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    ctx.fillStyle = shade(b.roof, 12); ctx.fillRect(r.x + r.w * 0.16, r.y - 22, r.w * 0.68, 28); ctx.strokeRect(r.x + r.w * 0.16, r.y - 22, r.w * 0.68, 28);
    ctx.fillStyle = b.roof; ctx.fillRect(r.x + r.w * 0.32, r.y - 42, r.w * 0.36, 26); ctx.strokeRect(r.x + r.w * 0.32, r.y - 42, r.w * 0.36, 26);
    ctx.fillStyle = '#e8c56a'; ctx.fillRect(r.x + r.w * 0.16, r.y - 16, r.w * 0.68, 4); ctx.fillRect(r.x + r.w * 0.32, r.y - 36, r.w * 0.36, 4);
    // rooftop neon marquee arch
    ctx.fillStyle = '#3a1730'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, cx - 104, r.y - 80, 208, 44, 12); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const on = Math.sin(t * 6 + i * 1.1) > -0.25;
      ctx.fillStyle = on ? '#ffe38a' : '#8a7a4a';
      ctx.beginPath(); ctx.arc(cx - 88 + i * 19.5, r.y - 74, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 88 + i * 19.5, r.y - 42, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.fillStyle = '#ff8cc4'; ctx.shadowColor = '#ff5aa8'; ctx.shadowBlur = 14 * (0.75 + 0.25 * Math.sin(t * 5)); ctx.font = '900 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★ LUCKY ★', cx, r.y - 58); ctx.restore();
    lights.push({ x: cx, y: r.y - 58, r: 140, rgb: '255,110,170', a: 0.3, base: 0.06 });
    baseFacade(4, shade(b.color, 6), shade(b.color, -28));
    ctx.save(); clipTo(4);
    // art-deco gold sunburst fluting from the top
    ctx.strokeStyle = 'rgba(232,197,106,0.35)'; ctx.lineWidth = 3;
    for (let k = 0; k < 9; k++) { const fx = r.x + 30 + k * ((r.w - 60) / 8); ctx.beginPath(); ctx.moveTo(fx, r.y + 4); ctx.lineTo(fx, r.y + r.h - 20); ctx.stroke(); }
    // gold frame lines
    ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 4; ctx.strokeRect(r.x + 10, r.y + 10, r.w - 20, r.h - 26);
    // tall slit windows glowing
    for (const k of [0.14, 0.28, 0.72, 0.86]) {
      const wx = r.x + r.w * k - 7, wy = r.y + 34, ww = 14, wh = 62;
      if (!sideDoor && Math.abs(wx + 7 - d.x) < 84) continue;
      roundRect(ctx, wx, wy, ww, wh, 7); ctx.fillStyle = night > 0.15 ? '#ffe38a' : '#4a1e3f'; ctx.fill(); ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(wx + 3, wy + 4, 3, wh - 8);
      spark(wx + 7, wy + wh / 2, 44);
    }
    // marquee canopy with bulbs + CASINO letters + red carpet
    if (!sideDoor) {
      const my = d.y - 86;
      ctx.fillStyle = '#3a1730'; ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 3.5;
      roundRect(ctx, d.x - 86, my, 172, 44, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe6a8'; ctx.font = '900 22px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CASINO', d.x, my + 21);
      for (let k = 0; k < 12; k++) { ctx.fillStyle = (Math.floor(t * 5) + k) % 3 ? '#fff2c8' : '#8a7a4a'; ctx.beginPath(); ctx.arc(d.x - 76 + k * 13.8, my + 4, 3, 0, Math.PI * 2); ctx.fill(); }
      // scalloped fringe
      for (let k = 0; k < 12; k++) { ctx.fillStyle = k % 2 ? '#e8c56a' : '#b23a78'; ctx.beginPath(); ctx.arc(d.x - 78 + k * 14.2, my + 44, 7, 0, Math.PI); ctx.fill(); }
      lights.push({ x: d.x, y: my + 20, r: 130, rgb: '255,190,140', a: 0.32, base: 0.08 });
      // doors
      ctx.fillStyle = '#2b1024'; ctx.fillRect(d.x - 40, d.y - 44, 80, 44); ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 40, d.y - 44, 80, 44);
      ctx.fillStyle = open ? '#e8b84a' : '#6a4a24'; ctx.fillRect(d.x - 35, d.y - 40, 33, 40); ctx.fillRect(d.x + 2, d.y - 40, 33, 40);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 35, d.y - 40, 33, 40); ctx.strokeRect(d.x + 2, d.y - 40, 33, 40);
      ctx.fillStyle = '#ffe38a'; ctx.beginPath(); ctx.arc(d.x - 7, d.y - 22, 3, 0, Math.PI * 2); ctx.arc(d.x + 7, d.y - 22, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8f1f34'; ctx.fillRect(d.x - 34, d.y - 2, 68, 12);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ WAREHOUSE (corrugated sawtooth shed, roller door, painted sign)
  if (style === 'warehouse') {
    sidewalkPad();
    // sawtooth roof with glazed north lights
    const teeth = Math.max(3, Math.floor(r.w / 88));
    const tw = r.w / teeth;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    for (let i = 0; i < teeth; i++) {
      const x0 = r.x + i * tw, x1 = x0 + tw;
      ctx.fillStyle = b.roof;
      ctx.beginPath(); ctx.moveTo(x0, r.y + 2); ctx.lineTo(x0, r.y - 36); ctx.lineTo(x1, r.y + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,180,0.5)';
      ctx.beginPath(); ctx.moveTo(x0 + 5, r.y - 3); ctx.lineTo(x0 + 5, r.y - 27); ctx.lineTo(x0 + tw * 0.5, r.y - 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0 + tw * 0.25, r.y - 3); ctx.lineTo(x0 + 5, r.y - 17); ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    }
    baseFacade(3);
    ctx.save(); clipTo(3);
    corrugatedFill(ctx, r, 13);
    // rust streaks
    ctx.fillStyle = 'rgba(120,60,25,0.22)';
    for (let k = 0; k < 6; k++) { const sx = r.x + 30 + hash(k * 3.3 + r.x) * (r.w - 60); ctx.fillRect(sx, r.y + 6, 5 + (k % 3) * 2, 34 + hash(k) * 46); }
    // concrete plinth
    ctx.fillStyle = '#9a958a'; ctx.fillRect(r.x, r.y + r.h - 20, r.w, 20);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 20); ctx.lineTo(r.x + r.w, r.y + r.h - 20); ctx.stroke();
    // high clerestory vents
    for (let i = 0; i < 4; i++) {
      const vx = r.x + 28 + i * ((r.w - 56) / 4);
      if (!sideDoor && Math.abs(vx + 22 - d.x) < 70) continue;
      glassPane(ctx, vx, r.y + 22, 44, 14, litAt(vx, r.y + 28), '#2f3b44', 2, 2.2);
    }
    // big roller shutter door
    if (!sideDoor) {
      const dw = 84, dh = 68;
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(d.x - dw / 2 - 8, d.y - dh - 8, dw + 16, dh + 8); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - dw / 2 - 8, d.y - dh - 8, dw + 16, dh + 8);
      for (let k = 0; k < 10; k++) { ctx.fillStyle = k % 2 ? '#2b2a30' : '#f2c14e'; ctx.fillRect(d.x - dw / 2 - 8, d.y - dh - 8 + k * 7.6, 14, 7.6); ctx.fillRect(d.x + dw / 2 - 6, d.y - dh - 8 + k * 7.6, 14, 7.6); }
      ctx.fillStyle = open ? '#8f9299' : '#6c7078'; ctx.fillRect(d.x - dw / 2, d.y - dh, dw, dh);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - dw / 2, d.y - dh, dw, dh);
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; for (let yy = d.y - dh + 9; yy < d.y; yy += 9) { ctx.beginPath(); ctx.moveTo(d.x - dw / 2 + 2, yy); ctx.lineTo(d.x + dw / 2 - 2, yy); ctx.stroke(); }
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x - 10, d.y - 10, 20, 6);
    }
    // painted wall sign
    ctx.save(); ctx.font = '900 30px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(30,24,16,0.72)'; ctx.fillText(b.short, r.x + r.w * 0.7, r.y + 88);
    ctx.font = '800 11px "Trebuchet MS", sans-serif'; ctx.fillStyle = 'rgba(30,24,16,0.6)'; ctx.fillText('BULLDOG BUILDERS', r.x + r.w * 0.7, r.y + 110);
    ctx.restore();
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ DEPOT (barrel-vault station, clock, arched windows, canopy)
  if (style === 'depot') {
    sidewalkPad();
    // barrel-vaulted roof with ribs + clock gable
    const cx = r.x + r.w / 2;
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(cx, r.y + 8, r.w / 2 + 6, 50, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(cx, r.y - 42); ctx.lineTo(cx + i * (r.w / 10), r.y + 6); ctx.stroke(); }
    // centre gable with clock
    ctx.fillStyle = shade(b.color, 10); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(cx - 56, r.y + 8); ctx.lineTo(cx - 56, r.y - 34); ctx.lineTo(cx, r.y - 64); ctx.lineTo(cx + 56, r.y - 34); ctx.lineTo(cx + 56, r.y + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7f1e1'; ctx.beginPath(); ctx.arc(cx, r.y - 18, 19, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
    const ha = (tod % 720) / 720 * Math.PI * 2;
    const ma = (tod % 60) / 60 * Math.PI * 2; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx, r.y - 18); ctx.lineTo(cx + Math.sin(ha) * 13, r.y - 18 - Math.cos(ha) * 13); ctx.moveTo(cx, r.y - 18); ctx.lineTo(cx + Math.sin(ma) * 8, r.y - 18 - Math.cos(ma) * 8); ctx.stroke();
    baseFacade(3, shade(b.color, 6), shade(b.color, -20));
    ctx.save(); clipTo(3);
    ashlarFill(ctx, r, 56, 26, 0.16);
    // name board on the vault face
    ctx.fillStyle = b.roof; ctx.fillRect(r.x, r.y, r.w, 26);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 26); ctx.lineTo(r.x + r.w, r.y + 26); ctx.stroke();
    paintSign(ctx, 'PAPERTHIN BUS DEPOT', r.x + r.w / 2, r.y + 13, { fg: '#f3ead4', font: '900 14px Georgia, serif', border: null, padX: 0 });
    // tall arched windows
    for (const k of [0.13, 0.29, 0.71, 0.87]) {
      const wx = r.x + r.w * k - 18, wy = r.y + 40, ww = 36, wh = 78;
      if (!sideDoor && Math.abs(wx + 18 - d.x) < 70) continue;
      pointPath(ctx, wx, wy, ww, wh); ctx.fillStyle = litAt(wx, wy + 30) ? '#ffe38a' : '#26384a'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.8; ctx.stroke();
      ctx.strokeStyle = litAt(wx, wy + 30) ? '#7a6a3c' : '#51657a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + 18, wy + 6); ctx.lineTo(wx + 18, wy + wh); ctx.moveTo(wx, wy + 42); ctx.lineTo(wx + ww, wy + 42); ctx.stroke();
      ctx.fillStyle = '#cfc8b6'; ctx.fillRect(wx - 4, wy + wh, ww + 8, 7); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(wx - 4, wy + wh, ww + 8, 7);
      spark(wx + 18, wy + 48, 46);
    }
    // departure board on the left
    ctx.fillStyle = '#1c1f24'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; roundRect(ctx, r.x + 18, r.y + 128, 70, 36, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; for (let k = 0; k < 4; k++) ctx.fillRect(r.x + 24, r.y + 134 + k * 7, 40 + (k * 7) % 18, 2.5);
    // canopy over the entrance
    if (!sideDoor) {
      ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
      roundRect(ctx, d.x - 58, d.y - 76, 116, 14, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x - 50, d.y - 69); ctx.lineTo(d.x + 50, d.y - 69); ctx.stroke();
      // ticket-office glass double doors
      ctx.fillStyle = open ? '#bfe0ee' : '#5d7a92'; roundRect(ctx, d.x - 32, d.y - 58, 64, 58, 3); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d.x, d.y - 58); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x - 6, d.y - 32, 3, 12); ctx.fillRect(d.x + 3, d.y - 32, 3, 12);
      ctx.fillStyle = open ? '#1f7a45' : '#a82f25'; roundRect(ctx, d.x - 20, d.y - 90, 40, 14, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 8px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? 'OPEN' : 'CLOSED', d.x, d.y - 82);
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ PAWN (brick shop with Dutch gable, hanging three balls, barred windows)
  if (style === 'pawn') {
    sidewalkPad();
    // curved Dutch gable + chimney
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 100, r.y + 4); ctx.quadraticCurveTo(r.x + r.w / 2 - 56, r.y - 62, r.x + r.w / 2, r.y - 62);
    ctx.quadraticCurveTo(r.x + r.w / 2 + 56, r.y - 62, r.x + r.w / 2 + 100, r.y + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5f472b'; ctx.fillRect(r.x + 26, r.y - 52, 26, 44); ctx.strokeRect(r.x + 26, r.y - 52, 26, 44);
    ctx.fillStyle = '#cfc7b0'; ctx.fillRect(r.x + 22, r.y - 58, 34, 8); ctx.strokeRect(r.x + 22, r.y - 58, 34, 8);
    // finial
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y - 68, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    baseFacade(4);
    ctx.save(); clipTo(4);
    brickFill(ctx, r, 24, 13, 0.2);
    // cornice band
    ctx.fillStyle = shade(b.color, 22); ctx.fillRect(r.x, r.y, r.w, 18); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.x, r.y + 18); ctx.lineTo(r.x + r.w, r.y + 18); ctx.stroke();
    // faded painted sign
    paintSign(ctx, 'QUICKPAWN', r.x + r.w / 2, r.y + 40, { fg: 'rgba(247,241,225,0.85)', font: '900 24px Georgia, serif', border: null, padX: 0 });
    ctx.fillStyle = 'rgba(247,241,225,0.55)'; ctx.font = '700 10px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LOANS · PAWN · MYSTERY BOXES', r.x + r.w / 2, r.y + 60);
    // barred display windows
    for (const [wx, ww] of [[r.x + 28, sideDoor ? 110 : 76], [r.x + r.w - 28 - (sideDoor ? 110 : 76), sideDoor ? 110 : 76]]) {
      if (!sideDoor && d.x > wx - 16 && d.x < wx + ww + 16) continue;
      if (!sideDoor && Math.abs(wx + ww / 2 - d.x) < ww / 2 + 26) continue;
      const wy = r.y + 78, wh = r.h - 104;
      glassPane(ctx, wx, wy, ww, wh, false, litAt(wx, wy) ? '#e8d08a' : '#2c3028', 3, 3);
      // clutter inside
      ctx.fillStyle = 'rgba(40,30,20,0.5)';
      ctx.fillRect(wx + 8, wy + wh - 16, ww - 16, 10); ctx.fillRect(wx + 14, wy + 16, 14, wh - 36); ctx.beginPath(); ctx.arc(wx + ww - 26, wy + wh - 28, 12, 0, Math.PI * 2); ctx.fill();
      // bars
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4;
      for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(wx + k * ww / 5, wy); ctx.lineTo(wx + k * ww / 5, wy + wh); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      // dark green awning
      ctx.fillStyle = '#3f6b4a'; ctx.fillRect(wx - 6, wy - 16, ww + 12, 14); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2; ctx.strokeRect(wx - 6, wy - 16, ww + 12, 14);
      spark(wx + ww / 2, wy + wh / 2, 40);
    }
    // three-ball sign on a bracket above the entrance
    const px = (sideDoor ? d.x : d.x), by = d.y - 98;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 22, by - 20); ctx.lineTo(px + 22, by + 30); ctx.moveTo(px + 22, by - 10); ctx.lineTo(px + 0, by - 10); ctx.stroke();
    ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px + 22, by - 20); ctx.lineTo(px + 22, by + 30); ctx.stroke();
    const swing = Math.sin(t * 1.8 + px) * 0.08;
    ctx.save(); ctx.translate(px + 22, by - 10); ctx.rotate(swing); ctx.translate(-(px + 22), -(by - 10));
    ctx.fillStyle = '#f2c14e'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
    for (const [ox, oy] of [[-22, -8], [0, 4], [22, -8], [0, -20]]) { ctx.beginPath(); ctx.arc(px + ox, by - 6 + (oy + 8) * 0.6, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(px + ox - 3, by - 9 + (oy + 8) * 0.6, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f2c14e'; }
    ctx.restore();
    // heavy wooden door
    if (!sideDoor) {
      ctx.fillStyle = '#3f6b4a'; ctx.fillRect(d.x - 30, d.y - 64, 60, 64); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 30, d.y - 64, 60, 64);
      ctx.fillStyle = open ? '#7a5230' : '#563a20'; ctx.fillRect(d.x - 24, d.y - 58, 48, 58); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 24, d.y - 58, 48, 58);
      ctx.fillStyle = '#3b4a44'; roundRect(ctx, d.x - 15, d.y - 48, 30, 22, 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#cfc7b0'; ctx.fillRect(d.x - 6, d.y - 24, 12, 4); ctx.fillRect(d.x - 2, d.y - 28, 4, 12);
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(d.x + 16, d.y - 26, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ ALLEY (raw brick tenement, fire escape, boarded windows, neon)
  if (style === 'alley') {
    sidewalkPad(6);
    // broken roofline: stair-stepped parapet, water tank, antenna
    ctx.fillStyle = '#332f3a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2;
    ctx.fillRect(r.x + 8, r.y - 26, 90, 32); ctx.strokeRect(r.x + 8, r.y - 26, 90, 32);
    ctx.fillRect(r.x + 118, r.y - 14, 120, 20); ctx.strokeRect(r.x + 118, r.y - 14, 120, 20);
    ctx.fillStyle = '#26232b'; ctx.fillRect(r.x + r.w - 86, r.y - 48, 48, 36); ctx.strokeRect(r.x + r.w - 86, r.y - 48, 48, 36);
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 90, r.y - 48); ctx.lineTo(r.x + r.w - 62, r.y - 66); ctx.lineTo(r.x + r.w - 34, r.y - 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x + r.w - 160, r.y); ctx.lineTo(r.x + r.w - 160, r.y - 40); ctx.moveTo(r.x + r.w - 172, r.y - 30); ctx.lineTo(r.x + r.w - 148, r.y - 30); ctx.moveTo(r.x + r.w - 170, r.y - 20); ctx.lineTo(r.x + r.w - 150, r.y - 20); ctx.stroke();
    baseFacade(2, shade(b.color, 4), shade(b.color, -30));
    ctx.save(); clipTo(2);
    brickFill(ctx, r, 28, 15, 0.3);
    // grimier top + stained lower wall
    const grime = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    grime.addColorStop(0, 'rgba(0,0,0,0.36)'); grime.addColorStop(0.35, 'rgba(0,0,0,0)'); grime.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = grime; ctx.fillRect(r.x, r.y, r.w, r.h);
    // mismatched windows: boarded, dark, lit
    for (let i = 0; i < 3; i++) {
      const wx = r.x + 26 + i * 62, wy = r.y + 34, ww = 42, wh = 50;
      if (!sideDoor && Math.abs(wx + ww / 2 - d.x) < 52) continue;
      const mode = (i + Math.round(r.x)) % 3;
      if (mode === 0) {
        glassPane(ctx, wx, wy, ww, wh, false, '#1d2028', 2, 2.6);
        ctx.fillStyle = '#8a6a45'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
        ctx.save(); ctx.translate(wx + ww / 2, wy + wh / 2); ctx.rotate(i % 2 ? 0.08 : -0.06); ctx.fillRect(-ww / 2 - 4, -8, ww + 8, 12); ctx.strokeRect(-ww / 2 - 4, -8, ww + 8, 12); ctx.fillRect(-ww / 2 - 4, 8, ww + 8, 11); ctx.strokeRect(-ww / 2 - 4, 8, ww + 8, 11); ctx.restore();
      } else if (mode === 1) {
        glassPane(ctx, wx, wy, ww, wh, litAt(wx, wy), '#16202c', 2, 2.6);
        spark(wx + ww / 2, wy + wh / 2, 36);
      } else {
        ctx.fillStyle = '#14171e'; ctx.fillRect(wx, wy, ww, wh); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.strokeRect(wx, wy, ww, wh);
        ctx.strokeStyle = '#55606b'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(wx + 8, wy + 10); ctx.lineTo(wx + 24, wy + 36); ctx.lineTo(wx + 34, wy + 16); ctx.moveTo(wx + 14, wy + 44); ctx.lineTo(wx + 30, wy + 20); ctx.stroke();
      }
    }
    // fire escape ironwork
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    ctx.strokeRect(r.x + r.w - 150, r.y + 92, 104, 10); ctx.strokeRect(r.x + r.w - 150, r.y + 144, 104, 10);
    ctx.lineWidth = 2; for (let k = 0; k <= 6; k++) { const fx = r.x + r.w - 150 + k * 17.3; ctx.beginPath(); ctx.moveTo(fx, r.y + 86); ctx.lineTo(fx, r.y + 92); ctx.moveTo(fx, r.y + 138); ctx.lineTo(fx, r.y + 144); ctx.stroke(); }
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 126, r.y + 102); ctx.lineTo(r.x + r.w - 90, r.y + 144); ctx.moveTo(r.x + r.w - 90, r.y + 102); ctx.lineTo(r.x + r.w - 126, r.y + 144);
    ctx.moveTo(r.x + r.w - 126, r.y + 154); ctx.lineTo(r.x + r.w - 90, r.y + 196); ctx.stroke();
    // spray-painted name
    ctx.save();
    ctx.font = '900 34px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(182,120,255,0.82)'; ctx.translate(r.x + r.w * 0.33, r.y + 118); ctx.rotate(-0.05);
    ctx.shadowColor = '#b678ff'; ctx.shadowBlur = 14 * (0.7 + 0.3 * Math.sin(t * 4)); ctx.fillText("SHADY'S", 0, 0);
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,220,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x + 28, r.y + 152); ctx.quadraticCurveTo(r.x + 52, r.y + 136, r.x + 62, r.y + 158); ctx.quadraticCurveTo(r.x + 72, r.y + 144, r.x + 92, r.y + 154); ctx.stroke();
    // purple neon tube
    ctx.save(); ctx.strokeStyle = '#b678ff'; ctx.shadowColor = '#b678ff'; ctx.shadowBlur = 14; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 46, r.y + 16); ctx.lineTo(r.x + r.w / 2 + 46, r.y + 16); ctx.stroke(); ctx.restore();
    lights.push({ x: r.x + r.w / 2, y: r.y + 16, r: 110, rgb: '182,120,255', a: 0.34, base: 0.08 });
    // metal door with purple bulb
    if (!sideDoor) {
      ctx.fillStyle = '#2c2a33'; ctx.fillRect(d.x - 30, d.y - 62, 60, 62); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(d.x - 30, d.y - 62, 60, 62);
      ctx.fillStyle = open ? '#4f4d5c' : '#34323d'; ctx.fillRect(d.x - 24, d.y - 56, 48, 56); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(d.x - 24, d.y - 56, 48, 56);
      ctx.fillStyle = '#b678ff'; roundRect(ctx, d.x - 14, d.y - 46, 28, 14, 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.font = '900 8px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KNOCK', d.x, d.y - 39);
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(d.x + 15, d.y - 22, 2.6, 0, Math.PI * 2); ctx.fill();
      // caged bulb above the door
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x - 2, d.y - 82, 4, 12);
      const glow = 0.7 + 0.3 * Math.sin(t * 5 + d.x);
      ctx.fillStyle = '#c99aff'; ctx.beginPath(); ctx.arc(d.x, d.y - 68, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      lights.push({ x: d.x, y: d.y - 68, r: 84, rgb: '182,120,255', a: 0.36 * glow, base: 0.1 });
    }
    // drainpipe + AC unit
    ctx.fillStyle = '#3a3945'; ctx.fillRect(r.x + r.w - 18, r.y, 8, r.h); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(r.x + r.w - 18, r.y, 8, r.h);
    ctx.fillStyle = '#7a7e86'; ctx.fillRect(r.x + 18, r.y + 98, 34, 24); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2; ctx.strokeRect(r.x + 18, r.y + 98, 34, 24);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6; for (let yy = r.y + 103; yy < r.y + 119; yy += 4) { ctx.beginPath(); ctx.moveTo(r.x + 22, yy); ctx.lineTo(r.x + 48, yy); ctx.stroke(); }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ BISTRO (steep slate roof + dormer, ivy plaster, arched French windows)
  if (style === 'bistro') {
    sidewalkPad();
    // steep pitched roof
    ctx.fillStyle = shade(b.roof, -10); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(r.x - 12, r.y + 10); ctx.lineTo(r.x + r.w / 2, r.y - 58); ctx.lineTo(r.x + r.w + 12, r.y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(r.x - 10 + i * 6, r.y - 46 + i * 12); ctx.lineTo(r.x + r.w + 10 - i * 6, r.y - 46 + i * 12); ctx.stroke(); }
    ctx.restore();
    // chimney + dormer
    ctx.fillStyle = '#8a7f70'; ctx.fillRect(r.x + r.w - 86, r.y - 66, 26, 42); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(r.x + r.w - 86, r.y - 66, 26, 42);
    ctx.fillStyle = b.roof; ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 38, r.y - 20); ctx.lineTo(r.x + r.w / 2 - 38, r.y - 46); ctx.lineTo(r.x + r.w / 2, r.y - 66); ctx.lineTo(r.x + r.w / 2 + 38, r.y - 46); ctx.lineTo(r.x + r.w / 2 + 38, r.y - 20); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
    archPath(ctx, r.x + r.w / 2 - 14, r.y - 52, 28, 32); ctx.fillStyle = night > 0.15 ? '#ffe38a' : '#2b3d50'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y - 50); ctx.lineTo(r.x + r.w / 2, r.y - 20); ctx.moveTo(r.x + r.w / 2 - 14, r.y - 34); ctx.lineTo(r.x + r.w / 2 + 14, r.y - 34); ctx.stroke();
    baseFacade(4, shade(b.color, 8), shade(b.color, -18));
    ctx.save(); clipTo(4);
    // plaster + timber-framing beams
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 2;
    for (let yy = r.y + 20; yy < r.y + r.h; yy += 22) { ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke(); }
    ctx.fillStyle = '#4a3524'; ctx.fillRect(r.x, r.y, r.w, 12); ctx.fillRect(r.x, r.y, 10, r.h); ctx.fillRect(r.x + r.w - 10, r.y, 10, r.h);
    for (const k of [0.34, 0.68]) ctx.fillRect(r.x + r.w * k - 4, r.y, 8, r.h);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, 12);
    // arched French windows with planter boxes
    const nWin = 3, span = (r.w - 70) / nWin;
    for (let i = 0; i < nWin; i++) {
      const wx = r.x + 38 + i * span + span / 2 - 26;
      if (!sideDoor && Math.abs(wx + 26 - d.x) < 62) continue;
      const lit = night > 0.15 || open;
      archPath(ctx, wx, r.y + 40, 52, 76); ctx.fillStyle = lit ? '#ffe38a' : '#33475a'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#3b2c20'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(wx + 26, r.y + 8); ctx.lineTo(wx + 26, r.y + 116); ctx.moveTo(wx, r.y + 66); ctx.lineTo(wx + 52, r.y + 66); ctx.stroke();
      spark(wx + 26, r.y + 80, 46);
      // planter box
      ctx.fillStyle = '#b5523b'; ctx.fillRect(wx - 5, r.y + 120, 62, 11); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2; ctx.strokeRect(wx - 5, r.y + 120, 62, 11);
      ctx.fillStyle = '#4f9a58'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(wx + 4 + k * 13, r.y + 117 + Math.sin(t * 1.6 + k) * 1.2, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#2c5e34'; ctx.lineWidth = 1.4; ctx.stroke(); }
    }
    // ivy cascading down the right corner
    ctx.fillStyle = '#3f7d4a';
    for (let k = 0; k < 16; k++) { const ix = r.x + r.w - 24 - (k % 4) * 9, iy = r.y + 22 + k * 11; ctx.beginPath(); ctx.arc(ix + Math.sin(k * 1.9) * 5, iy, 8 + (k % 3) * 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#5aa066'; for (let k = 0; k < 8; k++) { ctx.beginPath(); ctx.arc(r.x + r.w - 30 - (k % 3) * 10, r.y + 30 + k * 21, 4, 0, Math.PI * 2); ctx.fill(); }
    // entrance with small striped awning & warm lanterns
    if (!sideDoor) {
      archPath(ctx, d.x - 26, d.y - 68, 52, 68); ctx.fillStyle = open ? '#7a5230' : '#563a20'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(d.x, d.y - 56); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(d.x - 5, d.y - 28, 2.4, 0, Math.PI * 2); ctx.arc(d.x + 5, d.y - 28, 2.4, 0, Math.PI * 2); ctx.fill();
      // awning
      ctx.save(); roundRect(ctx, d.x - 38, d.y - 82, 76, 14, 4); ctx.fillStyle = '#f7f1e1'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.clip();
      ctx.fillStyle = b.color; for (let i = 0; i < 80; i += 16) ctx.fillRect(d.x - 38 + i, d.y - 82, 8, 14); ctx.restore();
      // hanging wooden sign on a bracket
      const sx = d.x + 62, sy = d.y - 92, sw = Math.sin(t * 1.7) * 0.06;
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(sx - 26, sy); ctx.lineTo(sx + 20, sy); ctx.stroke();
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(sw);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-14, 12); ctx.moveTo(12, 0); ctx.lineTo(12, 12); ctx.stroke();
      ctx.fillStyle = '#3f5a33'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; roundRect(ctx, -24, 12, 48, 30, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7f1e1'; ctx.font = 'italic 800 12px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Le Twig', 0, 28);
      ctx.restore();
      // lanterns either side
      for (const ox of [-40, 40]) {
        ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x + ox - 2, d.y - 58, 4, 8); ctx.fillStyle = '#ffe08a'; roundRect(ctx, d.x + ox - 6, d.y - 52, 12, 14, 3); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
        lights.push({ x: d.x + ox, y: d.y - 45, r: 54, rgb: '255,214,140', a: 0.3, base: 0.08 });
      }
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ MANOR (grand stone mansion: wings, portico, balustrade)
  if (style === 'manor') {
    sidewalkPad();
    // side wings
    ctx.fillStyle = shade(b.color, -6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    roundRect(ctx, r.x - 34, r.y + 60, 70, r.h - 52, 4); ctx.fill(); ctx.stroke();
    roundRect(ctx, r.x + r.w - 36, r.y + 60, 70, r.h - 52, 4); ctx.fill(); ctx.stroke();
    // wing roofs
    ctx.fillStyle = b.roof;
    ctx.beginPath(); ctx.moveTo(r.x - 42, r.y + 64); ctx.lineTo(r.x + 44, r.y + 64); ctx.lineTo(r.x + 1, r.y + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 44, r.y + 64); ctx.lineTo(r.x + r.w + 42, r.y + 64); ctx.lineTo(r.x + r.w - 1, r.y + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    // wing windows
    for (const wx of [r.x - 20, r.x + r.w + 6]) for (let row = 0; row < 2; row++) {
      const wy = r.y + 84 + row * 56, lit = litAt(wx, wy);
      glassPane(ctx, wx, wy, 24, 38, lit, '#2c3d52', 2, 2.4);
      ctx.strokeStyle = '#f0e6cc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + 12, wy); ctx.lineTo(wx + 12, wy + 38); ctx.moveTo(wx, wy + 19); ctx.lineTo(wx + 24, wy + 19); ctx.stroke();
      spark(wx + 12, wy + 19, 36);
    }
    // central pediment + chimneys + urns
    const cx = r.x + r.w / 2;
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    for (const ox of [-r.w * 0.3, r.w * 0.3]) { ctx.fillRect(cx + ox - 12, r.y - 54, 24, 44); ctx.strokeRect(cx + ox - 12, r.y - 54, 24, 44); ctx.fillStyle = '#d8d0b8'; ctx.fillRect(cx + ox - 15, r.y - 60, 30, 8); ctx.strokeRect(cx + ox - 15, r.y - 60, 30, 8); ctx.fillStyle = b.roof; }
    ctx.fillStyle = shade(b.color, 12);
    ctx.beginPath(); ctx.moveTo(cx - 96, r.y + 2); ctx.lineTo(cx + 96, r.y + 2); ctx.lineTo(cx, r.y - 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a44a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, r.y - 12, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // balustrade along the roofline
    ctx.fillStyle = '#d8d0b8'; ctx.fillRect(r.x, r.y - 10, r.w, 6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y - 10, r.w, 6);
    for (let xx = r.x + 8; xx < r.x + r.w - 6; xx += 16) { if (Math.abs(xx - cx) < 100) continue; ctx.fillStyle = '#d8d0b8'; ctx.fillRect(xx, r.y - 16, 7, 12); ctx.strokeRect(xx, r.y - 16, 7, 12); }
    baseFacade(4, shade(b.color, 6), shade(b.color, -16));
    ctx.save(); clipTo(4);
    ashlarFill(ctx, r, 60, 26, 0.13);
    // quoins
    ctx.fillStyle = 'rgba(255,250,235,0.35)'; for (let yy = r.y + 6; yy < r.y + r.h - 10; yy += 26) { ctx.fillRect(r.x, yy, 16, 14); ctx.fillRect(r.x + r.w - 16, yy, 16, 14); }
    // tall windows with pedimented lintels
    const winXs = [0.09, 0.2, 0.8, 0.91];
    for (const k of winXs) {
      const wx = r.x + r.w * k - 15, wy = r.y + 36, ww = 30, wh = 60;
      if (!sideDoor && Math.abs(wx + ww / 2 - d.x) < 70) continue;
      const lit = litAt(wx, wy + 20);
      glassPane(ctx, wx, wy, ww, wh, lit, '#2a3b50', 2, 2.6);
      ctx.strokeStyle = '#f0e6cc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      ctx.fillStyle = '#e6dcc2'; ctx.fillRect(wx - 6, wy - 9, ww + 12, 7); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(wx - 6, wy - 9, ww + 12, 7);
      ctx.fillStyle = '#d8d0b8'; ctx.fillRect(wx - 5, wy + wh, ww + 10, 6); ctx.strokeRect(wx - 5, wy + wh, ww + 10, 6);
      spark(wx + ww / 2, wy + wh / 2, 36);
    }
    // projecting central portico: pilasters, entablature with name, steps, double doors
    if (!sideDoor) {
      const pw = 188, px = d.x - pw / 2;
      ctx.fillStyle = shade(b.color, 18); ctx.fillRect(px, r.y + 18, pw, r.h - 36); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(px, r.y + 18, pw, r.h - 36);
      ctx.fillStyle = '#e6dcc2'; ctx.fillRect(px, r.y + 26, pw, 34); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(px, r.y + 26, pw, 34);
      paintSign(ctx, b.short, d.x, r.y + 44, { fg: '#4a3a1a', font: '900 17px Georgia, serif', border: null, padX: 0 });
      for (const ox of [-74, -40, 40, 74]) {
        const cxx = d.x + ox;
        ctx.fillStyle = '#f0e6cc'; ctx.fillRect(cxx - 8, r.y + 62, 16, r.h - 104); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.strokeRect(cxx - 8, r.y + 62, 16, r.h - 104);
        ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(cxx + 2, r.y + 62, 6, r.h - 104);
      }
      // fanlight double door
      archPath(ctx, d.x - 32, d.y - 76, 64, 76); ctx.fillStyle = open ? '#7a5230' : '#563a20'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#e6dcc2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x, d.y - 60); ctx.lineTo(d.x, d.y); ctx.moveTo(d.x - 32, d.y - 60); ctx.lineTo(d.x + 32, d.y - 60); ctx.stroke();
      ctx.fillStyle = '#e8c56a'; ctx.beginPath(); ctx.arc(d.x - 6, d.y - 30, 3, 0, Math.PI * 2); ctx.arc(d.x + 6, d.y - 30, 3, 0, Math.PI * 2); ctx.fill();
      steps(ctx, d.x, d.y, 84, 4, '#d8d0b8');
      // urns on the portico corners
      for (const s of [-1, 1]) { const ux = d.x + s * (pw / 2 - 10); ctx.fillStyle = '#c9a44a'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ux - 9, r.y + 18); ctx.lineTo(ux + 9, r.y + 18); ctx.lineTo(ux + 6, r.y - 2); ctx.lineTo(ux - 6, r.y - 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(ux, r.y - 8, 9, 0, Math.PI * 2); ctx.fillStyle = '#4f7d4f'; ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ GRANDSTAND (racetrack stand: striped canopy, posts, betting windows)
  if (style === 'grandstand') {
    sidewalkPad();
    // tall flag on the right mast
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(r.x + r.w - 30, r.y - 28); ctx.lineTo(r.x + r.w - 30, r.y - 86); ctx.stroke();
    ctx.fillStyle = '#e04848'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(r.x + r.w - 30, r.y - 84); ctx.lineTo(r.x + r.w + 14, r.y - 74 + Math.sin(t * 3) * 2); ctx.lineTo(r.x + r.w - 30, r.y - 64); ctx.closePath(); ctx.fill(); ctx.stroke();
    // sloped striped canopy roof
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(r.x - 8, r.y + 10); ctx.lineTo(r.x + r.w + 8, r.y + 10); ctx.lineTo(r.x + r.w - 22, r.y - 46); ctx.lineTo(r.x + 22, r.y - 46); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    for (let i = 0; i < r.w + 20; i += 40) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(r.x - 10 + i, r.y - 46, 20, 60); }
    ctx.restore();
    // scalloped valance + name on the canopy fascia
    for (let i = 0, xx = r.x; xx < r.x + r.w; xx += 24, i++) { ctx.fillStyle = i % 2 ? '#f7f1e1' : b.roof; ctx.beginPath(); ctx.arc(xx + 12, r.y + 10, 12, 0, Math.PI); ctx.fill(); }
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.strokeRect(r.x - 4, r.y - 28, r.w + 8, 34);
    paintSign(ctx, 'SMUDGE DOWNS', r.x + r.w / 2, r.y - 11, { bg: b.roof, fg: '#f7f1e1', font: '900 19px Georgia, serif', border: '#1c1b22', h: 30, padX: 26, lw: 2.5 });
    baseFacade(3, shade(b.color, -4), shade(b.color, -26));
    ctx.save(); clipTo(3);
    // dark open veranda shadow + railing + bench tiers behind the posts
    ctx.fillStyle = 'rgba(10,12,18,0.42)'; ctx.fillRect(r.x, r.y + 10, r.w, r.h - 52);
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = `rgba(${180 - row * 30},${150 - row * 25},${110 - row * 20},0.55)`;
      ctx.fillRect(r.x + 16 + row * 10, r.y + 34 + row * 18, r.w - 32 - row * 20, 7);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.6; ctx.strokeRect(r.x + 16 + row * 10, r.y + 34 + row * 18, r.w - 32 - row * 20, 7);
    }
    // timber posts
    for (let i = 0; i <= 4; i++) { const px = r.x + 14 + i * ((r.w - 28) / 4); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(px - 5, r.y + 16, 10, r.h - 66); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.strokeRect(px - 5, r.y + 16, 10, r.h - 66); }
    // betting windows (lit booths) glowing behind the railing
    for (const k of [0.16, 0.33, 0.67, 0.84]) {
      const wx = r.x + r.w * k - 24, wy = r.y + 50, ww = 48, wh = 34;
      if (!sideDoor && Math.abs(wx + ww / 2 - d.x) < 56) continue;
      glassPane(ctx, wx, wy, ww, wh, dayOrNight(tod, night, open), '#1f2a38', 3, 2.8);
      ctx.fillStyle = 'rgba(40,30,20,0.55)'; ctx.fillRect(wx + 5, wy + wh - 12, ww - 10, 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + 6, wy + 8); ctx.lineTo(wx + 18, wy + 2); ctx.stroke();
      if (night > 0.15) lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 50 });
    }
    // betting board
    ctx.fillStyle = '#1c1f24'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; roundRect(ctx, r.x + r.w - 88, r.y + 100, 62, 40, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.font = '800 9px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ODDS', r.x + r.w - 57, r.y + 110);
    ctx.fillStyle = '#f7f1e1'; for (let k = 0; k < 3; k++) ctx.fillRect(r.x + r.w - 82, r.y + 118 + k * 6, 50 - k * 12, 2.2);
    // front railing
    ctx.strokeStyle = '#f7f1e1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 40); ctx.lineTo(r.x + r.w, r.y + r.h - 40); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 40); ctx.lineTo(r.x + r.w, r.y + r.h - 40); ctx.stroke();
    // wide entrance stairs with railings
    if (!sideDoor) {
      const sw = 96;
      ctx.fillStyle = shade(b.color, -18); ctx.fillRect(d.x - sw / 2, r.y + r.h - 50, sw, 50); ctx.strokeStyle = '#b9b2a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x - sw / 2, r.y + r.h - 34); ctx.lineTo(d.x + sw / 2, r.y + r.h - 34); ctx.moveTo(d.x - sw / 2, r.y + r.h - 18); ctx.lineTo(d.x + sw / 2, r.y + r.h - 18); ctx.stroke();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.strokeRect(d.x - sw / 2, r.y + r.h - 50, sw, 50);
      for (const s of [-1, 1]) { const rx2 = d.x + s * (sw / 2 - 2); ctx.strokeStyle = '#f7f1e1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(rx2, r.y + r.h - 58); ctx.lineTo(rx2, r.y + r.h); ctx.stroke(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(rx2, r.y + r.h - 58); ctx.lineTo(rx2, r.y + r.h); ctx.stroke(); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(rx2 - 6, r.y + r.h - 52 + k * 14); ctx.lineTo(rx2 + 6, r.y + r.h - 52 + k * 14); ctx.stroke(); } }
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ PIT (rusty gabled foundry hall, iron doors, chain-link, caged lamps)
  if (style === 'pit') {
    sidewalkPad();
    // steep corrugated gable roof + extractor fan
    const cx = r.x + r.w / 2;
    ctx.fillStyle = shade(b.roof, -6); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(r.x - 14, r.y + 12); ctx.lineTo(cx - 18, r.y - 62); ctx.lineTo(cx + 18, r.y - 62); ctx.lineTo(r.x + r.w + 14, r.y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) { const yy = r.y - 62 + i * 14; ctx.beginPath(); ctx.moveTo(r.x - 14 + i * 3, yy); ctx.lineTo(r.x + r.w + 14 - i * 3, yy); ctx.stroke(); }
    // ridge vent / fan housing
    ctx.fillStyle = '#4a4640'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    roundRect(ctx, cx - 34, r.y - 88, 68, 32, 4); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(cx, r.y - 72); ctx.rotate(t * 1.4); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.stroke(); } ctx.restore();
    // rusted roof sign
    const sgn = paintSign(ctx, b.short, r.x + r.w * 0.3, r.y - 26, { bg: '#2b2420', fg: '#ff7a4a', font: '900 22px "Trebuchet MS", sans-serif', h: 34, padX: 20, border: '#1c1b22', radius: 3 });
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sgn.x + 12, sgn.y + sgn.h); ctx.lineTo(sgn.x + 12, r.y + 4); ctx.moveTo(sgn.x + sgn.w - 12, sgn.y + sgn.h); ctx.lineTo(sgn.x + sgn.w - 12, r.y + 4); ctx.stroke();
    baseFacade(2, shade(b.color, 4), shade(b.color, -34));
    ctx.save(); clipTo(2);
    brickFill(ctx, r, 26, 14, 0.24);
    const soot = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    soot.addColorStop(0, 'rgba(0,0,0,0.42)'); soot.addColorStop(0.4, 'rgba(0,0,0,0.05)'); soot.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = soot; ctx.fillRect(r.x, r.y, r.w, r.h);
    // bricked-up arches + one live barred window
    const nA = sideDoor ? 4 : 3, span = (r.w - 60) / nA;
    for (let i = 0; i < nA; i++) {
      const wx = r.x + 30 + i * span + span / 2 - 23;
      if (!sideDoor && Math.abs(wx + 23 - d.x) < 66) continue;
      const alive = i === nA - 1;
      archPath(ctx, wx, r.y + 34, 46, 82);
      if (alive) {
        ctx.fillStyle = litAt(wx, r.y + 60) ? '#ffcf7a' : '#241c1c'; ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wx + k * 46 / 4, r.y + 44); ctx.lineTo(wx + k * 46 / 4, r.y + 116); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(wx, r.y + 74); ctx.lineTo(wx + 46, r.y + 74); ctx.stroke();
        spark(wx + 23, r.y + 76, 48);
      } else {
        ctx.fillStyle = shade(b.color, -16); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4; for (let yy = r.y + 46; yy < r.y + 116; yy += 12) { ctx.beginPath(); ctx.moveTo(wx + 2, yy); ctx.lineTo(wx + 44, yy); ctx.stroke(); }
        // torn fight poster
        ctx.save(); ctx.translate(wx + 10, r.y + 62); ctx.rotate(-0.05); ctx.fillStyle = '#d9b54a'; ctx.fillRect(0, 0, 26, 34); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, 26, 34); ctx.fillStyle = '#8c3b2f'; ctx.fillRect(3, 4, 20, 8); ctx.fillStyle = '#1c1b22'; ctx.fillRect(4, 16, 18, 2); ctx.fillRect(4, 21, 12, 2); ctx.restore();
      }
    }
    // huge riveted iron double doors
    if (!sideDoor) {
      ctx.fillStyle = '#3a383e'; ctx.fillRect(d.x - 44, d.y - 74, 88, 74); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4; ctx.strokeRect(d.x - 44, d.y - 74, 88, 74);
      ctx.fillStyle = open ? '#5f5c66' : '#403e46'; ctx.fillRect(d.x - 38, d.y - 68, 37, 68); ctx.fillRect(d.x + 1, d.y - 68, 37, 68);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.8; ctx.strokeRect(d.x - 38, d.y - 68, 37, 68); ctx.strokeRect(d.x + 1, d.y - 68, 37, 68);
      ctx.fillStyle = '#8f8a80'; for (let k = 0; k < 4; k++) for (const ox of [-32, 32]) { ctx.beginPath(); ctx.arc(d.x + ox, d.y - 60 + k * 16, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#6f6a62'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(d.x - 38, d.y - 34); ctx.lineTo(d.x + 38, d.y - 34); ctx.stroke();
      ctx.fillStyle = open ? '#ff7a4a' : '#888'; ctx.fillRect(d.x - 8, d.y - 36, 4, 12); ctx.fillRect(d.x + 4, d.y - 36, 4, 12);
      // caged lamps above
      for (const ox of [-56, 56]) {
        ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x + ox - 2, d.y - 86, 4, 10);
        ctx.fillStyle = '#ffb45a'; ctx.beginPath(); ctx.arc(d.x + ox, d.y - 70, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(d.x + ox - 7, d.y - 70); ctx.lineTo(d.x + ox + 7, d.y - 70); ctx.moveTo(d.x + ox, d.y - 78); ctx.lineTo(d.x + ox, d.y - 62); ctx.stroke();
        lights.push({ x: d.x + ox, y: d.y - 70, r: 80, rgb: '255,170,90', a: 0.34, base: 0.1 });
      }
    }
    // chain-link fence panel on the left
    const fx = r.x + 14, fy = r.y + r.h - 74, fw = 64, fh = 56;
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy + fh); ctx.moveTo(fx + fw, fy); ctx.lineTo(fx + fw, fy + fh); ctx.moveTo(fx, fy); ctx.lineTo(fx + fw, fy); ctx.stroke();
    ctx.strokeStyle = 'rgba(180,180,190,0.6)'; ctx.lineWidth = 1.4;
    for (let k = -fh; k < fw; k += 10) { ctx.beginPath(); ctx.moveTo(fx + Math.max(0, k), fy + Math.max(0, -k)); ctx.lineTo(fx + Math.min(fw, k + fh), fy + Math.min(fh, fh - (k + fh - fw > 0 ? 0 : 0))); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(180,180,190,0.5)'; ctx.lineWidth = 1.4;
    for (let k = -fh; k < fw; k += 10) { ctx.beginPath(); ctx.moveTo(fx + Math.max(0, k), fy + Math.min(fh, fh - Math.max(0, -k) - Math.max(0, k + fh - fw))); ctx.lineTo(fx + Math.min(fw, k + fh), fy + Math.max(0, -k - (fw - k)) + Math.max(0, 0)); ctx.stroke(); }
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); ctx.strokeStyle = 'rgba(190,190,200,0.55)'; ctx.lineWidth = 1.4;
    for (let k = -fh; k < fw + fh; k += 11) { ctx.beginPath(); ctx.moveTo(fx + k, fy); ctx.lineTo(fx + k - fh, fy + fh); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx + k, fy); ctx.lineTo(fx + k + fh, fy + fh); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ CABIN (Whisperwood Lodge: log walls, stone chimney, covered porch)
  if (style === 'cabin') {
    sidewalkPad();
    // stone chimney with animated smoke
    const chx = r.x + r.w - 82;
    ctx.fillStyle = '#8a8274'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.4;
    ctx.fillRect(chx - 24, r.y - 96, 48, 100); ctx.strokeRect(chx - 24, r.y - 96, 48, 100);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; for (let k = 0; k < 6; k++) { ctx.fillRect(chx - 22 + (k % 2) * 22, r.y - 88 + Math.floor(k / 2) * 28, 20, 14); }
    ctx.fillStyle = '#6f685c'; ctx.fillRect(chx - 30, r.y - 102, 60, 12); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.strokeRect(chx - 30, r.y - 102, 60, 12);
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.28 + k * 0.25) % 1;
      ctx.fillStyle = `rgba(235,230,220,${0.32 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(chx + Math.sin(t * 0.8 + k * 2) * 10 * ph + 8 * ph, r.y - 112 - ph * 62, 8 + ph * 16, 0, Math.PI * 2); ctx.fill();
    }
    // broad steep gable roof with deep eaves
    const cx = r.x + r.w / 2;
    ctx.fillStyle = b.roof; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.moveTo(r.x - 26, r.y + 18); ctx.lineTo(cx, r.y - 72); ctx.lineTo(r.x + r.w + 26, r.y + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) { const yy = r.y - 60 + i * 13; ctx.beginPath(); ctx.moveTo(r.x - 20 + i * 14, yy + 10); ctx.lineTo(r.x + r.w + 20 - i * 14, yy + 10); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(r.x + i * 62, r.y + 18); ctx.lineTo(cx, r.y - 72); ctx.lineTo(r.x + i * 62 + 26, r.y + 18); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    // log gable end with crossed logs
    ctx.fillStyle = '#8b6540'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x - 4, r.y + 18); ctx.lineTo(cx, r.y - 58); ctx.lineTo(r.x + r.w + 4, r.y + 18); ctx.lineTo(r.x + r.w + 4, r.y + 44); ctx.lineTo(r.x - 4, r.y + 44); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { const yy = r.y - 38 + i * 15; ctx.beginPath(); ctx.moveTo(cx - 30 - i * 30, yy); ctx.lineTo(cx + 30 + i * 30, yy); ctx.stroke(); }
    // attic window in the gable
    ctx.fillStyle = night > 0.15 ? '#ffe38a' : '#2f3e4d'; roundRect(ctx, cx - 18, r.y - 42, 36, 30, 14); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, r.y - 42); ctx.lineTo(cx, r.y - 12); ctx.moveTo(cx - 18, r.y - 26); ctx.lineTo(cx + 18, r.y - 26); ctx.stroke();
    baseFacade(4, '#8a623f', '#6a482a');
    ctx.save(); clipTo(4);
    // stacked log courses
    for (let yy = r.y + 20, k = 0; yy < r.y + r.h; yy += 20, k++) {
      ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.10)'; ctx.fillRect(r.x, yy, r.w, 20);
      ctx.strokeStyle = 'rgba(30,18,8,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(r.x, yy); ctx.lineTo(r.x + r.w, yy); ctx.stroke();
      for (let xx = r.x + 14 + (k % 3) * 20; xx < r.x + r.w; xx += 78) { ctx.fillStyle = 'rgba(30,18,8,0.3)'; ctx.beginPath(); ctx.ellipse(xx, yy + 10, 7, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // corner notches
    ctx.fillStyle = '#6a482a'; for (let yy = r.y + 26; yy < r.y + r.h - 20; yy += 20) { ctx.beginPath(); ctx.arc(r.x + 4, yy, 9, 0, Math.PI * 2); ctx.arc(r.x + r.w - 4, yy, 9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke(); }
    // stone foundation
    ctx.fillStyle = '#8a8274'; ctx.fillRect(r.x, r.y + r.h - 18, r.w, 18); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h - 18); ctx.lineTo(r.x + r.w, r.y + r.h - 18); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let xx = r.x + 14; xx < r.x + r.w; xx += 40) ctx.fillRect(xx, r.y + r.h - 16, 3, 15);
    // warm mullioned windows either side of the door
    for (const k of [0.17, 0.83]) {
      const wx = r.x + r.w * k - 34, wy = r.y + 64, ww = 68, wh = 58;
      if (!sideDoor && Math.abs(wx + ww / 2 - d.x) < 76) continue;
      glassPane(ctx, wx, wy, ww, wh, night > 0.1 || open, '#33465a', 4, 3.2);
      ctx.strokeStyle = '#3b2a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      // window box of winter berries
      ctx.fillStyle = '#5a3e24'; ctx.fillRect(wx - 5, wy + wh + 5, ww + 10, 10); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.strokeRect(wx - 5, wy + wh + 5, ww + 10, 10);
      ctx.fillStyle = '#3f6b3a'; for (let b2 = 0; b2 < 5; b2++) { ctx.beginPath(); ctx.arc(wx + 6 + b2 * 14, wy + wh + 3, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#d6483b'; for (let b2 = 0; b2 < 6; b2++) { ctx.beginPath(); ctx.arc(wx + 8 + b2 * 11, wy + wh + 1 - (b2 % 2) * 4, 2.4, 0, Math.PI * 2); ctx.fill(); }
      if (night > 0.1 || open) lights.push({ x: wx + ww / 2, y: wy + wh / 2, r: 74, rgb: '255,200,120', a: 0.3, base: 0.08 });
    }
    // covered porch: beam, posts, railing, hanging sign, lanterns
    ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(r.x, r.y + 24, r.w, 18);
    ctx.fillStyle = '#6f4c2c'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.8; ctx.fillRect(r.x - 4, r.y + 22, r.w + 8, 14); ctx.strokeRect(r.x - 4, r.y + 22, r.w + 8, 14);
    for (const px of [r.x + 16, r.x + r.w - 24, cx - 8]) { ctx.fillStyle = '#7a5532'; ctx.fillRect(px, r.y + 36, 14, r.h - 54); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.strokeRect(px, r.y + 36, 14, r.h - 54); }
    // porch railing
    ctx.strokeStyle = '#6f4c2c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(r.x + 30, r.y + r.h - 44); ctx.lineTo(r.x + r.w - 30, r.y + r.h - 44); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(r.x + 30, r.y + r.h - 46); ctx.lineTo(r.x + r.w - 30, r.y + r.h - 46); ctx.stroke();
    ctx.strokeStyle = '#6f4c2c'; ctx.lineWidth = 4; for (let xx = r.x + 44; xx < r.x + r.w - 30; xx += 18) { if (!sideDoor && Math.abs(xx - d.x) < 44) continue; ctx.beginPath(); ctx.moveTo(xx, r.y + r.h - 46); ctx.lineTo(xx, r.y + r.h - 20); ctx.stroke(); }
    // carved lodge sign on the porch beam
    paintSign(ctx, b.short, cx, r.y + 29, { bg: '#c9a26a', fg: '#3b2a14', font: '900 15px Georgia, serif', h: 22, padX: 18, radius: 3, border: '#3b2a14' });
    if (!sideDoor) {
      // double timber door with iron hinges
      ctx.fillStyle = '#4a3018'; ctx.fillRect(d.x - 36, d.y - 66, 72, 66); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3.2; ctx.strokeRect(d.x - 36, d.y - 66, 72, 66);
      ctx.fillStyle = open ? '#8a5a30' : '#6a4524'; ctx.fillRect(d.x - 31, d.y - 61, 30, 61); ctx.fillRect(d.x + 1, d.y - 61, 30, 61);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.strokeRect(d.x - 31, d.y - 61, 30, 61); ctx.strokeRect(d.x + 1, d.y - 61, 30, 61);
      ctx.fillStyle = '#1c1b22'; ctx.fillRect(d.x - 29, d.y - 48, 26, 4); ctx.fillRect(d.x - 29, d.y - 16, 26, 4); ctx.fillRect(d.x + 3, d.y - 48, 26, 4); ctx.fillRect(d.x + 3, d.y - 16, 26, 4);
      ctx.fillStyle = night > 0.15 ? '#ffe38a' : '#4a5d70'; roundRect(ctx, d.x - 24, d.y - 58, 16, 12, 2); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 1.6; ctx.stroke(); roundRect(ctx, d.x + 8, d.y - 58, 16, 12, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = open ? '#f2c14e' : '#999'; ctx.beginPath(); ctx.arc(d.x - 5, d.y - 32, 2.8, 0, Math.PI * 2); ctx.arc(d.x + 5, d.y - 32, 2.8, 0, Math.PI * 2); ctx.fill();
      // lanterns beside the door
      for (const ox of [-50, 50]) {
        ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(d.x + ox, r.y + 36); ctx.lineTo(d.x + ox, d.y - 74); ctx.stroke();
        ctx.fillStyle = '#ffe08a'; roundRect(ctx, d.x + ox - 7, d.y - 74, 14, 18, 4); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.2; ctx.stroke();
        lights.push({ x: d.x + ox, y: d.y - 65, r: 64, rgb: '255,204,120', a: 0.34, base: 0.1 });
      }
      // firewood stack under the left window
      ctx.fillStyle = '#6a4828'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; const fwx = r.x + 26, fwy = d.y - 20;
      for (let row = 0; row < 2; row++) for (let k = 0; k < 5 - row; k++) { ctx.beginPath(); ctx.arc(fwx + k * 13 + row * 6, fwy - row * 11, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
    finishDoor(ctx, d, sideDoor, open, hl, lights);
    return;
  }

  // ================================================================ fallback: plain neighbourhood block
  sidewalkPad();
  baseFacade(8);
  ctx.save(); clipTo(8);
  ctx.fillStyle = b.roof; ctx.fillRect(r.x, r.y, r.w, 34);
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r.x, r.y + 34); ctx.lineTo(r.x + r.w, r.y + 34); ctx.stroke();
  paintSign(ctx, b.short, r.x + r.w / 2, r.y + 17, { fg: '#f7f1e1', font: '900 17px Georgia, serif', border: null, padX: 0 });
  const cols2 = Math.max(2, Math.floor((r.w - 70) / 62));
  for (let row = 0; row < 2; row++) for (let i = 0; i < cols2; i++) {
    const wx = r.x + 35 + i * ((r.w - 70) / cols2), wy = r.y + 56 + row * 48;
    if (!sideDoor && wy > d.y - 110 && Math.abs(wx + 18 - d.x) < 44) continue;
    glassPane(ctx, wx, wy, 36, 30, litAt(wx, wy), '#2a3b50', 4, 2.4);
    spark(wx + 18, wy + 15, 36);
  }
  if (!sideDoor) { ctx.fillStyle = open ? '#3b2c1e' : '#2a2620'; roundRect(ctx, d.x - 22, d.y - 44, 44, 44, 5); ctx.fill(); ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(d.x, d.y - 44); ctx.lineTo(d.x, d.y); ctx.stroke(); }
  ctx.restore();
  finishDoor(ctx, d, sideDoor, open, hl, lights);
}

function dayOrNight(tod, night, open) { return night > 0.15 || open; }


// ------------------------------------------------------------------ renderer
// A moving vehicle, drawn from the world's 3/4 view: side profile on east-west roads, head-on /
// tail-on on north-south roads. Roughly 104–128 px long and ~48 px tall — noticeably bigger than
// the 45 px stick figures walking beside it.
export function drawDriveCar(ctx, car, t, lights) {
  const def = car.def;
  const x = car.x, y = car.y;
  const kind = def.kind;
  const dark = kind === 'criminal';
  const body = dark ? '#211f29' : def.color;
  const outline = '#14131a';
  const glass = dark ? '#2c3444' : '#bfe0ee';
  if (car.route.axis === 'ring') {
    // draw the side profile in local space, rotated to follow the curve of the roundabout
    ctx.save();
    ctx.translate(x, y);
    // Keep the side profile upright: mirror it when the tangent points leftward
    // instead of rotating by ~pi, which put the body under the wheels.
    if (Math.cos(car.angle) < 0) ctx.scale(-1, 1);
    const fake = { def: car.def, route: { axis: 'h', a: car.pos, pos: 0 }, span: 1, pos: 0, dir: 1, v: car.v, braking: car.braking, x: 0, y: 0, dx: 1, dy: 0, angle: 0, lane: 0 };
    drawDriveCar(ctx, fake, t, null);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(x, y + 7, def.len * 0.56, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  if (car.route.axis === 'h') {
    const dir = car.dir >= 0 ? 1 : -1;
    const L = def.len, H = kind === 'truck' ? 36 : kind === 'van' || kind === 'criminal' ? 33 : kind === 'coupe' ? 25 : 28;
    const base = y + 6;                      // ground line under the car
    // wheels
    ctx.fillStyle = '#17161c';
    for (const wx of [-L * 0.3, L * 0.3]) {
      ctx.beginPath(); ctx.arc(x + wx, base - 10, 12, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x + wx, base - 10); ctx.rotate((car.route.a + car.pos) * 0.02 * dir);
      ctx.fillStyle = '#8f8a80'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#17161c';
    }
    // body
    ctx.fillStyle = body; ctx.strokeStyle = outline; ctx.lineWidth = 2.8;
    roundRect(ctx, x - L / 2, base - 12 - H, L, H, kind === 'coupe' ? 12 : 8); ctx.fill(); ctx.stroke();
    // cabin (shifted toward the rear for sedans, mid for vans)
    let cabW, cabH, cabShift;
    if (kind === 'truck') { cabW = 30; cabH = 22; cabShift = -L * 0.32 * dir; }
    else if (kind === 'van' || kind === 'criminal') { cabW = L * 0.72; cabH = 22; cabShift = -L * 0.06 * dir; }
    else if (kind === 'coupe') { cabW = L * 0.5; cabH = 17; cabShift = -L * 0.06 * dir; }
    else if (kind === 'pickup') { cabW = L * 0.4; cabH = 20; cabShift = L * 0.08 * dir; }
    else { cabW = L * 0.52; cabH = 20; cabShift = -L * 0.05 * dir; }
    const cabTop = base - 12 - H - cabH;
    ctx.fillStyle = body;
    roundRect(ctx, x + cabShift - cabW / 2, cabTop, cabW, cabH + 6, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glass;
    roundRect(ctx, x + cabShift - cabW / 2 + 6, cabTop + 4, cabW - 12, cabH - 6, 4); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + cabShift + dir * 2, cabTop + 3); ctx.lineTo(x + cabShift + dir * 2, cabTop + cabH - 1); ctx.stroke();
    // truck bed / pickup bed
    if (kind === 'truck' || kind === 'pickup') {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      roundRect(ctx, x - dir * L * 0.34 - L * 0.14, base - 12 - H + 4, L * 0.28, H - 8, 3); ctx.fill();
    }
    // lights
    const front = x + dir * (L / 2 - 4), rear = x - dir * (L / 2 - 4);
    ctx.fillStyle = '#fff2b0';
    roundRect(ctx, front - 4, base - 12 - H + 5, 7, 7, 2); ctx.fill();
    ctx.fillStyle = car.braking ? '#ff4b3a' : '#a8322b';
    roundRect(ctx, rear - 4, base - 12 - H + 5, 7, 6, 2); ctx.fill();
    if (car.braking) {
      ctx.fillStyle = 'rgba(255,70,50,0.35)';
      ctx.beginPath(); ctx.arc(rear, base - 12 - H + 8, 12, 0, Math.PI * 2); ctx.fill();
    }
    // kind-specific trim
    if (kind === 'taxi') {
      ctx.fillStyle = '#1c1b22'; ctx.strokeStyle = '#1c1b22';
      ctx.beginPath(); ctx.moveTo(x - 8, cabTop); ctx.lineTo(x - 5, cabTop - 6); ctx.lineTo(x + 11, cabTop - 6); ctx.lineTo(x + 14, cabTop); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = car.braking ? '#ffb13a' : '#ffe08a';
      ctx.font = '900 9px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillRect(x - 10, cabTop - 7, 22, 6); ctx.fillStyle = '#1c1b22'; ctx.fillText('TAXI', x + 1, cabTop - 4);
    } else if (kind === 'police') {
      const cy = cabTop - 6;
      ctx.fillStyle = '#27427a'; ctx.fillRect(x - L / 2 + 6, base - 12 - H + H * 0.55, L - 12, 5);
      const flash = Math.floor(t * 7) % 2 === 0;
      ctx.fillStyle = flash ? '#ff3b30' : '#7a1f1a'; roundRect(ctx, x - 16, cy - 6, 15, 8, 3); ctx.fill();
      ctx.fillStyle = flash ? '#2a4fa8' : '#3f7bff'; roundRect(ctx, x + 1, cy - 6, 15, 8, 3); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.strokeRect(x - 16, cy - 6, 32, 8);
      if (lights) {
        if (flash) lights.push({ x: x - 12, y: cy, r: 120, rgb: '255,60,50', a: 0.5, base: 0.1 });
        else lights.push({ x: x + 12, y: cy, r: 120, rgb: '70,120,255', a: 0.5, base: 0.1 });
      }
    } else if (kind === 'criminal') {
      ctx.fillStyle = '#3a1420'; ctx.fillRect(x - L / 2 + 5, base - 12 - H + H * 0.6, L - 10, 4);
    } else if (kind === 'coupe') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x - L / 2 + 6, base - 12 - H + 12, L - 12, 3);
    }
    if (lights && car.v > 5 && front > -1e9) {
      lights.push({ x: front + dir * 34, y: base - 14, r: 108, rgb: '255,238,190', a: 0.34, base: 0.05 });
    }
  } else {
    // north-south road: head-on when driving south (toward the viewer), tail-on when driving north
    const dir = car.dir >= 0 ? 1 : -1;
    const W = def.wid + 8, H = kind === 'truck' ? 50 : kind === 'van' || kind === 'criminal' ? 50 : 42;
    const base = y + 12;
    ctx.fillStyle = '#17161c';
    roundRect(ctx, x - W / 2 - 3, base - 18, 8, 18, 3); ctx.fill();
    roundRect(ctx, x + W / 2 - 5, base - 18, 8, 18, 3); ctx.fill();
    ctx.fillStyle = body; ctx.strokeStyle = outline; ctx.lineWidth = 2.8;
    roundRect(ctx, x - W / 2, base - H, W, H, 10); ctx.fill(); ctx.stroke();
    const roofH = H * 0.42;
    ctx.fillStyle = shade(body, -14);
    roundRect(ctx, x - W / 2 + 5, base - H - 2, W - 10, roofH + 4, 7); ctx.fill(); ctx.stroke();
    if (dir > 0) {
      // windshield + headlights
      ctx.fillStyle = glass;
      roundRect(ctx, x - W / 2 + 7, base - H + 5, W - 14, H * 0.3, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff2b0';
      roundRect(ctx, x - W / 2 + 4, base - 12, 9, 6, 2); ctx.fill();
      roundRect(ctx, x + W / 2 - 13, base - 12, 9, 6, 2); ctx.fill();
    } else {
      // rear window + tail lights
      ctx.fillStyle = glass;
      roundRect(ctx, x - W / 2 + 8, base - H + 4, W - 16, H * 0.24, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = car.braking ? '#ff4b3a' : '#a8322b';
      roundRect(ctx, x - W / 2 + 4, base - 13, 10, 7, 2); ctx.fill();
      roundRect(ctx, x + W / 2 - 14, base - 13, 10, 7, 2); ctx.fill();
      if (car.braking) { ctx.fillStyle = 'rgba(255,70,50,0.3)'; ctx.beginPath(); ctx.arc(x, base - 9, 20, 0, Math.PI * 2); ctx.fill(); }
    }
    if (kind === 'police') {
      const flash = Math.floor(t * 7) % 2 === 0;
      ctx.fillStyle = flash ? '#ff3b30' : '#3f7bff';
      roundRect(ctx, x - 12, base - H - 8, 24, 7, 3); ctx.fill(); ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();
      if (lights) lights.push({ x, y: base - H - 4, r: 120, rgb: flash ? '255,60,50' : '70,120,255', a: 0.5, base: 0.1 });
    }
    if (kind === 'criminal') { ctx.fillStyle = '#3a1420'; ctx.fillRect(x - W / 2 + 4, base - H * 0.55, W - 8, 5); }
    if (lights && dir > 0) lights.push({ x, y: base + 26, r: 100, rgb: '255,238,190', a: 0.3, base: 0.05 });
    else if (lights && dir < 0) lights.push({ x, y: base + 20, r: 60, rgb: '255,120,90', a: car.braking ? 0.36 : 0.16, base: 0.05 });
  }
  ctx.restore();
}


// ------------------------------------------------------------------ interiors
// Drawn in a separate coordinate space (the interior's own floor plan) rather than the town map.
const INTERIOR_THEMES = {
  home:     { wall: '#6b5038', floor: '#c99b65', floor2: '#d8b17d', trim: '#4d3826', style: 'wood' },
  mansion:  { wall: '#5a5648', floor: '#d8c193', floor2: '#e6d3aa', trim: '#3c382f', style: 'wood' },
  castle:   { wall: '#4b4a52', floor: '#a8a29c', floor2: '#bab4ad', trim: '#2f2e35', style: 'stone' },
  store:    { wall: '#4f7a58', floor: '#e6e2d2', floor2: '#d6d8c7', trim: '#33523a', style: 'tile' },
  food:     { wall: '#8f3b32', floor: '#e4cba4', floor2: '#d6b888', trim: '#5e251f', style: 'check' },
  bar:      { wall: '#3e2f4a', floor: '#6d4b3a', floor2: '#7d5845', trim: '#261c2f', style: 'wood' },
  gym:      { wall: '#6e3b35', floor: '#b9a891', floor2: '#a8977f', trim: '#47231f', style: 'rubber' },
  uni:      { wall: '#3d4f73', floor: '#d9d0b8', floor2: '#c8bea4', trim: '#26344f', style: 'wood' },
  office:   { wall: '#4a5563', floor: '#c9cdd0', floor2: '#b8bec2', trim: '#2e3742', style: 'tile' },
  bank:     { wall: '#5b5b52', floor: '#ddd8c8', floor2: '#cec8b5', trim: '#38382f', style: 'marble' },
  casino:   { wall: '#4a2338', floor: '#5f2c46', floor2: '#6e3450', trim: '#2c1321', style: 'carpet' },
  police:   { wall: '#3b4d63', floor: '#c2c7c7', floor2: '#b2b8b8', trim: '#263340', style: 'tile' },
  pawn:     { wall: '#5a4a35', floor: '#bfa77f', floor2: '#b0966d', trim: '#382d1f', style: 'wood' },
  cars:     { wall: '#455a6b', floor: '#cfd4d6', floor2: '#bfc5c7', trim: '#2a3944', style: 'marble' },
  furniture:{ wall: '#7a4a5b', floor: '#dec9b4', floor2: '#d1b89f', trim: '#4c2a37', style: 'wood' },
  cityhall: { wall: '#6d6656', floor: '#ddd6c2', floor2: '#cfc7b0', trim: '#443f33', style: 'marble' },
  depot:    { wall: '#445562', floor: '#c5c1b4', floor2: '#b4b0a2', trim: '#29343c', style: 'tile' },
  shady:    { wall: '#31353a', floor: '#59544d', floor2: '#4b4741', trim: '#1b1d21', style: 'stone' },
  fightpit: { wall: '#4f3a2c', floor: '#a2815c', floor2: '#94744f', trim: '#2f2118', style: 'wood' },
  letwig:   { wall: '#4f3f4a', floor: '#d9cdb8', floor2: '#c9bba2', trim: '#2e242c', style: 'check' },
  estates:  { wall: '#4b4a3c', floor: '#d4c9ad', floor2: '#c5b999', trim: '#2d2c22', style: 'marble' },
  downs:    { wall: '#4c5a3b', floor: '#b8b07a', floor2: '#a8a06a', trim: '#2c3520', style: 'grass' },
  build:    { wall: '#565045', floor: '#b9ad97', floor2: '#a99e88', trim: '#312d26', style: 'rubber' },
  lodge:    { wall: '#54402c', floor: '#b98a58', floor2: '#c99a66', trim: '#33261a', style: 'wood' },
};
const CLERK_ACCENT = {
  store: '#3f9d5a', food: '#d94b3f', bar: '#c94f86', gym: '#c4453c', uni: '#5a7fd6', office: '#4f7f9c',
  bank: '#34558f', casino: '#9c4fc4', police: '#2f4f8f', pawn: '#b8862f', cars: '#b5643a', furniture: '#c9738f',
  cityhall: '#6d6a58', depot: '#3f6fa3', shady: '#4b4650', fightpit: '#9c5a2e', letwig: '#b8862f',
  estates: '#8a7c54', downs: '#6b7a3f', build: '#b5643a', apartment: '#5b7fa6', lodge: '#5f8a4f',
};

function drawFloorPattern(ctx, room, th, theme) {
  ctx.save();
  ctx.beginPath(); ctx.rect(room.x, room.y, room.w, room.h); ctx.clip();
  ctx.fillStyle = room.main ? th.floor : th.floor2;
  ctx.fillRect(room.x, room.y, room.w, room.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1.5;
  if (th.style === 'wood') {
    for (let y = room.y + 18; y < room.y + room.h; y += 22) { ctx.beginPath(); ctx.moveTo(room.x, y); ctx.lineTo(room.x + room.w, y); ctx.stroke(); }
    for (let x = room.x; x < room.x + room.w; x += 96) { ctx.beginPath(); ctx.moveTo(x, room.y); ctx.lineTo(x, room.y + room.h); ctx.stroke(); }
  } else if (th.style === 'tile' || th.style === 'check') {
    const sz = th.style === 'check' ? 38 : 44;
    for (let y = room.y, j = 0; y < room.y + room.h; y += sz, j++) {
      for (let x = room.x + (j % 2 ? sz / 2 : 0); x < room.x + room.w; x += sz) {
        ctx.fillStyle = ((Math.floor((x - room.x) / sz) + j) % 2 === 0) ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.05)';
        ctx.fillRect(x, y, sz, sz);
      }
    }
  } else if (th.style === 'marble') {
    ctx.strokeStyle = 'rgba(70,60,45,0.1)';
    for (let x = room.x; x < room.x + room.w; x += 72) { ctx.beginPath(); ctx.moveTo(x, room.y); ctx.lineTo(x, room.y + room.h); ctx.stroke(); }
    for (let y = room.y; y < room.y + room.h; y += 72) { ctx.beginPath(); ctx.moveTo(room.x, y); ctx.lineTo(room.x + room.w, y); ctx.stroke(); }
  } else if (th.style === 'carpet') {
    ctx.fillStyle = 'rgba(255,215,120,0.07)';
    for (let y = room.y + 24; y < room.y + room.h; y += 58) {
      for (let x = room.x + 24; x < room.x + room.w; x += 58) {
        ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 12, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 12, y); ctx.closePath(); ctx.fill();
      }
    }
  } else if (th.style === 'stone') {
    ctx.strokeStyle = 'rgba(0,0,0,0.13)';
    for (let y = room.y, j = 0; y < room.y + room.h; y += 46, j++) {
      ctx.beginPath(); ctx.moveTo(room.x, y); ctx.lineTo(room.x + room.w, y); ctx.stroke();
      for (let x = room.x + (j % 2 ? 30 : 0); x < room.x + room.w; x += 68) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 46); ctx.stroke(); }
    }
  } else if (th.style === 'rubber') {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let y = room.y; y < room.y + room.h; y += 48) for (let x = room.x; x < room.x + room.w; x += 48) {
      if ((Math.floor((x - room.x) / 48) + Math.floor((y - room.y) / 48)) % 2) ctx.fillRect(x, y, 48, 48);
    }
  } else if (th.style === 'grass') {
    ctx.strokeStyle = 'rgba(50,90,40,0.2)';
    for (let y = room.y + 12; y < room.y + room.h; y += 26) { ctx.beginPath(); ctx.moveTo(room.x, y); ctx.lineTo(room.x + room.w, y); ctx.stroke(); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
  ctx.strokeRect(room.x, room.y, room.w, room.h);
}

function drawLockedRoom(ctx, room, th, t) {
  ctx.save();
  ctx.beginPath(); ctx.rect(room.x, room.y, room.w, room.h); ctx.clip();
  ctx.fillStyle = 'rgba(12,12,20,0.62)'; ctx.fillRect(room.x, room.y, room.w, room.h);
  // shadow stripes
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 10;
  for (let x = room.x - room.h; x < room.x + room.w; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, room.y + room.h); ctx.lineTo(x + room.h, room.y); ctx.stroke();
  }
  ctx.restore();
  // wall along the boundary facing the open room
  const dx = room.x, dy = Math.round(room.y + room.h / 2);
  ctx.fillStyle = th.wall; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3;
  ctx.fillRect(dx - 7, room.y, 14, room.h);
  ctx.strokeRect(dx - 7, room.y, 14, room.h);
  // locked door set into that wall
  ctx.fillStyle = '#5a3d28';
  roundRect(ctx, dx - 13, dy - 26, 26, 52, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath(); ctx.arc(dx + 5, dy, 3.5, 0, Math.PI * 2); ctx.fill();
  // padlock
  const bob = Math.sin(t * 2.2 + room.x) * 2;
  ctx.fillStyle = '#ffd96b'; ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
  roundRect(ctx, dx - 13, dy - 54 + bob, 26, 22, 5); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(dx, dy - 55 + bob, 8, Math.PI, 0); ctx.lineWidth = 4; ctx.strokeStyle = '#1c1b22'; ctx.stroke();
  // room name + requirement in the middle
  const cx = room.x + room.w / 2, cy = room.y + room.h / 2;
  ctx.fillStyle = '#f6efdc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 17px "Trebuchet MS", sans-serif';
  ctx.fillText('🔒 ' + room.name, cx, cy - 14);
  ctx.font = '700 12.5px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd98f';
  const words = String(room.need || '').split(' ');
  const lines = []; let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > 26) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
  if (line.trim()) lines.push(line.trim());
  lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, cx, cy + 8 + i * 16));
}

function drawInteriorObject(ctx, o, env) {
  const { t, state, th } = env;
  const x = o.x, y = o.y, w = o.w, h = o.h, cx = o.cx, cy = o.cy;
  const outline = '#1c1b22';
  ctx.save();
  ctx.strokeStyle = outline; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // soft shadow under freestanding objects
  if (!['rug', 'exit', 'art', 'board', 'sign', 'menu', 'bars'].includes(o.kind)) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(cx, y + h - 2, w * 0.48, Math.max(5, h * 0.14), 0, 0, Math.PI * 2); ctx.fill();
  }
  switch (o.kind) {
    case 'rug':
      ctx.fillStyle = '#9c3f4c'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
      ctx.strokeStyle = '#e8cf9a'; ctx.lineWidth = 4; ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
      ctx.fillStyle = 'rgba(232,207,154,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.22, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8cf9a';
      for (let i = x + 8; i < x + w - 6; i += 14) { ctx.fillRect(i, y - 4, 6, 6); ctx.fillRect(i, y + h - 2, 6, 6); }
      break;
    case 'exit':
      ctx.fillStyle = '#c9b78c'; roundRect(ctx, x, y, w, h, 6); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#2f2b22'; ctx.font = '900 12px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('EXIT', cx, cy);
      break;
    case 'bed':
      ctx.fillStyle = '#6b4b33'; roundRect(ctx, x, y, w, h, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3ead8'; roundRect(ctx, x + 6, y + 8, w - 12, h - 18, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d95757'; roundRect(ctx, x + 6, y + h * 0.45, w - 12, h * 0.5 - 4, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; roundRect(ctx, x + 10, y + 12, w * 0.36, h * 0.28, 5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + w * 0.55, y + h * 0.45); ctx.lineTo(x + w * 0.55, y + h - 6); ctx.stroke();
      break;
    case 'kitchen':
      ctx.fillStyle = '#8a6a4b'; roundRect(ctx, x, y, w, h, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8e0cc'; roundRect(ctx, x, y, w, 12, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9fb6bd'; roundRect(ctx, x + 12, y + 4, 34, 7, 3); ctx.fill();
      ctx.fillStyle = '#4a4a52'; roundRect(ctx, x + w - 42, y - 12, 24, 22, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w - 30, y - 12); ctx.lineTo(x + w - 30, y - 20); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w - 48, y + 14, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'desk':
      ctx.fillStyle = '#7a5a3c'; roundRect(ctx, x, y + 6, w, h - 6, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9a7650'; roundRect(ctx, x + 4, y, w - 8, 12, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4eeda'; ctx.save(); ctx.translate(x + 20, y + 4); ctx.rotate(-0.12); ctx.fillRect(0, 0, 28, 18); ctx.restore();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.5; ctx.save(); ctx.translate(x + 20, y + 4); ctx.rotate(-0.12); ctx.strokeRect(0, 0, 28, 18); ctx.restore();
      ctx.fillStyle = '#3d3a36'; ctx.fillRect(x + w - 30, y - 8, 18, 5);
      ctx.beginPath(); ctx.moveTo(x + w - 21, y - 8); ctx.lineTo(x + w - 21, y + 2); ctx.stroke();
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x + w - 21, y + 2, 7, 0, Math.PI * 2); ctx.fill();
      break;
    case 'counter': case 'teller': case 'cage': case 'bar': {
      const acc = CLERK_ACCENT[env.kind] || '#5b7fa6';
      const stickX = cx, stickY = y - 4;
      drawStick(ctx, stickX, stickY, { color: '#1c1b22', accent: acc, phase: t * 0.8 + cx, facing: state.ix < stickX ? -1 : 1, hat: env.kind === 'bank' || env.kind === 'office' ? 'hair' : null, scale: 0.95, shadow: false });
      const top = o.kind === 'bar' ? '#5a3a2a' : o.kind === 'cage' ? '#3a2a3f' : '#8a6a4b';
      ctx.fillStyle = top; roundRect(ctx, x, y, w, h, 6); ctx.fill(); ctx.stroke();
      if (o.kind === 'bar') {
        ctx.fillStyle = '#3a2a2a'; ctx.fillRect(x + 6, y - 26, w - 12, 26); ctx.strokeRect(x + 6, y - 26, w - 12, 26);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = ['#4f8f5c', '#b8862f', '#5a7fd6', '#c4453c', '#9c4fc4', '#d9c15a'][i];
          ctx.fillRect(x + 18 + i * 34, y - 22, 8, 16);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, x + 6, y + 4, w - 12, 10, 4); ctx.fill();
      } else if (o.kind === 'cage') {
        ctx.fillStyle = '#2a1d30'; for (let i = 12; i < w - 8; i += 18) ctx.fillRect(x + i, y - 24, 4, 24);
        ctx.fillStyle = '#e8c15a'; ctx.font = '900 10px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CAGE', cx, y + 22);
      } else if (o.kind === 'teller') {
        ctx.fillStyle = 'rgba(200,230,240,0.45)'; ctx.fillRect(x + 10, y - 22, w - 20, 22); ctx.strokeRect(x + 10, y - 22, w - 20, 22);
        ctx.fillStyle = '#e8c15a'; ctx.fillRect(x + w / 2 - 14, y + 10, 28, 16);
      } else {
        ctx.fillStyle = '#e4d3b0'; roundRect(ctx, x + w - 56, y + 10, 32, 22, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6d5840'; for (let i = 0; i < 3; i++) ctx.fillRect(x + w - 50 + i * 8, y + 15, 5, 5);
      }
      break;
    }
    case 'shelf': case 'bookshelf': {
      ctx.fillStyle = '#6e4c32'; roundRect(ctx, x, y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9c9a6'; ctx.fillRect(x + 5, y + 5, w - 10, h - 10); ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      for (let row = 0; row < 2; row++) {
        const by = y + 8 + row * ((h - 12) / 2);
        for (let i = 0; i < Math.floor((w - 16) / 10); i++) {
          ctx.fillStyle = ['#c4453c', '#3f6fa3', '#4f8f5c', '#d9a23f', '#8a5a9c', '#e8dcc0'][(i + row * 3 + Math.round(x)) % 6];
          ctx.fillRect(x + 9 + i * 9, by + (i % 3) * 2, 6, (h - 16) / 2 - (i % 3) * 2);
        }
      }
      break;
    }
    case 'crate':
      ctx.fillStyle = '#b5874f'; roundRect(ctx, x, y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#7b5a33'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + w - 4, y + h - 4); ctx.moveTo(x + w - 4, y + 4); ctx.lineTo(x + 4, y + h - 4); ctx.stroke();
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + w * 0.3, y + h * 0.2, w * 0.4, 8);
      break;
    case 'weights':
      ctx.fillStyle = '#4a4a52'; roundRect(ctx, x, y + h - 14, w, 10, 3); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#2f2f36'; roundRect(ctx, x + 10 + i * 22, y + 6, 16, 22, 5); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#9a958f'; ctx.fillRect(x + 4, y + 16, w - 8, 4);
      break;
    case 'homegym':
      ctx.fillStyle = '#3b3b44'; roundRect(ctx, x + 8, y + 26, w - 16, 14, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6483b'; roundRect(ctx, x + 14, y + 22, w - 28, 8, 3); ctx.fill();
      ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 12, y + 10); ctx.lineTo(x + w - 12, y + 10); ctx.stroke();
      ctx.fillStyle = '#2a2a30'; roundRect(ctx, x, y + 2, 14, 18, 3); ctx.fill(); roundRect(ctx, x + w - 14, y + 2, 14, 18, 3); ctx.fill();
      ctx.fillStyle = '#8f8a80'; ctx.fillRect(x + w * 0.3, y + 36, 8, h - 36);
      break;
    case 'tv': {
      ctx.fillStyle = '#3a2a20'; roundRect(ctx, x + 10, y + h - 16, w - 20, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a4038'; roundRect(ctx, x + w / 2 - 8, y + h - 24, 16, 12, 2); ctx.fill();
      ctx.fillStyle = '#181a22'; roundRect(ctx, x, y, w, h - 20, 7); ctx.fill(); ctx.stroke();
      const glow = 0.55 + Math.sin(t * 1.3) * 0.15;
      const g = ctx.createLinearGradient(x, y, x + w, y + h - 20);
      g.addColorStop(0, `rgba(90,170,210,${glow})`); g.addColorStop(1, `rgba(220,150,90,${glow})`);
      ctx.fillStyle = g; roundRect(ctx, x + 6, y + 6, w - 12, h - 32, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(x + w * 0.35, y + (h - 20) * 0.42, 12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'beanbag':
      ctx.fillStyle = '#c45a74'; ctx.beginPath(); ctx.ellipse(cx, cy + 6, w * 0.48, h * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.ellipse(cx - w * 0.12, cy - 2, w * 0.2, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'hottub': {
      ctx.fillStyle = '#8a6544'; roundRect(ctx, x, y, w, h, Math.min(w, h) * 0.3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4f97b5'; roundRect(ctx, x + 9, y + 8, w - 18, h - 18, Math.min(w, h) * 0.24); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(230,250,255,0.65)'; ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        const ox = Math.sin(t * 1.4 + i * 2) * 8;
        ctx.beginPath(); ctx.moveTo(x + 24 + ox, cy + i * 10 - 4);
        ctx.quadraticCurveTo(cx, cy + i * 10 - 12 + Math.sin(t * 2 + i), x + w - 24 + ox, cy + i * 10 - 4); ctx.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const sy = y - 18 - ((t * 18 + i * 24) % 48);
        ctx.strokeStyle = `rgba(255,255,255,${0.4 * (1 - ((t * 18 + i * 24) % 48) / 48)})`; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x + 26 + i * 38, sy, 8, Math.PI * 0.3, Math.PI * 1.7); ctx.stroke();
      }
      break;
    }
    case 'goldtoilet':
      ctx.fillStyle = '#e2b431'; ctx.strokeStyle = '#6d4e08';
      roundRect(ctx, x + 8, y + h - 24, w - 16, 20, 6); ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke();
      roundRect(ctx, x + 10, y + 26, w - 20, 26, 10); ctx.fill(); ctx.stroke();
      roundRect(ctx, x + 14, y, w - 28, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let i = 0; i < 3; i++) {
        const a = t * 1.5 + i * 2.1;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * w * 0.35, cy + Math.sin(a) * 12, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x + w / 2, y - 8 - Math.sin(t * 2) * 2, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'piano':
      ctx.fillStyle = '#1d1c22'; ctx.beginPath();
      ctx.moveTo(x + 8, y + h - 10); ctx.lineTo(x + 14, y + 14); ctx.lineTo(x + w * 0.72, y + 4); ctx.quadraticCurveTo(x + w, y + 8, x + w - 10, y + 34); ctx.lineTo(x + w - 12, y + h - 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2eee2'; roundRect(ctx, x + 14, y + h - 22, w * 0.68, 9, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1d1c22'; for (let i = 0; i < 8; i++) ctx.fillRect(x + 22 + i * 11, y + h - 22, 4, 6);
      ctx.fillStyle = '#3a3945'; ctx.fillRect(x + 22, y + h - 12, 8, 12); ctx.fillRect(x + w - 28, y + h - 12, 8, 12);
      break;
    case 'art':
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + w / 2 - 3, y + h - 20, 6, 20);
      ctx.fillStyle = '#c79a3c'; roundRect(ctx, x, y, w, h - 12, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(x + 6, y + 6, w - 12, h - 24); ctx.strokeRect(x + 6, y + 6, w - 12, h - 24);
      ctx.fillStyle = '#d6483b'; ctx.beginPath(); ctx.arc(x + w * 0.36, y + h * 0.4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3f6fa3'; ctx.fillRect(x + w * 0.52, y + h * 0.3, w * 0.24, h * 0.32);
      ctx.fillStyle = '#4f8f5c'; ctx.beginPath(); ctx.moveTo(x + 12, y + h * 0.66); ctx.lineTo(x + w * 0.48, y + h * 0.4); ctx.lineTo(x + w * 0.6, y + h * 0.66); ctx.closePath(); ctx.fill();
      break;
    case 'plant':
      ctx.fillStyle = '#9c5a3a'; roundRect(ctx, cx - 13, y + h - 20, 26, 20, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#2f6b3c'; ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(cx, y + h - 18);
        ctx.quadraticCurveTo(cx + i * 11, cy - 4 + Math.sin(t * 1.5 + i) * 2, cx + i * 16, y + 4); ctx.stroke();
      }
      break;
    case 'chair':
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + 6, y + h); ctx.lineTo(x + 12, cy - 4); ctx.lineTo(x + w - 10, cy - 4); ctx.lineTo(x + w - 6, y + h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 12, cy - 4); ctx.lineTo(x + 14, y + 4); ctx.lineTo(x + w - 12, y + 4); ctx.stroke();
      ctx.fillStyle = '#d6b98c'; roundRect(ctx, x + 10, cy - 6, w - 20, 8, 3); ctx.fill();
      break;
    case 'couch':
      ctx.fillStyle = '#6f7fa6'; roundRect(ctx, x, y + 10, w, h - 10, 10); ctx.fill(); ctx.stroke();
      roundRect(ctx, x + 6, y, w - 12, h * 0.55, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a99c0'; roundRect(ctx, x + 12, y + 8, (w - 30) / 2, h * 0.4, 5); ctx.fill(); ctx.stroke();
      roundRect(ctx, x + 18 + (w - 30) / 2, y + 8, (w - 30) / 2, h * 0.4, 5); ctx.fill(); ctx.stroke();
      break;
    case 'lamp':
      ctx.fillStyle = '#3a3740'; ctx.fillRect(cx - 3, y + 18, 6, h - 24); ctx.beginPath(); ctx.ellipse(cx, y + h - 4, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe29a'; ctx.beginPath(); ctx.moveTo(cx - 16, y + 22); ctx.lineTo(cx - 10, y + 2); ctx.lineTo(cx + 10, y + 2); ctx.lineTo(cx + 16, y + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'pool':
      ctx.fillStyle = '#6b4a30'; roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3c7d58'; roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 10, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d6483b'; ctx.beginPath(); ctx.arc(cx - 12, cy + 6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + w * 0.7, cy); ctx.lineTo(cx + 30, cy - 10); ctx.stroke();
      break;
    case 'jukebox':
      ctx.fillStyle = '#8f3b32'; roundRect(ctx, x, y, w, h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd96b'; roundRect(ctx, x + 6, y + 6, w - 12, 14, 6); ctx.fill();
      ctx.fillStyle = '#2f6fa3'; roundRect(ctx, x + 8, y + 26, w - 16, h - 40, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6efdc'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 12 + i * 7, y + 30, 4, h - 48);
      break;
    case 'slot':
      ctx.fillStyle = '#b8862f'; roundRect(ctx, x, y, w, h, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6efdc'; roundRect(ctx, x + 6, y + 8, w - 12, 18, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d6483b'; ctx.font = '900 12px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const syms = ['7', '★', '♦']; ctx.fillText(syms[Math.floor(t * 3 + x) % 3], cx, y + 18);
      ctx.fillStyle = '#ffd96b'; ctx.beginPath(); ctx.arc(cx, y + 4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a4a52'; ctx.fillRect(x + w - 10, y + 30, 5, 10);
      break;
    case 'cards':
      ctx.fillStyle = '#6b4a30'; roundRect(ctx, x, y, w, h, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2f7a52'; roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(cx - 14, cy - 6); ctx.rotate(-0.2); ctx.fillRect(-8, -10, 16, 22); ctx.restore();
      ctx.save(); ctx.translate(cx + 12, cy + 4); ctx.rotate(0.18); ctx.fillRect(-8, -10, 16, 22); ctx.restore();
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.arc(cx + 2, y + 18, 6, 0, Math.PI * 2); ctx.fill();
      break;
    case 'car':
      ctx.fillStyle = '#d6483b'; roundRect(ctx, x + 12, y + 14, w - 24, h - 24, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8f2c25'; roundRect(ctx, x + 30, y + 2, w - 64, h * 0.5, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bfe0ee'; roundRect(ctx, x + 38, y + 8, w - 80, h * 0.36, 5); ctx.fill();
      ctx.fillStyle = '#17161c';
      for (const wx of [x + 34, x + w - 34]) { ctx.beginPath(); ctx.arc(wx, y + h - 10, 11, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'sign':
      ctx.fillStyle = '#3d3a36'; ctx.fillRect(cx - 3, y + 14, 6, h - 14);
      ctx.fillStyle = '#2f6fa3'; roundRect(ctx, x, y, w, 34, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '900 11px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DEALS', cx, y + 17);
      break;
    case 'menu':
      ctx.fillStyle = '#6b4a30'; roundRect(ctx, x, y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#29332e'; ctx.fillRect(x + 5, y + 5, w - 10, h - 10); ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      ctx.strokeStyle = '#f3ead8'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 4; i++) { const ly = y + 14 + i * 8; ctx.moveTo(x + 12, ly); ctx.lineTo(x + w - 14 - (i % 2) * 16, ly); }
      ctx.stroke();
      break;
    case 'board':
      ctx.fillStyle = '#6b4a30'; roundRect(ctx, x, y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b18a5c'; ctx.fillRect(x + 5, y + 5, w - 10, h - 10); ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      ctx.fillStyle = '#fff8d8'; ctx.fillRect(x + 12, y + 11, 22, 18); ctx.fillRect(x + 44, y + 15, 24, 14); ctx.fillStyle = '#ffb3a8'; ctx.fillRect(x + 62, y + 10, 16, 12);
      ctx.fillStyle = '#d6483b'; ctx.beginPath(); ctx.arc(x + 23, y + 11, 2.5, 0, Math.PI * 2); ctx.arc(x + 56, y + 15, 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bars':
      ctx.fillStyle = '#2a2a30'; ctx.fillRect(x, y, w, 6); ctx.fillRect(x, y + h - 6, w, 6);
      for (let i = 8; i < w - 4; i += 13) { ctx.fillStyle = '#55545e'; ctx.fillRect(x + i, y, 5, h); ctx.strokeRect(x + i, y, 5, h); }
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y + 6, w, 10);
      break;
    case 'copier':
      ctx.fillStyle = '#c9ccd0'; roundRect(ctx, x, y + 8, w, h - 8, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9aa0a6'; roundRect(ctx, x + 6, y, w - 12, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#29332e'; ctx.fillRect(x + 10, y + 20, 22, 10);
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(x + 8, y + h - 8, w - 16, 5);
      break;
    case 'table':
      ctx.fillStyle = '#8a6544'; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.42, h * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f3ead8'; ctx.fillRect(cx - 8, cy - 5, 16, 10); ctx.strokeRect(cx - 8, cy - 5, 16, 10);
      ctx.fillStyle = '#c4453c'; ctx.beginPath(); ctx.arc(cx + 2, cy, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4030'; ctx.fillRect(x + 6, cy - 4, 18, 6); ctx.fillRect(x + w - 24, cy - 4, 18, 6);
      break;
    case 'punchbag':
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + 14); ctx.stroke();
      ctx.fillStyle = '#8f3b32'; roundRect(ctx, cx - 13, y + 12, 26, h - 18, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(cx - 13, cy, 26, 4);
      break;
    case 'ladder':
      ctx.strokeStyle = '#b5874f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + 8, y + h); ctx.lineTo(x + 16, y); ctx.moveTo(x + w - 8, y + h); ctx.lineTo(x + w - 16, y); ctx.stroke();
      ctx.lineWidth = 4; for (let i = 1; i < 5; i++) { const yy = y + (h * i) / 5; ctx.beginPath(); ctx.moveTo(x + 12, yy); ctx.lineTo(x + w - 12, yy); ctx.stroke(); }
      break;
    case 'case':
      ctx.fillStyle = '#8a6544'; roundRect(ctx, x, y + h - 18, w, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(200,230,240,0.55)'; roundRect(ctx, x + 4, y, w - 8, h - 16, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.arc(cx - 12, y + h - 28, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c4453c'; ctx.fillRect(cx + 6, y + h - 38, 12, 14);
      break;
    case 'cat': {
      ctx.fillStyle = '#2f2d35'; ctx.beginPath(); ctx.ellipse(cx, y + h - 10, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 8, y + 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 3, y + 3); ctx.lineTo(cx + 4, y - 4); ctx.lineTo(cx + 9, y + 2); ctx.fill();
      ctx.strokeStyle = '#2f2d35'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 12, y + h - 10);
      ctx.quadraticCurveTo(cx - 26, y + h - 16 + Math.sin(t * 2.5) * 8, cx - 22, y + h - 28 + Math.sin(t * 2.5) * 6); ctx.stroke();
      ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(cx + 10, y + 7, 1.8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'ropes':
      ctx.strokeStyle = '#c4453c'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + 14 + i * 14); ctx.lineTo(x + w, y + 14 + i * 14); ctx.stroke(); }
      ctx.fillStyle = '#3d3a36'; ctx.fillRect(x - 4, y, 8, h); ctx.fillRect(x + w - 4, y, 8, h);
      break;
    case 'stage':
      ctx.fillStyle = '#5a3a2a'; roundRect(ctx, x, y + h - 20, w, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8f2c25'; ctx.fillRect(x + 8, y, w - 16, 26); ctx.strokeRect(x + 8, y, w - 16, 26);
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 8, y + h - 20); ctx.lineTo(cx + 2, y + 10); ctx.stroke();
      ctx.fillStyle = '#9a958f'; ctx.beginPath(); ctx.arc(cx + 4, y + 6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'keg':
      ctx.fillStyle = '#8a6544'; roundRect(ctx, x + 4, y + 2, w - 8, h - 4, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a4030'; ctx.fillRect(x + 4, y + 12, w - 8, 5); ctx.fillRect(x + 4, y + h - 16, w - 8, 5);
      ctx.fillStyle = '#c9a26b'; ctx.beginPath(); ctx.arc(cx, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'podium':
      ctx.fillStyle = '#7a5a3c'; ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w - 10, y); ctx.lineTo(x + w - 16, y + h); ctx.lineTo(x + 16, y + h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.arc(cx, y + 12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, y - 18); ctx.lineTo(cx, y + 4); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, y - 22, 5, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'safe':
      ctx.fillStyle = '#6b7078'; roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#4a4f56'; roundRect(ctx, x + 12, y + 12, w - 24, h - 24, 4); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16); ctx.stroke();
      break;
    case 'trophy':
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(cx - 12, y + h - 12, 24, 12);
      ctx.fillStyle = '#e8c15a'; ctx.beginPath(); ctx.moveTo(cx - 12, y); ctx.lineTo(cx + 12, y); ctx.quadraticCurveTo(cx + 12, y + 22, cx, y + 26); ctx.quadraticCurveTo(cx - 12, y + 22, cx - 12, y); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e8c15a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx - 14, y + 8, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(cx + 14, y + 8, 7, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      break;
    case 'dogbed':
      ctx.fillStyle = '#8f5a3f'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, w * 0.46, h * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9b98c'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, w * 0.32, h * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b08a5c'; ctx.beginPath(); ctx.arc(cx + 8, cy - 2, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    case 'bench':
      ctx.fillStyle = '#8a6544'; roundRect(ctx, x, y + 12, w, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(x + 10, y + 22, 8, h - 22); ctx.fillRect(x + w - 18, y + 22, 8, h - 22);
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x, y + 2, w, 8);
      break;
    case 'fireplace': {
      // stone chimney breast with a live fire and a mantel of keepsakes
      ctx.fillStyle = '#8c8578'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.6;
      for (let yy = y + 14; yy < y + h; yy += 14) { ctx.beginPath(); ctx.moveTo(x + 2, yy); ctx.lineTo(x + w - 2, yy); ctx.stroke(); }
      ctx.strokeStyle = outline; ctx.lineWidth = 3;
      ctx.fillStyle = '#2a211c'; ctx.beginPath(); ctx.moveTo(cx - w * 0.3, y + h - 4); ctx.lineTo(cx - w * 0.26, y + 22); ctx.quadraticCurveTo(cx, y + 8, cx + w * 0.26, y + 22); ctx.lineTo(cx + w * 0.3, y + h - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 16, y + h - 8); ctx.lineTo(cx + 14, y + h - 16); ctx.moveTo(cx - 14, y + h - 16); ctx.lineTo(cx + 16, y + h - 8); ctx.stroke();
      for (const [hh, ww, col, ph] of [[28, 12, '#e85a2a', 0], [20, 9, '#ffa33a', 1.1], [12, 6, '#ffe27a', 2.2]]) {
        const wob = Math.sin(t * 8 + ph) * 2;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - ww, y + h - 12);
        ctx.quadraticCurveTo(cx - ww * 0.6, y + h - 12 - hh * 0.55, cx + wob, y + h - 12 - hh);
        ctx.quadraticCurveTo(cx + ww * 0.6, y + h - 12 - hh * 0.55, cx + ww, y + h - 12); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(x - 4, y + 2, w + 8, 8);
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + w - 16, y - 2, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    }
    default:
      ctx.fillStyle = '#8a6544'; roundRect(ctx, x, y, w, h, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f6efdc'; ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawInteriorView(ctx, state, view, W, H, dpr) {
  const it = view.interior;
  const t = view.time;
  const th = INTERIOR_THEMES[it.theme] || INTERIOR_THEMES.home;
  // camera: center if the interior fits, otherwise follow the player
  let camX, camY;
  if (W >= it.w) camX = (it.w - W) / 2;
  else camX = clamp(state.ix - W / 2, 0, it.w - W);
  if (H >= it.h) camY = (it.h - H) / 2;
  else camY = clamp(state.iy - H / 2, 0, it.h - H);
  camX = Math.round(camX); camY = Math.round(camY);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#15141a';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // paper sheet shadow + wall base
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 8, 12, it.w, it.h, 16); ctx.fill();
  ctx.fillStyle = th.wall;
  roundRect(ctx, 0, 0, it.w, it.h, 14); ctx.fill();
  ctx.save();
  ctx.beginPath(); roundRect(ctx, 0, 0, it.w, it.h, 14); ctx.clip();

  // room floors + flat rugs
  for (const room of it.rooms) drawFloorPattern(ctx, room, th, it.theme);
  for (const o of it.objects) {
    if (o.kind !== 'rug') continue;
    const room = it.rooms.find(r => r.id === o.room);
    if (room && room.locked) continue;
    drawInteriorObject(ctx, o, { t, state, th, kind: it.kind });
  }

  // room name tags + open threshold arches
  for (const room of it.rooms) {
    if (room.main || room.locked) continue;
    // open doorway posts on the boundary facing the main floor
    const dy = room.y + room.h / 2;
    ctx.strokeStyle = th.trim; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(room.x, dy - 48); ctx.lineTo(room.x, dy - 16); ctx.moveTo(room.x, dy + 16); ctx.lineTo(room.x, dy + 48); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(room.x - 6, dy - 48, 12, 96);
  }
  for (const room of it.rooms) {
    if (room.locked) continue;
    ctx.font = '800 12.5px "Trebuchet MS", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const label = room.name;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = room.locked ? 'rgba(20,20,28,0.55)' : 'rgba(30,25,20,0.45)';
    roundRect(ctx, room.x + 12, room.y + 10, tw, 20, 10); ctx.fill();
    ctx.fillStyle = '#f6efdc';
    ctx.fillText(label, room.x + 20, room.y + 21);
  }

  // perimeter inner trim / wall texture
  ctx.strokeStyle = th.trim; ctx.lineWidth = 6;
  ctx.strokeRect(it.wall - 3, it.wall - 3, it.w - it.wall * 2 + 6, it.h - it.wall * 2 + 6);
  ctx.strokeStyle = th.wall; ctx.lineWidth = 14;
  ctx.strokeRect(it.wall - 10, it.wall - 10, it.w - it.wall * 2 + 20, it.h - it.wall * 2 + 20);
  // windows in the top wall
  for (let wx = it.wall + 70; wx < it.w - it.wall - 80; wx += 190) {
    ctx.fillStyle = '#bfe0ee'; roundRect(ctx, wx, it.wall - 15, 74, 14, 5); ctx.fill();
    ctx.strokeStyle = th.trim; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx + 37, it.wall - 15); ctx.lineTo(wx + 37, it.wall - 1); ctx.stroke();
  }
  // front door (bottom wall) aligned with exit object
  const exitObj = it.objects.find(o => o.kind === 'exit');
  if (exitObj) {
    const dx = exitObj.cx;
    ctx.fillStyle = '#5a3d28'; roundRect(ctx, dx - 32, it.h - it.wall - 2, 64, it.wall + 2, 3); ctx.fill();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(dx + 18, it.h - 18, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bfe0ee'; ctx.fillRect(dx - 20, it.h - it.wall + 6, 40, 10);
  }

  // locked rooms on top of floor, beneath objects
  for (const room of it.rooms) if (room.locked) drawLockedRoom(ctx, room, th, t);

  // unlocked objects + player, y-sorted
  const draws = [];
  for (const o of it.objects) {
    if (o.kind === 'rug') continue;
    const room = it.rooms.find(r => r.id === o.room);
    if (room && room.locked) continue;
    draws.push({ y: o.y + o.h, fn: () => drawInteriorObject(ctx, o, { t, state, th, kind: it.kind }) });
  }
  // highlight nearest interactable — drawn after the y-sorted objects so it is not painted over
  const drawHighlight = () => {
    if (!view.highlight) return;
    const h = view.highlight;
    if (h.kind === 'locked') {
      const room = it.rooms.find(r => r.id === h.roomId);
      if (room) {
        const dx = room.x, dy = room.y + room.h / 2;
        ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.ellipse(dx, dy + 34, 30, 17, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
    } else if (h.obj) {
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.ellipse(h.obj.cx, h.obj.y + h.obj.h + 2, Math.min(h.obj.w * 0.62, 70), 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  };
  draws.push({
    y: state.iy, fn: () => {
      drawStick(ctx, state.ix, state.iy, {
        accent: '#d6483b', color: '#1c1b22', phase: view.moving ? view.walkPhase : t * 0.9,
        moving: view.moving, scale: 1.04, facing: view.facing, hat: 'hair',
      });
      ctx.font = '900 11px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe08a'; roundRect(ctx, state.ix - 18, state.iy - 72, 36, 16, 8); ctx.fill();
      ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#1c1b22'; ctx.fillText('YOU', state.ix, state.iy - 63);
    },
  });
  draws.sort((a, b) => a.y - b.y);
  for (const d of draws) d.fn();
  drawHighlight();

  // gentle warm vignette
  ctx.restore();
  ctx.strokeStyle = 'rgba(247,241,225,0.85)'; ctx.lineWidth = 5;
  roundRect(ctx, 2.5, 2.5, it.w - 5, it.h - 5, 13); ctx.stroke();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.5;
  roundRect(ctx, 0, 0, it.w, it.h, 14); ctx.stroke();
  ctx.restore();

  ctx.save();
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.max(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.92);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.3)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  return { camX, camY };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = 960; this.H = 600; this.dpr = 1;
    this.camX = 0; this.camY = 0;
  }

  // Viewport is in CSS pixels; dpr scales the backing store for crisp drawing on HiDPI screens.
  resize(w, h, dpr) {
    this.W = Math.max(320, w);
    this.H = Math.max(240, h);
    this.dpr = dpr || 1;
  }

  // view: { time (s), walkPhase, moving, facing, highlights: Set, particles }
  draw(state, view) {
    const ctx = this.ctx;
    if (view.interior) {
      const c = drawInteriorView(ctx, state, view, this.W, this.H, this.dpr);
      this.camX = c.camX; this.camY = c.camY;
      return c;
    }
    const map = MAPS[state.map];
    const th = map.theme;
    const t = view.time;
    const tod = timeOfDay(state);
    const night = nightAmount(tod);
    const dusk = duskAmount(tod);
    const W = this.W, H = this.H;

    // camera
    let camX = clamp(state.px - W / 2, 0, Math.max(0, map.worldW - W));
    let camY = clamp(state.py - H / 2, 0, Math.max(0, map.worldH - H));
    if (map.worldW < W) camX = (map.worldW - W) / 2;
    if (map.worldH < H) camY = (map.worldH - H) / 2;
    this.camX = camX; this.camY = camY;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // desk behind the map sheet
    ctx.fillStyle = th.backdrop || '#17161c';
    ctx.fillRect(0, 0, W, H);

    const vis = { x0: camX - 60, y0: camY - 60, x1: camX + W + 60, y1: camY + H + 60 };
    const inView = (x, y, pad = 60) => x > vis.x0 - pad && x < vis.x1 + pad && y > vis.y0 - pad && y < vis.y1 + pad;

    ctx.save();
    ctx.translate(-Math.round(camX), -Math.round(camY));

    // paper sheet drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, 10, 12, map.worldW, map.worldH, 14); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, map.worldW, map.worldH); ctx.clip();

    // ---- ground + districts
    ctx.fillStyle = th.ground;
    ctx.fillRect(0, 0, map.worldW, map.worldH);
    drawDistricts(ctx, map, vis, t);

    // ---- flat scenery under roads
    for (const s of map.scenery) {
      if (s.k !== 'pond' && s.k !== 'puddle' && s.k !== 'rail' && s.k !== 'dock') continue;
      if (s.pts) {
        // Cull polylines by their whole bounding box, not just the first point:
        // a long rail can start off-screen and still cross the viewport.
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [px, py] of s.pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
        if (x1 < vis.x0 - 260 || x0 > vis.x1 + 260 || y1 < vis.y0 - 260 || y0 > vis.y1 + 260) continue;
      } else if (!inView(s.x ?? s.x1, s.y ?? s.y1, 260)) continue;
      drawFlatScenery(ctx, s, th, t);
    }

    // ---- roads, crosswalks, roundabouts, bridges, lamps
    drawRoads(ctx, map, th, vis);
    const lights = [];
    drawRoundabouts(ctx, map, th, t, lights, night);
    drawBridges(ctx, map, th, vis);
    const lamps = lampsFor(map);

    // ---- buildings
    for (const b of buildingsInMap(state.map)) {
      const r = buildingRect(b);
      if (r.x + r.w < vis.x0 - 20 || r.x > vis.x1 + 20 || r.y + r.h < vis.y0 - 20 || r.y > vis.y1 + 20) continue;
      drawBuilding(ctx, b, { tod, night, hl: view.highlights && view.highlights.has(b.id), lights, t, th });
    }

    // ---- string lights strung between buildings
    for (const s of map.scenery) {
      if (s.k !== 'stringlights') continue;
      if (!inView(s.x1, s.y1, 140) && !inView(s.x2, s.y2, 140)) continue;
      drawStringLights(ctx, s, t, lights);
    }

    // ---- y-sorted upright layer: lamps, scenery, props, townsfolk, the player
    const draws = [];
    const scenEnv = { t, th, lights, night };
    for (const l of lamps) if (inView(l.x, l.y, 80)) draws.push({ y: l.y, fn: () => drawLampPost(ctx, l.x, l.y) });
    for (const br of map.bridges || []) {
      if (inView((br.x1 + br.x2) / 2, br.y, 420)) draws.push({ y: br.y - br.w / 2 - 12, fn: () => drawBridgeTowers(ctx, br, t) });
    }
    for (const s of map.scenery) {
      if (s.k === 'pond' || s.k === 'puddle' || s.k === 'rail' || s.k === 'dock' || s.k === 'stringlights') continue;
      if (!inView(s.x, s.y, 200)) continue;
      draws.push({ y: s.y, fn: () => drawSceneryItem(ctx, s, scenEnv) });
    }
    // traffic: scheduled cars, vans and patrol cars living their own lives
    if (view.cars) {
      for (const c of view.cars) {
        if (!inView(c.x, c.y, 160)) continue;
        draws.push({ y: c.y + 14, fn: () => drawDriveCar(ctx, c, t, lights) });
      }
    }
    // street props (bus stop)
    for (const p of STREET_PROPS.filter(p => p.map === state.map)) {
      draws.push({
        y: p.y, fn: () => {
          drawStreetProp(ctx, p, scenEnv);
          if (view.highlights && view.highlights.has(p.id)) {
            ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 34, 12, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
          }
        },
      });
    }
    // street NPCs
    for (const n of STREET_NPCS.filter(n => n.map === state.map)) {
      let nx = n.x, ny = n.y;
      if (n.wander) {
        const w = Math.sin(t * 0.5 + n.x) * n.wander;
        if (n.axis === 'y') ny += w; else nx += w;
      }
      if (!inView(nx, ny, 120)) continue;
      const hl = view.highlights && view.highlights.has(n.id);
      const facing = state.px < nx ? -1 : 1;
      draws.push({
        y: ny, fn: () => {
          if (n.kind === 'thug') drawStick(ctx, nx, ny, { accent: n.color, color: '#1c1b22', phase: t * 1.4 + nx, stocky: true, facing });
          else if (n.kind === 'cop') drawStick(ctx, nx, ny, { accent: n.color, color: '#1c1b22', phase: t * 1.1, cap: '#2f4f8f', facing });
          else drawStick(ctx, nx, ny, { accent: n.color, color: '#1c1b22', phase: t * 0.9, cup: true, facing });
          drawNpcLabel(ctx, nx, ny, n.name, n.kind);
          if (hl) {
            ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.ellipse(nx, ny + 3, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
          }
        },
      });
    }
    // romance NPCs standing outside their current building
    for (const id of ROMANCE_IDS) {
      const loc = npcLocation(state, id);
      if (!loc || loc === 'none') continue;
      const b = BUILDINGS.find(bb => bb.id === loc);
      if (!b || b.map !== state.map) continue;
      if (!isOpenNow(b.hours, tod)) continue;
      const d = doorApproach(b);
      const idx = ROMANCE_IDS.indexOf(id);
      const off = (idx % 2 === 0 ? -1 : 1) * (74 + Math.floor(idx / 2) * 30);
      const nx = d.x + off, ny = d.y + 6;
      const name = ROMANCE[id].name.split(' ')[0];
      const hl = view.highlights && view.highlights.has(id);
      const facing = state.px < nx ? -1 : 1;
      draws.push({
        y: ny, fn: () => {
          drawStick(ctx, nx, ny, { accent: ROMANCE_COLOR[id], color: '#1c1b22', phase: t * 1.2 + nx, hat: ROMANCE_HAT[id], facing });
          drawNpcLabel(ctx, nx, ny, name, 'romance');
          if (hl) {
            ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.ellipse(nx, ny + 3, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
          }
        },
      });
    }
    // ambient townsfolk walking their daily loops
    (map.pedestrians || []).forEach((p, idx) => {
      const pos = pedPos(p, idx, t);
      if (!inView(pos.x, pos.y, 80)) return;
      draws.push({
        y: pos.y, fn: () => {
          drawStick(ctx, pos.x, pos.y, {
            color: p.color, accent: p.accent || null, phase: pos.phase, moving: true,
            scale: 0.92, facing: pos.facing, hat: p.hat === 'cap' ? null : (p.hat || 'hair'),
            cap: p.hat === 'cap' ? shade(p.color, -25) : null,
          });
          if (p.dog) drawLittleDog(ctx, pos.x - pos.facing * 15, pos.y + 3, t, pos.facing);
        },
      });
    });
    // the player
    draws.push({
      y: state.py, fn: () => {
        drawStick(ctx, state.px, state.py, {
          accent: '#d6483b', color: '#1c1b22', phase: view.moving ? view.walkPhase : t * 0.9,
          moving: view.moving, scale: 1.06, facing: view.facing, hat: 'hair',
        });
        ctx.font = '900 11px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffe08a';
        roundRect(ctx, state.px - 18, state.py - 72, 36, 16, 8); ctx.fill();
        ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#1c1b22'; ctx.fillText('YOU', state.px, state.py - 63);
      },
    });
    draws.sort((a, b) => a.y - b.y);
    for (const d of draws) d.fn();

    // ---- particles (floating text bits, dust)
    if (view.particles) {
      for (const p of view.particles) {
        ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
        ctx.font = '900 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#1c1b22';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color || '#ffe08a';
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore(); // clip
    // paper border around the sheet
    ctx.strokeStyle = 'rgba(247,241,225,0.85)'; ctx.lineWidth = 5;
    roundRect(ctx, 2.5, 2.5, map.worldW - 5, map.worldH - 5, 12); ctx.stroke();
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    roundRect(ctx, 0, 0, map.worldW, map.worldH, 14); ctx.stroke();
    ctx.restore(); // camera

    // ---- lighting overlays (screen space)
    if (dusk > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255,120,50,${0.14 * dusk})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (night > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(14,16,44,${night})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        const lx = l.x - camX, ly = l.y - camY;
        if (lx < -160 || lx > W + 160 || ly < -160 || ly > H + 160) continue;
        drawLight(ctx, lx, ly, l.r, (l.a ?? 0.24) * night + (l.base ?? 0.1), l.rgb || '255,224,140');
      }
      for (const l of lamps) {
        const lx = l.x - camX, ly = l.y - camY;
        if (lx < -180 || lx > W + 180 || ly < -180 || ly > H + 180) continue;
        if (l.soft) drawLight(ctx, lx, ly - 48, 112, 0.24 * night + 0.08, '255,214,130');
        else drawLight(ctx, lx, ly - 48, 150, 0.42 * night + 0.22, '255,214,130');
      }
      // player lantern glow
      drawLight(ctx, state.px - camX, state.py - camY - 20, 130, 0.4 * night + 0.18, '255,232,170');
      ctx.restore();
    }
    // subtle vignette
    ctx.save();
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.max(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    return { camX, camY };
  }
}

function drawNpcLabel(ctx, x, y, name, kind) {
  ctx.font = '800 11.5px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(name).width + 12;
  ctx.fillStyle = kind === 'romance' ? '#fbd9e8' : kind === 'cop' ? '#cfe3f5' : kind === 'thug' ? '#ffcbc4' : '#fff3d6';
  roundRect(ctx, x - tw / 2, y - 66, tw, 17, 8); ctx.fill();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#1c1b22'; ctx.fillText(name, x, y - 57);
}

// Animated title-screen vignette
export function drawTitleScene(canvas, t) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  // road
  ctx.fillStyle = '#565a63';
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = '#e6d9a2';
  for (let i = 0; i < W; i += 44) ctx.fillRect((i + (t * 18) % 44), H - 24, 22, 4);
  // skyline silhouettes
  const bg = ['#c9bfa6', '#b7ac90', '#d6cbb0'];
  for (let i = 0; i < 9; i++) {
    const bw = 34 + hash(i * 3) * 30;
    const bh = 28 + hash(i * 7 + 1) * 52;
    const bx = 12 + i * 40;
    ctx.fillStyle = bg[i % 3];
    ctx.fillRect(bx, H - 46 - bh, bw, bh);
    ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2;
    ctx.strokeRect(bx, H - 46 - bh, bw, bh);
    ctx.fillStyle = '#ffe38a';
    for (let k = 0; k < 2; k++) if (hash(i + k * 5) > 0.35) ctx.fillRect(bx + 8 + k * 14, H - 46 - bh + 10, 7, 8);
  }
  // walking stick figures
  const walker = (x, y, accent, phase, flip) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -1 : 1, 1);
    drawStick(ctx, 0, 0, { accent, color: '#1c1b22', phase, moving: true, scale: 1.15, shadow: true });
    ctx.restore();
  };
  walker(70 + ((t * 26) % (W + 120)) - 30, H - 16, '#d6483b', t * 5, false);
  walker(W - 80 - ((t * 20) % (W + 120)) + 40, H - 12, '#6b4a9c', t * 4.4, true);
  // a little dog trotting
  const dx = 180 + ((t * 34) % (W + 100));
  ctx.save();
  ctx.strokeStyle = '#1c1b22'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  const dy = H - 32, bounce = Math.abs(Math.sin(t * 8)) * 2;
  ctx.beginPath();
  ctx.moveTo(dx - 9, dy - 8 - bounce); ctx.lineTo(dx + 9, dy - 8 - bounce);
  ctx.moveTo(dx - 7, dy - 8 - bounce); ctx.lineTo(dx - 10 - Math.sin(t * 8) * 3, dy);
  ctx.moveTo(dx + 7, dy - 8 - bounce); ctx.lineTo(dx + 10 + Math.sin(t * 8) * 3, dy);
  ctx.moveTo(dx + 9, dy - 8 - bounce); ctx.lineTo(dx + 14, dy - 16 - bounce);
  ctx.stroke();
  ctx.restore();
}
