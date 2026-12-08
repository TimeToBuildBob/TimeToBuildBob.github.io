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
    URL,
    window: {
      location: { hostname, search, href: `https://${hostname}/blog/example/${search}#section` },
      history: { state: null, replaceState: (state, title, url) => calls.push({ cleanUrl: url }) },
    },
    posthog: {
      register: (properties) => { Object.assign(persisted, properties); calls.push(properties); },
      opt_out_capturing: () => calls.push('opt-out'),
    },
  });
  return { calls, persisted };
}
test('internal=1 calls persistent register and cleans shareable URL without identifying a visitor', () => {
  const state = visit('timetobuildbob.com', '?internal=1');
  assert.equal(state.persisted.internal, true);
  assert.equal(state.calls.length, 2);
  assert.equal(state.calls[1].cleanUrl, '/blog/example/#section');
  assert.equal(visit('timetobuildbob.com', '?internal=1&keep=yes').calls[1].cleanUrl, '/blog/example/?keep=yes#section');
});
test('ordinary visits do not call register or rewrite the URL', () => {
  assert.equal(visit('timetobuildbob.com', '').calls.length, 0);
  assert.equal(visit('timetobuildbob.com', '?internal=0').calls.length, 0);
});
test('local preview hosts opt out', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.deepEqual(visit(host, '?internal=1').calls, ['opt-out']);
  }
});
