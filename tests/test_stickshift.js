// Run with: node --test tests/test_stickshift.js
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");

const demos = join(__dirname, "../demos/stickshift");
const { City } = require(join(demos, "data.js"));

test("One Way Out is earned only by finishing the leave ending, not by standing at the bus depot", () => {
  const check = City.endings.leave[2];
  // The exact state the game produces while the player waits at the depot.
  assert.equal(check({ location: "bus", ending: null }), false);
  assert.equal(check({ location: "home", ending: null }), false);
  // The finishleave action sets s.ending = 'leave' (sim.js).
  assert.equal(check({ location: "home", ending: "leave" }), true);
});

test("conversation playback does not request voice assets that the demo does not ship", () => {
  const files = readdirSync(demos).filter((f) => f.endsWith(".js"));
  const offenders = files.filter((f) => /voices\//.test(readFileSync(join(demos, f), "utf8")));
  assert.deepEqual(offenders, []);
  assert.equal(
    readdirSync(demos).some((f) => f === "voices"),
    false,
    "demos/stickshift/voices/ does not exist, so nothing may reference it",
  );
});
