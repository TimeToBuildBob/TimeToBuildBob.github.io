// The paused log compares relative changes. Its only input is the set of
// public records in ui.log. The end-of-night truth trace has a separate view.
import { GAUGES, HZ } from './levels.js';
import { changeRange, COMPARE } from './evidence.js';
import {
  P, box, clip, clockText, cx, cy, disk, end, fill, inset,
  letter, line, number, path, recessed, right, scissor, signed, stroke, type,
} from './draw.js';

export function drawLog(c, l, ui) {
  const { info, charts, labels, graph, seek, note } = l.log;
  const { log, probe } = ui;
  const t = log[probe], last = log.at(-1), now = clockText(t.tick / HZ) + '.' + t.tick % HZ;
  const narrow = charts.w < 455, short = charts.h < 160;
  const font = clip(Math.min(info.h * 0.51, charts.w * 0.043), 10.5, 20);
  const pad = clip(charts.w * 0.018, 4, 16);
  const cols = [0, 1, 2];
  const span = Math.min(COMPARE, Math.ceil(t.tick / HZ)) + 's';
  const unit = narrow ? '' : ' m';
  recessed(c, info, '#0f202c');
  number(c, now, info.x + pad, cy(info), font, P.gold, 'left', info.w * 0.207);
  const status = narrow ? 'Δ ' + span : 'IN ' + t.inflow.toFixed(1) + '    OUT ' + t.outflow.toFixed(1);
  number(c, status, info.x + info.w * 0.222, cy(info), font * 0.84,
    P.ice, 'left', info.w * (narrow ? 0.182 : 0.37));
  const tail = right(info) - pad;
  const label = 'FLOW ' + signed(t.balance) + ' m';
  const length = Math.min(info.w * 0.37, label.length * font * 0.61);
  c.setLineDash([4, 3]);
  line(c, tail - length - font * 2.4, cy(info), tail - length - font * 0.55, cy(info), P.white, 1.65);
  c.setLineDash([]);
  number(c, label, tail, cy(info), font, P.white, 'right', length);

  const { low, high } = changeRange(log, ui.muted);
  const px = j => graph.x + graph.w * (log.length === 1 ? 1 : j / (log.length - 1));
  const textRight = right(charts) - pad, textMax = textRight - right(graph) - pad * 0.5;
  for (const i of cols) {
    const cap = labels[i], active = ui.feed === i;
    const ink = ui.muted[i] ? '#7699a8' : P.gauges[i];
    const row = { ...cap, w: charts.w };
    const f = clip(Math.min(font * 1.23, row.h * 0.31), 10.1, 25);
    const smallFont = clip(f * 0.79, 9.5, 18);
    const label = letter(i) + (active ? ' • MAP' : ui.muted[i] ? '  ×' : ' ' + GAUGES[i].toUpperCase());
    fill(c, row, i % 2 ? '#0d1d2b' : '#102333');
    line(c, row.x, row.y, right(row), row.y, P.line);
    fill(c, inset(cap, 1, 2), active ? '#254957' : '#1a3040');
    if (active) stroke(c, inset(cap, 1, 2), ink, 1.3);
    const y1 = row.y + row.h * 0.32, y2 = row.y + row.h * 0.68;
    type(c, label, row.x + pad, y1, smallFont, ink, 'left', cap.w - pad * 1.6);
    number(c, t.readings[i].toFixed(2) + ' m', row.x + pad, y2, f, P.white, 'left', cap.w - pad * 1.6);
    number(c, 'Δ ' + span, textRight, y1, smallFont, P.muted, 'right', textMax);
    number(c, signed(t.changes[i]) + unit, textRight, y2, f, ink, 'right', textMax);

    const r = box(graph.x, row.y + row.h * 0.09, graph.w, row.h * 0.82);
    const py = n => end(r) - (n - low) * r.h / (high - low);
    fill(c, r, '#061019');
    scissor(c, inset(r, -1.65));
    for (let j = 0; j < log.length; j++) {
      if (log[j].tick % (5 * HZ) === 0) line(c, px(j), r.y, px(j), end(r), P.line);
    }
    line(c, r.x, py(0), right(r), py(0), '#47606c');
    const flow = log.map((s, j) => [px(j), py(s.balance)]);
    const gauge = log.map((s, j) => [px(j), py(s.changes[i])]);
    if (!ui.muted[i]) path(c, [...gauge, ...flow.slice().reverse()], ink + '30', 1, true);
    c.lineJoin = 'round';
    path(c, gauge, ui.muted[i] ? '#526c7c' : ink, ui.muted[i] ? 1 : short ? 1.9 : 2.8);
    c.setLineDash(short ? [3, 3] : [5, 4]);
    path(c, flow, '#091621cb', short ? 2.4 : 3.2);
    path(c, flow, P.white, short ? 1.22 : 1.8);
    c.setLineDash([]);
    c.restore();
    const x = px(probe);
    line(c, x, r.y - 2, x, end(r) + 2, P.amber, 1.3);
    disk(c, x, py(t.balance), short ? 2 : 3.8, P.white);
    const y = py(t.changes[i]);
    if (y >= r.y && y <= end(r)) disk(c, x, y, short ? 2 : 3.8, ink);
  }
  recessed(c, seek, '#0f202b');
  number(c, clockText(log[0].tick / HZ), seek.x + pad, cy(seek), font * 0.93, P.muted, 'left', labels[0].w - pad);
  number(c, clockText(last.tick / HZ), tail, cy(seek), font * 0.93, P.muted, 'right', textMax);
  line(c, graph.x, cy(seek), right(graph), cy(seek), P.line, 4);
  line(c, graph.x, cy(seek), px(probe), cy(seek), P.amber, 3);
  const thumb = clip(seek.h * 0.36, 7, 12);
  fill(c, box(px(probe) - thumb * 0.62, cy(seek) - thumb, thumb * 1.24, thumb * 2), P.gold);
  line(c, px(probe), cy(seek) - thumb * 0.5, px(probe), cy(seek) + thumb * 0.5, '#855020', 1.5);
  const help = narrow ? 'Drag to compare changes. Tap A–C to map.' :
    'Drag or use ← → to compare changes. Tap A–C to choose the map feed.';
  type(c, help, cx(note), cy(note), font * (narrow ? 0.92 : 0.9), P.white, 'center', note.w - 6, false, 500);
}
