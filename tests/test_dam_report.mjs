// Run with: node --test tests/test_dam_report.mjs (Node 22+).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../demos/dam-lying-gauges/src/game.js';
import { contains, controlLayout } from '../demos/dam-lying-gauges/src/layout.js';

function finish(outcome) {
  const game = new Game();
  game.start();
  while (game.ui.screen === 'play') {
    if (outcome === 'flood') {
      for (let i = 0; i < 3; i++) game.order(i, 100);
    } else if (outcome === 'dawn') {
      const rate = 96 * Math.sqrt(Math.max(0, game.view.readings[1] - 4) / 6);
      for (let i = 0; i < 3; i++) game.order(i, 95 / rate * 100 / 3);
    }
    game.advance(0.1);
  }
  assert.equal(game.view.status, outcome);
  return game;
}

// A loss retries the night; dawn opens the upgrade camp before night 2.
function continued(game, outcome, message) {
  if (outcome === 'dawn') {
    assert.equal(game.ui.screen, 'camp', message);
    assert.equal(game.ui.next, 2);
  } else {
    assert.equal(game.ui.screen, 'play', message);
    assert.equal(game.view.id, 1);
  }
}

for (const outcome of ['overtop', 'flood', 'dawn']) {
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    test(`${outcome} report ignores stray pointerdown at ${width}x${height}`, () => {
      const game = finish(outcome);
      const layout = controlLayout(width, height);
      const report = game.ui.report;
      // main.js passes canvas pointerdown coordinates straight to pointer().
      const points = [{ x: 2, y: 2 }, ...['plus', 'minus'].map(name => {
        const r = layout.gates[0][name];
        return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      })].filter(p => ![layout.primary, layout.secondary, layout.plot].some(r => contains(r, p.x, p.y)));
      assert.ok(points.length > 0);
      // A console control covered by an actual report button is an explicit action.
      for (const point of points) {
        game.pointer(layout, point.x, point.y);
        game.release();
        assert.equal(game.ui.screen, 'end');
        assert.equal(game.ui.report, report);
      }
      const primary = layout.primary;
      game.pointer(layout, primary.x + primary.w / 2, primary.y + primary.h / 2);
      continued(game, outcome, 'explicit report button still works');
    });
  }

  test(`${outcome} report ignores the in-play staff-check Space key`, () => {
    const game = finish(outcome);
    const report = game.ui.report;
    // main.js normalizes KeyboardEvent.key to lower case; Space is exactly ' '.
    game.key(' ');
    assert.equal(game.ui.screen, 'end');
    assert.equal(game.ui.report, report);
    game.key('enter');
    continued(game, outcome, 'Enter remains an explicit continue shortcut');
  });
}
