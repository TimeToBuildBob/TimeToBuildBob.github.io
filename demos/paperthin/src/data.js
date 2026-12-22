// PAPERTHIN — static game data. Pure data + tiny pure helpers, safe to import in Node.

export const GAME_TITLE = 'PAPERTHIN';
export const GAME_SUBTITLE = 'A Life in Stick City';
export const SAVE_KEY = 'paperthin_save_v1';

export const MIN = 1;
export const HOUR = 60;
export const DAY = 1440;

export const START = {
  cash: 200,
  energy: 100,
  str: 5,
  int: 5,
  cha: 5,
  karma: 0,
  heat: 0,
  rep: 5,
  startMinute: 8 * 60,
};

export const LIMITS = { statMax: 100, karmaMin: -100, karmaMax: 100, heatMax: 100, repMax: 100, energyCap: 135 };
export const BANK_RATE = 0.01;           // 1% per day on savings (Paperthin First Bank is suspiciously generous)
export const LIFER_DAYS = 14;            // total days served before the lifer ending fires
export const LAY_LOW_HEAT = 12;

// ---------------------------------------------------------------- items
// `use` describes what happens when consumed from the bag.
// `tags`: gift | weapon | tool | furniture | ring | contraband
export const ITEMS = {
  // consumables
  energy_drink: { name: 'Energy Drink', desc: '+15 energy. Tastes like a battery.', price: 5, use: { energy: 15 }, sfx: 'drink' },
  coffee: { name: 'Coffee', desc: '+10 energy.', price: 3, use: { energy: 10 }, sfx: 'drink' },
  sandwich: { name: 'Deli Sandwich', desc: '+25 energy.', price: 7, use: { energy: 25 }, sfx: 'drink' },
  burger: { name: 'Blot Burger Meal', desc: '+30 energy.', price: 8, use: { energy: 30 }, sfx: 'drink' },
  bucket: { name: 'Family Bucket', desc: '+50 energy. Family not included.', price: 16, use: { energy: 50 }, sfx: 'drink' },
  chocolate: { name: 'Chocolate Box', desc: '+5 energy. A sweet gift.', price: 6, use: { energy: 5 }, tags: ['gift'] },
  // stat boosters
  perfume: { name: 'Posh Cologne', desc: 'Use: Charm boost (diminishing returns).', price: 60, use: { stat: 'cha', base: 8 } },
  crossword: { name: 'Crossword Book', desc: 'Use: small Intelligence boost.', price: 25, use: { stat: 'int', base: 5 } },
  book_basic: { name: 'Paperback: "Applied Paperwork"', desc: 'Use: Intelligence boost.', price: 35, use: { stat: 'int', base: 9 } },
  book_adv: { name: 'Hardcover: "Advanced Diagrams"', desc: 'Use: big Intelligence boost.', price: 150, use: { stat: 'int', base: 17 } },
  protein: { name: 'Protein Tub', desc: 'Use: Strength boost.', price: 50, use: { stat: 'str', base: 8 } },
  roids: { name: 'Questionable "Vitamins"', desc: 'Use: huge Strength boost. Costs 4 Karma.', price: 350, use: { stat: 'str', base: 24, karma: -4 } },
  // gifts
  flowers: { name: 'Bunch of Flowers', desc: 'A classic gift. Nobody ever got mad at flowers.', price: 20, tags: ['gift'] },
  jewelry: { name: 'Sparkly Jewelry', desc: 'An expensive gift.', price: 300, tags: ['gift'] },
  ring: { name: 'Diamond Ring', desc: 'For proposals, or very generous gifts.', price: 1200, tags: ['gift', 'ring'] },
  // tools & weapons
  lottery: { name: 'Lottery Ticket', desc: 'Use to scratch it. Somebody has to win.', price: 10, use: { lottery: true } },
  lockpick: { name: 'Lockpick Set', desc: 'Tool for burglaries, hotwiring cars and very big heists.', price: 80, tags: ['tool'] },
  bat: { name: 'Baseball Bat', desc: 'Weapon: +6 fight power.', price: 45, tags: ['weapon'], dmg: 6 },
  knife: { name: 'Switchblade', desc: 'Weapon: +10 fight power.', price: 130, tags: ['weapon'], dmg: 10 },
  pistol: { name: '"Previously Owned" Pistol', desc: 'Weapon: +18 fight power. Not subtle.', price: 700, tags: ['weapon'], dmg: 18 },
  // quest item
  stubby: { name: 'Stubby the Lucky Eraser', desc: 'Crumb\'s prized eraser. It has seen things.', price: 0, tags: ['quest', 'gift'] },
  // furniture (bought at Sofas & Such, never in bag)
  beanbag: { name: 'Bean Bag Chair', desc: 'Home decor. Style +3, comfort +2.', price: 120, tags: ['furniture'], style: 3, comfort: 2 },
  rug: { name: 'Fancy Rug', desc: 'Home decor. Style +5, comfort +2.', price: 350, tags: ['furniture'], style: 5, comfort: 2 },
  tv: { name: 'Big Flat TV', desc: 'Home decor. Style +8, comfort +5.', price: 900, tags: ['furniture'], style: 8, comfort: 5 },
  bookshelf: { name: 'Mahogany Bookshelf', desc: 'Home decor. Style +10. Study gains +15%.', price: 1500, tags: ['furniture'], style: 10, comfort: 2 },
  homegym: { name: 'Home Gym', desc: 'Home decor. Style +12. Workout gains +15%.', price: 4000, tags: ['furniture'], style: 12, comfort: 2 },
  hottub: { name: 'Hot Tub', desc: 'Home decor. Style +18, comfort +8.', price: 6000, tags: ['furniture'], style: 18, comfort: 8 },
  piano: { name: 'Grand Piano', desc: 'Mansion decor. Style +30, comfort +4.', price: 30000, tags: ['furniture'], style: 30, comfort: 4, needs: 'mansion' },
  art: { name: 'Art Collection', desc: 'Mansion decor. Style +40, comfort +3.', price: 50000, tags: ['furniture'], style: 40, comfort: 3, needs: 'mansion' },
  goldtoilet: { name: 'Solid Gold Toilet', desc: 'Mansion decor. Style +50, comfort +5. Regal.', price: 100000, tags: ['furniture'], style: 50, comfort: 5, needs: 'mansion' },
};

export const CONTRABAND = {
  dvds: { name: 'Bootleg DVDs', base: 25 },
  pills: { name: 'Questionable Pills', base: 40 },
  sneakers: { name: 'Counterfeit Sneakers', base: 70 },
  gpus: { name: 'Dodgy Graphics Cards', base: 120 },
  watches: { name: 'Hot Watches', base: 180 },
};
export const CONTRABAND_IDS = Object.keys(CONTRABAND);

export const VEHICLES = {
  bike: { name: 'Rusty Pushbike', price: 350, style: 2, travel: 60, rep: 0, desc: 'Pedal-powered. Beats walking. Barely.' },
  scooter: { name: 'Vespa-ish Scooter', price: 1500, style: 5, travel: 45, rep: 0, desc: 'Wind in your... hairless head.' },
  hatch: { name: 'Beige Hatchback', price: 7000, style: 10, travel: 35, rep: 0, desc: 'Reliable. Forgettable. Yours.' },
  muscle: { name: 'Cherry Muscle Car', price: 30000, style: 22, travel: 25, rep: 2, desc: 'Vroom. People look.' },
  limo: { name: 'Stretch Limo', price: 120000, style: 45, travel: 20, rep: 5, desc: 'You arrive everywhere sideways.' },
};
export const VEHICLE_IDS = Object.keys(VEHICLES);
export const HOT_VEHICLE_PENALTY = 0.5; // hot vehicles count at half value

export const PROPERTIES = {
  mansion: { name: 'Lakeside Mansion', price: 150000, asset: 120000, style: 20, rep: 10, comfort: 12, desc: 'A sprawling paper palace on Lake Smudge. Unlocks mansion furniture.' },
  castle: { name: 'Castle Inkheart', price: 1000000, asset: 900000, style: 50, rep: 20, comfort: 20, desc: 'A genuine medieval castle. The previous owner left for tax reasons. The ultimate trophy purchase.' },
};

export const STOCKS = {
  inkx: { name: 'InkX Corp', short: 'INKX', price: 50, vol: 0.14, drift: 0.012, desc: 'Volatile tech startup. Strap in.' },
  papr: { name: 'Papermill Industries', short: 'PAPR', price: 25, vol: 0.045, drift: 0.010, desc: 'Steady industrial. Boring, like money.' },
  gltr: { name: 'Glitter Standard', short: 'GLTR', price: 100, vol: 0.03, drift: 0.006, desc: 'The gold-ish standard. Sleeps well.' },
};
export const STOCK_IDS = Object.keys(STOCKS);

// ---------------------------------------------------------------- jobs
export const LADDERS = {
  office: {
    building: 'office', label: 'Birocorp Tower', stat: 'int', energy: 30, time: 240,
    titles: ['Mailroom Runner', 'Junior Analyst', 'Department Head', 'Vice President', 'Chief Executive Officer'],
    pay: [100, 220, 460, 950, 2500],
    req: [{ stat: 15, shifts: 2 }, { stat: 30, shifts: 3 }, { stat: 50, shifts: 4 }, { stat: 75, shifts: 5 }],
    reqText: 'Intelligence',
  },
  build: {
    building: 'build', label: 'Bulldog Builders', stat: 'str', energy: 40, time: 240,
    titles: ['Site Lackey', 'Bricklayer', 'Crane Operator', 'Site Foreman', 'Union Boss'],
    pay: [95, 190, 400, 820, 1900],
    req: [{ stat: 15, shifts: 2 }, { stat: 30, shifts: 3 }, { stat: 50, shifts: 4 }, { stat: 75, shifts: 5 }],
    reqText: 'Strength',
  },
  food: {
    building: 'burger', label: 'Burger Blot', stat: 'cha', energy: 30, time: 240,
    titles: ['Fry Cook', 'Cashier', 'Shift Manager', 'Regional Manager', 'Fast Food Tycoon'],
    pay: [80, 170, 350, 700, 1500],
    req: [{ stat: 10, shifts: 2 }, { stat: 25, shifts: 3 }, { stat: 45, shifts: 4 }, { stat: 70, shifts: 5 }],
    reqText: 'Charm',
  },
};
export const LADDER_IDS = Object.keys(LADDERS);

// ---------------------------------------------------------------- politics
export const POLITICS = [
  { id: 'mayor', title: 'Mayor of Paperthin', req: { rep: 40, karma: 10, cha: 30, funds: 2000, record: 0 }, stipend: 150 },
  { id: 'governor', title: 'Governor', req: { rep: 55, karma: 20, cha: 50, int: 40, funds: 10000, record: 0 }, stipend: 400 },
  { id: 'senator', title: 'Senator', req: { rep: 70, karma: 30, cha: 65, int: 60, funds: 40000, record: 0 }, stipend: 900 },
  { id: 'president', title: 'President', req: { rep: 85, karma: 40, cha: 80, int: 75, str: 40, funds: 120000, record: 0, heat: 10 }, stipend: 2000 },
];

// ---------------------------------------------------------------- town layout
// Paperthin is no longer a grid: each building has a hand-placed footprint and a district.
// Districts give the town its character; roads are polylines, so they bend and branch.
//   Maple Row (residential, NW) · Civic Quarter (N centre) · Neon Mile (E) ·
//   Smudge Park & The Green (middle belt) · The Rookery (S, docks/industrial, seedy)
// Rusthaven: Foundry Row (W/N), Hilltop (E), The Track (S).
export const MAPS = {
  paperthin: {
    id: 'paperthin', name: 'Paperthin', worldW: 4680, worldH: 1840,
    spawn: { x: 285, y: 360 },
    theme: {
      ground: '#8b9a72', road: '#565a63', roadLine: '#e6d9a2', sidewalk: '#b9b3a1',
      grass: '#7fa36b', tree: '#41704a', treeHi: '#5d9463', backdrop: '#17161c',
      alley: '#45434b', curb: 'rgba(0,0,0,0.22)',
    },
    districts: [
      { id: 'maple', name: 'Maple Row', x: 0, y: 0, w: 900, h: 850, ground: '#94aa77', tagline: 'Lawns, starter apartments and the smell of fresh fries' },
      { id: 'civic', name: 'Civic Quarter', x: 900, y: 0, w: 960, h: 850, ground: '#bcb49e', tagline: 'Marble halls, the law and the ladder' },
      { id: 'neon', name: 'Neon Mile', x: 1860, y: 0, w: 860, h: 1290, ground: '#5f586c', tagline: 'Lights, luck and last rounds' },
      { id: 'rookery', name: 'The Rookery', x: 0, y: 1250, w: 2720, h: 590, ground: '#716c68', tagline: 'Where the buses stop and the prices cut' },
      { id: 'park', name: 'Smudge Park', x: 0, y: 850, w: 1860, h: 400, ground: '#80a56d', tagline: "The town's green lung" },
      { id: 'river', name: 'Willow River', x: 2720, y: 0, w: 620, h: 1840, ground: '#5288a3', water: true, tagline: 'The wide water between town and the pines' },
      { id: 'whisperwood', name: 'Whisperwood', x: 3340, y: 0, w: 1340, h: 1840, ground: '#4e6d4a', tagline: 'Old pines, a quiet lake and a bridge worth crossing' },
    ],
    // Straight, mostly axis-aligned streets; the blocks between them are all different sizes.
    roads: [
      { name: 'Main Street', kind: 'street', w: 76, pts: [[-40, 790], [1860, 790]] },
      { name: 'Rookery Road', kind: 'street', w: 76, pts: [[-40, 1630], [2720, 1630]] },
      { name: 'Maple Lane', kind: 'street', w: 56, pts: [[-40, 400], [1385, 400]] },
      { name: 'Plaza Way', kind: 'street', w: 56, pts: [[1385, 400], [2255, 400]] },
      { name: 'Civic Way', kind: 'street', w: 56, pts: [[1385, -40], [1385, 790]] },
      { name: 'Neon Boulevard', kind: 'street', w: 64, pts: [[2255, -40], [2255, 1630]] },
      { name: 'Arcade Lane', kind: 'street', w: 56, pts: [[1500, 706], [2720, 706]] },
      { name: 'Motor Row', kind: 'street', w: 52, pts: [[1900, 990], [2255, 990]] },
      { name: 'East Lane', kind: 'street', w: 56, pts: [[2255, 1098], [3660, 1098]] },
      { name: 'Woodland Trail', kind: 'trail', w: 34, pts: [[3660, 1098], [3840, 1098], [3840, 780]] },
      { name: 'Lakeside Path', kind: 'trail', w: 34, pts: [[3760, 1098], [3760, 1360], [4150, 1360]] },
      { name: 'Rookery Cut', kind: 'street', w: 52, pts: [[900, 790], [900, 1630]] },
      { name: 'Back Alley', kind: 'alley', w: 34, pts: [[1860, 1130], [1860, 1630]] },
    ],
    roundabouts: [
      { id: 'civic-circus', name: 'Civic Circus', x: 1385, y: 400, island: 20, r: 50, lane: 35, style: 'fountain' },
    ],
    bridges: [
      { id: 'whisperwood-bridge', name: 'Whisperwood Bridge', x1: 2720, x2: 3340, y: 1098, w: 56 },
    ],
    crosswalks: [
      { x: 1385, y: 600, dir: 'v' }, { x: 330, y: 790, dir: 'h' }, { x: 2255, y: 600, dir: 'v' },
      { x: 1130, y: 1630, dir: 'h' }, { x: 860, y: 400, dir: 'h' }, { x: 700, y: 1630, dir: 'h' },
      { x: 2060, y: 706, dir: 'h' }, { x: 720, y: 790, dir: 'h' },
    ],
    scenery: [
      // --- Maple Row
      { k: 'signpost', x: 85, y: 432, text: 'MAPLE ROW', sub: 'Residential' },
      { k: 'tree', x: 65, y: 120 }, { k: 'tree', x: 500, y: 105 }, { k: 'tree', x: 60, y: 460 },
      { k: 'flowers', x: 82, y: 350 }, { k: 'flowers', x: 82, y: 690 },
      { k: 'bench', x: 498, y: 446 }, { k: 'bench', x: 150, y: 736 },
      { k: 'mailbox', x: 200, y: 372 }, { k: 'mailbox', x: 482, y: 352 },
      { k: 'hydrant', x: 470, y: 738 }, { k: 'bin', x: 465, y: 336 },
      // --- Smudge Park
      { k: 'pond', x: 480, y: 1040, rx: 175, ry: 80 },
      { k: 'signpost', x: 150, y: 902, text: 'SMUDGE PARK', sub: 'Est. whenever' },
      { k: 'tree', x: 110, y: 940 }, { k: 'tree', x: 200, y: 1150 }, { k: 'tree', x: 760, y: 930 },
      { k: 'tree', x: 820, y: 1130 }, { k: 'tree', x: 90, y: 1210 }, { k: 'tree', x: 660, y: 1212 },
      { k: 'pine', x: 320, y: 902 }, { k: 'pine', x: 640, y: 918 },
      { k: 'bench', x: 250, y: 1000 }, { k: 'bench', x: 720, y: 1030 }, { k: 'bench', x: 480, y: 1206 },
      { k: 'flowers', x: 300, y: 1180 }, { k: 'flowers', x: 350, y: 932 }, { k: 'flowers', x: 626, y: 1136 },
      // --- The Green (belt between park and Neon Mile)
      { k: 'tree', x: 1000, y: 940 }, { k: 'tree', x: 1080, y: 1130 }, { k: 'tree', x: 1700, y: 940 },
      { k: 'tree', x: 1760, y: 1110 }, { k: 'tree', x: 1300, y: 1190 }, { k: 'tree', x: 1560, y: 1172 },
      { k: 'tree', x: 990, y: 1212 },
      { k: 'statue', x: 1470, y: 962 },
      { k: 'bench', x: 1010, y: 890 }, { k: 'bench', x: 1600, y: 890 }, { k: 'bench', x: 1376, y: 972 },
      { k: 'flowers', x: 1200, y: 900 }, { k: 'flowers', x: 1700, y: 1182 }, { k: 'flowers', x: 1120, y: 1204 },
      { k: 'noticeboard', x: 1060, y: 902 },
      { k: 'billboard', x: 1620, y: 1090, lines: ['BIROCORP', 'WE OWN THE SKYLINE'] },
      // --- Civic Quarter
      { k: 'signpost', x: 936, y: 446, text: 'CIVIC QUARTER', sub: 'Since always' },
      { k: 'statue', x: 1020, y: 462 }, { k: 'flagpole', x: 1072, y: 464, color: '#d6483b' }, { k: 'flagpole', x: 1112, y: 464, color: '#2f6fa3' },
      { k: 'flowers', x: 1240, y: 460 },
      { k: 'flagpole', x: 1450, y: 350, color: '#d6483b' }, { k: 'flagpole', x: 1760, y: 350, color: '#c98a1b' },
      { k: 'fountain', x: 1655, y: 636 },
      { k: 'bench', x: 1512, y: 640 }, { k: 'bench', x: 1800, y: 646 },
      { k: 'flowers', x: 1450, y: 692 }, { k: 'flowers', x: 1840, y: 650 },
      { k: 'tree', x: 940, y: 80 }, { k: 'tree', x: 932, y: 250 }, { k: 'tree', x: 1830, y: 652 },
      { k: 'bin', x: 1335, y: 690 }, { k: 'bin', x: 1432, y: 700 },
      // --- Neon Mile
      { k: 'signpost', x: 1886, y: 752, text: 'NEON MILE', sub: 'Open late' },
      { k: 'neon', x: 2592, y: 772, text: 'LUCKY SMUDGE', color: '#ff6b9d' },
      { k: 'neon', x: 2312, y: 440, text: 'MOTEL', color: '#5ec8e5' },
      { k: 'billboard', x: 2480, y: 250, lines: ['LUCKY SMUDGE', 'THE HOUSE ALWAYS WINS*'] },
      { k: 'stringlights', x1: 2222, y1: 560, x2: 2348, y2: 560 },
      { k: 'stringlights', x1: 2222, y1: 900, x2: 2338, y2: 900 },
      { k: 'car', x: 1935, y: 946, color: '#c8c2b0' }, { k: 'car', x: 1980, y: 948, color: '#b84a3e' },
      { k: 'dumpster', x: 2185, y: 1228 },
      { k: 'puddle', x: 2186, y: 1252, rx: 40, ry: 12 },
      { k: 'tree', x: 2678, y: 300 }, { k: 'bin', x: 2690, y: 480 },
      // --- The Rookery
      { k: 'signpost', x: 992, y: 1258, text: 'THE ROOKERY', sub: 'Mind your wallet' },
      { k: 'rail', pts: [[-20, 1735], [700, 1765], [1500, 1745], [2300, 1770], [2740, 1745]] },
      { k: 'crates', x: 852, y: 1392 }, { k: 'crates', x: 852, y: 1466 }, { k: 'crates', x: 1822, y: 1402 },
      { k: 'crates', x: 1395, y: 1472 }, { k: 'crates', x: 420, y: 1402 },
      { k: 'dumpster', x: 1362, y: 1410 }, { k: 'dumpster', x: 1812, y: 1476 }, { k: 'dumpster', x: 852, y: 1282 },
      { k: 'puddle', x: 1010, y: 1592, rx: 44, ry: 12 }, { k: 'puddle', x: 1520, y: 1596, rx: 54, ry: 13 },
      { k: 'puddle', x: 2020, y: 1584, rx: 42, ry: 11 }, { k: 'puddle', x: 640, y: 1588, rx: 46, ry: 12 },
      { k: 'puddle', x: 1385, y: 1480, rx: 28, ry: 8 }, { k: 'puddle', x: 1640, y: 1572, rx: 30, ry: 9 },
      { k: 'neon', x: 1615, y: 1262, text: 'CASH 4 ANYTHING', color: '#ffb347' },
      { k: 'neon', x: 2085, y: 1272, text: 'PSST…', color: '#b678ff' },
      { k: 'tree', x: 60, y: 1320 }, { k: 'tree', x: 210, y: 1420 }, { k: 'tree', x: 60, y: 1560 },
      { k: 'tree', x: 2600, y: 1690 }, { k: 'tree', x: 2626, y: 1400 },
      { k: 'cat', x: 1824, y: 1352 }, { k: 'bin', x: 1350, y: 1570 }, { k: 'hydrant', x: 940, y: 1570 },
      { k: 'crates', x: 2605, y: 1560 },
      // --- Riverside & the road to the bridge
      { k: 'signpost', x: 2640, y: 1054, text: 'WHISPERWOOD BRIDGE', sub: 'Across the river, east' },
      { k: 'bench', x: 2610, y: 1160 },
      // --- Whisperwood forest, across Willow River
      { k: 'signpost', x: 3388, y: 1040, text: 'WHISPERWOOD', sub: 'Mind the roots' },
      { k: 'signpost', x: 3722, y: 1142, text: 'LAKESIDE PATH', sub: 'Fishing pier · 2 min' },
      { k: 'boat', x: 2970, y: 620, color: '#b5523b' },
      { k: 'boat', x: 3180, y: 1480, color: '#4f7f9c' },
      { k: 'pond', x: 4340, y: 1390, rx: 200, ry: 115, deep: true },
      { k: 'dock', x1: 4150, y1: 1362, x2: 4292, y2: 1362, w: 26 },
      { k: 'reeds', x: 4508, y: 1296 }, { k: 'reeds', x: 4168, y: 1472 }, { k: 'reeds', x: 4516, y: 1470 }, { k: 'reeds', x: 4304, y: 1282 },
      // pines and broadleaf trees around the lodge, trails and lake
      { k: 'pine', x: 3420, y: 190 }, { k: 'pine', x: 3530, y: 330 }, { k: 'pine', x: 3446, y: 476 },
      { k: 'tree', x: 3610, y: 150 }, { k: 'pine', x: 3704, y: 310 }, { k: 'pine', x: 3564, y: 606 },
      { k: 'tree', x: 3442, y: 744 }, { k: 'pine', x: 3622, y: 862 }, { k: 'pine', x: 3482, y: 962 },
      { k: 'pine', x: 3982, y: 158 }, { k: 'pine', x: 4152, y: 116 }, { k: 'tree', x: 4302, y: 244 },
      { k: 'pine', x: 4462, y: 148 }, { k: 'pine', x: 4582, y: 344 }, { k: 'tree', x: 4202, y: 404 },
      { k: 'pine', x: 4382, y: 474 }, { k: 'pine', x: 4542, y: 624 }, { k: 'tree', x: 4442, y: 806 },
      { k: 'pine', x: 4622, y: 934 }, { k: 'pine', x: 3652, y: 424 }, { k: 'tree', x: 4136, y: 604 },
      { k: 'pine', x: 4184, y: 764 }, { k: 'pine', x: 3660, y: 694 }, { k: 'tree', x: 3452, y: 1164 },
      { k: 'pine', x: 3464, y: 1266 }, { k: 'pine', x: 3582, y: 1424 }, { k: 'tree', x: 3424, y: 1582 },
      { k: 'pine', x: 3622, y: 1666 }, { k: 'pine', x: 3902, y: 1504 }, { k: 'pine', x: 4022, y: 1646 },
      { k: 'tree', x: 4362, y: 1664 }, { k: 'pine', x: 4544, y: 1564 }, { k: 'pine', x: 4602, y: 1726 },
      { k: 'pine', x: 4192, y: 1608 }, { k: 'pine', x: 4604, y: 1164 }, { k: 'tree', x: 4502, y: 1004 },
      { k: 'pine', x: 4594, y: 524 }, { k: 'tree', x: 4062, y: 984 }, { k: 'pine', x: 4490, y: 1220 },
      { k: 'bush', x: 3540, y: 1016 }, { k: 'bush', x: 3486, y: 998 }, { k: 'bush', x: 4088, y: 892 },
      { k: 'bush', x: 3868, y: 1218 }, { k: 'bush', x: 3988, y: 700 }, { k: 'bush', x: 3630, y: 540 },
      { k: 'flowers', x: 3880, y: 806 }, { k: 'flowers', x: 4050, y: 806 }, { k: 'flowers', x: 4200, y: 1260 },
      { k: 'mushroom', x: 3558, y: 1040 }, { k: 'mushroom', x: 3502, y: 974 }, { k: 'mushroom', x: 4068, y: 1000 },
      { k: 'rock', x: 3516, y: 918 }, { k: 'rock', x: 3964, y: 1044 }, { k: 'rock', x: 4456, y: 1146 },
      { k: 'log', x: 3686, y: 1410 }, { k: 'log', x: 4092, y: 306 }, { k: 'stump', x: 3562, y: 782 },
    ],
    pedestrians: [
      { color: '#7a5a2e', hat: 'hair', speed: 46, pts: [[200, 372], [700, 352], [1165, 360], [1330, 430], [1330, 730], [1040, 745], [700, 760], [300, 765], [120, 700], [120, 420]] },
      { color: '#34558f', hat: 'longhair', accent: '#f2c14e', speed: 38, pts: [[1000, 356], [1320, 360], [1420, 300], [1420, 120], [1700, 116], [1806, 180], [1806, 360], [1700, 430], [1400, 450], [1160, 440], [1000, 430]] },
      { color: '#3f8f6a', hat: 'hair', speed: 44, pts: [[620, 748], [980, 735], [1380, 722], [1680, 730], [1920, 820], [1850, 880], [1700, 810], [1400, 796], [1000, 810], [640, 818]] },
      { color: '#b23a78', hat: 'longhair', accent: '#ff6b9d', speed: 40, pts: [[2255, 300], [2255, 700], [2255, 940], [2300, 1160], [2420, 1290], [2350, 1210], [2210, 1140], [2186, 900], [2204, 700], [2204, 300]] },
      { color: '#8a5a2a', hat: 'cap', speed: 42, pts: [[500, 1600], [900, 1596], [1130, 1600], [1450, 1592], [1860, 1584], [2300, 1556], [2300, 1616], [1860, 1640], [1450, 1644], [1130, 1650], [900, 1650], [500, 1656]] },
      { color: '#d6483b', hat: 'hair', speed: 74, pts: [[120, 900], [820, 880], [860, 1180], [700, 1214], [480, 1226], [200, 1206], [100, 1100]] },
      { color: '#6b4a9c', hat: 'hair', accent: '#ffd257', speed: 36, dog: true, pts: [[700, 380], [1150, 386], [1362, 432], [1380, 700], [1000, 752], [500, 746], [300, 700], [300, 440], [700, 402]] },
      { color: '#1c1b22', hat: 'hair', speed: 48, pts: [[1335, 350], [1330, 120], [1500, 100], [1620, 130], [1420, 250], [1650, 330], [1950, 396], [2150, 404], [2255, 432], [2255, 720], [2100, 692], [1650, 722], [1420, 742], [1400, 60]] },
      { color: '#d98a3c', hat: 'cap', speed: 44, pts: [[2400, 1084], [3550, 1084], [3550, 1112], [2400, 1112]] },
      { color: '#4f8f5c', hat: 'longhair', accent: '#f2c14e', speed: 34, pts: [[3420, 1082], [3660, 1082], [3825, 1082], [3825, 790], [3855, 790], [3855, 1082], [3745, 1082], [3745, 1345], [4140, 1345], [4140, 1375], [3745, 1375], [3745, 1114], [3420, 1114]] },
    ],
  },
  rusthaven: {
    id: 'rusthaven', name: 'Rusthaven', worldW: 1560, worldH: 1100,
    spawn: { x: 720, y: 556 },
    theme: {
      ground: '#787268', road: '#3f434b', roadLine: '#d9a441', sidewalk: '#8c8780',
      grass: '#6a7a5e', tree: '#35533f', treeHi: '#4a7055', backdrop: '#15141a',
      alley: '#33343a', curb: 'rgba(0,0,0,0.25)',
    },
    districts: [
      { id: 'foundry', name: 'Foundry Row', x: 0, y: 0, w: 900, h: 520, ground: '#837a6e', tagline: 'Sawdust, scrap and second chances' },
      { id: 'hilltop', name: 'Hilltop', x: 900, y: 0, w: 660, h: 1100, ground: '#95a17e', tagline: 'Where the lawns are mowed by other people' },
      { id: 'track', name: 'The Track', x: 0, y: 520, w: 900, h: 580, ground: '#a89372', tagline: 'Four dogs, one winner, no refunds' },
    ],
    roads: [
      { name: 'Foundry Road', kind: 'street', w: 66, pts: [[-40, 492], [1560, 492]] },
      { name: 'Hilltop Drive', kind: 'street', w: 58, pts: [[1420, -40], [1420, 1040]] },
      { name: 'Estate Row', kind: 'street', w: 62, pts: [[900, 868], [1560, 868]] },
      { name: 'Track Road', kind: 'street', w: 64, pts: [[-40, 960], [900, 960], [900, 492]] },
    ],
    roundabouts: [
      { id: 'foundry-roundabout', name: 'Foundry Roundabout', x: 900, y: 492, island: 18, r: 56, lane: 38, style: 'gear' },
    ],
    crosswalks: [{ x: 560, y: 492, dir: 'h' }, { x: 1185, y: 492, dir: 'h' }, { x: 720, y: 960, dir: 'h' }],
    scenery: [
      { k: 'signpost', x: 122, y: 566, text: 'FOUNDRY ROW', sub: 'Rusthaven' },
      { k: 'signpost', x: 1466, y: 424, text: 'HILLTOP', sub: 'Old money' },
      { k: 'signpost', x: 838, y: 898, text: 'THE TRACK', sub: 'Place your bets' },
      { k: 'neon', x: 325, y: 122, text: 'THE GRIND', color: '#ff5a4a' },
      { k: 'crates', x: 572, y: 258 }, { k: 'crates', x: 576, y: 332 },
      { k: 'dumpster', x: 82, y: 432 },
      { k: 'puddle', x: 420, y: 584, rx: 44, ry: 12 }, { k: 'puddle', x: 852, y: 642, rx: 50, ry: 13 },
      { k: 'puddle', x: 962, y: 920, rx: 38, ry: 10 },
      { k: 'rail', pts: [[-20, 1060], [500, 1050], [1000, 1065], [1560, 1050]] },
      { k: 'statue', x: 962, y: 560 }, { k: 'bench', x: 1008, y: 540 }, { k: 'bench', x: 1320, y: 540 },
      { k: 'flagpole', x: 1500, y: 560, color: '#c98a1b' },
      { k: 'flowers', x: 1030, y: 542 }, { k: 'flowers', x: 1330, y: 546 },
      { k: 'tree', x: 940, y: 100 }, { k: 'tree', x: 1478, y: 120 }, { k: 'tree', x: 930, y: 330 },
      { k: 'tree', x: 1380, y: 96 }, { k: 'tree', x: 950, y: 820 }, { k: 'tree', x: 1472, y: 922 },
      { k: 'tree', x: 70, y: 200 }, { k: 'tree', x: 700, y: 200 }, { k: 'tree', x: 580, y: 600 },
      { k: 'tree', x: 130, y: 700 }, { k: 'tree', x: 250, y: 560 },
      { k: 'truck', x: 838, y: 600, color: '#7a4f2f' },
      { k: 'bin', x: 562, y: 548 },
    ],
    pedestrians: [
      { color: '#6b4a9c', hat: 'hair', speed: 40, pts: [[80, 548], [560, 520], [780, 512], [810, 548], [900, 556], [980, 540], [1060, 470], [1185, 418], [1400, 398], [1450, 520], [1440, 820], [1195, 880], [900, 896], [780, 920], [500, 968], [100, 948], [60, 700]] },
      { color: '#8a5a2a', hat: 'cap', speed: 36, pts: [[560, 505], [760, 492], [860, 640], [760, 830], [560, 940], [320, 960], [320, 900], [540, 860], [700, 780], [780, 620], [640, 540]] },
      { color: '#b08d3f', hat: 'longhair', accent: '#f2c14e', speed: 44, pts: [[1040, 342], [1200, 364], [1420, 394], [1480, 520], [1460, 650], [1420, 830], [1195, 872], [1000, 852], [1000, 640], [1100, 560], [1100, 382]] },
      { color: '#3f6fa3', hat: 'hair', speed: 38, pts: [[200, 548], [500, 528], [560, 508], [700, 498], [800, 540], [900, 554], [990, 540], [1080, 468], [1185, 426], [1185, 504], [1010, 556], [900, 560], [760, 556], [700, 548], [500, 564], [200, 584]] },
    ],
  },
};

export const BUILDINGS = [
  // ---- Paperthin · Maple Row (residential, leafy, NW) — houses and low shops of different shapes
  { id: 'home', map: 'paperthin', x: 140, y: 130, w: 300, h: 210, district: 'maple', style: 'house', doorX: 210, name: 'Home Sweet Box', short: 'HOME', kind: 'apartment', color: '#5b7fa6', roof: '#3d5a7c', hours: [0, 1440], desc: 'Your charmingly cramped studio apartment. Sleep here to end the day.' },
  { id: 'mart', map: 'paperthin', x: 560, y: 145, w: 330, h: 170, district: 'maple', style: 'store', doorX: 810, name: 'Smudge Mart', short: 'MART', kind: 'store', color: '#3f9d5a', roof: '#2c7543', hours: [7 * 60, 23 * 60], desc: 'Snacks, gifts, lottery tickets and questionable cologne.' },
  { id: 'gym', map: 'paperthin', x: 135, y: 500, w: 300, h: 220, district: 'maple', style: 'gym', doorX: 215, name: 'Iron Will Gym', short: 'GYM', kind: 'gym', color: '#c4453c', roof: '#8f2c25', hours: [6 * 60, 22 * 60], desc: 'Pump iron. Get strong. Smell like effort.' },
  { id: 'furniture', map: 'paperthin', x: 545, y: 520, w: 360, h: 180, district: 'maple', style: 'showroom', doorX: 815, name: 'Sofas & Such', short: 'SOFAS', kind: 'furniture', color: '#c9738f', roof: '#964d66', hours: [10 * 60, 19 * 60], desc: 'Furnish your box. Later, furnish your mansion.' },
  // ---- Paperthin · Civic Quarter (university, city hall, police, bank: tight together on the north side)
  { id: 'uni', map: 'paperthin', x: 980, y: 110, w: 370, h: 230, district: 'civic', style: 'college', doorX: 1080, name: 'Paperthin University', short: 'UNI', kind: 'uni', color: '#34558f', roof: '#223a66', hours: [7 * 60, 21 * 60], desc: 'Library, classes and Dr. Ada Folio — right next door to the police station.' },
  { id: 'cityhall', map: 'paperthin', x: 1422, y: 70, w: 380, h: 230, district: 'civic', style: 'civic', name: 'Paperthin City Hall', short: 'CITY HALL', kind: 'cityhall', color: '#cfc7b0', roof: '#9c9278', hours: [8 * 60, 18 * 60], desc: 'Give speeches, do good, and climb from Mayor to President.' },
  { id: 'bank', map: 'paperthin', x: 1000, y: 500, w: 300, h: 190, district: 'civic', style: 'bank', doorX: 1220, name: 'First Bank of Paperthin', short: 'BANK', kind: 'bank', color: '#2f7a61', roof: '#1d5541', hours: [9 * 60, 17 * 60], desc: 'Savings interest and three stocks you can gamble on.' },
  { id: 'police', map: 'paperthin', x: 1440, y: 436, w: 350, h: 200, district: 'civic', style: 'precinct', doorX: 1530, name: 'Paperthin Police Station', short: 'POLICE', kind: 'police', color: '#3a5f9e', roof: '#243f70', hours: [0, 1440], desc: 'Community service, good-behaviour bonds and uncomfortable questions. Between the university and the casino.' },
  // ---- Paperthin · Neon Mile (east: corporate tower, nightlife, cars, casino)
  { id: 'office', map: 'paperthin', x: 1850, y: 100, w: 300, h: 260, district: 'neon', style: 'tower', doorSide: 'right', doorY: 250, name: 'Birocorp Tower', short: 'BIROCORP', kind: 'office', color: '#2d8fa3', roof: '#1c6375', hours: [8 * 60, 19 * 60], desc: 'The corporate ladder: mailroom to CEO. Intelligence required.' },
  { id: 'burger', map: 'paperthin', x: 1910, y: 500, w: 300, h: 150, district: 'neon', style: 'diner', doorX: 1975, name: 'Burger Blot', short: 'BURGER', kind: 'food', color: '#e07b39', roof: '#b45a20', hours: [7 * 60, 23 * 60], desc: 'Fast food and your first rung on the people ladder.' },
  { id: 'bar', map: 'paperthin', x: 2350, y: 470, w: 310, h: 190, district: 'neon', style: 'club', doorX: 2590, name: 'The Velvet Eraser', short: 'BAR', kind: 'bar', color: '#7a4fa3', roof: '#55327a', hours: [16 * 60, 2 * 60], desc: 'Nightlife, charm, drinks, dates and the occasional brawl.' },
  { id: 'cars', map: 'paperthin', x: 1900, y: 760, w: 318, h: 170, district: 'neon', style: 'dealership', doorX: 2150, name: 'Carkey Motors', short: 'CARS', kind: 'cars', color: '#388d8f', roof: '#226364', hours: [9 * 60, 18 * 60], desc: 'Buy a set of wheels. Or acquire one less legally after dark.' },
  { id: 'casino', map: 'paperthin', x: 2340, y: 830, w: 330, h: 210, district: 'neon', style: 'casino', doorX: 2410, name: 'Lucky Smudge Casino', short: 'CASINO', kind: 'casino', color: '#b23a78', roof: '#7d2252', hours: [10 * 60, 2 * 60], desc: 'Slots and blackjack. The house always wins. Usually.' },
  // ---- Paperthin · The Rookery (south, industrial & seedy: builders, depot, pawn shop, Shady's Alley)
  { id: 'build', map: 'paperthin', x: 480, y: 1350, w: 340, h: 180, district: 'rookery', style: 'warehouse', doorX: 570, name: 'Bulldog Builders', short: 'BUILD', kind: 'build', color: '#d9a13b', roof: '#a3721f', hours: [7 * 60, 17 * 60], desc: 'Hard hats and harder work. Strength required.' },
  { id: 'depot', map: 'paperthin', x: 950, y: 1350, w: 360, h: 190, district: 'rookery', style: 'depot', doorX: 1220, name: 'Paperthin Bus Depot', short: 'DEPOT', kind: 'depot', color: '#6f7680', roof: '#4a5058', hours: [6 * 60, 23 * 60], desc: 'Buses to Rusthaven, or a one-way ticket out of town.' },
  { id: 'pawn', map: 'paperthin', x: 1465, y: 1350, w: 300, h: 180, district: 'rookery', style: 'pawn', doorX: 1600, name: 'Quickpawn Pawn Shop', short: 'PAWN', kind: 'pawn', color: '#8a6a45', roof: '#5f472b', hours: [9 * 60, 18 * 60], desc: 'Used gear, mystery boxes and a ring with a story.' },
  { id: 'shady', map: 'paperthin', x: 1892, y: 1340, w: 324, h: 200, district: 'rookery', style: 'alley', doorX: 1980, name: "Shady's Alley", short: 'ALLEY', kind: 'shady', color: '#3c3a44', roof: '#26242c', hours: [12 * 60, 4 * 60], desc: 'Contraband market with fluctuating prices. Cash only. Obviously.' },
  // ---- Paperthin · Whisperwood (across Willow River, east of town)
  { id: 'lodge', map: 'paperthin', x: 3720, y: 540, w: 360, h: 220, district: 'whisperwood', style: 'cabin', doorX: 3840, name: 'Whisperwood Lodge', short: 'LODGE', kind: 'lodge', color: '#8a623f', roof: '#4f3823', hours: [7 * 60, 21 * 60], desc: 'Hot cocoa, trail maps and a fire that never quite goes out.' },
  // ---- Rusthaven · Foundry Row / Hilltop / The Track
  { id: 'fightpit', map: 'rusthaven', x: 140, y: 170, w: 370, h: 210, district: 'foundry', style: 'pit', doorX: 250, name: 'The Grind', short: 'FIGHT PIT', kind: 'fightpit', color: '#8c3b2f', roof: '#5e241c', hours: [12 * 60, 2 * 60], desc: 'Underground bare-knuckle brawls. Super-human strength welcome.' },
  { id: 'letwig', map: 'rusthaven', x: 1030, y: 160, w: 330, h: 190, district: 'hilltop', style: 'bistro', doorX: 1120, name: 'Le Twig', short: 'LE TWIG', kind: 'letwig', color: '#5e7d4e', roof: '#3f5a33', hours: [11 * 60, 23 * 60], desc: 'Fine dining, etiquette classes and very expensive dates.' },
  { id: 'estates', map: 'rusthaven', x: 994, y: 560, w: 390, h: 220, district: 'hilltop', style: 'manor', doorX: 1280, name: 'Old Money Estates', short: 'ESTATES', kind: 'estates', color: '#b08d3f', roof: '#7d6224', hours: [9 * 60, 18 * 60], desc: 'The Lakeside Mansion and Castle Inkheart. Bring money.' },
  { id: 'downs', map: 'rusthaven', x: 300, y: 670, w: 420, h: 200, district: 'track', style: 'grandstand', doorX: 520, name: 'Smudge Downs', short: 'TRACK', kind: 'downs', color: '#47708f', roof: '#2d4c65', hours: [11 * 60, 23 * 60], desc: 'Bet on four racing stick-dogs with questionable pedigree.' },
];
export const BUILDING_BY_ID = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));

export function buildingRect(b) {
  return { x: b.x, y: b.y, w: b.w, h: b.h };
}
// The door can sit anywhere on the facade, or on the left/right wall (doorSide), so buildings
// don't all open out of the middle of their south side.
export function buildingDoor(b) {
  const side = b.doorSide || 'bottom';
  if (side === 'left') return { x: b.x, y: b.doorY ?? (b.y + b.h / 2), side };
  if (side === 'right') return { x: b.x + b.w, y: b.doorY ?? (b.y + b.h / 2), side };
  if (side === 'top') return { x: b.doorX ?? (b.x + b.w / 2), y: b.y, side };
  return { x: b.doorX ?? (b.x + b.w / 2), y: b.y + b.h, side: 'bottom' };
}
// Where a customer stands to use the door (just outside it, clear of the walls).
export function doorApproach(b) {
  const d = buildingDoor(b), pad = 16;
  if (d.side === 'left') return { x: d.x - pad, y: d.y };
  if (d.side === 'right') return { x: d.x + pad, y: d.y };
  if (d.side === 'top') return { x: d.x, y: d.y - pad };
  return { x: d.x, y: d.y + pad };
}
export function buildingsInMap(mapId) {
  return BUILDINGS.filter(b => b.map === mapId);
}
// Which district of a map a world point falls in (used by the HUD, toasts and renderer).
export function districtAt(mapId, x, y) {
  const m = MAPS[mapId];
  for (const d of m.districts) if (x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h) return d;
  return m.districts[m.districts.length - 1];
}
export function placeLabel(mapId, x, y) {
  const m = MAPS[mapId];
  const d = districtAt(mapId, x, y);
  return d ? `${m.name} · ${d.name}` : m.name;
}
export function isOpenNow(hours, timeOfDay) {
  const [o, c] = hours;
  if (o === 0 && c === 1440) return true;
  if (o < c) return timeOfDay >= o && timeOfDay < c;
  return timeOfDay >= o || timeOfDay < c; // overnight
}
export function clockText(timeOfDay) {
  const h24 = Math.floor(timeOfDay / 60) % 24;
  const m = Math.floor(timeOfDay % 60);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}
export function hoursText(hours) {
  const [o, c] = hours;
  if (o === 0 && c === 1440) return 'Open 24 hours';
  return `${clockText(o)} – ${clockText(c === 1440 ? 1439 : c)}`;
}

// ---------------------------------------------------------------- NPCs
// Street props / NPCs (rendered & interactable on foot)
export const STREET_NPCS = [
  { id: 'crumb', map: 'paperthin', name: 'Crumb', kind: 'bum', x: 1385, y: 1575, color: '#8b7d62', wander: 0 },
  { id: 'cop', map: 'paperthin', name: 'Officer Margin', kind: 'cop', x: 1320, y: 730, color: '#2f4f8f', wander: 140, axis: 'x' },
  { id: 'thug1', map: 'paperthin', name: 'Tab', kind: 'thug', x: 1955, y: 1572, color: '#7a2f2f', wander: 70 },
  { id: 'thug2', map: 'paperthin', name: 'Dog-ear', kind: 'thug', x: 2060, y: 1220, color: '#6b3333', wander: 70 },
  { id: 'thug3', map: 'rusthaven', name: 'Rusty Knuckles', kind: 'thug', x: 450, y: 560, color: '#7a3b2f', wander: 80 },
];
export const STREET_PROPS = [
  { id: 'busstop', map: 'rusthaven', name: 'Bus Stop', kind: 'busstop', x: 790, y: 540 },
  { id: 'fishing', map: 'paperthin', name: 'Fishing Pier', kind: 'fishing', x: 4250, y: 1362 },
  { id: 'campfire', map: 'paperthin', name: 'Campfire Ring', kind: 'campfire', x: 3830, y: 1230 },
  { id: 'forage', map: 'paperthin', name: 'Berry Patch', kind: 'forage', x: 3520, y: 1010 },
];

export const THUG_DEF = { name: 'Street Thug', power: 26, rewardMin: 22, rewardMax: 65, rep: 2 };
export const COP_NAME = 'Officer Margin';

// ---------------------------------------------------------------- romance
// dates: venues where you can take them, must be at that building with them present
export const ROMANCE = {
  penny: {
    id: 'penny', name: 'Penny Doodle', role: 'Smudge Mart cashier', color: '#ff86b8', hair: '#f2c14e',
    blurb: 'Perpetually sunny, remembers everyone\'s name and favourite snack. Thinks crime is "so unnecessary".',
    req: { cha: 15, karma: 5, heatMax: 30 },
    reqText: 'Charm 15 · Karma 5+ · Heat 30 or less',
    likes: { chocolate: 10, flowers: 12, jewelry: 16, ring: 22, perfume: 5, book_basic: 3, crossword: 4, sandwich: 4, burger: 4 },
    dates: [
      { building: 'burger', name: 'Burger date', cost: 20, time: 120, gain: 14 },
      { building: 'letwig', name: 'Fancy dinner', cost: 80, time: 150, gain: 20 },
    ],
    proposeReq: { karma: 15 }, proposeText: 'Karma 15+',
    react: { crime: 5, arrest: 22, broke: 3, brokeBelow: 50 },
    schedule: [[8 * 60, 14 * 60, 'mart'], [14 * 60, 19 * 60, 'burger'], [19 * 60, 22 * 60, 'letwig']],
  },
  vex: {
    id: 'vex', name: 'Vex Vector', role: 'Punk bassist & pit regular', color: '#b678ff', hair: '#4ef06a',
    blurb: 'Plays bass in a band called The Papercuts. Rates people by how hard they hit and how little they care.',
    req: { str: 25, karmaMax: 25 },
    reqText: 'Strength 25 · Karma 25 or less',
    likes: { knife: 12, roids: 8, flowers: 5, chocolate: 5, jewelry: 10, ring: 20, bat: 6, energy_drink: 4 },
    dates: [
      { building: 'bar', name: 'Drinks at the Eraser', cost: 30, time: 120, gain: 14 },
      { building: 'fightpit', name: 'Brawl night', cost: 0, time: 120, gain: 18 },
    ],
    proposeReq: { str: 40 }, proposeText: 'Strength 40+',
    react: { crime: 0, arrest: 0, broke: 0, communityService: 8, charity: 2 },
    schedule: [[0, 2 * 60, 'bar'], [12 * 60, 18 * 60, 'fightpit'], [18 * 60, 24 * 60, 'bar']],
  },
  ada: {
    id: 'ada', name: 'Dr. Ada Folio', role: 'University lecturer', color: '#63cdea', hair: '#2b2b3a',
    blurb: 'Teaches Advanced Diagram Theory. Has read every book twice and will tell you which one to read first.',
    req: { int: 30, cha: 20, heatMax: 10, recordMax: 0 },
    reqText: 'Intelligence 30 · Charm 20 · No criminal record · Heat 10 or less',
    likes: { book_basic: 10, book_adv: 15, crossword: 8, flowers: 9, jewelry: 12, chocolate: 5, ring: 20, perfume: 8 },
    dates: [
      { building: 'uni', name: 'Library study date', cost: 0, time: 120, gain: 12 },
      { building: 'letwig', name: 'Dinner at Le Twig', cost: 80, time: 150, gain: 20 },
    ],
    proposeReq: { int: 45 }, proposeText: 'Intelligence 45+',
    react: { crime: 9, arrest: 25, broke: 0 },
    schedule: [[9 * 60, 17 * 60, 'uni'], [18 * 60, 22 * 60, 'letwig']],
  },
  bianca: {
    id: 'bianca', name: 'Bianca Vellum', role: 'Heiress & estate agent', color: '#ffd257', hair: '#e9e2cf',
    blurb: 'Sells castles to people who deserve them (her words). Impressed by wealth, charm and a clean record.',
    req: { cha: 35, netWorth: 30000, heatMax: 5, recordMax: 0 },
    reqText: 'Charm 35 · Net worth $30,000 · No criminal record · Heat 5 or less',
    likes: { jewelry: 15, perfume: 12, flowers: 6, ring: 24, chocolate: 4, book_adv: 4 },
    dates: [
      { building: 'letwig', name: 'Dinner at Le Twig', cost: 120, time: 150, gain: 16 },
      { building: 'casino', name: 'High-roller night', cost: 200, time: 150, gain: 20 },
    ],
    proposeReq: { netWorth: 60000 }, proposeText: 'Net worth $60,000+',
    react: { crime: 14, arrest: 30, broke: 6, brokeBelow: 25000 },
    schedule: [[10 * 60, 16 * 60, 'estates'], [16 * 60, 20 * 60, 'letwig'], [20 * 60, 24 * 60, 'casino']],
  },
};
export const ROMANCE_IDS = Object.keys(ROMANCE);
export const STAGES = ['stranger', 'acquaintance', 'dating', 'partner', 'engaged', 'married', 'ex'];
export const AFFINITY_DATE = 15;
export const AFFINITY_PARTNER = 55;
export const AFFINITY_PROPOSE = 82;
export const WEDDING_COST = 2000;

// ---------------------------------------------------------------- crimes
export const CRIMES = {
  pickpocket: {
    id: 'pickpocket', name: 'Pickpocket a passer-by', time: 30, energy: 8,
    min: 15, max: 60, heat: 5, karma: -3, rep: -1, desc: 'Quick fingers, small change.',
  },
  mug: {
    id: 'mug', name: 'Mug someone', time: 30, energy: 15,
    min: 30, max: 95, heat: 9, karma: -6, rep: -2, desc: 'Fast cash, faster reputation loss.',
  },
  burgle: {
    id: 'burgle', name: 'Burgle a house', time: 120, energy: 25,
    min: 150, max: 450, heat: 16, karma: -8, rep: -2, tool: 'lockpick', desc: 'Needs a lockpick set.',
  },
  smuggle: {
    id: 'smuggle', name: 'Run a smuggled crate', time: 90, energy: 20,
    min: 900, max: 1400, heat: 14, karma: -5, rep: -1, desc: 'Unlocked via Shady\'s quest. Big money, real heat.',
  },
  heist: {
    id: 'heist', name: 'Rob the First Bank', time: 180, energy: 40,
    min: 42000, max: 58000, heat: 45, karma: -25, rep: -10, tools: ['lockpick', 'pistol'], once: 'bankHeisted',
    desc: 'Needs lockpick + pistol. One-time, huge, risky. Failure means handcuffs.',
  },
};

export const PIT_TIERS = [
  { id: 0, name: 'Scrapper', power: 28, entry: 0, prize: 150, rep: 2, strGain: 2.0 },
  { id: 1, name: 'Bruiser', power: 46, entry: 25, prize: 450, rep: 3, strGain: 2.5 },
  { id: 2, name: 'Monster', power: 68, entry: 60, prize: 1200, rep: 4, strGain: 3.0 },
  { id: 3, name: 'The Eraser', power: 90, entry: 150, prize: 5000, rep: 10, strGain: 3.5 },
];

export const BAR_BRAWLERS = [
  { name: 'Drunk Trucker', power: 20, prize: 40, rep: 1 },
  { name: 'Angry Regular', power: 38, prize: 110, rep: 2 },
  { name: 'Visiting Team Captain', power: 60, prize: 280, rep: 3 },
  { name: 'Retired Wrestler', power: 82, prize: 650, rep: 5 },
];

export const SLOT_SYMBOLS = [
  { sym: '7', weight: 0.05, color: '#ffd257' },
  { sym: '★', weight: 0.08, color: '#ff6b9d' },
  { sym: '♦', weight: 0.12, color: '#5ec8e5' },
  { sym: '🍒', weight: 0.30, color: '#e04848' },
  { sym: '✎', weight: 0.45, color: '#b8b8c8', blank: true },
];

export const DOGS = [
  { name: 'Ink Spot', odds: 2.0, p: 0.42, color: '#444' },
  { name: 'Paper Clip', odds: 3.0, p: 0.28, color: '#b08d3f' },
  { name: 'Ruff Draft', odds: 4.5, p: 0.19, color: '#8c3b2f' },
  { name: 'Sir Scribbles', odds: 7.0, p: 0.11, color: '#34558f' },
];

export const LOTTERY = { prize1: 10000, p1: 1 / 1500, prize2: 150, p2: 1 / 150, prize3: 12, p3: 1 / 15 };

export const CRIME_FINES = { base: 60, cashPct: 0.15, bankPct: 0.05 };

export const EVENT_CHANCE = 0.45;
