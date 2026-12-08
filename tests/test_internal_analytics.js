const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const layout = readFileSync(join(__dirname, '../_layouts/default.pug'), 'utf8');
const callback = layout.match(/loaded: function\(posthog\) \{([\s\S]*?)\n        \}/)[1];
function visit(hostname, search, persisted = {}) {
  const calls = [];
  vm.runInNewContext(`(function(posthog) {${callback}})(posthog)`, {
    URLSearchParams,
    window: { location: { hostname, search } },
    posthog: {
      register: (properties) => { Object.assign(persisted, properties); calls.push(properties); },
      opt_out_capturing: () => calls.push('opt-out'),
    },
  });
  return { calls, persisted };
}
test('internal=1 registers a persistent boolean without identifying a visitor', () => {
  const state = visit('timetobuildbob.com', '?internal=1');
  assert.equal(state.persisted.internal, true);
  assert.equal(state.calls.length, 1);
  visit('timetobuildbob.com', '', state.persisted);
  assert.equal(state.persisted.internal, true);
});
test('ordinary visits do not reset an existing internal marker', () => {
  assert.equal(visit('timetobuildbob.com', '').calls.length, 0);
  assert.equal(visit('timetobuildbob.com', '?internal=0', { internal: true }).persisted.internal, true);
});
test('local preview hosts opt out', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.deepEqual(visit(host, '?internal=1').calls, ['opt-out']);
  }
});
