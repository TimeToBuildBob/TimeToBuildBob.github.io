// PAPERTHIN — browser entry: game loop, input, walking, save/load, glue between sim/render/ui.
import * as G from './sim.js';
import * as D from './data.js';
import { Renderer, drawTitleScene } from './render.js';
import * as UI from './ui.js';
import {
  isMuted, toggleMute, unlockAudio, sfx,
  setMusicScene, isMusicOn, toggleMusic as toggleMusicOn, getMusicVolume, adjustMusicVolume,
} from './audio.js';
import { createTraffic, stepTraffic, trafficSummary, TRAFFIC_ROUTES } from './traffic.js';
import { buildInterior, stepInterior, nearestInteriorAction, roomAt } from './interiors.js';

const SAVE_KEY = D.SAVE_KEY;
const canvas = document.getElementById('view');
const renderer = new Renderer(canvas);
const titleCanvas = document.getElementById('title-canvas');

let state = null;
let mode = 'title';            // title | play | pause | ending
let clock = 0;                 // seconds, drives animations
let walkPhase = 0;
let moving = false;
let facing = 1;
let stepAcc = 0;
let nearby = null;             // { kind, id, label, sub }
let highlights = new Set();
let keys = {};
let lastTs = 0;
let curDistrict = null;        // district id last announced (for the entry toast)
let activeEventShown = null;
let traffic = createTraffic(null);
let carInvuln = 0;
let interior = null;            // active interior descriptor (see interiors.js)

const SPEED = 235;
const INTERACT_DIST = 64;

// The canvas fills the whole window: size its backing store in device pixels so it stays crisp.
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  renderer.resize(w, h, dpr);
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', fitCanvas);

// ------------------------------------------------------------------ save/load
function save() {
  if (!state) return;
  try {
    if (state.ending) { localStorage.removeItem(SAVE_KEY); return; }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, savedAt: Date.now(), state }));
  } catch (e) { /* storage may be full or blocked */ }
}
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.v !== 1 || !data.state || typeof data.state.absMinutes !== 'number' || !data.state.stats) return null;
    return data.state;
  } catch (e) { return null; }
}
function hasSave() { return !!readSave(); }
function load() {
  const s = readSave();
  if (!s) return false;
  state = s;
  if (!state.pendingEvent) activeEventShown = null;
  return true;
}

// ------------------------------------------------------------------ controller (api for ui.js)
const controller = {
  getState: () => state,
  hasSave,
  newGame() {
    state = G.newGame(((Date.now() % 2000000000) + Math.floor(Math.random() * 100000)) || 1);
    activeEventShown = null; interior = null;
    mode = 'play';
    curDistrict = null;
    UI.hideTitle(); UI.hideEnding(); UI.hidePause(); UI.showPause(false); UI.closePanel();
    save();
    postAction();
    UI.toast('Welcome to Paperthin. Walk to a door and press E.', '');
  },
  continueGame() {
    if (!load()) { UI.toast('No save found.', 'bad'); return; }
    interior = null;
    mode = 'play';
    curDistrict = null;
    UI.hideTitle(); UI.hideEnding(); UI.showPause(false); UI.closePanel();
    postAction();
  },
  commit() {
    if (!state) return;
    save();
    UI.updateHud(state);
    postAction();
  },
  pause() {
    if (mode !== 'play') return;
    mode = 'pause';
    UI.showPause(true);
  },
  resume() {
    UI.showPause(false);
    UI.hidePause();
    if (mode === 'pause') mode = 'play';
  },
  saveNow() { save(); UI.toast('Saved.', 'good'); },
  loadNow() {
    if (!load()) { UI.toast('No save found.', 'bad'); return; }
    interior = null;
    curDistrict = null;
    UI.hidePause(); UI.showPause(false);
    mode = 'play';
    UI.closePanel();
    postAction();
    UI.toast('Save loaded.', 'good');
  },
  gotoTitle() {
    interior = null; nearby = null; highlights = new Set(); moving = false;
    UI.showPause(false); UI.hideEnding(); UI.closePanel(); UI.setPrompt(null);
    document.getElementById('howto-screen').classList.add('hidden');
    mode = 'title';
    UI.showTitle(hasSave());
  },
  toggleMute() {
    const m = toggleMute();
    UI.setMuteButton(m);
    UI.setMusicControls(isMusicOn(), getMusicVolume(), m);
  },
  toggleMusic() {
    toggleMusicOn();
    UI.setMusicControls(isMusicOn(), getMusicVolume(), isMuted());
  },
  adjustMusic(delta) {
    adjustMusicVolume(delta);
    UI.setMusicControls(isMusicOn(), getMusicVolume(), isMuted());
  },
  onPanelClose() { updateNearby(); },
  walkInside(buildingId) {
    if (!state || interior) return;
    const id = buildingId || (UI.getPanel() && UI.getPanel().id);
    if (id) enterInterior(id);
  },
  leaveInterior() { leaveInterior(); },
  placeLabel() {
    if (!state) return '';
    if (interior) {
      const rm = roomAt(interior, state.ix, state.iy);
      return `${interior.name} · ${rm ? rm.name : 'Inside'}`;
    }
    return D.placeLabel(state.map, state.px, state.py);
  },
};

// Keep the UI in sync with game state after any change: events, jail, ending, panels.
function postAction() {
  if (!state) return;
  if (interior) interior = buildInterior(state, interior.buildingId) || interior;
  if (!interior) checkDistrict(true);
  UI.updateHud(state);
  if (state.ending) {
    if (interior) leaveInterior(true);
    if (mode !== 'ending') {
      mode = 'ending';
      UI.showEnding(state);
    }
    return;
  }
  if (interior && state.crime.inJail > 0) leaveInterior(true);
  if (interior && nearby) updateNearby();
  if (state.pendingEvent) {
    if (activeEventShown !== state.pendingEvent) {
      activeEventShown = state.pendingEvent;
      if (UI.isPanelOpen()) UI.closePanel();
      UI.showEvent(state);
    }
    return;
  }
  activeEventShown = null;
  const p = UI.getPanel();
  if (state.crime.inJail > 0) {
    if (!p || p.kind !== 'jail') { UI.openJail(); }
  } else {
    if (p && p.kind === 'jail') UI.closePanel();
    else if (UI.isPanelOpen()) UI.refreshPanel();
  }
}

// ------------------------------------------------------------------ world queries
function npcWorldPos(n) {
  let x = n.x, y = n.y;
  if (n.wander) {
    const w = Math.sin(clock * 0.5 + n.x) * n.wander;
    if (n.axis === 'y') y += w; else x += w;
  }
  return { x, y };
}

function solidCollision(nx, ny, map) {
  const r = 8;
  for (const b of D.buildingsInMap(map.id)) {
    const br = D.buildingRect(b);
    if (nx + r > br.x - 4 && nx - r < br.x + br.w + 4 && ny + r > br.y - 4 && ny - r < br.y + br.h + 6) return true;
  }
  // open water: the Willow River (crossable on the bridge) and the deep forest lake (except the pier)
  for (const d of map.districts || []) {
    if (!d.water) continue;
    if (nx > d.x && nx < d.x + d.w && ny > d.y && ny < d.y + d.h) {
      const onBridge = (map.bridges || []).some(br => nx > br.x1 - 6 && nx < br.x2 + 6 && Math.abs(ny - br.y) <= br.w / 2 + 2);
      if (!onBridge) return true;
    }
  }
  for (const s of map.scenery || []) {
    if (s.k !== 'pond' || !s.deep) continue;
    const ex = (nx - s.x) / s.rx, ey = (ny - s.y) / s.ry;
    if (ex * ex + ey * ey < 1) {
      const onDock = (map.scenery || []).some(dk => dk.k === 'dock' &&
        nx >= Math.min(dk.x1, dk.x2) - 6 && nx <= Math.max(dk.x1, dk.x2) + 6 && Math.abs(ny - dk.y1) <= dk.w / 2 + 4);
      if (!onDock) return true;
    }
  }
  return false;
}

function findNearby() {
  if (!state) return null;
  if (interior) {
    const act = nearestInteriorAction(interior, state.ix, state.iy);
    if (!act) return null;
    return { kind: 'interior', id: act.id, dist: act.dist, label: act.label, act, hl: 'int:' + act.id };
  }
  const map = D.MAPS[state.map];
  const cands = [];
  // building doors
  for (const b of D.buildingsInMap(state.map)) {
    const d = D.doorApproach(b);
    const dist = Math.hypot(state.px - d.x, state.py - d.y);
    if (dist < INTERACT_DIST) {
      const open = G.isOpen(state, b);
      cands.push({
        kind: 'building', id: b.id, dist,
        label: `Enter ${b.name}${open ? '' : ' (closed)'}`,
        hl: b.id,
      });
    }
  }
  // street NPCs
  for (const n of D.STREET_NPCS.filter(n => n.map === state.map)) {
    const pos = npcWorldPos(n);
    const dist = Math.hypot(state.px - pos.x, state.py - pos.y);
    if (dist < INTERACT_DIST) {
      cands.push({ kind: 'npc', id: n.id, dist, label: n.kind === 'thug' ? `Confront ${n.name}` : n.kind === 'cop' ? `Talk to ${n.name}` : `Talk to ${n.name}`, hl: n.id });
    }
  }
  // romance NPCs hanging around their building
  for (const id of D.ROMANCE_IDS) {
    const loc = G.npcLocation(state, id);
    if (!loc || loc === 'none') continue;
    const b = D.BUILDING_BY_ID[loc];
    if (!b || b.map !== state.map) continue;
    if (!G.isOpen(state, b)) continue;
    const d = D.doorApproach(b);
    const idx = D.ROMANCE_IDS.indexOf(id);
    const off = (idx % 2 === 0 ? -1 : 1) * (74 + Math.floor(idx / 2) * 30);
    const x = d.x + off, y = d.y + 6;
    const dist = Math.hypot(state.px - x, state.py - y);
    if (dist < INTERACT_DIST) {
      const first = D.ROMANCE[id].name.split(' ')[0];
      cands.push({ kind: 'building', id: loc, dist, label: `Visit ${first} (${b.name})`, hl: id });
    }
  }
  // props
  for (const p of D.STREET_PROPS.filter(p => p.map === state.map)) {
    const dist = Math.hypot(state.px - p.x, state.py - p.y);
    if (dist < INTERACT_DIST) cands.push({ kind: 'prop', id: p.id, dist, label: `Use ${p.name}`, hl: p.id });
  }
  // Standing at a door should enter it even if a wandering NPC happens to pass close by.
  const score = (c) => c.dist - (c.kind === 'building' ? 24 : 0);
  cands.sort((a, b) => score(a) - score(b));
  return cands[0] || null;
}

function updateNearby() {
  if (!state) return;
  const free = mode === 'play' && !UI.isPanelOpen() && !state.pendingEvent && state.crime.inJail <= 0;
  nearby = free ? findNearby() : null;
  highlights = new Set();
  if (nearby) highlights.add(nearby.hl);
  if (interior && free) {
    if (nearby) UI.setPrompt(`<kbd>E</kbd> ${escapeHtml(nearby.label)} · <kbd>Esc</kbd> Leave`);
    else UI.setPrompt(`<kbd>WASD</kbd> Walk · <kbd>Esc</kbd> Leave`);
    return;
  }
  if (nearby) {
    const extra = nearby.kind === 'building' ? ` · <kbd>F</kbd> Walk in` : '';
    UI.setPrompt(`<kbd>E</kbd> ${escapeHtml(nearby.label)}${extra}`);
  } else if (free) UI.setPrompt(null);
}

// Announce the district whenever the player walks into a new part of town.
function checkDistrict(announce) {
  if (!state) return;
  const d = D.districtAt(state.map, state.px, state.py);
  const id = state.map + ':' + d.id;
  if (id === curDistrict) return;
  const first = curDistrict === null;
  curDistrict = id;
  UI.updateHud(state);
  if (announce && !first && mode === 'play') UI.toast(`📍 ${d.name} — ${d.tagline}`, 'gold');
}

function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ------------------------------------------------------------------ interiors
function enterInterior(buildingId) {
  if (!state || state.ending || state.pendingEvent || state.crime.inJail > 0) return false;
  const b = D.BUILDING_BY_ID[buildingId];
  if (!b) return false;
  if (buildingId !== 'home' && !G.isOpen(state, b)) {
    UI.toast(`🔒 ${b.name} is closed. Opening hours: ${D.hoursText(b.hours)}.`, 'bad');
    return false;
  }
  const it = buildInterior(state, buildingId);
  if (!it) return false;
  if (UI.isPanelOpen()) UI.closePanel();
  interior = it;
  state.ix = it.spawn.x;
  state.iy = it.spawn.y;
  moving = false; keys = {}; nearby = null; highlights = new Set();
  if (buildingId !== 'home') sfx('open');
  updateNearby();
  UI.updateHud(state);
  if (buildingId === 'home') UI.toast('🏠 ' + it.name + '. Mind the furniture.', 'good');
  return true;
}
function leaveInterior(silent = false) {
  if (!interior) return;
  const id = interior.buildingId;
  interior = null;
  const b = D.BUILDING_BY_ID[id];
  // Only walk back to the door when leaving on purpose and still on the building's map: a bus
  // ride, jail or ending already put the player somewhere valid, which the door spot would overwrite.
  if (state && b && !silent && state.map === b.map) {
    const d = D.doorApproach(b);
    state.px = d.x; state.py = d.y;
  }
  moving = false; nearby = null; highlights = new Set(); keys = {};
  if (state) { checkDistrict(false); updateNearby(); UI.updateHud(state); }
  if (!silent) UI.toast('🚪 Back outside.', '');
}

function interact() {
  if (!state || state.ending) return;
  if (state.pendingEvent) return;
  if (state.crime.inJail > 0) { UI.openJail(); return; }
  if (!nearby) return;
  UI.setPrompt(null);
  if (nearby.kind === 'interior') {
    const act = nearby.act ? nearby.act.act : null;
    if (!act) return;
    if (act.type === 'panel') UI.openBuilding(act.buildingId);
    else if (act.type === 'exit') leaveInterior();
    else if (act.type === 'flavor') { UI.toast(act.text, ''); sfx('click'); updateNearby(); }
    else if (act.type === 'locked') { UI.toast(nearby.label, 'bad'); sfx('error'); updateNearby(); }
    return;
  }
  if (nearby.kind === 'building') UI.openBuilding(nearby.id);
  else if (nearby.kind === 'npc') UI.openNpc(nearby.id);
  else if (nearby.kind === 'prop') UI.openProp(nearby.id);
}

// ------------------------------------------------------------------ input
function onKeyDown(e) {
  const k = e.key.toLowerCase();
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    // typing into a panel field: only the panel handler may react (Enter/Escape/Tab)
    if (!e.repeat) unlockAudio();
    if (UI.handleKey) UI.handleKey(e);
    return;
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(k)) {
    if (mode === 'play') e.preventDefault();
  }
  if (e.repeat) {
    if (mode === 'play' && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) keys[k] = true;
    return;
  }
  unlockAudio();
  if (k === 'm') { controller.toggleMute(); return; }
  if (k === 'n') { controller.toggleMusic(); return; }
  if (k === '[' || k === '-' || k === '_') { controller.adjustMusic(-0.1); return; }
  if (k === ']' || k === '=' || k === '+') { controller.adjustMusic(0.1); return; }
  // keyboard-first popups, menus and panels
  if (UI.handleKey && UI.handleKey(e)) return;
  keys[k] = true;
  if (mode === 'title') {
    const howto = document.getElementById('howto-screen');
    if (!howto.classList.contains('hidden')) { if (k === 'escape' || k === 'enter') UI.hideHowTo(); return; }
    if (k === 'enter') { if (hasSave()) controller.continueGame(); else controller.newGame(); }
    return;
  }
  if (mode === 'ending') return;
  const howto = document.getElementById('howto-screen');
  if (!howto.classList.contains('hidden')) { if (k === 'escape' || k === 'enter') UI.hideHowTo(); return; }
  if (mode === 'pause') { if (k === 'escape') controller.resume(); return; }
  // play mode
  if (k === 'escape') {
    if (document.getElementById('event-wrap').classList.contains('hidden') === false) return; // must choose an event option
    if (UI.isPanelOpen()) { UI.closePanel(); return; }
    if (interior) { leaveInterior(); return; }
    controller.pause();
    return;
  }
  if (k === 'b') { if (document.getElementById('event-wrap').classList.contains('hidden')) UI.toggleBag(); return; }
  if (k === 'f') {
    if (document.getElementById('event-wrap').classList.contains('hidden') === false) return;
    if (UI.isPanelOpen()) {
      const p = UI.getPanel();
      if (p && p.kind === 'building' && !interior) enterInterior(p.id);
      return;
    }
    if (nearby && nearby.kind === 'building') enterInterior(nearby.id);
    return;
  }
  if (k === 'e' || k === ' ' || k === 'enter') {
    if (document.getElementById('event-wrap').classList.contains('hidden') === false) return;
    if (!UI.isPanelOpen()) interact();
    e.preventDefault();
  }
}
function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', () => { keys = {}; });
window.addEventListener('pointerdown', () => unlockAudio(), { once: false });

// clicking on a door/NPC with the mouse also interacts (nice for trackpads)
canvas.addEventListener('click', (e) => {
  if (mode !== 'play' || UI.isPanelOpen() || !state || state.pendingEvent || interior) return;
  const rect = canvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * renderer.W + (renderer.camX || 0);
  const cy = ((e.clientY - rect.top) / rect.height) * renderer.H + (renderer.camY || 0);
  let best = null, bestD = 1e9;
  for (const b of D.buildingsInMap(state.map)) {
    const d = D.buildingDoor(b);
    const dd = Math.hypot(cx - d.x, cy - d.y);
    if (dd < 80 && dd < bestD) { bestD = dd; best = { kind: 'building', id: b.id, x: d.x, y: d.y }; }
  }
  for (const n of D.STREET_NPCS.filter(n => n.map === state.map)) {
    const pos = npcWorldPos(n);
    const dd = Math.hypot(cx - pos.x, cy - (pos.y - 24));
    if (dd < 40 && dd < bestD) { bestD = dd; best = { kind: 'npc', id: n.id, x: pos.x, y: pos.y - 24 }; }
  }
  if (best) {
    // A click is a shortcut for the interact key, so it obeys the same range.
    if (Math.hypot(state.px - best.x, state.py - best.y) > INTERACT_DIST + 12) {
      UI.toast('Walk closer to interact.', '');
      return;
    }
    if (best.kind === 'building') UI.openBuilding(best.id);
    else UI.openNpc(best.id);
  }
});

// ------------------------------------------------------------------ traffic
function trafficAllowed() {
  return mode === 'play' && !!state && !interior && !UI.isPanelOpen() && !state.pendingEvent && state.crime.inJail <= 0 && !state.ending;
}
function stepWorld(dt) {
  if (carInvuln > 0) carInvuln = Math.max(0, carInvuln - dt);
  if (!trafficAllowed()) return;
  const tod = G.timeOfDay(state);
  const player = { x: state.px, y: state.py };
  const hits = stepTraffic(traffic, state.map, tod, dt, player, { hits: true, invuln: carInvuln > 0 });
  for (const h of hits) {
    const res = G.hitByCar(state, h.speed);
    if (!res.ok) continue;
    carInvuln = 1.6;
    // stumble out of the lane: knocked sideways off the car's path, a step further along
    const sx = -h.dy, sy = h.dx;
    const side = ((state.px - h.x) * sx + (state.py - h.y) * sy) >= 0 ? 1 : -1;
    const map = D.MAPS[state.map];
    let placed = false;
    for (const push of [1, -1]) {
      if (placed) break;
      for (const dist of [62, 54, 44, 30]) {
        const nx = Math.min(map.worldW - 14, Math.max(14, h.x + h.dx * (h.car.def.len / 2 + 12) + sx * side * push * dist));
        const ny = Math.min(map.worldH - 14, Math.max(14, h.y + h.dy * (h.car.def.len / 2 + 12) + sy * side * push * dist));
        if (!solidCollision(nx, ny, map)) { state.px = nx; state.py = ny; placed = true; break; }
      }
    }
    sfx('hurt');
    UI.toast(res.msg, 'bad');
    controller.commit();
  }
}

// ------------------------------------------------------------------ game loop
function update(dt) {
  if (mode !== 'play' || !state) return;
  if (UI.isPanelOpen() || state.pendingEvent || state.crime.inJail > 0 || state.ending) {
    moving = false;
    if (nearby) { nearby = null; highlights = new Set(); }
    return;
  }
  let dx = 0, dy = 0;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  if (dx === 0 && dy === 0) { moving = false; updateNearby(); return; }
  const len = Math.hypot(dx, dy);
  dx /= len; dy /= len;
  if (dx !== 0) facing = dx > 0 ? 1 : -1;
  if (interior) {
    const idist = SPEED * 0.82 * dt;
    const st = stepInterior(interior, state.ix, state.iy, dx * idist, dy * idist);
    const movedI = Math.hypot(st.x - state.ix, st.y - state.iy);
    state.ix = st.x; state.iy = st.y;
    moving = movedI > 0.01;
    if (moving) {
      walkPhase += dt * 11;
      stepAcc += dt;
      if (stepAcc > 0.3) { stepAcc = 0; sfx('step'); }
    }
    updateNearby();
    UI.updateHud(state);
    return;
  }
  const map = D.MAPS[state.map];
  const dist = SPEED * dt;
  const nx = state.px + dx * dist;
  const ny = state.py + dy * dist;
  const margin = 14;
  let px = state.px, py = state.py;
  // per-axis resolution for wall sliding
  const tx = Math.max(margin, Math.min(map.worldW - margin, nx));
  if (!solidCollision(tx, py, map)) px = tx;
  const ty = Math.max(margin, Math.min(map.worldH - margin, ny));
  if (!solidCollision(px, ty, map)) py = ty;
  const movedDist = Math.hypot(px - state.px, py - state.py);
  state.px = px; state.py = py;
  moving = movedDist > 0.01;
  if (moving) checkDistrict(true);
  if (moving) {
    walkPhase += dt * 11;
    stepAcc += dt;
    if (stepAcc > 0.3) { stepAcc = 0; sfx('step'); }
  }
  updateNearby();
}

function musicSceneNow() {
  if (mode === 'title') return { scene: 'title', night: false };
  if (mode === 'ending') return { scene: 'ending', night: false };
  if (!state) return { scene: 'title', night: false };
  const tod = G.timeOfDay(state);
  const night = tod >= 19 * 60 || tod < 6 * 60;
  if (interior) return { scene: interior.buildingId === 'home' ? 'home' : interior.buildingId, night };
  if (traffic && state.map === 'rusthaven') return { scene: 'rusthaven', night };
  const d = D.districtAt(state.map, state.px, state.py);
  return { scene: d ? d.id : 'maple', night };
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  clock += dt;
  const mus = musicSceneNow();
  setMusicScene(mus.scene, { night: mus.night });

  if (mode === 'title') {
    drawTitleScene(titleCanvas, clock);
    UI.setPrompt(null);
  } else if (state) {
    update(dt);
    stepWorld(dt);
    const hlAction = nearby && nearby.kind === 'interior' ? nearby.act : null;
    renderer.draw(state, {
      time: clock, walkPhase, moving, facing, highlights, particles: [], cars: traffic.cars,
      interior, highlight: hlAction, ix: state.ix, iy: state.iy,
    });
  }
  requestAnimationFrame(frame);
}

// Dev/test hook (harmless): lets automated browser tests inspect state and jump around.
window.__paperthin = {
  get state() { return state; },
  controller,
  get nearby() { return nearby; },
  get mode() { return mode; },
  get clock() { return clock; },
  interact,
  get place() { return state ? controller.placeLabel() : null; },
  get interior() {
    if (!interior) return null;
    return {
      id: interior.buildingId, name: interior.name, tier: interior.tier, kind: interior.kind,
      w: interior.w, h: interior.h, x: state.ix, y: state.iy,
      rooms: interior.rooms.map(r => ({ id: r.id, name: r.name, locked: r.locked, need: r.need, reqKind: r.reqKind })),
      objects: interior.objects.map(o => ({ id: o.id, kind: o.kind, room: o.room, label: o.label, item: o.item || null, kindAct: o.act ? o.act.type : null, x: o.x, y: o.y, w: o.w, h: o.h, cx: o.cx, cy: o.cy, solid: !!o.solid })),
      nearby: nearby && nearby.kind === 'interior' ? { id: nearby.id, label: nearby.label, act: nearby.act ? nearby.act.act : null } : null,
    };
  },
  walkIn(id) { return enterInterior(id); },
  leaveInterior() { leaveInterior(); },
  get cars() { return traffic.cars.map(c => ({ id: c.def.id, who: c.def.who, kind: c.def.kind, route: c.route.id, axis: c.route.axis, dir: c.dir, x: c.x, y: c.y, v: c.v, braking: c.braking, len: c.def.len, wid: c.def.wid })); },
  get trafficSummary() { return state ? trafficSummary(state.map, G.timeOfDay(state)) : null },
  get trafficMap() { return traffic.map; },
  teleport(x, y) {
    if (!state) return;
    if (interior) leaveInterior(true);
    state.px = x; state.py = y; checkDistrict(false); updateNearby(); UI.updateHud(state);
  },
  setTime(minutes) { if (state) { state.absMinutes = Math.floor(state.absMinutes / 1440) * 1440 + minutes; UI.updateHud(state); } },
};

// ------------------------------------------------------------------ boot
fitCanvas();
UI.initUI(controller);
UI.setMuteButton(isMuted());
UI.setMusicControls(isMusicOn(), getMusicVolume(), isMuted());
UI.showTitle(hasSave());
if (UI.getPanel && UI.closePanel) UI.closePanel();
updateHudSafe();
function updateHudSafe() { /* no state yet */ }
requestAnimationFrame((ts) => { lastTs = ts; requestAnimationFrame(frame); });
