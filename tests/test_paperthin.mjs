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
