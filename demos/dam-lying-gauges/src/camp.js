// The break between nights and the shared volume row.
import { LEVELS, UPGRADES } from './levels.js';
import { P, box, button, clip, cx, cy, end, fill, icon, inset, metal, number, pad2, right, stroke, type } from './draw.js';

// What the next night adds to the control room. Never names the liar.
export const PREVIEWS = {
  2: 'A gauge can stop moving and keep its last number.',
  3: 'A gauge can wander away from the pool, slowly.',
  4: 'A gauge can shake. Look at its 10 s change, not its jumps.',
  5: 'Two gauges can be wrong in two different ways.',
  6: 'The flow meters are instruments too. The village alarm sounds at a true 110 m³/s.',
  7: 'A gate can seize while its indicator keeps moving. Every tap should move OUT.',
  8: 'Two gauges can agree and both be wrong. Agreement is not proof; the staff is.',
  9: 'IN is a meter as well. If every gauge outruns the dashes, ask what is counting the rain.',
  10: 'The long night: more than one kind of lie at once.',
};

function wrap(c, text, b, font, color, maxLines = 3) {
  c.font = '500 ' + font + 'px Arial, Helvetica, sans-serif';
  const words = text.split(' '), rows = [];
  let row = '';
  for (const word of words) {
    const next = row ? row + ' ' + word : word;
    if (row && c.measureText(next).width > b.w) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  const shown = rows.slice(0, maxLines);
  const height = Math.min(b.h / shown.length, font * 1.3);
  shown.forEach((s, i) => type(c, s, b.x, b.y + (i + 0.5) * height, font, color, 'left', b.w, false, 500));
}

export function drawVolume(c, l, ui, volume = l.volume) {
  const { minus, plus, bar, row } = volume;
  const font = clip(row.h * 0.4, 10, 15);
  type(c, ui.sound ? 'MUSIC + SOUND' : 'SOUND MUTED  /  M', row.x, cy(row), font,
    ui.sound ? P.muted : P.amber, 'left', minus.x - row.x - 8);
  for (const [r, glyph] of [[minus, 'minus'], [plus, 'plus']]) {
    const p = button(c, r);
    icon(c, glyph, cx(p), cy(p), p.h * 0.5, P.white);
  }
  const track = inset(bar, 2, bar.h * 0.32);
  fill(c, track, P.dark);
  stroke(c, track, P.line);
  const level = ui.sound ? ui.volume : 0;
  if (level) fill(c, box(track.x + 1, track.y + 1, (track.w - 2) * level, track.h - 2), P.teal);
  for (let i = 1; i < 10; i++) fill(c, box(track.x + track.w * i / 10, track.y, 1, track.h), '#06121a');
  number(c, ui.sound ? Math.round(ui.volume * 100) + '%' : 'OFF', cx(bar), cy(bar) - bar.h * 0.43,
    font * 0.85, P.cream, 'center', bar.w);
}

export function drawCamp(c, l, v, ui, bank) {
  const b = l.overlay;
  fill(c, l.frame, '#000912c9');
  fill(c, inset(b, -3), '#03090e');
  metal(c, b, P.edge);
  fill(c, box(b.x + 1, b.y + 1, b.w - 2, 4), P.gold);
  const r = l.usable;
  const next = LEVELS[ui.next - 1];
  const { head, sub, next: nextY, preview, note: noteBox, lines, notes } = l.campCopy;
  type(c, 'BETWEEN NIGHTS', r.x, r.y + head * 0.6, head, P.cream, 'left', r.w * 0.62);
  number(c, bank + ' PTS BANKED', right(r), r.y + head * 0.6, head * 0.62, P.gold, 'right', r.w * 0.36);
  type(c, 'NEXT  /  NIGHT ' + pad2(next.id) + '  ' + next.name.toUpperCase(), r.x, nextY + sub * 0.7, sub,
    P.amber, 'left', r.w);
  wrap(c, PREVIEWS[next.id] || '', preview, sub, P.white, lines);
  const note = ui.message || 'Spend points on one upgrade, or keep them. Upgrades are never needed to win.';
  wrap(c, note, noteBox, sub * 0.92, ui.message ? P.gold : P.muted, notes);
  UPGRADES.forEach((u, i) => {
    const card = l.perks[i];
    const owned = ui.owned.includes(u.id), afford = !owned && !ui.bought && u.cost <= bank;
    const plate = button(c, card, owned ? 'steel' : afford ? 'gold' : 'steel');
    const ink = afford ? '#211e19' : owned ? P.teal : P.faint;
    const size = clip(Math.min(card.w * 0.085, card.h * 0.2), 10, 18);
    type(c, (i + 1) + '  ' + u.name.toUpperCase(), plate.x + 8, plate.y + card.h * 0.28, size, ink, 'left', plate.w - 14);
    type(c, u.brief, plate.x + 8, plate.y + card.h * 0.55, size * 0.85, afford ? '#3a3020' : P.muted, 'left',
      plate.w - 14, false, 500);
    number(c, owned ? 'FITTED' : u.cost + ' PTS', plate.x + 8, plate.y + card.h * 0.8, size * 0.85,
      owned ? P.teal : afford ? '#211e19' : P.faint, 'left', plate.w - 14);
  });
  drawVolume(c, l, ui, l.campVolume);
  for (const [rect, name, primary, glyph] of [[l.secondary, 'REPORT', false, ''],
    [l.primary, 'NIGHT ' + pad2(next.id), true, 'play']]) {
    const plate = button(c, rect, primary ? 'gold' : 'steel');
    const size = clip(Math.min(plate.w * 0.105, plate.h * 0.43), 11, 23);
    const color = primary ? '#211e19' : P.white;
    if (glyph) icon(c, glyph, rect.x + rect.w * 0.137, cy(plate), size * 1.24, color);
    type(c, name, cx(plate) + (glyph ? rect.w * 0.055 : 0), cy(plate), size, color, 'center', rect.w * 0.65);
  }
}
