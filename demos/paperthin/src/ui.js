// DOM UI: HUD, panels, dialogs, title/pause/ending screens. All game rules live in sim.js.
import * as G from './sim.js';
import * as D from './data.js';
import { endingInfo, runSummary, ENDINGS } from './endings.js';
import { netWorth, styleScore, homeComfort, stockValue, vehicleValue, furnitureValue, propertyValue, contrabandValue } from './wealth.js';
import { greetingFor, chatLineFor, dateLineFor } from './dialogues.js';
import { sfx } from './audio.js';

let api = null;
let panel = null;            // { kind, id, extra }
let currentMsg = null;       // { text, cls }
let evResult = null;         // event result awaiting "Continue"
const ui = {                // small volatile UI state
  slot: null, raceResult: null, confirmRetire: false, confirmLeave: false, giftFor: null, talk: null,
};
const form = { amount: 50, shares: 1, bjBet: 20, dog: 0, raceBet: 20, slotBet: 5, shadyTab: 'goods' };

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n) => '$' + Math.round(n).toLocaleString();
const money2 = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const num = (n) => (Math.round(n * 10) / 10).toLocaleString();
const S = () => api.getState();

const STAGE_LABEL = { stranger: 'Stranger', acquaintance: 'Acquaintance', dating: 'Dating', partner: 'Partner', engaged: 'Engaged', married: 'Married', ex: 'Ex' };
const STAT_NAME = { str: 'STR', int: 'INT', cha: 'CHA' };

// ================================================================ HUD & toasts
export function updateHud(s) {
  if (!s) return;
  const tod = G.timeOfDay(s);
  $('hud-day').textContent = `Day ${G.dayOf(s)}`;
  $('hud-clock').textContent = D.clockText(tod);
  $('hud-place').textContent = (api && api.placeLabel) ? api.placeLabel() : D.placeLabel(s.map, s.px, s.py);
  const en = Math.max(0, Math.round(s.energy));
  $('hud-energy').textContent = en;
  const bar = $('bar-energy');
  bar.style.width = Math.max(0, Math.min(100, (s.energy / D.LIMITS.energyCap) * 100)) + '%';
  bar.classList.toggle('low', s.energy < 25);
  $('hud-str').textContent = Math.floor(s.stats.str);
  $('hud-int').textContent = Math.floor(s.stats.int);
  $('hud-cha').textContent = Math.floor(s.stats.cha);
  $('hud-karma').textContent = (s.karma > 0 ? '+' : '') + Math.round(s.karma);
  $('hud-heat').textContent = Math.round(s.heat);
  $('hud-rep').textContent = Math.round(s.rep);
  $('hud-record').textContent = s.crime.record;
  $('hud-cash').textContent = money(s.cash);
  $('hud-bank').textContent = money(s.bank);
  $('hud-nw').textContent = money(netWorth(s));
}

export function toast(text, cls = '') {
  const box = $('toasts');
  const div = document.createElement('div');
  div.className = 'toast ' + cls;
  div.textContent = text;
  box.appendChild(div);
  setTimeout(() => div.remove(), 2400);
  while (box.children.length > 4) box.firstChild.remove();
}

export function setPrompt(text) {
  const p = $('prompt');
  if (!text) { p.classList.add('hidden'); return; }
  p.innerHTML = text;
  p.classList.remove('hidden');
}

function fxToasts(res) {
  if (!res.fx) return;
  for (const f of res.fx) {
    if (f.k === 'key') { toast(`🔑 Got the ${f.label || f.key}!`, 'gold'); continue; }
    if (!f.v) continue;
    if (f.k === 'stat') toast(`+${num(f.v)} ${STAT_NAME[f.stat] || f.stat}`, 'stat');
    else if (f.k === 'karma') toast(`Karma ${f.v > 0 ? '+' : ''}${Math.round(f.v)}`, f.v > 0 ? 'good' : 'bad');
    else if (f.k === 'heat') toast(`Heat ${f.v > 0 ? '+' : ''}${Math.round(f.v)}`, f.v > 0 ? 'bad' : 'good');
    else if (f.k === 'rep') toast(`Rep ${f.v > 0 ? '+' : ''}${Math.round(f.v)}`, f.v > 0 ? 'gold' : 'bad');
    else if (f.k === 'affinity') toast(`Affinity ${f.v > 0 ? '+' : ''}${num(f.v)}`, f.v > 0 ? 'gold' : 'bad');
    else if (f.k === 'trust') toast(`Trust ${f.v > 0 ? '+' : ''}${num(f.v)}`, f.v > 0 ? 'gold' : 'bad');
    else if (f.k === 'energy') toast(`Energy ${f.v > 0 ? '+' : ''}${num(f.v)}`, f.v > 0 ? 'good' : 'bad');
  }
  if (res.notes && res.notes.length) for (const n of res.notes) toast(n, 'bad');
}

function playResSound(res) {
  const fxs = res.fx || [];
  const cash = fxs.filter(f => f.k === 'cash').reduce((a, f) => a + f.v, 0);
  if (res.ending) return sfx('ending');
  if (res.married) return sfx('wedding');
  if (res.caught || res.jailed || res.jailed === true) return sfx('jail');
  if (res.won === false && res.foe) return sfx('hurt');
  if (res.won === true) return sfx('win');
  if (res.win) return sfx('bigwin');
  if (res.bj) { const r = res.bj.result; return sfx(r === 'win' || r === 'blackjack' ? 'win' : r === 'push' ? 'click' : 'lose'); }
  if (res.reels) return sfx(res.payout > 0 ? (res.payout >= 50 ? 'bigwin' : 'win') : 'lose');
  if (res.title) return sfx('promote');
  if (res.winner !== undefined) return sfx(res.won ? 'win' : 'lose');
  if (res.key) return sfx('win');
  if (res.kind === 'beat' && fxs.some(f => f.k === 'trust' && f.v > 0)) return sfx('heart');
  if (res.released || res.gift) return sfx('click');
  if (res.liked) return sfx('heart');
  if (fxs.some(f => f.k === 'affinity' && f.v > 0)) return sfx('heart');
  if (fxs.some(f => f.k === 'stat')) return sfx('stat');
  if (cash >= 500) return sfx('cashBig');
  if (cash > 0) return sfx('cash');
  if (fxs.some(f => f.k === 'karma' && f.v < 0) || fxs.some(f => f.k === 'heat' && f.v > 0)) return sfx('lose');
  return sfx('click');
}

// Generic result handler: feedback + message + commit (HUD/save/panel refresh).
function after(res, opts = {}) {
  if (!res) return res;
  if (!res.ok) {
    sfx('error');
    setMsg(res.msg, 'bad');
    if (!panel) toast(res.msg, 'bad');
    if (res.changed) api.commit(); // a failed action that still moved state (e.g. a midnight arrest) must save and refresh the HUD/jail panel
    return res;
  }
  playResSound(res);
  if (res.fx) fxToasts(res);
  if (res.ok && res.msg) setMsg(res.msg, 'good');
  api.commit();
  if (opts.close) closePanel();
  return res;
}

function setMsg(text, cls = '') {
  currentMsg = { text, cls };
  const el = $('panel-msg');
  if (!el) return;
  if (!text) { el.classList.add('hidden'); return; }
  el.textContent = text;
  el.className = cls || '';
  el.classList.remove('hidden');
}

// ================================================================ small HTML builders
function B(label, a, data = {}, opts = {}) {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<button class="btn ${opts.cls || ''}" data-a="${a}" ${attrs} ${opts.disabled ? 'disabled' : ''}>${label}</button>`;
}
function inp(key, def, min = 0, max = 100000000, w = 100) {
  const v = form[key] ?? def;
  return `<input type="number" data-in="${key}" value="${v}" min="${min}" max="${max}" style="width:${w}px">`;
}
function sec(title) { return `<div class="sec-title">${title}</div>`; }
function kv(k, v) { return `<div class="kv"><span>${k}</span><b>${v}</b></div>`; }
function bubble(text) { return `<div class="bubble">“${esc(text)}”</div>`; }
function readFormInputs() {
  // called before each action to capture number inputs
  document.querySelectorAll('#panel-body [data-in]').forEach(el => {
    const k = el.dataset.in;
    const v = Number(el.value);
    if (Number.isFinite(v)) form[k] = v;
  });
}

// ================================================================ panel lifecycle
export function isPanelOpen() { return !!panel; }
export function getPanel() { return panel; }

export function openPanel(kind, id, extra) {
  panel = { kind, id, extra };
  currentMsg = null;
  ui.confirmRetire = false; ui.confirmLeave = false;
  if (kind !== 'building' || id !== 'casino') ui.slot = null;
  if (kind === 'building' && id !== 'downs') ui.raceResult = null;
  if (kind !== 'talk') ui.talk = null;
  renderPanel(true);
  const wrap = $('panel-wrap');
  wrap.classList.remove('hidden');
  focusPanelDefault();
  sfx('open');
  updatePromptForPanel();
}

export function closePanel() {
  if (!panel) return;
  if (panel.kind === 'talk') ui.talk = null;
  panel = null;
  currentMsg = null;
  $('panel-wrap').classList.add('hidden');
  setPrompt(null);
  if (api && api.onPanelClose) api.onPanelClose();
}

export function refreshPanel() {
  if (!panel) return;
  renderPanel(true);
}

function renderPanel(preserveMsg) {
  if (!panel) return;
  const active = document.activeElement;
  const prevFocus = active && active.closest && active.closest('#panel') && active.dataset && active.dataset.a
    ? { a: active.dataset.a, data: { ...active.dataset } } : null;
  const s = S();
  let title = '', sub = '', body = '';
  if (panel.kind === 'building') {
    const b = D.BUILDING_BY_ID[panel.id];
    const open = G.isOpen(s, b);
    title = b.name;
    sub = `${D.MAPS[b.map].name} · <span class="${open ? 'open' : 'closed'}">${open ? 'Open now' : 'Closed'}</span> · ${D.hoursText(b.hours)}`;
    body = renderBuilding(s, b, open);
  } else if (panel.kind === 'npc') {
    const info = renderStreetNpc(s, panel.id);
    title = info.title; sub = info.sub; body = info.body;
  } else if (panel.kind === 'prop') {
    const p = D.STREET_PROPS.find(x => x.id === panel.id);
    if (p && p.kind === 'busstop') { title = 'Rusthaven Bus Stop'; sub = 'Buses back to Paperthin'; body = renderTravel(s, 'paperthin'); }
    else {
      const info = renderProp(s, p || { id: 'prop', name: 'That', kind: 'forage' });
      title = info.title; sub = info.sub; body = info.body;
    }
  } else if (panel.kind === 'talk') {
    const info = renderTalk(s, panel.id);
    title = info.title; sub = info.sub; body = info.body;
  } else if (panel.kind === 'bag') {
    title = '🎒 Your Bag & Assets'; sub = `Net worth ${money(netWorth(s))}`; body = renderBag(s);
  } else if (panel.kind === 'jail') {
    title = '⛓ County Lock-Up'; sub = `Sentence: ${s.crime.inJail} day${s.crime.inJail > 1 ? 's' : ''} left · Record: ${s.crime.record} conviction${s.crime.record === 1 ? '' : 's'} · Total served: ${s.crime.totalJailDays} day${s.crime.totalJailDays === 1 ? '' : 's'}`;
    body = renderJail(s);
  }
  const walk = $('btn-walkin');
  if (walk) {
    const canWalk = panel.kind === 'building' && !!D.BUILDING_BY_ID[panel.id] && api && api.walkInside;
    walk.classList.toggle('hidden', !canWalk);
    if (canWalk) walk.textContent = `🚶 Walk inside (F)`;
  }
  $('panel-title').textContent = title;
  $('panel-sub').innerHTML = sub;
  $('panel-body').innerHTML = body;
  if (preserveMsg) setMsg(currentMsg ? currentMsg.text : null, currentMsg ? currentMsg.cls : '');
  $('panel-body').scrollTop = 0;
  if (!$('panel-wrap').classList.contains('hidden')) focusPanelDefault(prevFocus);
}

// ---------------- keyboard focus helpers (keyboard-first popups)
function focusables(root, withInputs = false) {
  const el = typeof root === 'string' ? document.querySelector(root) : root;
  if (!el) return [];
  return [...el.querySelectorAll(withInputs ? 'button, input' : 'button')].filter(b => !b.disabled && !b.classList.contains('hidden') && !b.closest('.hidden'));
}
function focusPanelDefault(prev = null) {
  if (!panel) return;
  const list = focusables('#panel');
  let target = null;
  if (prev && prev.a) {
    const match = list.find(b => {
      if (b.dataset.a !== prev.a) return false;
      for (const k of Object.keys(prev.data)) if (b.dataset[k] !== prev.data[k]) return false;
      return true;
    });
    if (match) target = match;
  }
  if (!target) {
    const body = focusables('#panel-body');
    target = body.find(b => b.classList.contains('primary')) || body[0] || list[0] || null;
  }
  if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
}
function focusFirst(rootSel) {
  const list = focusables(rootSel);
  if (list.length) { try { list[0].focus({ preventScroll: true }); } catch (e) { list[0].focus(); } }
}
function moveFocus(rootSel, delta, withInputs = false) {
  const list = focusables(rootSel, withInputs);
  if (!list.length) return false;
  const cur = list.indexOf(document.activeElement);
  const next = cur < 0 ? (delta > 0 ? 0 : list.length - 1) : (cur + delta + list.length) % list.length;
  try { list[next].focus({ preventScroll: true }); } catch (e) { list[next].focus(); }
  return true;
}
function activateFocused(rootSel) {
  const list = focusables(rootSel);
  if (!list.length) return false;
  const el = list.includes(document.activeElement) ? document.activeElement : list[0];
  el.click();
  return true;
}

function updatePromptForPanel() {
  if (panel && panel.kind === 'jail') setPrompt('You are behind bars. Serve your time — or find a way out.');
  else setPrompt(null);
}

// ================================================================ building panels
function renderBuilding(s, b, open) {
  let h = '';
  h += `<p class="panel-desc">${esc(greetingFor(b.id, s))}</p>`;
  if (!open && b.id !== 'cars') {
    h += `<div class="bubble">🔒 Closed right now. Opening hours: ${esc(D.hoursText(b.hours))}. Come back later — or head home to sleep until tomorrow.</div>`;
  }
  switch (b.kind) {
    case 'apartment': h += homePanel(s, open); break;
    case 'store': h += shopPanel(s, 'mart'); break;
    case 'food': h += shopPanel(s, 'burger') + jobPanel(s, 'food'); break;
    case 'bar': h += barPanel(s); break;
    case 'gym': h += gymPanel(s); break;
    case 'uni': h += uniPanel(s); break;
    case 'office': h += officePanel(s); break;
    case 'build': h += buildPanel(s); break;
    case 'bank': h += bankPanel(s); break;
    case 'casino': h += casinoPanel(s); break;
    case 'pawn': h += pawnPanel(s); break;
    case 'cars': h += carsPanel(s, open); break;
    case 'furniture': h += furniturePanel(s); break;
    case 'cityhall': h += cityhallPanel(s); break;
    case 'police': h += policePanel(s); break;
    case 'depot': h += depotPanel(s); break;
    case 'shady': h += shadyPanel(s); break;
    case 'fightpit': h += fightpitPanel(s); break;
    case 'letwig': h += letwigPanel(s); break;
    case 'estates': h += estatesPanel(s); break;
    case 'downs': h += downsPanel(s); break;
    case 'lodge': h += lodgePanel(s); break;
  }
  // people present in this building
  h += peopleHere(s, b.id);
  return h;
}

function homePanel(s, open) {
  let h = '';
  const comfort = homeComfort(s);
  const eng = G.engagedNpc(s);
  if (eng) {
    const nm = D.ROMANCE[eng].name;
    h += sec('💍 Wedding Bells');
    h += `<div class="npc-card"><h4>Engaged to ${esc(nm)}</h4><p>Time to make it official. A small ceremony costs ${money(D.WEDDING_COST)}.</p>
      <div class="row">${B(`💒 Hold the wedding (${money(D.WEDDING_COST)})`, 'wedding', {}, { cls: 'pink', disabled: s.cash < D.WEDDING_COST || s.energy < 10 })}</div></div>`;
  }
  if (s.spouse) {
    const sp = D.ROMANCE[s.spouse];
    h += sec('❤️ Home Life');
    h += `<div class="npc-card"><h4>Married to ${esc(sp.name)}</h4><p>Your partner waits at home with terrible coffee and excellent company. Affinity ${Math.round(s.npcs[s.spouse].affinity)}/100.</p></div>`;
  }
  h += sec('🛏 Your Apartment');
  h += `<div class="grid2">${kv('Home comfort', `+${comfort} sleep energy`)}${kv('Style score', styleScore(s))}${kv('Furniture pieces', Object.keys(s.furniture).filter(k => s.furniture[k]).length)}${kv('Properties', (s.properties.castle ? 'Castle Inkheart' : s.properties.mansion ? 'Lakeside Mansion' : 'Box apartment'))}</div>`;
  h += `<div class="grid2">
    ${B(`😴 Sleep — end the day<small>Rent is free. Interest is paid. Day ends.</small>`, 'sleep', {}, { cls: 'primary' })}
    ${B(`📺 Watch TV<small>1 hour · +${s.furniture.tv ? 12 : 5} energy</small>`, 'watchTv', {}, { disabled: !open })}
    ${B(`💤 Nap<small>1 hour · +${s.furniture.tv ? 25 : 20} energy · once a day</small>`, 'nap', {}, { disabled: !open })}
    ${B(`🔕 Lay low<small>1 hour · −12 heat</small>`, 'layLow', {}, { disabled: !open || s.heat <= 0 })}
  </div>`;
  h += sec('🏁 Retirement');
  if (!ui.confirmRetire) {
    h += `<div class="row">${B('🏁 Retire — see how your story ends<small>Your life in Paperthin gets its ending screen. You can save first.</small>', 'askRetire', {}, { cls: 'danger' })}</div>`;
  } else {
    h += `<div class="npc-card"><p><b>End your story here?</b> Your ending is chosen by your Karma, career, money, politics, marriage and record. You can't come back after this.</p>
      <div class="row">${B('Yes, retire now', 'retire', {}, { cls: 'danger' })}${B('Keep living', 'cancelRetire', {}, { cls: 'primary' })}</div></div>`;
  }
  return h;
}

function shopPanel(s, bid) {
  const stock = G.SHOP_STOCK[bid];
  let h = sec('🛒 Shop');
  h += `<div class="grid2">`;
  for (const id of stock) {
    const it = D.ITEMS[id];
    const price = G.shopPrice(s, bid, id);
    const owned = G.itemCount(s, id);
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(it.name)} <span class="cost">${money(price)}</span></span><span class="ds">${esc(it.desc)}${owned ? ` · you have ${owned}` : ''}</span>
      <div class="row" style="margin-top:4px">${B('Buy', 'buyItem', { bid, id }, { cls: 'sm primary', disabled: s.cash < price })}</div></div>`;
  }
  h += `</div>`;
  h += `<div class="note">Snacks, stat boosters and lottery tickets are used from your 🎒 Bag (B). Gifts can be given to people you meet around town.</div>`;
  if (bid === 'mart' || bid === 'burger' || bid === 'uni' || bid === 'gym') h += bagQuickUse(s);
  return h;
}

function bagQuickUse(s) {
  const usable = G.listSellable(s).filter(id => D.ITEMS[id].use && (D.ITEMS[id].use.energy || D.ITEMS[id].use.stat || D.ITEMS[id].use.lottery));
  if (!usable.length) return '';
  let h = sec('🎒 Use from bag');
  h += `<div class="row">`;
  for (const id of usable) {
    const it = D.ITEMS[id];
    h += B(`${esc(it.name)} ×${G.itemCount(s, id)}`, 'useItem', { id }, { cls: 'sm' });
  }
  h += `</div>`;
  return h;
}

function jobPanel(s, ladder) {
  const def = D.LADDERS[ladder];
  const j = s.jobs[ladder];
  const ps = G.promotionStatus(s, ladder);
  const pay = def.pay[j.level];
  let h = sec(`💼 ${esc(def.label)} — Job Ladder`);
  const statName = STAT_NAME[def.stat];
  if (!j.employed) {
    h += `<div class="npc-card"><p><b>${esc(def.titles[0])}</b> · ${money(pay)} per shift · ${def.time / 60} h, −${def.energy} energy. No interview — just work a shift to get hired.</p>
      <div class="row">${B(`Work a shift (+${money(pay)})`, 'workShift', { ladder }, { cls: 'primary', disabled: s.energy < def.energy })}</div></div>`;
    return h;
  }
  h += `<div class="npc-card"><h4>${esc(def.titles[j.level])}</h4>
    <p>Pay: <b>${money(pay)}</b> per shift · ${def.time / 60} h, −${def.energy} energy · Shifts in this role: ${j.shiftsAtLevel}</p>`;
  if (ps.atTop) {
    h += `<p><b>You've reached the top of this ladder.</b>${ladder === 'office' ? ' You are the CEO — retire at Home to see your ending.' : ''}</p>`;
  } else {
    const req = def.req[j.level];
    h += `<p>Next promotion: <b>${esc(def.titles[j.level + 1])}</b> (${money(def.pay[j.level + 1])}/shift). Needs ${esc(def.reqText)} ${req.stat} and ${req.shifts} shift${req.shifts > 1 ? 's' : ''} in this role.</p>`;
    if (ps.missing.length) h += `<p class="note">Still needed: ${esc(ps.missing.join('; '))}</p>`;
  }
  h += `<div class="row">
      ${B(`Work a shift (+${money(pay)})`, 'workShift', { ladder }, { cls: 'primary', disabled: s.energy < def.energy })}
      ${!ps.atTop ? B('📈 Ask for a promotion', 'promote', { ladder }, { cls: 'good', disabled: !ps.canPromote }) : ''}
      ${B('Quit job', 'quitJob', { ladder }, { cls: 'sm danger' })}
    </div>`;
  if (j.level === 0) h += `<p class="note">${esc(def.ladderDesc || def.desc || '')}</p>`;
  h += `</div>`;
  return h;
}

function barPanel(s) {
  const tod = G.timeOfDay(s);
  const evening = tod >= 18 * 60 || tod < 2 * 60;
  let h = sec('🍸 The Bar');
  h += `<div class="grid2">
    ${B(`🍺 Order a drink<small>${money(12)} · 30 min · +15 energy. Too many and you get sloppy.</small>`, 'drink', {}, { disabled: s.cash < 12 })}
    ${B(`🗣 Socialise (+CHA)<small>${money(12)} · 1 h · −10 energy</small>`, 'socialize', {}, { disabled: s.cash < 12 || s.energy < 10 })}
    ${B(`🍹 Bartend a shift<small>Needs CHA 20 · 4 h · −30 energy · pays ${money(50 + s.stats.cha * 1.2)}</small>`, 'bartend', {}, { disabled: s.stats.cha < 20 || s.energy < 30 })}
    ${B(`🥊 Bar brawl<small>After 6 PM · 90 min · −25 energy · prize money + REP + STR</small>`, 'brawl', {}, { disabled: !evening || s.energy < 25 })}
  </div>`;
  if (s.life.drinks >= 10) h += `<div class="note">Drinks so far: ${s.life.drinks}. The bartender knows your order.</div>`;
  return h;
}

function gymPanel(s) {
  let h = sec('🏋️ Work Out');
  h += `<div class="grid2">
    ${B(`💪 Lift weights (+STR)<small>90 min · −20 energy</small>`, 'workoutGym', {}, { disabled: s.energy < 20 })}
    ${B(`🧑🏫 Session with Big Mo (+more STR)<small>${money(75)} · 60 min · −15 energy</small>`, 'workoutTrainer', {}, { disabled: s.cash < 75 || s.energy < 15 })}
  </div>`;
  h += `<div class="note">Stat gains shrink as STR rises. The Home Gym furniture item boosts workouts by 15%.</div>`;
  h += shopPanel(s, 'gym');
  return h;
}

function uniPanel(s) {
  let h = sec('🎓 Study');
  h += `<div class="grid2">
    ${B(`📚 Study in the library (+INT)<small>90 min · −15 energy</small>`, 'studyLib', {}, { disabled: s.energy < 15 })}
    ${B(`🧑🏫 Take a class with Prof. Footnote (+more INT)<small>${money(90)} · 2 h · −12 energy</small>`, 'studyClass', {}, { disabled: s.cash < 90 || s.energy < 12 })}
  </div>`;
  h += `<div class="note">The Mahogany Bookshelf furniture item boosts studying by 15%.</div>`;
  h += shopPanel(s, 'uni');
  return h;
}

function officePanel(s) {
  let h = jobPanel(s, 'office');
  const q = s.quests;
  h += sec('👔 Office Life');
  let rows = '';
  rows += B(`💬 Trade barbs with Chad Stapler<small>30 min · −5 energy · +CHA. Rival arc (needs to be employed)</small>`, 'chadTalk', {}, { disabled: s.energy < 5 });
  if (q.chad.stage === 'open') rows += B(`📊 Outdo Chad's numbers<small>2 h · −20 energy · needs INT 35 · win ${money(1000)} + 8 REP</small>`, 'chadDuel', {}, { cls: 'good', disabled: s.energy < 20 });
  if (q.chad.stage === 'won') rows += `<span class="tag good">Chad beaten</span>`;
  rows += B(`☕ Chat with Gus the janitor (${Math.min(3, q.gus.chats)}/3)<small>30 min · −5 energy · he warms up after 3 chats</small>`, 'gusTalk', {}, { disabled: q.gus.done || s.energy < 5 });
  if (q.gus.done) rows += `<span class="tag good">Gus arc done</span>`;
  if (s.jobs.office.employed && s.jobs.office.level >= 2 && q.ledger.stage === 'none') {
    rows += B(`🔍 Investigate the missing invoices<small>1 h · −10 energy. Multi-step office quest</small>`, 'officeInvestigate', {}, { disabled: s.energy < 10 });
  }
  if (q.ledger.stage === 'open') {
    rows += B(`📨 Report the ledger to the board<small>REP +8 · Karma +8 · +1 shift credit</small>`, 'ledgerReport', {}, { cls: 'good' });
    rows += B(`💼 Take the hush money<small>+${money(4000)} · Karma −10 · +8 heat</small>`, 'ledgerCover', {}, { cls: 'danger' });
  }
  if (q.ledger.stage === 'reported') rows += `<span class="tag good">Ledger reported</span>`;
  if (q.ledger.stage === 'covered') rows += `<span class="tag bad">Ledger buried</span>`;
  h += `<div class="row">${rows}</div>`;
  return h;
}

function buildPanel(s) {
  let h = jobPanel(s, 'build');
  h += `<div class="note">The physical ladder. Strength opens promotions: Bricklayer → Crane Operator → Site Foreman → Union Boss.</div>`;
  return h;
}

function bankPanel(s) {
  let h = sec('🏦 Savings');
  h += `<div class="grid2">${kv('Cash on hand', money(s.cash))}${kv('Bank balance', money(s.bank))}${kv('Interest', `${Math.round(D.BANK_RATE * 100)}% per day (paid when the day ticks over)`)}${kv('Stocks value', money(stockValue(s)))}</div>`;
  h += `<div class="row"><label class="fld">Amount ${inp('amount', 50, 1, 1e9)}</label>
    ${B('Deposit', 'deposit', {}, { cls: 'primary', disabled: s.cash <= 0 })}
    ${B('Withdraw', 'withdraw', {}, { cls: 'blue', disabled: s.bank <= 0 })}
    ${B('All cash', 'setAmount', { mode: 'cash' }, { cls: 'sm' })}${B('All bank', 'setAmount', { mode: 'bank' }, { cls: 'sm' })}
  </div>`;
  h += sec('📈 Stocks — prices change every morning');
  for (const id of D.STOCK_IDS) {
    const st = D.STOCKS[id];
    const p = s.stocks.prices[id], prev = s.stocks.prev[id] ?? p;
    const chg = prev ? ((p - prev) / prev) * 100 : 0;
    const owned = s.stocks.shares[id] || 0;
    const arrow = chg > 0.01 ? `<span class="tag good">▲ ${chg.toFixed(1)}%</span>` : chg < -0.01 ? `<span class="tag bad">▼ ${Math.abs(chg).toFixed(1)}%</span>` : `<span class="tag">— flat</span>`;
    h += `<div class="npc-card"><div class="row" style="justify-content:space-between"><b>${esc(st.short)} — ${esc(st.name)}</b><span><b>${money2(p)}</b> ${arrow}</span></div>
      <div class="row"><span class="note">${esc(st.desc)} · You own ${owned} share${owned === 1 ? '' : 's'} (worth ${money2(owned * p)})</span></div>
      <div class="row"><label class="fld">Shares ${inp('shares_' + id, 1, 1, 1000000, 80)}</label>
        ${B('Buy', 'buyStock', { id }, { cls: 'sm primary', disabled: s.cash < p })}
        ${B('Sell', 'sellStock', { id }, { cls: 'sm good', disabled: owned < 1 })}
      </div></div>`;
  }
  return h;
}

function cardHtml(c, hidden) {
  if (hidden) return `<div class="playing-card back">?</div>`;
  const suits = ['♠', '♥', '♦', '♣'];
  const suit = suits[Number(c) % 4];
  const red = suit === '♥' || suit === '♦';
  const txt = c === 11 ? 'A' : c === 10 ? '10' : String(c);
  return `<div class="playing-card ${red ? 'red' : ''}">${txt}${suit}</div>`;
}

function casinoPanel(s) {
  let h = '';
  // --- slots
  h += sec('🎰 Lucky Smudge Slots');
  if (ui.slot) {
    h += `<div class="slot-reels">${ui.slot.reels.map(r => `<div class="reel">${r}</div>`).join('')}</div>`;
  }
  h += `<div class="row"><span class="note">Match three for 150× (7s), 50× (★), 20× (♦), 8× (🍒). Two cherries pays 3×. 10 minutes per spin.</span></div>`;
  h += `<div class="row">${[5, 25, 100].map(b => B(`Spin ${money(b)}`, 'slots', { bet: b }, { cls: form.slotBet === b ? 'primary' : '', disabled: s.cash < b })).join('')}</div>`;
  // --- blackjack
  h += sec('🃏 Blackjack — dealer stands on 17');
  const v = G.bjView(s);
  if (v && v.phase === 'player') {
    h += `<div class="npc-card"><div class="note">Dealer</div><div class="cards">${cardHtml(v.dealer[0])}${cardHtml(0, true)}</div>
      <div class="note" style="margin-top:6px">You — ${v.playerValue}</div><div class="cards">${v.player.map(c => cardHtml(c)).join('')}</div>
      <div class="row">${B('Hit', 'bjHit', {}, { cls: 'primary' })}${B('Stand', 'bjStand', {}, { cls: 'good' })}</div></div>`;
  } else if (v && v.phase === 'done') {
    h += `<div class="npc-card"><div class="note">Dealer — ${v.dealerValue}</div><div class="cards">${v.dealer.map(c => cardHtml(c)).join('')}</div>
      <div class="note" style="margin-top:6px">You — ${v.playerValue}</div><div class="cards">${v.player.map(c => cardHtml(c)).join('')}</div>
      <div class="row"><span class="tag ${v.result === 'lose' ? 'bad' : 'good'}">${v.result === 'blackjack' ? 'BLACKJACK!' : v.result === 'win' ? 'You win' : v.result === 'push' ? 'Push' : 'Dealer wins'}</span>
      ${v.payout > 0 ? `<b>Payout ${money(v.payout)}</b>` : ''} ${B('New hand', 'bjClear', {}, { cls: 'sm' })}</div></div>`;
  } else {
    h += `<div class="row"><label class="fld">Bet ${inp('bjBet', 20, 10, 500, 90)}</label>${B('Deal', 'bjDeal', {}, { cls: 'primary', disabled: s.cash < 10 })}<span class="note">$10–$500 · blackjack pays 3:2 · 10 minutes</span></div>`;
  }
  return h;
}

function pawnPanel(s) {
  let h = shopPanel(s, 'pawn');
  if (s.quests.crumb.stage === 'active' && G.itemCount(s, 'stubby') === 0) {
    h += sec('🧽 Special Order');
    h += `<div class="npc-card"><h4>Stubby the Lucky Eraser <span class="cost">${money(150)}</span></h4><p>The clerk digs it out of a drawer. "Old Crumb's? Tell him it's still got luck in it."</p>
      <div class="row">${B('Buy Stubby for Crumb ($150)', 'buyStubby', {}, { cls: 'primary', disabled: s.cash < 150 })}</div></div>`;
  }
  h += sec('📦 Mystery Box');
  h += `<div class="row">${B(`Buy a Mystery Box (${money(50)})<small>15 min · could be treasure, could be a sock</small>`, 'mysteryBox', {}, { disabled: s.cash < 50 })}</div>`;
  // sell items
  const sellable = G.listSellable(s).filter(id => id !== 'stubby' && !(D.ITEMS[id].tags || []).includes('furniture'));
  if (sellable.length) {
    h += sec('💰 Sell from your bag (50% of price — Shady pays more for contraband)');
    h += `<div class="row">`;
    for (const id of sellable) {
      if (D.CONTRABAND_IDS.includes(id)) continue;
      const it = D.ITEMS[id];
      h += B(`${esc(it.name)} ×${G.itemCount(s, id)} → ${money(Math.round(it.price * 0.5))}`, 'sellItem', { id }, { cls: 'sm' });
    }
    h += `</div>`;
  }
  return h;
}

function carsPanel(s, open) {
  const night = (() => { const t = G.timeOfDay(s); return t >= 19 * 60 || t < 6 * 60; })();
  let h = sec('🚗 Showroom');
  h += `<div class="grid2">`;
  for (const id of D.VEHICLE_IDS) {
    const v = D.VEHICLES[id];
    const owned = s.vehicles.includes(id);
    const hot = s.hotVehicles.includes(id);
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(v.name)} <span class="cost">${money(v.price)}</span></span><span class="ds">${esc(v.desc)} · Style +${v.style} · Travel ${v.travel} min${v.rep ? ` · REP +${v.rep}` : ''}</span>
      <div class="row" style="margin-top:4px">${owned ? '<span class="tag good">Owned</span>' : hot ? '<span class="tag bad">Owned (hot)</span>' : B('Buy', 'buyVehicle', { id }, { cls: 'sm primary', disabled: !open || s.cash < v.price })}</div></div>`;
  }
  h += `</div>`;
  h += sec('🕶 After-hours acquisitions');
  if (!night) {
    h += `<div class="note">The lot is full of salesmen. Come back between 7 PM and 6 AM if you want to "liberate" a vehicle (needs a Lockpick Set, and you might get caught).</div>`;
  } else {
    h += `<div class="note">The lot is dark and quiet. Hotwiring needs a Lockpick Set (${G.itemCount(s, 'lockpick') ? 'you have one' : "you don't have one — try Shady's Alley or Quickpawn"}). Stolen cars are worth less and carry heat.</div>`;
    h += `<div class="row">${D.VEHICLE_IDS.map(id => B(`Steal ${esc(D.VEHICLES[id].name)}`, 'stealVehicle', { id }, { cls: 'sm danger', disabled: !G.itemCount(s, 'lockpick') || s.energy < 15 || s.vehicles.includes(id) || s.hotVehicles.includes(id) })).join('')}</div>`;
  }
  return h;
}

function furniturePanel(s) {
  let h = sec('🛋 Furniture — upgrade your home');
  h += `<div class="grid2">`;
  for (const id of Object.keys(D.ITEMS)) {
    const it = D.ITEMS[id];
    if (!(it.tags || []).includes('furniture')) continue;
    const owned = !!s.furniture[id];
    const locked = it.needs === 'mansion' && !s.properties.mansion;
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(it.name)} <span class="cost">${money(it.price)}</span></span><span class="ds">${esc(it.desc)}</span>
      <div class="row" style="margin-top:4px">${owned ? '<span class="tag good">Owned</span>' : B(locked ? 'Needs Lakeside Mansion' : 'Buy', 'buyFurniture', { id }, { cls: 'sm primary', disabled: locked || s.cash < it.price || owned })}</div></div>`;
  }
  h += `</div>`;
  h += `<div class="note">Furniture adds Style (prestige) and Comfort (+energy when you sleep). Mansion-only pieces are the priciest status symbols in town.</div>`;
  return h;
}

function cityhallPanel(s) {
  let h = sec('🏛 Politics & Public Life');
  const cur = s.politics ? D.POLITICS.find(p => p.id === s.politics) : null;
  h += `<div class="note">Current office: <b>${cur ? esc(cur.title) + ` (stipend ${money(cur.stipend)}/day)` : 'Private citizen'}</b> · REP ${Math.floor(s.rep)} · Karma ${Math.floor(s.karma)}</div>`;
  const next = G.nextOffice(s);
  if (next) {
    const missing = G.missingForOffice(s, next);
    const req = next.req;
    const reqParts = [];
    if (req.rep !== undefined) reqParts.push(`REP ${req.rep}+`);
    if (req.karma !== undefined) reqParts.push(`Karma ${req.karma}+`);
    if (req.cha !== undefined) reqParts.push(`Charm ${req.cha}+`);
    if (req.int !== undefined) reqParts.push(`Intelligence ${req.int}+`);
    if (req.str !== undefined) reqParts.push(`Strength ${req.str}+`);
    if (req.heat !== undefined) reqParts.push(`Heat ${req.heat} or less`);
    if (req.record !== undefined) reqParts.push('No criminal record');
    if (req.funds !== undefined) reqParts.push(`${money(req.funds)} campaign funds (cash)`);
    h += `<div class="npc-card"><h4>Next rung: ${esc(next.title)}</h4><p>Requirements: ${esc(reqParts.join(' · '))}. Daily stipend once elected: ${money(next.stipend)}.</p>
      ${missing.length ? `<p class="note">Still needed: ${esc(missing.join('; '))}</p>` : `<p class="note" style="color:#1f7a45">You meet every requirement!</p>`}
      <div class="row">${B(`🗳 Run for ${esc(next.title)} ${next.req.funds !== undefined ? ` (${money(next.req.funds)} campaign)` : ''}`, 'runForOffice', {}, { cls: 'primary', disabled: missing.length > 0 })}</div></div>`;
  } else {
    h += `<div class="npc-card"><h4>You hold the highest office in the land.</h4><p>Retire at Home to see your Presidential ending.</p></div>`;
  }
  h += sec('🎤 Public Life');
  h += `<div class="grid2">
    ${B(`🎤 Give a speech (+CHA, +REP)<small>2 h · −20 energy</small>`, 'speech', {}, { disabled: s.energy < 20 })}
    ${B(`❤️ Donate ${money(100)} to charity<small>Karma +4 · REP +1</small>`, 'donate', { amt: 100 }, { disabled: s.cash < 100 })}
    ${B(`❤️ Donate ${money(500)}<small>Karma +20 · REP +5</small>`, 'donate', { amt: 500 }, { disabled: s.cash < 500 })}
    ${B(`❤️ Donate ${money(1000)}<small>Karma +40 · REP +10</small>`, 'donate', { amt: 1000 }, { disabled: s.cash < 1000 })}
  </div>
  <div class="note">Karma 100 is the ceiling: donations and good deeds dimple less as you approach sainthood. Reputation is capped at 100 too.</div>`;
  return h;
}

function policePanel(s) {
  let h = sec('🚓 Front Desk');
  h += `<div class="note">Heat <b>${Math.round(s.heat)}</b> · Record <b>${s.crime.record} conviction${s.crime.record === 1 ? '' : 's'}</b> · Warrants are issued at Heat 40+, and you can be arrested on the spot.</div>`;
  const pts = Math.min(20, Math.floor(s.heat));
  const cost = pts * 15;
  h += `<div class="npc-card"><h4>Good-behaviour bond</h4><p>Post a $15 bond per point of Heat to shave up to 20 off your sheet, with the paperwork filed properly. No record, no fuss — as long as you can pay.</p>
    <div class="row">${B(pts > 0 ? `📝 Post bond (−${pts} Heat · ${money(cost)})<small>30 min · −5 energy</small>` : '📝 Post bond<small>You have no Heat to bond</small>', 'policeBond', {}, { cls: 'primary', disabled: pts <= 0 || s.cash < cost || s.energy < 5 })}</div></div>`;
  h += sec("👮 Officer Margin's Advice");
  h += `<div class="row">
    ${B('🧹 Community service<small>4 h · −30 energy · Heat −25 · Karma +3 · REP +1. Vex disapproves if you\'re together.</small>', 'copService', {}, { cls: 'good', disabled: s.energy < 30 })}
    ${B('🙌 Turn yourself in<small>Needs Heat 25+ · fine + jail time + a conviction</small>', 'copSurrender', {}, { cls: 'danger', disabled: s.heat < 25 })}
  </div>`;
  h += `<div class="note">Volunteering to be arrested gets you a lighter sentence than being caught: 1–8 days and a fine of $40 + 8% of your cash, versus 2+ days and $60 + 15% cash + 5% bank when you're arrested on the street.</div>`;
  return h;
}

function renderProp(s, p) {
  const today = G.dayOf(s);
  const done = (key) => s.life && s.life[key] === today;
  if (p.kind === 'fishing') {
    let h = sec('🎣 Fishing Pier');
    h += `<div class="grid2">
      ${B(`Cast a line<small>1 hour · −12 energy · sells for $12–34 (or an old boot) · once a day</small>`, 'forestFish', {}, { cls: 'primary', disabled: s.energy < 12 || done('fishDay') })}
    </div>`;
    h += `<div class="note">${done('fishDay') ? 'You have already fished today. The perch will be biting again tomorrow.' : 'The pier juts out over the deep forest lake. Silver perch fetch a fair price at the lodge kitchen.'}</div>`;
    return { title: p.name, sub: 'Whisperwood · deep forest lake', body: h };
  }
  if (p.kind === 'campfire') {
    let h = sec('🔥 Campfire Ring');
    h += `<div class="grid2">
      ${B(`Sit by the fire<small>30 min · +20 energy · once a day</small>`, 'restAtFire', {}, { cls: 'primary', disabled: done('fireRestDay') || s.energy >= D.LIMITS.energyCap })}
    </div>`;
    h += `<div class="note">${done('fireRestDay') ? 'You have already had your fireside sit today.' : 'Someone keeps this fire going for travellers on the Woodland Trail. Sit a while. The pines do the rest.'}</div>`;
    return { title: p.name, sub: 'Whisperwood · Woodland Trail', body: h };
  }
  let h = sec('🫐 Berry Patch');
  h += `<div class="grid2">
    ${B(`Pick berries<small>30 min · −10 energy · sells for $8–22 · once a day</small>`, 'forestForage', {}, { cls: 'primary', disabled: s.energy < 10 || done('forageDay') })}
  </div>`;
  h += `<div class="note">${done('forageDay') ? 'You have picked the patch clean today. It will grow back by tomorrow.' : 'Wild berries grow thick along the Woodland Trail. The lodge kitchen buys whatever you can carry.'}</div>`;
  return { title: p.name, sub: 'Whisperwood · Woodland Trail', body: h };
}

function lodgePanel(s) {
  const today = G.dayOf(s);
  let h = sec('🔥 The Hearth Room');
  h += `<div class="grid2">
    ${B(`☕ Hot cocoa<small>${money(6)} · 15 min · +10 energy</small>`, 'lodgeCocoa', {}, { cls: 'primary', disabled: s.cash < 6 || s.energy >= D.LIMITS.energyCap })}
    ${B(`🔥 Fireside sit<small>30 min · +20 energy · once a day</small>`, 'restAtFire', {}, { disabled: (s.life && s.life.fireRestDay === today) || s.energy >= D.LIMITS.energyCap })}
  </div>`;
  h += `<div class="note">Hot cocoa, trail maps and a fire that never quite goes out. Outside there is a berry patch, a fishing pier on the lake and a campfire up the Woodland Trail.</div>`;
  return h;
}

function renderTravel(s, toMap) {
  const hasV = !!G.bestVehicle(s);
  const best = G.bestVehicle(s);
  let h = sec('🚌 Travel');
  h += `<div class="grid2">
    ${B(`🚌 Take the bus to ${esc(D.MAPS[toMap].name)}<small>${money(20)} · 90 min · −3 energy</small>`, 'travel', { mode: 'bus', to: toMap }, { cls: 'primary', disabled: s.cash < 20 || s.energy < 3 })}
    ${B(`🚗 Drive to ${esc(D.MAPS[toMap].name)}<small>${hasV ? `${money(10)} fuel · ${D.VEHICLES[best].travel} min · −3 energy (${esc(D.VEHICLES[best].name)})` : 'You need a vehicle first'}</small>`, 'travel', { mode: 'drive', to: toMap }, { disabled: !hasV || s.cash < 10 || s.energy < 3 })}
  </div>`;
  return h;
}

function depotPanel(s) {
  let h = renderTravel(s, 'rusthaven');
  h += sec('🚪 Leaving Paperthin');
  if (!ui.confirmLeave) {
    h += `<div class="row">${B('🎫 Buy a one-way ticket out of town ($100)<small>Leave Paperthin for good and get your ending</small>', 'askLeave', {}, { cls: 'danger', disabled: s.cash < 100 })}</div>`;
  } else {
    h += `<div class="npc-card"><p><b>Leave town for good?</b> Your story ends with the “Leaving Town For Good” ending. You can't come back.</p>
      <div class="row">${B('Yes, leave Paperthin', 'leaveTown', {}, { cls: 'danger' })}${B('Stay', 'cancelLeave', {}, { cls: 'primary' })}</div></div>`;
  }
  h += `<div class="note">Rusthaven has a fight pit, a fine-dining restaurant, luxury estates and a dog track.</div>`;
  return h;
}

function shadyPanel(s) {
  let h = '';
  const q = s.quests;
  h += sec('Shady');
  h += talkRow(s, 'shady', 'shady');
  h += sec('🕶 Shady\'s Wares — cash only');
  h += `<div class="grid3">`;
  for (const id of G.SHOP_STOCK.shady) {
    const it = D.ITEMS[id];
    const price = G.shopPrice(s, 'shady', id);
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(it.name)} <span class="cost">${money(price)}</span></span><span class="ds">${esc(it.desc)}</span>
      <div class="row" style="margin-top:4px">${B('Buy', 'buyItem', { bid: 'shady', id }, { cls: 'sm primary', disabled: s.cash < price })}</div></div>`;
  }
  h += `</div>`;
  h += sec('📦 Contraband market — prices fluctuate daily');
  h += `<div class="grid2">`;
  for (const id of D.CONTRABAND_IDS) {
    const c = D.CONTRABAND[id];
    const buyP = G.contrabandBuyPrice(s, id);
    const sellP = Math.round(s.contraband.prices[id] * 0.82);
    const owned = G.itemCount(s, id);
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(c.name)} <span class="cost">buy ${money(buyP)}</span></span><span class="ds">${esc(c.desc || '')} · sell back ${money(sellP)} · you hold ${owned}</span>
      <div class="row" style="margin-top:4px">${B('Buy 1', 'buyContraband', { id }, { cls: 'sm primary', disabled: s.cash < buyP })}${B('Sell 1', 'sellContraband', { id }, { cls: 'sm good', disabled: owned < 1 })}</div></div>`;
  }
  h += `</div>`;
  h += `<div class="note">Buy low, sell high: prices jump around every night. Contraband counts toward your net worth at 60% of market price.</div>`;
  h += sec('🦹 Underworld Jobs');
  h += `<div class="grid2">`;
  for (const id of Object.keys(D.CRIMES)) {
    const c = D.CRIMES[id];
    const av = G.crimeAvailable(s, id);
    const ch = Math.round(G.crimeSuccessChance(s, id) * 100);
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(c.name)}</span><span class="ds">${esc(c.desc)}</span>
      <span class="ds">${money(c.min)}–${money(c.max)} · ${c.time} min · −${c.energy} energy · success ${ch}% · +${c.heat} heat · ${c.karma} Karma</span>
      <div class="row" style="margin-top:4px">${av.ok ? B('Do it', 'crime', { id }, { cls: 'sm danger', disabled: s.energy < c.energy }) : `<span class="tag">${esc(av.why)}</span>`}</div></div>`;
  }
  h += `</div>`;
  h += sec('🤝 Shady\'s Deals');
  if (q.sting.stage === 'active') {
    h += `<div class="row">${B('🎙 Wear the wire and bust Shady<small>1 h · −10 energy · +$800 · Karma +5 · REP +8 · Shady gets wary (+10% prices)</small>', 'doSting', {}, { cls: 'good', disabled: s.energy < 10 })}
      ${B('🤫 Warn Shady instead<small>30 min · −5 energy · +$500 · +8 heat · Karma −8</small>', 'tipOffShady', {}, { cls: 'danger' })}</div>`;
  } else if (q.sting.stage === 'done') {
    h += `<span class="tag good">Shady is wary of you (prices +10%)</span>`;
  } else if (q.sting.stage === 'tipped') {
    h += `<span class="tag bad">Shady owes you one (prices −10%)</span>`;
  }
  if (!q.smuggle.unlocked) {
    if (q.smuggle.stage === 'none') h += `<div class="row">${B('📦 Ask Shady for a trial run<small>20 min · −5 energy · unlock the smuggling crime</small>', 'takeTrialCrate', {}, { cls: 'primary', disabled: s.energy < 5 })}</div>`;
    else if (q.smuggle.stage === 'carrying') h += `<div class="note">Deliver Shady's crate to the pit boss at <b>The Grind</b> in Rusthaven (walk into The Grind and use the panel).</div>`;
  } else {
    h += `<span class="tag good">Smuggling unlocked</span>`;
  }
  return h;
}

function fightpitPanel(s) {
  let h = sec('🥊 Fight Night');
  h += `<div class="grid2">`;
  D.PIT_TIERS.forEach((t, i) => {
    const beaten = s.quests.pit.tierBeaten >= i;
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(t.name)} ${beaten ? '<span class="tag good">Beaten</span>' : ''}</span>
      <span class="ds">Power ${t.power} · Entry ${t.entry ? money(t.entry) : 'free'} · Prize ${money(t.prize)} · REP +${t.rep} · STR +${t.strGain}</span>
      <div class="row" style="margin-top:4px">${B('Fight', 'pitFight', { tier: i }, { cls: 'sm danger', disabled: s.energy < 25 || s.cash < t.entry })}</div></div>`;
  });
  h += `</div>`;
  h += `<div class="note">Your fight power comes from STR (×1.05) plus your best weapon. Win for the prize and REP; beat The Eraser to become Champion of the Pit.</div>`;
  if (s.quests.smuggle.stage === 'carrying') {
    h += sec('📦 Delivery');
    h += `<div class="row">${B('Hand the crate to the pit boss<small>1 h · −15 energy · +$400 · unlock smuggling</small>', 'deliverCrate', {}, { cls: 'primary', disabled: s.energy < 15 })}</div>`;
  }
  return h;
}

function letwigPanel(s) {
  let h = sec('🍽 Fine Dining');
  h += `<div class="grid2">
    ${B(`🥂 Etiquette dinner (+CHA, +REP)<small>${money(120)} · 90 min · −10 energy · +15 energy back</small>`, 'etiquette', {}, { disabled: s.cash < 120 || s.energy < 10 })}
  </div>`;
  return h;
}

function estatesPanel(s) {
  let h = sec('🏰 Old Money Estates');
  h += `<div class="grid2">`;
  for (const id of Object.keys(D.PROPERTIES)) {
    const p = D.PROPERTIES[id];
    const owned = !!s.properties[id];
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(p.name)} <span class="cost">${money(p.price)}</span></span><span class="ds">${esc(p.desc)} Asset value ${money(p.asset)} · Style +${p.style} · REP +${p.rep} · Comfort +${p.comfort}</span>
      <div class="row" style="margin-top:4px">${owned ? '<span class="tag good">Owned</span>' : B('Buy this property', 'buyProperty', { id }, { cls: 'sm primary', disabled: s.cash < p.price })}</div></div>`;
  }
  h += `</div>`;
  h += `<div class="note">${s.properties.mansion ? 'Your mansion unlocks the fanciest pieces at Sofas & Such.' : 'Buying the Lakeside Mansion unlocks mansion-only furniture (Grand Piano, Art Collection, Solid Gold Toilet).'}</div>`;
  return h;
}

function downsPanel(s) {
  let h = sec('🐕 Smudge Downs — stick-dog racing');
  h += `<div class="grid2">`;
  D.DOGS.forEach((d, i) => {
    h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(d.name)} <span class="cost">${d.odds}×</span></span><span class="ds">Chance to win ${Math.round(d.p * 100)}%</span>
      <div class="row" style="margin-top:4px">${B(form.dog === i ? '✔ Picked' : 'Pick', 'pickDog', { dog: i }, { cls: 'sm ' + (form.dog === i ? 'primary' : '') })}</div></div>`;
  });
  h += `</div>`;
  h += `<div class="row" style="margin-top:8px"><label class="fld">Bet ${inp('raceBet', 20, 10, 500, 90)}</label>${B('🏁 Race!', 'race', {}, { cls: 'primary', disabled: s.cash < 10 || s.energy < 5 })}<span class="note">$10–$500 · 30 min · −5 energy</span></div>`;
  if (ui.raceResult) {
    const r = ui.raceResult;
    h += `<div class="bubble" style="margin-top:6px">${r.won ? `🏆 ${esc(D.DOGS[r.winner].name)} wins! You collected ${money(r.payout)}.` : `🐕 ${esc(D.DOGS[r.winner].name)} took it. Your dog is still sniffing the finish line.`}</div>`;
  }
  return h;
}

function peopleHere(s, bid) {
  let h = '';
  for (const id of D.ROMANCE_IDS) {
    if (G.npcPresent(s, id, bid) || (s.map === D.BUILDING_BY_ID[bid].map && G.npcPresent(s, id, bid))) {
      h += sec('❤️ Someone is here');
      h += romanceCard(s, id, bid);
    }
  }
  return h;
}

function romanceCard(s, npcId, bid) {
  const def = D.ROMANCE[npcId];
  const n = s.npcs[npcId];
  const first = def.name.split(' ')[0];
  const aff = Math.round(n.affinity);
  const missing = G.romanceReqMissing(s, npcId);
  const pMissing = G.proposeReqMissing(s, npcId);
  let h = `<div class="npc-card"><h4>${esc(def.name)} <span class="tag ${['married', 'engaged', 'partner', 'dating'].includes(n.stage) ? 'good' : ''}">${STAGE_LABEL[n.stage] || n.stage}</span></h4>
    <p><b>${esc(def.role)}</b> — ${esc(def.blurb)}</p>`;
  const tsum = G.talkSummary(s, npcId);
  if (tsum) h += `<div class="row"><span class="tag">📌 ${esc(tsum.thread)}</span><span class="note">${esc(tsum.status)}</span></div>`;
  if (tsum) h += `<div class="note">${esc(tsum.trait)} · Wants: <b>${esc(tsum.want)}</b>${tsum.memories.length ? ` · Remembers: “${esc(tsum.memories[tsum.memories.length - 1])}”` : ''}</div>`;
  h += `<div class="row"><span class="note">Affinity</span><div class="bar-meter"><div style="width:${aff}%"></div></div><b>${aff}/100</b></div>`;
  const tdisabled = talkDisabled(s, npcId);
  const tsub = tsum && !tsum.done && !tsum.waiting ? '20 min · −4 energy · choices matter' : 'Free check-in';
  h += `<div class="row">${B(`💬 Talk<small>${tsub}</small>`, 'talk', { npc: npcId, b: bid }, { cls: 'sm primary', disabled: tdisabled })}`;
  const gifts = G.listSellable(s).filter(id => id !== 'stubby' && (D.ITEMS[id].tags || []).includes('gift'));
  for (const id of gifts) h += B(`🎁 Give ${esc(D.ITEMS[id].name)}`, 'gift', { npc: npcId, b: bid, id }, { cls: 'sm pink' });
  h += `</div>`;
  if (['stranger', 'ex'].includes(n.stage) || n.affinity < D.AFFINITY_DATE || missing.length) {
    const wants = [];
    if (missing.length) wants.push(`Wants: ${missing.join(', ')}`);
    if (n.affinity < D.AFFINITY_DATE && n.stage !== 'stranger') wants.push(`Affinity ${D.AFFINITY_DATE}+ to date (now ${aff})`);
    if (n.stage === 'stranger') wants.push('Chat and give gifts to build affinity');
    if (n.stage === 'ex') wants.push(`Affinity 30+ to make up (now ${aff})`);
    if (wants.length) h += `<p class="note">${esc(wants.join(' · '))}</p>`;
  }
  if (!['married', 'engaged', 'stranger'].includes(n.stage)) {
    const venues = def.dates.filter(d => d.building === bid);
    for (const v of venues) {
      const ready = n.affinity >= D.AFFINITY_DATE && missing.length === 0 && s.energy >= 15 && s.cash >= v.cost && (n.stage !== 'ex' || n.affinity >= 30);
      h += `<div class="row">${B(`💘 Date: ${esc(v.name)}<small>${v.cost ? money(v.cost) : 'free'} · ${v.time} min · −15 energy · Affinity +${v.gain} (lessens as it grows)</small>`, 'date', { npc: npcId, b: bid }, { cls: 'pink', disabled: !ready })}</div>`;
    }
  }
  if (n.stage === 'dating' && n.affinity >= D.AFFINITY_PARTNER) {
    h += `<div class="row">${B(`💞 Ask ${esc(first)} to be your partner`, 'partner', { npc: npcId, b: bid }, { cls: 'pink' })}</div>`;
  } else if (n.stage === 'dating') {
    h += `<p class="note">Affinity ${D.AFFINITY_PARTNER}+ to become partners (now ${aff}).</p>`;
  }
  if (n.stage === 'partner') {
    const hasRing = G.itemCount(s, 'ring') > 0;
    const ready = n.affinity >= D.AFFINITY_PROPOSE && hasRing && pMissing.length === 0;
    h += `<div class="row">${B(`💍 Propose to ${esc(first)}<small>Needs affinity ${D.AFFINITY_PROPOSE}+ (now ${aff}) · a Diamond Ring${hasRing ? ' ✓' : ' ✗ (Quickpawn sells one)'}${pMissing.length ? ' · ' + esc(pMissing.join(', ')) : ''}</small>`, 'propose', { npc: npcId, b: bid }, { cls: 'pink', disabled: !ready })}</div>`;
  }
  if (n.stage === 'engaged') {
    h += `<p class="note">Engaged! Hold the wedding from Home (${money(D.WEDDING_COST)}).</p>`;
  }
  if (n.stage === 'married') {
    h += `<p class="note">Married to you. Affinity drops slowly every day — and faster if you go broke or get arrested.</p>`;
  }
  h += `</div>`;
  return h;
}

// ================================================================ story conversations
export function openTalk(npcId, buildingId) {
  ui.talk = { npc: npcId, buildingId: buildingId || null, reply: null, choiceLabel: null };
  openPanel('talk', npcId, { buildingId: buildingId || null });
}

function renderTalk(s, npcId) {
  const node = G.currentTalkNode(s, npcId);
  if (!node) return { title: 'Talk', sub: '', body: '<p class="note">Nobody here to talk to.</p>' };
  const sum = G.talkSummary(s, npcId);
  const title = `💬 ${node.name}`;
  const sub = `${esc(node.trait)} · Wants: <b>${esc(node.want)}</b>`;
  let h = '';
  const t = ui.talk;
  if (t && t.reply) {
    const r = t.reply;
    const now = G.talkSummary(s, npcId);
    h += `<div class="note">You: “${esc(t.choiceLabel || '')}”</div>`;
    h += `<div class="bubble talk-reply">“${esc(r.reply || r.msg)}”</div>`;
    if (r.key) h += `<div class="bubble key-got">🔑 ${esc(r.keyLabel)} — it's in your pocket now. Try the door it opens.</div>`;
    h += `<div class="row" style="margin-top:8px">${B('Continue', 'talkDone', {}, { cls: 'primary' })}</div>`;
    h += `<div class="note">📌 ${esc(node.thread)} · ${esc(now.status)}</div>`;
    if (now.memories.length) h += `<div class="note">${esc(node.short)} remembers: “${esc(now.memories[now.memories.length - 1])}”</div>`;
    return { title, sub, body: h };
  }
  h += `<div class="row"><span class="tag">📌 ${esc(node.thread)}</span><span class="note">${esc(sum.status)}</span></div>`;
  h += `<div class="bubble">${esc(node.text)}</div>`;
  if (node.kind === 'beat') h += `<div class="note">20 min · −4 energy · your reply is remembered</div>`;
  else if (node.kind === 'waiting') h += `<div class="note">New part on Day ${node.nextDay} — threads carry across days.</div>`;
  else if (node.kind === 'done') h += `<div class="note">Thread complete. ${esc(node.short)} remembers how you treated them.</div>`;
  h += `<div class="stack talk-choices">`;
  node.choices.forEach((c, i) => {
    h += B(`<span class="choice-num">${i + 1}</span> ${esc(c.label)}`, 'talkChoose', { i }, { cls: i === 0 ? 'primary' : '' });
  });
  h += `</div>`;
  h += `<div class="note">Press <kbd>1</kbd>–<kbd>${node.choices.length}</kbd> or <kbd>↑</kbd><kbd>↓</kbd> + <kbd>Enter</kbd> to reply. <kbd>Esc</kbd> leaves.</div>`;
  return { title, sub, body: h };
}

function talkDisabled(s, npcId) {
  const n = G.currentTalkNode(s, npcId);
  return !n || (n.kind === 'beat' && s.energy < 4);
}
function talkRow(s, npcId, bid) {
  const sum = G.talkSummary(s, npcId);
  if (!sum) return '';
  const data = bid ? { npc: npcId, b: bid } : { npc: npcId };
  let h = `<div class="row"><span class="tag">📌 ${esc(sum.thread)}</span><span class="note">${esc(sum.status)}</span>${B('💬 Talk', 'talk', data, { cls: 'sm primary', disabled: talkDisabled(s, npcId) })}</div>`;
  h += `<div class="note">${esc(sum.trait)} · Wants: <b>${esc(sum.want)}</b>${sum.memories.length ? ` · Remembers: “${esc(sum.memories[sum.memories.length - 1])}”` : ''}</div>`;
  return h;
}

// ================================================================ street NPCs & props
function renderStreetNpc(s, id) {
  if (id === 'crumb') {
    const q = s.quests.crumb;
    const today = G.dayOf(s);
    const helped = q.lastHelpDay === today, robbed = q.lastRobDay === today;
    let body = `<div class="bubble">“Spare a dollar for a stick down on his luck? Name's Crumb. I used to be somebody, you know. I had a lucky eraser.”</div>`;
    body += sec('Crumb');
    body += talkRow(s, 'crumb');
    body += `<div class="row">${B('💵 Give Crumb $20<small>Karma +3 · REP +1 · once a day</small>', 'helpCrumb', {}, { cls: 'good', disabled: helped || s.cash < 20 || s.energy < 10 })}
      ${B('💰 Rob Crumb<small>+$10–35 · +5 heat · Karma −15 · REP −5 · once a day</small>', 'robCrumb', {}, { cls: 'danger', disabled: robbed || s.energy < 10 })}</div>`;
    body += sec('📜 Quest: Stubby the Lucky Eraser');
    if (q.stage === 'none') body += `<div class="row">${B('Ask Crumb about his lucky eraser', 'crumbAsk', {}, { cls: 'primary' })}</div>`;
    else if (q.stage === 'active') body += `<p class="note">Crumb pawned Stubby at Quickpawn long ago. Buy it back for ${money(150)} there — then decide whether to return it… or keep the cash.</p>`;
    else if (q.stage === 'have') {
      body += `<div class="bubble">“Is that... Stubby?!” Crumb's eyes go wide.</div><div class="row">
        ${B('Return Stubby<small>Karma +10 · REP +5 · +CHA</small>', 'crumbReturn', {}, { cls: 'good' })}
        ${B('Sell it back to him for $100<small>Karma −10 · REP −3</small>', 'crumbSell', {}, { cls: 'danger' })}</div>`;
    } else if (q.stage === 'done') body += `<span class="tag good">Quest complete — Crumb is rubbing his eraser for luck.</span>`;
    else if (q.stage === 'sold') body += `<span class="tag bad">You sold Crumb's eraser. He remembers.</span>`;
    return { title: '🧔 Crumb', sub: 'A stick figure down on his luck · Paperthin street corner', body };
  }
  if (id === 'cop') {
    let body = `<div class="bubble">“${s.heat >= 40 ? 'You\'re running hot. One more slip and I\'m taking you in.' : s.heat >= 20 ? 'Evening. Keeping out of trouble?' : s.crime.record > 0 ? `I've got my eye on you, record or not.` : 'Officer Margin, Paperthin PD. Stay out of trouble and we\'ll get along.'}”</div>`;
    body += sec('Officer Margin — Heat ' + Math.round(s.heat) + ' / Record ' + s.crime.record);
    body += talkRow(s, 'margin');
    body += `<div class="row">
      ${B('🧹 Community service<small>4 h · −30 energy · Heat −25 · Karma +3 · REP +1. Vex disapproves if you\'re together.</small>', 'copService', {}, { cls: 'good', disabled: s.energy < 30 })}
      ${B('🙌 Turn yourself in<small>Needs Heat 25+ · fine + jail time + a conviction</small>', 'copSurrender', {}, { cls: 'danger', disabled: s.heat < 25 })}
      ${B('🤝 "Consulting fee" $300<small>75% chance: Heat −20 · 25% chance: arrested for bribery</small>', 'copBribe', {}, { disabled: s.cash < 300 })}
    </div>`;
    const q = s.quests.sting;
    body += sec('🎙 The Sting');
    if (q.stage === 'none') {
      const eligible = s.crime.record === 0 && s.karma >= 20 && s.rep >= 20;
      body += `<p class="note">Officer Margin is looking for a clean-nosed citizen (Karma 20+, REP 20+, no record) to wear a wire and take down Shady.</p><div class="row">${B('Offer to wear a wire', 'acceptSting', {}, { cls: 'primary', disabled: !eligible })}</div>`;
    } else if (q.stage === 'active') body += `<p class="note">Sting active: go to <b>Shady's Alley</b> and either wear the wire or warn Shady.</p>`;
    else body += `<span class="tag good">Sting sorted</span>`;
    body += `<div class="note">Heat builds from crime and falls by 12 a day (and via community service, laying low, or paying off Officer Margin). At Heat 40+ a warrant is issued and you're arrested on the spot.</div>`;
    return { title: '👮 Officer Margin', sub: 'Paperthin PD · patrolling Main Street', body };
  }
  if (id.startsWith('thug')) {
    const names = { thug1: 'Tab', thug2: 'Dog-ear', thug3: 'Rusty Knuckles' };
    const nm = names[id] || 'Thug';
    let body = `<div class="bubble">“${id === 'thug3' ? 'You lost, tourist? The Grind eats tourists.' : 'You looking at me? Or my wallet?'}”</div>`;
    body += sec(nm);
    body += `<p class="note">A street thug. Beat him in a fight for cash and REP — or lose cash and dignity. 45 min, −20 energy. Your best weapon helps.${id === 'thug3' ? ' Rusty is tougher than the Paperthin thugs.' : ''}</p>`;
    body += `<div class="row">${B('🥊 Fight!', 'fightThug', { npc: id }, { cls: 'danger', disabled: s.energy < 20 })}</div>`;
    return { title: '😠 ' + nm, sub: 'Street thug · ' + (id === 'thug3' ? 'Rusthaven' : 'Paperthin'), body };
  }
  return { title: 'Someone', sub: '', body: '' };
}

// ================================================================ bag / assets / jail
function renderBag(s) {
  let h = sec('🎒 Inventory');
  const items = G.listSellable(s);
  if (!items.length) h += `<div class="note">Your bag is empty. Shops sell snacks, stat boosters, gifts and questionable weaponry.</div>`;
  else {
    h += `<div class="grid2">`;
    for (const id of items) {
      const it = D.ITEMS[id];
      const usable = !!it.use;
      const isGift = (it.tags || []).includes('gift') && id !== 'stubby';
      h += `<div class="btn item-card" style="cursor:default"><span class="nm">${esc(it.name)} ×${G.itemCount(s, id)}</span><span class="ds">${esc(it.desc)}</span>
        <div class="row" style="margin-top:4px">${usable ? B('Use', 'useItem', { id }, { cls: 'sm primary' }) : ''}${isGift ? '<span class="tag pink">gift — give it to someone you like</span>' : ''}${D.CONTRABAND_IDS.includes(id) ? '<span class="tag">sell at Shady\'s Alley</span>' : ''}</div></div>`;
    }
    h += `</div>`;
  }
  const bestW = G.equippedWeapon(s);
  h += `<div class="note">Weapon in fights: ${bestW ? esc(D.ITEMS[bestW.id].name) + ' (+' + bestW.dmg + ' dmg)' : 'none (bare hands)'}. Lockpick: ${G.itemCount(s, 'lockpick') ? '✓' : '✗'}.</div>`;
  h += sec('📊 Net Worth Breakdown');
  h += `<div class="grid2">${kv('Cash', money(s.cash))}${kv('Bank', money(s.bank))}${kv('Stocks', money(stockValue(s)))}${kv('Vehicles', money(vehicleValue(s)))}${kv('Furniture', money(furnitureValue(s)))}${kv('Properties', money(propertyValue(s)))}${kv('Contraband (60% market)', money(contrabandValue(s)))}${kv('TOTAL NET WORTH', money(netWorth(s)))}</div>`;
  h += sec('🏠 Home & Style');
  h += `<div class="grid2">${kv('Apartment', s.properties.castle ? 'Castle Inkheart' : s.properties.mansion ? 'Lakeside Mansion' : 'Home Sweet Box')}${kv('Style score', styleScore(s))}${kv('Sleep energy bonus', '+' + homeComfort(s))}${kv('Vehicles owned', [...s.vehicles, ...s.hotVehicles].map(v => D.VEHICLES[v].name + (s.hotVehicles.includes(v) ? ' (hot)' : '')).join(', ') || 'none')}</div>`;
  if (s.properties.mansion || s.properties.castle) h += `<div class="note">Mansion furniture owned: ${Object.keys(s.furniture).filter(k => D.ITEMS[k] && D.ITEMS[k].needs === 'mansion' && s.furniture[k]).map(k => D.ITEMS[k].name).join(', ') || 'none yet — visit Sofas & Such'}</div>`;
  h += sec('📈 Stocks & Contraband');
  for (const id of D.STOCK_IDS) {
    const owned = s.stocks.shares[id] || 0;
    if (owned) h += kv(`${D.STOCKS[id].short} ×${owned} @ ${money2(s.stocks.prices[id])}`, money2(owned * s.stocks.prices[id]));
  }
  for (const id of D.CONTRABAND_IDS) {
    const q = G.itemCount(s, id);
    if (q) h += kv(`${D.CONTRABAND[id].name} ×${q} (market ${money(s.contraband.prices[id])})`, money(q * s.contraband.prices[id]));
  }
  h += sec('❤️ Relationships');
  for (const id of D.ROMANCE_IDS) {
    const n = s.npcs[id];
    h += kv(`${D.ROMANCE[id].name}`, `${STAGE_LABEL[n.stage] || n.stage} · affinity ${Math.round(n.affinity)}`);
  }
  return h;
}

function renderJail(s) {
  const d = s.crime.totalJailDays, left = s.crime.inJail;
  let h = `<div class="bubble">“Welcome back. Bunk's free. Breakfast is whatever that is.”</div>`;
  h += sec('Behind Bars');
  h += `<div class="grid2">${kv('Days left', left)}${kv('Record', `${s.crime.record} conviction${s.crime.record === 1 ? '' : 's'}`)}${kv('Total days served', `${d} / ${D.LIFER_DAYS} (${D.LIFER_DAYS} = lifer ending)`)}${kv('4th conviction', s.crime.record >= 4 ? 'You are a lifer now' : 'also makes you a lifer')}</div>`;
  h += `<div class="grid2">
    ${B('🛏 Serve a day<small>The clock moves to tomorrow. Released when your sentence hits zero.</small>', 'jailServe', {}, { cls: 'primary' })}
    ${B('🏋 Lift in the yard (+STR)<small>−15 energy · once per day</small>', 'jailYard', {}, { disabled: s.energy < 15 })}
    ${B('📖 Read law books (+INT)<small>−10 energy · once per day</small>', 'jailRead', {}, { disabled: s.energy < 10 })}
    ${B('🙈 Keep your head down (Heat −10)<small>Once per day</small>', 'jailLow')}
    ${B(`💸 Bribe a guard (${money(200)})<small>1 day off your sentence</small>`, 'jailBribe', {}, { disabled: s.cash < 200 })}
  </div>`;
  h += `<div class="note">While in jail you can't work, shop or roam. Your partner's affinity drops, and a long enough sentence ends your story as a Lifer.</div>`;
  return h;
}

// ================================================================ actions
const ACT = {
  // home
  sleep() { const r = after(G.sleep(S())); if (r.ok) { closePanel(); } },
  watchTv() { after(G.watchTv(S())); },
  nap() { after(G.nap(S())); },
  layLow() { after(G.layLow(S())); },
  askRetire() { ui.confirmRetire = true; sfx('click'); renderPanel(false); },
  cancelRetire() { ui.confirmRetire = false; sfx('click'); renderPanel(false); },
  retire() { const r = after(G.retire(S())); if (r.ok) closePanel(); },
  wedding() { after(G.holdWedding(S())); },
  // shop / items
  buyItem(ds) { after(G.buyItem(S(), ds.id)); },
  buyStubby() { const s = S(); after(G.buyItem(s, 'stubby', { price: 150 })); },
  useItem(ds) { after(G.useItem(S(), ds.id)); },
  sellItem(ds) { after(G.sellItem(S(), ds.id)); },
  mysteryBox() { after(G.buyMysteryBox(S())); },
  // jobs
  workShift(ds) { after(G.workShift(S(), ds.ladder)); },
  promote(ds) { after(G.requestPromotion(S(), ds.ladder)); },
  quitJob(ds) { after(G.quitJob(S(), ds.ladder)); },
  // gym / uni / bar
  workoutGym() { after(G.workout(S(), 'gym')); },
  workoutTrainer() { after(G.workout(S(), 'trainer')); },
  studyLib() { after(G.study(S(), 'library')); },
  studyClass() { after(G.study(S(), 'class')); },
  etiquette() { after(G.etiquetteClass(S())); },
  socialize() { after(G.socialize(S())); },
  drink() { after(G.drinkAtBar(S())); },
  bartend() { after(G.bartend(S())); },
  brawl() { after(G.barBrawl(S())); },
  // office arcs
  chadTalk() { after(G.chadTalk(S(), 'office')); },
  chadDuel() { after(G.chadDuel(S(), 'office')); },
  gusTalk() { after(G.gusTalk(S(), 'office')); },
  officeInvestigate() { after(G.officeInvestigate(S())); },
  ledgerReport() { after(G.officeLedgerChoice(S(), 'report')); },
  ledgerCover() { after(G.officeLedgerChoice(S(), 'cover')); },
  // bank & stocks
  setAmount(ds) { const s = S(); form.amount = Math.floor(ds.mode === 'cash' ? s.cash : s.bank); sfx('click'); renderPanel(false); },
  deposit() { readFormInputs(); after(G.deposit(S(), form.amount)); },
  withdraw() { readFormInputs(); after(G.withdraw(S(), form.amount)); },
  buyStock(ds) { readFormInputs(); after(G.buyStock(S(), ds.id, form['shares_' + ds.id] ?? 1)); },
  sellStock(ds) { readFormInputs(); after(G.sellStock(S(), ds.id, form['shares_' + ds.id] ?? 1)); },
  // casino
  slots(ds) { const s = S(); form.slotBet = Number(ds.bet); const r = G.slotSpin(s, Number(ds.bet)); if (r.ok) ui.slot = { reels: r.reels, payout: r.payout, mult: r.mult }; after(r); },
  bjDeal() { readFormInputs(); ui.slot = null; after(G.bjDeal(S(), form.bjBet)); },
  bjHit() { after(G.bjHit(S())); },
  bjStand() { after(G.bjStand(S())); },
  bjClear() { G.bjClear(S()); sfx('click'); renderPanel(true); },
  // pawn / cars / furniture / properties
  buyFurniture(ds) { after(G.buyFurniture(S(), ds.id)); },
  buyVehicle(ds) { after(G.buyVehicle(S(), ds.id)); },
  stealVehicle(ds) { const r = after(G.stealVehicle(S(), ds.id)); if (r.ok && !r.caught) closePanel(); },
  buyProperty(ds) { after(G.buyProperty(S(), ds.id)); },
  // city hall
  speech() { after(G.giveSpeech(S())); },
  donate(ds) { after(G.donateCharity(S(), Number(ds.amt))); },
  runForOffice() { after(G.runForOffice(S())); },
  // depot / travel
  travel(ds) { const r = after(G.travel(S(), ds.mode, ds.to)); if (r.ok) closePanel(); },
  askLeave() { ui.confirmLeave = true; sfx('click'); renderPanel(false); },
  cancelLeave() { ui.confirmLeave = false; sfx('click'); renderPanel(false); },
  leaveTown() { const r = after(G.leaveTown(S())); if (r.ok) closePanel(); },
  // shady
  buyContraband(ds) { after(G.buyContraband(S(), ds.id, 1)); },
  sellContraband(ds) { after(G.sellContraband(S(), ds.id, 1)); },
  crime(ds) { after(G.commitCrime(S(), ds.id)); },
  takeTrialCrate() { after(G.takeTrialCrate(S())); },
  deliverCrate() { after(G.deliverCrate(S())); },
  doSting() { after(G.doSting(S())); },
  tipOffShady() { after(G.tipOffShady(S())); },
  // fight pit / downs
  pitFight(ds) { after(G.pitFight(S(), Number(ds.tier))); },
  pickDog(ds) { form.dog = Number(ds.dog); sfx('click'); renderPanel(false); },
  race() { readFormInputs(); const r = G.raceBet(S(), form.dog, form.raceBet); if (r.ok) ui.raceResult = { won: r.won, winner: r.winner, payout: r.payout }; after(r); },
  // street NPCs
  helpCrumb() { after(G.helpCrumb(S())); },
  robCrumb() { after(G.robCrumb(S())); },
  crumbAsk() { after(G.crumbAction(S(), 'accept')); },
  crumbReturn() { after(G.crumbAction(S(), 'return')); },
  crumbSell() { after(G.crumbAction(S(), 'sell')); },
  copService() { after(G.copAction(S(), 'service')); },
  policeBond() { after(G.goodBehaviourBond(S())); },
  copSurrender() { after(G.copAction(S(), 'surrender')); },
  copBribe() { after(G.copAction(S(), 'bribe')); },
  acceptSting() { after(G.copAction(S(), 'acceptSting')); },
  fightThug(ds) { after(G.fightThug(S(), ds.npc)); },
  // story conversations
  talk(ds) { sfx('click'); openTalk(ds.npc, ds.b || null); },
  talkChoose(ds) {
    const s = S();
    if (!ui.talk) return;
    const res = G.talkChoose(s, ui.talk.npc, Number(ds.i), panel && panel.extra ? panel.extra.buildingId : ui.talk.buildingId);
    if (!res.ok) { sfx('error'); setMsg(res.msg, 'bad'); return; }
    ui.talk.choiceLabel = res.choiceLabel || '';
    ui.talk.reply = res;
    after(res);
    // the reply is shown in the conversation bubble; don't repeat it in the banner
    currentMsg = null; setMsg(null);
  },
  talkDone() { sfx('close'); closePanel(); },
  // romance
  chat(ds) { after(G.chatWith(S(), ds.npc, ds.b)); },
  gift(ds) { after(G.giveGift(S(), ds.npc, ds.id, ds.b)); },
  date(ds) { const r = G.askDate(S(), ds.npc, ds.b); after(r); if (r.ok) { const v = D.BUILDING_BY_ID[ds.b]; if (v) toast(dateLineFor(ds.npc, r.venue ? findVenueName(ds.npc, r.venue) : ''), 'gold'); } },
  partner(ds) { after(G.askPartner(S(), ds.npc, ds.b)); },
  propose(ds) { after(G.propose(S(), ds.npc, ds.b)); },
  // Whisperwood
  forestFish() { after(G.forestFish(S())); },
  forestForage() { after(G.forestForage(S())); },
  restAtFire() { after(G.restAtFire(S())); },
  lodgeCocoa() { after(G.lodgeCocoa(S())); },
  // jail
  jailServe() { const r = after(G.jailAction(S(), 'serve')); if (r.ok && r.released) closePanel(); },
  jailYard() { after(G.jailAction(S(), 'yard')); },
  jailRead() { after(G.jailAction(S(), 'read')); },
  jailLow() { after(G.jailAction(S(), 'low')); },
  jailBribe() { const r = after(G.jailAction(S(), 'bribe')); if (r.ok && r.released) closePanel(); },
};

function findVenueName(npc, venue) {
  const d = D.ROMANCE[npc].dates.find(x => x.name.startsWith(venue) || venue.startsWith(x.name) || x.name === venue);
  return d ? d.name : venue;
}

// ================================================================ events
export function showEvent(state) {
  const ev = G.getPendingEvent(state);
  if (!ev) { $('event-wrap').classList.add('hidden'); return; }
  evResult = null;
  renderEvent(ev);
  $('event-wrap').classList.remove('hidden');
  focusFirst('#event-options');
  sfx('alert');
}
function renderEvent(ev) {
  $('event-icon').textContent = '📰';
  $('event-title').textContent = ev.title;
  $('event-text').textContent = ev.text;
  const box = $('event-options');
  box.innerHTML = '';
  ev.options.forEach((o, i) => {
    const b = document.createElement('button');
    b.className = 'btn' + (i === 0 ? ' primary' : '');
    b.dataset.ev = String(i);
    const num = document.createElement('span');
    num.className = 'ev-num'; num.textContent = String(i + 1);
    const label = document.createElement('span');
    label.className = 'ev-label'; label.textContent = o.label;
    b.appendChild(num); b.appendChild(label);
    box.appendChild(b);
  });
}
function chooseEvent(i) {
  const s = S();
  const res = G.applyEventChoice(s, i);
  if (!res.ok) { toast(res.msg, 'bad'); return; }
  evResult = res;
  $('event-options').innerHTML = '';
  $('event-text').textContent = res.msg;
  const b = document.createElement('button');
  b.className = 'btn primary big';
  b.id = 'ev-continue';
  b.innerHTML = '<kbd>Enter</kbd> Continue';
  $('event-options').appendChild(b);
  b.focus({ preventScroll: true });
  sfx('click');
}
function closeEvent() {
  $('event-wrap').classList.add('hidden');
  evResult = null;
  api.commit();
}

// ================================================================ screens
export function showTitle(hasSave) {
  $('title-screen').classList.remove('hidden');
  $('hud').classList.add('hidden');
  $('btn-continue').disabled = !hasSave;
  $('btn-continue').style.opacity = hasSave ? '' : '.45';
  const first = hasSave ? $('btn-continue') : $('btn-new');
  try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
}
export function hideTitle() { $('title-screen').classList.add('hidden'); $('hud').classList.remove('hidden'); }
export function showHowTo(back = 'title') {
  $('howto-screen').dataset.back = back;
  $('howto-screen').classList.remove('hidden');
  if (back === 'title') $('title-screen').classList.add('hidden');
  const backBtn = $('btn-howto-back');
  if (backBtn) { try { backBtn.focus({ preventScroll: true }); } catch (e) { backBtn.focus(); } }
}
export function hideHowTo() {
  const back = $('howto-screen').dataset.back || 'title';
  $('howto-screen').classList.add('hidden');
  if (back === 'title') {
    $('title-screen').classList.remove('hidden');
    showTitle(!!(api && api.hasSave && api.hasSave()));
  } else if (back === 'pause') {
    $('pause-screen').classList.remove('hidden');
    const b = $('btn-resume');
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
  } else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
export function showPause(show) {
  $('pause-screen').classList.toggle('hidden', !show);
  if (show) { const b = $('btn-resume'); try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
}
export function hidePause() { $('pause-screen').classList.add('hidden'); }
export function setMuteButton(muted) {
  $('btn-mute').textContent = muted ? '🔇' : '🔊';
  $('btn-pause-mute').textContent = muted ? '🔇 Sound: Off' : '🔊 Sound: On';
}
export function setMusicControls(on, vol, muted) {
  const b = $('btn-music');
  if (b) { b.textContent = on && !muted ? '🎵' : '🔇'; b.title = `Music ${on ? 'on' : 'off'} (N) · volume ${Math.round(vol * 100)}% ([ / ])`; }
  const pb = $('btn-pause-music');
  if (pb) pb.textContent = `🎵 Music: ${on ? 'On' : 'Off'}`;
  const v = $('music-vol');
  if (v) v.textContent = `Vol ${Math.round(vol * 100)}%`;
}

export function showEnding(state) {
  closePanel();
  $('event-wrap').classList.add('hidden');
  setPrompt(null);
  const info = endingInfo(state);
  const sum = runSummary(state);
  $('ending-icon').textContent = info.icon;
  $('ending-title').textContent = info.title;
  $('ending-text').textContent = info.text;
  const rows = [
    ['Days lived', sum.days], ['Net worth', money(sum.netWorth)], ['Cash', money(sum.cash)], ['Bank', money(sum.bank)],
    ['Stats STR / INT / CHA', `${sum.stats.str} / ${sum.stats.int} / ${sum.stats.cha}`], ['Karma', sum.karma], ['Reputation', sum.rep],
    ['Career', sum.career], ['Politics', sum.politics ? D.POLITICS.find(p => p.id === sum.politics).title : 'None'],
    ['Partner', sum.spouse || 'None'], ['Criminal record', `${sum.record} conviction${sum.record === 1 ? '' : 's'} · ${sum.jailDays} days served`],
    ['Drinks drunk', sum.drinks], ['Gambled', money(sum.gambled)],
    ['Ending', info.title],
  ];
  $('ending-summary').innerHTML = rows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
  $('ending-screen').classList.remove('hidden');
  $('hud').classList.add('hidden');
  focusEndingDefault();
  sfx('ending');
}
export function hideEnding() { $('ending-screen').classList.add('hidden'); $('hud').classList.remove('hidden'); }
function focusEndingDefault() {
  const b = document.getElementById('btn-again');
  if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
}

// ================================================================ init & delegation
const CLOSED_OK = new Set(['stealVehicle', 'sleep', 'askRetire', 'cancelRetire', 'retire', 'wedding', 'bjHit', 'bjStand', 'bjClear']);

export function initUI(controller) {
  api = controller;

  // panel buttons
  $('panel-body').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-a]');
    if (!btn || btn.disabled) return;
    const fn = ACT[btn.dataset.a];
    if (!fn) return;
    // opening hours: a closed building refuses its services (stealing cars is, of course, exempt)
    // (homePanel deliberately keeps sleep / retire / wedding enabled when closed, so those stay exempt)
    if (panel && panel.kind === 'building' && !CLOSED_OK.has(btn.dataset.a)) {
      const b = D.BUILDING_BY_ID[panel.id];
      const st = S();
      if (b && !G.isOpen(st, b)) {
        sfx('error');
        setMsg(`🔒 ${b.name} is closed. Opening hours: ${D.hoursText(b.hours)}. Come back later — or head home to sleep until tomorrow.`, 'bad');
        return;
      }
    }
    if (btn.dataset.a !== 'askRetire' && btn.dataset.a !== 'cancelRetire' && btn.dataset.a !== 'askLeave' && btn.dataset.a !== 'cancelLeave' && btn.dataset.a !== 'pickDog' && btn.dataset.a !== 'setAmount') sfx('click');
    try { fn(btn.dataset, btn); } catch (err) { console.error(err); toast('Something went wrong: ' + err.message, 'bad'); }
  });
  $('panel-body').addEventListener('input', (e) => {
    if (e.target.dataset && e.target.dataset.in) {
      const v = Number(e.target.value);
      if (Number.isFinite(v)) form[e.target.dataset.in] = v;
    }
  });
  $('panel-close').addEventListener('click', () => { sfx('close'); closePanel(); });
  const walkBtn = $('btn-walkin');
  if (walkBtn) walkBtn.addEventListener('click', () => { if (panel && panel.kind === 'building') { sfx('open'); api.walkInside(panel.id); } });
  $('panel-wrap').addEventListener('mousedown', (e) => { if (e.target.id === 'panel-wrap') { sfx('close'); closePanel(); } });

  // event buttons
  $('event-options').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'ev-continue') { closeEvent(); return; }
    if (b.dataset.ev !== undefined) chooseEvent(Number(b.dataset.ev));
  });

  // title
  $('btn-new').addEventListener('click', () => { sfx('click'); api.newGame(); });
  $('btn-continue').addEventListener('click', () => { if (!api.hasSave()) return; sfx('click'); api.continueGame(); });
  $('btn-howto').addEventListener('click', () => { sfx('click'); showHowTo('title'); });
  $('btn-howto-back').addEventListener('click', () => { sfx('click'); hideHowTo(); });

  // HUD buttons
  $('btn-bag').addEventListener('click', () => { toggleBag(); });
  $('btn-help').addEventListener('click', () => { sfx('click'); showHowTo('game'); });
  $('btn-mute').addEventListener('click', () => { api.toggleMute(); });
  $('btn-music').addEventListener('click', () => { api.toggleMusic(); });
  $('btn-menu').addEventListener('click', () => { api.pause(); });

  // pause
  $('btn-resume').addEventListener('click', () => { sfx('click'); api.resume(); });
  $('btn-save').addEventListener('click', () => { api.saveNow(); });
  $('btn-load').addEventListener('click', () => { api.loadNow(); });
  $('btn-pause-howto').addEventListener('click', () => { sfx('click'); showPause(false); showHowTo('pause'); });
  $('btn-pause-mute').addEventListener('click', () => { api.toggleMute(); });
  $('btn-pause-music').addEventListener('click', () => { api.toggleMusic(); });
  $('btn-music-down').addEventListener('click', () => { api.adjustMusic(-0.1); });
  $('btn-music-up').addEventListener('click', () => { api.adjustMusic(0.1); });
  $('btn-restart').addEventListener('click', () => { sfx('click'); api.gotoTitle(); });

  // ending
  $('btn-again').addEventListener('click', () => { sfx('click'); hideEnding(); api.newGame(); });
  $('btn-end-title').addEventListener('click', () => { sfx('click'); hideEnding(); api.gotoTitle(); });

  // howto opened during game closes to game
  const howtoClose = $('btn-howto-back');
  howtoClose.addEventListener('click', () => { if ($('howto-screen').dataset.back === 'game') { $('howto-screen').classList.add('hidden'); } });
}

export function toggleBag() {
  if (!api.getState() || api.getState().ending) return;
  const s = api.getState();
  if (s.crime.inJail > 0) { toast('The guards took your bag.', 'bad'); return; }
  if (panel && panel.kind === 'bag') { sfx('close'); closePanel(); return; }
  openPanel('bag');
}

export function openJail() { openPanel('jail'); }
export function openBuilding(id) { openPanel('building', id); }
export function openNpc(id) { openPanel('npc', id); }
export function openProp(id) { openPanel('prop', id); }
export function openBagPanel() { openPanel('bag'); }
export { ACT };


// ================================================================ keyboard-first popups
// Returns true when the key was consumed by an open popup/screen.
export function handleKey(e) {
  const k = e.key.toLowerCase();
  const active = document.activeElement;
  const wrap = $('panel-wrap');
  const eventWrap = $('event-wrap');

  // 1) event modal: number keys pick, arrows move, Enter confirms
  if (!eventWrap.classList.contains('hidden')) {
    const box = $('event-options');
    if (evResult) {
      if (k === 'enter' || k === ' ' || k === 'escape' || k === 'e' || /^[1-9]$/.test(k)) {
        e.preventDefault(); closeEvent(); return true;
      }
      return false;
    }
    if (/^[1-9]$/.test(k)) {
      const btns = [...box.querySelectorAll('button')];
      const idx = Number(k) - 1;
      if (idx < btns.length) { e.preventDefault(); btns[idx].click(); return true; }
      return false;
    }
    if (k === 'arrowdown' || k === 'arrowright' || k === 'tab') { e.preventDefault(); moveFocus('#event-options', e.shiftKey ? -1 : 1); return true; }
    if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); moveFocus('#event-options', -1); return true; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); activateFocused('#event-options'); return true; }
    if (k === 'escape') { e.preventDefault(); toast('Pick an option first — press 1, 2 or 3.', 'bad'); return true; }
    return false;
  }

  // 2) how-to screen
  const howto = $('howto-screen');
  if (!howto.classList.contains('hidden')) {
    if (k === 'escape' || k === 'enter' || k === ' ') { e.preventDefault(); hideHowTo(); return true; }
    return false;
  }

  // 3) title screen
  const title = $('title-screen');
  if (!title.classList.contains('hidden')) {
    if (k === 'arrowdown' || k === 'arrowright' || k === 'tab') { e.preventDefault(); moveFocus('.title-buttons', e.shiftKey ? -1 : 1); return true; }
    if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); moveFocus('.title-buttons', -1); return true; }
    if (k === 'enter' || k === ' ') {
      e.preventDefault();
      const list = focusables('.title-buttons');
      if (list.includes(active)) active.click(); else if (list.length) list[0].click();
      return true;
    }
    return false;
  }

  // 4) pause screen
  const pause = $('pause-screen');
  if (!pause.classList.contains('hidden')) {
    if (k === 'escape') { e.preventDefault(); api.resume(); return true; }
    if (k === 'arrowdown' || k === 'arrowright' || k === 'tab') { e.preventDefault(); moveFocus('#pause-screen', e.shiftKey ? -1 : 1); return true; }
    if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); moveFocus('#pause-screen', -1); return true; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); activateFocused('#pause-screen'); return true; }
    return false;
  }

  // 5) ending screen
  const ending = $('ending-screen');
  if (!ending.classList.contains('hidden')) {
    if (k === 'arrowdown' || k === 'arrowright' || k === 'tab') { e.preventDefault(); moveFocus(ending.querySelector('.card-foot'), e.shiftKey ? -1 : 1); return true; }
    if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); moveFocus(ending.querySelector('.card-foot'), -1); return true; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); activateFocused(ending.querySelector('.card-foot')); return true; }
    return false;
  }

  // 6) side panel
  if (panel && !wrap.classList.contains('hidden')) {
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
    if (k === 'escape') { e.preventDefault(); sfx('close'); closePanel(); return true; }
    // Tab walks buttons AND amount/bet fields, so keyboard players can edit them
    if (k === 'tab') { e.preventDefault(); moveFocus('#panel', e.shiftKey ? -1 : 1, true); return true; }
    if (typing) {
      if (k === 'enter' && active.tagName === 'INPUT') {
        e.preventDefault();
        // Scope Enter to the input's own row/card so a panel with several
        // primary buttons (bank, casino) does not trigger an unrelated one.
        const scope = active.closest('.row') || active.closest('.npc-card') || document.getElementById('panel-body');
        let list = focusables(scope);
        let target = list.find(b => b.classList.contains('primary'));
        if (!target) {
          // only widen to the NPC card; with no card, a disabled primary means "nothing to do" (never another game's button)
          const card = active.closest('.npc-card');
          if (card) target = focusables(card).find(b => b.classList.contains('primary'));
        }
        if (target) { active.blur(); target.click(); }
        return true;
      }
      return false;
    }
    if (k === 'arrowdown' || k === 'arrowright') { e.preventDefault(); moveFocus('#panel', 1); return true; }
    if (k === 'arrowup' || k === 'arrowleft') { e.preventDefault(); moveFocus('#panel', -1); return true; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); activateFocused('#panel'); return true; }
    if (/^[1-9]$/.test(k) && panel.kind === 'talk' && ui.talk && !ui.talk.reply) {
      const btns = [...document.querySelectorAll('#panel-body [data-a="talkChoose"]')];
      const b = btns[Number(k) - 1];
      if (b && !b.disabled) { e.preventDefault(); b.click(); return true; }
    }
    if ((k === 'f' || k === 'F') && panel.kind === 'building' && api.walkInside) {
      e.preventDefault(); sfx('open'); api.walkInside(panel.id); return true;
    }
    if (k === 'e' || k === 'E') return true; // don't re-interact while panel open
    return false;
  }
  return false;
}
