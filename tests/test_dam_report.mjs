// Run with: node --test tests/test_dam_report.mjs (Node 22+).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../demos/dam-lying-gauges/src/game.js';
import { UPGRADES } from '../demos/dam-lying-gauges/src/levels.js';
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

test('camp: leaving for the report and re-entering is still one upgrade per break', () => {
  const game = finish('dawn');
  game.press({ type: 'primary' });          // NIGHT 02 on the dawn report opens the camp
  assert.equal(game.ui.screen, 'camp');
  const [first, second] = UPGRADES.map((u, i) => i).filter(i => UPGRADES[i].cost <= game.bank());
  assert.notEqual(second, undefined, 'fixture banks enough for two upgrades');
  game.buy(first);
  assert.ok(game.ui.bought);
  game.press({ type: 'secondary' });        // camp REPORT button
  assert.equal(game.ui.screen, 'end');
  game.press({ type: 'primary' });          // NIGHT 02 on the dawn report
  assert.equal(game.ui.screen, 'camp');
  const owned = game.ui.owned.length;
  game.buy(second);
  assert.equal(game.ui.owned.length, owned, 'second upgrade in the same break is refused');
  assert.equal(game.ui.message, 'ONE UPGRADE PER BREAK');
});

test('loadSave: a v1 sound:false was the old default, not a mute', async () => {
  const { loadSave } = await import('../demos/dam-lying-gauges/src/save.js');
  const storage = data => ({ getItem: key => data[key] ?? null });
  const migrated = loadSave(storage({ 'dam.gauges.v1': JSON.stringify({ sound: false, scores: [5, 4] }) }));
  assert.notEqual(migrated.sound, false);
  assert.deepEqual(migrated.scores, [5, 4]);
  const v2 = loadSave(storage({ 'dam.gauges.v2': JSON.stringify({ sound: false, scores: [] }) }));
  assert.equal(v2.sound, false, 'a v2 mute is kept');
});
