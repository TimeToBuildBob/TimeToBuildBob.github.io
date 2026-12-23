// Run with: node --test tests/test_paperthin.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, dirname } from "node:path";

const src = join(dirname(fileURLToPath(import.meta.url)), "../demos/paperthin/src");
const load = (f) => import(pathToFileURL(join(src, f)).href);
const G = await load("sim.js");
const T = await load("traffic.js");

test("blackjack against a dealer natural pushes instead of losing the stake", () => {
  const s = G.newGame(1);
  s.bj = { bet: 50, player: [11, 10], dealer: [11, 10], phase: "player", result: null, payout: 0 };
  const before = s.cash;
  G.bjStand(s);
  assert.equal(s.bj.result, "push");
  assert.equal(s.bj.payout, 50);
  assert.equal(s.cash, before + 50);
});

test("informing on Shady keeps the wary price even after his friendly story beat sets shadyFriend", () => {
  const s = G.newGame(1);
  const id = Object.keys(s.contraband.prices)[0];
  const base = G.contrabandBuyPrice(s, id);
  s.flags.shadyWary = true;
  s.flags.shadyFriend = true; // story.js beat 2 choice 0: fx.flag = 'shadyFriend'
  assert.equal(G.contrabandBuyPrice(s, id), Math.max(1, Math.round(s.contraband.prices[id] * 1.1)));
  assert.ok(G.contrabandBuyPrice(s, id) >= base);
});

test("a car hit never reports loose change that was not taken", () => {
  const s = G.newGame(1);
  s.cash = 0.6; // fractional cash: Math.round(0.6) === 1 used to claim a $1 loss spendCash refused
  const r = G.hitByCar(s, 100);
  assert.equal(r.lost, 0);
  assert.equal(s.cash, 0.6);
  assert.ok(!/loose change/.test(r.msg));
  const t = G.newGame(1);
  t.cash = 500;
  const r2 = G.hitByCar(t, 100);
  assert.equal(t.cash, 500 - r2.lost);
});

test("a scheduled car does not spawn on top of the player", () => {
  const tod = 8 * 60; // morning rush: c1 comes on shift
  const probe = T.createTraffic("paperthin");
  T.syncTraffic(probe, "paperthin", tod);
  const car = probe.cars.find((c) => c.def.id === "c1");
  assert.ok(car, "c1 is on shift at 08:00");
  const onTop = T.createTraffic("paperthin");
  T.syncTraffic(onTop, "paperthin", tod, { x: car.x, y: car.y });
  assert.ok(!onTop.cars.some((c) => c.def.id === "c1"), "c1 held back while the player stands at its spawn point");
  T.syncTraffic(onTop, "paperthin", tod, { x: car.x + 5000, y: car.y + 5000 });
  assert.ok(onTop.cars.some((c) => c.def.id === "c1"), "c1 appears once the player has moved away");
});

test("losing a fight takes the energy the result reports", () => {
  const s = G.newGame(1);
  s.stats.str = 0; s.stats.cha = 0; // strongest possible roll (17) is below the weakest thug (19): always loses
  s.cash = 500; s.energy = 100;
  const r = G.fightThug(s, "thug1");
  assert.equal(r.won, false);
  const reported = r.fx.filter((f) => f.k === "energy").reduce((a, f) => a + f.v, 0);
  assert.equal(reported, -10);
  assert.equal(s.energy, 100 - 20 - 10, "20 spent on the fight plus the reported 10");
});

test("a new wedding ends the earlier marriage", () => {
  const s = G.newGame(1);
  s.cash = 5000; s.energy = 100;
  s.npcs.penny.stage = "married"; s.npcs.penny.affinity = 80; s.spouse = "penny";
  s.npcs.vex.stage = "engaged"; s.npcs.vex.affinity = 80;
  const r = G.holdWedding(s);
  assert.notEqual(r.ok, false, r.msg);
  assert.equal(s.spouse, "vex");
  assert.equal(s.npcs.penny.stage, "ex");
  assert.equal(Object.values(s.npcs).filter((n) => n.stage === "married").length, 1);
});

test("crossing midnight inside an action never runs the warrant arrest (no jailed-and-paid state)", () => {
  for (let seed = 100; seed < 160; seed++) {
    const t = G.newGame(seed);
    t.cash = 200; t.heat = 100;
    t.absMinutes = (Math.floor(t.absMinutes / 1440) + 1) * 1440 - 5; // 23:55, the deal's 10 minutes cross midnight
    const r = G.bjDeal(t, 50);
    assert.equal(r.ok, true, "the deal is not cancelled by a warrant");
    assert.equal(t.crime.inJail, 0, "no arrest mid-action");
    assert.equal(t.life.gambled, 50);
  }
});

test("a crime crossing midnight is arrested only by its own failure roll", () => {
  let getaways = 0;
  for (let seed = 100; seed < 160; seed++) {
    const c = G.newGame(seed);
    c.energy = 100; c.heat = 100; c.stats.cha = 100;
    const midnight = (Math.floor(c.absMinutes / 1440) + 1) * 1440;
    c.absMinutes = midnight - 1;
    const r = G.commitCrime(c, "pickpocket");
    assert.equal(r.ok, true, r.msg);
    assert.ok(c.absMinutes > midnight, "the crime's time crosses midnight");
    // a clean getaway must leave no arrest at all; a midnight warrant would make it exactly 1
    assert.equal(c.crime.arrests, r.caught ? 1 : 0, `seed ${seed}: arrests come only from the crime's own roll`);
    assert.equal(c.crime.inJail > 0, Boolean(r.caught), `seed ${seed}: jailed only when caught`);
    if (!r.caught) getaways++;
  }
  assert.ok(getaways > 0, "some seed gets away, so the no-warrant path is exercised");
});

test("the dawn warrant arrest still happens when sleeping with a high heat", () => {
  let arrested = 0;
  for (let seed = 100; seed < 160; seed++) {
    const t = G.newGame(seed);
    t.heat = 100;
    t.absMinutes = (Math.floor(t.absMinutes / 1440) + 1) * 1440 - 60; // 23:00
    G.sleep(t);
    if (t.crime.inJail > 0) arrested++;
  }
  assert.ok(arrested > 0, "some seed is arrested at dawn with heat 100");
});

test("a locked room whose left neighbour is another room still shows its prompt from any reachable edge", async () => {
  const I = await load("interiors.js");
  // mansion-style layout: music sits behind a locked study, so its left-edge midpoint is unreachable
  const room = { id: "music", name: "Music Room", x: 960, y: 300, w: 200, h: 220, locked: true, need: "Style 30" };
  const it = { objects: [], rooms: [room] };
  const hit = I.nearestInteriorAction(it, 960, 229); // reachable kitchen strip above the room
  assert.equal(hit?.kind, "locked");
  assert.equal(hit.roomId, "music");
  assert.equal(I.nearestInteriorAction(it, 960, 100), null); // far away: no prompt
});

test("a caught crime reports the real heat change, not a fixed +10 (arrest resets heat to 10)", () => {
  let caught = 0;
  for (let seed = 100; seed < 200; seed++) {
    const c = G.newGame(seed);
    c.energy = 100; c.heat = 60;
    const r = G.commitCrime(c, "pickpocket");
    if (!r.ok || !r.caught) continue;
    caught++;
    const fx = r.fx.find((f) => f.k === "heat");
    assert.equal(c.heat, 10);
    assert.equal(fx.v, -50, `seed ${seed}: heat 60 → 10 is a change of -50`);
  }
  assert.ok(caught > 0, "some seed is caught, so the arrest branch is exercised");
});

test("the ordinary ending reads naturally for an unemployed player and vowel titles", async () => {
  const { ENDINGS } = await load("endings.js");
  const ordinary = ENDINGS.find((e) => e.id === "ordinary");
  const s = G.newGame(1);
  const say = (career) => ordinary.text({ state: s, nw: 0, career, partner: null });
  assert.match(say("Unemployed"), /days in Paperthin without a steady job,/);
  assert.doesNotMatch(say("Unemployed"), /as a unemployed/);
  assert.match(say("Intern"), /as an intern,/);
  assert.match(say("Barista"), /as a barista,/);
});

test("a car hit reports its time cost as a duration, like other actions", () => {
  const s = G.newGame(1);
  const before = s.absMinutes;
  const r = G.hitByCar(s, 100);
  const t = r.fx.find(f => f.k === "time");
  assert.equal(t.v, s.absMinutes - before);
});

test("two adjacent locked rooms: the closer locked door wins, not the later one", async () => {
  const I = await load("interiors.js");
  const cardio = { id: "cardio", name: "Cardio Loft", x: 700, y: 36, w: 200, h: 282, locked: true, need: "STR 20" };
  const sauna = { id: "sauna", name: "Sauna", x: 700, y: 330, w: 200, h: 274, locked: true, need: "STR 50" };
  const it = { objects: [], rooms: [cardio, sauna] };
  // 4px below Cardio's footprint vs 8px above Sauna's: Cardio is closer, Sauna is evaluated second
  const hit = I.nearestInteriorAction(it, 800, 318 + 4);
  assert.equal(hit?.roomId, "cardio");
});

test("daily limits stamp the day the action ends on, so crossing midnight can't double them", () => {
  const s = G.newGame(1);
  s.energy = 100;
  s.absMinutes = 1440 - 10; // 23:50 on day 1; napping 60 minutes ends on day 2
  const day1 = G.dayOf(s);
  assert.equal(G.nap(s).ok, true);
  assert.equal(G.dayOf(s), day1 + 1);
  assert.equal(s.life.lastNapDay, day1 + 1);
  s.absMinutes = 2 * 1440 + 600; // the next morning (day 3) is a fresh day
  assert.equal(G.nap(s).ok, true);
});

test("chatting across midnight doesn't earn a second full-gain chat on the new day", async () => {
  const D = await load("data.js");
  const s = G.newGame(1);
  const b = D.ROMANCE.penny.schedule[0][2];
  const saved = D.ROMANCE.penny.schedule;
  D.ROMANCE.penny.schedule = [[0, 1440, b]]; // always present, so only the day stamp is under test
  try {
    s.energy = 100;
    s.absMinutes = 1440 - 15; // 23:45 on day 1; the 30-minute chat ends on day 2
    const day1 = G.dayOf(s);
    const first = G.chatWith(s, "penny", b);
    assert.equal(first.ok, true);
    assert.equal(G.dayOf(s), day1 + 1);
    assert.equal(s.npcs.penny.lastChatDay, day1 + 1);
    const second = G.chatWith(s, "penny", b); // same new day: repeat chat, 0.5 gain
    assert.equal(second.gain, 0.5);
  } finally {
    D.ROMANCE.penny.schedule = saved;
  }
});

test("fishing across midnight stamps the day it ends on, so it can't be done twice on the new day", () => {
  const s = G.newGame(1);
  s.energy = 100;
  s.absMinutes = 1440 - 30; // 23:30 on day 1; the 60-minute trip ends on day 2
  const day1 = G.dayOf(s);
  assert.equal(G.forestFish(s).ok, true);
  assert.equal(G.dayOf(s), day1 + 1);
  assert.equal(s.life.fishDay, day1 + 1);
  assert.equal(G.forestFish(s).ok, false);
});

test("a fireside sit across midnight stamps the day it ends on", () => {
  const s = G.newGame(1);
  s.energy = 50;
  s.absMinutes = 1440 - 15; // 23:45 on day 1; the 30-minute sit ends on day 2
  const day1 = G.dayOf(s);
  assert.equal(G.restAtFire(s).ok, true);
  assert.equal(G.dayOf(s), day1 + 1);
  assert.equal(s.life.fireRestDay, day1 + 1);
  assert.equal(G.restAtFire(s).ok, false);
});
