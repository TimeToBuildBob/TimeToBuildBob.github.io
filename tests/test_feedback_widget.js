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
    nodeType: 1,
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
      if (!children[selector]) this.appendChild((children[selector] = fakeElement()));
      return children[selector];
    },
    contains(node) {
      if (node && !node.nodeType) throw new TypeError("parameter is not a Node");
      while (node && node !== this) node = node.parent;
      return node === this;
    },
    querySelectorAll: () => [],
    focus() {},
    remove() {
      this.removed = true;
    },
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

test("capture-phase page listeners do not see keys typed into the panel", async (t) => {
  const created = [];
  const listeners = [];
  const win = {
    location: { href: "https://example.test/" },
    addEventListener: (type, fn, capture) => listeners.push({ type, fn, capture }),
  };
  globalThis.document = {
    body: fakeElement(),
    createElement() {
      const el = fakeElement();
      created.push(el);
      return el;
    },
    querySelectorAll: () => [],
  };
  globalThis.window = win;
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });

  widget.installKeyShield(win);
  const seen = [];
  for (const type of ["keydown", "keyup", "keypress"]) {
    win.addEventListener(type, (e) => seen.push(`${e.type}:${e.key}`), true);
  }
  // Window capture listeners run first, in registration order.
  function press(type, key, target, init) {
    let stopped = false;
    const event = { type, key, target, stopImmediatePropagation: () => (stopped = true), ...init };
    for (const l of listeners) {
      if (!stopped && l.capture && l.type === type) l.fn(event);
    }
  }

  await widget.open({ posthogKey: "phc_test" });
  const overlay = created.find((el) => el.className === "fw-overlay");
  const note = overlay.querySelector("#fw-message");

  for (const type of ["keydown", "keyup", "keypress"]) press(type, "w", note);
  assert.deepEqual(seen, []);
  press("keydown", "w", document.body);
  assert.deepEqual(seen, ["keydown:w"], "keys outside the panel still reach the page");

  // Held before the panel opened: auto-repeats and the release land in it.
  seen.length = 0;
  press("keydown", "d", note, { repeat: true });
  press("keyup", "d", note);
  assert.deepEqual(seen, ["keyup:d"], "the page must see the release");

  press("keydown", "g", win); // gamepad-to-key shims dispatch on window

  press("keydown", "Escape", note);
  assert.equal(overlay.removed, true, "Escape still closes the panel");

  // The closing key is still down: neither repeats nor release may leak.
  seen.length = 0;
  press("keydown", "Escape", document.body, { repeat: true });
  press("keyup", "Escape", document.body);
  assert.deepEqual(seen, []);
  press("keydown", "Escape", document.body);
  press("keyup", "Escape", document.body);
  assert.deepEqual(seen, ["keydown:Escape", "keyup:Escape"], "a new press is the page's");
});
