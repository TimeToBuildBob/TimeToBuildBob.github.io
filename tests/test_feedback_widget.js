// Run with: node --test tests/test_feedback_widget.js
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { test } = require("node:test");

const widgetPath = join(__dirname, "../assets/js/feedback-widget.js");
const widget = require(widgetPath);

test("host envelope cannot override fields set by the user or embed tag", () => {
  // The envelope a game would plausibly attach, colliding with widget keys.
  const win = {
    __FEEDBACK_CONTEXT__: {
      properties: {
        feedback_type: "general",
        reaction: "love",
        source: "game",
        environment: "dev",
        widget_version: "0",
        build: "abc123",
      },
    },
  };
  const { properties } = widget.buildPayload({
    reaction: "bug",
    source: "embed-tag-source",
    environment: "prod",
    win,
  });
  assert.equal(properties.feedback_type, "bug");
  assert.equal(properties.reaction, "bug");
  assert.equal(properties.source, "embed-tag-source");
  assert.equal(properties.environment, "prod");
  assert.notEqual(properties.widget_version, "0");
  assert.equal(properties.build, "abc123"); // non-reserved keys still pass through
});

// Just enough DOM to open the panel and bubble events out of it.
function fakeElement() {
  const listeners = {};
  const children = {};
  return {
    style: {},
    classList: { toggle() {} },
    value: "",
    parent: null,
    setAttribute() {},
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    appendChild(child) {
      child.parent = this;
    },
    querySelector(selector) {
      return (children[selector] ||= fakeElement());
    },
    querySelectorAll: () => [],
    focus() {},
    remove() {},
    dispatch(type, init) {
      let stopped = false;
      const event = { type, target: null, stopPropagation: () => (stopped = true), ...init };
      for (let node = this; node && !stopped; node = node.parent) {
        for (const fn of node.listenersFor(type)) fn(event);
      }
    },
    listenersFor: (type) => listeners[type] || [],
  };
}

test("modal stops input events from reaching the page underneath", async (t) => {
  const body = fakeElement();
  const created = [];
  globalThis.document = {
    body,
    createElement() {
      const el = fakeElement();
      created.push(el);
      return el;
    },
    querySelectorAll: () => [],
  };
  globalThis.window = { location: { href: "https://example.test/" } };
  let overlay;
  t.after(() => {
    // The widget keeps module-level "open" state; close it for later tests.
    overlay?.dispatch("keydown", { key: "Escape" });
    delete globalThis.document;
    delete globalThis.window;
  });

  assert.equal(await widget.open({ posthogKey: "phc_test" }), true);
  overlay = created.find((el) => el.className === "fw-overlay");
  assert.equal(overlay.parent, body);

  const types = [
    "keydown", "keyup", "keypress", "mousedown", "mouseup", "click",
    "pointerdown", "pointerup", "wheel",
  ];
  const leaked = [];
  for (const type of types) body.addEventListener(type, () => leaked.push(type));
  for (const type of types) overlay.dispatch(type);
  assert.deepEqual(leaked, []);
});
