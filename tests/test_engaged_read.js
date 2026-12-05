// Run with: node --test tests/test_engaged_read.js
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const source = readFileSync(join(__dirname, "../assets/js/engaged-read.js"), "utf8");

function setup(overrides = {}) {
  const captured = [];
  const timers = [];
  let now = 0;
  const listeners = { scroll: [], visibilitychange: [], resize: [] };
  const posthog = {
    capture: (name, props) => captured.push({ name, props }),
    has_opted_out_capturing: () => Boolean(overrides.optedOut),
  };
  if (overrides.noPosthog) {
    posthog.capture = undefined;
  }
  const window = {
    innerHeight: overrides.innerHeight ?? 800,
    location: { pathname: overrides.pathname ?? "/blog/example/" },
    posthog: overrides.noWindowPosthog ? undefined : posthog,
    addEventListener: (type, fn) => {
      if (listeners[type]) listeners[type].push(fn);
    },
    removeEventListener: (type, fn) => {
      if (listeners[type]) listeners[type] = listeners[type].filter((f) => f !== fn);
    },
    setTimeout: (fn, delay) => {
      const id = timers.length + 1;
      timers.push({ id, fn, delay, at: now + delay });
      return id;
    },
    clearTimeout: (id) => {
      const idx = timers.findIndex((t) => t.id === id);
      if (idx >= 0) timers.splice(idx, 1);
    },
  };
  const document = {
    visibilityState: overrides.visibilityState ?? "visible",
    documentElement: { scrollHeight: overrides.scrollHeight ?? 2000 },
    addEventListener: (type, fn) => {
      if (listeners[type]) listeners[type].push(fn);
    },
    removeEventListener: (type, fn) => {
      if (listeners[type]) listeners[type] = listeners[type].filter((f) => f !== fn);
    },
  };
  window.document = document;
  window.BOB_ENGAGED_READ_NO_AUTO = true;
  const sandbox = {
    window,
    document,
    globalThis: window,
    BOB_ENGAGED_READ_NO_AUTO: true,
  };
  vm.runInNewContext(source, sandbox);
  const api = sandbox.BobEngagedRead || window.BobEngagedRead;
  const handle = api.attach({
    window,
    document,
    now: () => now,
  });
  function advance(ms) {
    now += ms;
    const due = timers.filter((t) => t.at <= now);
    due.forEach((t) => {
      const idx = timers.indexOf(t);
      if (idx >= 0) timers.splice(idx, 1);
      t.fn();
    });
  }
  return { api, handle, captured, timers, listeners, advance, document, window, setNow: (v) => { now = v; } };
}

test("pagePath strips trailing slashes and keeps home as /", () => {
  const { api } = setup();
  assert.equal(api.pagePath("/"), "/");
  assert.equal(api.pagePath("/blog/example/"), "/blog/example");
  assert.equal(api.pagePath("/wiki/the-infinite-game"), "/wiki/the-infinite-game");
});

test("fires after 15s visible and a scroll, once, with only path/visible_ms/scrolled", () => {
  const { handle, captured, advance, listeners } = setup();
  assert.equal(captured.length, 0);
  listeners.scroll[0]();
  advance(15000);
  assert.equal(captured.length, 1);
  assert.equal(captured[0].name, "engaged_read");
  assert.deepEqual(Object.keys(captured[0].props).sort(), ["path", "scrolled", "visible_ms"]);
  assert.equal(captured[0].props.path, "/blog/example");
  assert.equal(captured[0].props.scrolled, true);
  assert.equal(captured[0].props.visible_ms, 15000);
  handle.fire();
  handle.onScroll();
  advance(15000);
  assert.equal(captured.length, 1);
  handle.stop();
});

test("does not fire without a scroll on a scrollable page", () => {
  const { captured, advance } = setup();
  advance(20000);
  assert.equal(captured.length, 0);
});

test("non-scrollable page fires after 15s without a scroll event", () => {
  const { captured, advance } = setup({ scrollHeight: 700, innerHeight: 800 });
  advance(15000);
  assert.equal(captured.length, 1);
  assert.equal(captured[0].props.scrolled, false);
});

test("late layout growth requires a scroll before capture", () => {
  const { captured, advance, document, listeners } = setup({ scrollHeight: 700 });
  advance(5000);
  document.documentElement.scrollHeight = 2000;
  advance(10000);
  assert.equal(captured.length, 0);
  listeners.scroll[0]();
  assert.equal(captured.length, 1);
  assert.equal(captured[0].props.scrolled, true);
  assert.equal(captured[0].props.visible_ms, 15000);
});

test("viewport growth before the threshold allows a no-scroll capture", () => {
  const { captured, advance, window, listeners } = setup({ scrollHeight: 1000 });
  advance(5000);
  window.innerHeight = 1200;
  listeners.resize.forEach((fn) => fn());
  advance(10000);
  assert.equal(captured.length, 1);
  assert.equal(captured[0].props.scrolled, false);
});

test("viewport growth after the threshold captures and removes listeners", () => {
  const { captured, advance, window, listeners } = setup({ scrollHeight: 1000 });
  advance(20000);
  assert.equal(captured.length, 0);
  window.innerHeight = 1200;
  listeners.resize.forEach((fn) => fn());
  assert.equal(captured.length, 1);
  assert.equal(captured[0].props.scrolled, false);
  assert.equal(captured[0].props.visible_ms, 20000);
  assert.equal(listeners.resize.length, 0);
  assert.equal(listeners.scroll.length, 0);
  assert.equal(listeners.visibilitychange.length, 0);
});

test("hiding the tab resets the visible clock", () => {
  const { captured, advance, document, listeners } = setup();
  listeners.scroll[0]();
  advance(10000);
  document.visibilityState = "hidden";
  listeners.visibilitychange[0]();
  advance(10000);
  document.visibilityState = "visible";
  listeners.visibilitychange[0]();
  advance(10000);
  assert.equal(captured.length, 0);
  advance(5000);
  assert.equal(captured.length, 1);
});

test("opted-out PostHog never captures", () => {
  const { captured, advance, listeners } = setup({ optedOut: true });
  listeners.scroll[0]();
  advance(15000);
  assert.equal(captured.length, 0);
});

test("localhost never captures even when PostHog is present", () => {
  const state = setup();
  state.window.location.hostname = "localhost";
  state.listeners.scroll[0]();
  state.advance(15000);
  assert.equal(state.captured.length, 0);
});
