import { drawPause, drawReview } from './review.js';
import { drawCamp } from './camp.js';

const campBank = ui => Math.max(0, ui.scores.reduce((a, n) => a + n, 0) - ui.spent);
import { COMPARE, HIGH, levelRange, stripData, SPAN, URGENT } from './evidence.js';
import { CREST, daylight, DRIVE, GAUGES, HZ, LEVELS, RIVER_LIMIT, STEP, WALK } from './levels.js';
import { drawLandscape } from './landscape.js';
import {
  P, box, button, clip, clockText, cx, cy, disk, end, fade, fill, icon, inset,
  letter, line, metal, number, pad2, path, recessed, right, scissor, screw,
  signed, stripes, stroke, type,
} from './draw.js';

const hot = (ui, type, i) => ui.hover?.type === type && ui.hover?.index === i;
const held = (ui, type, i) => ui.pressed?.type === type && ui.pressed?.index === i;
const names = GAUGES.map(s => s.toUpperCase());
const glyphs = {
  D: ['1111111100','1111111110','1110000111','1110000111','1110000111','1110000111','1110000111','1110000111','1110000111','1111111110','1111111100'],
  A: ['00011111000','00111111100','00111011100','01111011110','01110001110','01110001110','11111111111','11111111111','11100000111','11100000111','11100000111'],
  M: ['111100001111','111110011111','111110011111','111111111111','111011110111','111011110111','111001100111','111000000111','111000000111','111000000111','111000000111'],
};
function logo(c, x, y, width) {
  const size = width / 35;
  const h = size * 11;
  let xx = x;
  for (const ch of 'DAM') {
    const glyph = glyphs[ch];
    for (let layer = 2; layer >= 0; layer--) {
      const color = [fade(c, box(x, y, width, h), '#fff9df', '#f4deb2'), '#9f7956', '#061320'][layer];
      for (let row = 0; row < glyph.length; row++) {
        const yy = Math.round(y + (row + layer * 0.62) * size);
        const hh = Math.round(y + (row + 1 + layer * 0.62) * size) - yy;
        for (const run of glyph[row].matchAll(/1+/g)) {
          const left = Math.round(xx + run.index * size + layer * 0.28 * size);
          const last = Math.round(xx + (run.index + run[0].length + layer * 0.28) * size);
          fill(c, box(left, yy, last - left, hh), color);
        }
      }
    }
    xx += (glyph[0].length + 1) * size;
  }
  const sub = 'LYING GAUGES';
  [...sub].forEach((ch, i) => {
    number(c, ch, x + width * (i + 0.5) / sub.length, y + size * 14.6,
      width * 0.11, P.amber, 'center', width / sub.length);
  });
}

function header(c, l, v, ui) {
  const b = l.header, h = b.h;
  const narrow = b.w < 570, tiny = b.w < 340;
  const pad = clip(h * (narrow ? 0.25 : 0.32), 6, 22);
  const x = b.x + pad;
  const size = clip(Math.min(h * 0.31, b.w * (narrow ? 0.038 : 0.019)), 11, 23);
  const mainW = l.sound.x - x;
  const middle = x + mainW * (narrow ? 0.43 : 0.50);
  const clockX = l.sound.x - pad;
  const title = ui.screen === 'title';
  fill(c, b, fade(c, b, '#1e3341', '#152733'));
  stroke(c, b, P.line);
  const left = narrow ? x : x + h * 0.79;
  if (!narrow) {
    // A three-bay station mark.
    const u = h * 0.093;
    for (let i = 0; i < 3; i++) {
      const xx = x + i * u * 2.2;
      fill(c, box(xx, cy(b) - 2.6 * u, 1.7 * u, 3.2 * u), P.amber);
      path(c, [[xx, cy(b) + u], [xx + 1.7 * u, cy(b) + u],
        [xx + 2.5 * u, cy(b) + 2.6 * u], [xx + u * 0.8, cy(b) + 2.6 * u]], P.teal, 1, true);
    }
  }
  const nightLabel = (tiny ? 'N' : 'NIGHT ') + pad2(v.id);
  const maxNight = middle - left - 0.6 * h;
  if (narrow) {
    const roomy = h >= 38;
    number(c, 'NIGHT ' + v.id + '/' + LEVELS.length, left, b.y + h * (roomy ? 0.348 : 0.52), size, P.white, 'left', maxNight);
    if (roomy) type(c, title ? 'PREVIEW' : v.name.toUpperCase(), left, b.y + h * 0.728,
      Math.max(9.5, size * 0.675), title ? P.amber : P.muted, 'left', maxNight);
  } else {
    number(c, nightLabel, left, cy(b), size * 1.12, P.white, 'left', maxNight * 0.44);
    const unit = Math.min(maxNight * 0.44, size * 5.65);
    number(c, '/' + LEVELS.length, left + unit, cy(b), size * 0.92, P.faint);
    const nameX = left + unit + size * 2.75;
    line(c, nameX - size * 0.46, b.y + h * 0.26, nameX - size * 0.46, end(b) - h * 0.26, P.edge);
    type(c, v.name.toUpperCase(), nameX, cy(b), size * 0.9, P.muted, 'left', middle - nameX - h * 0.7);
    if (title && middle - nameX > size * 13) {
      const px = nameX + size * 6.35;
      stroke(c, box(px, cy(b) - size * 0.72, size * 5.1, size * 1.44), '#80653a');
      number(c, 'PREVIEW', px + 2.55 * size, cy(b), size * 0.88, P.amber, 'center');
    }
  }
  const remain = v.duration - (title ? 0 : v.tick / HZ);
  const clearing = daylight(remain);
  const intensity = clip(Math.ceil((v.inflow - 37) * (1 - clearing) / 25), 1, 5);
  icon(c, 'rain', middle, cy(b), size * 1.65, P.ice);
  for (let i = 0; i < 5; i++) {
    const ht = size * (0.32 + i * 0.18);
    fill(c, box(middle + size * (1.13 + i * 0.34), cy(b) + size * 0.53 - ht, size * 0.22, ht),
      i < intensity ? P.ice : P.line);
  }
  if (!narrow && clockX - middle >= 19 * size) {
    type(c, clearing > 0.6 ? 'CLEARING' : ['DRIZZLE', 'RAIN', 'HEAVY RAIN', 'DOWNPOUR', 'CLOUDBURST'][intensity - 1],
      middle + size * 3.3, cy(b), size * 0.84, P.ice, 'left', Math.max(0, clockX - middle - 14 * size));
  }
  const timeSize = size * (narrow ? 1.39 : 1.54);
  const timeW = timeSize * 3.1;
  const timeStart = clockX - timeW;
  number(c, clockText(Math.ceil(remain)), clockX, b.y + b.h * (narrow ? 0.671 : 0.5), timeSize, P.cream, 'right', timeW);
  const labelW = timeStart - middle - size * 3.4;
  if (narrow) {
    type(c, 'TO DAWN', clockX - timeW * 0.5, b.y + b.h * 0.249, Math.max(9, size * 0.715),
      P.amber, 'center', timeW);
    if (labelW > size * 1.9) icon(c, 'sun', timeStart - size * 1.2, cy(b), size * 1.6, P.amber);
  } else if (labelW > size * 2.25) {
    type(c, tiny ? 'DAWN' : 'TO DAWN', timeStart - size * 0.5, cy(b), size * 0.78,
      P.gold, 'right', Math.min(labelW, size * 4.65));
    if (labelW > 6.7 * size) icon(c, 'sun', timeStart - size * 5.55, cy(b), size * 1.6, P.amber);
  } else if (labelW > size) icon(c, 'sun', timeStart - size * 0.95, cy(b), size * 1.55, P.amber);
  fill(c, box(b.x, end(b) - 2, b.w * (1 - remain / v.duration), 2), P.amber);
  for (const type of ['sound', 'pause']) {
    const r = l[type];
    const plate = button(c, inset(r, 1), 'steel', hot(ui, type));
    const which = type === 'sound' ? ui.sound ? 'speaker' : 'mute' : 'pause';
    icon(c, which, cx(plate), cy(plate), r.h * 0.53, type === 'sound' ? P.muted : P.white);
  }
}

function titleCard(c, l, v) {
  const b = l.scene;
  const { w, h } = b;
  const flat = w > h * 5.85 && h < 120;
  const phone = w < 630;
  const width = flat ? Math.min(w * 0.159, h * 1.38) : Math.min(w * 0.302, h * 1.1);
  const x = b.x + w * 0.042;
  const top = b.y + h * (flat ? 0.175 : 0.082);
  const shade = box(b.x, b.y, w * 0.44, h);
  fill(c, shade, fade(c, shade, '#040f1efa', '#04122600', true));
  logo(c, x, top, width);
  const r = button(c, l.start, 'gold');
  const resume = v.id > 1 ? 'NIGHT ' + String(v.id).padStart(2, '0') : '';
  const label = r.w < 104 || flat ? (resume ? 'N' + resume.slice(-2) : 'START') : resume || 'START NIGHT';
  const gap = r.y - top - width * 0.475;
  icon(c, 'play', r.x + r.w * 0.14, cy(r), Math.min(r.h * 0.58, r.w * 0.14), '#33281d');
  type(c, label, r.x + r.w * 0.587, cy(r) + 0.5, clip(r.h * 0.47, 11, 23), '#221c15',
    'center', r.w * 0.72);
  if (w >= 940 && h > 135) {
    type(c, 'ANY KEY', right(r) + h * 0.051, cy(r), clip(h * 0.052, 11, 16),
      P.white, 'left', Math.max(0, b.x + w * 0.369 - right(r) - 0.06 * h), true);
  }
  if (phone && !flat) {
    const size = clip(w * 0.034, 9.3, 14);
    const mid = r.y - gap * 0.5;
    if (gap > 25) {
      type(c, 'Protect the village.', x, mid - size * 0.72, size, P.white, 'left', w * 0.32);
      type(c, 'Which gauge lies?', x, mid + size * 0.72, size * 0.95, P.gold, 'left', w * 0.32);
    } else if (gap > 11) type(c, 'Which gauge lies?', x, mid - 1, size, P.gold, 'left', w * 0.32);
  }
  if (!phone || flat || gap <= 11) {
    const brief = flat || phone;
    const size = clip(Math.min(w * (brief ? 0.019 : 0.014), h * 0.116), 10, 21);
    const info = box(b.x + w * 0.685, brief ? b.y + 4 : end(b) - size * 3.12 - 5,
      w * 0.294, size * 3.12);
    fill(c, info, '#061423eb');
    fill(c, box(info.x, info.y, 3, info.h), P.amber);
    const pad = size * (brief ? 0.728 : 1);
    type(c, brief ? 'Protect the village.' : 'Protect the dam and village.',
      info.x + pad, cy(info) - size * 0.65, size, P.white, 'left', info.w - pad * 1.65);
    type(c, brief ? 'Which gauge lies?' : 'Some gauges lie. Compare the traces.', info.x + pad,
      cy(info) + size * 0.68, size * (brief ? 0.95 : 0.89), P.gold, 'left', info.w - pad * 1.65, false, 600);
  }
}

// Only visible indications are used here. A high-water warning follows the
// *chosen feed*, even when the operator has selected a faulty instrument.
export function signal(v, ui, small) {
  const name = letter(ui.feed);
  const close = v.floodSeconds - v.risk <= 7;
  if (v.overLimit) {
    if (v.walking) return ['HIGH FLOW  /  LOCKED', 'Motors still moving.', P.red];
    if (close) return ['CLOSE − NOW', small ? 'Trim all three gates.' : 'Trim all three gates to get below 110.', P.red];
    return ['VILLAGE AT RISK', small ? 'Close − by 7 s left.' : 'Begin closing − with 7 s left.', P.amber];
  }
  if (v.walking) return ['STAFF WALK   ' + v.walking.toFixed(1) + ' s',
    small ? 'Gate orders locked.' : 'Gates locked. Motors still running.', P.gold];
  if (v.staff) return ['STAFF SAMPLE', small ? 'Compare gold marks.' : 'Compare errors at the gold marks.', P.gold];
  // A feed change must not cover an urgent claim with a confirmation toast.
  // The margin is from the selected gauge only. The meters supply the sign.
  const claim = v.readings[ui.feed];
  const rising = v.inflow > v.outflow;
  if (claim >= CREST) return [name + ' REPORTS 10 m+',
    small ? 'Check other traces.' : 'Cross-check with the meters.', P.red];
  if (claim >= URGENT) return [name + '  /  ' + (CREST - claim).toFixed(2) + ' m TO CREST',
    rising ? (small ? 'Rising. Open + now.' : 'IN above OUT. Open + across gates.')
      : (small ? 'OUT covers IN.' : 'OUT covers IN. Watch the clock.'), P.red];
  if (claim >= HIGH) return [name + ' REPORTS HIGH WATER',
    !rising ? 'OUT covers IN. Check flow.' : small ? 'Check other traces.' : 'Cross-check. Open + in short bursts.', P.amber];
  if (ui.message) return [ui.message, '', P.white];
  if (v.tick <= 8 * HZ) return [small ? 'OPEN + TO RELEASE' : 'HOLD UNTIL DAWN',
    small ? 'Spread taps across gates.' : 'Open + across gates. Stay below 10 m.', P.white];
  if (v.id === 1 && v.tick < 18 * HZ) return [small ? 'DASHES = FLOW' : 'COMPARE THE CHANGES',
    small ? 'Which trace matches?' : 'Which trace follows the dashed line?', P.white];
  if (v.id === 1 && v.tick < 26 * HZ) return [small ? 'TAP TRACE FOR MAP' : 'TAP A TRACE', small ? 'Switch the map feed.' :
    'The map follows the gauge you select.', P.white];
  if (v.id === 1 && v.tick < 34 * HZ && v.checks === (v.maxChecks ?? 3)) {
    const walk = v.walkTime ?? WALK;
    return [small ? 'STAFF  /  ' + walk + 's WALK' : 'STAFF CHECK',
      small ? walk + ' s walk for a reading.' : 'A ' + walk + ' s walk gives one true reading.', P.gold];
  }
  if (v.risk > 0) return ['RIVER RECEDING',
    small ? 'Clock refilling.' : 'Below 110. The village clock recovers.', P.teal];
  // Point out the tools when there is time to use them. Never name
  // a suspect gauge or override an alarm, a staff visit or a map change.
  if (v.id === 2 && !ui.usedLog && v.tick >= 11 * HZ && v.tick < 21 * HZ) {
    return ['PAUSE → TRACES', small ? 'Drag to compare changes.' : 'Press T or pause to compare changes.', P.ice];
  }
  if (v.id === 4 && !ui.muted?.some(Boolean) && v.tick < 17 * HZ) {
    return ['HOLD TRACE TO MUTE', small ? 'Tap again to restore.' : 'Hold a gauge or press D. Tap to restore.', P.ice];
  }
  // From night 6 the evidence itself can lie. One generic cue per new kind
  // of lie, in the quiet seconds before the first surge. Never names it.
  const cue = {
    6: ['ALARM = TRUE 110', 'OUT can lie. Alarm cannot.', 'OUT is a meter. The alarm is wired to the river.'],
    7: ['EVERY TAP MOVES OUT', 'Watch OUT after a tap.', 'An indicator can move while its gate does not.'],
    8: ['AGREEMENT IS NOT PROOF', 'Two can share an error.', 'Two gauges can share an error. The staff cannot.'],
    9: ['IN IS A METER TOO', 'Rain is measured.', 'The dashes count IN. Ask what IN is counting.'],
    10: ['TRUST TWO THINGS', 'The alarm and the staff.', 'Only the alarm and the staff are wired to the truth.'],
  }[v.id];
  if (cue && v.tick >= 9 * HZ && v.tick < 19 * HZ) return [cue[0], small ? cue[1] : cue[2], P.ice];
  return [];
}

function windowView(c, l, v, ui) {
  const b = l.scene;
  const title = ui.screen === 'title';
  const i = ui.feed;
  const value = v.staff ? v.staff.value : v.readings[i];
  const risk = v.risk / v.floodSeconds;
  scissor(c, b);
  const map = drawLandscape(c, b, {
    seconds: ui.seconds, toDawn: v.duration - v.tick / HZ,
    inflow: v.inflow, outflow: v.outflow, openings: v.gates,
    claim: value, title, risk, motion: ui.motion, walking: v.walking, walkTime: v.walkTime, staff: !!v.staff,
  });
  const small = b.w < 550 || b.h < 120;
  const size = clip(Math.min(b.w * 0.021, b.h * 0.077), small ? 10 : 12, 22);
  if (title) titleCard(c, l, v);
  else {
    const x = b.x + size * 0.72;
    const label = v.staff ? 'STAFF' : small ? letter(i) : 'FEED ' + letter(i);
    const color = v.staff ? P.cream : P.gauges[i];
    const y = Math.max(map.waterY + 1.02 * size, map.crestY + size * 1.55);
    const yWater = Math.min(y, end(b) - 1.3 * size);
    const w = Math.min(map.damX - x - 15, size * (small ? 8.3 : 12));
    c.setLineDash([6, 4]);
    line(c, x, map.crestY, map.damX - 2, map.crestY, '#ff9976', 1.5);
    c.setLineDash([]);
    line(c, x, map.waterY, map.damX - 5, map.waterY, color, 1.5);
    fill(c, box(x, map.crestY - 1.47 * size, size * 6.9, 1.47 * size), '#1f171d');
    type(c, 'CREST 10 m', x + size * 0.36, map.crestY - 0.68 * size, size * 0.86, '#ffa17f');
    fill(c, box(x, yWater - size * 0.88, w, size * 1.78), '#071622ec');
    fill(c, box(x, yWater - size * 0.88, 3, size * 1.78), color);
    number(c, label + '  ' + value.toFixed(2) + ' m', x + size * 0.54, yWater,
      size, color, 'left', w - size * 0.95);
    const [status, hint, ink] = signal(v, ui, small);
    if (status) {
      const font = small ? clip(b.w * 0.029, 10.4, 13) : size;
      const second = hint && b.h >= font * 10.1;
      const w = Math.min(b.w * 0.525, font * (small ? 16.4 : 21.3));
      const h = font * (second ? 3.08 : 1.91);
      const note = box(right(b) - w - font * 0.52, b.y + font * 0.46, w, h);
      fill(c, note, '#061420e7');
      fill(c, box(note.x, note.y, 3, h), ink);
      type(c, status, note.x + font * 0.69, note.y + font * 0.98,
        font * (small ? 0.96 : 0.9), ink, 'left', w - font);
      if (second) type(c, hint, note.x + font * 0.69, note.y + font * 2.19, font * (small ? 0.96 : 0.82),
        P.white, 'left', w - font * 1.15, false, 500);
    }
    if (v.damage) {
      const font = clip(size * 0.82, 10, 17);
      const w = font * (small ? 6.7 : 9.55);
      const label = box(right(b) - w - font * 0.62, end(b) - 2.07 * font, w, 1.54 * font);
      fill(c, label, '#160f15ed');
      const damage = small ? '−' + v.damage + ' PTS' : 'DAMAGE ' + v.damage;
      number(c, damage, cx(label), cy(label), font, v.overLimit ? P.red : P.cream, 'center', w - 4);
    }
  }
  c.restore();
  stroke(c, b, '#425c69');
  stroke(c, inset(b, 1), '#030d19', 2);
}

function graph(c, b, points, data, color, min, max, width = 2, area = true) {
  const span = max - min;
  const px = u => b.x + u * b.w;
  const py = n => b.y + (max - n) / span * b.h;
  scissor(c, inset(b, -1.5));
  const coords = points.map((u, j) => [px(u), py(data[j])]);
  if (coords.length > 1) {
    if (area) {
      const areaShape = [[coords[0][0], end(b)], ...coords, [coords.at(-1)[0], end(b)]];
      path(c, areaShape, fade(c, b, color + '45', color + '0a'), 1, true);
    }
    c.lineJoin = 'round';
    path(c, coords, color, width);
  }
  c.restore();
  const last = coords.at(-1);
  if (last && last[1] >= b.y && last[1] <= end(b)) {
    disk(c, last[0], last[1], width * 2.45, color + '24');
    disk(c, last[0], last[1], width * 1.24, color);
  }
}
function meters(c, l, v, series) {
  const b = l.meters;
  const small = b.w < 480;
  const tiny = b.w < 284;
  const h = b.h;
  const size = clip(Math.min(b.w * (small ? 0.061 : 0.035), h * (small ? 0.43 : 0.37)), tiny ? 13 : 16, 44);
  const label = clip(size * 0.51, small ? 10.5 : 10, 18);
  const pad = clip(Math.min(b.w * 0.024, h * 0.18), 4, 24);
  metal(c, b);
  for (const [key, name] of [['inflow', 'INFLOW'], ['outflow', 'OUTFLOW']]) {
    const r = l[key], input = key === 'inflow';
    const color = input ? P.ice : v.overLimit ? P.red : P.teal;
    const x = r.x + pad;
    const unit = ' m³/s';
    const wide = r.w > 178;
    if (wide) icon(c, input ? 'in' : 'out', x + label * 0.5, r.y + r.h * 0.286, label * 1.4, color);
    const sx = x + (wide ? label * 1.53 : 0);
    type(c, (r.w < 93 ? input ? 'IN' : 'OUT' : name) + unit, sx, r.y + h * 0.276,
      label, P.muted, 'left', right(r) - sx - pad * 0.55);
    number(c, v[key].toFixed(1), x, r.y + h * 0.67, size, color, 'left', r.w - pad * 1.55);
    if (wide) {
      const plot = box(r.x + r.w * 0.6, r.y + h * 0.32, r.w * 0.32, r.h * 0.46);
      line(c, plot.x, end(plot), right(plot), end(plot), P.line);
      if (!input) {
        const y = end(plot) - RIVER_LIMIT / 200 * plot.h;
        line(c, plot.x, y, right(plot), y, '#a95850');
      }
      graph(c, plot, series.map(a => 1 + (a.tick - v.tick) / (HZ * SPAN)),
        series.map(a => a[key]), color, 0, 200, 1.45);
    }
    line(c, right(r), r.y + h * 0.13, right(r), r.y + h * 0.87, P.line, 1.5);
  }
  const r = l.village;
  const active = v.overLimit;
  const left = Math.max(0, v.floodSeconds - v.risk);
  const ink = active ? left <= 7 ? P.red : P.amber : P.teal;
  const x = r.x + pad;
  if (!small) icon(c, 'home', x + label * 0.6, r.y + r.h * 0.276, label * 1.51, ink);
  const start = x + (small ? 0 : label * 1.6);
  const text = tiny ? 'LIMIT 110' : small ? 'VILLAGE 110' : 'VILLAGE   /   LIMIT 110 m³/s';
  type(c, text, start, r.y + r.h * 0.28, label, P.muted, 'left', r.w * 0.64 - start + r.x);
  const timer = left.toFixed(1) + 's';
  const timerSize = clip(label * 1.27, 11, 24);
  number(c, timer, right(r) - pad, r.y + r.h * 0.286, timerSize, ink, 'right', r.w * 0.33);
  const state = active ? 'FLOOD IN' : v.risk > 0 ? 'REFILL' : 'SAFE';
  const wordW = label * (small ? 4.85 : 6.3);
  const track = box(x + wordW, r.y + h * 0.56, r.w - 2 * pad - wordW, h * 0.23);
  type(c, state, x, cy(track), label, ink, 'left', wordW - 4);
  recessed(c, track);
  const segments = small ? 10 : 24;
  const step = (track.w - 4) / segments;
  for (let i = 0; i < segments; i++) {
    const piece = box(track.x + 2 + i * step, track.y + 2, Math.max(1, step - 1.6), track.h - 4);
    fill(c, piece, '#293c4a');
    const full = clip(segments * left / v.floodSeconds - i, 0, 1);
    if (full > 0) fill(c, { ...piece, w: piece.w * full }, ink);
  }
  if (active || v.risk > 0) {
    const mark = track.x + 2 + (track.w - 4) * 7 / v.floodSeconds;
    line(c, mark, track.y - 2, mark, end(track) + 2, '#0f131a', 3.6);
    line(c, mark, track.y - 2, mark, end(track) + 2, P.red, 1.75);
    path(c, [[mark - 4, track.y - 4], [mark + 4, track.y - 4], [mark, track.y + 1]], P.red, 1, true);
  }
  if (active && left <= 7) stroke(c, inset(r, 1), P.red, 2);
}

function staffButton(c, l, v, ui) {
  const b = l.staff;
  const disabled = !v.checks && !v.staff && !v.walking;
  const color = disabled ? P.faint : v.staff ? P.cream : P.amber;
  const r = button(c, b, 'steel', !disabled && hot(ui, 'staff'), held(ui, 'staff'));
  const long = l.stacked && b.w / b.h > 4.4;
  const tiny = r.w < 135;
  const size = clip(Math.min(r.h * (long ? 0.34 : 0.238), r.w * 0.079), tiny ? 10 : 12, 24);
  const start = r.x + r.w * (tiny ? 0.5 : 0.27);
  const align = tiny ? 'center' : 'left';
  const ink = disabled ? P.faint : P.white;
  if (!tiny) {
    icon(c, 'staff', r.x + r.w * 0.135, cy(r), Math.min(r.h * 0.59, r.w * 0.155), color);
  }
  let label = tiny ? 'STAFF' : 'STAFF CHECK';
  let note = (v.walkTime ?? WALK) + 's WALK';
  if (v.walking) {
    label = tiny ? 'WALK' : 'STAFF WALK';
    note = v.walking.toFixed(1) + 's';
    fill(c, box(r.x, end(r) - 3, r.w * (1 - v.walking / (v.walkTime ?? WALK)), 3), P.amber);
  } else if (v.staff) {
    label = tiny ? 'READ' : 'STAFF READ';
    note = v.staff.value.toFixed(2) + ' m';
  } else if (disabled) {
    note = 'NO CHECKS';
  }
  const split = long && r.w > 286;
  const y = split ? cy(r) : r.y + r.h * 0.329;
  type(c, label, start, y, size, ink, align, r.w * (split ? 0.36 : tiny ? 0.91 : 0.7));
  const noteY = split ? y : r.y + r.h * 0.706;
  const available = !!(!v.staff && !v.walking && v.checks);
  const noteX = split ? r.x + r.w * 0.685 : start;
  if (available) {
    const d = size * 0.68;
    const pips = v.maxChecks ?? 3;
    const pipsX = tiny ? cx(r) - (pips - 1) * d : noteX + d * 0.5;
    for (let i = 0; i < pips; i++) {
      const xx = pipsX + i * d * (tiny ? 2 : 1.44);
      fill(c, box(xx - d * 0.5, noteY - d * 0.45, d, d * 0.9), i < v.checks ? color : P.dark);
    }
    if (!tiny) type(c, note, noteX + d * (1.44 * (pips - 1) + 1.9), noteY, size * 0.65, P.muted, 'left',
      right(r) - noteX - d * (1.44 * (pips - 1) + 2.3));
  } else {
    number(c, note, noteX, noteY, size * 0.92, color, align, r.w * (split ? 0.23 : 0.59));
    if (v.staff || v.walking) {
      const pipW = clip(Math.min(size * 0.46, r.w * 0.041), 3, 9);
      const pips = v.maxChecks ?? 3;
      for (let i = 0; i < pips; i++) {
        const xx = right(r) - 2 * pipW;
        const yy = cy(r) - (0.5 + 0.82 * (pips - 1)) * pipW + i * 1.64 * pipW;
        fill(c, box(xx, yy, pipW, pipW), i < v.checks ? P.amber : P.dark);
      }
    }
  }
}

function caption(c, b, text, note, color = P.muted) {
  const size = clip(b.h * 0.43, 9.5, 17);
  const x = b.x + size * 0.66;
  const max = b.w * 0.465;
  fill(c, b, '#243a49');
  stroke(c, b, P.line);
  type(c, text, x, cy(b), size, P.white, 'left', max);
  number(c, note, right(b) - size * 0.66, cy(b), size * 0.95, color, 'right', max);
}

function traces(c, l, v, ui, series) {
  const b = l.levelPanel, small = b.w < 400, tiny = b.w < 265;
  const short = l.gauges[0].h < 43;
  const title = tiny ? 'CREST 10 m' : small ? 'POOL / 10 m CREST' : 'RESERVOIR   /   10 m CREST';
  const sample = v.staff;
  const span = Math.min(COMPARE, Math.ceil(v.tick / HZ)) + 's';
  const label = sample ? 'STAFF ' + sample.value.toFixed(2) + (tiny ? '' : ' m')
    : (tiny ? 'FLOW ' : small ? 'FLOW ' + span + ' ' : 'FLOW / ' + span + '   ') + signed(v.balance) + (tiny ? '' : ' m');
  const stamp = sample ? 'AT ' + clockText(sample.tick / HZ) + (tiny ? '' : '  /  ERROR') : title;
  caption(c, box(b.x, b.y, b.w, l.captionH), stamp, label, sample ? P.gold : P.white);
  if (!tiny && !sample) {
    const s = clip(l.captionH * 0.43, 9.5, 17);
    const rightEdge = right(b) - s * (0.573 * label.length + 1.3);
    const length = Math.min(s * 2.45, rightEdge - cx(b) - 3);
    if (length > 13) {
      c.setLineDash([4, 3]);
      line(c, rightEdge - length, b.y + l.captionH * 0.5, rightEdge, b.y + l.captionH * 0.5, P.white, 1.7);
      c.setLineDash([]);
    }
  }
  const { times, start, channels } = series;
  const { base, ceiling } = levelRange(channels, ui.muted, sample);
  for (let i = 0; i < 3; i++) {
    const row = l.gauges[i], { x, y, w, h } = row;
    const muted = ui.muted[i], selected = ui.feed === i;
    const ink = muted ? '#69818e' : P.gauges[i];
    const pad = clip(w * 0.021, 4, 17);
    const size = clip(Math.min(h * 0.41, w * 0.053), tiny ? 12 : 16, 43);
    const keyW = clip(Math.min(h * 0.51, w * 0.065), tiny ? 14 : 18, 46);
    const labelX = x + pad + keyW + w * 0.019;
    const lead = tiny ? w * 0.375 : small ? w * 0.33 : w * 0.316;
    const trail = tiny ? Math.max(43, w * 0.22) : w * 0.224;
    const glyph = box(x + pad, cy(row) - keyW * 0.5, keyW, keyW);
    recessed(c, row, selected ? '#0c222e' : '#091621');
    if (hot(ui, 'gauge', i)) fill(c, inset(row, 1), '#addafa10');
    if (selected) {
      stroke(c, row, ink + '9c', 1.4);
      fill(c, box(x + 1, y + 1, Math.max(2, w * 0.005), h - 2), ink);
    }
    fill(c, glyph, selected ? ink : ink + '1a');
    stroke(c, glyph, ink);
    number(c, letter(i), cx(glyph), cy(glyph), keyW * 0.65, selected ? P.black : ink, 'center');
    if (muted) line(c, glyph.x - 1, end(glyph), right(glyph) + 1, glyph.y, P.muted, 2);
    const two = !short && !tiny;
    const textW = x + lead - labelX - pad * 0.48;
    if (two) {
      type(c, names[i] + (selected && !small ? '   •   MAP' : muted ? '   ×' : ''),
        labelX, y + h * 0.278, clip(size * 0.48, 9, 15), ink, 'left', textW);
    }
    const value = v.readings[i];
    const digit = muted ? ink : value >= URGENT ? P.red : value >= HIGH ? P.amber : P.white;
    number(c, value.toFixed(2) + (tiny ? '' : ' m'), labelX, two ? y + h * 0.665 : cy(row),
      size, digit, 'left', textW);
    const plot = box(x + lead, y + h * 0.139, w - lead - trail, h * 0.724);
    fill(c, plot, '#050e17');
    fill(c, box(plot.x + plot.w * 2 / 3, plot.y, plot.w / 3, plot.h), '#20354555');
    for (let j = 0; j <= 6; j++) {
      const px = plot.x + j * plot.w / 6;
      line(c, px, plot.y, px, end(plot), j === 4 ? '#53727d' : '#213543');
    }
    const scaleY = n => plot.y + plot.h * (ceiling - n) / (ceiling - base);
    for (let n = 6; n <= 10; n += 2) {
      line(c, plot.x, scaleY(n), right(plot), scaleY(n), n === 10 ? '#813d3d' : '#1f3443');
    }
    const { measured, expected } = channels[i];
    const weight = short ? 1.65 : 2.45;
    graph(c, plot, times, measured, muted ? '#526c7c' : ink, base, ceiling,
      muted ? 1 : weight, !muted);
    if (!sample && !muted && expected.length > 3) {
      const curve = expected.map((n, j) => [plot.x + times[start + j] * plot.w, scaleY(n)]);
      const tail = measured.slice(start).map((n, j) => [plot.x + times[start + j] * plot.w, scaleY(n)]);
      scissor(c, plot);
      path(c, [...curve, ...tail.reverse()], '#ffffff19', 1, true);
      c.setLineDash(short ? [2, 3] : [4, 4]);
      path(c, curve, '#091621cb', short ? 2 : 2.8);
      path(c, curve, '#fffdeb', short ? 1.15 : 1.6);
      c.setLineDash([]);
      c.restore();
      const [x0, y0] = curve[0];
      disk(c, x0, y0, weight * 1.27, P.cream);
      disk(c, x0, y0, weight * 0.59, P.ground);
    }
    if (v.staff) {
      const markerY = scaleY(v.staff.value);
      const markerX = right(plot) - (v.tick - v.staff.tick) * plot.w / (SPAN * HZ);
      line(c, markerX, plot.y, markerX, end(plot), P.amber, 1.55);
      c.setLineDash([3, 3]);
      line(c, plot.x, markerY, right(plot), markerY, P.gold);
      c.setLineDash([]);
      const deltaY = scaleY(v.staff.value + v.staff.errors[i]);
      line(c, markerX, markerY, markerX, deltaY, P.amber, 2.5);
      disk(c, markerX, deltaY, Math.max(2, size * 0.1), ink);
      disk(c, markerX, markerY, Math.max(3, size * 0.17), P.gold);
      disk(c, markerX, markerY, Math.max(1.3, size * 0.073), P.ground);
    }
    if (two) type(c, sample ? 'ERROR' : 'Δ ' + span, right(row) - pad, y + h * 0.275,
      clip(size * 0.43, 9, 14), P.muted, 'right', trail - pad - 4, true);
    const change = sample ? sample.errors[i] : v.changes[i];
    number(c, signed(change) + (small ? '' : ' m'), right(row) - pad, two ? y + h * 0.655 : cy(row),
      clip(size * 0.77, 10.4, 27), sample ? P.gold : ink, 'right', trail - pad * 1.67);
  }
}

function rail(c, r, actual, command, vertical, selected) {
  const offset = Math.min(10, (vertical ? r.h : r.w) * 0.12);
  const mid = vertical ? r.x + r.w * 0.444 : cy(r) - 1;
  const tall = vertical && r.w > 71;
  const thick = clip((vertical ? r.w : r.h) * 0.245, 5, 23);
  const strip = vertical
    ? box(mid - thick / 2, r.y + offset, thick, r.h - 2 * offset)
    : box(r.x + offset, mid - thick / 2, r.w - 2 * offset, thick);
  const at = value => vertical ? end(strip) - value * strip.h / 100 : strip.x + value * strip.w / 100;
  const pos = at(actual), set = at(command);
  const ink = selected ? P.amber : P.cream;
  for (let j = 0; j <= 10; j++) {
    const z = at(j * 10);
    const long = !(j % 5);
    const length = (long ? 0.4 : 0.21) * thick;
    if (vertical) {
      line(c, strip.x - length - 2, z, strip.x - 2, z, long ? P.muted : P.edge);
      if (tall && long) number(c, j * 10, strip.x - length - 4, z,
        clip(r.w * 0.124, 9.5, 13), P.muted, 'right', r.w * 0.23);
    } else {
      line(c, z, strip.y - length - 1.5, z, strip.y - 1, long ? P.muted : P.edge);
    }
  }
  recessed(c, inset(strip, -1.5));
  const filled = vertical ? box(strip.x + 1, pos, strip.w - 2, end(strip) - pos)
    : box(strip.x, strip.y + 1, pos - strip.x, strip.h - 2);
  fill(c, filled, fade(c, filled, '#78f0df', '#219b9e', vertical));
  // The striped band shrinks as the motor reaches its command, including
  // on horizontal phone controls without room for an individual countdown.
  const travel = Math.abs(pos - set);
  if (travel > 3) {
    const gap = vertical ? box(strip.x + 1, Math.min(pos, set), strip.w - 2, travel)
      : box(Math.min(pos, set), strip.y + 1, travel, strip.h - 2);
    stripes(c, gap, (command > actual ? ink : P.ground) + 'ab', 6);
  }
  const marker = vertical ? box(strip.x - 4, pos - 2, strip.w + 8, 4)
    : box(pos - 2, strip.y - 3, 4, strip.h + 6);
  fill(c, marker, P.teal);
  if (vertical) {
    const px = right(strip) + 2;
    const d = clip(r.w * 0.116, 5, 11);
    path(c, [[px, set], [px + d, set - d * 0.73], [px + d, set + d * 0.73]], ink, 1, true);
    if (Math.abs(command - actual) > 1) line(c, strip.x - 3, set, right(strip), set, ink, 2);
  } else {
    const d = clip(r.h * 0.225, 3.6, 8);
    path(c, [[set, end(strip) + 1], [set - d, end(strip) + d + 1], [set + d, end(strip) + d + 1]], ink, 1, true);
    if (Math.abs(command - actual) > 1) line(c, set, strip.y - 1, set, end(strip), ink, 1.8);
  }
}

function gates(c, l, v, ui) {
  const b = l.gatePanel;
  const locked = v.walking > 0;
  const tiny = b.w < 257;
  const touchTitle = ui.screen === 'title' && !l.footer.h;
  const note = touchTitle ? '− CLOSE   + OPEN' : tiny ? 'SET / NOW' : 'SET  /  ACTUAL';
  caption(c, box(b.x, b.y, b.w, l.captionH), locked ? 'LOCKED' : tiny ? 'GATES' : 'SLUICE GATES',
    locked ? v.walking.toFixed(1) + 's WALK' : note, locked ? P.amber : touchTitle ? P.gold : P.muted);
  const font = clip(l.captionH * 0.43, 9.5, 17);
  if (!locked && b.w > (touchTitle ? 29 : 25.5) * font) {
    const label = STEP + '% IN ' + (STEP / (v.drive ?? DRIVE)).toFixed(1) + 's';
    number(c, label, cx(b), b.y + l.captionH / 2, Math.max(9, font * 0.8), P.teal,
      'center', Math.min(b.w * 0.27, b.w - font * 18));
  }
  for (let i = 0; i < 3; i++) {
    const g = l.gates[i], { panel, slider } = g;
    const { x, y, w, h } = panel;
    const selected = ui.gate === i;
    const actual = v.gates[i], set = v.commands[i];
    const moving = actual !== set;
    const col = selected ? P.amber : P.white;
    metal(c, panel, selected ? P.amber : P.line, selected);
    if (selected) fill(c, box(x + 1, y + 1, w - 2, 2), col);
    const top = l.gateRows ? box(right(g.minus), y + 1, g.plus.x - right(g.minus), h * 0.47)
      : box(x + 2, y + 1, w - 4, slider.y - y - 2);
    const size = clip(Math.min(top.h * 0.54, top.w * 0.125), 9, 29);
    const pad = clip(top.w * 0.078, 2, 13);
    const side = Math.min(top.h * 0.72, top.w * 0.225);
    const chip = box(top.x + pad, cy(top) - side / 2, side, side);
    const labelX = right(chip) + pad;
    const labelW = right(top) - labelX - pad;
    fill(c, chip, selected ? col : '#102333');
    stroke(c, chip, selected ? P.gold : P.edge);
    number(c, i + 1, cx(chip), cy(chip), side * 0.71, selected ? '#201c13' : P.white, 'center');
    if (moving || l.vertical) {
      number(c, set + '%', labelX, cy(top), size, col, 'left', labelW * 0.49);
      number(c, Math.round(actual) + '%', right(top) - pad, cy(top), size * 0.8, P.teal, 'right', labelW * 0.45);
      line(c, labelX + labelW * 0.51, top.y + top.h * 0.33, labelX + labelW * 0.51,
        top.y + top.h * 0.67, P.edge);
    } else {
      number(c, set + '%', right(top) - pad, cy(top), size * 1.18, col, 'right', labelW);
    }
    rail(c, slider, actual, set, l.vertical, selected);
    const between = g.minus.y - end(g.plus);
    if (l.vertical && moving && between > 14) {
      const time = Math.max(0.1, Math.abs(actual - set) / (v.drive ?? DRIVE)).toFixed(1) + 's';
      const size = clip(Math.min(between * 0.48, g.plus.w * 0.265), 9, 17);
      number(c, time, cx(g.plus), end(g.plus) + between / 2, size, P.teal, 'center', g.plus.w);
    }
    for (const key of ['minus', 'plus']) {
      const idle = key === 'minus' ? set === 0 : set === 100;
      const plate = button(c, inset(g[key], 1), 'steel', !locked && hot(ui, key, i), held(ui, key, i));
      icon(c, key, cx(plate), cy(plate), Math.min(plate.w, plate.h) * 0.635,
        locked || idle ? P.faint : P.white);
    }
    if (locked) {
      fill(c, inset(panel, 1), '#07172266');
      stripes(c, box(x + 2, y + 1, w - 4, 4), P.amber);
    }
  }
}

function footer(c, l) {
  const b = l.footer;
  if (!b.h) return;
  const size = clip(b.w * 0.011, 10.5, 17);
  const items = [['1 2 3', 'Gate'], ['↑ ↓', 'Open / close'], ['SPACE', 'Staff check'],
    ['A B C', 'Map'], ['D', b.w < 940 ? 'Mute' : 'Mute gauge'],
    ['T', 'Traces'], ['R', 'Restart'], ['P', 'Pause']];
  fill(c, b, '#132532');
  stroke(c, b, '#304554');
  screw(c, b.x + size, cy(b));
  screw(c, right(b) - size, cy(b));
  const available = b.w - size * 6;
  const sum = items.reduce((n, [key, name]) => n + key.length + name.length + 5.2, 0);
  let x = b.x + size * 3;
  for (const [key, label] of items) {
    const slot = available * (key.length + label.length + 5.2) / sum;
    const keyW = size * (key.length * 0.67 + 1.01);
    const cap = box(x, cy(b) - size * 0.82, keyW, size * 1.64);
    fill(c, cap, '#223947');
    stroke(c, cap, '#516b79');
    number(c, key, cx(cap), cy(cap), size * 0.97, P.white, 'center');
    type(c, label, right(cap) + size * 0.59, cy(b), size, P.muted, 'left', slot - keyW - size);
    x += slot;
  }
}

// The plot series depends on the latest hydraulic sample, not the rain
// animation, so build it once per tick even on high-refresh screens.
const strips = new WeakMap();
function consoleView(c, l, v, history, ui) {
  fill(c, box(0, 0, l.width, l.height), '#030a10');
  fill(c, l.frame, fade(c, l.frame, '#112331', '#0b1923'));
  const sample = history.at(-1);
  if (strips.get(history)?.sample !== sample) strips.set(history, { sample, series: stripData(history) });
  const { series } = strips.get(history);
  header(c, l, v, ui);
  windowView(c, l, v, ui);
  meters(c, l, v, series.samples);
  staffButton(c, l, v, ui);
  traces(c, l, v, ui, series);
  gates(c, l, v, ui);
  footer(c, l);
}

// Public state only. The history has meter and gauge readings, never a truth trace.
const backdrops = new WeakMap();
export function render(c, l, v, history, ui) {
  c.save();
  const modal = ui.screen === 'pause' || ui.screen === 'end' || ui.screen === 'camp';
  const last = backdrops.get(c);
  const key = modal && [ui.screen, ui.feed, ...ui.muted, ui.sound, ui.volume].join('/');
  // The panel is stopped behind an opaque overlay. On cursor movement
  // repaint only the overlay interior, keeping the dimmed border unchanged.
  const frozen = modal && last?.layout === l && last.view === v && last.key === key;
  if (frozen) scissor(c, inset(l.overlay, -1));
  else {
    consoleView(c, l, v, history, ui);
    if (modal) backdrops.set(c, { layout: l, view: v, key });
    else backdrops.delete(c);
  }
  if (ui.screen === 'pause') drawPause(c, l, v, ui);
  if (ui.screen === 'end') drawReview(c, l, v, ui);
  if (ui.screen === 'camp') drawCamp(c, l, v, ui, campBank(ui));
  if (frozen) c.restore();
  c.restore();
}
