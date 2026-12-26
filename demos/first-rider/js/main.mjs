// First Rider. Screens, input and the running order; the rules live in rules.mjs.
import { PARTS, NIGHTS, MONEY, Week } from "./rules.mjs";
import { LINES, GROUPS, Script } from "./speech.mjs";
import { audio, start, applyVolume, preload, say, hush, level, sfx, machine, music } from "./audio.mjs";
import { MODELS, RIDE_NAMES } from "./models.mjs";
import { RideScene } from "./rides.mjs";
import { behind, weather } from "./town.mjs";
import { cell, drawMachine, wave, partIcon } from "./machine.mjs";
import { INK, clamp, ease, glow, text, line, box, Fx } from "./draw.mjs";

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const stage = $("#stage"), ui = $("#ui"), over = $("#over"), cap = $("#cap"), canvas = $("#c"), ctx = canvas.getContext("2d");
const wait = (ms) => new Promise((r) => setTimeout(r, ms / FR.speed));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NAMES = { palm: "Mr. Palm", greta: "Greta", twins: "The twins", odd: "Madame Odd", nils: "Nils" };
const VOICES = { ...NAMES, twinA: "One twin", twinB: "The other twin", bob: "Bob", old: "The note" };
const SPRITE = { palm: "palm", greta: "greta", twins: "twin", twinA: "twin", twinB: "twin", odd: "odd", nils: "nils", bob: "bob" };
const coins = (n) => (n < 0 ? `−${-n}` : String(n));
const min = (n) => `${n} minute${n === 1 ? "" : "s"}`;

// ---------- what is kept between visits ----------
const KEY = "first-rider";
const store = { save: null, book: {}, hats: 0, weeks: 0, best: 0, won: 0, volume: 0.8, muted: false, last: null };
try { Object.assign(store, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* private window */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private window */ } };
audio.settings.volume = store.volume; audio.settings.muted = store.muted;

// ---------- pictures ----------
const IMG = {};
const loadImg = (n) => new Promise((r) => { const i = new Image(); i.onload = () => { IMG[n] = i; r(i); }; i.onerror = () => r(null); i.src = `assets/img/${n}.webp`; });
const url = (n) => `assets/img/${n}.webp`;
const partUrl = (p, bad) => url(`part-${p}-${bad ? "bad" : "ok"}`);
function sprite(c, name, x, y, h, { flip = false, rot = 0, squash = 0 } = {}) { // standing on x, y
  const im = IMG[name]; if (!im) return;
  const k = h / 420, w = im.width * k, hh = im.height * k;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale((flip ? -1 : 1) * (1 + squash), 1 - squash); c.drawImage(im, -w / 2, -hh, w, hh); c.restore();
}
function cover(c, name, dx = 0, dy = 0, z = 1) { const im = IMG[name]; if (!im) { c.fillStyle = "#17303a"; c.fillRect(0, 0, 1280, 720); return; } const k = Math.max(1280 / im.width, 720 / im.height) * z, w = im.width * k, h = im.height * k; c.drawImage(im, (1280 - w) / 2 + dx, (720 - h) / 2 + dy, w, h); }

// ---------- one screen at a time ----------
let epoch = 0, scene = { draw() {} }, keys = {}, week = null, script = null, bill = null;
const FR = (window.FR = { speed: 1, get week() { return week; }, get scene() { return scene; }, screen: "", errors: [] });
window.addEventListener("error", (e) => FR.errors.push(e.message)); window.addEventListener("unhandledrejection", (e) => FR.errors.push(String(e.reason)));
function screen(name, html, draw, k = {}) {
  epoch++; FR.screen = name; ui.innerHTML = html; over.innerHTML = ""; scene = draw; keys = k; ui.dataset.screen = name; scene.t = 0;
  cap.dataset.at = ""; cap.style.bottom = ""; showLine(); return epoch;
}
const on = (q, fn, root = ui) => $$(q, root).forEach((b) => b.addEventListener("click", (e) => { start(); fn(b, e); }));

// ---------- speech ----------
let line_ = null, talk = 0, talkId = 0;
function showLine() {
  const l = line_ && LINES[line_], b = $(".bubble", ui);
  const inBubble = l && b && l.who !== "bob";
  if (inBubble) { b.hidden = false; b.textContent = l.text; } // an owner's words stay up during the inspection: they are the clue
  else if (l && b && FR.screen === "crash") b.hidden = true;
  cap.hidden = !l || inBubble || (l.who === "old");
  if (l && !cap.hidden) cap.innerHTML = `<i>${VOICES[l.who]}:</i>${esc(l.text)}`;
}
async function speak(ids) {
  const me = ++talkId; hush();
  for (const id of ids) {
    if (me !== talkId) return false;
    line_ = id; showLine();
    const slow = 700 + LINES[id].text.length * 62;
    let ok = false;
    if (FR.speed === 1) ok = await Promise.race([say(id).catch(() => null), wait(slow * 3 + 4000)]);
    if (me !== talkId) return false;
    if (ok !== true) await wait(slow);
  }
  if (me === talkId) { line_ = null; showLine(); }
  return true;
}
function quiet() { talkId++; line_ = null; hush(); showLine(); }
const speaker = () => (line_ ? LINES[line_].who : null);

// How an owner stands. The pose follows what he does, and nothing on screen says so.
function pose(owner, ride, who) {
  const base = ride ? still(owner, ride) : 1;
  const me = who ?? owner, talking = speaker() === me && talk > 0.16;
  if (ride?.tell || owner === "nils") return base;
  return talking ? 2 : base;
}
const still = (o, r) => r.tell ? 3 : o === "nils" ? (r.says.length ? 1 : 2) : 1; // and how he stood, for the card and the book
const stood = (o, n) => (o === "twins" ? ["", "transform:scaleX(-1)"] : [""]).map((t) => `<img src="${url(`${SPRITE[o]}-${n}`)}" alt="" style="${t}">`).join("");
function drawOwner(c, owner, x, y, h, t, { ride = null, shock = false } = {}) {
  const one = (who, px, flip, ph) => {
    const mine = speaker() === who, k = mine ? talk : 0;
    sprite(c, `${SPRITE[who]}-${shock ? 4 : pose(owner, ride, who)}`, px, y, h, { flip, squash: -k * 0.025 + Math.sin(t * 2 + ph) * 0.006, rot: mine ? Math.sin(t * 7) * 0.012 * (k > 0.1) : 0 });
  };
  if (owner === "twins") { one("twinA", x - h * 0.24, false, 0); one("twinB", x + h * 0.24, true, 2); } else one(owner, x, false, 0);
}

// ---------- small pictures ----------
const svg = (p, vb = 48) => `<svg viewBox="0 0 ${vb} ${vb}" fill="none" stroke="#1c1412" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  look: svg('<circle cx="20" cy="20" r="13" fill="#bfe0e4"/><path d="M30 30 42 42" stroke-width="7"/><path d="M13 18a8 8 0 0 1 7-6" stroke="#fff"/>'),
  listen: svg('<path d="M12 6c-5 0-5 16 3 20 8-4 8-20 3-20M15 26v8c0 10 18 10 18-2v-4"/><circle cx="33" cy="22" r="6" fill="#d9a441"/>'),
  repair: svg('<path d="M30 6a11 11 0 0 0-11 15L6 34a5 5 0 0 0 8 8l13-13A11 11 0 0 0 42 15l-7 6-7-2-1-7z" fill="#9aa0a2"/>'),
  clock: svg('<circle cx="24" cy="24" r="19" fill="#fffaf0"/><path id="hand" d="M24 24V11M24 24l8 5"/>'),
  coin: svg('<circle cx="24" cy="24" r="19" fill="#ffd25e"/><circle cx="24" cy="24" r="13"/><path d="M24 17v14M19 20h8M20 28h9"/>'),
  book: svg('<path d="M8 8h26a6 6 0 0 1 6 6v26H14a6 6 0 0 1-6-6z" fill="#2b2523"/><path d="M15 17h18M15 24h18" stroke="#efd9a7"/>'),
  sound: svg('<path d="M6 18v12h8l11 9V9L14 18z" fill="#1c1412"/><path d="M32 17c4 4 4 10 0 14M37 11c8 8 8 18 0 26"/>'),
  mute: svg('<path d="M6 18v12h8l11 9V9L14 18z" fill="#1c1412"/><path d="m32 18 11 12M43 18 32 30"/>'),
};
const muteBtn = $("#mute");
function showMute() { muteBtn.innerHTML = audio.settings.muted ? ICON.mute : ICON.sound; }
function toggleMute() { audio.settings.muted = store.muted = !audio.settings.muted; if (!store.muted && !store.volume) store.volume = audio.settings.volume = 0.8; keep(); start(); applyVolume(); showMute(); const v = $("#vol"); if (v) v.value = store.muted ? 0 : store.volume * 100; }
muteBtn.addEventListener("click", toggleMute); showMute();
const badges = () => `<div class="badge" id="clock" style="left:20px">${ICON.clock}<div><small>GATES OPEN IN</small><b></b></div></div><div class="badge" id="fund" style="right:20px">${ICON.coin}<div><small>FAIR FUND</small><b></b></div></div>`;
function badge() {
  const m = week.minutes, f = week.fund - week.spent, c = $("#clock b"), k = $("#fund b"); if (!c) return;
  for (const [el, v] of [[c, min(m)], [k, coins(f)]]) if (el.textContent !== v) { const b = el.closest(".badge"); if (el.textContent) { b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); } el.textContent = v; }
  const h = $("#hand"); k.style.color = f < 0 ? "#a3231a" : ""; if (h) h.setAttribute("transform", `rotate(${-m * 30} 24 24)`);
}
const layers = () => clamp(1 + (week?.tune ?? 0), 0, 6);

// ================= title =================
function title() {
  quiet(); music.set(1); music.rise();
  const s = store.save, tally = store.weeks ? `Weeks tried: ${store.weeks}. Best: ${store.won ? `all seven nights` : `night ${store.best + 1}`}. Hats lost: ${store.hats}.` : "Seven nights. About 25 minutes. Best with sound.";
  screen("title", `<div class="title"><h1>First<br>Rider</h1><p>You are the safety inspector of a travelling funfair.<br>You ride first on everything you approve.</p>
    <div class="row">${s ? `<button class="btn go" id="cont">Go on: night ${s.week.night + 1}</button>` : ""}<button class="btn ${s ? "alt" : "go"}" id="new">New week</button>${Object.keys(store.book).length ? `<button class="btn alt small" id="book">Black book</button>` : ""}</div>
    <label class="vol">Volume <input id="vol" type="range" min="0" max="100" value="${store.muted ? 0 : store.volume * 100}" aria-label="Volume"></label><p class="tally">${tally}</p></div>`,
  { fx: new Fx(), draw(c, dt) { this.t += dt; cover(c, "title", Math.sin(this.t * 0.35) * 7, Math.sin(this.t * 0.5) * 5, 1.03); for (let i = 0; i < 14; i++) glow(c, 520 + ((i * 173) % 760), 560 + ((i * 61) % 150), 34, "255,190,90", 0.22 + 0.2 * Math.sin(this.t * 1.7 + i * 1.9)); } },
  { Enter: () => $("#cont, #new", ui).click() });
  on("#new", newWeek); on("#cont", () => resume()); on("#book", () => book());
  $("#vol").addEventListener("input", (e) => { start(); store.volume = e.target.value / 100; store.muted = audio.settings.muted = store.volume === 0; audio.settings.volume = store.volume; applyVolume(); showMute(); keep(); });
}
function newWeek() {
  const seed = (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0;
  week = new Week(FR.seed ?? seed, { first: store.weeks === 0 }); week.tune = 0; script = new Script(); store.weeks++;
  arrival();
}
function resume() { week = Week.load(structuredClone(store.save.week)); script = new Script(structuredClone(store.save.used)); arrival(); }

// Which telling of the week this is: every other week has its own, and after a win the old inspector writes.
const again = () => store.weeks % 2 === 0, telling = () => (store.won ? "C" : again() ? "B" : "");

// ================= arrival =================
function arrival() {
  store.save = { week: week.save(), used: structuredClone(script.used) }; store.best = Math.max(store.best, week.night); keep(); // before the night is dealt, so that a reload deals the same night
  week.startNight(); bill = null; music.set(layers()); music.rise(); music.volume(0.9);
  for (const r of week.rides) { r.lines = script.greeting(r); preload(r.lines); }
  const n = NIGHTS[week.night], first = week.night === 0, w = lotScene();
  screen("arrival", `<img class="queue" src="${url("queue-1")}" alt=""><div class="arrive paper"><p>Night ${week.night + 1} of 7</p><h2>${n.town}</h2>
    <p>${n.rides} rides. ${min(n.minutes)} until the gates open.</p><p>${week.fund} coins in the tin. A night on the road costs ${MONEY.upkeep}.${first ? "<br>Below zero in the morning, and the fair is sold." : ""}</p>${first ? "<p>Check each ride, then stamp it OPEN or CLOSED.<br>You ride first on every ride you open.</p>" : ""}<button class="btn go" id="go">${first ? "Start the inspection" : "Inspect"}</button></div>`, w, { Enter: () => $("#go").click(), " ": () => $("#go").click() });
  on("#go", () => { sfx("gate"); quiet(); lot(); });
  speak([GROUPS[again() ? "bobNightB" : "bobNight"][week.night]]);
}

// ================= the row of rides =================
const TALL = { carousel: 600, ferris: 535, ghost: 480, waltzer: 460, comet: 430 }, WIDE = { carousel: 530, ferris: 520, ghost: 580, waltzer: 690, comet: 570 };
const slotOf = (i, n) => { const w = 1220 / n; return { x: 30 + i * w, w, cx: 30 + (i + 0.5) * w }; };
function rideAt(c, r, x, y, s, t, lit = 1) { c.save(); c.translate(x, y); c.scale(s, s); MODELS[r.kind](c, { t, lit, rot: r.kind === "comet" ? 0 : 0.4 + t * 0.05, bobSeat: null }); c.restore(); }
function lotScene() {
  return { draw(c, dt) {
    this.t += dt; cover(c, "lot", 0, -8, 1.03); const n = week.rides.length, night = bill ? bill.night : week.night; behind(c, night, this.t);
    week.rides.forEach((r, i) => {
      const q = slotOf(i, n), s = Math.min((q.w * (n > 3 ? 1.1 : 0.86)) / WIDE[r.kind], 400 / TALL[r.kind]), back = n > 3 && i % 2 ? 16 : 0;
      if (this.hot === i) glow(c, q.cx, 420, q.w * 0.8, "255,205,120", 0.55);
      rideAt(c, r, q.cx - (n > 3 ? q.w * 0.06 : 0), 556 - back, s, this.t + i * 3, r.stamp === "closed" ? 0 : 1);
      const h = n > 4 ? 118 : 138; drawOwner(c, r.owner, q.cx + q.w * 0.27, 606, r.owner === "twins" ? h * 0.92 : h, this.t + i, { ride: r });
    });
    weather(c, night, this.t);
  } };
}
function lot() {
  const n = week.rides.length, done = week.ready(), left = week.rides.filter((r) => !r.stamp).length, sc = lotScene();
  screen("lot", badges() + week.rides.map((r, i) => {
    const q = slotOf(i, n);
    return `<button class="slot" data-i="${i}" style="left:${q.x}px;width:${q.w}px;top:130px;height:534px" aria-label="${RIDE_NAMES[r.kind]}, ${NAMES[r.owner]}">${r.stamp ? `<span class="mark ${r.stamp}" style="left:${q.w / 2 - 90}px;top:210px">${r.stamp.toUpperCase()}</span>` : ""}<span class="sign paper"><b>${RIDE_NAMES[r.kind]}</b>${NAMES[r.owner]}</span></button>`;
  }).join("") + `<button class="btn alt small" id="book" style="position:absolute;left:270px;top:26px">Black book</button>
  <div class="foot${done ? " top" : ""}">${done ? `<button class="btn go" id="gates">Open the gates</button>` : `<span style="color:#fff1cf;text-shadow:0 2px 4px #000">${left === n ? "Walk up to a ride." : `${left} still to stamp.`}</span>`}</div>`,
  sc, { b: book, ...Object.fromEntries(week.rides.map((_, i) => [String(i + 1), () => inspect(i)])), Enter: () => $("#gates")?.click() });
  badge(); on(".slot", (b) => { sfx("click"); inspect(+b.dataset.i); }); on("#book", book); on("#gates", () => { sfx("gate"); gates(); });
  $$(".slot").forEach((b) => { b.onmouseenter = b.onfocus = () => { sc.hot = +b.dataset.i; }; b.onmouseleave = b.onblur = () => { sc.hot = null; }; });
}

// ================= inspection =================
function inspect(i) {
  const ride = week.rides[i], lesson = store.weeks <= 1 && week.night === 0;
  let heardNow = false, tool = "look", hot = null, running = 0, stopNoise = null, stamped = false;
  const S = { a: 0, bob: 1, wave: 0, fx: new Fx(), draw(c, dt) {
    this.t += dt; const run = running > 0 ? 1 : 0; running = Math.max(0, running - dt); this.run = (this.run ?? 0) + (run - (this.run ?? 0)) * Math.min(1, dt * 5); this.a += dt * (0.25 + this.run * 7);
    cover(c, "inspect", 0, -16, 1.05); behind(c, week.night, this.t); weather(c, week.night, this.t);
    const s = Math.min(368 / TALL[ride.kind], 1.05); c.save(); c.translate(610, 392); c.scale(s, s); if (ride.kind === "comet") c.scale(1.12, 1.12);
    MODELS[ride.kind](c, { t: this.t, lit: 1, rot: 0.4 + this.a * 0.16, swing: 0.06 + this.run * 0.3, spin: Array.from({ length: 6 }, (_, k) => Math.sin(this.a * 0.3 + k) * (0.4 + this.run)), pos: -150 + ((this.a * 14) % 300) * (ride.kind === "comet" ? this.run : 0), bobSeat: null }); c.restore();
    drawMachine(c, { kind: ride.kind, t: this.t, a: this.a, run: this.run, hot });
    sprite(c, `bob-${this.bob}`, 122, 612, 152, { squash: Math.sin(this.t * 1.8) * 0.007 });
    drawOwner(c, ride.owner, ride.owner === "twins" ? 1118 : 1130, 640, ride.owner === "twins" ? 296 : 322, this.t, { ride });
    this.fx.step(dt); this.fx.draw(c); drawClip(ride, running > 0 ? 1 - running / 4.2 : 1);
  } };
  const parts = PARTS.map((p) => { const q = cell(p); return `<button class="part" data-p="${p}" style="left:${q.x + 3}px;top:${q.y + 6}px;width:${q.w - 6}px;height:${q.h - 2}px"><span class="tag" hidden></span><span class="plate">${p}</span></button>`; }).join("");
  screen("inspect", badges() + `<div class="name"><h2>${RIDE_NAMES[ride.kind]}</h2><span>${NAMES[ride.owner]}</span></div>
    <div class="clip paper"><canvas width="400" height="568"></canvas></div>${parts}
    <button class="owner" id="owner" style="left:1020px;top:330px;width:230px;height:240px" aria-label="Ask ${NAMES[ride.owner]} again" title="Ask again"></button><div class="bubble" style="bottom:${ride.owner === "twins" ? 392 : 418}px" hidden></div>
    <div class="tools">${[["look", "LOOK", "1 min"], ["listen", "LISTEN", "3 min"], ["repair", "REPLACE", "1 min, 40 coins"]].map(([k, n, s], j) => `<button class="tool" data-t="${k}"><kbd>${j + 1}</kbd>${ICON[k]}<b>${n}</b><small>${s}</small></button>`).join("")}</div>
    <div class="hint"></div><div class="stamps"><button class="stampbtn o">OPEN</button><button class="stampbtn c">CLOSED</button></div>
    <div class="nav"><button class="btn alt small" id="back" title="Back to the rides (Esc)">← Rides</button><button class="btn alt small" id="book" title="Black book (B)">Book</button></div>`, S,
  { 1: () => use("look"), 2: () => use("listen"), 3: () => use("repair"), o: () => stamp(true), c: () => stamp(false), b: book, Escape: () => ($(".dim") ? close() : back()) });
  const me = epoch;
  function refresh() {
    badge();
    for (const b of $$(".part")) { const st = ride.looked[b.dataset.p], t = $(".tag", b); t.hidden = !st; if (st) { t.className = `tag ${st}`; t.textContent = { ok: "fine", bad: "broken", new: "new" }[st]; } b.classList.toggle("new-cursor", tool === "repair"); }
    for (const b of $$(".tool")) { b.disabled = !week.can(b.dataset.t); b.classList.toggle("on", b.dataset.t === tool && !b.disabled); }
    $(".hint").textContent = !week.can("look") ? "No time left. Stamp it." : tool === "repair" ? (week.fund - week.spent < 40 ? "Click the part to replace. You are buying it on credit." : "Click the part you want to replace.") : lesson && heardNow && ride.heard !== "fine" && !Object.values(ride.looked).some((x) => x !== "ok") ? "Find the same shape on your clipboard. It belongs to two parts." : lesson && !Object.keys(ride.looked).length ? "Click a part to look at it. Listening tells you which two parts to look at." : "";
  }
  function back() { if (stamped) return; stopNoise?.(); quiet(); lot(); }
  function use(k) {
    if (stamped || running > 0 || !week.can(k)) { sfx("bad"); return; }
    if (k !== "listen") { tool = k; sfx("click"); refresh(); return; }
    close(); week.listen(ride); sfx("winddown", 3.6); running = 4.2; heardNow = true; S.bob = 3; stopNoise = machine(ride.heard, 4.2); refresh();
    setTimeout(() => { if (me === epoch) S.bob = 1; }, 4300);
  }
  function part(p) {
    if (stamped) return;
    if (tool === "repair") return repair(p);
    if (ride.looked[p]) return lens(p, false); // looking again at what you have already seen is free
    if (week.look(ride, p) === null) { sfx("bad"); return; }
    lens(p, true);
  }
  function lens(p, fresh) {
    const st = ride.looked[p], bad = st === "bad"; sfx(bad ? "bad" : "click"); refresh();
    over.innerHTML = `<div class="dim"><div class="lens"><div class="glass" style="background-image:url(${partUrl(p, bad)})"></div><div class="side paper"><h2>The ${p}</h2><p>${bad ? "That should not look like that." : st === "new" ? "New. Still has the price on it." : "Nothing wrong with it."}</p>${st === "new" ? "" : `<button class="btn ${bad ? "go" : "alt"} small" id="fix" ${week.can("repair") ? "" : "disabled"}>Replace: 1 min, 40 coins</button>`}<button class="btn small ${bad ? "alt" : ""}" id="close">Back</button></div></div></div>`;
    on("#fix", () => repair(p), over); on("#close", close, over); $(".dim").addEventListener("click", (e) => { if (e.target.classList.contains("dim")) close(); }); $("#close").focus({ preventScroll: true });
    if (bad && fresh) speak(script.react(ride.owner, "Found"));
  }
  function repair(p) {
    if (ride.looked[p] === "new") { sfx("bad"); return; }
    const r = week.repair(ride, p); if (r === null) { sfx("bad"); return; }
    close(); tool = "look"; sfx("wrench"); sfx("pay", 0.6); const q = cell(p); S.fx.burst("spark", q.cx, q.cy, 22, { speed: 320 }); refresh(); if (r === "fixed") sfx("good", 0.7);
    $(".hint").textContent = r === "fixed" ? `The old ${p} was broken. This one is new.` : `The old ${p} was fine. This one is fine and new.`;
  }
  function close() { over.innerHTML = ""; }
  async function stamp(open) {
    if (stamped) return; stamped = true; stopNoise?.(); running = 0; close(); week.stamp(ride, open); S.bob = 2;
    const w = open ? "open" : "closed"; ui.insertAdjacentHTML("beforeend", `<div class="thump ${w}">${w.toUpperCase()}</div>`);
    setTimeout(() => { sfx("stamp"); ui.classList.remove("shake"); void ui.offsetWidth; ui.classList.add("shake"); }, 200 / FR.speed);
    if (!open) speak(script.react(ride.owner, "Closed")); else quiet();
    await wait(open ? 1050 : 1500); if (me === epoch) lot();
  }
  on(".part", (b) => part(b.dataset.p)); on(".tool", (b) => use(b.dataset.t)); on(".stampbtn", (b) => stamp(b.classList.contains("o"))); on("#back", back); on("#book", book); on("#owner", () => speak(ride.lines));
  $$(".part").forEach((b) => { b.onmouseenter = b.onfocus = () => { hot = b.dataset.p; }; b.onmouseleave = b.onblur = () => { hot = null; }; });
  refresh(); speak(ride.lines);
}
// The clipboard: what you heard, and which shape belongs to which two parts.
function drawClip(ride, upto) {
  const cv = $(".clip canvas"); if (!cv) return; const c = cv.getContext("2d"); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 200, 284);
  box(c, 60, 0, 80, 16, 4, "#8d9294", 2.4); text(c, "THIS MACHINE", 100, 30, { size: 17, font: "Rye" });
  box(c, 8, 42, 184, 58, 5, "#fffaf0", 2.4);
  if (ride.heard) wave(c, 14, 71, 172, 50, ride.heard, { span: 2.4, upto, color: "#a3231a" }); else text(c, "not heard yet", 100, 71, { size: 19, color: "#9a8a72" });
  [["squeal", "belt", "bearing"], ["tick", "cog", "chain"], ["hum", "motor", "brake"], ["fine"]].forEach(([k, a, b], i) => {
    const y = 128 + i * 42; line(c, [[8, y - 21], [192, y - 21]], "rgba(28,20,18,.25)", 1.4); wave(c, 10, y, 84, 32, k, { span: 1.72, lw: 1.7 });
    if (a) { partIcon(c, a, 122, y, 15); partIcon(c, b, 168, y, 15); } else line(c, [[132, y], [142, y + 9], [160, y - 11]], "#2f7a3a", 5);
  });
}

// ================= the first rides =================
let rideLog = [], fineRides = 0;
async function gates() {
  quiet(); bill = week.settle(); rideLog = week.rides; const tuneBefore = week.tune;
  for (const r of rideLog) (store.book[r.owner] ??= []).push({ said: r.lines, part: r.truth, kind: r.kind, pose: still(r.owner, r) });
  for (const k of Object.keys(store.book)) store.book[k] = store.book[k].slice(-14);
  store.last = { night: bill.night };
  if (week.over) store.save = null; else store.save = { week: week.save(), used: structuredClone(script.used) };
  if (week.over === "won") store.won++;
  keep(); // before the rides, so that a reload does not undo a crash
  ++epoch; let tune = tuneBefore, first = true;
  for (const r of rideLog) {
    if (r.stamp !== "open") continue;
    const e = await rideOn(r, first); first = false; if (e !== epoch) return;
    if (r.crashed) { tune = Math.max(-1, tune - 1); const k = await crashCard(r); if (k !== epoch) return; } else tune = Math.min(5, tune + 1);
    week.tune = tune; music.set(layers()); music.rise();
  }
  if (store.save) store.save = { week: week.save(), used: structuredClone(script.used) };
  keep(); if (bill.night === 6 && week.over !== "lost") await oldStamp(); till();
}
function rideOn(r, first) {
  return new Promise((done) => {
    const fault = r.fault, name = NAMES[r.owner];
    const sc = new RideScene({ kind: r.kind, fault, sfx, art: { lot: IMG.lot, night: IMG.night, ghost: IMG.ghost ?? IMG.night }, owner: (c, x, y, s, rot) => { c.save(); c.translate(x, y); c.rotate(rot); drawOwner(c, r.owner, 0, 0, 300 * s, sc.t, { shock: true }); c.restore(); } });
    let bannered = false, shout = "", finished = false;
    const wrap = { scene: sc, draw(c, dt) {
      const k = c.getTransform(); sc.base = k; for (let q = dt * FR.speed; q > 0; q -= 0.05) sc.update(Math.min(q, 0.05)); sc.draw(c); if (r.kind !== "ghost" && !sc.air) { c.save(); weather(c, bill.night, sc.t); c.restore(); }
      if (sc.t > 2.1 && !this.named) { this.named = 1; $(".ridename").style.opacity = 0; }
      if (fault && sc.u > 0.35 && !bannered) { bannered = true; sfx("stamp"); music.sink(); $(".ridename")?.remove(); ui.insertAdjacentHTML("beforeend", `<div class="banner">YOU SIGNED THIS</div>`); }
      if ((sc.sign ?? "") !== shout) { shout = sc.sign ?? ""; $(".shout")?.remove(); if (shout) ui.insertAdjacentHTML("beforeend", `<div class="shout">${esc(shout)}</div>`); }
      if (!fault && sc.t > 3.4 && !this.said) { this.said = 1; sfx("cheer"); speak(fineRides++ % 2 ? script.react(r.owner, "Ok") : [script.take(r.kind === "ghost" ? "bobGhost" : "bobFine")]); }
      if (sc.over && !finished) end();
    } };
    const end = () => { if (finished) return; finished = true; done(me); };
    const me = screen("ride", `<div class="ridename paper">${first ? "The first ride of the evening is yours." : "Front seat: you."}<h2>${RIDE_NAMES[r.kind]}</h2>${name}</div><button class="stopbtn">STOP<small>space</small></button><button class="btn alt small skip">Skip</button>`, wrap, { " ": () => stop(), Escape: () => end(), Enter: () => end() });
    cap.style.bottom = "24px";
    function stop() {
      const b = $(".stopbtn"); if (!b || b.classList.contains("gone")) return; const res = sc.stop(); if (res === null) return; sfx("clank"); b.classList.add("down");
      if (res === "early") { setTimeout(() => b.classList.remove("down"), 220); wrap.said = 1; speak([script.take("bobNeedless")]); return; }
      if (res === "fine") { wrap.said = 1; speak([script.take("bobNeedless")]); } if (res === "saved") sfx("good"); if (fault) { setTimeout(() => b.classList.add("gone"), 120); speak([script.take("bobStop")]); }
    }
    on(".stopbtn", stop); on(".skip", end); quiet();
    if (first) speak([script.take("bobBefore")]);
    r.saved = () => sc.hatSaved;
  });
}
function said(r) { return r.lines.map((id) => `<q>${esc(LINES[id].text)}</q>`).join(""); }
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
function youDid(r) {
  const p = r.fault, looked = Object.keys(r.looked).filter((k) => r.looked[k] === "ok"), fresh = r.repaired;
  const out = [];
  if (r.looked[p] === "bad") return `You looked at the ${p}. You saw it. You signed anyway.`;
  if (looked.length) out.push(`You looked at the ${list(looked)}.`);
  if (fresh.length) out.push(`You replaced the ${list(fresh)}.`);
  if (r.heard && r.heard !== "fine") return `You heard it. ${out.join(" ")} You never looked at the ${p}. You signed anyway.`;
  out.push(out.length ? `Not the ${p}.` : "You did not look at anything."); return out.join(" ");
}
function crashCard(r) {
  return new Promise((done) => {
    const p = r.fault, saved = r.saved?.(), last = scene; if (!saved) { store.hats++; week.hats++; }
    const S = { draw(c, dt) { this.t += dt; last.scene.draw(c); c.fillStyle = "rgba(14,8,14,.35)"; c.fillRect(0, 0, 1280, 720); const k = ease(clamp(this.t * 2.2)); const im = IMG["crowd-1"]; if (im) c.drawImage(im, 40, 760 - 190 * k, 1200 * 0.6, 1200 * 0.6 * (im.height / im.width)); drawOwner(c, r.owner, 1108, 712 + (1 - k) * 340, r.owner === "twins" ? 240 : 290, this.t, { shock: true }); } };
    const me = screen("crash", `<div class="dim" style="background:none;place-items:start;padding:34px 0 0 34px"><div class="card paper"><div class="photo" style="background-image:url(${partUrl(p, true)})"></div>
      <h2>It was the ${p}.</h2><h3>${NAMES[r.owner]} said</h3><div class="saying"><div>${said(r)}</div><span class="stood">${stood(r.owner, still(r.owner, r))}</span></div><h3>What you did</h3><div class="did">${youDid(r)}</div>
      <div class="acts"><span>Hat: ${saved ? "saved" : "lost"}. Damage: <span class="fine">${MONEY.crash}</span></span><button class="btn go" id="next">Dust yourself off</button></div></div></div><div class="bubble" style="bottom:${r.owner === "twins" ? 270 : 316}px;width:262px" hidden></div>`, S, { Enter: () => fin(), " ": () => fin() });
    const fin = () => { quiet(); done(me); }; on("#next", fin);
    speak([...script.react(r.owner, "Shock"), script.take("bobCrash")]);
  });
}

// ================= night seven: what was in the front seat =================
function oldStamp() {
  return new Promise((done) => {
    music.volume(0.4); const later = store.won > 1, note = GROUPS[later ? "noteB" : "note"][0]; // store.won already counts tonight
    screen("stamp", `<div class="letter paper"><p>In the front seat of the last ride, under the bar, somebody has left ${later ? "another" : "a"} stamp. There is a note.</p><p style="margin-top:14px">${esc(LINES[note].text).replace("P S.", "<br>P.S.")}</p><button class="btn" id="next">Keep the stamp</button></div>`,
      { draw(c, dt) { this.t += dt; cover(c, "stamp", -130 + this.t * 1.2, 0, 1.24); glow(c, 210, 90, 330, "255,190,90", 0.25 + 0.05 * Math.sin(this.t * 9)); } }, { Enter: () => fin() });
    const fin = () => { quiet(); music.volume(0.9); done(); }; on("#next", fin); speak([note]);
  });
}

// ================= the till =================
function till() {
  const b = bill, rows = [["In the tin", b.before], [`Tickets, ${b.open} ride${b.open === 1 ? "" : "s"}`, b.tickets], ["Spare parts", -b.repairs], ["Damage", -b.damages], ["Wages, diesel, field", -b.upkeep]];
  const trust = b.trust >= 1.1 ? "The town trusts the fair. The queue is long." : b.trust > 0.95 ? "The town turned up." : b.trust > 0.7 ? (b.crashed ? "Word gets round. The queue was shorter." : "They have not forgotten the last crash. The queue was shorter.") : "Hardly anybody came. They have heard.";
  const res = rideLog.map((r) => {
    const img = r.truth ? `style="background-image:url(${partUrl(r.truth, true)})"` : "", won = r.truth && r.repaired.includes(r.truth);
    const t = r.crashed ? `Opened. The ${r.truth} let go.` : r.stamp === "closed" ? (r.truth && !won ? `Closed. The ${r.truth} was broken.` : won ? `Closed, after you had mended the ${r.truth}.` : "Closed. There was nothing wrong with it.") : won ? `Opened. You had mended the ${r.truth}.` : "Opened. Nothing was wrong.";
    return `<div class="r"><i ${img}>${r.truth ? "" : "✓"}</i><div><b>${RIDE_NAMES[r.kind]}</b><br>${NAMES[r.owner]}</div><span>${t}</span></div>`;
  }).join("");
  const lastNight = !!week.over, g = lastNight ? [] : ["", "a", "b"].flatMap((x) => GROUPS[`gossip${telling()}${b.night + 1}${x}`] ?? []);
  const who = g[0] && LINES[g[0]].who, own = who?.startsWith("twin") ? "twins" : who;
  const S = { draw(c, dt) { this.t += dt; cover(c, "till"); glow(c, 60, 40, 460, "255,190,90", 0.2 + 0.03 * Math.sin(this.t * 8)); if (own) drawOwner(c, own, 640, 700, own === "twins" ? 165 : 185, this.t); } };
  const me = screen("till", `<div class="receipt paper"><h2>${NIGHTS[b.night].town}</h2>${rows.map(([n, v], i) => `<div class="l" data-r="${i}" style="visibility:hidden"><span>${n}</span><b class="${v < 0 ? "neg" : i ? "pos" : ""}">${i && v > 0 ? "+" : ""}${coins(v || 0)}</b></div>`).join("")}<div class="l sum" data-r="5" style="visibility:hidden"><span>Left</span><b class="${b.after < 0 ? "neg" : ""}">${coins(b.after)}</b></div><p style="margin-top:12px;font-size:22px;visibility:hidden" data-r="6">${b.after < 0 ? "That is less than nothing." : trust}</p></div>
    <div class="found paper"><h2>What it was</h2>${res}</div>${g.length ? `<div class="gossip"><div class="bubble" hidden></div></div>` : ""}<div class="till-go"><button class="btn go" id="next">${week.over === "lost" ? "Oh" : week.over === "won" ? "Watch the sun come up" : `Drive to ${NIGHTS[week.night].town}`}</button></div>`,
  S, { Enter: () => $("#next").click(), " ": () => $("#next").click(), b: book });
  on("#next", () => { quiet(); if (week.over === "lost") lose(); else if (week.over === "won") win(); else arrival(); });
  (async () => { for (let i = 0; i < 7; i++) { await wait(i ? 260 : 350); if (me !== epoch) return; const el = $(`[data-r="${i}"]`); el.style.visibility = ""; if (i < 5 && rows[i][1]) sfx(rows[i][1] > 0 ? "coin" : "pay"); if (i === 5) sfx(b.after < 0 ? "bad" : "good"); } if (g.length) { await wait(400); if (me === epoch) speak(g); } })();
}

// ================= the end of the week =================
const stats = () => `<p>Nights: ${week.history.length} of 7. Crashes: ${week.crashes}. Hats lost: ${week.hats}.</p>`;
function lose() {
  music.sink(); screen("lose", `<div class="end paper" style="left:36px;top:56px;width:450px"><h1>Sold</h1><p>The fair could not pay its bills.</p>${stats()}<p>The owners have found another fair. They need an inspector.</p><div class="row"><button class="btn go" id="new">New week</button><button class="btn alt" id="home">Title</button></div><button class="btn alt small" id="book" style="margin-top:14px">Black book</button></div>`,
    { draw(c, dt) { this.t += dt; cover(c, "lose"); c.save(); c.translate(1280 * 0.518, 720 * 0.245); c.rotate(-0.19); text(c, "SOLD", 0, 0, { size: 62, font: "Rye", color: "#f1e3bf", stroke: INK, lw: 9 }); c.restore(); for (let i = 0; i < 80; i++) { const x = (i * 577.3 + this.t * 130) % 1400 - 60, y = (i * i * 41.7 + this.t * 800) % 800 - 40; line(c, [[x, y], [x - 4, y + 20]], "rgba(220,232,240,.4)", 1.6); } } },
    { Enter: () => $("#new").click(), b: book });
  on("#new", newWeek); on("#home", title); on("#book", book); speak(GROUPS[again() ? "bobLoseB" : "bobLose"]);
}
function win() {
  music.set(6); music.rise();
  screen("win", `<div class="end paper" style="left:50%;margin-left:-330px;top:12px;width:660px;padding:14px 30px 20px"><h1>Still standing</h1>${stats()}<p>Money in the tin: ${coins(week.fund)}. ${["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][store.won + 1] ?? store.won + 1} stamps.</p><div class="row"><button class="btn go" id="new">Another week</button><button class="btn alt" id="home">Title</button><button class="btn alt small" id="book">Black book</button></div></div>`,
    { draw(c, dt) { this.t += dt; cover(c, "win", 0, 34 - 10 * ease(this.t / 8), 1.12); glow(c, 640, 330, 420, "255,214,130", 0.3 + 0.05 * Math.sin(this.t)); } }, { Enter: () => $("#new").click(), b: book });
  on("#new", newWeek); on("#home", title); on("#book", book); speak(GROUPS[store.won > 1 ? "bobWinB" : "bobWin"]);
}

// ================= the black book =================
// What they said, and what it was. Drawing conclusions is the player's job.
function book() {
  if ($(".dim", over)) { over.innerHTML = ""; return; }
  sfx("paper");
  const col = (o) => { const es = (store.book[o] ?? []).slice(-8).reverse(); return `<div class="col"><header>${NAMES[o]}</header>${es.length ? es.map((e) => `<div class="e"><span class="stood">${stood(o, e.pose ?? 1)}</span>${e.said.map((id) => `“${esc(LINES[id]?.text ?? "")}”`).join("<br>")}<div><i ${e.part ? `style="background-image:url(${partUrl(e.part, true)})"` : ""}></i>${e.part ? `the ${e.part}` : "nothing wrong"}</div></div>`).join("") : `<div class="e">Nothing yet.</div>`}</div>`; };
  over.innerHTML = `<div class="dim"><div class="book paper"><div class="top"><h2>What they said, and what it was</h2><button class="btn small" id="close">Close</button></div><div class="cols">${Object.keys(NAMES).map(col).join("")}</div></div></div>`;
  on("#close", () => { over.innerHTML = ""; sfx("paper"); }, over); $(".dim", over).addEventListener("click", (e) => { if (e.target.classList.contains("dim")) over.innerHTML = ""; });
}

// ================= loop, keys, size =================
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === "m") return toggleMute();
  const el = document.activeElement; if ((k === "Enter" || k === " ") && el?.tagName === "BUTTON" && el !== muteBtn && FR.screen !== "ride") return; // the button gets the key
  if (el?.tagName === "INPUT" && k !== "Enter") return;
  if ($(".book", over) && k === "Escape") { over.innerHTML = ""; return; }
  if ($(".book", over) && k !== "b") return;
  if (keys[k]) { e.preventDefault(); start(); keys[k](); }
});
let scale = 1;
function fit() {
  scale = Math.min(innerWidth / 1280, innerHeight / 720); stage.style.transform = `scale(${scale}) translate(-50%,-50%)`;
  const k = Math.min(2, Math.max(1, scale * (window.devicePixelRatio || 1))); canvas.width = Math.round(1280 * k); canvas.height = Math.round(720 * k); canvas.k = k;
}
addEventListener("resize", fit); fit();
let before = 0;
function frame(now) {
  requestAnimationFrame(frame); // first, so that one bad frame is not the last
  const dt = Math.min(0.05, (now - before) / 1000); before = now;
  const l = level(); talk += (l - talk) * (l > talk ? 0.6 : 0.25);
  ctx.setTransform(canvas.k, 0, 0, canvas.k, 0, 0); ctx.globalAlpha = 1; scene.draw(ctx, dt);
}
const NEED = ["title", "lot", "inspect", "night", "ghost", "till", "stamp", "lose", "win", "crowd-1", "queue-1", ...["bob", "palm", "greta", "twin", "odd", "nils"].flatMap((n) => [1, 2, 3, 4].map((i) => `${n}-${i}`))];
ui.innerHTML = `<div class="title"><h1>First<br>Rider</h1></div>`;
await Promise.all([document.fonts.load("20px Rye"), document.fonts.load("20px Hand"), ...NEED.map(loadImg)]);
for (const p of PARTS) for (const s of ["ok", "bad"]) loadImg(`part-${p}-${s}`);
title(); requestAnimationFrame(frame); FR.ready = true;
Object.assign(FR, { title, inspect, book, till, lose, win, store });
