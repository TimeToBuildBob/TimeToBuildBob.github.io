// CSS-pixel rectangles. Drawing, hit testing, drag mapping and the accessible
// controls all use this same layout, including after an orientation change.
const box = (x, y, w, h) => ({ x, y, w, h });
const bound = (x, low, high) => Math.max(low, Math.min(high, x));
const row = (b, i, count, gap = 0) => {
  const h = (b.h - gap * (count - 1)) / count;
  return box(b.x, b.y + (h + gap) * i, b.w, h);
};
const column = (b, i, count, gap = 0) => {
  const w = (b.w - gap * (count - 1)) / count;
  return box(b.x + (w + gap) * i, b.y, w, b.h);
};
const bottom = r => r.y + r.h;
const right = r => r.x + r.w;
export const contains = (r, x, y) => r && x >= r.x && x < right(r) && y >= r.y && y < bottom(r);

export function controlLayout(width, height) {
  const w = Math.min(width, Math.max(height * 2.12, 700));
  const h = Math.min(height, w * 2.4);
  const x = (width - w) / 2, y = (height - h) / 2;
  const stacked = h >= 410 && (w < 620 || h > w * 1.08);
  const desk = !stacked && w >= 760 && h >= 510;
  const compact = !desk && !stacked;
  const gap = desk ? bound(Math.round(h * 0.012), 6, 16) : h <= 360 ? 2 : h < 500 ? 3 : 5;
  const margin = desk ? Math.max(gap, Math.round(w * 0.013)) : 4;
  const inner = box(x + margin, y + gap, w - margin * 2, h - gap * 2);
  const headerH = desk ? bound(h * 0.069, 44, 80)
    : bound(h * 0.064, Math.min(40, h * 0.13), 60);
  const header = box(inner.x, inner.y, inner.w, headerH);
  const pause = box(right(header) - headerH, header.y, headerH, headerH);
  const sound = box(pause.x - headerH - gap, header.y, headerH, headerH);
  const footH = desk ? bound(h * 0.052, 32, 54) : 0;
  const footer = box(inner.x, bottom(inner) - footH, inner.w, footH);

  const staffH = stacked ? bound(h * 0.075, 44, 70) : 0;
  const flowH = stacked ? bound(h * 0.098, 44, 83)
    : desk ? bound(h * 0.118, 62, 132) : bound(h * 0.1375, Math.min(44, h * 0.16), 65);
  const area = bottom(footer) - footH - bottom(header) - flowH - (footH ? gap : 0)
    - (stacked ? staffH + 2 * gap : 0) - 3 * gap;
  let sceneH, gaugeH, gateH;
  if (stacked) {
    gaugeH = Math.round(area * 0.347);
    gateH = Math.max(100, Math.round(area * 0.322));
    sceneH = area - gaugeH - gateH;
  } else {
    sceneH = desk ? Math.round(area * 0.473)
      : Math.round(Math.max(area * 0.29, Math.min(area - 154, area * 0.37)));
    gaugeH = gateH = area - sceneH;
  }
  const scene = box(inner.x, bottom(header) + gap, inner.w, sceneH);
  const flow = box(inner.x, bottom(scene) + gap, inner.w, flowH);
  const split = compact && w < 520 ? 0.53 : 0.565;
  const levelPanel = box(inner.x, bottom(flow) + gap,
    stacked ? inner.w : Math.floor((inner.w - gap) * split), gaugeH);
  const gatePanel = stacked
    ? box(inner.x, bottom(levelPanel) + gap, inner.w, gateH)
    : box(right(levelPanel) + gap, levelPanel.y, right(inner) - right(levelPanel) - gap, gateH);

  const staffW = Math.min(flow.w * 0.255, Math.max(flow.w * 0.21, 100));
  const staff = stacked
    ? box(inner.x, bottom(gatePanel) + gap, inner.w, staffH)
    : box(right(flow) - staffW, flow.y, staffW, flow.h);
  const meters = box(flow.x, flow.y, stacked ? flow.w : staff.x - flow.x - gap, flow.h);
  const inflow = box(meters.x, meters.y, Math.floor(meters.w * 0.248), meters.h);
  const outflow = box(right(inflow), meters.y, inflow.w, meters.h);
  const village = box(right(outflow), meters.y, right(meters) - right(outflow), meters.h);

  const captionH = compact && gaugeH < 165 ? 18 : bound(gaugeH * 0.15, Math.min(21, gaugeH * 0.19), 46);
  const levels = box(levelPanel.x, levelPanel.y + captionH, levelPanel.w, gaugeH - captionH);
  const gauges = [0, 1, 2].map(i => row(levels, i, 3, 2));
  const gateRows = !stacked && gatePanel.w < 277;
  const vertical = !gateRows && gateH >= 194 && gatePanel.w >= 309;
  const bank = box(gatePanel.x, gatePanel.y + captionH, gatePanel.w, gateH - captionH);
  const gates = [0, 1, 2].map(i => {
    const panel = gateRows ? row(bank, i, 3, 2) : column(bank, i, 3, gap);
    const { x, y, w, h } = panel;
    let plus, minus, slider;
    if (gateRows) {
      const size = Math.min(h, w * 0.3, 48);
      minus = box(x, y, size, h);
      plus = box(x + w - size, y, size, h);
      slider = box(right(minus) + 2, y + h * 0.46, plus.x - right(minus) - 4, h * 0.54);
    } else if (vertical) {
      const pad = bound(w * 0.065, 5, 14);
      const size = Math.min(w * 0.415, h * 0.335, 84);
      const sx = x + w - size - pad;
      const top = y + h * 0.24;
      plus = box(sx, top, size, size);
      minus = box(sx, y + h - size - pad, size, size);
      slider = box(x + pad, top, sx - x - 2 * pad, y + h - pad - top);
    } else {
      const size = Math.min(Math.max(44, h * 0.385), h * 0.56);
      const bw = (w - 4) / 2;
      minus = box(x + 1, y + h - size, bw, size);
      plus = box(x + w - bw - 1, y + h - size, bw, size);
      slider = box(x + 3, y + (h - size) * 0.48, w - 6, (h - size) * 0.52);
    }
    return { panel, minus, plus, slider };
  });

  // Overlay buttons have their own hit plane while the hydraulics are stopped.
  const overlayW = Math.min(inner.w, desk ? 940 : 720);
  const overlayH = Math.min(inner.h, desk ? 675 : 720);
  const overlay = box((width - overlayW) / 2, (height - overlayH) / 2, overlayW, overlayH);
  const pad = Math.min(overlay.w * 0.045, overlay.h * 0.04);
  const usable = box(overlay.x + pad, overlay.y + pad, overlay.w - 2 * pad, overlay.h - 2 * pad);
  const btn = bound(usable.h * 0.10, Math.min(42, usable.h * 0.155), 59);
  const actions = box(usable.x, bottom(usable) - btn, usable.w, btn);
  const primary = column(actions, 1, 2, gap);
  const secondary = column(actions, 0, 2, gap);
  // Ten nights fit one row when each button keeps a usable width. Narrow
  // screens stack them five and five.
  const one = usable.w >= 520;
  const rows = one ? 1 : 2;
  const chooser = box(usable.x, actions.y - btn * rows - gap * (rows + 1), usable.w, btn * rows + gap * (rows - 1));
  const nights = Array.from({ length: 10 }, (_, i) => {
    const line = one ? chooser : row(chooser, Math.floor(i / 5), 2, gap);
    return one ? column(line, i, 10, gap) : column(line, i % 5, 5, gap);
  });
  // A volume row sits above the chooser: quieter, a level bar, louder.
  const volH = bound(btn * 0.78, 30, 46);
  const volRow = box(usable.x, chooser.y - volH - gap, usable.w, volH);
  const volumeRow = r => {
    const volW = Math.min(usable.w, 360);
    const b = box(right(usable) - volW, r.y, volW, volH);
    return {
      row: r, minus: box(b.x, b.y, volH * 1.25, volH),
      plus: box(right(b) - volH * 1.25, b.y, volH * 1.25, volH),
      bar: box(b.x + volH * 1.25 + gap, b.y, volW - 2 * (volH * 1.25 + gap), volH),
    };
  };
  const volume = volumeRow(volRow);
  // Between nights there is no chooser, so the volume row sits just above the
  // buttons and four upgrade cards fill the middle, two by two when narrow.
  const campVolume = volumeRow(box(usable.x, actions.y - volH - gap * 2, usable.w, volH));
  // Heading, next night, preview and note sit in rows sized here, and the
  // cards take what is left. Short screens shrink the type, then drop lines,
  // so text never overlaps; a tall phone gets no dead band.
  const campSpace = campVolume.row.y - gap * 2 - usable.y;
  const campText = (head, lines, notes) => {
    const sub = bound(head * 0.55, 10.5, 17);
    return { head, sub, lines, notes, h: head * 1.25 + sub * (1.5 + 1.3 * lines + 1.2 * notes) + gap };
  };
  const cardNeed = usable.w >= 600 ? 64 : 2 * 56 + gap;
  let text = null;
  for (const [lines, notes] of [[usable.w < 470 ? 3 : 2, 2], [2, 1], [1, 1]]) {
    let head = bound(Math.min(usable.w * 0.05, campSpace * 0.16), 13, 30);
    text = campText(head, lines, notes);
    while (text.h > campSpace - cardNeed && head > 13) text = campText(head = Math.max(13, head - 1), lines, notes);
    if (text.h <= campSpace - cardNeed) break;
  }
  const nextRow = usable.y + text.head * 1.25;
  const campPreview = box(usable.x, nextRow + text.sub * 1.5, usable.w, text.sub * 1.3 * text.lines);
  const campNote = box(usable.x, campPreview.y + campPreview.h, usable.w, text.sub * 1.2 * text.notes);
  const campTop = Math.max(usable.y + text.h, usable.y + Math.min(campSpace * 0.4, text.h));
  const campArea = box(usable.x, campTop, usable.w, campVolume.row.y - gap * 2 - campTop);
  const wideCamp = usable.w >= 600;
  const stackCamp = !wideCamp && campArea.h >= 4 * 64 + 3 * gap;
  const perks = Array.from({ length: 4 }, (_, i) => wideCamp ? column(campArea, i, 4, gap)
    : stackCamp ? row(campArea, i, 4, gap)
      : column(row(campArea, Math.floor(i / 2), 2, gap), i % 2, 2, gap));
  const close = box(right(usable) - btn, usable.y, btn, btn);
  const tabW = Math.min(usable.w * 0.263, btn * 2.85);
  const tab = box(close.x - gap - tabW, close.y, tabW, btn);
  const log = logLayout(usable, close, actions, gap);
  const plot = box(usable.x, usable.y + (actions.y - usable.y) * 0.245,
    usable.w, (actions.y - usable.y) * 0.51);
  const flat = scene.w > scene.h * 5.85 && scene.h < 120;
  const startH = Math.min(scene.h * 0.32, Math.max(26, scene.h * 0.19));
  const start = flat
    ? box(scene.x + scene.w * 0.228, scene.y + scene.h * 0.35, scene.w * 0.157, scene.h * 0.37)
    : box(scene.x + scene.w * 0.042, bottom(scene) - startH - scene.h * 0.075,
        Math.min(scene.w * 0.333, scene.h * 0.84 + 16), startH);
  return {
    width, height, desk, compact, stacked, gap, frame: box(x, y, w, h),
    header, sound, pause, scene, start, meters, inflow, outflow, village,
    staff, levelPanel, gauges, gatePanel, gates, captionH, gateRows, vertical, footer,
    overlay, usable, actions, primary, secondary, nights, volume, campVolume, perks, campArea,
    campCopy: { head: text.head, sub: text.sub, next: nextRow, preview: campPreview, note: campNote, lines: text.lines, notes: text.notes }, close, tab, log, plot,
  };
}

function logLayout(b, close, actions, gap) {
  const space = actions.y - bottom(close) - 2 * gap;
  const noteH = bound(space * 0.132, 24, 68);
  const seekH = bound(space * 0.108, 24, 50);
  const info = box(b.x, bottom(close) + gap, b.w, bound(space * 0.12, 24, 49));
  const chartH = space - info.h - seekH - noteH;
  const charts = box(b.x, bottom(info), b.w, chartH);
  const labelW = Math.min(171, b.w * 0.236);
  const labels = [0, 1, 2].map(i => row({ ...charts, w: labelW }, i, 3));
  const graph = box(charts.x + labelW, charts.y, b.w - labelW - Math.min(142, b.w * 0.196), chartH);
  const seek = box(b.x, bottom(charts), b.w, seekH);
  const note = box(b.x, bottom(seek), b.w, noteH);
  return { info, charts, labels, graph, seek, note };
}

export function hitControl(layout, x, y) {
  for (const type of ['pause', 'sound', 'staff']) {
    if (contains(layout[type], x, y)) return { type };
  }
  for (let i = 0; i < 3; i++) {
    if (contains(layout.gauges[i], x, y)) return { type: 'gauge', index: i };
    for (const type of ['minus', 'plus', 'slider', 'panel']) {
      if (contains(layout.gates[i][type], x, y)) return { type, index: i };
    }
  }
  return null;
}

export function sliderValue(layout, index, x, y) {
  const r = layout.gates[index].slider;
  const inset = Math.min(10, (layout.vertical ? r.h : r.w) * 0.12);
  const u = layout.vertical ? 1 - (y - r.y - inset) / (r.h - inset * 2)
    : (x - r.x - inset) / (r.w - inset * 2);
  return bound(Math.round(u * 10) * 10, 0, 100);
}
