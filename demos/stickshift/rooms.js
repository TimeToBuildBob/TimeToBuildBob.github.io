// Floor plans, interaction points and access conditions shared by both clients.
(function(root) {
const extras = {
  home: [
    'Sky lounge', 'Buy a mansion in Low Tide', s => s.house > 0, 'Host a dinner', {charm: 3, rep: 5},
    ['sofa', 'piano', 'table']
  ],
  office: [
    'Boardroom', 'Reach Director', s => s.jobs.office >= 2, 'Pitch a merger', {cash: 480, rep: 3},
    ['desk', 'chair', 'chart']
  ],
  college: [
    'Rare books', 'Reach 12 Intelligence', s => s.intelligence >= 12, 'Study a first edition',
    {intelligence: 3, rep: 1}, ['bookcase', 'bookcase', 'desk']
  ],
  gym: [
    'Pro room', 'Win three fights', s => s.wins >= 3, 'Train with a champion', {strength: 3, rep: 2},
    ['bag', 'weights', 'trophy']
  ],
  bar: [
    'Backstage', 'Buy the brass key at Pawn', s => s.items.brass, 'Play a private set', {cash: 185, charm: 2},
    ['piano', 'mic', 'sofa']
  ],
  casino: [
    'VIP suite', 'Reach 25 reputation', s => s.rep >= 25, 'Host a tournament', {cash: 280, charm: 1},
    ['slots', 'sofa', 'cards']
  ],
  police: [
    'Case files', 'Finish Pip’s investigation', s => s.friends.includes('pip'), 'Consult on a case',
    {law: 4, cash: 220}, ['bookcase', 'desk', 'crate']
  ],
  bus: [
    'Parcel room', 'Finish Jo’s delivery', s => s.friends.includes('jo'), 'Take a priority delivery',
    {cash: 245, karma: 3}, ['crate', 'board', 'crate']
  ],
  dock: [
    'Dispatch', 'Reach Foreman', s => s.jobs.dock >= 2, 'Plan the night freight',
    {cash: 375, intelligence: 2}, ['crate', 'desk', 'chart']
  ],
  burger: [
    'Test kitchen', 'Reach Shift captain', s => s.jobs.burger >= 2, 'Invent a special', {cash: 280, rep: 4},
    ['counter', 'grill', 'table']
  ],
  hall: [
    'Council chamber', 'Win a council seat', s => s.title >= 1, 'Hold a hearing', {rep: 5, karma: 3},
    ['podium', 'chair', 'desk']
  ],
  pier: [
    'Lookout', 'Collect four postcards', s => s.postcards.length >= 4, 'Lead a walking tour',
    {rep: 4, cash: 110}, ['scope', 'bench', 'board']
  ]
};
// From left to right on the back wall, then foreground left and right.
const plans = {
  lodge: ['board:guide:Guide', 'counter:stew:Stew', 'bookcase:field:Wildlife', 'sofa', 'plant'],
  tower: ['scope:stars:Stargaze', 'board:sketch:Sketch', 'bench:sunset:Sunset', 'plant', 'bench'],
  mart: ['shelf:giftmia:Gifts', 'counter:ticket:Lottery', 'coffee:coffee:Coffee', 'crate', 'shelf'],
  burger: ['grill:work:Kitchen', 'counter:meal:Order', null, 'table', 'booth'],
  gym: ['bag:train:Train', 'weights:train:Lift', null, 'bench', 'weights'],
  college: ['bookcase:train:Study', 'board:train:Lecture', null, 'desk', 'desk'],
  bank: ['safe:deposit0:Savings', 'counter:withdraw:Teller', 'chart:invest1:Invest', 'bench', 'plant'],
  office: ['desk:work:Shift', 'chart:promote:Career', null, 'plant', 'desk'],
  hall: ['podium:run:Election', 'desk:volunteer:Volunteer', null, 'chair', 'plant'],
  police: ['desk:desk:Help', 'counter:repair:Restitution', null, 'bench', 'plant'],
  shop: ['bed:buybed:Bed', 'lamp:buylamp:Lamp', 'desk:buydesk:Desk', 'sofa:buysofa:Sofa', 'plant'],
  pawn: ['crate:buybat:Gear', 'counter:buybrass:Brass key', 'bookcase:buybook:Books', 'weights', 'mic'],
  casino: ['slots:slot10:Slots', 'cards:card10:Blackjack', null, 'slots:slot100:Slots', 'plant'],
  bar: ['mic:train:Socialize', 'counter:drink:Order', null, 'table', 'booth:fightbar:Brawl'],
  dock: ['crate:work:Shift', 'desk:promote:Career', null, 'crate', 'crate'],
  cars: ['car:car2:Roadster', 'desk:car1:Dealer', 'plant', 'bench', 'trophy'],
  bus: ['board:ride:Routes', 'counter:ride:Tickets', null, 'bench', 'crate'],
  ferry: ['bench', 'counter:ride:Tickets', 'board:ride:Routes', 'bench', 'plant'],
  estate: ['model:property:Homes', 'desk:property:Agent', 'plant', 'sofa', 'plant'],
  radio: ['mic:radio:Broadcast', 'console:radio:Mix', 'piano', 'sofa', 'plant'],
  market: ['shelf:fizz1:Stock', 'counter:offload:Trade', 'crate', 'crate', 'plant'],
  pier: ['scope', 'mic:train:Busk', null, 'bench', 'plant'],
  alley: ['crate:fizz8:Fizz', 'counter:offload:Dealer', 'crate:hustle:Bookie', 'crate', 'lamp'],
  ring: ['bag:fightring:Fight', 'trophy:fightring:Arena', 'bag', 'bench', 'weights']
};
const widths = {
  home: 746,
  office: 965,
  burger: 875,
  pawn: 740,
  bar: 866,
  alley: 690,
  radio: 768,
  market: 790,
  bank: 936,
  ring: 978
};
const propSizes = {
  plant: [62, 88],
  lamp: [54, 126],
  mic: [55, 95],
  bag: [83, 130],
  sofa: [181, 95],
  bed: [169, 99],
  mat: [143, 55],
  scope: [91, 91],
  slots: [98, 120],
  bookcase: [151, 134],
  crate: [101, 94],
  weights: [139, 79],
  bench: [130, 59],
  booth: [159, 101],
  table: [131, 89],
  car: [203, 111],
  trophy: [80, 91],
  chair: [81, 86],
  counter: [186, 115]
};
function plan(s) {
  const back = s.room?.back, id = s.location, extra = extras[id];
  const w = back ? 808 : id === 'home' ? 746 + s.house * 106 : widths[id] || 892;
  const left = 465 - w / 2, right = 465 + w / 2;
  let props = plans[id];
  if (id === 'home') {
    props = [
      s.items.bed ? 'bed:sleep:Sleep' : 'mat:sleep:Sleep',
      s.items.desk ? 'desk:read:Study' : 'books:read:Read', null, s.items.sofa ? 'sofa:nap:Nap' : 'box',
      s.items.lamp ? 'lamp:dance:Dance' : 'radio'
    ];
  }
  if (back)
    props = [
      extra[5][0], extra[5][1] + ':extra:Activity', extra[5][2], 'plant', id === 'home' ? 'trophy' : 'chair'
    ];
  const coords = [[left + 128, 237], [465, 218], [right - 126, 246], [left + 123, 429], [right - 124, 422]];
  const objects = [];
  props.forEach((value, i) => {
    if (!value) return;
    const [kind, action, label] = value.split(':');
    const [x, y] = coords[i], [width, height] = propSizes[kind] || [144, 106];
    objects.push({kind, x, y, width, height, action, label});
  });
  if (extra && !back)
    objects.push(
        {kind: 'gate', action: 'gate', label: extra[0], x: right - 100, y: 164, width: 90, height: 117});
  objects.push({
    kind: 'exit',
    x: 465,
    y: 503,
    width: 132,
    height: 40,
    action: 'exit',
    label: back ? 'Return' : 'Street'
  });
  return {left, right, objects};
}
function enter(s, back = false) {
  if (back && (!extras[s.location] || !extras[s.location][2](s))) return false;
  s.room = {x: 465, y: 377, back};
  return true;
}
function move(s, dx, dy) {
  const room = s.room, {left, right, objects} = plan(s);
  function clear(x, y) {
    return x >= left + 22 && x <= right - 22 && y >= 177 && y <= 497 &&
        !objects.some(
            o => o.kind !== 'exit' && Math.abs(o.x - x) < o.width / 2 + 9 &&
                y > o.y - Math.min(55, o.height * .47) && y < o.y + 10);
  }
  if (clear(room.x + dx, room.y)) room.x += dx;
  if (clear(room.x, room.y + dy)) room.y += dy;
}
function near(s) {
  const r = s.room;
  return plan(s)
      .objects
      .filter(o => o.action && Math.abs(o.x - r.x) < o.width / 2 + 29 && r.y > o.y - 62 && r.y < o.y + 73)
      .sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y))[0];
}
root.Rooms = {
  plan,
  enter,
  move,
  near,
  extras
};
})(typeof module === 'object' ? module.exports : window);
