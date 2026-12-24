// PAPERTHIN simulation core. No DOM, no browser APIs: runs identically in Node and the browser.
import {
  START, LIMITS, BANK_RATE, LIFER_DAYS, ITEMS, CONTRABAND, CONTRABAND_IDS, VEHICLES, VEHICLE_IDS,
  PROPERTIES, STOCKS, STOCK_IDS, LADDERS, LADDER_IDS, POLITICS, MAPS, BUILDINGS, BUILDING_BY_ID,
  buildingDoor, isOpenNow, clockText, ROMANCE, ROMANCE_IDS, AFFINITY_DATE, AFFINITY_PARTNER,
  AFFINITY_PROPOSE, WEDDING_COST, CRIMES, PIT_TIERS, BAR_BRAWLERS, SLOT_SYMBOLS, DOGS, LOTTERY,
  CRIME_FINES, EVENT_CHANCE, MIN, HOUR, DAY,
} from './data.js';
import { netWorth, homeComfort, styleScore } from './wealth.js';
import { computeEnding, endingById } from './endings.js';
import * as STORY from './story.js';

export { netWorth, homeComfort, styleScore };

// ---------------------------------------------------------------- small utils
export function round2(n) { return Math.round(n * 100) / 100; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dayOf(state) { return Math.floor(state.absMinutes / DAY) + 1; }
export function timeOfDay(state) { return state.absMinutes % DAY; }
export function timeString(state) { return clockText(timeOfDay(state)); }

function result(msg, fx = [], extra = {}) { return { ok: true, msg, fx, ...extra }; }
function fail(msg) { return { ok: false, msg, fx: [] }; }
function fxTime(state) { return { k: 'time', v: state.absMinutes }; }

// ---------------------------------------------------------------- RNG (deterministic, stored in state)
export function rnd(state) {
  state.rngCount = (state.rngCount + 1) >>> 0;
  let t = (state.seed + Math.imul(state.rngCount, 0x6D2B79F5)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function randInt(state, a, b) { return a + Math.floor(rnd(state) * (b - a + 1)); }
export function pick(state, arr) { return arr[Math.floor(rnd(state) * arr.length)]; }

// ---------------------------------------------------------------- new game
export function newGame(seed = 12345) {
  const s = {
    version: 1,
    seed: (seed >>> 0) || 1,
    rngCount: 0,
    absMinutes: START.startMinute,
    lastTickDay: 0,
    map: 'paperthin',
    px: MAPS.paperthin.spawn.x,
    py: MAPS.paperthin.spawn.y,
    stats: { str: START.str, int: START.int, cha: START.cha },
    karma: START.karma,
    heat: START.heat,
    rep: START.rep,
    energy: START.energy,
    cash: START.cash,
    bank: 0,
    startCash: START.cash,
    ledger: { netCash: 0, netBank: 0, cashBy: {}, bankBy: {}, txCount: 0 },
    stocks: {
      shares: { inkx: 0, papr: 0, gltr: 0 },
      prices: { inkx: STOCKS.inkx.price, papr: STOCKS.papr.price, gltr: STOCKS.gltr.price },
      prev: { inkx: STOCKS.inkx.price, papr: STOCKS.papr.price, gltr: STOCKS.gltr.price },
    },
    contraband: { prices: {} },
    inventory: {},
    furniture: {},
    properties: { mansion: false, castle: false },
    vehicles: [],
    hotVehicles: [],
    jobs: {
      office: { level: 0, shiftsAtLevel: 0, employed: false },
      build: { level: 0, shiftsAtLevel: 0, employed: false },
      food: { level: 0, shiftsAtLevel: 0, employed: false },
    },
    politics: null,
    crime: { committed: 0, arrests: 0, record: 0, totalJailDays: 0, inJail: 0, jailFlags: {} },
    life: {
      drinks: 0, gambled: 0, gambledWon: 0, biggestWin: 0, dates: 0, gifts: 0, workouts: 0, studies: 0,
      shifts: 0, pitWins: 0, pitChampion: false, donations: 0, speeches: 0, communityService: 0,
      questsDone: 0, lotterySpent: 0, lotteryWon: 0, brawlsWon: 0, carsStolen: 0, totalEarned: 0,
      lastNapDay: -1, nightDrinkDay: -1, nightDrinks: 0, carHits: 0,
      forageDay: -1, fishDay: -1, fireRestDay: -1, forageCount: 0, fishCount: 0, campfires: 0, lodgeCocoas: 0,
    },
    npcs: Object.fromEntries(ROMANCE_IDS.map(id => [id, {
      affinity: 0, stage: 'stranger', met: false, lastGiftDay: -1, lastChatDay: -1, dates: 0, chats: 0, gifts: 0,
    }])),
    spouse: null,
    quests: {
      crumb: { stage: 'none', lastHelpDay: -1, lastRobDay: -1, lastChatDay: -1 },
      sting: { stage: 'none' },
      smuggle: { stage: 'none', unlocked: false, runs: 0 },
      ledger: { stage: 'none' },
      chad: { stage: 'none', chats: 0, lastChatDay: -1 },
      gus: { chats: 0, done: false, lastChatDay: -1 },
      pit: { tierBeaten: -1 },
    },
    flags: { bankHeisted: false, leftTown: false, wonLottery: false, shadyWary: false, shadyFriend: false, dog: false, favourOwed: false, tipInkx: false, eventSeen: {}, keys: {} },
    story: STORY.blankStory(),
    pendingEvent: null,
    eventLog: [],
    bj: null,
    ending: null,
  };
  for (const id of CONTRABAND_IDS) s.contraband.prices[id] = CONTRABAND[id].base;
  s.lastTickDay = Math.floor(s.absMinutes / DAY);
  return s;
}

// ---------------------------------------------------------------- money & meters
export function addCash(state, delta, reason) {
  delta = round2(delta);
  if (!Number.isFinite(delta)) throw new Error('Non-finite cash delta (' + reason + ')');
  if (state.cash + delta < -1e-6) return false;
  state.cash = round2(state.cash + delta);
  state.ledger.netCash = round2(state.ledger.netCash + delta);
  state.ledger.cashBy[reason] = (state.ledger.cashBy[reason] || 0) + delta;
  state.ledger.txCount++;
  if (delta > 0 && ['pay', 'stipend', 'quest', 'bonus', 'bonus_gus', 'interest'].includes(reason)) {
    state.life.totalEarned = round2(state.life.totalEarned + delta);
  }
  return true;
}
export function spendCash(state, amount, reason) {
  if (state.cash + 1e-9 < amount) return false;
  return addCash(state, -amount, reason);
}
export function addBank(state, delta, reason) {
  delta = round2(delta);
  if (!Number.isFinite(delta)) throw new Error('Non-finite bank delta (' + reason + ')');
  if (state.bank + delta < -1e-6) return false;
  state.bank = round2(state.bank + delta);
  state.ledger.netBank = round2(state.ledger.netBank + delta);
  state.ledger.bankBy[reason] = (state.ledger.bankBy[reason] || 0) + delta;
  state.ledger.txCount++;
  if (delta > 0 && reason === 'interest') state.life.totalEarned = round2(state.life.totalEarned + delta);
  return true;
}
export function addKarma(state, d) {
  const before = state.karma;
  state.karma = clamp(round2(state.karma + d), LIMITS.karmaMin, LIMITS.karmaMax);
  return round2(state.karma - before);
}
export function addHeat(state, d) {
  const before = state.heat;
  state.heat = clamp(round2(state.heat + d), 0, LIMITS.heatMax);
  return round2(state.heat - before);
}
export function addRep(state, d) {
  const before = state.rep;
  state.rep = clamp(round2(state.rep + d), 0, LIMITS.repMax);
  return round2(state.rep - before);
}

export function statGainValue(statValue, base) {
  const raw = base * (1 - statValue / 100) * 0.92 + 0.15;
  return Math.max(0.05, Math.round(raw * 100) / 100);
}
export function applyStat(state, stat, base, mult = 1) {
  const cur = state.stats[stat];
  if (cur >= LIMITS.statMax) return 0;
  let gain = statGainValue(cur, base) * mult;
  gain = Math.min(gain, LIMITS.statMax - cur);
  gain = Math.round(gain * 100) / 100;
  if (gain <= 0) return 0;
  state.stats[stat] = Math.round((cur + gain) * 100) / 100;
  return gain;
}
function statFx(stat, gain) { return gain > 0 ? [{ k: 'stat', stat, v: gain }] : []; }

// ---------------------------------------------------------------- day tick
export function advanceTime(state, minutes) {
  if (minutes <= 0) return;
  state.absMinutes += minutes;
  const dateIdx = Math.floor(state.absMinutes / DAY);
  while (state.lastTickDay < dateIdx) {
    state.lastTickDay++;
    onNewDay(state, state.crime.inJail > 0, false);
  }
}
function spendTimeEnergy(state, minutes, energy) {
  advanceTime(state, minutes);
  state.energy = Math.max(0, Math.round((state.energy - energy) * 100) / 100);
}

function updateMarkets(state) {
  for (const id of STOCK_IDS) {
    const def = STOCKS[id];
    let factor = 1 + def.drift + (rnd(state) * 2 - 1) * def.vol;
    if (id === 'inkx' && state.flags.tipInkx) {
      factor = 1.08 + rnd(state) * 0.2;
      state.flags.tipInkx = false;
    }
    factor = clamp(factor, 0.5, 1.8);
    state.stocks.prev[id] = state.stocks.prices[id];
    state.stocks.prices[id] = clamp(round2(state.stocks.prices[id] * factor), 1, 100000);
  }
  for (const id of CONTRABAND_IDS) {
    state.contraband.prices[id] = Math.max(1, Math.round(CONTRABAND[id].base * (0.6 + rnd(state) * 0.8)));
  }
}

// `asleep`: the dawn warrant sweep only runs from sleep(). A midnight crossed mid-action (a crime, a shift, a deal)
// must not jail the player while the calling action keeps paying out.
function onNewDay(state, inJail, asleep) {
  const notes = [];
  // savings interest
  if (state.bank > 0) {
    const interest = round2(state.bank * BANK_RATE);
    if (interest >= 0.01) addBank(state, interest, 'interest');
  }
  updateMarkets(state);
  // heat cools off slowly
  if (state.heat > 0) addHeat(state, -(state.crime.record > 0 ? 1 : 2));
  // political stipend
  if (state.politics) {
    const pol = POLITICS.find(p => p.id === state.politics);
    if (pol) addCash(state, pol.stipend, 'stipend');
  }
  // partner upkeep
  const nw = netWorth(state);
  for (const id of ROMANCE_IDS) {
    const n = state.npcs[id];
    if (!['dating', 'partner', 'engaged', 'married'].includes(n.stage)) continue;
    const react = ROMANCE[id].react;
    let delta = n.stage === 'married' ? -0.3 : -0.5;
    if (react.broke && nw < react.brokeBelow) {
      delta -= react.broke;
      if (rnd(state) < 0.5) notes.push(`${ROMANCE[id].name.split(' ')[0]} sighs at the bank statement. (They like a partner with money.)`);
    }
    n.affinity = clamp(round2(n.affinity + delta), 0, 100);
    const br = checkBreakup(state, id);
    if (br) notes.push(br);
  }
  // story threads carried over from previous days
  if (!inJail) {
    for (const th of STORY.readyThreadsToday(state)) {
      notes.push(`${th.name} has more to say about "${th.thread}" — go and talk to them today.`);
    }
  }
  // random event
  if (!inJail && !state.pendingEvent && state.crime.inJail === 0 && rnd(state) < EVENT_CHANCE) {
    const evId = pickEvent(state);
    if (evId) state.pendingEvent = evId;
  }
  // outstanding-warrant arrest chance while sleeping
  if (asleep && !inJail && state.crime.inJail === 0 && state.heat >= 40) {
    const chance = (state.heat - 30) / 220;
    if (rnd(state) < chance) {
      const a = arrest(state, 'Officer Margin knocked at dawn with a warrant.');
      notes.push(`ARRESTED: ${a.reason} Fined $${a.fine}. Sentence: ${a.sentence} day${a.sentence > 1 ? 's' : ''}.`);
    }
  }
  state.lastDayNotes = notes;
}

// ---------------------------------------------------------------- sleep & jail
export function sleep(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return serveJailDay(state);
  const dayStart = Math.floor(state.absMinutes / DAY) * DAY;
  // Before 07:00 you sleep into this morning; after it, into tomorrow morning.
  const target = state.absMinutes < dayStart + 7 * 60 ? dayStart + 7 * 60 : dayStart + DAY + 7 * 60;
  state.absMinutes = target;
  const dateIdx = Math.floor(state.absMinutes / DAY);
  let notes = [];
  while (state.lastTickDay < dateIdx) {
    state.lastTickDay++;
    onNewDay(state, false, true);
    notes = notes.concat(state.lastDayNotes || []);
  }
  if (state.crime.inJail === 0) {
    state.energy = Math.min(LIMITS.energyCap, 100 + homeComfort(state));
  } else {
    state.energy = 60;
    notes.push('You woke up in a holding cell. (Jail — see the jail screen.)');
  }
  const day = dayOf(state);
  return result(`You sleep. Day ${day}, 7:00 AM.`, [fxTime(state)], { notes, jailed: state.crime.inJail > 0 });
}

function releaseFromJail(state) {
  state.crime.inJail = 0;
  state.crime.jailFlags = {};
  state.map = 'paperthin';
  state.px = MAPS.paperthin.spawn.x;
  state.py = MAPS.paperthin.spawn.y;
  state.energy = 80;
  if (state.heat > 10) state.heat = 10;
}

export function serveJailDay(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail <= 0) return fail('You are not in jail.');
  const target = (Math.floor(state.absMinutes / DAY) + 1) * DAY + 8 * 60;
  state.absMinutes = target;
  state.crime.totalJailDays += 1;
  state.crime.inJail -= 1;
  state.crime.jailFlags = {};
  const dateIdx = Math.floor(state.absMinutes / DAY);
  while (state.lastTickDay < dateIdx) {
    state.lastTickDay++;
    onNewDay(state, true);
  }
  state.pendingEvent = null;
  state.energy = 100;
  let msg;
  let ended = false;
  if (state.crime.totalJailDays >= LIFER_DAYS || (state.crime.record >= 4 && state.crime.inJail === 0)) {
    state.ending = computeEnding(state);
    ended = true;
    msg = 'The judge has seen enough of you. This is your life now.';
  } else if (state.crime.inJail === 0) {
    releaseFromJail(state);
    msg = 'You are released. The sun is bright and the bus fare is somehow already spent.';
  } else {
    msg = `Another day served. ${state.crime.inJail} day${state.crime.inJail > 1 ? 's' : ''} left.`;
  }
  return result(msg, [fxTime(state)], { ended, released: state.crime.inJail === 0 });
}

export function jailAction(state, action) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail <= 0) return fail('You are not in jail.');
  const today = dayOf(state);
  if (action === 'serve') return serveJailDay(state);
  if (action === 'yard') {
    if (state.crime.jailFlags.yard === today) return fail('You already lifted in the yard today.');
    if (state.energy < 15) return fail('Too tired. Serve your day to rest.');
    state.crime.jailFlags.yard = today;
    state.energy -= 15;
    const gain = applyStat(state, 'str', 3.0);
    return result(`You bench a bench. The yard respects you. +${gain} STR`, statFx('str', gain));
  }
  if (action === 'read') {
    if (state.crime.jailFlags.read === today) return fail('You already read the law books today.');
    if (state.energy < 10) return fail('Too tired. Serve your day to rest.');
    state.crime.jailFlags.read = today;
    state.energy -= 10;
    const gain = applyStat(state, 'int', 3.0);
    return result(`You read the law books. Mostly to find loopholes. +${gain} INT`, statFx('int', gain));
  }
  if (action === 'low') {
    if (state.crime.jailFlags.low === today) return fail('You already kept your head down today.');
    state.crime.jailFlags.low = today;
    const d = addHeat(state, -10);
    return result(`You keep your head down. The guards forget your face a little. Heat ${d}.`, [{ k: 'heat', v: d }]);
  }
  if (action === 'bribe') {
    if (state.cash < 200) return fail('A guard costs $200. You do not have $200.');
    spendCash(state, 200, 'bribe');
    state.crime.inJail -= 1;
    let msg = 'A guard looks the other way. One day off your sentence.';
    let released = false;
    if (state.crime.inJail <= 0) {
      // The bribe skips the day, but not the judge's final check that serveJailDay applies.
      if (state.crime.totalJailDays >= LIFER_DAYS || state.crime.record >= 4) {
        state.ending = computeEnding(state);
        released = true;
        msg = 'A guard looks the other way... but the judge has seen enough of you. This is your life now.';
      } else {
        releaseFromJail(state); released = true; msg = 'A guard looks the other way... and suddenly you are outside. Free.';
      }
    }
    return result(msg, [{ k: 'cash', v: -200 }], { released, ended: !!state.ending });
  }
  return fail('Unknown jail action.');
}

export function arrest(state, reason) {
  const c = state.crime;
  const sentence = Math.min(10, 2 + c.record * 2 + Math.floor(state.heat / 40));
  const fine = Math.min(state.cash, Math.round(CRIME_FINES.base + state.cash * CRIME_FINES.cashPct + state.bank * CRIME_FINES.bankPct));
  if (fine > 0) addCash(state, -fine, 'fine');
  c.record += 1;
  c.arrests += 1;
  c.inJail = sentence;
  c.jailFlags = {};
  state.heat = 10;
  state.bj = null;
  state.pendingEvent = null;
  const notes = reactToArrest(state);
  state.lastArrestNotes = notes;
  return { sentence, fine, reason, notes };
}

function checkBreakup(state, npcId) {
  const n = state.npcs[npcId];
  if (['dating', 'partner', 'engaged', 'married'].includes(n.stage) && n.affinity < 15) {
    n.stage = 'ex';
    n.affinity = Math.max(0, n.affinity);
    const wasSpouse = state.spouse === npcId;
    if (wasSpouse) state.spouse = null;
    return `${ROMANCE[npcId].name} has ${wasSpouse ? 'divorced you' : 'left you'}.`;
  }
  return null;
}
function reactToArrest(state) {
  const notes = [];
  for (const id of ROMANCE_IDS) {
    const n = state.npcs[id];
    if (!['dating', 'partner', 'engaged', 'married'].includes(n.stage)) continue;
    const pen = ROMANCE[id].react.arrest || 0;
    if (pen > 0) {
      n.affinity = clamp(round2(n.affinity - pen), 0, 100);
      const br = checkBreakup(state, id);
      if (br) notes.push(br);
      else if (pen > 0) notes.push(`${ROMANCE[id].name.split(' ')[0]} is furious about your arrest.`);
    }
  }
  return notes;
}
function reactToCrime(state, severity) {
  const notes = [];
  for (const id of ROMANCE_IDS) {
    const n = state.npcs[id];
    if (!['dating', 'partner', 'engaged', 'married'].includes(n.stage)) continue;
    const pen = (ROMANCE[id].react.crime || 0) * (severity >= 10 ? 1.5 : 1);
    if (pen > 0) {
      n.affinity = clamp(round2(n.affinity - pen), 0, 100);
      const br = checkBreakup(state, id);
      if (br) notes.push(br);
      else notes.push(`${ROMANCE[id].name.split(' ')[0]} heard what you did. Affinity -${pen}.`);
    }
  }
  return notes;
}

// ---------------------------------------------------------------- building state
export function isOpen(state, buildingOrId) {
  const b = typeof buildingOrId === 'string' ? BUILDING_BY_ID[buildingOrId] : buildingOrId;
  return isOpenNow(b.hours, timeOfDay(state));
}
export function currentBuilding(state) {
  // Not authoritative (walking is client-side) — helper for tests/dialogues.
  return null;
}
export function politicsIndex(state) {
  return POLITICS.findIndex(p => p.id === state.politics);
}

// ---------------------------------------------------------------- jobs
export function jobTitle(state, ladder) {
  const j = state.jobs[ladder];
  return j && j.employed ? LADDERS[ladder].titles[j.level] : null;
}
export function promotionStatus(state, ladder) {
  const def = LADDERS[ladder];
  const j = state.jobs[ladder];
  if (!j.employed) return { employed: false, atTop: false, canPromote: false, missing: [] };
  if (j.level >= def.titles.length - 1) return { employed: true, atTop: true, canPromote: false, missing: [] };
  const req = def.req[j.level];
  const missing = [];
  if (state.stats[def.stat] < req.stat) missing.push(`${def.reqText} ${req.stat} (you have ${Math.floor(state.stats[def.stat])})`);
  if (j.shiftsAtLevel < req.shifts) missing.push(`${req.shifts} shift${req.shifts > 1 ? 's' : ''} in this role (you have ${j.shiftsAtLevel})`);
  return { employed: true, atTop: false, canPromote: missing.length === 0, missing };
}

export function workShift(state, ladder) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const def = LADDERS[ladder];
  if (!def) return fail('Unknown job.');
  if (state.energy < def.energy) return fail('You are too exhausted for a shift. Eat something or sleep.');
  const j = state.jobs[ladder];
  const wasEmployed = j.employed;
  spendTimeEnergy(state, def.time, def.energy);
  if (!j.employed) { j.employed = true; j.level = j.level || 0; j.shiftsAtLevel = 0; }
  j.shiftsAtLevel += 1;
  state.life.shifts += 1;
  const pay = def.pay[j.level];
  addCash(state, pay, 'pay');
  const fxs = [{ k: 'cash', v: pay }, { k: 'energy', v: -def.energy }, { k: 'time', v: def.time }];
  let msg = `${wasEmployed ? 'Shift done' : `Hired! You are now a ${def.titles[j.level]} at ${def.label}. Shift done`}. Earned $${pay}.`;
  const ps = promotionStatus(state, ladder);
  if (ps.canPromote) msg += ' You qualify for a promotion — ask for one!';
  return result(msg, fxs, { pay });
}

export function requestPromotion(state, ladder) {
  if (state.ending) return fail('Your story has ended.');
  const def = LADDERS[ladder];
  const j = state.jobs[ladder];
  if (!j.employed) return fail('You do not work here.');
  const ps = promotionStatus(state, ladder);
  if (ps.atTop) return fail(`You are already ${def.titles[j.level]} — the top of this ladder.`);
  if (!ps.canPromote) return fail(`Not yet. You still need: ${ps.missing.join('; ')}.`);
  j.level += 1;
  j.shiftsAtLevel = 0;
  addRep(state, 2);
  const fx = [{ k: 'rep', v: 2 }];
  let msg = `Promoted to ${def.titles[j.level]}! New pay: $${def.pay[j.level]} per shift.`;
  if (ladder === 'office' && j.level === 4) msg += ' You are now CEO of Birocorp Tower. You could retire at Home whenever you like — your ending awaits.';
  return result(msg, fx, { title: def.titles[j.level] });
}

export function quitJob(state, ladder) {
  const j = state.jobs[ladder];
  if (!j.employed) return fail('You do not work here.');
  j.employed = false;
  return result(`You quit your job at ${LADDERS[ladder].label}.`);
}

// ---------------------------------------------------------------- training & self-improvement
export function workout(state, kind = 'gym') {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const mult = state.furniture.homegym ? 1.15 : 1;
  if (kind === 'trainer') {
    if (state.energy < 15) return fail('Too exhausted.');
    if (state.cash < 75) return fail('A session with Big Mo costs $75.');
    spendCash(state, 75, 'training');
    spendTimeEnergy(state, 60, 15);
    const gain = applyStat(state, 'str', 4.5);
    state.life.workouts += 1;
    return result(`Big Mo yells encouragement. +${gain} STR`, [...statFx('str', gain), { k: 'cash', v: -75 }]);
  }
  if (state.energy < 20) return fail('Too exhausted to lift.');
  spendTimeEnergy(state, 90, 20);
  const gain = applyStat(state, 'str', 2.2, mult);
  state.life.workouts += 1;
  return result(`You pump iron until your arms are asterisks. +${gain} STR${mult > 1 ? ' (home gym bonus)' : ''}`, statFx('str', gain));
}

export function study(state, kind = 'library') {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const mult = state.furniture.bookshelf ? 1.15 : 1;
  if (kind === 'class') {
    if (state.energy < 12) return fail('Too exhausted.');
    if (state.cash < 90) return fail('A class costs $90.');
    spendCash(state, 90, 'tuition');
    spendTimeEnergy(state, 120, 12);
    const gain = applyStat(state, 'int', 4.2);
    state.life.studies += 1;
    return result(`Professor Footnote's class is riveting. +${gain} INT`, [...statFx('int', gain), { k: 'cash', v: -90 }]);
  }
  if (state.energy < 15) return fail('Too exhausted to study.');
  spendTimeEnergy(state, 90, 15);
  const gain = applyStat(state, 'int', 2.2, mult);
  state.life.studies += 1;
  return result(`You study in the quiet library. +${gain} INT${mult > 1 ? ' (bookshelf bonus)' : ''}`, statFx('int', gain));
}

export function socialize(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.energy < 10) return fail('Too exhausted to be charming.');
  if (state.cash < 12) return fail('Mingling costs $12 (one drink minimum).');
  spendCash(state, 12, 'nightlife');
  spendTimeEnergy(state, 60, 10);
  const gain = applyStat(state, 'cha', 2.0);
  return result(`You work the room, tell a joke, remember a name. +${gain} CHA`, [...statFx('cha', gain), { k: 'cash', v: -12 }]);
}

export function etiquetteClass(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.cash < 120) return fail('The etiquette dinner at Le Twig costs $120.');
  if (state.energy < 10) return fail('Too exhausted to hold a fork correctly.');
  spendCash(state, 120, 'nightlife');
  spendTimeEnergy(state, 90, 10);
  const gain = applyStat(state, 'cha', 3.6);
  addRep(state, 1);
  state.energy = Math.min(LIMITS.energyCap, state.energy + 15);
  return result(`You dine at Le Twig and learn which fork is which (all of them, eventually). +${gain} CHA, +1 REP, +15 energy.`,
    [...statFx('cha', gain), { k: 'cash', v: -120 }, { k: 'rep', v: 1 }]);
}

export function drinkAtBar(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.cash < 12) return fail('A drink costs $12. You are skint.');
  spendCash(state, 12, 'drinks');
  advanceTime(state, 30);
  state.energy = Math.min(LIMITS.energyCap, state.energy + 15);
  state.life.drinks += 1;
  const today = dayOf(state);
  if (state.life.nightDrinkDay !== today) { state.life.nightDrinkDay = today; state.life.nightDrinks = 0; }
  state.life.nightDrinks += 1;
  let msg = 'One drink, smooth as correction fluid. +15 energy.';
  if (state.life.nightDrinks === 4) {
    addKarma(state, -1);
    msg += ' You are getting loud. (Karma -1)';
  } else if (state.life.nightDrinks === 7) {
    addKarma(state, -2);
    msg += ' You try to arm-wrestle a barstool and lose. (Karma -2)';
  }
  return result(msg, [{ k: 'cash', v: -12 }, { k: 'energy', v: 15 }, { k: 'time', v: 30 }]);
}

export function bartend(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.stats.cha < 20) return fail('The Eraser only hires bartenders with Charm 20+.');
  if (state.energy < 30) return fail('Too exhausted for a shift.');
  spendTimeEnergy(state, 240, 30);
  const pay = Math.round(50 + state.stats.cha * 1.2);
  addCash(state, pay, 'pay');
  state.life.shifts += 1;
  return result(`You shake, stir and charm the tips out of Paperthin. Earned $${pay}.`, [{ k: 'cash', v: pay }, { k: 'energy', v: -30 }, { k: 'time', v: 240 }], { pay });
}

// ---------------------------------------------------------------- combat
export function equippedWeapon(state) {
  let best = null;
  for (const id of ['pistol', 'knife', 'bat']) {
    if ((state.inventory[id] || 0) > 0) { best = { id, dmg: ITEMS[id].dmg }; break; }
  }
  return best;
}

export function barBrawl(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.energy < 25) return fail('Too exhausted to brawl.');
  const t = timeOfDay(state);
  if (!(t >= 18 * 60 || t < 2 * 60)) return fail('Brawls only kick off after 6 PM.');
  const foe = pick(state, BAR_BRAWLERS);
  spendTimeEnergy(state, 90, 25);
  const weapon = equippedWeapon(state);
  const dmg = weapon ? weapon.dmg : 0;
  const playerPower = state.stats.str * 1.05 + dmg * 1.2 + state.stats.cha * 0.05 + (rnd(state) * 22 - 5);
  const enemyPower = foe.power + (rnd(state) * 20 - 7);
  if (playerPower >= enemyPower) {
    addCash(state, foe.prize, 'gamble_win');
    addRep(state, foe.rep);
    state.life.brawlsWon += 1;
    const gain = applyStat(state, 'str', 2.5);
    return result(`You flatten the ${foe.name} in a flurry of limbs! The crowd goes wild. +$${foe.prize}, +${foe.rep} REP, +${gain} STR`,
      [{ k: 'cash', v: foe.prize }, { k: 'rep', v: foe.rep }, ...statFx('str', gain)], { won: true, foe: foe.name });
  }
  const loss = Math.min(state.cash, 10);
  if (loss > 0) addCash(state, -loss, 'brawl_loss');
  state.energy = Math.max(0, round2(state.energy - 10));
  return result(`The ${foe.name} folds you like a paper plane. You wake up on a table. ${loss ? `-$ ${loss}, ` : ''}-10 energy.`,
    [{ k: 'cash', v: -loss }, { k: 'energy', v: -10 }], { won: false, foe: foe.name });
}

export function pitFight(state, tierIdx) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const tier = PIT_TIERS[tierIdx];
  if (!tier) return fail('No such tier.');
  if (state.energy < 25) return fail('Too exhausted to fight.');
  if (state.cash < tier.entry) return fail(`Entry fee is $${tier.entry}.`);
  if (tier.entry > 0) spendCash(state, tier.entry, 'pit_entry');
  spendTimeEnergy(state, 60, 25);
  const playerPower = state.stats.str * 1.05 + state.stats.cha * 0.03 + (rnd(state) * 20 - 4);
  const enemyPower = tier.power + (rnd(state) * 18 - 6);
  if (playerPower >= enemyPower) {
    addCash(state, tier.prize, 'gamble_win');
    addRep(state, tier.rep);
    state.life.pitWins += 1;
    const gain = applyStat(state, 'str', tier.strGain);
    state.quests.pit.tierBeaten = Math.max(state.quests.pit.tierBeaten, tierIdx);
    const fxs = [{ k: 'cash', v: tier.prize - tier.entry }, { k: 'rep', v: tier.rep }, ...statFx('str', gain)];
    let msg = `You beat ${tier.name} in front of a screaming crowd! Prize $${tier.prize}${tier.entry ? ` (after $${tier.entry} entry)` : ''}. +${tier.rep} REP, +${gain} STR`;
    if (tierIdx === 3 && !state.life.pitChampion) {
      state.life.pitChampion = true;
      addRep(state, 10);
      fxs.push({ k: 'rep', v: 10 });
      msg += '. You are the CHAMPION OF THE PIT! (+10 REP)';
    }
    return result(msg, fxs, { won: true });
  }
  state.energy = Math.max(0, round2(state.energy - 10));
  return result(`${tier.name} hits like a freight train full of encyclopedias. You lose${tier.entry ? ` your $${tier.entry} entry` : ''}.`,
    [{ k: 'cash', v: -tier.entry }, { k: 'energy', v: -10 }], { won: false });
}

export function fightThug(state, npcId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.energy < 20) return fail('Too exhausted to fight.');
  const def = { power: 26, rewardMin: 22, rewardMax: 65, rep: 2 };
  if (npcId === 'thug3') { def.power = 36; def.rewardMin = 35; def.rewardMax = 95; def.rep = 3; }
  spendTimeEnergy(state, 45, 20);
  const weapon = equippedWeapon(state);
  const dmg = weapon ? weapon.dmg : 0;
  const playerPower = state.stats.str * 1.05 + dmg * 1.3 + state.stats.cha * 0.05 + (rnd(state) * 22 - 5);
  const enemyPower = def.power + (rnd(state) * 20 - 7);
  if (playerPower >= enemyPower) {
    const money = randInt(state, def.rewardMin, def.rewardMax);
    addCash(state, money, 'crime');
    addRep(state, def.rep);
    addHeat(state, 4);
    addKarma(state, -2);
    state.crime.committed += 1;
    const gain = applyStat(state, 'str', 2.0);
    const notes = reactToCrime(state, 2);
    return result(`You win the street fight! You take $${money} from them. +${def.rep} REP, +4 heat, -2 Karma, +${gain} STR${notes.length ? ' · ' + notes.join(' ') : ''}`,
      [{ k: 'cash', v: money }, { k: 'rep', v: def.rep }, { k: 'heat', v: 4 }, { k: 'karma', v: -2 }, ...statFx('str', gain)], { won: true });
  }
  const loss = Math.min(state.cash, randInt(state, 10, 30));
  if (loss > 0) addCash(state, -loss, 'mugged');
  state.energy = Math.max(0, round2(state.energy - 10));
  return result(`The thug gives you a swirlie in an alley. You lose $${loss} and some dignity.`, [{ k: 'cash', v: -loss }, { k: 'energy', v: -10 }], { won: false });
}

// ---------------------------------------------------------------- inventory & shops
export function addItem(state, id, qty = 1) {
  state.inventory[id] = (state.inventory[id] || 0) + qty;
}
export function removeItem(state, id, qty = 1) {
  if ((state.inventory[id] || 0) < qty) return false;
  state.inventory[id] -= qty;
  if (state.inventory[id] <= 0) delete state.inventory[id];
  return true;
}
export function itemCount(state, id) { return state.inventory[id] || 0; }

export const SHOP_STOCK = {
  mart: ['energy_drink', 'coffee', 'sandwich', 'chocolate', 'flowers', 'perfume', 'lottery', 'crossword', 'book_basic'],
  burger: ['burger', 'bucket', 'coffee', 'chocolate'],
  gym: ['energy_drink', 'sandwich', 'protein', 'roids'],
  uni: ['coffee', 'crossword', 'book_basic', 'book_adv', 'energy_drink'],
  pawn: ['chocolate', 'flowers', 'jewelry', 'bat', 'knife', 'lockpick', 'pistol', 'ring'],
  shady: ['lockpick', 'bat', 'knife', 'pistol'],
};
export const SHADY_PRICES = { lockpick: 50, bat: 30, knife: 90, pistol: 450 };

export function shopPrice(state, buildingId, itemId) {
  if (buildingId === 'shady') return SHADY_PRICES[itemId] ?? ITEMS[itemId].price;
  return ITEMS[itemId].price;
}

export function buyItem(state, itemId, opts = {}) {
  if (state.ending) return fail('Your story has ended.');
  const item = ITEMS[itemId];
  if (!item) return fail('No such item.');
  const price = opts.price ?? item.price;
  const qty = Math.max(1, Math.floor(opts.qty || 1));
  const total = price * qty;
  if (state.cash < total) return fail(`That costs $${total}. You have $${Math.floor(state.cash)}.`);
  spendCash(state, total, item.tags && item.tags.includes('furniture') ? 'furniture' : 'shopping');
  addItem(state, itemId, qty);
  if (itemId === 'stubby' && state.quests.crumb.stage === 'active') state.quests.crumb.stage = 'have';
  return result(`Bought ${item.name}${qty > 1 ? ` ×${qty}` : ''} for $${total}.`, [{ k: 'cash', v: -total }], { itemId, qty });
}

export function sellItem(state, itemId) {
  if (state.ending) return fail('Your story has ended.');
  const item = ITEMS[itemId];
  if (!item) return fail('No such item.');
  if (!itemCount(state, itemId)) return fail('You do not have that.');
  const price = Math.max(1, Math.round(item.price * 0.5));
  removeItem(state, itemId, 1);
  addCash(state, price, 'sale');
  return result(`Sold ${item.name} for $${price}.`, [{ k: 'cash', v: price }]);
}

export function useItem(state, itemId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('The guards confiscate your things while you are in jail.');
  const item = ITEMS[itemId];
  if (!item) return fail('No such item.');
  if (!itemCount(state, itemId)) return fail('You do not have that.');
  if (!item.use) return fail('You cannot use that.');
  const u = item.use;
  if (u.energy) {
    removeItem(state, itemId, 1);
    state.energy = Math.min(LIMITS.energyCap, state.energy + u.energy);
    return result(`${item.name}: +${u.energy} energy.`, [{ k: 'energy', v: u.energy }]);
  }
  if (u.stat) {
    if (state.stats[u.stat] >= LIMITS.statMax) return fail('Your stat is already maxed out.');
    removeItem(state, itemId, 1);
    const gain = applyStat(state, u.stat, u.base);
    const fxs = statFx(u.stat, gain);
    let msg = `${item.name}: +${gain} ${u.stat.toUpperCase()}.`;
    if (u.karma) { addKarma(state, u.karma); fxs.push({ k: 'karma', v: u.karma }); msg += ` Karma ${u.karma}.`; }
    return result(msg, fxs);
  }
  if (u.lottery) {
    removeItem(state, itemId, 1);
    state.life.lotterySpent += item.price;
    const r = rnd(state);
    let win = 0;
    let label = 'nothing. Not a bean.';
    if (r < LOTTERY.p1) { win = LOTTERY.prize1; label = 'THE JACKPOT'; state.flags.wonLottery = true; }
    else if (r < LOTTERY.p1 + LOTTERY.p2) { win = LOTTERY.prize2; label = '$150'; }
    else if (r < LOTTERY.p1 + LOTTERY.p2 + LOTTERY.p3) { win = LOTTERY.prize3; label = '$12'; }
    if (win > 0) { addCash(state, win, 'lottery'); state.life.lotteryWon += win; }
    return result(win > 0 ? `Scratch, scratch... ${label}! You win $${win}!` : 'Scratch, scratch... nothing. Not a bean.',
      win > 0 ? [{ k: 'cash', v: win }] : [], { win });
  }
  return fail('Nothing happens.');
}

export function listSellable(state) {
  return Object.keys(state.inventory).filter(id => state.inventory[id] > 0);
}

// ---------------------------------------------------------------- pawn extras
export function buyMysteryBox(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.cash < 50) return fail('A mystery box costs $50.');
  spendCash(state, 50, 'shopping');
  advanceTime(state, 15);
  const r = rnd(state);
  let msg;
  const fxs = [];
  if (r < 0.28) { msg = 'You open the box: one (1) lonely sock. "Vintage," says the clerk.'; }
  else if (r < 0.48) { addItem(state, 'book_basic', 1); msg = 'Inside: a paperback — "Applied Paperwork". Handy!'; }
  else if (r < 0.63) { addItem(state, 'bat', 1); msg = 'Inside: a slightly dented baseball bat.'; }
  else if (r < 0.78) { addCash(state, 120, 'gift'); fxs.push({ k: 'cash', v: 120 }); msg = 'Inside: $120 in crumpled notes! Score.'; }
  else if (r < 0.88) { addItem(state, 'jewelry', 1); msg = 'Inside: sparkly jewelry. Somebody\'s loss is your gain.'; }
  else if (r < 0.97) { addItem(state, 'knife', 1); msg = 'Inside: a switchblade with initials scratched off.'; }
  else { addCash(state, 500, 'gift'); fxs.push({ k: 'cash', v: 500 }); msg = 'Inside: a tiny golden nib in a velvet pouch. The pawn shop buys it for $500!'; }
  return result(`Mystery Box ($50): ${msg}`, fxs);
}

// ---------------------------------------------------------------- furniture & property & vehicles
export function buyFurniture(state, itemId) {
  if (state.ending) return fail('Your story has ended.');
  const item = ITEMS[itemId];
  if (!item || !item.tags.includes('furniture')) return fail('Not for sale here.');
  if (state.furniture[itemId]) return fail('You already own that.');
  if (item.needs === 'mansion' && !state.properties.mansion) return fail('That needs a mansion to display it properly.');
  if (state.cash < item.price) return fail(`That costs $${item.price.toLocaleString()}.`);
  spendCash(state, item.price, 'furniture');
  state.furniture[itemId] = true;
  return result(`${item.name} delivered and installed. ${item.desc}`, [{ k: 'cash', v: -item.price }]);
}

export function buyProperty(state, propId) {
  if (state.ending) return fail('Your story has ended.');
  const prop = PROPERTIES[propId];
  if (!prop) return fail('Not for sale.');
  if (state.properties[propId]) return fail('You already own it.');
  if (state.cash < prop.price) return fail(`That costs $${prop.price.toLocaleString()}. You have $${Math.floor(state.cash).toLocaleString()}.`);
  spendCash(state, prop.price, 'property');
  state.properties[propId] = true;
  addRep(state, prop.rep);
  let msg = `Congratulations! ${prop.name} is yours for $${prop.price.toLocaleString()}. +${prop.rep} REP`;
  if (propId === 'castle') msg += '. You now own a castle. Your story could end here — Home → Retire.';
  return result(msg, [{ k: 'cash', v: -prop.price }, { k: 'rep', v: prop.rep }]);
}

export function bestVehicle(state) {
  let best = null;
  for (const id of [...state.vehicles, ...state.hotVehicles]) {
    if (!best || VEHICLES[id].travel < VEHICLES[best].travel) best = id;
  }
  return best;
}

export function buyVehicle(state, vehicleId) {
  if (state.ending) return fail('Your story has ended.');
  const v = VEHICLES[vehicleId];
  if (!v) return fail('No such vehicle.');
  if (state.vehicles.includes(vehicleId) || state.hotVehicles.includes(vehicleId)) return fail('You already own one of those.');
  if (state.cash < v.price) return fail(`That costs $${v.price.toLocaleString()}.`);
  spendCash(state, v.price, 'vehicle');
  state.vehicles.push(vehicleId);
  if (v.rep) addRep(state, v.rep);
  return result(`You drive off in a ${v.name}! $${v.price.toLocaleString()} well spent.${v.rep ? ` +${v.rep} REP` : ''}`, [{ k: 'cash', v: -v.price }]);
}

export function stealVehicle(state, vehicleId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const v = VEHICLES[vehicleId];
  if (!v) return fail('No such vehicle.');
  if (state.vehicles.includes(vehicleId) || state.hotVehicles.includes(vehicleId)) return fail('You already have one of those.');
  const t = timeOfDay(state);
  if (t >= 6 * 60 && t < 19 * 60) return fail('The lot is crawling with salesmen. Come back between 7 PM and 6 AM.');
  if (!itemCount(state, 'lockpick')) return fail('You need a Lockpick Set to hotwire a car.');
  if (state.energy < 15) return fail('Too exhausted.');
  spendTimeEnergy(state, 30, 15);
  const chance = 0.6 + Math.min(0.15, state.stats.int / 600);
  if (rnd(state) > chance) {
    const heatBefore = state.heat;
    addHeat(state, 25);
    const a = arrest(state, 'A car alarm, a spotlight, and Officer Margin\'s disappointed face.');
    return result(`Busted trying to steal the ${v.name}! Fined $${a.fine}, sentenced to ${a.sentence} days.`, [{ k: 'heat', v: state.heat - heatBefore }], { caught: true, sentence: a.sentence });
  }
  state.hotVehicles.push(vehicleId);
  state.crime.committed += 1;
  addHeat(state, 30);
  addKarma(state, -10);
  addRep(state, -3);
  state.life.carsStolen += 1;
  const notes = reactToCrime(state, 10);
  return result(`You hotwire the ${v.name} and peel out! It's hot — use it wisely. +30 heat, -10 Karma, -3 REP${notes.length ? ' · ' + notes.join(' ') : ''}`,
    [{ k: 'heat', v: 30 }, { k: 'karma', v: -10 }, { k: 'rep', v: -3 }]);
}

// ---------------------------------------------------------------- bank & stocks
export function deposit(state, amount) {
  if (state.ending) return fail('Your story has ended.');
  amount = round2(Number(amount));
  if (!(amount > 0)) return fail('Enter a positive amount.');
  if (state.cash < amount) return fail('You do not have that much cash.');
  addCash(state, -amount, 'deposit');
  addBank(state, amount, 'deposit');
  return result(`Deposited $${amount}.`, [{ k: 'cash', v: -amount }]);
}
export function withdraw(state, amount) {
  if (state.ending) return fail('Your story has ended.');
  amount = round2(Number(amount));
  if (!(amount > 0)) return fail('Enter a positive amount.');
  if (state.bank < amount) return fail('You do not have that much in the bank.');
  addBank(state, -amount, 'withdraw');
  addCash(state, amount, 'withdraw');
  return result(`Withdrew $${amount}.`, [{ k: 'cash', v: amount }]);
}
export function buyStock(state, stockId, shares) {
  if (state.ending) return fail('Your story has ended.');
  shares = Math.floor(Number(shares));
  if (!(shares > 0)) return fail('Enter at least one share.');
  const price = state.stocks.prices[stockId];
  const cost = round2(price * shares);
  if (state.cash < cost) return fail(`That costs $${cost.toFixed(2)}.`);
  addCash(state, -cost, 'stock_buy');
  state.stocks.shares[stockId] += shares;
  return result(`Bought ${shares} share${shares > 1 ? 's' : ''} of ${STOCKS[stockId].short} at $${price} ($${cost.toFixed(2)}).`, [{ k: 'cash', v: -cost }]);
}
export function sellStock(state, stockId, shares) {
  if (state.ending) return fail('Your story has ended.');
  shares = Math.floor(Number(shares));
  if (!(shares > 0)) return fail('Enter at least one share.');
  if (state.stocks.shares[stockId] < shares) return fail('You do not own that many shares.');
  const price = state.stocks.prices[stockId];
  const value = round2(price * shares);
  state.stocks.shares[stockId] -= shares;
  addCash(state, value, 'stock_sell');
  return result(`Sold ${shares} share${shares > 1 ? 's' : ''} of ${STOCKS[stockId].short} at $${price} ($${value.toFixed(2)}).`, [{ k: 'cash', v: value }]);
}

// ---------------------------------------------------------------- contraband
export function contrabandBuyPrice(state, id) {
  let mult = 1;
  if (state.flags.shadyFriend) mult = 0.9;
  // having informed on Shady outweighs a later friendly chat (story flag also sets shadyFriend)
  if (state.flags.shadyWary) mult = 1.1;
  return Math.max(1, Math.round(state.contraband.prices[id] * mult));
}
export function buyContraband(state, id, qty = 1) {
  if (state.ending) return fail('Your story has ended.');
  qty = Math.max(1, Math.floor(qty));
  const price = contrabandBuyPrice(state, id);
  const total = price * qty;
  if (state.cash < total) return fail(`That costs $${total}.`);
  spendCash(state, total, 'contraband_buy');
  addItem(state, id, qty);
  return result(`Bought ${qty} × ${CONTRABAND[id].name} at $${price} each.`, [{ k: 'cash', v: -total }]);
}
export function sellContraband(state, id, qty = 1, rate = 0.82) {
  if (state.ending) return fail('Your story has ended.');
  qty = Math.max(1, Math.floor(qty));
  if (itemCount(state, id) < qty) return fail('You do not have that many.');
  const price = Math.round(state.contraband.prices[id] * rate);
  const total = price * qty;
  removeItem(state, id, qty);
  addCash(state, total, 'contraband_sell');
  return result(`Sold ${qty} × ${CONTRABAND[id].name} at $${price} each for $${total}.`, [{ k: 'cash', v: total }]);
}

// ---------------------------------------------------------------- casino
export function slotSpin(state, bet) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  bet = Math.floor(Number(bet));
  if (![5, 25, 100].includes(bet)) return fail('Bets are $5, $25 or $100.');
  if (state.cash < bet) return fail('Not enough cash for that bet.');
  addCash(state, -bet, 'gamble');
  state.life.gambled += bet;
  advanceTime(state, 10);
  // weighted pick
  const pickSym = () => {
    let r = rnd(state);
    for (const s of SLOT_SYMBOLS) { if (r < s.weight) return s.sym; r -= s.weight; }
    return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].sym;
  };
  const reels = [pickSym(), pickSym(), pickSym()];
  const cherries = reels.filter(x => x === '🍒').length;
  let mult = 0;
  if (reels[0] === reels[1] && reels[1] === reels[2]) {
    if (reels[0] === '7') mult = 150;
    else if (reels[0] === '★') mult = 50;
    else if (reels[0] === '♦') mult = 20;
    else if (reels[0] === '🍒') mult = 8;
  } else if (cherries === 2) mult = 3;
  const payout = Math.round(bet * mult);
  if (payout > 0) {
    addCash(state, payout, 'gamble_win');
    state.life.gambledWon += payout;
    state.life.biggestWin = Math.max(state.life.biggestWin, payout - bet);
  }
  let msg = payout > 0 ? `${reels.join(' | ')} — ${mult}×! You win $${payout}!` : `${reels.join(' | ')} — nothing. The house smiles.`;
  return result(msg, [{ k: 'cash', v: payout - bet }], { reels, mult, payout, net: payout - bet });
}

export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) { total += c; if (c === 11) aces++; }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}
function drawCard(state) {
  const r = Math.floor(rnd(state) * 13);
  if (r === 0) return 11;       // Ace
  if (r >= 10) return 10;       // J Q K
  return r + 1;                 // 2..10
}
function cardName(c) { return c === 11 ? 'A' : c === 10 ? '10' : String(c); }
export function bjView(state) {
  if (!state.bj) return null;
  const b = state.bj;
  return {
    bet: b.bet, player: b.player.slice(), dealer: b.dealer.slice(), phase: b.phase, result: b.result, payout: b.payout,
    playerValue: handValue(b.player), dealerValue: handValue(b.dealer),
    hideHole: b.phase === 'player',
  };
}
function settleBj(state) {
  const b = state.bj;
  const pv = handValue(b.player);
  const dv = handValue(b.dealer);
  const playerBJ = b.player.length === 2 && pv === 21;
  const dealerBJ = b.dealer.length === 2 && dv === 21;
  let result, payout;
  if (pv > 21) { result = 'lose'; payout = 0; }
  else if (playerBJ && !dealerBJ) { result = 'blackjack'; payout = Math.round(b.bet * 2.5); }
  else if (playerBJ && dealerBJ) { result = 'push'; payout = b.bet; }
  else if (dealerBJ) { result = 'lose'; payout = 0; }
  else if (dv > 21 || pv > dv) { result = 'win'; payout = b.bet * 2; }
  else if (pv === dv) { result = 'push'; payout = b.bet; }
  else { result = 'lose'; payout = 0; }
  if (payout > 0) {
    addCash(state, payout, 'gamble_win');
    state.life.gambledWon += payout;
    state.life.biggestWin = Math.max(state.life.biggestWin, payout - b.bet);
  }
  b.result = result;
  b.payout = payout;
  b.phase = 'done';
}
export function bjDeal(state, bet) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  bet = Math.floor(Number(bet));
  if (!(bet >= 10)) return fail('Minimum bet is $10.');
  const maxBet = 500;
  if (bet > maxBet) return fail('Table maximum is $500.');
  if (state.cash < bet) return fail('Not enough cash for that bet.');
  // time first: a midnight warrant arrest (advanceTime -> arrest) must cancel the hand before any stake is taken
  advanceTime(state, 10);
  if (state.crime.inJail > 0) return { ...fail('Officer Margin collected you before the cards were dealt. No bet taken.'), changed: true }; // state moved (clock + arrest): the UI must still commit
  addCash(state, -bet, 'gamble');
  state.life.gambled += bet;
  const player = [drawCard(state), drawCard(state)];
  const dealer = [drawCard(state), drawCard(state)];
  state.bj = { bet, player, dealer, phase: 'player', result: null, payout: 0 };
  if (handValue(player) === 21 || handValue(dealer) === 21) settleBj(state);
  const v = bjView(state);
  let msg = v.result ? bjResultText(v) : `You: ${player.map(cardName).join(' ')} (${handValue(player)}) · Dealer shows ${cardName(dealer[0])}.`;
  return result(msg, [{ k: 'cash', v: -bet }], { bj: v });
}
function bjResultText(v) {
  const dealerFull = v.dealer.map(cardName).join(' ') + ` (${v.dealerValue})`;
  if (v.result === 'blackjack') return `Blackjack! ${v.player.map(cardName).join(' ')} vs dealer ${dealerFull}. You win $${v.payout} (3:2)!`;
  if (v.result === 'win') return `You win! ${v.playerValue} beats dealer ${dealerFull}. +$${v.payout - v.bet}`;
  if (v.result === 'push') return `Push. Both have ${v.playerValue}. Bet returned.`;
  return `Dealer wins with ${dealerFull} against your ${v.playerValue}. You lose $${v.bet}.`;
}
export function bjHit(state) {
  if (!state.bj || state.bj.phase !== 'player') return fail('No hand in progress.');
  state.bj.player.push(drawCard(state));
  if (handValue(state.bj.player) > 21) settleBj(state);
  const v = bjView(state);
  return result(v.result ? bjResultText(v) : `You: ${v.player.map(cardName).join(' ')} (${v.playerValue}).`, [], { bj: v });
}
export function bjStand(state) {
  if (!state.bj || state.bj.phase !== 'player') return fail('No hand in progress.');
  while (handValue(state.bj.dealer) < 17) state.bj.dealer.push(drawCard(state));
  settleBj(state);
  const v = bjView(state);
  return result(bjResultText(v), [], { bj: v });
}
export function bjClear(state) { state.bj = null; return result('Cleared.', []); }

export function raceBet(state, dogIdx, bet) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const dog = DOGS[dogIdx];
  if (!dog) return fail('No such dog.');
  bet = Math.floor(Number(bet));
  if (!(bet >= 10)) return fail('Minimum bet is $10.');
  if (bet > 500) return fail('Maximum bet is $500.');
  if (state.cash < bet) return fail('Not enough cash.');
  if (state.energy < 5) return fail('Too exhausted to cheer.');
  addCash(state, -bet, 'gamble');
  state.life.gambled += bet;
  spendTimeEnergy(state, 30, 5);
  const totalP = DOGS.reduce((a, d) => a + d.p, 0);
  let r = rnd(state) * totalP;
  let winner = 0;
  for (let i = 0; i < DOGS.length; i++) { if (r < DOGS[i].p) { winner = i; break; } r -= DOGS[i].p; }
  const won = winner === dogIdx;
  const payout = won ? Math.round(bet * dog.odds) : 0;
  if (payout > 0) {
    addCash(state, payout, 'gamble_win');
    state.life.gambledWon += payout;
    state.life.biggestWin = Math.max(state.life.biggestWin, payout - bet);
  }
  const msg = won
    ? `${dog.name} wins by a whisker! At ${dog.odds}× you collect $${payout}!`
    : `${DOGS[winner].name} takes it. ${dog.name} is still looking for the finish line. -$${bet}.`;
  return result(msg, [{ k: 'cash', v: payout - bet }], { winner, won, payout });
}

// ---------------------------------------------------------------- crime
export function crimeSuccessChance(state, crimeId) {
  const c = CRIMES[crimeId];
  let chance = 0.9;
  if (crimeId === 'pickpocket') chance = 0.72 + Math.min(0.15, state.stats.cha / 400) + Math.min(0.08, state.stats.int / 800);
  else if (crimeId === 'mug') chance = 0.85 + Math.min(0.08, state.stats.str / 600);
  else if (crimeId === 'burgle') chance = 0.85 + Math.min(0.08, state.stats.int / 700);
  else if (crimeId === 'smuggle') chance = 0.95;
  else if (crimeId === 'heist') chance = 0.45 + Math.min(0.25, state.stats.int / 300) + Math.min(0.15, state.stats.cha / 500);
  chance -= Math.max(0, state.heat - 40) * 0.002;
  return clamp(chance, c.heat >= 40 ? 0.15 : 0.3, 0.97);
}

export function crimeAvailable(state, crimeId) {
  const c = CRIMES[crimeId];
  if (!c) return { ok: false, why: 'No such crime.' };
  if (c.once && state.flags[c.once]) return { ok: false, why: 'Already done.' };
  if (crimeId === 'smuggle' && !state.quests.smuggle.unlocked) return { ok: false, why: 'Locked — do Shady\'s trial run first.' };
  if (crimeId === 'heist' && !(c.tools || []).every(t => itemCount(state, t) > 0)) {
    return { ok: false, why: 'Needs ' + c.tools.map(t => ITEMS[t].name).join(' + ') + '.' };
  }
  if (c.tool && !itemCount(state, c.tool)) return { ok: false, why: 'Needs ' + ITEMS[c.tool].name + '.' };
  return { ok: true, why: '' };
}

export function commitCrime(state, crimeId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const c = CRIMES[crimeId];
  if (!c) return fail('No such crime.');
  const av = crimeAvailable(state, crimeId);
  if (!av.ok) return fail(av.why);
  if (state.energy < c.energy) return fail('Too exhausted for crime.');
  spendTimeEnergy(state, c.time, c.energy);
  const chance = crimeSuccessChance(state, crimeId);
  const caught = rnd(state) > chance;
  if (caught) {
    state.crime.committed += 1;
    const heatBefore = state.heat;
    addHeat(state, Math.ceil(c.heat * 0.5));
    const a = arrest(state, `Caught red-handed: ${c.name.toLowerCase()}.`);
    // arrest() resets heat to an absolute 10: report the real change, not a fixed +10
    return result(`Busted! ${a.reason} Fined $${a.fine}, sentenced to ${a.sentence} day${a.sentence > 1 ? 's' : ''}.`,
      [{ k: 'heat', v: state.heat - heatBefore }], { caught: true, sentence: a.sentence, fine: a.fine, notes: a.notes });
  }
  const amount = randInt(state, c.min, c.max) + (crimeId === 'heist' ? 0 : Math.floor(state.stats.cha / 25));
  addCash(state, amount, 'crime');
  addHeat(state, c.heat);
  const kd = addKarma(state, c.karma);
  addRep(state, c.rep);
  state.crime.committed += 1;
  if (c.once) state.flags[c.once] = true;
  const notes = reactToCrime(state, -c.karma);
  const fxs = [{ k: 'cash', v: amount }, { k: 'heat', v: c.heat }, { k: 'karma', v: kd }, { k: 'rep', v: c.rep }];
  let msg = `${c.name}: clean getaway! +$${amount}, +${c.heat} heat, ${kd} Karma, ${c.rep} REP.${notes.length ? ' · ' + notes.join(' ') : ''}`;
  if (crimeId === 'heist') msg += ' The First Bank of Paperthin will never be the same.';
  return result(msg, fxs, { amount, notes });
}

export function robCrumb(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const today = dayOf(state);
  const q = state.quests.crumb;
  if (q.lastRobDay === today) return fail('You already shook down Crumb today. Even you have limits.');
  if (state.energy < 10) return fail('Too exhausted.');
  spendTimeEnergy(state, 20, 10);
  q.lastRobDay = dayOf(state); // after the clock moves: an action that crosses midnight counts for the new day
  const money = randInt(state, 10, 35);
  addCash(state, money, 'crime');
  addHeat(state, 5);
  const kd = addKarma(state, -15);
  addRep(state, -5);
  state.crime.committed += 1;
  const notes = reactToCrime(state, 15);
  return result(`You take $${money} from Crumb's cup. He sighs: "Rough day, huh." Karma ${kd}, +5 heat, -5 REP.${notes.length ? ' · ' + notes.join(' ') : ''}`,
    [{ k: 'cash', v: money }, { k: 'heat', v: 5 }, { k: 'karma', v: kd }, { k: 'rep', v: -5 }], { notes });
}

export function helpCrumb(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const q = state.quests.crumb;
  const today = dayOf(state);
  if (q.lastHelpDay === today) return fail('You already helped Crumb today. He is fine. Mostly.');
  if (state.cash < 20) return fail('You need $20 to spare.');
  spendCash(state, 20, 'charity');
  q.lastHelpDay = today;
  addKarma(state, 3);
  addRep(state, 1);
  return result('You hand Crumb $20. He tips his imaginary hat: "You\'re good people, for a stick." +3 Karma, +1 REP',
    [{ k: 'cash', v: -20 }, { k: 'karma', v: 3 }, { k: 'rep', v: 1 }]);
}

// ---------------------------------------------------------------- travel
export function travel(state, mode, toMap) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const dest = toMap || (state.map === 'paperthin' ? 'rusthaven' : 'paperthin');
  let cost, minutes;
  if (mode === 'bus') { cost = 20; minutes = 90; }
  else {
    const best = bestVehicle(state);
    if (!best) return fail('You have no vehicle to drive.');
    cost = 10; minutes = VEHICLES[best].travel;
  }
  if (state.cash < cost) return fail(`That costs $${cost}.`);
  spendCash(state, cost, 'travel');
  spendTimeEnergy(state, minutes, 3);
  state.map = dest;
  if (dest === 'rusthaven') {
    state.px = MAPS.rusthaven.spawn.x; state.py = MAPS.rusthaven.spawn.y;
  } else {
    const door = buildingDoor(BUILDING_BY_ID.depot);
    state.px = door.x; state.py = door.y + 34;
  }
  return result(`Travelled to ${MAPS[dest].name} ($${cost}, ${minutes} min).`, [{ k: 'cash', v: -cost }, { k: 'time', v: minutes }], { map: dest });
}

export function leaveTown(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.cash < 100) return fail('A one-way ticket out of town costs $100.');
  spendCash(state, 100, 'ticket');
  state.flags.leftTown = true;
  state.ending = computeEnding(state);
  return result('You buy a one-way ticket and walk to the gate...', [{ k: 'cash', v: -100 }], { ended: true, ending: state.ending });
}

// ---------------------------------------------------------------- romance
export function npcLocation(state, npcId) {
  const def = ROMANCE[npcId];
  const t = timeOfDay(state);
  for (const [from, to, b] of def.schedule) {
    if (t >= from && t < to) return b;
  }
  return null;
}
export function npcPresent(state, npcId, buildingId) {
  if (!buildingId) return false;
  const b = BUILDING_BY_ID[buildingId];
  if (!b || b.map !== state.map) return false;
  return npcLocation(state, npcId) === buildingId;
}
export function romanceReqMissing(state, npcId) {
  const req = ROMANCE[npcId].req;
  const missing = [];
  if (req.cha !== undefined && state.stats.cha < req.cha) missing.push(`Charm ${req.cha}+`);
  if (req.str !== undefined && state.stats.str < req.str) missing.push(`Strength ${req.str}+`);
  if (req.int !== undefined && state.stats.int < req.int) missing.push(`Intelligence ${req.int}+`);
  if (req.karma !== undefined && state.karma < req.karma) missing.push(`Karma ${req.karma}+`);
  if (req.karmaMax !== undefined && state.karma > req.karmaMax) missing.push(`Karma ${req.karmaMax} or less`);
  if (req.heatMax !== undefined && state.heat > req.heatMax) missing.push(`Heat ${req.heatMax} or less`);
  if (req.recordMax !== undefined && state.crime.record > req.recordMax) missing.push('No criminal record');
  if (req.netWorth !== undefined && netWorth(state) < req.netWorth) missing.push(`Net worth $${req.netWorth.toLocaleString()}+`);
  return missing;
}
export function proposeReqMissing(state, npcId) {
  const req = ROMANCE[npcId].proposeReq || {};
  const missing = [];
  if (req.karma !== undefined && state.karma < req.karma) missing.push(`Karma ${req.karma}+`);
  if (req.str !== undefined && state.stats.str < req.str) missing.push(`Strength ${req.str}+`);
  if (req.int !== undefined && state.stats.int < req.int) missing.push(`Intelligence ${req.int}+`);
  if (req.netWorth !== undefined && netWorth(state) < req.netWorth) missing.push(`Net worth $${req.netWorth.toLocaleString()}+`);
  return missing;
}
export function metNpc(state, npcId) {
  const n = state.npcs[npcId];
  if (!n.met) { n.met = true; if (n.stage === 'stranger') n.stage = 'acquaintance'; }
}

export function chatWith(state, npcId, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (!npcPresent(state, npcId, buildingId)) return fail('They are not here right now.');
  if (state.energy < 5) return fail('Too exhausted to chat.');
  const n = state.npcs[npcId];
  const today = dayOf(state);
  spendTimeEnergy(state, 30, 5);
  metNpc(state, npcId);
  n.chats += 1;
  let gain;
  if (n.lastChatDay === today) gain = 0.5;
  else gain = Math.max(1, Math.round(3.5 * (1 - n.affinity / 110) * 10) / 10);
  n.lastChatDay = dayOf(state);
  n.affinity = clamp(round2(n.affinity + gain), 0, 100);
  return result(`You chat with ${ROMANCE[npcId].name.split(' ')[0]}. Affinity +${gain}.`, [{ k: 'affinity', npc: npcId, v: gain }], { gain });
}

// ---------------------------------------------------------------- character story conversations
function storyEnsure(state) { return STORY.ensureStory(state); }

function talkPresent(state, npcId, buildingId) {
  if (ROMANCE[npcId]) return npcPresent(state, npcId, buildingId);
  if (['crumb', 'margin', 'shady'].includes(npcId)) return state.map === 'paperthin';
  return false;
}

function applyStoryFx(state, npcId, fx, ns, out) {
  if (!fx) return;
  if (fx.affinity) {
    const n = state.npcs[npcId];
    if (n) {
      const before = n.affinity;
      n.affinity = clamp(round2(n.affinity + fx.affinity), 0, 100);
      const real = round2(n.affinity - before);
      if (real) out.push({ k: 'affinity', npc: npcId, v: real });
    }
  }
  if (fx.trust) {
    const before = ns.trust;
    ns.trust = clamp(round2(ns.trust + fx.trust), 0, 100);
    const real = round2(ns.trust - before);
    if (real) out.push({ k: 'trust', npc: npcId, v: real });
  }
  if (fx.karma) {
    const real = addKarma(state, fx.karma);
    if (real) out.push({ k: 'karma', v: real });
  }
  if (fx.rep) {
    const real = addRep(state, fx.rep);
    if (real) out.push({ k: 'rep', v: real });
  }
  if (fx.stat) {
    const [stat, base] = fx.stat;
    const gain = applyStat(state, stat, base);
    if (gain) out.push({ k: 'stat', stat, v: gain });
  }
  if (fx.energy) {
    const before = state.energy;
    state.energy = clamp(round2(state.energy + fx.energy), 0, LIMITS.energyCap);
    const real = round2(state.energy - before);
    if (real) out.push({ k: 'energy', v: real });
  }
  if (fx.flag) state.flags[fx.flag] = true;
  if (fx.key) {
    if (!state.flags.keys) state.flags.keys = {};
    state.flags.keys[fx.key] = true;
    out.push({ k: 'key', key: fx.key, label: STORY.KEY_LABELS[fx.key] || fx.key });
  }
  if (fx.memory) {
    ns.memories.push(fx.memory);
    if (ns.memories.length > 12) ns.memories.shift();
  }
}

export function storyCharacterIds() { return STORY.CHARACTER_IDS.slice(); }

export function talkSummary(state, npcId) {
  if (!state || !STORY.CHARACTERS[npcId]) return null;
  const sum = STORY.talkSummary(state, npcId);
  if (!sum) return null;
  const ns = storyEnsure(state).npcs[npcId];
  return { ...sum, trust: Math.round(ns.trust || 0), affinity: state.npcs[npcId] ? Math.round(state.npcs[npcId].affinity) : 0 };
}

// Public, sanitized node for the UI and tests.
export function currentTalkNode(state, npcId) {
  const arc = STORY.CHARACTERS[npcId];
  if (!state || !arc) return null;
  const raw = STORY.rawTalkNode(state, npcId);
  if (!raw) return null;
  const sum = talkSummary(state, npcId);
  return {
    npc: npcId, name: arc.name, short: arc.short, role: arc.role, trait: arc.trait, want: arc.want, thread: arc.thread,
    kind: raw.kind, beat: raw.beat, total: raw.total, text: raw.text,
    choices: (raw.choices || []).map(c => ({ label: c.label })),
    nextDay: raw.nextDay || 0, summary: sum,
  };
}

export function talkChoose(state, npcId, choiceIndex, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const arc = STORY.CHARACTERS[npcId];
  if (!arc) return fail('Nobody to talk to.');
  if (!talkPresent(state, npcId, buildingId)) return fail('They are not here right now.');
  const raw = STORY.rawTalkNode(state, npcId);
  if (!raw) return fail('Nobody to talk to.');
  const idx = Number(choiceIndex);
  const choice = Number.isInteger(idx) ? raw.choices[idx] : null;
  if (!choice) return fail('Not an option.');
  const today = STORY.dayNumber(state);
  const ns = storyEnsure(state).npcs[npcId];
  if (!state.flags.keys) state.flags.keys = {};
  const fxOut = [];
  if (raw.kind === 'beat') {
    if (state.energy < 4) return fail('Too exhausted to talk.');
    spendTimeEnergy(state, 20, 4);
    if (ROMANCE[npcId]) metNpc(state, npcId);
    ns.beat = Math.min(arc.beats.length, ns.beat + 1);
    ns.lastBeatDay = STORY.dayNumber(state); // after spendTimeEnergy: a beat that crosses midnight counts for the new day
    ns.lastTalkDay = ns.lastBeatDay;
    ns.lastChoice = String(idx);
    applyStoryFx(state, npcId, choice.fx, ns, fxOut);
    const extras = { reply: choice.reply, choiceLabel: choice.label, kind: 'beat', beat: ns.beat, total: arc.beats.length, npc: npcId };
    const keyFx = fxOut.find(f => f.k === 'key');
    if (keyFx) { extras.key = keyFx.key; extras.keyLabel = keyFx.label; }
    return result(choice.reply, fxOut, extras);
  }
  // waiting / again / done: a free check-in, no clock or energy cost
  ns.lastTalkDay = raw.kind === 'waiting' ? ns.lastTalkDay : today;
  applyStoryFx(state, npcId, choice.fx, ns, fxOut);
  const extras = { reply: choice.reply, choiceLabel: choice.label, kind: raw.kind, beat: raw.beat, total: raw.total, npc: npcId };
  const keyFx = fxOut.find(f => f.k === 'key');
  if (keyFx) { extras.key = keyFx.key; extras.keyLabel = keyFx.label; }
  return result(choice.reply, fxOut, extras);
}

export function giveGift(state, npcId, itemId, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (!npcPresent(state, npcId, buildingId)) return fail('They are not here right now.');
  const item = ITEMS[itemId];
  if (!item || !item.tags || !item.tags.includes('gift')) return fail('That is not a gift.');
  if (!itemCount(state, itemId)) return fail('You do not have that.');
  if (itemId === 'stubby') return fail('Crumb\'s eraser is not yours to give.');
  const n = state.npcs[npcId];
  const def = ROMANCE[npcId];
  const today = dayOf(state);
  removeItem(state, itemId, 1);
  metNpc(state, npcId);
  n.gifts += 1;
  state.life.gifts += 1;
  const base = def.likes[itemId] ?? 2;
  let gain = base * (1 - n.affinity / 160);
  if (n.lastGiftDay === today) gain *= 0.4;
  gain = Math.max(1, Math.round(gain * 10) / 10);
  n.lastGiftDay = today;
  n.affinity = clamp(round2(n.affinity + gain), 0, 100);
  const liked = base >= 9;
  return result(`You give ${item.name} to ${def.name.split(' ')[0]}. ${liked ? 'They love it!' : 'They smile politely.'} Affinity +${gain}.`,
    [{ k: 'affinity', npc: npcId, v: gain }], { gain, liked });
}

function dateVenue(state, npcId, buildingId) {
  const def = ROMANCE[npcId];
  const b = BUILDING_BY_ID[buildingId];
  if (!b || b.map !== state.map) return null;
  if (!isOpen(state, b)) return null;
  const venue = def.dates.find(d => d.building === buildingId);
  if (!venue) return null;
  return venue;
}

export function askDate(state, npcId, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const def = ROMANCE[npcId];
  const n = state.npcs[npcId];
  if (!npcPresent(state, npcId, buildingId)) return fail(`${def.name} is not here right now.`);
  if (['married', 'engaged'].includes(n.stage)) return fail(`You and ${def.name.split(' ')[0]} are already past the dating stage.`);
  if (n.stage === 'stranger') return fail('Introduce yourself first — chat with them.');
  if (n.stage === 'ex' && n.affinity < 30) return fail(`${def.name.split(' ')[0]} is not eager to rekindle things. Build bridges with gifts and conversation first (affinity 30+).`);
  if (n.affinity < AFFINITY_DATE) return fail(`${def.name.split(' ')[0]} doesn't know you well enough yet. Chat and give gifts to build affinity (needs ${AFFINITY_DATE}).`);
  const missing = romanceReqMissing(state, npcId);
  if (missing.length) return fail(`${def.name.split(' ')[0]} isn't interested in dating yet. They want: ${missing.join(', ')}.`);
  const venue = dateVenue(state, npcId, buildingId);
  if (!venue) return fail(`This isn't a date spot for ${def.name.split(' ')[0]}.`);
  if (state.energy < 15) return fail('Too exhausted for a date.');
  if (state.cash < venue.cost) return fail(`A ${venue.name} costs $${venue.cost}.`);
  if (venue.cost > 0) spendCash(state, venue.cost, 'date');
  spendTimeEnergy(state, venue.time, 15);
  const gainRaw = (venue.gain + Math.min(6, state.stats.cha * 0.06)) * (1 - n.affinity / 130);
  const gain = Math.max(2, Math.round(gainRaw * 10) / 10);
  n.affinity = clamp(round2(n.affinity + gain), 0, 100);
  n.dates += 1;
  state.life.dates += 1;
  const wasEx = n.stage === 'ex';
  const wasAcquaintance = n.stage === 'acquaintance';
  if (wasAcquaintance || wasEx) n.stage = 'dating';
  let msg = `${venue.name} with ${def.name.split(' ')[0]}! ${wasAcquaintance ? 'You are now officially dating. ' : wasEx ? 'You talked it out — you are dating again! ' : ''}Affinity +${gain}.`;
  if (n.stage === 'dating' && n.affinity >= AFFINITY_PARTNER) msg += ' Ask them to be your partner!';
  const fxs = [{ k: 'affinity', npc: npcId, v: gain }];
  if (venue.cost > 0) fxs.push({ k: 'cash', v: -venue.cost });
  return result(msg, fxs, { gain, venue: venue.name });
}

export function askPartner(state, npcId, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const def = ROMANCE[npcId];
  const n = state.npcs[npcId];
  if (!npcPresent(state, npcId, buildingId)) return fail(`${def.name} is not here right now.`);
  if (n.stage !== 'dating') return fail(n.stage === 'acquaintance' ? 'Go on a date first.' : `You and ${def.name.split(' ')[0]} are not dating.`);
  if (n.affinity < AFFINITY_PARTNER) return fail(`${def.name.split(' ')[0]} isn't ready yet. Affinity ${Math.floor(n.affinity)}/${AFFINITY_PARTNER}.`);
  n.stage = 'partner';
  n.affinity = clamp(round2(n.affinity + 5), 0, 100);
  const notes = [];
  // other flames find out
  for (const other of ROMANCE_IDS) {
    if (other === npcId) continue;
    const o = state.npcs[other];
    if (['dating', 'partner', 'engaged', 'married'].includes(o.stage)) {
      o.affinity = clamp(round2(o.affinity - 30), 0, 100);
      const br = checkBreakup(state, other);
      if (br) notes.push(br);
      else notes.push(`${ROMANCE[other].name.split(' ')[0]} found out about ${def.name.split(' ')[0]}. Affinity -30.`);
    }
  }
  return result(`You and ${def.name.split(' ')[0]} are officially a couple! Affinity +5.${notes.length ? ' · ' + notes.join(' ') : ''}`,
    [{ k: 'affinity', npc: npcId, v: 5 }], { notes });
}

export function propose(state, npcId, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const def = ROMANCE[npcId];
  const n = state.npcs[npcId];
  if (!npcPresent(state, npcId, buildingId)) return fail(`${def.name} is not here right now.`);
  if (n.stage !== 'partner') return fail('You need to be a couple first (ask them to be your partner).');
  if (n.affinity < AFFINITY_PROPOSE) return fail(`${def.name.split(' ')[0]} isn't ready for that question. Affinity ${Math.floor(n.affinity)}/${AFFINITY_PROPOSE}.`);
  if (!itemCount(state, 'ring')) return fail('You need a Diamond Ring (Quickpawn Pawn Shop sells them).');
  const missing = proposeReqMissing(state, npcId);
  if (missing.length) return fail(`${def.name.split(' ')[0]} says "not yet". They need: ${missing.join(', ')}.`);
  removeItem(state, 'ring', 1);
  n.stage = 'engaged';
  n.affinity = clamp(round2(n.affinity + 6), 0, 100);
  return result(`${def.name.split(' ')[0]} said YES! You are engaged. Plan the wedding from Home ($${WEDDING_COST}).`,
    [{ k: 'affinity', npc: npcId, v: 6 }], { engaged: true });
}

export function engagedNpc(state) {
  return ROMANCE_IDS.find(id => state.npcs[id].stage === 'engaged') || null;
}

export function holdWedding(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const id = engagedNpc(state);
  if (!id) return fail('You are not engaged to anyone.');
  if (state.cash < WEDDING_COST) return fail(`A wedding costs $${WEDDING_COST}.`);
  if (state.energy < 10) return fail('Too exhausted for your own wedding.');
  spendCash(state, WEDDING_COST, 'wedding');
  spendTimeEnergy(state, 240, 10);
  const n = state.npcs[id];
  // marrying someone new ends the earlier marriage, so exactly one NPC is ever 'married'
  const prev = state.spouse && state.spouse !== id ? state.spouse : null;
  if (prev) state.npcs[prev].stage = 'ex';
  n.stage = 'married';
  n.affinity = clamp(round2(n.affinity + 10), 0, 100);
  state.spouse = id;
  addRep(state, 3);
  state.life.questsDone += 1;
  return result(`You married ${ROMANCE[id].name}! It was beautiful, brief, and only one stick figure fainted.${prev ? ` ${ROMANCE[prev].name} is now your ex-spouse.` : ''} +10 affinity, +3 REP.`,
    [{ k: 'cash', v: -WEDDING_COST }, { k: 'affinity', npc: id, v: 10 }, { k: 'rep', v: 3 }], { married: id });
}

// ---------------------------------------------------------------- quests
export function crumbAction(state, action) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const q = state.quests.crumb;
  if (action === 'accept') {
    if (q.stage !== 'none') return fail('You already talked to Crumb about Stubby.');
    q.stage = 'active';
    return result('Crumb tells you about Stubby, his lucky eraser, pawned at Quickpawn long ago. Buy it back for him ($150) — or don\'t. Quest started: "Stubby".');
  }
  if (action === 'return') {
    if (q.stage !== 'have' || !itemCount(state, 'stubby')) return fail('You do not have Stubby.');
    removeItem(state, 'stubby', 1);
    q.stage = 'done';
    state.life.questsDone += 1;
    const kd = addKarma(state, 10);
    addRep(state, 5);
    const gain = applyStat(state, 'cha', 7);
    return result(`Crumb hugs you. "Stubby! My luck is back!" He rubs the eraser on your head and gives you a pep talk. Karma +10, REP +5, CHA +${gain}.`,
      [{ k: 'karma', v: kd }, { k: 'rep', v: 5 }, ...statFx('cha', gain)]);
  }
  if (action === 'sell') {
    if (q.stage !== 'have' || !itemCount(state, 'stubby')) return fail('You do not have Stubby.');
    removeItem(state, 'stubby', 1);
    q.stage = 'sold';
    addCash(state, 100, 'quest');
    const kd = addKarma(state, -10);
    addRep(state, -3);
    return result('You pawn Crumb\'s eraser for $100. He watches you from across the street. Karma -10, REP -3.',
      [{ k: 'cash', v: 100 }, { k: 'karma', v: kd }, { k: 'rep', v: -3 }]);
  }
  return fail('Nothing happens.');
}

export function copAction(state, action) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (action === 'service') {
    if (state.energy < 30) return fail('Too exhausted for community service.');
    spendTimeEnergy(state, 240, 30);
    state.life.communityService += 1;
    const hd = addHeat(state, -25);
    const kd = addKarma(state, 3);
    addRep(state, 1);
    // Vex thinks community service is uncool
    let note = '';
    const vex = state.npcs.vex;
    if (['dating', 'partner', 'engaged', 'married'].includes(vex.stage)) {
      vex.affinity = clamp(round2(vex.affinity - (ROMANCE.vex.react.communityService || 0)), 0, 100);
      const br = checkBreakup(state, 'vex');
      note = br ? ' · ' + br : ` · Vex thinks you're a narc now. (Affinity -${ROMANCE.vex.react.communityService})`;
    }
    return result(`You pick up litter in a high-vis vest. Heat ${hd}, Karma +${kd}, REP +1.${note}`,
      [{ k: 'heat', v: hd }, { k: 'karma', v: kd }, { k: 'rep', v: 1 }]);
  }
  if (action === 'surrender') {
    if (state.heat < 25) return fail('You are not hot enough to turn yourself in. Officer Margin shrugs.');
    const c = state.crime;
    const sentence = Math.min(8, 1 + Math.floor(state.heat / 40) + (c.record >= 3 ? 2 : 0));
    const fine = Math.min(state.cash, Math.round(40 + state.cash * 0.08));
    if (fine > 0) addCash(state, -fine, 'fine');
    c.record += 1; c.arrests += 1; c.inJail = sentence; c.jailFlags = {};
    state.heat = 10; state.bj = null; state.pendingEvent = null;
    const notes = reactToArrest(state);
    return result(`You turn yourself in. Fine $${fine}, ${sentence} day${sentence > 1 ? 's' : ''} in jail.${notes.length ? ' · ' + notes.join(' ') : ''}`,
      [{ k: 'cash', v: -fine }], { jailed: true, sentence });
  }
  if (action === 'bribe') {
    if (state.cash < 300) return fail('Officer Margin\'s "consulting fee" is $300.');
    spendCash(state, 300, 'bribe');
    const kd = addKarma(state, -2);
    if (rnd(state) < 0.75) {
      const hd = addHeat(state, -20);
      return result(`Officer Margin pockets the $300 and "loses" some paperwork. Heat ${hd}, Karma ${kd}.`,
        [{ k: 'cash', v: -300 }, { k: 'heat', v: hd }, { k: 'karma', v: kd }]);
    }
    addHeat(state, 15);
    const a = arrest(state, 'Attempted bribery of a police officer.');
    return result(`Officer Margin handcuffs you mid-bribe: "Now I\'m insulted." Fined $${a.fine}, ${a.sentence} days.`,
      [{ k: 'cash', v: -300 }], { jailed: true, sentence: a.sentence });
  }
  if (action === 'acceptSting') {
    if (state.quests.sting.stage !== 'none') return fail('You are already involved in that business.');
    if (state.crime.record > 0) return fail('Officer Margin: "Sorry, I can\'t put a wire on someone with a record."');
    if (state.karma < 20 || state.rep < 20) return fail('Officer Margin needs someone with Karma 20+ and REP 20+ to wear a wire.');
    state.quests.sting.stage = 'active';
    return result('Officer Margin clips a wire to your shirt: "Go buy something from Shady and get him talking. We\'ll do the rest." Quest started: "The Sting".');
  }
  return fail('Nothing happens.');
}

export function goodBehaviourBond(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const pts = Math.min(20, Math.floor(state.heat));
  if (pts <= 0) return fail('The desk sergeant glances at your clean sheet and waves you off: "Nothing to bond, friend."');
  const cost = pts * 15;
  if (state.cash < cost) return fail(`A good-behaviour bond costs $15 per point of Heat — $${cost} to shave ${pts}.`);
  if (state.energy < 5) return fail('Too exhausted for paperwork.');
  spendCash(state, cost, 'bond');
  spendTimeEnergy(state, 30, 5);
  const hd = addHeat(state, -pts);
  return result(`You sign a good-behaviour bond at the front desk. The sergeant stamps it without looking up: Heat ${hd}. Cost $${cost}.`,
    [{ k: 'cash', v: -cost }, { k: 'heat', v: hd }]);
}

export function doSting(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.quests.sting.stage !== 'active') return fail('No sting in progress.');
  if (state.energy < 10) return fail('Too exhausted.');
  spendTimeEnergy(state, 60, 10);
  state.quests.sting.stage = 'done';
  state.life.questsDone += 1;
  state.flags.shadyWary = true;
  addCash(state, 800, 'quest');
  const kd = addKarma(state, 5);
  addRep(state, 8);
  return result('You get Shady on tape boasting about "the good stuff". Officer Margin raids the alley. Shady is back out by dinner, but wary of you. Reward: $800, Karma +5, REP +8.',
    [{ k: 'cash', v: 800 }, { k: 'karma', v: kd }, { k: 'rep', v: 8 }]);
}
export function tipOffShady(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.quests.sting.stage !== 'active') return fail('No sting in progress.');
  spendTimeEnergy(state, 30, 5);
  state.quests.sting.stage = 'tipped';
  state.flags.shadyFriend = true;
  addCash(state, 500, 'crime');
  addHeat(state, 8);
  const kd = addKarma(state, -8);
  addRep(state, -2);
  state.crime.committed += 1;
  const notes = reactToCrime(state, 8);
  return result(`You warn Shady. He slips you $500 and "misplaces" the wire. +8 heat, Karma ${kd}, -2 REP.${notes.length ? ' · ' + notes.join(' ') : ''}`,
    [{ k: 'cash', v: 500 }, { k: 'heat', v: 8 }, { k: 'karma', v: kd }, { k: 'rep', v: -2 }], { notes });
}

export function takeTrialCrate(state) {
  if (state.ending) return fail('Your story has ended.');
  const q = state.quests.smuggle;
  if (q.unlocked) return fail('You already proved yourself to Shady.');
  if (q.stage !== 'none') return fail(q.stage === 'carrying' ? 'You are already carrying the crate. Deliver it at The Grind (Rusthaven).' : 'Talk to Shady.');
  if (state.energy < 5) return fail('Too exhausted.');
  spendTimeEnergy(state, 20, 5);
  q.stage = 'carrying';
  addHeat(state, 8);
  return result('Shady hands you a crate marked "DEFINITELY NOT A SMUGGLED CRATE". Deliver it to the pit boss at The Grind in Rusthaven. +8 heat.',
    [{ k: 'heat', v: 8 }]);
}

export function deliverCrate(state) {
  if (state.ending) return fail('Your story has ended.');
  const q = state.quests.smuggle;
  if (q.stage !== 'carrying') return fail('You have nothing to deliver.');
  if (state.energy < 15) return fail('Too exhausted.');
  spendTimeEnergy(state, 60, 15);
  q.stage = 'done';
  q.unlocked = true;
  state.life.questsDone += 1;
  addCash(state, 400, 'quest');
  addHeat(state, 6);
  const kd = addKarma(state, -4);
  addRep(state, -1);
  state.crime.committed += 1;
  const notes = reactToCrime(state, 4);
  return result(`The pit boss grunts, takes the crate, and hands you $400. Shady will remember this: smuggling runs are now open at his alley. +6 heat, Karma ${kd}, -1 REP.${notes.length ? ' · ' + notes.join(' ') : ''}`,
    [{ k: 'cash', v: 400 }, { k: 'heat', v: 6 }, { k: 'karma', v: kd }, { k: 'rep', v: -1 }], { notes });
}

export function chadTalk(state, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (buildingId !== 'office') return fail('Chad Stapler works at Birocorp Tower.');
  if (state.energy < 5) return fail('Too tired to trade barbs.');
  const q = state.quests.chad;
  const today = dayOf(state);
  if (q.lastChatDay === today) return fail('You already argued with Chad today. He needs time to recover.');
  spendTimeEnergy(state, 30, 5);
  q.lastChatDay = dayOf(state);
  q.chats += 1;
  const gain = applyStat(state, 'cha', 2.0);
  let msg = `You trade barbs with Chad Stapler ("Nice tie, did you draw it yourself?"). +${gain} CHA.`;
  if (q.stage === 'none' && q.chats >= 2 && state.jobs.office.employed && state.jobs.office.level >= 1) {
    q.stage = 'open';
    msg += ' Chad smirks: "Bet my quarterly numbers beat yours. Duel?" (Use "Outdo Chad\'s numbers" in the office menu.)';
  }
  return result(msg, statFx('cha', gain));
}
export function chadDuel(state, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  const q = state.quests.chad;
  if (q.stage !== 'open') return fail('Chad is not challenging you right now.');
  if (state.energy < 20) return fail('Too exhausted to out-account a rival.');
  spendTimeEnergy(state, 120, 20);
  if (state.stats.int >= 35) {
    q.stage = 'won';
    state.life.questsDone += 1;
    addCash(state, 1000, 'bonus');
    addRep(state, 8);
    return result('You bury Chad in spreadsheets. He concedes graciously, which is the worst thing he has ever done. Bonus $1,000, REP +8.',
      [{ k: 'cash', v: 1000 }, { k: 'rep', v: 8 }]);
  }
  q.stage = 'lost';
  addRep(state, -2);
  return result('Chad\'s numbers are bigger. He puts it on the noticeboard. REP -2.', [{ k: 'rep', v: -2 }]);
}

export function gusTalk(state, buildingId) {
  if (state.ending) return fail('Your story has ended.');
  if (buildingId !== 'office') return fail('Gus works the night shift at Birocorp Tower.');
  if (state.quests.gus.done) return fail('Gus just nods at you, mop in hand. Good guy.');
  const q = state.quests.gus;
  const today = dayOf(state);
  if (q.lastChatDay === today) return fail('You already had coffee with Gus today.');
  spendTimeEnergy(state, 30, 5);
  q.lastChatDay = dayOf(state);
  q.chats += 1;
  if (q.chats >= 3) {
    q.done = true;
    state.life.questsDone += 1;
    addCash(state, 250, 'bonus_gus');
    addRep(state, 2);
    return result('Gus the janitor grins: "You\'re alright. Found this in the copy room years ago." He hands you a dusty envelope with $250 in it. +2 REP.',
      [{ k: 'cash', v: 250 }, { k: 'rep', v: 2 }]);
  }
  return result(`You chat with Gus the janitor about mops and management (${q.chats}/3). He seems to like you.`);
}

export function officeInvestigate(state) {
  if (state.ending) return fail('Your story has ended.');
  if (!state.jobs.office.employed || state.jobs.office.level < 2) return fail('You need to be Department Head or higher to notice the missing invoices.');
  if (state.quests.ledger.stage !== 'none') return fail('You have already dealt with the ledger.');
  if (state.energy < 10) return fail('Too exhausted.');
  spendTimeEnergy(state, 60, 10);
  state.quests.ledger.stage = 'open';
  return result('You find a second set of ledgers: someone is skimming. It goes all the way up. Report it to the board, or take the hush money?');
}
export function officeLedgerChoice(state, choice) {
  if (state.ending) return fail('Your story has ended.');
  if (state.quests.ledger.stage !== 'open') return fail('Nothing to decide.');
  if (choice === 'report') {
    state.quests.ledger.stage = 'reported';
    state.life.questsDone += 1;
    addRep(state, 8);
    addKarma(state, 8);
    state.jobs.office.shiftsAtLevel += 1;
    return result('You hand the ledger to the board. An executive "resigns to spend more time with family". You get credit and a shift toward promotion. REP +8, Karma +8.',
      [{ k: 'rep', v: 8 }, { k: 'karma', v: 8 }]);
  }
  if (choice === 'cover') {
    state.quests.ledger.stage = 'covered';
    state.life.questsDone += 1;
    addCash(state, 4000, 'bribe');
    addHeat(state, 8);
    const kd = addKarma(state, -10);
    state.crime.committed += 1;
    const notes = reactToCrime(state, 10);
    return result(`You take the envelope. $4,000, and a little heat from the auditors. Karma ${kd}, +8 heat.${notes.length ? ' · ' + notes.join(' ') : ''}`,
      [{ k: 'cash', v: 4000 }, { k: 'heat', v: 8 }, { k: 'karma', v: kd }], { notes });
  }
  return fail('Unknown choice.');
}

// ---------------------------------------------------------------- politics & city hall
export function missingForOffice(state, office) {
  const req = office.req;
  const missing = [];
  if (req.rep !== undefined && state.rep < req.rep) missing.push(`REP ${req.rep}+ (you have ${Math.floor(state.rep)})`);
  if (req.karma !== undefined && state.karma < req.karma) missing.push(`Karma ${req.karma}+ (you have ${Math.floor(state.karma)})`);
  if (req.cha !== undefined && state.stats.cha < req.cha) missing.push(`Charm ${req.cha}+ (you have ${Math.floor(state.stats.cha)})`);
  if (req.int !== undefined && state.stats.int < req.int) missing.push(`Intelligence ${req.int}+ (you have ${Math.floor(state.stats.int)})`);
  if (req.str !== undefined && state.stats.str < req.str) missing.push(`Strength ${req.str}+ (you have ${Math.floor(state.stats.str)})`);
  if (req.heat !== undefined && state.heat > req.heat) missing.push(`Heat ${req.heat} or less (you have ${Math.floor(state.heat)})`);
  if (req.record !== undefined && state.crime.record > req.record) missing.push('No criminal record');
  if (req.funds !== undefined && state.cash < req.funds) missing.push(`$${req.funds.toLocaleString()} campaign funds (you have $${Math.floor(state.cash).toLocaleString()})`);
  return missing;
}
export function nextOffice(state) {
  return POLITICS[politicsIndex(state) + 1] || null;
}
export function runForOffice(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const next = nextOffice(state);
  if (!next) return fail('You already hold the highest office. Nothing left to run for.');
  const missing = missingForOffice(state, next);
  if (missing.length) return fail(`You are not ready to run for ${next.title}. You need: ${missing.join(', ')}.`);
  spendCash(state, next.req.funds, 'campaign');
  state.politics = next.id;
  addRep(state, 3);
  let msg = `You won! You are now ${next.title}. Daily stipend: $${next.stipend}.`;
  if (next.id === 'president') msg += ' You have reached the highest office in the land — retire at Home to see your ending.';
  return result(msg, [{ k: 'cash', v: -next.req.funds }, { k: 'rep', v: 3 }], { office: next.id });
}

export function giveSpeech(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.energy < 20) return fail('Too exhausted to orate.');
  spendTimeEnergy(state, 120, 20);
  state.life.speeches += 1;
  const gainCha = applyStat(state, 'cha', 1.8);
  const repGain = Math.max(0.4, 3.0 * (1 - state.rep / 100));
  const rd = addRep(state, repGain);
  let msg = `You give a rousing speech about "the paper of tomorrow". +${gainCha} CHA, +${rd} REP.`;
  return result(msg, [...statFx('cha', gainCha), { k: 'rep', v: rd }]);
}

export function donateCharity(state, amount) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  amount = Math.floor(Number(amount));
  if (![100, 500, 1000].includes(amount)) return fail('Donations come in $100, $500 or $1,000.');
  if (state.cash < amount) return fail('You cannot afford that donation.');
  spendCash(state, amount, 'charity');
  state.life.donations += amount;
  const kd = addKarma(state, amount / 25);
  const rd = addRep(state, amount / 100);
  let note = '';
  const vex = state.npcs.vex;
  if (['dating', 'partner', 'engaged', 'married'].includes(vex.stage)) {
    vex.affinity = clamp(round2(vex.affinity - (ROMANCE.vex.react.charity || 0)), 0, 100);
    note = ' ' + (checkBreakup(state, 'vex') || 'Vex rolls her eyes at your charity.');
  }
  return result(`You donate $${amount} to the Paperthin Orphanage for Folded Children. Karma +${kd}, REP +${rd}.${note}`,
    [{ k: 'cash', v: -amount }, { k: 'karma', v: kd }, { k: 'rep', v: rd }]);
}

// ---------------------------------------------------------------- Whisperwood (the forest across the river)
export function forestForage(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const today = dayOf(state);
  if (state.life.forageDay === today) return fail('You have already picked the berry patch clean today. It will grow back by tomorrow.');
  if (state.energy < 10) return fail('Too exhausted to push through the brambles.');
  spendTimeEnergy(state, 30, 10);
  const pay = randInt(state, 8, 22);
  addCash(state, pay, 'forage');
  state.life.forageDay = dayOf(state);
  state.life.forageCount = (state.life.forageCount || 0) + 1;
  return result(`You pick a punnet of wild berries and sell them to the lodge kitchen. +$${pay}.`,
    [{ k: 'cash', v: pay }, { k: 'time', v: 30 }, { k: 'energy', v: -10 }]);
}

export function forestFish(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const today = dayOf(state);
  if (state.life.fishDay === today) return fail('The fish have stopped biting for you today. Come back tomorrow.');
  if (state.energy < 12) return fail('Too exhausted to hold a rod steady.');
  spendTimeEnergy(state, 60, 12);
  state.life.fishDay = dayOf(state);
  state.life.fishCount = (state.life.fishCount || 0) + 1;
  if (rnd(state) < 0.22) {
    return result('You reel in… an old boot. A nice boot, but not a paying boot.',
      [{ k: 'time', v: 60 }, { k: 'energy', v: -12 }]);
  }
  const pay = randInt(state, 12, 34);
  addCash(state, pay, 'fishing');
  return result(`A fat silver perch! You sell it to the lodge kitchen for $${pay}.`,
    [{ k: 'cash', v: pay }, { k: 'time', v: 60 }, { k: 'energy', v: -12 }]);
}

export function restAtFire(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const today = dayOf(state);
  if (state.life.fireRestDay === today) return fail('You have already had your fireside sit today.');
  advanceTime(state, 30);
  const before = state.energy;
  state.energy = Math.min(LIMITS.energyCap, Math.round((state.energy + 20) * 100) / 100);
  const gained = round2(state.energy - before);
  state.life.fireRestDay = dayOf(state);
  state.life.campfires = (state.life.campfires || 0) + 1;
  return result(`You sit by the campfire, watching sparks climb into the pines. +${gained} energy.`,
    gained > 0 ? [{ k: 'energy', v: gained }, { k: 'time', v: 30 }] : [{ k: 'time', v: 30 }]);
}

export function lodgeCocoa(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.energy >= LIMITS.energyCap) return fail('You are already wide awake and full of beans.');
  if (!spendCash(state, 6, 'cocoa')) return fail('Hot cocoa costs $6.');
  spendTimeEnergy(state, 15, 0);
  const before = state.energy;
  state.energy = Math.min(LIMITS.energyCap, Math.round((state.energy + 10) * 100) / 100);
  const gained = round2(state.energy - before);
  state.life.lodgeCocoas = (state.life.lodgeCocoas || 0) + 1;
  return result(`You wrap your hands around a mug of lodge cocoa. +${gained} energy.`,
    [{ k: 'cash', v: -6 }, { k: 'energy', v: gained }, { k: 'time', v: 15 }]);
}

// ---------------------------------------------------------------- home actions
export function nap(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const today = dayOf(state);
  if (state.life.lastNapDay === today) return fail('You already napped today. One nap a day keeps the doctor confused.');
  spendTimeEnergy(state, 60, 0);
  state.life.lastNapDay = dayOf(state);
  const bonus = state.furniture.tv ? 25 : 20;
  state.energy = Math.min(LIMITS.energyCap, state.energy + bonus);
  return result(`You nap on the sofa. +${bonus} energy.`, [{ k: 'energy', v: bonus }]);
}
export function watchTv(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  spendTimeEnergy(state, 60, 0);
  const bonus = state.furniture.tv ? 12 : 5;
  state.energy = Math.min(LIMITS.energyCap, state.energy + bonus);
  let msg = state.furniture.tv ? 'You binge a show about stick figures with feelings. +12 energy.' : 'You stare at the wall, which is like TV but cheaper. +5 energy.';
  const fxs = [{ k: 'energy', v: bonus }];
  if (state.furniture.tv && rnd(state) < 0.25) {
    const gain = applyStat(state, 'cha', 1.2);
    if (gain > 0) { msg += ` You learn a new expression. +${gain} CHA.`; fxs.push(...statFx('cha', gain)); }
  }
  return result(msg, fxs);
}
export function layLow(state) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  if (state.heat <= 0) return fail('You are already cooler than a cucumber. No heat to lose.');
  if (state.energy < 5) return fail('Too exhausted.');
  spendTimeEnergy(state, 60, 5);
  const hd = addHeat(state, -12);
  return result(`You lay low, curtains drawn, hood up. Heat ${hd}.`, [{ k: 'heat', v: hd }]);
}
// Hit by a car (called by the browser's traffic simulation). Being clipped hurts: energy, a
// little loose change, and five minutes spent picking yourself up off the asphalt.
export function hitByCar(state, speed = 80) {
  if (state.ending) return fail('Your story has ended.');
  if (state.crime.inJail > 0) return fail('You are in jail.');
  const sp = clamp(Number(speed) || 0, 0, 200);
  const dmg = Math.round(clamp(8 + sp * 0.09, 8, 26));
  state.energy = round2(Math.max(0, state.energy - dmg));
  const lost = state.cash > 0 ? Math.min(Math.floor(state.cash), Math.max(1, Math.round(state.cash * 0.04))) : 0;
  if (lost > 0) spendCash(state, lost, 'carHit');
  state.life.carHits = (state.life.carHits || 0) + 1;
  advanceTime(state, 5);
  const fxs = [{ k: 'time', v: 5 }]; // a duration, like the other actions (sleep/jail report the new clock)
  if (lost > 0) fxs.push({ k: 'cash', v: -lost });
  const msg = `🚗 Hit by a car! −${dmg} energy${lost ? `, −$${lost} in loose change` : ''}. Drivers brake for people ahead, but not when you leap into the lane.`;
  return result(msg, fxs, { hit: true, dmg, lost, speed: Math.round(sp) });
}
export function retire(state) {
  if (state.ending) return fail('Your story has ended.');
  state.ending = computeEnding(state);
  return result('Your story is complete.', [], { ended: true, ending: state.ending });
}

// ---------------------------------------------------------------- random events
const EVENTS = {
  found_wallet: {
    title: 'A Wallet on the Pavement',
    text: 'You nearly step on a fat leather wallet outside your building. It is stuffed with cash and a photo of a very grumpy cat.',
    options: [
      { label: 'Return it to the owner', run(s) {
        addKarma(s, 6); addRep(s, 3); addCash(s, 20, 'gift');
        return 'The owner is a retired teacher who gives you $20 and a lecture about honesty. Karma +6, REP +3, +$20.';
      } },
      { label: 'Keep the cash', run(s) {
        const m = randInt(s, 40, 140); addCash(s, m, 'gift'); addKarma(s, -5);
        return `You pocket $${m} and toss the wallet. The cat photo haunts you slightly. Karma -5.`;
      } },
    ],
  },
  charity_stand: {
    title: 'Cookie Scouts',
    text: 'A tiny stick-scout with enormous eyes asks if you want to support "the annual glue-stick drive".',
    options: [
      { label: 'Donate $25', run(s) {
        if (!spendCash(s, 25, 'charity')) return 'You check your pockets: not even $25. The scout pats your arm kindly.';
        addKarma(s, 4); addRep(s, 1);
        return 'You donate $25 and get a sticker that says "NICE". Karma +4, REP +1.';
      } },
      { label: 'Buy a box of cookies ($10)', run(s) {
        if (!spendCash(s, 10, 'shopping')) return 'You cannot even afford cookies. Rough.';
        addItem(s, 'chocolate', 1);
        return 'You buy a box of cookies (chocolate box added to your bag).';
      } },
      { label: 'Walk on by', run() { return 'You walk on by. The scout sighs the sigh of a future politician.'; } },
    ],
  },
  old_friend: {
    title: 'An Old Classmate',
    text: 'A former classmate you barely remember waves a bar coupon at you: "First round\'s on me, second\'s on you!"',
    options: [
      { label: 'Go for a drink ($25)', run(s) {
        if (s.cash < 25) return 'You are too broke to take them up on it, so you invent an urgent appointment.';
        spendCash(s, 25, 'nightlife'); advanceTime(s, 60); addKarma(s, 0);
        const gain = applyStat(s, 'cha', 3.0);
        s.energy = Math.max(0, s.energy - 10);
        return `You swap stories for an hour. Turns out they know everyone. +${gain} CHA.`;
      } },
      { label: 'Decline politely', run() { return 'You decline. They understand. Probably.'; } },
    ],
  },
  stray_dog: {
    title: 'A Scruffy Stick-Dog',
    text: 'A scruffy little stick-dog with one ear and zero shame follows you all the way home.',
    options: [
      { label: 'Adopt the dog', run(s) {
        s.flags.dog = true; addKarma(s, 4); addRep(s, 1);
        return 'You name the dog "Doodle". It sleeps on your feet. Life is warmer. Karma +4, REP +1.';
      } },
      { label: 'Shoo it away', run(s) { addKarma(s, -2); return 'You shoo it away. It watches you from the corner. Karma -2.'; } },
    ],
  },
  pickpocket_attempt: {
    title: 'Light Fingers',
    text: 'Someone bumps into you outside your building — and you feel a hand slip toward your wallet!',
    options: [
      { label: 'Grab their wrist', run(s) {
        const good = s.stats.str >= 20 || rnd(s) < 0.5;
        if (good) { addRep(s, 1); return 'You catch the pickpocket\'s wrist. They flee into the crowd. REP +1.'; }
        const m = Math.min(s.cash, randInt(s, 40, 90)); if (m > 0) addCash(s, -m, 'mugged');
        return `They are quick. You lose $${m} before you even finish flinching.`;
      } },
      { label: 'Just hand it over', run(s) {
        const m = Math.min(s.cash, randInt(s, 25, 60)); if (m > 0) addCash(s, -m, 'mugged');
        return `You hand over $${m} to make them go away. Not worth the paperwork.`;
      } },
    ],
  },
  lottery_news: {
    title: 'Rollover Jackpot!',
    text: 'The radio says nobody won the Smudge Lotto and the jackpot is "obscene". The queue at Smudge Mart is out the door.',
    options: [
      { label: 'Buy a ticket ($10)', run(s) {
        if (s.cash < 10) return 'You cannot even afford a ticket. You listen to other people\'s dreams instead.';
        spendCash(s, 10, 'shopping'); addItem(s, 'lottery', 1);
        return 'You buy a lottery ticket (use it from your bag to scratch it).';
      } },
      { label: 'Ignore it', run() { return 'Somebody has to lose. You keep your tenner.'; } },
    ],
  },
  mysterious_envelope: {
    title: 'A Mysterious Envelope',
    text: 'A plain envelope has been slipped under your door: $400 in cash and a typed note — "We may call in a favour."',
    options: [
      { label: 'Take the money', run(s) {
        addCash(s, 400, 'gift'); s.flags.favourOwed = true;
        return 'You take the $400. The note goes in the bin. Probably fine.';
      } },
      { label: 'Burn it', run(s) { addKarma(s, 2); addRep(s, 1); return 'You burn the envelope. Whoever "we" are, they get the message. Karma +2, REP +1.'; } },
    ],
  },
  street_musician: {
    title: 'Kazoo Virtuoso',
    text: 'A busker is absolutely shredding a kazoo outside your building. A small crowd is spellbound.',
    options: [
      { label: 'Tip $10', run(s) {
        if (!spendCash(s, 10, 'charity')) return 'You have no cash to tip. You nod along instead.';
        addKarma(s, 2); addRep(s, 1);
        return 'The kazoo player plays a special note just for you. Karma +2, REP +1.';
      } },
      { label: 'Dance for a bit', run(s) {
        advanceTime(s, 60); s.energy = Math.max(0, s.energy - 5);
        const gain = applyStat(s, 'cha', 2.0);
        addRep(s, 1);
        return `You bust a move. The crowd loves it. +${gain} CHA, REP +1.`;
      } },
    ],
  },
  newspaper_profile: {
    title: 'Slow News Day',
    text: 'A reporter from the Paperthin Daily Blot wants a quote for a piece on "local personalities".',
    options: [
      { label: 'Give the interview', run(s) {
        advanceTime(s, 30);
        const rd = addRep(s, 4);
        const gain = applyStat(s, 'cha', 1.5);
        return `Your quote makes page two: "You miss every shot you don't take." +${rd} REP, +${gain} CHA.`;
      } },
      { label: 'No comment', run() { return 'You give the reporter nothing. Mysterious.'; } },
    ],
  },
  gym_bro: {
    title: 'Gym Bro Bearing Gifts',
    text: 'A walking bicep in a tank top offers you a "completely legal sample" from an unmarked tub.',
    options: [
      { label: 'Take the sample', run(s) {
        const gain = applyStat(s, 'str', 12);
        if (rnd(s) < 0.25) { s.energy = Math.max(0, s.energy - 20); return `You feel enormous! +${gain} STR. Then your kidneys write a complaint letter. -20 energy.`; }
        return `You feel enormous! +${gain} STR.`;
      } },
      { label: 'Pass', run() { return 'You pass. He flexes at you as a parting gift.'; } },
    ],
  },
  shady_offer: {
    title: 'A Whisper in the Alley',
    text: 'A twitchy man in a hood recognises you from the papers and whispers: "You look like someone who knows how to keep quiet."',
    options: [
      { label: 'Hear him out', run(s) {
        advanceTime(s, 30);
        addRep(s, 1);
        return 'He tells you Shady\'s Alley moves "special stock" after noon. Good to know. REP +1 with the wrong crowd.';
      } },
      { label: 'Walk away', run(s) { addKarma(s, 1); return 'You walk away. Your halo shines a little brighter. Karma +1.'; } },
    ],
  },
  investor_tip: {
    title: 'A Hot Stock Tip',
    text: 'A stranger in a suspiciously nice suit leans in: "INKX is about to pop. Tomorrow. Don\'t tell anyone."',
    options: [
      { label: 'Remember the tip', run(s) {
        s.flags.tipInkx = true;
        return 'You make a mental note: INKX. Tomorrow. (INKX will jump at the next market open.)';
      } },
      { label: 'Ignore the suit', run() { return 'You ignore him. Never trust a suit with no creases.'; } },
    ],
  },
};

export function pickEvent(state) {
  const weights = [];
  for (const id of Object.keys(EVENTS)) {
    if (state.flags.eventSeen[id]) continue;
    if (id === 'mysterious_envelope' && state.rep < 25) continue;
    if (id === 'newspaper_profile' && state.rep < 45) continue;
    if (id === 'pickpocket_attempt' && state.cash < 150) continue;
    if (id === 'shady_offer' && state.heat < 20 && state.crime.record < 1) continue;
    weights.push(id);
  }
  if (!weights.length) return null;
  return pick(state, weights);
}
export function getPendingEvent(state) {
  if (!state.pendingEvent) return null;
  const ev = EVENTS[state.pendingEvent];
  if (!ev) return null;
  return { id: state.pendingEvent, title: ev.title, text: ev.text, options: ev.options.map(o => ({ label: o.label })) };
}
export function applyEventChoice(state, index) {
  if (!state.pendingEvent) return fail('No event pending.');
  const ev = EVENTS[state.pendingEvent];
  const opt = ev && ev.options[index];
  if (!opt) return fail('Not an option.');
  const id = state.pendingEvent;
  state.pendingEvent = null;
  state.flags.eventSeen[id] = true;
  state.eventLog.push(id);
  const msg = opt.run(state);
  return result(msg, []);
}
// helper for tests/UI: resolve pending event by option index if any
export function eventSeenCount(state) { return state.eventLog.length; }

// ---------------------------------------------------------------- misc getters
export function buildingHoursToday(state, buildingId) {
  return isOpen(state, buildingId);
}
export function canRetire(state) { return !state.ending; }
export function currentEnding(state) {
  if (!state.ending) return null;
  return endingById(state.ending);
}
export function allBuildingIds() { return BUILDINGS.map(b => b.id); }
export function vehicleIds() { return VEHICLE_IDS; }
