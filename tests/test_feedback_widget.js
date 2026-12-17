// Run with: node --test tests/test_feedback_widget.js
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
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

test("modal stops pointer events from reaching the page underneath", () => {
  // openModal needs a DOM; assert on the isolated event list in source.
  const src = readFileSync(widgetPath, "utf8");
  const block = src.slice(src.indexOf("function isolate"), src.indexOf('overlay.addEventListener("keydown"'));
  for (const type of ["mousedown", "mouseup", "click", "pointerdown", "pointerup", "wheel"]) {
    assert.ok(block.includes(`"${type}"`), `${type} must be isolated`);
  }
});
