import { GAUGES, HZ, LEVELS, RIVER_LIMIT, WALK } from './levels.js';
import { changesAt, COMPARE } from './evidence.js';
import { drawLandscape } from './landscape.js';
import { drawLog } from './trace.js';
import { drawVolume } from './camp.js';
import {
  P, box, buffer, button, clip, clockText, cx, cy, disk, end, fill, icon, inset,
  letter, line, metal, number, pad2, path, recessed, right, scissor, screw,
  signed, stroke, type,
} from './draw.js';

const stamp = tick => clockText(tick / HZ) + '.' + tick % HZ;
const levelLabel = level => level > 10 && level < 10.005 ? '>10.00' : level.toFixed(2);
const faultName = p => ({
  lag: 'LAG ' + p.seconds + 's', noisy: 'NOISY', stuck: 'STUCK ' + p.at + 's', drift: 'DRIFT', honest: 'HONEST',
  offset: 'OFFSET ' + signed(p.amount) + ' m',
})[p.kind];

const motorHint = 'Open earlier when the level rises. The motors need time to reach your setting.';

export function diagnosis(result, i) {
  const p = result.instruments[i], tag = letter(i);
  switch (p.kind) {
    case 'lag': return tag + ' copied the pool ' + p.seconds + ' s late. Follow the trace that turns with the flow.';
    case 'stuck': return tag + ' froze at ' + clockText(p.at) + '. Watch which traces move after a gate change.';
    case 'drift': return tag + (p.rate < 0 ? ' lost ' : ' gained ') + Math.abs(10 * p.rate).toFixed(2) +
      ' m every 10 s. Compare its change with FLOW.';
    case 'noisy': return tag + ' jittered by ±' + p.amplitude.toFixed(1) + ' m. Check jumps against FLOW.';
    case 'offset': return tag + ' read ' + Math.abs(p.amount).toFixed(2) + ' m ' + (p.amount < 0 ? 'low' : 'high') +
      ' all night. Its changes were right, so only the staff shows it.';
    default: return tag + ' tracked the pool. Its 10 s change followed the flow meters.';
  }
}

// The lies that are not gauges, plus gauges that lied together. Only shown
// after the shift, from the calibration record.
export function reveal(result) {
  const out = [];
  const { meters = {}, gateFaults = [], instruments, trace } = result;
  for (const [key, name] of [['outflow', 'OUT'], ['inflow', 'IN']]) {
    const m = meters[key];
    if (!m || m.kind === 'honest') continue;
    const pct = Math.round(Math.abs(m.factor - 1) * 100);
    out.push(name + ' read ' + pct + '% ' + (m.factor > 1 ? 'high' : 'low') + (key === 'outflow'
      ? '. The village alarm, wired to the river, never agreed with it at 110.'
      : '. Every honest gauge rose faster than the dashes said.'));
  }
  gateFaults.forEach((f, i) => {
    if (!f) return;
    const at = Math.min(trace.length - 1, f.at * HZ);
    const pos = Math.round(trace[at]?.real?.gates[i] ?? 0);
    out.push('Gate ' + (i + 1) + ' seized at ' + clockText(f.at) + ' at ' + pos +
      '%. Its indicator kept moving; OUT stopped answering its taps.');
  });
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) {
      const a = instruments[i], b = instruments[j];
      if (a.kind !== 'honest' && a.kind === b.kind) {
        out.push(letter(i) + ' and ' + letter(j) + ' agreed with each other and were both wrong. The staff settles it.');
      }
    }
  }
  return out;
}

// Pick a meaningful inspection time even if a lagged reading happens to be
// accurate at dawn. The text reports discrepancies, not a guess about intent.
export function summarize(result) {
  const { trace, instruments, status, peakFlow } = result;
  const last = trace.at(-1), won = status === 'dawn';
  const flood = status === 'flood';
  const offsets = last.readings.map(n => n - last.level);
  const magnitude = i => Math.abs(instruments[i].peak);
  const worst = [0, 1, 2].sort((a, b) => magnitude(b) - magnitude(a))[0];
  const mapped = result.station?.at(-1);
  const followedLow = mapped && !mapped.staff && offsets[mapped.feed] < -0.05;
  const low = followedLow ? mapped.feed : offsets.indexOf(Math.min(...offsets));
  const lead = !won && !flood && offsets[low] < -0.05 ? low : worst;
  const inspect = won ? instruments[lead].peakIndex : trace.length - 1;
  let cause = 'Peak pool ' + result.peak.toFixed(2) + ' m';
  let hint = diagnosis(result, lead);
  if (flood) {
    cause = 'Releases over ' + RIVER_LIMIT + ' m³/s used all ' + result.floodSeconds + ' s. Peak ' +
      peakFlow.toFixed(1) + ' m³/s.';
    hint = 'Start closing with 7 s left. Below 110 m³/s the village clock recovers.';
  } else if (!won) {
    cause = 'Water passed the 10 m crest.';
    if (offsets[low] < -0.05) {
      cause += (followedLow ? ' Map ' : ' ') + letter(low) + ' read ' + last.readings[low].toFixed(2) + ' m.';
    }
    if (magnitude(lead) < 0.1 || offsets[low] >= -0.05 || (mapped && !followedLow)) hint = motorHint;
  } else if (instruments.filter(g => g.kind !== 'honest').length > 1 && result.instruments[0].kind === 'drift'
    && result.instruments[1].kind === 'lag') {
    hint = 'A drifted low. B ran 11 s late. Only C kept pace with the flow meters.';
  }
  // On the evidence nights the headline lie may be a meter, a gate or a pair.
  // A lying OUT meter or a lying pair explains more than any one gauge does.
  // Otherwise keep the gauge diagnosis and append the other lies to the readout.
  const told = reveal(result);
  const pair = told.find(t => t.includes('agreed'));
  if (result.meters?.outflow) hint = told[0];
  else if (pair) hint = pair;
  else if (told.length && instruments[lead].kind === 'honest') hint = told[0];
  return {
    won, flood, lead, inspect, cause, hint,
    title: won ? 'Dawn reached' : flood ? 'Village flooded' : 'Dam overtopped',
  };
}

function action(c, r, name, primary = false, glyph = '') {
  const plate = button(c, r, primary ? 'gold' : 'steel');
  const size = clip(Math.min(plate.w * 0.105, plate.h * 0.43), 11, 23);
  const color = primary ? '#211e19' : P.white;
  if (glyph) icon(c, glyph, r.x + r.w * 0.137, cy(plate), size * 1.24, color);
  type(c, name, cx(plate) + (glyph ? r.w * 0.055 : 0), cy(plate),
    size, color, 'center', r.w * (glyph ? 0.65 : 0.9));
}

function plate(c, l, tone) {
  const b = l.overlay;
  fill(c, l.frame, '#000912c9');
  fill(c, inset(b, -3), '#03090e');
  metal(c, b, P.edge);
  fill(c, box(b.x + 1, b.y + 1, b.w - 2, 4), tone);
  if (b.w >= 600 && b.h >= 500) {
    for (const x of [b.x + 11, right(b) - 11]) {
      screw(c, x, b.y + 13);
      screw(c, x, end(b) - 12);
    }
  }
}

export function drawPause(c, l, v, ui) {
  plate(c, l, P.amber);
  const r = l.usable;
  const b = box(r.x, r.y, r.w, l.volume.row.y - r.y - l.gap);
  const live = ui.returnTo === 'play';
  const title = ui.log ? 'Trace log' : live ? 'Shift paused' : 'Field guide';
  const narrow = b.w < 470;
  const compact = b.h < 262;
  const wide = b.w >= 610;
  const font = clip(Math.min(b.w * 0.051, b.h * 0.074), 11, 23);
  const head = Math.max(l.close.h + l.gap, b.h * 0.155);
  const tail = clip(b.h * 0.11, 24, 53);
  type(c, title.toUpperCase(), b.x, b.y + head * 0.436,
    font * (narrow && live ? 1.29 : 1.65), P.cream, 'left', (live ? l.tab.x : l.close.x) - b.x - 6);
  const close = button(c, l.close);
  icon(c, 'close', cx(close), cy(close), close.h * 0.56, P.white);
  if (live) {
    const tab = button(c, l.tab);
    if (tab.w > 105) icon(c, 'chart', tab.x + tab.w * 0.155, cy(tab), font, P.teal);
    type(c, ui.log ? 'GUIDE' : 'TRACES', cx(tab) + (tab.w > 105 ? tab.w * 0.08 : 0), cy(tab),
      clip(tab.w * 0.159, 10.7, 17), P.teal, 'center', tab.w * 0.705);
  }
  if (ui.log) {
    drawLog(c, l, ui);
    action(c, l.secondary, 'RESTART', false, 'restart');
    action(c, l.primary, 'RESUME', true, 'play');
    return;
  }
  const walk = v.walkTime ?? WALK;
  const rows = [
    ['GATES', 'Open + to stay below 10 m. Split orders across gates for faster travel.',
      '+ opens, − closes. Stay below 10 m.', '1 2 3   ↑ ↓', 'out'],
    ['FLOW', 'Dashes show the rise or fall from IN minus OUT. Match each 10 s change.',
      'Match each 10 s change to the dashes.', 'IN − OUT', 'in'],
    ['MAP', 'Tap a trace to map its claim. Hold to mute. Tap again to restore.',
      'Tap a trace to map it. Hold to mute.', 'A B C   D', 'chart'],
    ['STAFF', 'Get a true reading after ' + walk + ' s. Orders lock while the motors keep moving.',
      'Read the staff. Orders lock for ' + walk + ' s.', 'SPACE', 'staff'],
    ['VILLAGE', 'Aim near 100. Use short bursts over 110 for high water. Close by 7 s left.',
      'Over 110 costs time. Close by 7 s left.', '110 m³/s', 'home'],
    ['SCORE', 'Dawn earns 1,000 points plus 100 per unused check, less village damage.',
      '1,000 + 100 per check left − damage.', '+ 100', 'sun'],
  ];
  // Once the evidence itself can lie, the score line gives way to the one
  // instrument that cannot: the village alarm is wired to the river.
  if (ui.scores[4] > 0) {
    rows[5] = ['ALARM', 'The village alarm sounds at a true 110. If OUT disagrees, OUT is wrong.',
      'Alarm = true 110. OUT can lie.', 'TRUE 110', 'home'];
  }
  const track = (b.h - head - tail) / rows.length;
  const small = b.w < 340 || compact;
  const size = clip(Math.min(b.w * (narrow ? 0.046 : 0.026), track * (compact ? 0.53 : 0.357)), 10.1, 18);
  const side = wide ? b.w * 0.162 : 0;
  const keyW = b.w * (narrow ? 0.217 : 0.183);
  rows.forEach(([label, text, brief, key, symbol], i) => {
    const y = b.y + head + i * track;
    const ink = i === 4 ? P.amber : i === 5 ? P.gold : P.teal;
    const mid = y + track * 0.5;
    const start = wide && track >= 30 ? size * 1.8 : 0;
    line(c, b.x, y, right(b), y, P.line);
    if (start) icon(c, symbol, b.x + size * 0.62, mid, size * 1.34, ink);
    number(c, label, b.x + start, mid, size * 0.94, ink, 'left', keyW - start - 4);
    const words = box(b.x + keyW, y + 1, b.w - keyW - side, track - 2);
    const textToShow = small && !(narrow && track >= 42) ? brief : text;
    lines(c, textToShow, words, size, P.white, 2);
    if (side) {
      const cap = box(right(b) - side + 5, mid - size * 0.83, side - 5, size * 1.66);
      fill(c, cap, '#10202d');
      stroke(c, cap, P.line);
      number(c, key, cx(cap), mid, size * 0.91, ink, 'center', cap.w - 6);
    }
  });
  const guide = narrow || compact ? 'PLAY NIGHT' : 'SELECT A NIGHT';
  const yy = end(b) - tail * 0.46;
  const yySize = clip(tail * 0.397, 10.5, 17);
  type(c, guide, b.x, yy, yySize, P.muted, 'left', b.w * 0.41);
  const done = ui.scores.filter(n => n > 0).length;
  const best = 'BEST ' + (ui.scores[v.id - 1] || '—');
  number(c, done + '/' + LEVELS.length + ' SAFE   ' + best, right(b), yy, yySize, P.gold, 'right', b.w * 0.58);
  drawVolume(c, l, ui);
  l.nights.forEach((rect, i) => {
    const current = i === v.id - 1;
    const open = i === 0 || ui.scores[i - 1] > 0;
    if (!open) {
      fill(c, rect, '#08141d');
      stroke(c, inset(rect, 0.5), P.line);
      type(c, pad2(i + 1), cx(rect), cy(rect), Math.min(rect.h * 0.34, 15), P.faint, 'center', rect.w - 6);
      fill(c, box(cx(rect) - 4, end(rect) - 7, 8, 3), P.line);
      return;
    }
    const p = button(c, rect);
    if (current) stroke(c, inset(rect, 1), P.amber, 2);
    const score = ui.scores[i];
    const label = pad2(i + 1) + (p.w > 135 ? '  ' + LEVELS[i].name : '');
    const two = score && p.h >= 40;
    type(c, label, cx(p), cy(p) - (two ? p.h * 0.16 : 0), Math.min(p.h * 0.39, 17),
      current ? P.gold : P.white, 'center', p.w - 6);
    if (two) number(c, String(score), cx(p), p.y + p.h * 0.729,
      Math.min(p.h * 0.27, 14), P.teal, 'center', p.w - 5);
    if (score) fill(c, box(p.x + 2, end(p) - 3, p.w - 4, 3), P.teal);
  });
  action(c, l.secondary, 'RESTART', false, 'restart');
  const resume = { end: 'REPORT', title: 'START' }[ui.returnTo] ?? 'RESUME';
  action(c, l.primary, resume, true, 'play');
}

export function reviewPlot(l) {
  const b = l.plot;
  const narrow = b.w < 465, small = b.h < 152;
  const legend = box(b.x, b.y, b.w, clip(b.h * 0.135, 17, 34));
  const width = Math.min(163, b.w * (narrow ? 0.232 : 0.224));
  const rightW = Math.min(136, b.w * (narrow ? 0.202 : 0.174));
  const strip = box(b.x, end(b) - b.h * 0.145, b.w, b.h * 0.145);
  const graph = box(b.x + width, end(legend), b.w - width - rightW, strip.y - end(legend));
  const labels = GAUGES.map((_, i) => box(b.x, graph.y + i * graph.h / 3, width, graph.h / 3));
  return { legend, graph, strip, labels, small, narrow };
}
export function scrubIndex(l, result, x) {
  const { graph } = reviewPlot(l);
  return Math.round(clip((x - graph.x) / graph.w, 0, 1) * result.trace.at(-1).tick);
}

// A finished trace cannot change. Rasterize the four long paths once at
// display resolution and draw just the probes and annotations on each drag.
// Keep a single set of images per living report, invalidated on resize.
const papers = new WeakMap();
function chartPaper(c, l, report) {
  const sx = c.canvas ? c.canvas.width / l.width : 1;
  const sy = c.canvas ? c.canvas.height / l.height : 1;
  const saved = papers.get(report);
  if (saved?.context === c && saved.layout === l && saved.sx === sx && saved.sy === sy) return saved;
  const all = report.trace.flatMap(h => [...h.readings, h.level]);
  const top = Math.max(10, ...all) + 0.3;
  const base = Math.min(5, ...all) - 0.3;
  const prints = [];
  function layer(index, bounds, draw) {
    const x = Math.floor(bounds.x * sx), y = Math.floor(bounds.y * sy);
    if (!prints[index]) {
      const w = Math.ceil(right(bounds) * sx) - x, h = Math.ceil(end(bounds) * sy) - y;
      const image = buffer(w, h);
      const ink = image.getContext('2d');
      ink.setTransform(sx, 0, 0, sy, -x, -y);
      draw(ink);
      prints[index] = image;
    }
    const image = prints[index];
    c.drawImage(image, x / sx, y / sy, image.width / sx, image.height / sy);
  }
  const paper = { context: c, layout: l, sx, sy, top, base, layer };
  papers.set(report, paper);
  return paper;
}

function compare(c, l, report, focus, ui) {
  const { legend, graph, strip, labels, narrow, small } = reviewPlot(l);
  const { trace, instruments } = report;
  const full = l.plot, t = trace[focus], finalTick = trace.at(-1).tick;
  const fh = clip(Math.min(legend.h * 0.49, full.w * 0.035), 10, 17);
  recessed(c, legend, '#101e2b');
  const label = (narrow ? 'TRUE ' : 'TRUE LEVEL   ') + levelLabel(t.level) + ' m';
  c.setLineDash([4, 3]);
  line(c, full.x + 5, cy(legend), full.x + 5 + fh * 1.65, cy(legend), P.white, 1.8);
  c.setLineDash([]);
  number(c, label, full.x + fh * 2.4, cy(legend), fh, P.white, 'left', full.w * 0.37);
  type(c, narrow ? 'DRAG / A–C' : 'DRAG  •  TAP A–C', legend.x + full.w * 0.54, cy(legend),
    Math.max(9, fh * 0.82), P.muted, 'center', full.w * 0.235);
  const time = stamp(t.tick) + (narrow ? '' : ' / ' + stamp(finalTick));
  number(c, time, right(legend) - 6, cy(legend), fh, P.gold, 'right', full.w * 0.31);

  const { top, base, layer } = chartPaper(c, l, report);
  const px = h => graph.x + graph.w * h.tick / finalTick;
  for (let i = 0; i < 3; i++) {
    const ink = P.gauges[i], profile = instruments[i];
    const r = box(full.x, graph.y + i * graph.h / 3, full.w, graph.h / 3);
    const plot = box(graph.x, r.y + r.h * 0.09, graph.w, r.h * 0.82);
    const py = n => end(plot) - (n - base) / (top - base) * plot.h;
    const size = clip(Math.min(r.h * 0.35, full.w * 0.042), 9.5, 20);
    const smallFont = clip(size * 0.8, 9.3, 16);
    const insetX = clip(full.w * 0.018, 4, 15);
    fill(c, r, i % 2 ? '#0d1d2b' : '#102333');
    line(c, r.x, r.y, right(r), r.y, P.line);
    const active = ui.inspectGauge === i || (ui.hover?.type === 'inspect' && ui.hover.index === i);
    const cap = inset(labels[i], 1, 2);
    fill(c, cap, active ? '#294653' : '#182f40');
    fill(c, box(cap.x, cap.y, active ? 3 : 1, cap.h), ink);
    const label = narrow ? letter(i) + ' ' + GAUGES[i].toUpperCase() : letter(i) + '  ' + GAUGES[i].toUpperCase();
    type(c, label, r.x + insetX, r.y + r.h * 0.319,
      size, ink, 'left', graph.x - r.x - insetX * 1.2);
    number(c, faultName(profile), r.x + insetX, r.y + r.h * 0.72,
      smallFont, profile.kind === 'honest' ? P.muted : P.gold, 'left', graph.x - r.x - insetX * 1.2);
    number(c, t.readings[i].toFixed(2) + (narrow ? '' : ' m'), right(r) - insetX, r.y + r.h * 0.33, size,
      ink, 'right', right(r) - right(graph) - insetX - 2);
    const error = +(t.readings[i] - t.level).toFixed(2);
    const delta = Math.abs(error) < 0.005 ? 'MATCH' : signed(error) + (narrow ? '' : ' m');
    number(c, delta, right(r) - insetX, r.y + r.h * 0.72, smallFont,
      error ? P.orange : P.muted, 'right', right(r) - right(graph) - insetX - 2);
    layer(i, inset(plot, -2), c => {
      fill(c, plot, '#050f19');
      scissor(c, inset(plot, -1.5));
      for (let j = 1; j < 6; j++) {
        const x = plot.x + j * plot.w / 6;
        line(c, x, plot.y, x, end(plot), '#233848');
      }
      line(c, plot.x, py(10), right(plot), py(10), '#993d40');
      const real = trace.map(h => [px(h), py(h.level)]);
      const gauge = trace.map(h => [px(h), py(h.readings[i])]);
      if (profile.kind !== 'honest') path(c, [...gauge, ...real.slice().reverse()], ink + '30', 1, true);
      c.lineJoin = 'round';
      if (profile.kind === 'noisy') {
        path(c, gauge, ink + 'cc', small ? 0.75 : 1.2);
        path(c, real, '#0f1621d9', small ? 2.7 : 4.5);
      } else path(c, gauge, ink, small ? 1.6 : 2.8);
      c.setLineDash(small ? [4, 3] : [6, 5]);
      path(c, real, P.white, small ? 1.1 : 1.8);
      c.setLineDash([]);
      for (const h of trace) {
        if (h.staff != null) disk(c, px(h), py(h.level), small ? 1.5 : 2.7, P.gold);
      }
      c.restore();
    });
    scissor(c, inset(plot, -1.5));
    // Trace an old measurement back to the moment it was actually true.
    const source = profile.kind === 'lag' ? Math.max(0, focus - profile.seconds * HZ)
      : profile.kind === 'stuck' ? Math.min(focus, profile.at * HZ) : focus;
    if (source < focus) {
      const start = px(trace[source]), y = py(trace[source].level);
      line(c, start, y, px(t), y, P.gold, 1.1);
      disk(c, start, y, small ? 2.4 : 4.1, P.gold);
      disk(c, start, y, small ? 1.2 : 2.3, P.black);
    }
    c.restore();
    const x = px(t);
    line(c, x, plot.y - 1, x, end(plot) + 1, P.amber, 1.35);
    disk(c, x, py(t.level), small ? 2 : 3.8, P.white);
    disk(c, x, py(t.readings[i]), small ? 2 : 3.8, ink);
  }
  // Release history shares the same time cursor. Colour shows when a release
  // spent the village's finite tolerance, including bursts before a recovery.
  fill(c, strip, '#071621');
  const limit = RIVER_LIMIT;
  const lyingOut = report.meters?.outflow && trace[0].real;
  const flowTop = Math.max(167, report.peakFlow, ...(lyingOut ? trace.map(h => h.outflow) : []));
  const py = n => end(strip) - 2 - (strip.h - 4) * n / flowTop;
  const insetX = clip(full.w * 0.018, 4, 15);
  layer(3, strip, c => {
    const flow = trace.map(h => [px(h), py(h.outflow)]);
    for (let j = 1; j < trace.length; j++) {
      if (trace[j].risk <= trace[j - 1].risk) continue;
      const start = px(trace[j - 1]);
      while (j + 1 < trace.length && trace[j + 1].risk > trace[j].risk) j++;
      fill(c, box(start, strip.y, px(trace[j]) - start, strip.h), '#b84b32a0');
    }
    line(c, graph.x, py(limit), right(graph), py(limit), '#d77861', 1);
    path(c, flow, P.teal, small ? 1.15 : 1.9);
    // A lying OUT meter: the white dashes are the river, as on the level rows.
    if (lyingOut) {
      c.save();
      c.setLineDash([5, 4]);
      path(c, trace.map(h => [px(h), py(h.real.outflow)]), P.white, small ? 1 : 1.5);
      c.restore();
    }
  });
  // A seized gate: mark when it stopped, since every trace above looks honest.
  (report.gateFaults || []).forEach((fault, g) => {
    if (!fault || fault.at * HZ > finalTick) return;
    const x = px({ tick: fault.at * HZ });
    c.save();
    c.setLineDash([2, 3]);
    line(c, x, strip.y + 1, x, end(strip) - 1, P.gold, 1.2);
    c.restore();
    type(c, 'G' + (g + 1) + (narrow ? '' : fault.kind === 'stuck' ? ' SEIZED' : ' SLOW'), x + 4,
      strip.y + fh * 0.55, fh * 0.68, P.gold, 'left', Math.max(0, right(graph) - x - 6));
  });
  line(c, px(t), strip.y, px(t), end(strip), P.amber);
  disk(c, px(t), py(t.outflow), small ? 2 : 3, P.white);
  type(c, lyingOut ? (narrow ? 'OUT ≠' : 'OUT METER') : narrow ? 'OUT' : 'OUTFLOW', strip.x + insetX, cy(strip), fh,
    P.teal, 'left', graph.x - strip.x - 6);
  number(c, t.outflow.toFixed(1) + (narrow ? '' : ' m³/s'), right(strip) - insetX,
    cy(strip), fh, t.outflow > limit ? P.red : P.teal, 'right', right(strip) - right(graph) - insetX - 2);
}

function lines(c, text, b, font, color, maxLines) {
  c.font = '500 ' + font + 'px Arial, Helvetica, sans-serif';
  let rows = [text];
  if (maxLines > 1 && c.measureText(text).width > b.w) {
    // Prefer a sentence boundary when both halves fit. Avoid stranding a
    // unit like “m.” or the last word of a hint on its own line.
    let best = Infinity;
    for (const { index } of text.matchAll(/ /g)) {
      const a = text.slice(0, index), bText = text.slice(index + 1);
      if (/^\d+$/.test(a.split(' ').at(-1)) && /^s\b/.test(bText)) continue;
      const widest = Math.max(c.measureText(a).width, c.measureText(bText).width);
      const cost = widest + Math.max(0, widest - b.w) * 10 - (a.endsWith('.') ? font * 3 : 0);
      if (cost < best) {
        rows = [a, bText];
        best = cost;
      }
    }
  }
  const height = Math.min(b.h / rows.length, font * 1.32);
  rows.forEach((s, i) => type(c, s, b.x, cy(b) + (i + 0.5 - rows.length / 2) * height,
    font, color, 'left', b.w, false, 500));
}

export function replayEvidence(result, focus, instrument) {
  const { trace, station } = result;
  const channel = instrument ?? station[focus].feed;
  return {
    channel, span: Math.min(COMPARE, focus / HZ), balance: trace[focus].balance,
    change: changesAt(trace, focus)[channel],
  };
}

function replayDeltas(c, b, ui, font) {
  const { channel, span, balance, change } = replayEvidence(ui.report, ui.cursor, ui.inspectGauge);
  const small = b.w < 455;
  const label = span + 's' + (small ? ' Δ' : ' CHANGE');
  const positions = [0, small ? 0.21 : 0.254, 0.65, 1];
  const values = [label, 'FLOW ' + signed(balance) + ' m', letter(channel) + ' ' + signed(change) + ' m'];
  const colors = [P.muted, P.white, P.gauges[channel]];
  values.forEach((value, i) => {
    const w = (positions[i + 1] - positions[i]) * b.w;
    number(c, value, b.x + positions[i] * b.w + w * 0.5, cy(b), font, colors[i], 'center', w - 5);
  });
}

// Rewind the very same map. White is the actual surface, the coloured
// line is the feed that was connected at that instant (including staff).
function replay(c, b, v, ui) {
  const sample = ui.report.trace[ui.cursor], panel = ui.report.station[ui.cursor];
  const map = drawLandscape(c, b, {
    ending: 'replay', seconds: sample.tick / HZ, motion: ui.motion,
    toDawn: v.duration - sample.tick / HZ, inflow: sample.inflow, outflow: sample.outflow,
    openings: panel.gates, claim: sample.level, risk: sample.risk / v.floodSeconds,
    walking: panel.walking, walkTime: v.walkTime, staff: panel.staff,
  });
  const size = clip(Math.min(b.w * 0.038, b.h * 0.214), 9, 20);
  const pad = size * 0.52, x = b.x + pad;
  const ink = panel.staff ? P.gold : P.gauges[panel.feed];
  const short = b.h < 55;
  const label = panel.staff ? 'STAFF' : 'MAP ' + letter(panel.feed);
  const head = short ? 'REPLAY' : 'REPLAY ' + stamp(sample.tick);
  const claimY = map.levelY(panel.claim), actualY = map.waterY;
  const far = map.damX - pad, from = b.x + b.w * (short ? 0.165 : 0.02);
  line(c, from, claimY, far, claimY, ink, 2.2);
  line(c, far, claimY, far, actualY, ink, 1.6);
  c.setLineDash([4, 3]);
  line(c, from, actualY, far, actualY, P.white, 1.6);
  c.setLineDash([]);
  disk(c, far, claimY, 2, ink);
  disk(c, far, actualY, 2, P.white);
  const badgeH = size * 1.52;
  const max = b.w * 0.395 - pad;
  fill(c, box(b.x, b.y, Math.min(max, size * (short ? 5.2 : 10.1)), badgeH), '#03131eef');
  number(c, head, x, b.y + badgeH / 2, size, P.gold, 'left', max - pad);
  fill(c, box(b.x, end(b) - badgeH, Math.min(max, size * 9.7), badgeH), '#03131eef');
  number(c, label + ' ' + panel.claim.toFixed(2) + ' m', x, end(b) - badgeH / 2,
    size, ink, 'left', max - pad);
  const w = Math.min(b.w * 0.322, size * 10.6);
  const y = b.y + Math.min(pad * 0.55, (b.h - badgeH * 2) / 2);
  const rightX = right(b) - w;
  fill(c, box(rightX, y, w, badgeH * 2), '#06121aee');
  for (const [j, key] of ['commands', 'gates'].entries()) {
    const text = (j ? 'NOW ' : 'SET ') + panel[key].map(Math.round).join(' ') + '%';
    number(c, text, rightX + pad, y + badgeH * (j + 0.5), size * 0.9,
      j ? P.teal : P.cream, 'left', w - 2 * pad);
  }
  stroke(c, b, P.line);
}

function panorama(c, b, v, ui, summary) {
  if (ui.replay && ui.report.station) return replay(c, b, v, ui);
  const { won, title } = summary;
  const result = ui.report;
  const tiny = b.w < 455;
  const tall = b.h > 56;
  const tone = won ? P.teal : P.red;
  drawLandscape(c, b, {
    ending: result.status, seconds: v.tick / HZ + (ui.finishAge || 0),
    motion: ui.motion, toDawn: v.duration - v.tick / HZ, inflow: v.inflow, outflow: v.outflow,
    openings: v.gates, claim: result.trace.at(-1).level, risk: v.risk / v.floodSeconds,
  });
  const shade = tiny
    ? c.createLinearGradient(0, b.y, 0, end(b))
    : c.createLinearGradient(b.x, 0, right(b), 0);
  const stops = tiny ? [[0, '#030c14ff'], [0.29, '#030c14d6'], [0.7, '#03132100']]
    : [[0, '#06121aff'], [0.31, '#06121ad9'], [0.49, '#06121a05'],
      [0.70, '#06121a00'], [0.86, '#06121abd'], [1, '#06121afa']];
  for (const [pos, color] of stops) shade.addColorStop(pos, color);
  fill(c, b, shade);
  stroke(c, b, '#081119');
  const pad = clip(b.w * 0.02, 6, 18);
  const max = clip(Math.min(b.w * (tiny ? 0.063 : 0.042), b.h * 0.446), 13, 35);
  const x = b.x + pad, rightX = right(b) - pad;
  const span = b.w * (tiny ? 0.66 : 0.436);
  const y = b.y + b.h * (tiny ? 0.237 : tall ? 0.635 : won ? 0.333 : 0.5);
  const score = won ? result.score + ' PTS' : tiny ? 'N' + pad2(v.id) : stamp(v.tick);
  const scoreColor = won ? P.gold : P.cream;
  type(c, title.toUpperCase(), x, y + 2, max, '#02101b', 'left', span);
  type(c, title.toUpperCase(), x, y, max, tone, 'left', span);
  number(c, score, rightX, y, max * (tiny ? 0.75 : 0.86), scoreColor, 'right', b.w * 0.25);
  const cleared = ui.scores.filter(n => n > 0).length;
  const all = won && cleared === LEVELS.length;
  const total = ui.scores.reduce((a, n) => a + n, 0);
  const record = all ? 'BEST TOTAL ' + total : ui.newBest ? 'NEW BEST' : 'BEST ' + ui.scores[v.id - 1];
  if (!tiny && tall) {
    const tag = all ? 'ALL TEN NIGHTS SAFE' : 'NIGHT ' + pad2(v.id) + '   /   ' + v.name.toUpperCase();
    const yy = b.y + b.h * 0.25;
    number(c, tag, x, yy, max * 0.478, P.cream, 'left', span);
    number(c, won ? record : 'SHIFT ENDED', rightX, yy, max * 0.45, P.white, 'right', b.w * 0.23);
  } else if (won) {
    const tag = all ? 'ALL 10 SAFE' : cleared + '/' + LEVELS.length + ' SAFE';
    const h = Math.min(19, b.h * 0.35);
    const yy = end(b) - h - Math.min(4, b.h * 0.06);
    const font = clip(h * 0.68, 8.8, 11.6);
    for (const [j, value] of [tag, record].entries()) {
      const width = Math.min(font * (value.length * 0.61 + 1.5), b.w * 0.37);
      const label = box(j ? rightX - width : x, yy, width, h);
      fill(c, label, '#04121aeb');
      number(c, value, cx(label), cy(label), font, j ? P.gold : P.cream, 'center', width - 5);
    }
  }
}

export function drawReview(c, l, v, ui) {
  const result = ui.report;
  const summary = summarize(result);
  const { won, flood, cause, hint } = summary;
  const focus = ui.cursor ?? summary.inspect;
  const r = l.usable;
  const short = r.h < 365;
  const narrow = r.w < 465;
  const tone = won ? P.teal : P.red;
  const space = l.plot.y - r.y;
  const h = clip(Math.min(space * 0.215, r.w * 0.052), 11, 25);
  const size = clip(Math.min(h * 0.9, r.w * 0.047), 10.5, 20);
  plate(c, l, tone);
  const banner = box(r.x, r.y, r.w, space * (narrow ? 0.65 : 0.675));
  panorama(c, banner, v, ui, summary);
  const description = won
    ? (narrow ? '' : cause + '    /    ') + Math.round(v.damage) + ' damage    /    ' + v.checks +
      (v.checks === 1 ? ' check left' : ' checks left')
    : flood && narrow ? result.floodSeconds + ' s reserve gone. Peak ' + result.peakFlow.toFixed(1) + ' m³/s.' : cause;
  const subtitle = box(r.x, end(banner), r.w, l.plot.y - end(banner));
  const font = Math.min(space * 0.185, size);
  if (ui.replay && result.station) replayDeltas(c, subtitle, ui, font);
  else lines(c, description, subtitle, font, P.white, narrow && !short ? 2 : 1);
  compare(c, l, result, focus, ui);

  const info = box(r.x, end(l.plot), r.w, l.actions.y - end(l.plot));
  const pad = clip(info.h * 0.11, 3, 10);
  const cursor = result.trace[focus];
  const picked = ui.inspectGauge != null;
  const channel = ui.inspectGauge ?? summary.lead;
  const p = result.instruments[channel];
  const past = ui.replay && !picked && result.station?.[focus];
  const showClock = flood && !picked;
  // When every gauge was honest the liar is a meter or a gate: name it here.
  let liar = null;
  if (!showClock && !past && !picked && result.instruments.every(i => i.kind === 'honest')) {
    const meter = [['outflow', 'OUT'], ['inflow', 'IN']].find(([k]) => result.meters?.[k]?.factor);
    const gate = (result.gateFaults || []).findIndex(Boolean);
    if (meter) {
      const f = result.meters[meter[0]].factor;
      liar = [meter[1] + ' METER', (f > 1 ? '+' : '−') + Math.round(Math.abs(f - 1) * 100) + '%  ' + (f > 1 ? 'HIGH' : 'LOW')];
    } else if (gate >= 0) liar = ['GATE ' + (gate + 1), 'SEIZED ' + clockText(result.gateFaults[gate].at)];
  }
  const note = liar ? liar[0] : showClock ? 'FLOOD CLOCK' : past ? 'MAP ERROR' : picked && p.kind === 'honest' ? 'AT PEAK POOL'
    : won || picked ? 'BIGGEST MISS' : 'AT THE CREST';
  const err = won || picked ? p.peak : result.trace.at(-1).readings[channel] - result.trace.at(-1).level;
  const missed = letter(channel) + '  ' + faultName(p) + '    ' + signed(+err.toFixed(2)) + ' m';
  const clock = liar ? liar[1] : showClock ? (result.floodSeconds - cursor.risk).toFixed(1) + ' s LEFT'
    : past ? (past.staff ? 'STAFF' : letter(past.feed)) + '  ' +
      signed(+(past.claim - cursor.level).toFixed(2)) + ' m' : missed;
  number(c, note, r.x, info.y + info.h * 0.234, size * 0.87, P.muted, 'left', r.w * 0.445);
  number(c, clock, right(r), info.y + info.h * 0.234, size * 0.91, P.gold, 'right', r.w * 0.54);
  const textBox = box(info.x + 10, info.y + info.h * 0.43, info.w - 10, info.h * 0.57 - pad);
  fill(c, box(info.x, textBox.y, 3, textBox.h), P.amber);
  lines(c, picked ? diagnosis(result, channel) : hint, textBox, size * 0.91, P.white, short ? 1 : 2);
  const last = v.id === LEVELS.length;
  action(c, l.secondary, won && !last ? 'REPLAY' : 'NIGHTS', false, won && !last ? 'restart' : '');
  action(c, l.primary, !won ? 'RETRY' : last ? 'PLAY AGAIN' : 'NIGHT ' + pad2(v.id + 1), true,
    won ? 'play' : 'restart');
}
