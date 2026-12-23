// Walk-around building interiors. Pure data + layout/logic (no DOM), shared by render.js,
// main.js and the Node tests. Each building has a room you can walk around, a counter that opens
// its usual services panel, and side rooms that unlock through progress, money, reputation,
// story or keys. Your home is generated from the property you own and the furniture you bought.
import { BUILDING_BY_ID, ITEMS } from './data.js';
import { netWorth, styleScore } from './wealth.js';

const DEFAULT_W = 1000, DEFAULT_H = 640, WALL = 36;

const flagsOf = (s) => (s && s.flags) || {};
const keysOf = (s) => flagsOf(s).keys || {};
const aff = (s, id) => (s.npcs && s.npcs[id] && s.npcs[id].affinity) || 0;
const stage = (s, id) => (s.npcs && s.npcs[id] && s.npcs[id].stage) || 'stranger';
const anyEmployed = (s) => !!(s.jobs && Object.values(s.jobs).some(j => j && j.employed));
const furnCount = (s) => Object.keys(s.furniture || {}).filter(k => s.furniture[k]).length;
const vehicleCount = (s) => ((s.vehicles || []).length + ((s.hotVehicles || []).length));
const owned = (s) => [...(s.vehicles || []), ...(s.hotVehicles || [])];

// A lock requirement, tagged by what kind of progress opens it (shown in tests and tooltips).
function req(kind, need, check) { return { reqKind: kind, need, check }; }
const OPEN = null;

function makeRoom(spec, state) {
  const r = { ...spec };
  if (!spec.req) { r.locked = false; r.need = null; r.reqKind = 'open'; }
  else {
    let ok = false;
    try { ok = !!spec.req.check(state); } catch (e) { ok = false; }
    r.locked = !ok;
    r.need = ok ? null : spec.req.need;
    r.reqKind = spec.req.reqKind;
  }
  delete r.req;
  return r;
}

// ------------------------------------------------------------------ home
export function homeTier(state) {
  if (state.properties && state.properties.castle) return 'castle';
  if (state.properties && state.properties.mansion) return 'mansion';
  return 'box';
}

function homeLayout(tier) {
  if (tier === 'castle') {
    return {
      w: 1360, h: 800,
      rooms: [
        { id: 'hall', name: 'Great Hall', x: 36, y: 36, w: 644, h: 728, main: true, req: OPEN },
        { id: 'kitchen', name: 'Banquet Kitchen', x: 680, y: 36, w: 644, h: 194, req: OPEN },
        { id: 'study', name: 'Scriptorium', x: 680, y: 230, w: 320, h: 534,
          req: req('progress', 'Buy a bookshelf or reach INT 25', s => !!s.furniture.bookshelf || s.stats.int >= 25) },
        { id: 'music', name: 'Music Room', x: 1000, y: 230, w: 324, h: 260,
          req: req('money', 'Buy a Grand Piano (or reach Style 35)', s => !!s.furniture.piano || styleScore(s) >= 35) },
        { id: 'bath', name: 'Treasury Bath', x: 1000, y: 490, w: 324, h: 274,
          req: req('money', 'Buy the Art Collection or Solid Gold Toilet', s => !!s.furniture.goldtoilet || !!s.furniture.art || styleScore(s) >= 70) },
      ],
    };
  }
  if (tier === 'mansion') {
    return {
      w: 1284, h: 724,
      rooms: [
        { id: 'hall', name: 'Grand Hall', x: 36, y: 36, w: 604, h: 652, main: true, req: OPEN },
        { id: 'kitchen', name: 'Kitchen', x: 640, y: 36, w: 608, h: 204, req: OPEN },
        { id: 'study', name: 'Study', x: 640, y: 240, w: 320, h: 448,
          req: req('progress', 'Buy a bookshelf or reach INT 20', s => !!s.furniture.bookshelf || s.stats.int >= 20) },
        { id: 'music', name: 'Music Room', x: 960, y: 240, w: 288, h: 220,
          req: req('money', 'Buy a Grand Piano (or reach Style 30)', s => !!s.furniture.piano || styleScore(s) >= 30) },
        { id: 'bath', name: 'Spa Bath', x: 960, y: 460, w: 288, h: 228,
          req: req('money', 'Buy the Hot Tub or Solid Gold Toilet', s => !!s.furniture.hottub || !!s.furniture.goldtoilet || styleScore(s) >= 60) },
      ],
    };
  }
  return {
    w: 960, h: 600,
    rooms: [
      { id: 'living', name: 'Living Room', x: 36, y: 36, w: 564, h: 528, main: true, req: OPEN },
      { id: 'kitchen', name: 'Kitchen Nook', x: 600, y: 36, w: 324, h: 160,
        req: req('progress', 'Work one shift — or bring home Penny\'s recipe', s => (s.life && s.life.shifts >= 1) || anyEmployed(s) || flagsOf(s).pennyRecipe) },
      { id: 'study', name: 'Study Corner', x: 600, y: 196, w: 324, h: 190,
        req: req('money', 'Buy a bookshelf or reach INT 20', s => !!s.furniture.bookshelf || s.stats.int >= 20) },
      { id: 'balcony', name: 'Balcony', x: 600, y: 386, w: 324, h: 178,
        req: req('keys', 'Find the spare home key (or REP 25 / buy the Hot Tub)', s => s.rep >= 25 || !!s.furniture.hottub || !!keysOf(s).homeKey) },
    ],
  };
}

function addObj(objects, room, id, kind, fx, fy, w, h, label, act, extra = {}) {
  const cx = room.x + room.w * fx, cy = room.y + room.h * fy;
  objects.push({
    id, kind, room: room.id, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h,
    cx: Math.round(cx), cy: Math.round(cy), label, act, ...extra,
  });
}

function homeInterior(state) {
  const tier = homeTier(state);
  const lay = homeLayout(tier);
  const rooms = lay.rooms.map(r => makeRoom(r, state));
  const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
  const main = rooms.find(r => r.main);
  const objects = [];
  // exit door on the bottom wall of the main hall
  const ex = main.x + Math.round(main.w / 2), ey = main.y + main.h - 18;
  objects.push({ id: 'exit', kind: 'exit', room: main.id, x: ex - 58, y: ey - 16, w: 116, h: 32, cx: ex, cy: ey, label: 'Leave the house', act: { type: 'exit' }, solid: false });
  // the bed is always home
  addObj(objects, main, 'bed', 'bed', 0.24, 0.32, 122, 78, 'Bed — sleep, nap or watch TV', { type: 'panel', buildingId: 'home' }, { solid: true });
  // intrinsic room furniture
  if (byId.kitchen) addObj(objects, byId.kitchen, 'kitchenette', 'kitchen', 0.5, 0.62, 150, 52, 'Kitchen Nook — make a coffee', { type: 'flavor', text: tier === 'box' ? 'A kettle, two mismatched mugs, and a fridge that hums show tunes.' : 'A marble island, a coffee machine with opinions, and a fruit bowl nobody eats.' }, { solid: true });
  if (byId.study) addObj(objects, byId.study, 'study-desk', 'desk', 0.5, 0.68, 130, 50, 'Study desk — read a leaflet', { type: 'flavor', text: 'A neat desk. A leaflet reads: "Smudge Park: Now 12% more ducks."' }, { solid: true });
  if (byId.balcony) addObj(objects, byId.balcony, 'balcony-chair', 'chair', 0.32, 0.62, 54, 44, 'Balcony chair — take a breath', { type: 'flavor', text: 'Maple Row shuffles by below. Somewhere a car brakes for somebody. Life goes on.' }, { solid: false });
  if (byId.music) addObj(objects, byId.music, 'music-stand', 'plant', 0.18, 0.5, 40, 48, 'A quietly waiting music stand', { type: 'flavor', text: 'An empty music stand, eager for a piano.' }, { solid: false });

  // furniture the player has actually bought — placed in its room (visible once that room is unlocked)
  const F = state.furniture || {};
  const f = (item) => !!F[item];
  const furn = (item, roomId, kind, fx, fy, w, h, label, act, extra = {}) => {
    const room = byId[roomId]; if (!room) return;
    const it = ITEMS[item];
    addObj(objects, room, 'furn-' + item, kind, fx, fy, w, h, label || (it.name + ' — inspect'),
      act || { type: 'flavor', text: it.desc }, { item, solid: true, ...extra });
  };
  if (f('rug')) furn('rug', main.id, 'rug', 0.5, 0.62, 190, 110, 'Fancy Rug — inspect', null, { solid: false });
  if (f('tv')) furn('tv', main.id, 'tv', 0.68, 0.22, 112, 66, 'Big Flat TV — home menu', { type: 'panel', buildingId: 'home' });
  if (f('beanbag')) furn('beanbag', main.id, 'beanbag', 0.72, 0.4, 70, 52, 'Bean Bag Chair — inspect', null, { solid: false });
  if (f('homegym')) furn('homegym', main.id, 'homegym', 0.3, 0.12, 126, 58, 'Home Gym — home menu', { type: 'panel', buildingId: 'home' });
  if (f('bookshelf')) furn('bookshelf', 'study', 'bookshelf', 0.5, 0.28, 128, 48, 'Mahogany Bookshelf — inspect');
  if (f('piano')) furn('piano', 'music', 'piano', 0.55, 0.58, 140, 86, 'Grand Piano — play a little', { type: 'flavor', text: 'You play three notes. They sound expensive. Somewhere, a neighbour applauds.' });
  if (f('art')) {
    const roomId = byId.music ? 'music' : main.id;
    const fx = roomId === 'music' ? 0.22 : 0.52; const fy = roomId === 'music' ? 0.35 : 0.12;
    furn('art', roomId, 'art', fx, fy, 78, 62, 'Art Collection — admire', null, { solid: false });
  }
  if (f('hottub')) { const roomId = byId.balcony ? 'balcony' : 'bath'; furn('hottub', roomId, 'hottub', byId.balcony ? 0.62 : 0.72, byId.balcony ? 0.55 : 0.62, 130, 84, 'Hot Tub — soak it in', { type: 'flavor', text: 'Steam curls up. The water is exactly the right temperature. You feel your energy cap rise.' }); }
  if (f('goldtoilet')) furn('goldtoilet', 'bath', 'goldtoilet', 0.32, 0.55, 58, 72, 'Solid Gold Toilet — inspect', { type: 'flavor', text: 'It gleams. It is, without question, a toilet made of gold. Style +50.' });
  return {
    buildingId: 'home', name: tier === 'castle' ? 'Castle Inkheart' : tier === 'mansion' ? 'Lakeside Mansion' : 'Home Sweet Box',
    tier, kind: 'apartment', theme: tier === 'box' ? 'home' : tier === 'mansion' ? 'mansion' : 'castle',
    w: lay.w, h: lay.h, wall: WALL, rooms,
    objects,
    spawn: { x: main.x + Math.round(main.w / 2), y: main.y + main.h - 100 },
  };
}

// ------------------------------------------------------------------ other buildings
// Main room is always open; side rooms unlock through progress, money, reputation, story or keys.
const BUILDING_SPECS = {
  mart: {
    main: 'Shop Floor', counter: 'Visit the checkout counter',
    rooms: [
      { id: 'stockroom', name: 'Stockroom', req: req('progress', 'Reach CHA 15 or REP 12', s => s.stats.cha >= 15 || s.rep >= 12),
        flavor: "A crate of misprinted cereal: SMILE-O'S — NOW WITH LESS SMILE.", landmark: 'crate' },
    ],
  },
  gym: {
    main: 'Weights Floor', counter: 'Talk to Big Mo at the desk',
    rooms: [
      { id: 'cardio', name: 'Cardio Loft', req: req('progress', 'Reach STR 25', s => s.stats.str >= 25),
        flavor: 'Three treadmills, all set to uphill. A poster: "YOUR LEGS CALLED. THEY WANT A WORD."', landmark: 'weights' },
      { id: 'sauna', name: 'Sauna', req: req('progress', 'Reach STR 50 or REP 30', s => s.stats.str >= 50 || s.rep >= 30),
        flavor: 'Warm cedar, a bucket of water, and a towel that has seen things.', landmark: 'bench' },
    ],
  },
  furniture: {
    main: 'Showroom', counter: 'Browse Sofas & Such',
    rooms: [
      { id: 'warehouse', name: 'Warehouse', req: req('money', 'Own any furniture piece (or a mansion)', s => furnCount(s) >= 1 || (s.properties && (s.properties.mansion || s.properties.castle))),
        flavor: 'Sofas in plastic wrap stacked to the ceiling. You hear a faint creak of possibilities.', landmark: 'couch' },
      { id: 'design', name: 'Design Studio', req: req('reputation', 'Reach REP 25 or own a mansion', s => s.rep >= 25 || (s.properties && (s.properties.mansion || s.properties.castle))),
        flavor: 'Fabric swatches pinned to a board under "POSSIBLE FUTURES".', landmark: 'desk' },
    ],
  },
  uni: {
    main: 'Lecture Hall', counter: 'Talk to the department office',
    rooms: [
      { id: 'rarebooks', name: 'Rare Books Room', req: req('progress', 'Reach INT 30, befriend Dr. Folio, or earn her trust', s => s.stats.int >= 30 || aff(s, 'ada') >= 25 || flagsOf(s).adaTrust),
        flavor: 'A glass case holds the town\'s founding document: a napkin with "PAPERTHIN?" written on it.', landmark: 'bookshelf' },
      { id: 'debate', name: 'Debate Chamber', req: req('reputation', 'Reach REP 20 or CHA 30', s => s.rep >= 20 || s.stats.cha >= 30),
        flavor: 'A lectern, a stopwatch, and a chalkboard reading "PRO: EVERYTHING. CON: ALSO EVERYTHING."', landmark: 'podium' },
    ],
  },
  cityhall: {
    main: 'Public Lobby', counter: 'Visit the city clerk',
    rooms: [
      { id: 'council', name: 'Council Chamber', req: req('reputation', 'Reach REP 35 or hold any office', s => s.rep >= 35 || !!s.politics),
        flavor: 'Rows of wooden benches. A plaque: "THE MOTION WAS TABLED. IT IS STILL TABLED."', landmark: 'podium' },
      { id: 'mayor', name: "Mayor's Office", req: req('story', 'Hold public office or reach REP 60', s => !!s.politics || s.rep >= 60),
        flavor: 'The desk is enormous. The chair is taller than you. A hidden drawer is already open and empty.', landmark: 'desk' },
    ],
  },
  bank: {
    main: 'Banking Hall', counter: 'Talk to the teller',
    rooms: [
      { id: 'vault', name: 'Vault', req: req('money', 'Hold $5,000 in the bank or $15,000 net worth', s => s.bank >= 5000 || netWorth(s) >= 15000),
        flavor: 'Steel drawers stretch into the cool dark. One is labelled "FUTURE YOU — DO NOT SPEND".', landmark: 'safe' },
      { id: 'manager', name: "Manager's Office", req: req('reputation', 'Hold $1,000 in the bank or reach REP 25', s => s.bank >= 1000 || s.rep >= 25),
        flavor: 'A nameplate with three names crossed out. The bottom one is still wet ink.', landmark: 'desk' },
    ],
  },
  police: {
    main: 'Front Desk', counter: 'Talk to the desk sergeant',
    rooms: [
      { id: 'bullpen', name: 'Bullpen', req: req('reputation', 'Reach REP 20, or earn the station\'s trust (bond/service)', s => s.rep >= 20 || flagsOf(s).policeTrust || (s.life && s.life.communityService >= 1)),
        flavor: 'A corkboard of unsolved mysteries (mostly missing office mugs). Somebody\'s lunch is labelled DO NOT TOUCH — SGT.', landmark: 'desk' },
      { id: 'evidence', name: 'Evidence Locker', req: req('keys', 'Find the station key (or finish the Shady sting / REP 45)', s => (s.quests && s.quests.sting && s.quests.sting.stage === 'done') || s.rep >= 45 || !!keysOf(s).policeKey),
        flavor: 'Boxes of evidence, each tagged. One bag contains a single noodle and a note: "do not ask".', landmark: 'crate' },
    ],
  },
  office: {
    main: 'Lobby', counter: 'Talk to the reception desk',
    rooms: [
      { id: 'cubicles', name: 'Cubicle Floor', req: req('progress', 'Get a job at Birocorp Tower', s => !!(s.jobs && s.jobs.office && s.jobs.office.employed)),
        flavor: 'Identical desks as far as the eye can see. Somebody has taped a picture of a beach to a monitor.', landmark: 'desk' },
      { id: 'executive', name: 'Executive Suite', req: req('progress', 'Reach Department Head (level 2) or REP 40', s => !!(s.jobs && s.jobs.office && s.jobs.office.level >= 2) || s.rep >= 40),
        flavor: 'Thick carpet, a glass desk, and a window tall enough to look down on the whole town.', landmark: 'desk' },
    ],
  },
  burger: {
    main: 'Dining Area', counter: 'Order or work at the counter',
    rooms: [
      { id: 'kitchen', name: 'Kitchen', req: req('progress', 'Get hired at Burger Blot or reach CHA 20', s => !!(s.jobs && s.jobs.food && s.jobs.food.employed) || s.stats.cha >= 20),
        flavor: 'The fryer hisses. The grill has attained sentience and wants a raise.', landmark: 'kitchen' },
      { id: 'freezer', name: 'Walk-in Freezer', req: req('progress', 'Reach Shift Manager (level 2) or CHA 35', s => !!(s.jobs && s.jobs.food && s.jobs.food.level >= 2) || s.stats.cha >= 35),
        flavor: 'Stacked boxes of patties and a lonely ice-cream cake that says "SORRY FOR YOUR LOSS".', landmark: 'crate' },
    ],
  },
  bar: {
    main: 'Bar Floor', counter: 'Go to the bar',
    rooms: [
      { id: 'backstage', name: 'Backstage', req: req('story', 'Befriend Vex (affinity 25), earn her trust, or reach CHA 25', s => aff(s, 'vex') >= 25 || flagsOf(s).vexTrust || s.stats.cha >= 25),
        flavor: 'A battered bass case, set lists, and a velvet curtain held together by safety pins.', landmark: 'stage' },
      { id: 'cellar', name: 'Cellar', req: req('story', 'Become Vex\'s partner or reach REP 30', s => ['partner', 'engaged', 'married'].includes(stage(s, 'vex')) || s.rep >= 30),
        flavor: 'Barrels, a dusty bottle marked "OPEN WHEN MARRIED", and one chair that is clearly Vex\'s.', landmark: 'keg' },
    ],
  },
  casino: {
    main: 'Casino Floor', counter: 'Go to the cage',
    rooms: [
      { id: 'highroller', name: 'High Roller Lounge', req: req('money', '$25,000 net worth or Bianca affinity 20', s => netWorth(s) >= 25000 || aff(s, 'bianca') >= 20),
        flavor: 'Velvet ropes, champagne flutes, and a roulette wheel that looks away when you step in.', landmark: 'cards' },
      { id: 'backoffice', name: 'Counting Room', req: req('keys', 'Find the manager\'s key (or reach REP 40)', s => s.rep >= 40 || !!keysOf(s).casinoKey),
        flavor: 'Counting machines whir. A whiteboard lists "HOUSE EDGE" with a smiley face.', landmark: 'safe' },
    ],
  },
  cars: {
    main: 'Showroom', counter: 'Talk to the salesperson',
    rooms: [
      { id: 'service', name: 'Service Bay', req: req('money', 'Own any vehicle or hold $5,000', s => vehicleCount(s) > 0 || s.cash >= 5000),
        flavor: 'A half-rebuilt engine sits on blocks. A sign: "IT\'S SUPPOSED TO SOUND LIKE THAT."', landmark: 'car' },
      { id: 'paint', name: 'Paint Booth', req: req('story', 'Steal a car or own a Muscle Car', s => (s.life && s.life.carsStolen >= 1) || owned(s).includes('muscle')),
        flavor: 'Rows of spray cans in colours that don\'t exist on the lot. Cherry red glows under the lamp.', landmark: 'car' },
    ],
  },
  build: {
    main: 'Site Office', counter: 'Talk to the site foreman',
    rooms: [
      { id: 'yard', name: 'Materials Yard', req: req('progress', 'Get hired at Bulldog Builders', s => !!(s.jobs && s.jobs.build && s.jobs.build.employed)),
        flavor: 'Bricks, pipes, scaffolding and a wheelbarrow with one wobbly wheel that everybody loves anyway.', landmark: 'crate' },
      { id: 'cabin', name: "Foreman's Cabin", req: req('progress', 'Reach Crane Operator (level 2) or STR 35', s => !!(s.jobs && s.jobs.build && s.jobs.build.level >= 2) || s.stats.str >= 35),
        flavor: 'A kettle, a hard hat on a hook, and a calendar with every Friday circled twice.', landmark: 'desk' },
    ],
  },
  depot: {
    main: 'Ticket Hall', counter: 'Visit the ticket window',
    rooms: [
      { id: 'platform', name: 'Platform', req: req('money', 'Own any vehicle', s => vehicleCount(s) > 0),
        flavor: 'A bus idles outside, wheezing. Somebody has drawn a smiley on the timetable.', landmark: 'bench' },
      { id: 'lostfound', name: 'Lost & Found', req: req('story', 'Earn REP 15 or Shady\'s friendship', s => s.rep >= 15 || flagsOf(s).shadyFriend || !!keysOf(s).alleyKey),
        flavor: 'One umbrella, three gloves, a trophy for "Most Improved Bus", and a box labelled EVIDENCE (probably).', landmark: 'crate' },
    ],
  },
  pawn: {
    main: 'Shop Floor', counter: 'Talk to the pawnbroker',
    rooms: [
      { id: 'backroom', name: 'Back Room', req: req('progress', 'Own a Lockpick Set or reach CHA 25', s => (s.inventory && (s.inventory.lockpick || 0) > 0) || s.stats.cha >= 25),
        flavor: 'Shelves of other people\'s yesterdays. A trombone looks at you with quiet dignity.', landmark: 'shelf' },
      { id: 'strongbox', name: 'Strongbox Nook', req: req('story', 'Be Shady\'s friend or commit 3 crimes', s => flagsOf(s).shadyFriend || (s.crime && s.crime.committed >= 3)),
        flavor: 'A small steel box, open and empty except for a note: "IOU — Shady".', landmark: 'safe' },
    ],
  },
  shady: {
    main: 'Alley', counter: 'Talk to Shady',
    rooms: [
      { id: 'loading', name: 'Loading Dock', req: req('keys', 'Find the alley key (or befriend Shady / commit 2 crimes)', s => flagsOf(s).shadyFriend || (s.crime && s.crime.committed >= 2) || !!keysOf(s).alleyKey),
        flavor: 'Crates stacked in the dark. One is labelled "DEFINITELY NOT CONTRABAND (PROBABLY)".', landmark: 'crate' },
      { id: 'office', name: "Shady's Back Office", req: req('story', 'Become a trusted associate (Shady friend + 5 crimes) or 3 crimes with the alley key', s => (flagsOf(s).shadyFriend && s.crime && s.crime.committed >= 5) || (!!keysOf(s).alleyKey && s.crime && s.crime.committed >= 3)),
        flavor: 'A desk made of a door on two filing cabinets. A ledger lists everyone in town, with notes.', landmark: 'desk' },
    ],
  },
  fightpit: {
    main: 'Pit Floor', counter: 'Talk to the pit boss',
    rooms: [
      { id: 'fighters', name: "Fighters' Room", req: req('progress', 'Win a pit fight or reach STR 30', s => (s.life && s.life.pitWins >= 1) || s.stats.str >= 30),
        flavor: 'Wrapped hands, taped ribs, and a chalkboard of grudges with today\'s date on it.', landmark: 'bench' },
      { id: 'champions', name: "Champions' Wall", req: req('progress', 'Become pit champion or reach STR 50', s => (s.life && s.life.pitChampion) || s.stats.str >= 50),
        flavor: 'A wall of smudged handprints and one photo of a very tired-looking champion: you, maybe someday.', landmark: 'trophy' },
    ],
  },
  letwig: {
    main: 'Dining Room', counter: 'Talk to the maître d\'',
    rooms: [
      { id: 'kitchen', name: "Chef's Kitchen", req: req('reputation', 'Reach REP 20 or $10,000 net worth', s => s.rep >= 20 || netWorth(s) >= 10000),
        flavor: 'A sauce is being reduced with great ceremony. The chef nods once. You have been blessed.', landmark: 'kitchen' },
      { id: 'cellar', name: 'Wine Cellar', req: req('reputation', 'Reach REP 45 or be Bianca\'s partner', s => s.rep >= 45 || ['partner', 'engaged', 'married'].includes(stage(s, 'bianca'))),
        flavor: 'Rows of dusty bottles. One shelf is labelled "FOR PEOPLE WE LIKE". It has two bottles left.', landmark: 'keg' },
    ],
  },
  estates: {
    main: 'Reception', counter: 'Talk to the estate agent',
    rooms: [
      { id: 'viewing', name: 'Private Viewing Room', req: req('money', '$30,000 net worth or Bianca affinity 20', s => netWorth(s) >= 30000 || aff(s, 'bianca') >= 20),
        flavor: 'A scale model of a mansion with tiny stick figures and a tiny chandelier. You want it.', landmark: 'couch' },
      { id: 'library', name: 'Old Library', req: req('money', 'Own a mansion or castle, or reach REP 40', s => (s.properties && (s.properties.mansion || s.properties.castle)) || s.rep >= 40),
        flavor: 'First editions behind glass. A globe with a tiny flag planted on Paperthin.', landmark: 'bookshelf' },
    ],
  },
  downs: {
    main: 'Paddock', counter: 'Talk to the track announcer',
    rooms: [
      { id: 'clubhouse', name: 'Clubhouse', req: req('reputation', 'Reach REP 15 or take in the stray dog', s => s.rep >= 15 || !!flagsOf(s).dog),
        flavor: 'Trophies, racing vests in tiny sizes, and a jar of dog biscuits with a note: "FOR GOOD DOGS ONLY".', landmark: 'trophy' },
      { id: 'kennels', name: 'Kennels', req: req('story', 'Reach REP 35 or earn the stray dog\'s trust', s => s.rep >= 35 || !!flagsOf(s).dog),
        flavor: 'Four warm baskets and four pairs of deep brown eyes. One dog thumps its tail twice.', landmark: 'dogbed' },
    ],
  },
  lodge: {
    main: 'Hearth Room', counter: 'Talk to the lodge keeper',
    rooms: [
      { id: 'lounge', name: 'Reading Lounge', req: req('progress', 'Rest at the campfire once or reach INT 20', s => (s.life && (s.life.campfires >= 1 || s.life.fireRestDay >= 0)) || s.stats.int >= 20),
        flavor: 'Mismatched armchairs face a stone fireplace. A paperback has been left open, face-down, as a bookmark for the next traveller.', landmark: 'couch' },
      { id: 'trailroom', name: 'Trail Room', req: req('progress', 'Forage or fish once, or reach REP 15', s => (s.life && ((s.life.forageCount || 0) + (s.life.fishCount || 0) >= 1)) || s.rep >= 15),
        flavor: 'Hand-drawn maps of every trail and lake in Whisperwood, pinned with bright pins. A note: "Please do not feed the fish your sandwiches."', landmark: 'desk' },
    ],
  },
};

const DECOR_BY_KIND = {
  store: [['shelf', 0.14, 0.36, 110, 46], ['shelf', 0.14, 0.62, 110, 46], ['shelf', 0.86, 0.4, 96, 46], ['plant', 0.84, 0.84, 38, 44]],
  gym: [['weights', 0.15, 0.45, 100, 40], ['weights', 0.15, 0.7, 100, 40], ['punchbag', 0.85, 0.42, 34, 72]],
  furniture: [['couch', 0.16, 0.5, 130, 58], ['lamp', 0.86, 0.37, 34, 60], ['chair', 0.4, 0.78, 50, 46]],
  uni: [['bookshelf', 0.13, 0.34, 96, 44], ['bookshelf', 0.13, 0.62, 96, 44], ['podium', 0.74, 0.35, 70, 50]],
  cityhall: [['podium', 0.2, 0.52, 78, 54], ['bench', 0.46, 0.8, 110, 34], ['plant', 0.88, 0.36, 38, 46]],
  bank: [['teller', 0.16, 0.42, 110, 46], ['bench', 0.44, 0.8, 110, 34], ['plant', 0.88, 0.4, 38, 46]],
  police: [['board', 0.15, 0.36, 96, 48], ['bench', 0.44, 0.82, 110, 34], ['bars', 0.86, 0.62, 86, 60]],
  office: [['desk', 0.15, 0.42, 100, 46], ['copier', 0.85, 0.42, 64, 50], ['plant', 0.85, 0.8, 38, 44]],
  food: [['table', 0.15, 0.48, 86, 50], ['table', 0.15, 0.72, 86, 50], ['menu', 0.86, 0.35, 84, 42], ['plant', 0.86, 0.8, 36, 44]],
  bar: [['pool', 0.14, 0.5, 120, 58], ['jukebox', 0.87, 0.4, 48, 60], ['keg', 0.86, 0.78, 44, 42]],
  casino: [['slot', 0.12, 0.4, 46, 54], ['slot', 0.12, 0.62, 46, 54], ['slot', 0.12, 0.84, 46, 54], ['cards', 0.82, 0.47, 96, 58]],
  cars: [['car', 0.18, 0.56, 150, 62], ['sign', 0.82, 0.35, 80, 40], ['plant', 0.86, 0.82, 36, 44]],
  build: [['crate', 0.14, 0.46, 56, 46], ['crate', 0.14, 0.72, 56, 46], ['ladder', 0.86, 0.44, 42, 70]],
  depot: [['bench', 0.15, 0.52, 100, 34], ['bench', 0.15, 0.76, 100, 34], ['board', 0.85, 0.38, 96, 48]],
  pawn: [['shelf', 0.13, 0.4, 100, 44], ['shelf', 0.13, 0.66, 100, 44], ['case', 0.84, 0.46, 80, 44]],
  shady: [['crate', 0.14, 0.46, 56, 46], ['crate', 0.15, 0.74, 62, 48], ['cat', 0.84, 0.76, 32, 28]],
  fightpit: [['bench', 0.14, 0.52, 100, 34], ['weights', 0.14, 0.76, 90, 38], ['ropes', 0.84, 0.5, 90, 58]],
  letwig: [['table', 0.14, 0.46, 86, 50], ['table', 0.14, 0.72, 86, 50], ['piano', 0.84, 0.45, 86, 58]],
  estates: [['couch', 0.14, 0.52, 120, 56], ['plant', 0.84, 0.4, 38, 46], ['art', 0.84, 0.7, 68, 52]],
  downs: [['bench', 0.14, 0.5, 96, 34], ['dogbed', 0.82, 0.66, 62, 34], ['trophy', 0.84, 0.36, 44, 46]],
  lodge: [['fireplace', 0.14, 0.45, 108, 60], ['couch', 0.4, 0.77, 124, 54], ['lamp', 0.86, 0.38, 34, 60], ['art', 0.86, 0.72, 68, 52]],
  apartment: [['plant', 0.86, 0.42, 36, 44]],
};

const ROOM_DECOR = {
  crate: 'crate', weights: 'weights', bench: 'bench', couch: 'couch', desk: 'desk', bookshelf: 'bookshelf',
  podium: 'podium', safe: 'safe', stage: 'stage', keg: 'keg', cards: 'cards', car: 'car', kitchen: 'kitchen',
  shelf: 'shelf', barn: 'bench', trophy: 'trophy', dogbed: 'dogbed',
};

function otherInterior(state, b) {
  const spec = BUILDING_SPECS[b.id] || { main: b.name, counter: `Browse ${b.name}`, rooms: [] };
  const W = DEFAULT_W, H = DEFAULT_H;
  const main = { id: 'main', name: spec.main, x: WALL, y: WALL, w: 604, h: H - WALL * 2, main: true, locked: false, need: null, reqKind: 'open' };
  const rooms = [main];
  const sideSpecs = spec.rooms || [];
  const sideX = 640, sideW = W - WALL - sideX;
  if (sideSpecs.length === 1) {
    rooms.push(makeRoom({ ...sideSpecs[0], x: sideX, y: WALL, w: sideW, h: H - WALL * 2 }, state));
  } else if (sideSpecs.length >= 2) {
    const gap = 4, topH = Math.round((H - WALL * 2 - gap) / 2);
    rooms.push(makeRoom({ ...sideSpecs[0], x: sideX, y: WALL, w: sideW, h: topH }, state));
    rooms.push(makeRoom({ ...sideSpecs[1], x: sideX, y: WALL + topH + gap, w: sideW, h: H - WALL * 2 - topH - gap }, state));
  }
  const objects = [];
  // exit on the bottom wall of the main room
  const ex = main.x + Math.round(main.w / 2), ey = main.y + main.h - 16;
  objects.push({ id: 'exit', kind: 'exit', room: main.id, x: ex - 58, y: ey - 16, w: 116, h: 32, cx: ex, cy: ey, label: `Leave ${b.name}`, act: { type: 'exit' }, solid: false });
  // service counter / focal point
  const kind = b.kind || 'store';
  const counterKind = {
    store: 'counter', food: 'counter', bar: 'bar', gym: 'desk', uni: 'desk', office: 'desk', build: 'desk',
    bank: 'teller', casino: 'cage', pawn: 'counter', cars: 'desk', furniture: 'desk', cityhall: 'desk',
    police: 'desk', depot: 'counter', shady: 'counter', fightpit: 'desk', letwig: 'desk', estates: 'desk', downs: 'desk',
    lodge: 'desk',
  }[kind] || 'counter';
  const counterW = counterKind === 'bar' ? 240 : 220;
  const cx = main.x + Math.round(main.w * 0.52), cy = main.y + 150;
  objects.push({
    id: 'counter', kind: counterKind, room: main.id, x: cx - counterW / 2, y: cy - 26, w: counterW, h: 52, cx, cy,
    label: spec.counter || `Visit the counter`, act: { type: 'panel', buildingId: b.id }, solid: true,
  });
  // decorative props (purely visual, solid a few)
  const deco = DECOR_BY_KIND[kind] || DECOR_BY_KIND.store;
  deco.forEach((d, i) => {
    const [dk, fx, fy, w, h] = d;
    const px = main.x + main.w * fx, py = main.y + main.h * fy;
    objects.push({
      id: 'decor-' + i, kind: dk, room: main.id, x: Math.round(px - w / 2), y: Math.round(py - h / 2), w, h,
      cx: Math.round(px), cy: Math.round(py), label: null, act: null, solid: ['couch', 'car', 'pool', 'piano', 'teller', 'shelf', 'table', 'bench', 'crate', 'weights', 'fireplace'].includes(dk),
    });
  });
  // side rooms: a landmark to discover inside once unlocked
  for (const room of rooms) {
    if (!room.main) {
      const lmKind = ROOM_DECOR[room.landmark] || 'crate';
      objects.push({
        id: 'lm-' + room.id, kind: lmKind, room: room.id,
        x: room.x + Math.round(room.w / 2 - 40), y: room.y + Math.round(room.h * 0.55 - 24), w: 80, h: 48,
        cx: room.x + Math.round(room.w / 2), cy: room.y + Math.round(room.h * 0.55),
        label: `Look around the ${room.name}`, act: { type: 'flavor', text: room.flavor }, solid: false,
      });
    }
  }
  // spawn just inside the front door, nudged around any decor that happens to sit there
  const probe = { w: W, h: H, wall: WALL, rooms, objects };
  let spawn = { x: ex, y: ey - 84 };
  for (const [ox, oy] of [[0, -84], [0, -60], [-64, -84], [64, -84], [-108, -84], [108, -84], [0, -120], [-64, -120], [64, -120], [0, -150]]) {
    const px = ex + ox, py = ey + oy;
    if (!interiorCollides(probe, px, py)) { spawn = { x: px, y: py }; break; }
  }
  return {
    buildingId: b.id, name: b.name, kind, tier: null, theme: kind, w: W, h: H, wall: WALL,
    rooms, objects, spawn,
  };
}

// Build the current interior descriptor for a building, with unlocks evaluated against state.
export function buildInterior(state, buildingId) {
  const b = BUILDING_BY_ID[buildingId];
  if (!b) return null;
  if (buildingId === 'home') return homeInterior(state);
  return otherInterior(state, b);
}

export function roomAt(interior, x, y) {
  for (const r of interior.rooms) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}
export function roomUnlockedAt(interior, x, y) {
  const r = roomAt(interior, x, y);
  return !r || !r.locked;
}

// Can the player stand at (x,y) inside this interior? Blocks the perimeter, locked rooms and solid props.
export function interiorCollides(interior, x, y, r = 10) {
  const w = interior.wall;
  if (x < w + r || x > interior.w - w - r || y < w + r || y > interior.h - w - r) return true;
  for (const room of interior.rooms) {
    if (!room.locked) continue;
    if (x + r > room.x && x - r < room.x + room.w && y + r > room.y && y - r < room.y + room.h) return true;
  }
  for (const o of interior.objects) {
    if (!o.solid) continue;
    const room = interior.rooms.find(rm => rm.id === o.room);
    if (room && room.locked) continue;
    const pad = 3;
    if (x + r > o.x - pad && x - r < o.x + o.w + pad && y + r > o.y - pad && y - r < o.y + o.h + pad) return true;
  }
  return false;
}

// Player radius collision with wall sliding on one axis at a time (mirrors world movement).
export function stepInterior(interior, x, y, dx, dy) {
  let nx = x, ny = y;
  if (!interiorCollides(interior, x + dx, y)) nx = x + dx;
  if (!interiorCollides(interior, nx, y + dy)) ny = y + dy;
  nx = Math.max(interior.wall + 12, Math.min(interior.w - interior.wall - 12, nx));
  ny = Math.max(interior.wall + 12, Math.min(interior.h - interior.wall - 12, ny));
  return { x: nx, y: ny };
}

function distToRect(px, py, o) {
  const qx = Math.max(o.x, Math.min(px, o.x + o.w));
  const qy = Math.max(o.y, Math.min(py, o.y + o.h));
  return Math.hypot(px - qx, py - qy);
}

// Nearest thing to interact with: exit, unlocked-room objects, counters, and locked doors.
export function nearestInteriorAction(interior, px, py, maxDist = 78) {
  let best = null, bestD = maxDist;
  for (const o of interior.objects) {
    if (!o.act) continue;
    if (o.kind !== 'exit') {
      const room = interior.rooms.find(rm => rm.id === o.room);
      if (room && room.locked) continue;
    }
    const d = distToRect(px, py, o);
    if (d < bestD) { bestD = d; best = { kind: 'object', id: o.id, obj: o, dist: d, label: o.label, act: o.act }; }
  }
  // locked doors beat objects by 10px, but never beat a closer locked door
  const objD = bestD;
  let lockedD = Infinity;
  for (const room of interior.rooms) {
    if (!room.locked) continue;
    // interact anywhere near the locked room's footprint: a room's left neighbour is not always
    // the open hall (mansion/castle music and bath sit behind the study)
    const d = distToRect(px, py, room);
    if (d < maxDist && d < objD + 10 && d < lockedD) {
      lockedD = d;
      best = { kind: 'locked', id: 'lock-' + room.id, roomId: room.id, dist: d, label: `🔒 ${room.name} — ${room.need}`, act: { type: 'locked', roomId: room.id, need: room.need } };
    }
  }
  return best;
}

// Room visibility helpers for UI/HUD/tests.
export function interiorRooms(state, buildingId) {
  const it = buildInterior(state, buildingId);
  return it ? it.rooms.map(r => ({ id: r.id, name: r.name, locked: r.locked, need: r.need, reqKind: r.reqKind })) : [];
}
export function lockedRooms(state, buildingId) {
  return interiorRooms(state, buildingId).filter(r => r.locked);
}
export function unlockedRooms(state, buildingId) {
  return interiorRooms(state, buildingId).filter(r => !r.locked);
}
export function interiorDoorInfo(state, buildingId) {
  const it = buildInterior(state, buildingId);
  if (!it) return null;
  return it.rooms.filter(r => !r.main).map(r => ({ id: r.id, name: r.name, unlocked: !r.locked, need: r.need, reqKind: r.reqKind }));
}
