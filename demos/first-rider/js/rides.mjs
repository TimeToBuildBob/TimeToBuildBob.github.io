// The first ride of the evening. A sound machine is a flight over the fair; a faulty one
// breaks the way that part breaks. Thirty breakdowns: five machines, six parts.
import { TAU, clamp, lerp, ease, ramp, wob, ink, line, box, disc, bulb, gear, glow, bob, hardhat, text, Fx, chain, INK, poly } from "./draw.mjs";
import * as M from "./models.mjs";

export const ON = 2.9; // when the fault shows
export const STOP_WINDOW = 1.5; // STOP pressed within this long after it saves the hat
const GROUND = 628, W = 1280, H = 720;
const BASE = { carousel: [600, GROUND], ferris: [600, GROUND], waltzer: [600, GROUND] };

export class RideScene {
  constructor({ kind, fault, art, sfx = () => {}, owner = null }) {
    Object.assign(this, { kind, fault, art, sfx, owner });
    this.t = 0; this.fx = new Fx(); this.shake = 0; this.done = new Set(); this.cam = { x: 640, y: 360, z: 1 };
    this.want = { x: 640, y: 360, z: 1 }; this.bob = { mood: "calm", arms: "bar", hat: true }; this.night = 1; this.lit = 1;
    this.rot = 0.4; this.w = 0; this.st = {}; this.fly = null; this.hatFly = null; this.props = []; this.hatSaved = false; this.stopped = null;
    this.popHit = 0; this.length = fault ? 10.5 : kind === "comet" ? 10.8 : 9.2; this.cutAt = kind === "comet" ? 3.9 : 2.5; this.scroll = 0; this.v = 0; this.x = -1; this.dead = 0; this.ownerShift = 0;
    this.update(0.001); // so that it can be drawn straight away
  }
  get u() { return this.t - ON; }
  once(name, at, fn) { if (this.u >= at && !this.done.has(name)) { this.done.add(name); fn?.(); return true; } return false; }
  every(name, gap, fn) { const k = Math.floor(this.t / gap); if (this[`_${name}`] !== k) { this[`_${name}`] = k; fn(); } }
  stop() {
    if (this.stopped !== null) return null;
    if (this.fault && this.u < 0) return "early"; // nothing has broken yet, and the button springs back
    this.stopped = this.t;
    if (!this.fault) { this.length = Math.min(this.length, this.t + 4); return "fine"; }
    this.hatSaved = this.u <= STOP_WINDOW;
    if (this.hatSaved && !this.bob.hat) { this.bob.hat = true; this.hatFly = null; this.bob.arms = "hat"; } // caught it on the way out
    return this.hatSaved ? "saved" : "broken";
  }
  get over() { return this.t >= this.length; }
  loseHat(x, y, vx = 260) {
    if (this.hatSaved || !this.bob.hat) { if (this.hatSaved) this.bob.arms = "hat"; return; }
    this.bob.hat = false; this.hatFly = { x, y, vx, vy: -420, rot: 0 };
  }
  puff(kind, x, y, n, o) { this.fx.burst(kind, x, y, n, o); }
  jolt(n) { this.shake = Math.max(this.shake, n); }
  update(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; this.dt = dt;
    const u = this.u;
    if (this.fault) { if (u > 0.15 && u < 2.2 && this.bob.mood === "calm") this.bob.mood = "scared"; } else if (this.t > 2.4) this.bob.mood = "happy";
    this[this.kind](dt, u);
    if (this.fly) this.step(this.fly, dt);
    if (this.hatFly) { const h = this.hatFly; h.vy += 700 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += 7 * dt; const g = this.kind === "comet" ? -8 : GROUND + 30; if (h.y > g) { h.y = g; h.vy *= -0.4; h.vx *= 0.5; h.rot *= 0.8; } }
    for (const p of this.props) this.step(p, dt);
    this.fx.step(dt); this.shake *= Math.exp(-dt * 5); this.popHit *= Math.exp(-dt * 1.5);
    const k = 1 - Math.exp(-dt * 2.6); for (const q of ["x", "y", "z"]) this.cam[q] = lerp(this.cam[q], this.want[q], k);
  }
  step(p, dt) {
    if (p.rest) return;
    p.vy += (p.g ?? 900) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot = (p.rot ?? 0) + (p.vr ?? 0) * dt;
    const floor = p.floor ?? GROUND;
    if (p.y >= floor && p.vy > 0) {
      p.y = floor; const hit = p.vy; p.vy *= -(p.bounce ?? 0.3); p.vx *= 0.72; p.vr = (p.vr ?? 0) * 0.5;
      p.land?.(hit); if (Math.abs(p.vy) < 60) { p.vy = 0; if (!p.roll) { p.rest = Math.abs(p.vx) < 30; p.vx *= 0.8; } }
    }
  }
  follow(z = 1.5, dy = 0) { if (this.st.at) { const [x, y] = this.world(this.st.at); this.look(x, y + dy, z); } }
  look(x, y, z) { this.want = { x: clamp(x, 640 / z, W - 640 / z), y: clamp(y, 360 / z - 200, H - 360 / z), z }; }
  world([x, y]) { return this.inv ? [this.inv.a * x + this.inv.e, this.inv.d * y + this.inv.f] : [x, y]; }

  // ----- frame -----
  draw(c) {
    c.save();
    const { x, y, z } = this.cam, s = this.shake;
    c.translate(640 + (Math.random() - 0.5) * s, 360 + (Math.random() - 0.5) * s); c.scale(z, z); c.translate(-x, -y);
    const m = c.getTransform(); this.inv = m.inverse();
    if (this.kind === "ghost") this.drawGhost(c); else if (this.kind === "comet") this.drawComet(c); else this.drawFair(c);
    c.restore();
    if (!this.fault) { // cut to the view from the seat
      const a = ease(ramp(this.t, this.cutAt, this.cutAt + 0.7)); if (a > 0) { c.save(); c.globalAlpha = a; this.flight(c); c.restore(); }
    }
    const end = ramp(this.t, this.length - 0.5, this.length); if (end > 0) { c.fillStyle = `rgba(14,8,14,${end * 0.75})`; c.fillRect(0, 0, W, H); }
  }
  sky(c) {
    const im = this.art.lot; c.drawImage(im, 0, im.height * 0.02, im.width, im.height * 0.96, -200, -230, 1680, 950);
    if (this.dawn > 0) { c.save(); c.globalAlpha = this.dawn; const g = c.createLinearGradient(0, -230, 0, 420); g.addColorStop(0, "#5b86a8"); g.addColorStop(0.6, "#f2b27a"); g.addColorStop(1, "#ffdc9c"); c.globalCompositeOperation = "soft-light"; c.fillStyle = g; c.fillRect(-200, -230, 1680, 950); c.globalCompositeOperation = "source-over"; c.globalAlpha = this.dawn * 0.4; c.fillRect(-200, -230, 1680, 700); glow(c, 1010, 390 - this.dawn * 120, 330, "255,214,130", this.dawn); c.restore(); }
  }
  drawFair(c) {
    this.sky(c); this.horizon?.(c);
    const [bx, by] = BASE[this.kind];
    M.popcornCart(c, 1115, GROUND - 2, 1.05, { t: this.t, hit: this.popHit, lit: this.lit });
    this.behind?.(c);
    c.save(); c.translate(bx, by); const scale = this.kind === "waltzer" ? 1.12 : 1.08; c.scale(scale, scale);
    this.st.t = this.t; this.st.lit = this.lit; if (!this.fly) this.st.bobSeat = { ...this.bob, t: this.t }; else this.st.bobSeat = null; this.st.gone = !!this.fly || this.st.lost;
    M.MODELS[this.kind](c, this.st); c.restore();
    for (const p of this.props) p.draw(c, p);
    if (this.fly) this.fly.draw(c, this.fly);
    if (this.hatFly) hardhat(c, this.hatFly.x, this.hatFly.y, 0.7, this.hatFly.rot);
    this.fx.draw(c); this.front?.(c);
  }
  // The view on a good night
  flight(c) {
    const t = this.t - this.cutAt, im = this.art.night, k = this.kind;
    const sweep = { carousel: Math.sin(t * 0.55) * 190, ferris: Math.sin(t * 0.3) * 60, waltzer: Math.sin(t * 0.8) * 230, comet: t * 95 - 300, ghost: Math.sin(t * 0.4) * 90 }[k];
    const lift = { carousel: Math.sin(t * 1.1) * 14, ferris: 90 - ease(t / 6) * 150, waltzer: Math.sin(t * 1.6) * 22, comet: Math.sin(t * 0.9) * 60, ghost: 0 }[k];
    if (k === "ghost") { this.ghostParty(c, t); return; }
    const s = 1.6, w = 1260 * s, h = w * (im.height / im.width);
    c.save(); c.translate(640, 360); c.rotate({ carousel: Math.cos(t * 0.55) * 0.05, waltzer: Math.cos(t * 0.8) * 0.06, comet: Math.sin(t * 0.9 + 1) * 0.07, ferris: 0 }[k]);
    c.drawImage(im, -w / 2 - 90 - sweep, -h / 2 + lift - 30, w + 180, h + 80);
    for (let i = 0; i < 26; i++) { const p = (i * 137.5) % 1500, d = 0.5 + ((i * 37) % 10) / 10; glow(c, ((p - sweep * d * 1.8 + 3000) % 1700) - 850, 60 + ((i * 71) % 330) + lift * d, 26 * d, "255,200,110", 0.35 + 0.25 * wob(t, 0.4, i)); }
    if (t > 2.2) this.every("fw", 0.75, () => { if (t < 6) { this.sfx("pop"); this.stars = { x: -430 + Math.random() * 860, y: -250 + Math.random() * 90, t, hue: Math.random() }; } });
    if (this.stars) { const q = t - this.stars.t; for (let i = 0; i < 22; i++) { const a = (i * TAU) / 22, r = 90 * ease(q * 1.6) + (i % 2) * 18; glow(c, this.stars.x + Math.cos(a) * r, this.stars.y + Math.sin(a) * r + q * q * 40, 13, this.stars.hue > 0.5 ? "255,150,90" : "140,230,220", clamp(1.1 - q * 1.2)); } }
    const sway = wob(t, 0.36) * 0.09, b = { ...this.bob, t: this.t, arms: t > 2 && t < 4.6 ? "wave" : t > 4.6 ? "up" : "bar", look: wob(t, 0.2), lookY: 0.5 };
    if (k === "carousel") { c.save(); c.translate(0, -420); c.rotate(sway); chain(c, -86, 0, -92, 520, 9); chain(c, 86, 0, 92, 520, 9); M.seat(c, 0, 560, 2.7, b); c.restore(); }
    if (k === "ferris") { c.save(); c.translate(0, -290); c.rotate(sway * 0.7); M.gondola(c, 0, 0, 3.9, b); c.restore(); }
    if (k === "waltzer") M.tub(c, 0, 210 + lift * 0.5, 3, Math.sin(t * 1.3) * 0.7, b, { rot: sway * 0.6 });
    if (k === "comet") { c.save(); c.translate(0, 330); c.rotate(wob(t, 0.3) * 0.12); line(c, [[-900, 8], [900, 8]], INK, 30); line(c, [[-900, 8], [900, 8]], "#9a6a3c", 20); line(c, [[-900, -4], [900, -4]], INK, 14); line(c, [[-900, -4], [900, -4]], "#b9bdbb", 7); for (let i = -8; i < 9; i++) { const x = ((i * 150 - t * 700) % 1350 + 2025) % 1350 - 675; box(c, x - 13, -2, 26, 44, 2, "#6f4729", 3); } M.car(c, 0, -6, 2.9, b, { spin: t * 20 }); c.restore(); }
    c.restore();
  }
  ghostParty(c, t) {
    this.tunnel(c, t * 150); const cx = 600;
    ["boo", "smile", "smile", "boo"].forEach((f, i) => { const at = 0.7 + i * 0.9, p = ease(ramp(t, at, at + 0.4)); if (p > 0) { if (!this.done.has(`g${i}`)) { this.done.add(`g${i}`); this.sfx("boo"); } M.ghost(c, 190 + i * 300, 330 + (1 - p) * 420 + wob(t, 0.5, i) * 14, 1.25, { t, face: t > at + 1 ? "smile" : f, rot: wob(t, 0.45, i) * 0.12 }); } });
    M.cart(c, cx, 598, 1.75, { ...this.bob, t: this.t, arms: t > 2.6 ? "wave" : "bar", look: wob(t, 0.25) }, { spin: t * 9, rot: wob(t, 1.1) * 0.012 });
  }
  tunnel(c, scroll, dark = 0) {
    const im = this.art.ghost, w = 1680, s = ((scroll % (w * 2)) + w * 2) % (w * 2);
    for (let i = 0; i < 4; i++) { const x = i * w - s; if (x > W + 220 || x < -w - 220) continue; c.save(); if (i % 2) { c.translate(x + w, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, w + 1, H); } else { c.translate(x, 0); c.drawImage(im, 0, 0, w + 1, H); } c.restore(); }
    c.fillStyle = "#2a1c18"; c.fillRect(-300, 594, 1900, 170); line(c, [[-300, 602], [1600, 602]], INK, 15); line(c, [[-300, 600], [1600, 600]], "#9da2a1", 7);
    for (let i = 0; i < 18; i++) { const x = ((i * 100 - scroll) % 1800 + 1800) % 1800 - 220; box(c, x, 608, 44, 16, 2, "#5d3a24", 3); }
    if (dark) { c.fillStyle = `rgba(4,3,10,${dark})`; c.fillRect(-300, -300, 1900, 1300); }
  }

  // ----- throw Bob -----
  launch(vx, vy, how, o = {}) {
    const [x, y] = this.world(this.st.at); const b = this.bob;
    const draw = {
      seat: (c, p) => M.seat(c, p.x, p.y - 10, 0.95, { ...b, t: this.t }, { rot: p.rot }),
      gondola: (c, p) => { c.save(); c.translate(p.x, p.y - 45); c.rotate(p.rot); M.gondola(c, 0, -45, 0.8, { ...b, t: this.t }); c.restore(); },
      tub: (c, p) => M.tub(c, p.x, p.y - 20, p.s ?? 1.05, p.face ?? 0, { ...b, t: this.t }, { rot: p.rot }),
      bob: (c, p) => bob(c, p.x, p.y, p.s ?? 0.8, { ...b, t: this.t, rot: p.rot }),
    }[how];
    this.fly = { x, y: y + 30, vx, vy, vr: 5, rot: 0, draw, ...o };
    b.mood = "scared"; if (how !== "tub") b.arms = "up";
  }
  crash(x, y) { this.jolt(26); this.sfx("boom"); this.puff("dust", x, y, 16, { speed: 330 }); this.puff("bolt", x, y, 9, { speed: 420, up: 260 }); this.sfx("gasp", 0.15); }
  beltFlies(x, y) {
    this.sfx("snap"); this.puff("dust", x, y, 5, { speed: 160 });
    this.props.push({ x, y, vx: 210, vy: -640, g: 760, floor: GROUND + 36, roll: true, bounce: 0.35, draw: (c, p) => { c.beginPath(); for (let i = 0; i <= 22; i++) c.lineTo(p.x + i * 8 - 88, p.y - 8 + Math.sin(i * 0.75 - this.t * 15) * 13); c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 14; c.stroke(); c.strokeStyle = "#8a5a34"; c.lineWidth = 8; c.stroke(); } });
  }
  cogFlies(x, y, vx = 330) {
    this.sfx("clank"); this.puff("spark", x, y, 26, { speed: 420 });
    this.props.push({ x, y, vx, vy: -560, vr: 6, floor: GROUND + 30, roll: true, bounce: 0.45, land: (v) => v > 120 && this.sfx("clank"), draw: (c, p) => gear(c, p.x, p.y - 34, 38, p.rot, 12, "#8b8984", { missing: [2, 3], crack: true }) });
  }
  smoking(x, y, k = 1) { this.every("smoke", 0.06 / k, () => this.puff("smoke", x + (Math.random() - 0.5) * 40, y, 1, { speed: 70, up: 60 })); }

  settle(dt, to = Math.PI / 2 - 0.25) { this.w = 0; const d = Math.atan2(Math.sin(to - this.rot), Math.cos(to - this.rot)); this.rot += d * (1 - Math.exp(-dt * 3.5)); } // Bob ends up facing us
  // ================= swing carousel =================
  carousel(dt, u) {
    const st = this.st, f = this.fault, cruise = 1.55, up = ease(ramp(this.t, 0.4, 2.8));
    if (!f || u < 0) this.w = cruise * up;
    const s = this;
    if (f === null || u < 0) { if (this.t > 0.6) this.follow(1.3, 20); }
    else this.look(640, 360, 1);
    if (f && u >= 0) ({
      motor() { // runs away, then takes off
        s.w = lerp(cruise, 13, ease(u / 2.6)); s.smoking(600, 600, 1.4); s.once("e", 0, () => s.sfx("engine")); s.once("e2", 1.4, () => { s.sfx("engine"); s.jolt(8); s.loseHat(800, 260, 420); });
        if (u > 2.6) { s.once("off", 2.6, () => { s.sfx("snap"); s.jolt(20); s.puff("bolt", 600, 250, 16, { speed: 500 }); s.puff("spark", 600, 260, 40, { speed: 520 }); s.sfx("rise"); });
          const q = u - 2.6; const g = ease(q / 4.6); st.off = { x: g * 330 + q * 12, y: -g * 90 - Math.sin(g * Math.PI) * 60, rot: wob(q, 0.8) * 0.12, s: lerp(1, 0.24, g) }; s.look(640, 250, 1); s.every("chop", 0.13, () => s.sfx("whoosh")); if (u > 4.4) s.bob.mood = "dizzy"; }
      },
      belt() { // runs down, then winds itself up backwards
        s.once("b", 0, () => s.beltFlies(560, 600)); s.once("w", 0.1, () => s.sfx("winddown"));
        s.w = u < 1.5 ? cruise * (1 - u / 1.5) : -9 * ease((u - 1.5) / 1.8) * (1 - ease((u - 5) / 1.4)); st.wrap = ease((u - 1.9) / 2.6); s.once("r", 1.7, () => s.sfx("rise")); s.once("h", 2.4, () => s.loseHat(560, 330, -300));
        if (u > 2.4) s.bob.mood = "dizzy"; s.once("t", 4.4, () => { s.sfx("bonk"); s.sfx("bonk", 0.15); s.sfx("bonk", 0.28); s.jolt(12); }); if (u > 4.4) s.settle(dt); if (u > 4.6) s.follow(1.7);
      },
      cog() { // drops a floor with every missing tooth
        s.once("c", 0, () => s.cogFlies(610, 590)); const n = Math.min(5, Math.floor(u / 0.62)), q = (u % 0.62) / 0.62; st.H = 385 - (n + (u < 3.1 ? ease(q * 4) : 0)) * 37; s.w = cruise * (q < 0.35 ? 2.6 : 0.15) * (u > 5.2 ? 0 : 1);
        for (let i = 0; i < 5; i++) s.once(`d${i}`, i * 0.62, () => { s.sfx("thud"); s.sfx("clank", 0.05); s.jolt(13); s.puff("bolt", 600, 300, 5, { speed: 300 }); }); s.once("h", 1.9, () => s.loseHat(760, 420, 260));
        if (u > 3.1 && u < 5.2) s.every("drag", 0.18, () => { s.sfx("bonk"); const p = s.world(st.at ?? [600, 600]); s.puff("dust", p[0], GROUND, 3, { speed: 140 }); s.jolt(5); }); if (u > 5) s.settle(dt); if (u > 5.2) { s.bob.mood = "dizzy"; s.follow(1.6); }
      },
      bearing() { // wobbles like a plate and leans over
        s.once("q", 0, () => s.sfx("screech")); s.once("q2", 1.3, () => s.sfx("screech")); const amp = ease(u / 2.8) * 0.3; st.tilt = u < 3.1 ? Math.sin(u * 5.2) * amp : lerp(st.tilt, 0.62, 1 - Math.exp(-dt * 7)); s.w = cruise * (1 - ease((u - 2.6) / 1.6) * 0.97);
        s.every("sp", 0.1, () => u < 3.4 && s.puff("spark", 600, 215, 4, { speed: 260 })); s.once("h", 1.8, () => s.loseHat(800, 300, 300)); s.once("crash", 3.35, () => { s.crash(850, 560); s.puff("plank", 830, 500, 8, { speed: 380, up: 200 }); s.rot = -0.05; }); if (u > 3.4) { s.w = 0; s.rot = lerp(s.rot, 0.12, dt * 3); st.swing = 0.02; s.bob.mood = "flat"; if (u > 4.6) s.follow(1.7); }
      },
      chain() { // one chain, then the other
        s.once("s1", 0, () => { s.sfx("snap"); s.jolt(8); }); s.bob.arms = s.bob.arms === "bar" ? "up" : s.bob.arms; s.w = cruise * 1.25;
        if (!s.fly && u > 1.1) { const a = ((s.rot % TAU) + TAU) % TAU; if ((a > 4.6 && a < 5.3) || u > 5) { s.sfx("snap"); s.sfx("fall", 0.2); s.launch(430, -560, "seat", { g: 720, floor: GROUND - 60, bounce: 0, land: () => { s.sfx("thud"); s.sfx("pop"); s.jolt(18); s.popHit = 1; s.puff("popcorn", 1115, 540, 70, { speed: 420, up: 330 }); s.sfx("gasp"); s.landed = s.t; s.fly.rest = true; s.fly.rot = 0.25; s.bob.mood = "dizzy"; s.length = Math.max(s.length, s.t + 2.4); } }); s.fly.vx = (1095 - s.fly.x) / 1.62; s.loseHat(s.fly.x, s.fly.y - 60, 120); } }
        if (s.fly) { if (s.landed) s.look(1080, 520, 1.6); }
      },
      brake() { // the evening ends and the ride does not
        s.w = lerp(cruise, 2.7, ease(u / 3)); s.once("bell", 0.1, () => s.sfx("bell")); s.once("s", 0.8, () => s.sfx("screech")); s.lit = u > 2.2 ? 0 : 1; s.once("off", 2.2, () => s.sfx("click")); s.once("cr", 2.6, () => s.sfx("cricket")); s.once("ow", 3.4, () => s.sfx("owl")); s.dawn = ease((u - 4) / 2.4); s.once("bi", 5.2, () => { s.sfx("bird"); s.sfx("bird", 0.7); });
        s.bob.mood = u > 2.2 ? "flat" : "scared"; s.once("h", 1.1, () => s.loseHat(750, 300, 320)); s.empty = u > 2.6; s.sign = u > 0.2 ? (u < 2.4 ? "THANK YOU, GOOD NIGHT" : u < 4.6 ? "RIDE 212" : "RIDE 1,408") : null; if (u > 2.4) s.follow(1.2);
      },
    })[f]();
    this.rot += this.w * dt; if (st.swing === undefined || !(f === "bearing" && u > 3.4)) st.swing = lerp(st.swing ?? 0.05, Math.min(1.5, 0.05 + 0.34 * Math.abs(this.w) ** 0.92), 1 - Math.exp(-dt * 2.4));
    st.rot = this.rot;
  }
  rocket(g, i) { // a gondola leaves the wheel, climbs, and bursts
    const a = this.rot + this.w * this.dt + (g * TAU) / 8, x = 600 + Math.cos(a) * 243, y = GROUND - 324 + Math.sin(a) * 243, [tx, ty] = [[190, 170], [1010, 150], [390, 90], [860, 80], [130, 300], [1120, 290], [620, 70]][i];
    const t0 = this.t, color = ["#2c6f73", "#8c4a6b", "#b7762e", "#47603a"][g % 4], light = ["#7fe0d8", "#ff9fc4", "#ffd27a", "#b9e88a"][g % 4]; let burst = false;
    this.st.dropped.push(g); this.sfx("whoosh");
    this.props.push({ x, y, rest: true, draw: (c) => {
      const k = (this.t - t0) / 0.75;
      if (k < 1) { const e = 1 - (1 - k) ** 2, px = lerp(x, tx, e), py = lerp(y, ty, e); for (let j = 1; j < 7; j++) { const f = 1 - (1 - Math.max(0, k - j * 0.045)) ** 2; disc(c, lerp(x, tx, f), lerp(y, ty, f), 9 - j, j < 3 ? "#ffd27a" : "rgba(210,200,190,.5)", 0); } c.save(); c.translate(px, py); c.rotate(Math.atan2(ty - y, tx - x) + Math.PI / 2); M.gondola(c, 0, -42, 0.78, null, { color }); c.restore(); return; }
      if (!burst) { burst = true; this.sfx("boom"); this.sfx("cheer", 0.1); this.jolt(9); }
      const q = (this.t - t0 - 0.75) / 1.5; if (q >= 1) return; const r = 150 * (1 - (1 - q) ** 3), fade = 1 - q * q;
      glow(c, tx, ty, 190, "255,235,190", 0.6 * (1 - q) ** 2); c.save(); c.globalAlpha = fade;
      for (const [n, m, col] of [[18, 1, light], [12, 0.62, "#fff4d2"]]) for (let j = 0; j < n; j++) { const b = (j * TAU) / n + g, bx = tx + Math.cos(b) * r * m, by = ty + Math.sin(b) * r * m + q * q * 50; line(c, [[tx + Math.cos(b) * r * m * 0.72, ty + Math.sin(b) * r * m * 0.72 + q * q * 40], [bx, by]], col, 2.5); disc(c, bx, by, 4.5, col, 0); }
      c.restore();
    } });
  }
  // ================= big wheel =================
  ferris(dt, u) {
    const st = this.st, f = this.fault, cruise = 0.95, s = this;
    if (this.x === -1) { this.rot = 1.2; this.x = 0; this.sw = Array(8).fill(0); this.sv = Array(8).fill(0); }
    this.w = -cruise * ease(ramp(this.t, 0.4, 2.2)); if (!f || u < 0) { if (this.t > 0.7) this.follow(1.45); } else this.look(640, 330, 1);
    if (f && u >= 0) ({
      motor() { // everybody outwards
        s.once("e", 0, () => s.sfx("engine")); s.once("e2", 1.5, () => s.sfx("engine")); s.w = -lerp(cruise, 17, ease(u / 2.8)) * (1 - ease((u - 4.2) / 1.6)); s.smoking(600, 590, 1.5); s.out = ease((u - 0.8) / 1.6) * (1 - ease((u - 4.6) / 1.2)); s.once("h", 1.7, () => s.loseHat(780, 180, 460));
        s.once("b", 4.1, () => { s.crash(600, 590); s.puff("smoke", 600, 560, 24, { speed: 260 }); s.lit = 0; }); if (u > 2) s.bob.mood = "dizzy"; if (u > 5.8) s.follow(1.7); s.jolt(s.out * 5);
        st.dropped ??= []; [3, 6, 1, 4, 7, 2, 5].forEach((g, i) => s.once(`f${g}`, 1.7 + i * 0.42, () => s.rocket(g, i))); // and the empty ones go up like fireworks
        s.sign = u < 2.4 ? null : u < 3.6 ? "OOOOH" : u < 5 ? "AAAAH" : u > 5.8 ? "ONE LEFT" : null;
      },
      belt() { // stops. With Bob at the very top
        s.once("b", 0, () => s.beltFlies(560, 600)); s.once("w", 0, () => s.sfx("winddown")); const top = -Math.PI / 2, d = Math.atan2(Math.sin(top - s.rot), Math.cos(top - s.rot)); s.w = clamp(d * 3.2, -2.2, 2.2); if (Math.abs(d) < 0.02) s.w = 0;
        s.once("c1", 1.9, () => s.sfx("cricket")); s.once("c2", 3.2, () => s.sfx("cricket")); s.once("o", 4.1, () => s.sfx("owl")); s.lit = u > 2.6 ? 0 : 1; if (u > 1.1) s.follow(2, 25); s.bob.mood = u > 1.6 ? "flat" : "scared"; s.owlAt = u > 3.8 ? ease((u - 3.8) / 0.5) : 0; s.rain = u > 5; s.once("r", 5, () => s.sfx("splash")); s.once("r2", 5.8, () => s.sfx("splash")); s.once("h", 5.4, () => s.loseHat(640, 150, 200)); s.sign = u > 1.6 ? (u < 3.2 ? "10 MINUTES LATER" : u < 4.9 ? "TWO HOURS LATER" : "THURSDAY") : null; s.empty = u > 2.6; s.length = 11;
      },
      cog() { // tick, tock, and over the top
        s.once("c", 0, () => s.cogFlies(600, 330, 380)); const p = 0.8, n = Math.floor(u / p), q = (u % p) / p; s.w = q < 0.3 ? (n % 3 === 2 ? 5.5 : -6) : 0; if (u > 5.2) s.w = 0; st.dropped ??= []; s.sign = u > 5.3 ? "PLENTY OF ROOM" : null; for (let i = 0; i < 7; i++) s.once(`k${i}`, i * p, () => {
          if (i > 0) for (const g of i === 6 ? [1, 7] : [[4, 2, 6, 3, 5][i - 1]]) { const a = s.rot + (g * TAU) / 8, color = ["#2c6f73", "#8c4a6b", "#b7762e", "#47603a"][g % 4]; st.dropped.push(g); s.props.push({ x: 600 + Math.cos(a) * 243, y: GROUND - 324 + Math.sin(a) * 243 + 80, vx: Math.cos(a) * 260 + 40, vy: -260, rot: 0, vr: (Math.random() - 0.5) * 7, bounce: 0.35, floor: GROUND + 22, land: (v) => v > 150 && s.sfx("bonk"), draw: (c, p) => { c.save(); c.translate(p.x, p.y - 42); c.rotate(p.rot); M.gondola(c, 0, -42, 0.78, null, { color }); c.restore(); } }); }
           s.sfx("clank"); s.jolt(11); s.sv = s.sv.map((v) => v + (i % 2 ? -1 : 1) * (3 + Math.random() * 4)); s.puff("bolt", 600, 320, 3, { speed: 300 }); });
        s.once("h", 2.1, () => s.loseHat(780, 260, 300)); if (u > 2) s.bob.mood = "dizzy"; if (u > 1) s.follow(1.35);
      },
      bearing() { // the wheel goes home on its own
        s.once("q", 0, () => s.sfx("screech")); s.once("q2", 1, () => s.sfx("screech")); st.hub = [u < 1.9 ? wob(u, 3) * 9 * u : 0, -300 + (u < 1.9 ? Math.abs(wob(u, 2.4)) * 7 * u : 0)]; s.every("sp", 0.09, () => u < 1.9 && s.puff("spark", 600, 305, 5, { speed: 280 }));
        s.once("d", 1.9, () => { s.crash(600, 610); s.wh = { x: 0, y: st.hub[1], v: 0, vy: 0, rot: s.rot }; s.once("h", 0, () => {}); s.loseHat(640, 300, -260); });
        if (s.wh) { const w = s.wh; w.vy += 1300 * dt; w.y += w.vy * dt; if (w.y > -M.WHEEL_R - 26) { if (w.vy > 200) { s.sfx("thud"); s.jolt(16); } w.y = -M.WHEEL_R - 26; w.vy *= -0.32; } w.v += 270 * dt; w.x += w.v * dt; w.rot += (w.v * dt) / M.WHEEL_R; st.wheel = w; s.look(640 + Math.min(230, w.x * 0.4), 330, 1); if (w.x > 780) { st.legsOnly = true; s.far = (s.far ?? 0) + dt; } s.once("fence", 3.2, () => { s.sfx("strike"); s.puff("plank", 1200, 600, 14, { speed: 420, up: 250 }); s.jolt(14); }); }
        s.once("sp2", 6.7, () => s.sfx("splash"));
      },
      chain() { // unhooked, and down past everyone else
        s.once("s1", 0, () => { s.sfx("snap"); s.jolt(8); }); const top = -1.15, d = Math.atan2(Math.sin(top - s.rot), Math.cos(top - s.rot)); if (!s.fly) { s.w = clamp(d * 2.6, -2.4, 2.4); s.hang = ease(u / 0.6) * 0.75 + wob(u, 1.5) * 0.12; s.follow(1.35, 60); }
        s.once("s2", 1.7, () => { s.sfx("snap"); s.launch(16, 40, "gondola", { g: 520, vr: 0.7, rot: s.hang, bounce: 0.1, floor: GROUND + 6, land: () => { s.crash(s.fly.x, GROUND); s.fly.rest = true; s.fly.rot = 0.18; s.bob.mood = "dizzy"; s.landed = s.t; } }); s.bonks = 0; s.w = 0; });
        if (s.fly && !s.landed) { s.w = 0; for (const [i, y] of [250, 420, 555].entries()) if (s.bonks === i && s.fly.y > y) { s.bonks++; s.sfx("bonk"); s.sfx("clank"); s.jolt(12); s.fly.vy = -190; s.fly.vx = i % 2 ? 36 : 62; s.fly.vr = i % 2 ? 1.6 : -1.9; s.sv = s.sv.map(() => (Math.random() - 0.5) * 14); s.puff("bolt", s.fly.x, s.fly.y, 6, { speed: 300 }); if (i === 1) s.loseHat(s.fly.x, s.fly.y - 80, 260); } }
        if (s.landed) s.look(s.fly.x, 540, 1.7);
      },
      brake() { // takes the owner along
        s.once("bell", 0, () => s.sfx("bell")); s.once("sc", 0.7, () => s.sfx("screech")); s.w = -lerp(cruise, 1.75, ease(u / 3)); s.sign = u > 0.2 && u < 2 ? "LAST RIDE. EVERYBODY OFF" : u > 4.4 ? "NOBODY GOT OFF" : null; s.grab = u > 1.2; s.once("g", 1.2, () => { s.sfx("bonk"); s.ownerShift = 1; }); s.once("f", 2, () => s.sfx("rise")); s.once("h", 2.8, () => s.loseHat(760, 260, 320)); s.bob.mood = u > 2.4 ? "flat" : "scared"; s.dawn = ease((u - 5) / 2.2);
      },
    })[f]();
    for (let i = 0; i < 8; i++) { this.sv[i] += (-this.sw[i] * 16 - this.sv[i] * 2.1) * dt; this.sw[i] += this.sv[i] * dt; }
    this.rot += this.w * dt; st.rot = this.rot;
    st.sway = (i, a) => (i === 0 && this.hang ? this.hang : 0) + this.sw[i] + lerp(wob(this.t, 0.5, i) * 0.05, Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)), this.out ?? 0);
  }
  // ================= waltzer =================
  waltzer(dt, u) {
    const st = this.st, f = this.fault, s = this, cruise = 0.95, up = ease(ramp(this.t, 0.4, 2.6));
    if (this.x === -1) { this.x = 0; this.rot = 1.1; this.spin = [0, 2, 4, 1, 3, 5]; this.sp = Array(6).fill(0); }
    this.w = cruise * up; const want = 2.6 * up; for (let i = 0; i < 6; i++) this.sp[i] = lerp(this.sp[i], want * (i % 2 ? -1 : 1) * (1 + 0.6 * wob(this.t, 0.3, i)), 1 - Math.exp(-dt * 2));
    if (!f || u < 0) { if (this.t > 0.6) this.follow(1.35, -30); } else this.look(640, 400, 1.08);
    if (f && u >= 0) ({
      motor() { // drills itself into the green
        s.once("e", 0, () => s.sfx("engine")); s.once("e2", 1.6, () => s.sfx("engine")); s.w = lerp(cruise, 22, ease(u / 2.6)) * (1 - ease((u - 5.2) / 0.7)); s.sp = s.sp.map((v, i) => (i % 2 ? -1 : 1) * lerp(3, 26, ease(u / 2.4))); s.smoking(600, 560, 1.2); st.sink = ease((u - 1.9) / 3) * 290; st.wave = 1 + u * 0.4;
        if (u > 1.7 && u < 5.2) { s.jolt(8); s.every("dirt", 0.05, () => { s.puff("dirt", 600 + (Math.random() - 0.5) * 760, GROUND - 5, 4, { speed: 420, up: 380, spread: 1.6, dir: -Math.PI / 2 }); }); s.every("dr", 0.3, () => s.sfx("thud")); } s.once("h", 1.8, () => s.loseHat(700, 430, 340)); if (u > 1.6) s.bob.mood = "dizzy"; s.hole = st.sink > 40; s.once("q", 5.4, () => s.sfx("cricket"));
      },
      belt() { // the floor stops. The tubs have not heard
        s.once("b", 0, () => s.beltFlies(570, 560)); s.once("st", 0.05, () => { s.sfx("thud"); s.jolt(18); s.sfx("winddown"); }); s.w = 0; const v = u < 3 ? lerp(4, 24, ease(u / 1.6)) : 24 * (1 - ease((u - 3) / 2.6)); s.sp = s.sp.map((_, i) => (i ? v * 0.35 : v)); s.once("h", 1.4, () => s.loseHat(640, 470, 330)); if (u > 1) s.bob.mood = "dizzy"; s.follow(1.7, -10); s.every("wub", clamp(0.13 + (u - 3) * 0.07, 0.13, 0.45), () => u < 5.6 && s.sfx(u < 3 ? "whoosh" : "thud")); st.coin = u > 3 ? wob(u, 3.2) * 0.2 * (1 - ease((u - 3) / 2.6)) : 0;
      },
      cog() { // dodgems
        s.once("c", 0, () => s.cogFlies(600, 500, 360)); const p = 0.72, n = Math.floor(u / p), q = (u % p) / p; s.w = u > 5.4 ? 0 : (n % 2 ? -1 : 1) * (q < 0.55 ? 4.2 : 0); for (let i = 0; i < 8; i++) s.once(`k${i}`, i * p + 0.4, () => { s.sfx("bonk"); s.sfx("clank"); s.jolt(13); s.bump = 1; s.sp = s.sp.map(() => (Math.random() - 0.5) * 26); s.puff("bolt", 600 + (Math.random() - 0.5) * 500, 530, 5, { speed: 320, up: 200 }); if (i === 2) s.loseHat(720, 440, 300); }); s.bump = (s.bump ?? 0) * Math.exp(-dt * 6); if (u > 1.8) s.bob.mood = "dizzy";
      },
      bearing() { // a plate that nobody is carrying
        s.once("q", 0, () => s.sfx("screech")); s.once("q2", 1.2, () => s.sfx("screech")); st.tilt = u < 2.3 ? Math.sin(u * 4.4) * 0.05 * u : lerp(st.tilt, 0.27, 1 - Math.exp(-dt * 6)); s.w = cruise * (1 - ease((u - 1.8) / 0.7)); s.every("sp", 0.1, () => u < 2.4 && s.puff("spark", 600, 590, 4, { speed: 320 })); s.once("cr", 2.5, () => { s.crash(900, 610); }); st.slide = ease((u - 2.6) / 1.1); if (u > 2.6) s.sp = s.sp.map((v) => v * Math.exp(-dt * 2)); for (let i = 0; i < 4; i++) s.once(`b${i}`, 2.9 + i * 0.22, () => { s.sfx("bonk"); s.jolt(9); }); s.once("h", 3.1, () => s.loseHat(900, 480, 200)); if (u > 3.4) s.bob.mood = "flat"; if (u > 4) s.follow(1.6);
      },
      chain() { // a strike
        s.once("s", 0, () => { s.sfx("snap"); s.jolt(10); }); s.sp[0] = 14; s.once("go", 0.9, () => { s.sfx("snap"); s.sfx("whoosh"); s.launch(-430, -60, "tub", { floor: GROUND + 5, bounce: 0, vr: 0, roll: true, g: 1400 }); s.fly.face = 0; s.loseHat(s.fly.x, s.fly.y - 70, 160); s.pins = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 900 + (i % 3) * 58 + (i > 2 ? 29 : 0), y: 470 - (i > 2 ? 16 : 0), a: 0, v: 0 })); });
        if (s.fly) { const q = u - 0.9, p = s.fly; p.rest = true; p.face += dt * 15; s.bob.mood = "dizzy"; const k = ease(q / 3.4); // a long curve round the front and off to the tents
          p.x = 600 + Math.cos(2.4 - k * 3.1) * lerp(520, 330, k) + k * 80; p.y = lerp(620, 478, k ** 1.6) + Math.sin(k * Math.PI) * 62; p.s = lerp(1.1, 0.5, k); s.every("sk", 0.07, () => k < 1 && s.puff("dust", p.x, p.y + 8, 1, { speed: 60 })); s.every("wh", 0.22, () => k < 1 && s.sfx("whoosh"));
          s.once("st", 4.15, () => { s.sfx("strike"); s.jolt(18); s.puff("plank", p.x, p.y, 16, { speed: 420, up: 220 }); s.pins.forEach((x, i) => { x.v = (i % 2 ? 1 : -1) * (3 + Math.random() * 4); }); s.sfx("cheer", 0.4); }); if (u > 4.15) s.sign = "STRIKE"; for (const x of s.pins) { x.a += x.v * dt; if (Math.abs(x.a) > 1.45) { x.a = Math.sign(x.a) * 1.45; x.v = 0; } } }
      },
      brake() { // loses its clothes
        s.once("bell", 0, () => s.sfx("bell")); s.once("sc", 0.6, () => s.sfx("screech")); s.w = lerp(cruise, 5.5, ease(u / 4)); s.sp = s.sp.map((v, i) => (i % 2 ? -1 : 1) * lerp(3, 11, ease(u / 4))); s.lost = [];
        if (u > 1.3) { const q = u - 1.3; st.roofOff = { x: q * 190, y: -q * 330 + q * q * 60, rot: q * 0.8 }; } s.once("r", 1.3, () => { s.sfx("snap"); s.sfx("whoosh"); s.jolt(12); s.puff("bolt", 600, 240, 12, { speed: 420 }); });
        st.hood = (i) => u < 2.1 + i * 0.16; for (let i = 0; i < 6; i++) s.once(`hd${i}`, 2.1 + i * 0.16, () => { s.sfx("slip"); const a = Math.random() * TAU; s.props.push({ x: 600 + Math.cos(a) * 240, y: 500, vx: Math.cos(a) * 520, vy: -620, vr: 8, draw: (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.arc(0, 0, 42, Math.PI, TAU); c.closePath(); ink(c, ["#b5342b", "#2c6f73", "#b7762e", "#6d4a7d", "#47603a", "#a34d62"][i]); c.restore(); } }); });
        for (let i = 1; i < 6; i++) s.once(`car${i}`, 3.4 + i * 0.3, () => { s.sfx("whoosh"); s.sfx("fall"); s.jolt(8); const a = s.rot + (i * TAU) / 6, col = ["#b5342b", "#2c6f73", "#b7762e", "#6d4a7d", "#47603a", "#a34d62"][i]; s.props.push({ x: 600 + Math.cos(a) * 250, y: 560, vx: Math.cos(a) * 640, vy: -760 - i * 50, vr: 6, floor: 2000, draw: (c, p) => M.tub(c, p.x, p.y, 0.9, 0, null, { rot: p.rot, color: col, hood: false }) }); });
        st.away = (i) => (i && u > 3.4 + i * 0.3 ? { hide: true } : null); s.once("h", 2.5, () => s.loseHat(700, 440, 380)); s.bob.mood = u > 5.2 ? "flat" : u > 1.6 ? "dizzy" : "scared"; if (u > 5.2) s.follow(1.3);
      },
    })[f]();
    this.rot += this.w * dt; this.spin = this.spin.map((a, i) => a + this.sp[i] * dt); st.rot = this.rot; st.spin = this.spin; st.bobRot = st.coin ?? 0;
    if (st.coin || this.bump) { const old = st.away; void old; const b = this.bump ?? 0, coin = st.coin ?? 0; st.away = (i) => (i === 0 ? { rot: coin + b * 0.25 } : { rot: b * (i % 2 ? 0.3 : -0.3) }); }
  }
  behind(c) {
    if (this.pins) for (const p of this.pins) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); for (let i = 0; i < 5; i++) poly(c, [[0, -96], [-34 + i * 13.6, -40], [-20.4 + i * 13.6, -40]], i % 2 ? "#efd9a7" : "#b5342b", 2); box(c, -30, -40, 60, 40, 2, "#efd9a7", 2.6); for (let i = 0; i < 3; i++) box(c, -24 + i * 20, -40, 9, 40, 0, "#b5342b", 1.6); c.restore(); }
    if (this.grab === true && this.kind === "ferris") void 0;
  }
  front(c) {
    if (this.hole) { const k = clamp((this.st.sink - 40) / 200); c.save(); c.globalAlpha = k; for (let i = 0; i < 15; i++) { const a = Math.PI + (i * Math.PI) / 14; disc(c, 600 + Math.cos(a) * -395, GROUND - 4 + Math.sin(a) * -20, 27 + (i % 3) * 7, "#5a4330", 3, 17); } c.restore(); }
    if (this.owlAt) { const [x, y] = this.world(this.st.at); this.owl(c, x + 33, y - 52 - (1 - this.owlAt) * 180, 0.5); }
    if (this.rain) { for (let i = 0; i < 170; i++) { const x = (i * 577.3 + this.t * 160) % 1400 - 60, y = (i * i * 41.7 + this.t * 900) % 900 - 160; line(c, [[x, y], [x - 5, y + 24]], "rgba(180,220,235,.5)", 1.8); } }
    if (this.grab && this.owner && this.kind === "ferris") { const a = this.rot + TAU / 8, x = 600 + Math.cos(a) * M.WHEEL_R * 1.08, y = GROUND - 324 + Math.sin(a) * M.WHEEL_R * 1.08 + 96; this.owner(c, x, y + 118, 0.42, wob(this.t, 0.7) * 0.25); }
  }
  owl(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); disc(c, 0, 0, 27, "#8a6a48", 3, 34); poly(c, [[-22, -24], [-17, -46], [-4, -30]], "#8a6a48"); poly(c, [[22, -24], [17, -46], [4, -30]], "#8a6a48"); for (const e of [-1, 1]) { disc(c, e * 10, -13, 11, "#f6e9bd", 2.4); disc(c, e * 10, -13, 4.5, INK, 0); } poly(c, [[-4, -6], [4, -6], [0, 4]], "#d9a441", 2); c.restore(); }
  horizon(c) { // the runaway wheel, much later
    if (!this.far) return; const x = 1230 - this.far * 250, y = 372 - Math.abs(wob(this.far, 1.1)) * 34; if (x < -140) return; c.save(); c.translate(x, y); c.scale(0.44, 0.44); const st = { wheel: { x: 0, y: 0, rot: -this.far * 6 }, bobSeat: { ...this.bob, t: this.t }, t: this.t }; c.beginPath(); c.arc(0, 0, M.WHEEL_R, 0, TAU); ink(c, null, 24); ink(c, null, 12, "#c98a45"); for (let i = 0; i < 8; i++) { const a = st.wheel.rot + (i * TAU) / 8; line(c, [[0, 0], [Math.cos(a) * 225, Math.sin(a) * 225]], INK, 10); M.gondola(c, Math.cos(a) * 225, Math.sin(a) * 225, 0.9, i ? null : st.bobSeat); } c.restore();
  }
  // ================= ghost train =================
  ghost(dt, u) {
    const f = this.fault, s = this; if (this.x === -1) { this.x = 520; this.ry = 0; this.rr = 0; this.wheels = [1, 1]; this.dark = 0; this.pops = []; }
    if (!f || u < 0) this.v = 330 * ease(ramp(this.t, 0.3, 1.8)); this.look(640, 360, 1);
    if (this.t > 1.2) this.once2("pop1", 1.2, () => { this.pops.push({ x: 1000, t: this.t }); this.sfx("boo"); });
    if (f && u >= 0) ({
      motor() { // through the wall and over the moon
        s.once("e", 0, () => s.sfx("engine")); s.v = lerp(330, 2900, ease(u / 2.2)); s.every("g", 0.28, () => { if (u < 2.3) { s.pops.push({ x: 1450, t: s.t - 1 }); s.sfx("boo"); } }); s.jolt(u * 4); s.every("sp", 0.07, () => u < 2.6 && s.puff("spark", s.x - 60, 596, 5, { speed: 420, dir: Math.PI, spread: 1.2 })); s.once("h", 1.5, () => s.loseHat(s.x, 380, -520));
        s.once("wall", 2.6, () => { s.sfx("boom"); s.jolt(34); s.puff("plank", 700, 420, 30, { speed: 760 }); s.outside = s.t; s.sfx("rise", 0.3); }); if (s.outside) { const q = s.t - s.outside; s.ax = lerp(420, 980, clamp(q / 4.6)); s.ay = 560 - Math.sin(clamp(q / 4.6) * Math.PI) * 390; s.rr = lerp(-0.6, 0.75, clamp(q / 4.6)); s.bob.arms = "up"; s.once("sp2", 7, () => s.sfx("splash")); }
      },
      belt() { // the lights go, and Bob is not alone
        s.once("b", 0, () => { s.sfx("snap"); s.sfx("winddown"); }); s.v = 330 * (1 - ease(u / 0.9)); s.dark = ease((u - 0.6) / 0.5) * 0.985; s.once("c", 1.5, () => s.sfx("cricket")); s.bob.mood = u < 1.1 ? "scared" : u < 5 ? "calm" : "scared"; s.eyes = u; [2.4, 3.3, 3.8, 4.1, 4.3].forEach((x, i) => s.once(`ey${i}`, x, () => s.sfx("slip"))); if (u > 5.1) { s.once("m", 5.1, () => s.sfx("spark")); s.dark = 0.35; s.once("boo", 5.4, () => { s.sfx("boo"); s.sfx("gasp"); }); } s.once("h", 5.5, () => s.loseHat(s.x, 420, 260));
      },
      cog() { // the same ghost, forty times
        s.once("c", 0, () => { s.sfx("clank"); s.puff("spark", s.x, 560, 26, { speed: 420 }); s.props.push({ x: s.x, y: 540, vx: 330, vy: -560, vr: 6, floor: 610, roll: true, bounce: 0.45, draw: (c, p) => gear(c, p.x, p.y - 34, 38, p.rot, 12, "#8b8984", { missing: [2, 3], crack: true }) }); }); const p = 0.52, q = (u % p) / p; s.v = u > 5.2 ? 0 : q < 0.3 ? 520 : -260; s.x = 520; s.slap = u < 5.4 ? Math.max(0, Math.sin(u * TAU / 0.36)) : 0; s.every("sl", 0.36, () => { if (u < 5.4) { s.sfx("bonk"); s.jolt(9); } }); s.once("h", 0.8, () => s.loseHat(s.x, 400, -330)); if (u > 1.4) s.bob.mood = "dizzy"; if (u > 5.4) s.bob.mood = "flat";
      },
      bearing() { // ploughs on and takes the castle with it
        s.once("w", 0, () => { s.sfx("clank"); s.wheels = [1, 0]; s.props.push({ x: s.x + 90, y: 590, vx: 420, vy: -260, vr: 12, floor: 600, roll: true, bounce: 0.6, land: () => s.sfx("bonk"), draw: (c, p) => { c.save(); c.translate(p.x, p.y - 20); c.rotate(p.rot); disc(c, 0, 0, 25, "#3b3634"); line(c, [[-20, 0], [20, 0]], "#7f8588", 6); disc(c, 0, 0, 7, "#d9a441", 2); c.restore(); } }); }); s.rr = lerp(s.rr, 0.17, 1 - Math.exp(-dt * 6)); s.v = 420 * (1 - ease((u - 2.6) / 1.4)); s.every("sp", 0.05, () => s.v > 40 && s.puff("spark", s.x + 130, 600, 5, { speed: 520, dir: -2.6, spread: 0.9 })); s.once("q", 0.1, () => s.sfx("screech")); s.once("q2", 1.1, () => s.sfx("screech")); s.once("q3", 2.1, () => s.sfx("screech")); s.jolt(s.v > 60 ? 5 : 0); s.once("h", 1.4, () => s.loseHat(s.x, 390, 330)); s.once("t", 3.5, () => { s.sfx("rise"); }); s.fall = ease((u - 3.9) / 0.6) ** 2; s.once("cr", 4.45, () => { s.crash(640, 560); s.puff("dust", 640, 590, 26, { speed: 620 }); }); if (u > 4.5) s.bob.mood = "flat";
      },
      chain() { // everything again, backwards
        s.once("s", 0, () => { s.sfx("snap"); s.jolt(12); s.puff("bolt", s.x + 90, 560, 10, { speed: 420 }); }); s.v = lerp(330, -1500, ease(u / 2.6)); s.once("q", 0.8, () => s.sfx("fall")); s.every("g", 0.45, () => { if (u > 1 && u < 3.8) { s.pops.push({ x: -200, t: s.t - 0.5 }); s.sfx("boo"); } }); s.once("h", 1.6, () => s.loseHat(s.x, 390, 420)); s.jolt(Math.max(0, u * 2)); if (u > 3.9) { s.once("d", 3.9, () => { s.sfx("boom"); s.sfx("strike"); s.jolt(30); s.back = s.t; s.puff("plank", 640, 520, 22, { speed: 640 }); s.puff("popcorn", 380, 500, 40, { speed: 380, up: 300 }); s.sfx("pop"); }); s.v = 0; s.bob.mood = "dizzy"; }
      },
      brake() { // leaves by the back wall
        s.once("b", 0, () => s.sfx("bell")); s.once("sc", 0.5, () => s.sfx("screech")); s.v = lerp(330, 900, ease(u / 2)); s.sign = u > 0.1 && u < 2 ? "END OF THE LINE" : null; s.wallX = u < 2.4 ? lerp(2700, s.x + 60, clamp(u / 2.4)) : s.x + 60; if (u > 2.4) { s.v = 0; s.once("hole", 2.4, () => { s.sfx("boom"); s.jolt(30); s.puff("plank", s.x + 90, 480, 18, { speed: 560 }); s.puff("dust", s.x + 90, 540, 16, { speed: 420 }); s.holeAt = s.t; s.sfx("fall", 0.3); s.hatSaved || (s.bob.hat = false); }); s.once("spl", 4.6, () => { s.sfx("splash"); }); s.once("o", 5.6, () => s.sfx("cricket")); }
      },
    })[f]();
    this.scroll += this.v * dt;
  }
  once2(n, at, fn) { if (this.t >= at && !this.done.has(n)) { this.done.add(n); fn(); } }
  drawGhost(c) {
    const f = this.fault, t = this.t, b = { ...this.bob, t };
    if (this.outside) {
      const im = this.art.night; c.drawImage(im, 0, 0, im.width, im.height, -60, -90, 1400, 860); glow(c, 760, 170, 260, "240,240,200", 0.55); disc(c, 760, 170, 104, "#f3ecc8", 0);
      M.cart(c, this.ax, this.ay, 0.95, b, { rot: this.rr, spin: t * 20 }); this.fx.draw(c); return;
    }
    if (this.back) { this.sky(c); c.save(); c.translate(880, GROUND); M.ghostHouse(c, { t, cartX: 2000 }); c.restore(); M.popcornCart(c, 350, GROUND + 4, 1.1, { t, hit: 1 }); c.save(); c.translate(395, GROUND - 16); c.rotate(-0.3); M.cart(c, 0, 0, 1.05, b, { wheels: [0, 1] }); c.restore(); this.fx.draw(c); if (this.hatFly) hardhat(c, this.hatFly.x, this.hatFly.y, 1, this.hatFly.rot); return; }
    if (this.fall > 0) { this.sky(c); c.save(); c.translate(0, 600); c.scale(1, Math.max(0.03, 1 - this.fall)); c.translate(0, -600); this.tunnel(c, this.scroll); c.restore(); if (this.fall >= 1) { line(c, [[-200, 600], [1500, 600]], INK, 14); line(c, [[-200, 600], [1500, 600]], "#6d4a7d", 8); } }
    else this.tunnel(c, this.scroll);
    if (this.holeAt) { // Bob's own shape, cut out of plywood
      box(c, this.x + 60, -40, 900, 660, 0, "#4a3a5e", 5); for (let i = 1; i < 8; i++) line(c, [[this.x + 60 + i * 100, -40], [this.x + 60 + i * 100, 600]], "rgba(20,10,20,.4)", 3); text(c, "NO EXIT", this.x + 260, 170, { size: 62, font: "Rye", color: "#ffdf9a", stroke: INK });
      const hx = this.x + 250, hy = 598; const shape = () => { c.beginPath(); c.moveTo(hx - 118, hy - 2); c.lineTo(hx - 120, hy - 120); c.lineTo(hx - 92, hy - 160); c.lineTo(hx - 70, hy - 92); c.lineTo(hx - 58, hy - 170); c.bezierCurveTo(hx - 62, hy - 268, hx + 40, hy - 268, hx + 36, hy - 170); c.lineTo(hx + 42, hy - 92); c.quadraticCurveTo(hx + 140, hy - 92, hx + 146, hy - 2); c.closePath(); };
      c.save(); shape(); c.clip(); const im = this.art.night; c.drawImage(im, im.width * 0.25, im.height * 0.1, im.width * 0.4, im.height * 0.8, hx - 270, hy - 330, 560, 420); const q = t - this.holeAt, k = clamp(q / 2.2); if (k < 1) M.cart(c, hx + k * 40, hy - 50 - Math.sin(k * 2.8) * 70 + k * 40, lerp(1.1, 0.1, k ** 0.7), b, { rot: k * 5 }); else if (q < 3.4) for (let i = 0; i < 7; i++) line(c, [[hx + 40 + (i - 3) * 3, hy - 66], [hx + 40 + (i - 3) * 9, hy - 80 - 24 * Math.sin((q - 2.2) * 2.6) * (1 - Math.abs(i - 3) / 5)]], "#bfe3ea", 3.5); c.restore(); shape(); ink(c, null, 6); this.fx.draw(c); return;
    }
    for (const p of this.pops) { p.x -= this.v * this.dt; const q = ease((t - p.t) / 0.35); if (p.x > -200 && p.x < 1500) M.ghost(c, p.x, 470 + (1 - q) * 260 + wob(t, 0.8) * 8, 1.35, { t }); }
    if (this.slap !== undefined) { const k = this.slap; c.save(); c.translate(this.x + 130, 420); line(c, [[0, -420], [0, -40]], "#cfc6a8", 3); M.ghost(c, 0, 90 - k * 40, 1.2, { t, rot: -k * 0.8 }); c.restore(); }
    if (this.wallX < 1500) { box(c, this.wallX + 60, -40, 1200, 660, 0, "#4a3a5e", 5); text(c, "NO EXIT", this.wallX + 260, 170, { size: 62, font: "Rye", color: "#ffdf9a", stroke: INK }); }
    M.cart(c, this.x, 598, 1.6, b, { rot: this.rr + wob(t, 1.3) * 0.01 * clamp(this.v / 300), spin: this.scroll / 24, wheels: this.wheels });
    if (this.slap > 0.8) this.puff("star", this.x + 20, 420, 2, { speed: 200 });
    for (const p of this.props) p.draw(c, p); if (this.hatFly) hardhat(c, this.hatFly.x, this.hatFly.y, 1.3, this.hatFly.rot); this.fx.draw(c);
    if (this.dark) {
      c.fillStyle = `rgba(4,3,10,${this.dark})`; c.fillRect(-100, -100, 1500, 950);
      const pair = (x, y, r, blink = 0) => { for (const e of [-1, 1]) { glow(c, x + e * r * 1.45, y, r * 3, "200,245,255", 0.5); c.fillStyle = "#eafcff"; c.beginPath(); c.ellipse(x + e * r * 1.45, y, r, (t + blink) % 2.3 < 0.12 ? 1.5 : r * 1.25, 0, 0, TAU); c.fill(); } };
      if (this.dark > 0.6) { pair(this.x - 19, 455, 9); [[2.4, 780, 430, 9], [3.3, 300, 380, 13], [3.8, 930, 300, 8], [4.1, 150, 520, 11], [4.3, 1090, 480, 16]].forEach(([at, x, y, r], i) => this.eyes > at && pair(x, y, r, i)); }
      else { [[770, 520, 1.15], [310, 520, 1.3], [940, 430, 0.9], [150, 610, 1.1], [1090, 600, 1.6]].forEach(([x, y, s], i) => M.ghost(c, x, y, s, { t, face: i === 0 ? "smile" : "boo" })); M.cart(c, this.x, 598, 1.6, { ...b, mood: "scared", look: 1 }, {}); glow(c, this.x + 90, 420, 230, "255,190,90", 0.75); }
    }
  }
  // ================= the Comet =================
  height(x) { // the rail above the ground, along the ride
    const P = [[-900, 40], [0, 40], [260, 60], [1150, 640], [1330, 660], [1800, 110], [2150, 360], [2520, 90], [2850, 250], [3150, 60], [3400, 40], [9000, 40]];
    for (let i = 1; i < P.length; i++) if (x < P[i][0]) { const [a, ya] = P[i - 1], [b, yb] = P[i]; return lerp(ya, yb, ease((x - a) / (b - a))); }
    return 40;
  }
  slope(x) { return Math.atan2(this.height(x - 14) - this.height(x + 14), 28); }
  comet(dt, u) {
    const f = this.fault, s = this; if (this.x === -1) { this.x = 60; this.v = 0; this.wheels = [1, 1]; this.shell = true; this.rr = 0; this.dy = 0; this.cam.z = 0.95; }
    const lift = this.x < 1180;
    if (!this.free) {
      if (!f) { // up, over, and all the way down
        if (this.x < 1255) this.v = lerp(this.v, 600, 1 - Math.exp(-dt * 2.2)); else { this.once("over", -9, () => { this.sfx("whoosh"); this.sfx("cheer", 0.3); this.bob.arms = "up"; }); this.v = this.x < 1900 ? this.v + 850 * dt : clamp(this.v - (this.height(this.x + 5) - this.height(this.x - 5)) * 160 * dt, 480, 950); }
      } else if (u < 0) { this.v = lerp(this.v, 330, 1 - Math.exp(-dt * 2)); if (lift) this.every("cl", 0.22, () => this.t > 0.4 && this.t < 2.6 && this.sfx("click")); }
      if (f && u >= 0) ({
        motor() { s.once("e", 0, () => s.sfx("engine")); if (s.x < 1240) { s.v = lerp(s.v, 1050, dt * 1.6); s.jolt(9); s.every("sp", 0.05, () => s.puff("spark", s.x - 40, -s.height(s.x), 4)); } else if (!s.air) { s.air = s.t; s.free = { x: s.x, y: s.height(s.x), vx: 520, vy: 900 }; s.sfx("snap"); s.sfx("rise"); s.jolt(22); s.loseHat(s.x, -s.height(s.x) - 90, 200); s.bob.arms = s.hatSaved ? "hat" : "up"; } },
        belt() { // no drive: over the top in the end, thanks to a small bird
          if (u < 3.6) { s.once("b", 0, () => { s.sfx("snap"); }); const d = 1262 - s.x; s.v = clamp(d * 1.8, 0, 520); s.rr = u > 1.4 ? wob(u, 0.55) * 0.1 : 0; s.once("w", 1.2, () => s.sfx("winddown")); s.once("c", 1.9, () => s.sfx("cricket")); s.bob.mood = u > 1.8 ? "flat" : "scared"; s.birdAt = ease((u - 2.3) / 0.9); s.once("bi", 2.9, () => s.sfx("bird")); } else { s.once("go", 3.6, () => { s.sfx("fall"); s.bob.mood = "scared"; s.bob.arms = "up"; s.v = 160; s.loseHat(s.x, -s.height(s.x) - 90, -160); }); s.rr = 0; s.birdAt = 1; if (s.x < 1900) s.v += 900 * dt; else { s.v += (-(s.height(s.x + 5) - s.height(s.x - 5)) * 160 - s.v * 0.75) * dt; if (u > 7) s.bob.mood = "dizzy"; } } s.length = 11.4;
        },
        cog() { // loses a piece with every clank
          const p = 0.55, q = (u % p) / p; s.v = q < 0.3 ? 620 : q < 0.5 ? -160 : 0; if (s.x > 1330) { s.v = Math.min(1100, s.x < 1850 ? 700 : 520); } for (let i = 0; i < 9; i++) s.once(`k${i}`, i * p, () => { s.sfx("clank"); s.jolt(12); const y = -s.height(s.x); s.puff("plank", s.x, y - 40, 3, { speed: 380, up: 200 }); s.puff("bolt", s.x, y - 30, 5, { speed: 380, up: 200 }); if (i === 0) s.cogY = 1; if (i === 3) { s.shell = false; s.sfx("snap"); } if (i === 4) s.loseHat(s.x, y - 90, -200); }); if (u > 2) s.bob.mood = "scared"; if (u > 5) s.bob.mood = "flat"; if (s.x > 3400) s.v = 0;
        },
        bearing() { // half on, then underneath
          s.once("w", 0, () => { s.sfx("clank"); s.sfx("screech"); s.wheels = [1, 0]; s.lostWheel = { x: s.x + 50, y: s.height(s.x), v: -160 }; }); s.v = lerp(s.v, s.x < 1240 ? 520 : 860, dt * 2); s.every("sp", 0.05, () => s.puff("spark", s.x + 40, -s.height(s.x), 5, { speed: 380 })); s.once("q", 1.3, () => s.sfx("screech")); s.once("fl", 2.2, () => { s.sfx("clank"); s.jolt(16); s.loseHat(s.x, -s.height(s.x) - 60, 60); }); s.under = ease((u - 2.2) / 0.4); s.rr = u < 2.2 ? 0.18 : 0; if (u > 2.6) s.bob.arms = "up"; if (s.x > 2950) { s.v = Math.max(0, 860 - (s.x - 2950) * 2.6); s.once("q2", 0, () => {}); if (u > 6) s.bob.mood = "flat"; }
        },
        chain() { // back down the way we came
          s.once("s", 0, () => { s.sfx("snap"); s.jolt(12); s.puff("bolt", s.x, -s.height(s.x), 10, { speed: 420 }); }); s.v = u < 0.8 ? s.v * Math.exp(-dt * 4) : s.v - 900 * dt; s.v = Math.max(s.v, -1500); s.once("q", 0.8, () => s.sfx("fall")); s.once("h", 1.5, () => s.loseHat(s.x, -s.height(s.x) - 90, 300)); if (u > 0.8) s.bob.arms = s.bob.arms === "bar" ? "up" : s.bob.arms; if (s.x < -620) { s.once("cr", 0, () => {}); if (!s.hit) { s.hit = s.t; s.sfx("boom"); s.sfx("pop", 0.2); s.jolt(30); s.puff("plank", -640, -80, 20, { speed: 560 }); s.puff("popcorn", -760, -90, 60, { speed: 460, up: 330 }); s.length = Math.max(s.length, s.t + 2.6); } s.x = -660; s.v = 0; s.bob.mood = "dizzy"; }
        },
        brake() { // the station, the gate, the village
          if (s.t < 90 && !s.jump) { s.jump = true; s.cut = s.t; s.x = 2520; s.v = 700; s.sfx("bell"); } s.v = lerp(s.v, 1250, dt * 0.9); s.jolt(7); s.once("sc", 0.4, () => s.sfx("screech")); s.sign = u < 1.5 ? "ARRIVING" : u < 2.4 ? "ARRIVED" : null; s.once("sc2", 1.2, () => s.sfx("screech")); s.once("h", 1.5, () => s.loseHat(s.x, -130, 500)); s.every("sp", 0.05, () => s.puff("spark", s.x - 40, -s.height(s.x), 4, { speed: 480, dir: Math.PI, spread: 1 })); if (s.x > 4320 && !s.g1) { s.g1 = 1; s.sfx("strike"); s.puff("plank", 4320, -90, 18, { speed: 700 }); } if (s.x > 6300) { if (!s.post) { s.post = s.t; s.sfx("boom"); s.jolt(34); s.puff("plank", 6400, -120, 22, { speed: 560 }); s.puff("dust", 6400, -60, 22, { speed: 460 }); for (let i = 0; i < 26; i++) s.fx.add({ kind: "plank", x: 6400, y: -200, vx: (Math.random() - 0.5) * 700, vy: -500 - Math.random() * 400, g: 300, life: 3.4, r: 9, vr: 5 }); s.length = Math.max(s.length, s.t + 2.6); s.sfx("bell", 0.6); } s.v = 0; s.x = 6350; s.bob.mood = "dizzy"; }
        },
      })[f]();
      this.x += this.v * dt;
    } else { const q = this.free; q.vy -= 560 * dt; q.x += q.vx * dt; q.y += q.vy * dt; this.x = q.x; this.rr = -Math.atan2(q.vy, q.vx) * 0.8; if (q.y < 40 && q.vy < 0) { if (!this.hit) { this.hit = this.t; this.crash(q.x, 0); this.length = this.t + 2.2; } q.y = 40; q.vx = q.vy = 0; this.rr = 0.3; this.bob.mood = "dizzy"; } }
    const y = this.free ? this.free.y : this.height(this.x); const z = this.free ? 0.8 : 1.05;
    this.camx = this.x + (this.v >= 0 ? 130 : -130); this.camy = -y - 60; this.want = { x: this.camx, y: this.camy + (this.free ? 60 : 0), z }; const k = 1 - Math.exp(-dt * 9); for (const q of ["x", "y"]) this.cam[q] = this.cut === this.t ? this.want[q] : lerp(this.cam[q], this.want[q], k);
    if (this.cam.y > -230) this.cam.y = -230;
  }
  drawComet(c) {
    const t = this.t, b = { ...this.bob, t }, { x: cx, y: cy, z } = this.cam;
    c.save(); c.setTransform(this.base ?? new DOMMatrix()); const im = this.art.night, w = 2100, h = 960; const px = clamp(640 - w / 2 - (cx - 1500) * 0.07, 1280 - w, 0), py = clamp(-250 - (cy + 330) * 0.24, 720 - h, 0); c.drawImage(im, px, py, w, h); if (this.free) { glow(c, 850, 210, 250, "240,240,200", 0.6); disc(c, 850, 210, 118, "#f3ecc8", 0); } c.restore();
    const x0 = cx - 760 / z, x1 = cx + 760 / z;
    c.fillStyle = "#1f3d2c"; c.fillRect(x0 - 50, 0, x1 - x0 + 100, 700); line(c, [[x0 - 50, 0], [x1 + 50, 0]], INK, 5);
    for (let gx = Math.floor(x0 / 420) * 420; gx < x1 + 300; gx += 420) { const s = 0.8 + ((gx / 420) & 1) * 0.35; if (gx < 6000 || gx > 6700) tent(c, gx, 0, s, (gx / 420) & 1); }
    M.popcornCart(c, -760, 0, 1.3, { t, hit: this.hit && this.fault === "chain" ? 1 : 0 });
    const end = this.fault === "brake" ? 4300 : 3560;
    M.trestle(c, (x) => this.height(x), Math.max(x0, -560), Math.min(x1, end), 0, { t });
    box(c, -330, -34, 520, 38, 3, "#6f4729"); c.save(); c.translate(-70, -300); box(c, -230, 0, 460, 54, 6, "#7b2b26"); text(c, "THE COMET", 0, 29, { size: 38, font: "Rye", color: "#ffdf9a" }); for (const q of [-215, 215]) { line(c, [[q, 54], [q, 268]], INK, 13); line(c, [[q, 54], [q, 268]], "#8a5a34", 7); } c.restore();
    if (end > 4000) { box(c, 3300, -34, 640, 38, 3, "#6f4729"); box(c, 3390, -300, 460, 54, 6, "#7b2b26"); text(c, "ARRIVALS", 3620, -271, { size: 38, font: "Rye", color: "#ffdf9a" }); for (const q of [3400, 3840]) line(c, [[q, -246], [q, -34]], "#8a5a34", 9); if (!this.g1) for (let i = 0; i < 6; i++) box(c, 4320 + i * 2, -210 + i * 34, 16, 32, 1, "#8a5a34"); c.save(); c.translate(6420, 0); box(c, -130, -250, 260, 250, 3, "#9b6a58"); poly(c, [[-155, -250], [155, -250], [90, -340], [-90, -340]], "#5b3b3b"); text(c, "POST OFFICE", 0, -220, { size: 30, font: "Rye", color: "#ffdf9a", stroke: INK, lw: 5 }); for (const e of [-80, 50]) box(c, e, -180, 46, 60, 2, "#ffe09a"); if (this.post) { c.beginPath(); c.moveTo(-134, 0); c.lineTo(-140, -110); c.lineTo(-96, -150); c.lineTo(-60, -96); c.lineTo(-20, -120); c.lineTo(-8, 0); c.closePath(); ink(c, "#1b1119", 4); } c.restore(); }
    if (this.lostWheel) { const q = this.lostWheel; q.x += q.v * this.dt; q.v -= 200 * this.dt; q.y = this.height(q.x); disc(c, q.x, -q.y - 14, 15, "#3b3634"); disc(c, q.x, -q.y - 14, 5, "#d9a441", 2); }
    if (this.cogY && this.u < 3) gear(c, 700 - this.u * 90, -this.height(600) + this.u * this.u * 210 - 180 * this.u, 40, this.u * 5, 12, "#8b8984", { missing: [2, 3], crack: true });
    const a = this.free ? this.rr : this.slope(this.x) + this.rr, y = this.free ? -this.free.y : -this.height(this.x);
    c.save(); c.translate(this.x, y); c.rotate(a); if (this.under) { c.translate(0, this.under * 8); c.rotate(Math.PI * this.under); }
    M.car(c, 0, -2, 1.25, b, { wheels: this.wheels, spin: this.x / 16, shell: this.shell });
    if (this.birdAt) { const k = this.birdAt; c.translate(118, -34 - (1 - k) * 260); disc(c, 0, -9, 13, "#c96a3a", 2.6, 11); disc(c, 9, -20, 8, "#c96a3a", 2.4); poly(c, [[16, -21], [27, -18], [16, -15]], "#d9a441", 2); disc(c, 11, -21, 1.8, INK, 0); poly(c, [[-10, -9], [-28, -16 + wob(t, k < 1 ? 7 : 0.5) * 8], [-9, -2]], "#a34d2a", 2.4); }
    c.restore();
    if (this.hatFly) { hardhat(c, this.hatFly.x, this.hatFly.y, 1.15, this.hatFly.rot); } this.fx.draw(c);
  }
}
function tent(c, x, y, s, alt) {
  c.save(); c.translate(x, y); c.scale(s, s); const A = alt ? "#2c6f73" : "#b5342b", B = "#e3cc9a";
  for (let i = 0; i < 6; i++) box(c, -90 + i * 30, -85, 30, 85, 0, i % 2 ? A : B, 2); for (let i = 0; i < 6; i++) poly(c, [[0, -180], [-105 + i * 35, -84], [-70 + i * 35, -84]], i % 2 ? A : B, 2); poly(c, [[-18, 0], [18, 0], [0, -66]], "#ffd58a", 2); glow(c, 0, -30, 90, "255,196,92", 0.6); poly(c, [[0, -180], [0, -205], [24, -195]], A, 2); c.restore();
}
void bulb;
