// Stickshift • All times are minutes since midnight. Venue coordinates and districts live in layout.js.
(function(root) {
const places = {};
function district(area, rows) {
  rows.flat().forEach(([id, label, name, open, close, color, blurb]) => {
    const [x, y, district] = root.Layout.doors[id];
    places[id] = {id, label, name, open: open * 60, close: close * 60, color, blurb, area, x, y, district};
  });
}
district(0, [
  [
    [
      'bank', 'Bank', 'First & Last Bank', 8, 18, '#70cfbc',
      'Your money sleeps here. It earns more than some of our tellers.'
    ],
    [
      'office', 'Office', 'Pyramid Industries', 8, 20, '#72bdfc',
      'Move up the food chain. Eventually you get to eat the board.'
    ],
    [
      'police', 'Police', 'Civic Square Precinct', 0, 26, '#83aff9',
      'The lost and found has lost the found box. Again.'
    ],
    ['hall', 'City Hall', 'City Hall', 8, 19, '#ffb67c', 'Public service. Private bathrooms.'],
    [
      'shop', 'Furniture', 'Flat Pack', 9, 21, '#fd93a3',
      'Home upgrades stack, even if the instructions say otherwise.'
    ]
  ],
  [
    ['college', 'College', 'Margin College', 7, 22, '#bb99fa', 'Home of the fighting footnotes.'],
    ['home', 'Home', 'Unit 2B', 0, 26, '#ffce54', 'The rent is suspiciously free. The smell explains it.'],
    ['burger', 'Burgers', 'Bun Intended', 7, 24, '#ff755d', 'Our secret sauce is a legally binding secret.'],
    ['gym', 'Gym', 'Heavy Petal Gym', 6, 23, '#46d8c8', 'Do you even lift? We have a form for that.']
  ],
  [
    ['mart', 'Mini Mart', 'Minute Mart', 0, 26, '#8bd875', 'Fresh coffee. Vintage sushi.'],
    ['bar', 'Bar', 'The Third Rail', 14, 26, '#f77baa', 'The jukebox knows one song and it’s your fault.'],
    ['pawn', 'Pawn', 'Second Chances', 9, 24, '#ffa96c', 'We buy memories. No questions. No refunds.'],
    ['cars', 'Motors', 'Vroom & Board', 8, 21, '#7dbbfc', 'Wheels cut travel time and energy across town.']
  ],
  [
    [
      'bus', 'Bus Depot', 'Loose Change Transit', 7, 25, '#58c4de',
      'Take the express over the bridge to Low Tide.'
    ],
    ['casino', 'Casino', 'House of Cards', 12, 26, '#be89fa', 'Our chandeliers were paid for by optimists.'],
    [
      'alley', 'Alley', 'The Back Alley', 16, 26, '#a69bcb',
      'Dee the dealer · “Fizz is banned in two districts and one spelling bee. Low Tide pays $24 extra per can.”'
    ],
    ['dock', 'Docks', 'Freight Club', 7, 21, '#ffa54d', 'First rule of freight club. Bend at the knees.']
  ]
]);
district(0, [[
           [
             'lodge', 'Lodge', 'Alderwood Lodge', 0, 26, '#ffb35a',
             'Follow the forest trail and photograph three animals to become a guide.'
           ],
           [
             'tower', 'Lookout', 'Pine Ridge Lookout', 0, 26, '#97d8c6',
             'Watch the sunset, then look for the owl to the northeast.'
           ]
         ]]);
district(1, [
  [
    ['ferry', 'Bus Depot', 'Low Tide Station', 0, 26, '#58c4de', 'Last stop before international waters.'],
    [
      'pier', 'Pier', 'Lucky Pier', 7, 25, '#ff9bb9',
      'Sea air, carnival lights and a faint whiff of tax fraud.'
    ],
    [
      'market', 'Market', 'Tidal Exchange', 9, 24, '#77d5aa',
      'The import desk deals exclusively in banned soda.'
    ]
  ],
  [
    [
      'radio', 'Radio', 'Dead Air FM', 8, 23, '#bd9bfa',
      'Seven loyal listeners and a very sensitive microphone.'
    ],
    ['estate', 'Realty', 'High Water Estates', 9, 21, '#ffbf6a', 'Ask about our fixed-rate moat.'],
    ['ring', 'Arena', 'Thunder Dome', 12, 25, '#ff8971', 'Gravity has resigned. Challenge a pro for a purse.']
  ]
]);
const jobs = {
  burger: {
    stat: 'charm',
    ranks: ['Fry rookie', 'Till wizard', 'Shift captain', 'Store manager', 'Franchise mogul'],
    pay: [54, 102, 192, 345, 630]
  },
  dock: {
    stat: 'strength',
    ranks: ['Box pusher', 'Crane ace', 'Foreman', 'Harbormaster', 'Shipping baron'],
    pay: [62, 116, 211, 372, 680]
  },
  office: {
    stat: 'intelligence',
    ranks: ['Intern', 'Analyst', 'Director', 'VP', 'CEO'],
    pay: [76, 135, 245, 425, 780]
  }
};
const names = {
  strength: 'Strength',
  intelligence: 'Intelligence',
  charm: 'Charm',
  karma: 'Karma',
  law: 'Law',
  rep: 'Reputation',
  heat: 'Heat',
  cash: 'Cash',
  energy: 'Energy'
};
const people = {
  mia: {
    name: 'Mia',
    color: '#ed6888',
    role: 'Librarian',
    schedule: ['college', 'mart', 'home'],
    stat: 'intelligence',
    gift: 'Novel',
    date: 'pier',
    rule: 'Karma ≥ 5',
    likes: s => s.karma >= 5,
    quote: 'I read the last page first. Saves a lot of bad dates.'
  },
  rex: {
    name: 'Rex',
    color: '#ef874e',
    role: 'Stunt double',
    schedule: ['gym', 'dock', 'bar'],
    stat: 'strength',
    gift: 'Gloves',
    date: 'gym',
    rule: 'Law ≤ −5',
    likes: s => s.law <= -5,
    quote: 'I fall down stairs for a living. I want someone with a record.'
  },
  lux: {
    name: 'Lux',
    color: '#b57ef5',
    role: 'Club DJ',
    schedule: ['mart', 'casino', 'bar'],
    stat: 'charm',
    gift: 'Vinyl',
    date: 'casino',
    rule: 'Karma ≤ −5',
    likes: s => s.karma <= -5,
    quote: 'My last set got the club condemned. Best review yet.'
  },
  sol: {
    name: 'Sol',
    color: '#23b49f',
    role: 'Paramedic',
    schedule: ['burger', 'college', 'mart'],
    stat: 'strength',
    gift: 'Flowers',
    date: 'bar',
    rule: 'Law ≥ 8 and Karma ≥ 0',
    likes: s => s.law >= 8 && s.karma >= 0,
    quote: 'I like steady hands and boring background checks.'
  },
  kit: {
    name: 'Kit',
    color: '#e4a941',
    role: 'Unhoused poet',
    schedule: ['home', 'burger', 'bus'],
    quote: 'I wrote you a poem. It rhymes with spare change.'
  },
  zip: {
    name: 'Zip',
    color: '#ef5a60',
    role: 'Street tough',
    schedule: ['dock', 'pawn', 'alley'],
    quote: 'I’m the toughest stick this side of the pencil case.'
  },
  pip: {
    name: 'Pip',
    color: '#4887e8',
    role: 'Beat cop',
    schedule: ['police', 'bank', 'casino'],
    quote: 'I can smell unpaid fines from three blocks away.'
  },
  jo: {
    name: 'Jo',
    color: '#79c46d',
    role: 'Bike courier',
    schedule: ['bus', 'gym', 'pier'],
    quote: 'The bike’s in the shop. Don’t suppose you’ve got legs?'
  }
};
const events = [
  [
    'Found wallet', 'A wallet on the stairs contains $70 and nineteen photos of a ferret.',
    ['Return it', {karma: 3, law: 2, rep: 1}], ['Take the cash', {cash: 70, karma: -3, law: -3, heat: 6}]
  ],
  [
    'Open mic', 'The morning show needs a guest. Apparently the usual pigeon is sick.',
    ['Tell a joke', {charm: 1, rep: 1}], ['Roast the mayor', {cash: 40, karma: -2, rep: 2}]
  ],
  [
    'Sidewalk sale', 'Your neighbors are hauling a piano down six flights.',
    ['Carry the bass end', {strength: 1, karma: 2}], ['Charge a stair toll', {cash: 45, karma: -2}]
  ],
  [
    'Pop quiz', 'An online survey asks if you are a robot.', ['Solve it honestly', {intelligence: 1, law: 2}],
    ['Sell the answers', {cash: 60, law: -2, karma: -1}]
  ],
  [
    'Neighborhood watch', 'Somebody keeps stealing the wheels off the bus.',
    ['Join the patrol', {law: 4, rep: 2, heat: -8}],
    ['Sell a tip to the gang', {law: -4, cash: 80, karma: -2, heat: 7}]
  ],
  [
    'Stray cat', 'A one-eyed cat has claimed your fire escape.', ['Share breakfast', {karma: 3, charm: 1}],
    ['Hire it for pest control', {cash: 28, rep: 1}]
  ],
  [
    'Hot gossip', 'A tabloid wants a story about your landlord’s secret third yacht.',
    ['Check the facts', {intelligence: 1, rep: 2}], ['Add a sea monster', {cash: 65, karma: -3}]
  ],
  [
    'Elevator pitch', 'Your neighbor has invented a spoon that also works as a smaller spoon.',
    ['Write a patent', {intelligence: 1, rep: 1}], ['Sell a knockoff', {cash: 55, karma: -2, law: -2}]
  ],
  [
    'Clean sweep', 'The city wants volunteers to scrub the mayor’s campaign posters off the walls.',
    ['Grab a sponge', {strength: 1, law: 2}], ['Draw mustaches', {charm: 1, law: -2}]
  ],
  [
    'Lucky break', 'A camera crew wants to film a chase scene on your street.',
    ['Play the hero', {karma: 2, rep: 2}], ['Play both villains', {charm: 1, cash: 30}]
  ],
  [
    'Door prize', 'A bakery sends you a year’s supply of yesterday’s bread.',
    ['Donate it', {karma: 4, rep: 1}], ['Sell artisanal croutons', {cash: 46}]
  ],
  [
    'Parking drama', 'Two drivers are arguing over a space that fits neither of their cars.',
    ['Mediate', {charm: 1, law: 2}], ['Sell tickets', {cash: 50, karma: -1}]
  ],
  [
    'Heavy reading', 'The library needs to move its entire collection of self-help books.',
    ['Push the cart', {strength: 1, karma: 1}], ['Read one first', {intelligence: 1}]
  ],
  [
    'Bad reception', 'You pick up the police radio on your electric toothbrush.',
    ['Report it', {law: 3, heat: -8}], ['Sell the scoop', {cash: 78, law: -3, heat: 5}]
  ],
  [
    'Street art', 'Someone paints a mural of your face. It’s a perfect circle.',
    ['Sign it', {rep: 3, charm: 1}], ['Charge royalties', {cash: 40, karma: -1}]
  ],
  [
    'Fun run', 'A marathon has blocked your door. You’re already wearing sneakers.',
    ['Run a mile', {strength: 1, rep: 2}], ['Help at the water stand', {karma: 2, law: 3}]
  ]
];
const endings = {
  president: [
    'Commander in Briefs', 'Win the presidency', s => s.title === 3,
    'Your first executive order moves Monday to alternate Thursdays. Approval hits 99%. The remaining one percent own calendars.'
  ],
  castle: [
    'A Moat of Your Own', 'Buy the castle', s => s.house === 2,
    'You raise the drawbridge, put the kettle on and finally get some quiet. The postman takes up pole vaulting.'
  ],
  prison: [
    'Life Behind Bars', 'Get arrested 6 times', s => s.arrests >= 6,
    'The judge has your coffee order memorized. You get a permanent room and a teaching position in the prison law library.'
  ],
  boss: [
    'The Fizzfather', 'Law ≤ −55, Karma ≤ −25, 16 crimes and $5,000 net worth',
    s => s.law <= -55 && s.karma <= -25 && s.crimes >= 16 && worth(s) >= 5000,
    'Nobody opens a can in this town without your blessing. The mayor sends a fruit basket. The fruit is hollow.'
  ],
  ceo: [
    'Above Board', 'CEO with Karma ≥ 20 and Law ≥ 15',
    s => s.jobs.office === 4 && s.karma >= 20 && s.law >= 15,
    'You give every intern a chair. The board calls it reckless philanthropy. The interns call you a legend.'
  ],
  love: [
    'Two Sticks Together', 'Marry and keep a bond of 80+', s => s.married && s.bond[s.partner] >= 80,
    'You frame the receipts from your first date. Even the itemized service charge looks romantic now.'
  ],
  hero: [
    'Local Legend', 'Karma ≥ 45, reputation ≥ 40 and 2 friends',
    s => s.karma >= 45 && s.rep >= 40 && s.friends.length >= 2,
    'They name a park bench after you. It seats four, which is exactly how many people claim to have discovered you.'
  ],
  mogul: [
    'Made of Money', 'Reach $15,000 net worth', s => worth(s) >= 15000,
    'You hire someone to count your money. Then someone to count that person’s money. It quickly gets out of hand.'
  ],
  champ: [
    'Heavyweight', 'Win 12 fights and reach 32 Strength', s => s.wins >= 12 && s.strength >= 32,
    'They retire your number and three laws of physics. The insurance company folds.'
  ],
  drunk: [
    'Last Call', 'Have 15 drinks and less than $100 net worth', s => s.drinks >= 15 && worth(s) < 100,
    'They put your name on a barstool. It’s the only piece of property you own and technically it’s a lease.'
  ],
  leave: [
    'One Way Out', 'Take the one-way bus from the city depot', s => s.ending === 'leave',
    'The skyline folds into the rear-view mirror. You leave a forwarding address on a napkin and eat the evidence.'
  ]
};
const gear = {
  brass: ['Brass key', 340, 'Opens backstage at the Bar'],
  shoes: ['Power shoes', 140, '+1 per gym session'],
  book: ['Study guide', 145, '+1 per study session'],
  mic: ['Pocket mic', 130, '+1 per social session'],
  bat: ['Foam bat', 100, '+4 fight damage'],
  glove: ['Meteor mitts', 460, '+10 fight damage (replaces bat)'],
  bed: ['Cloud bed', 245, '+18 daily energy'],
  desk: ['Drafting desk', 320, '+1 studying'],
  sofa: ['Velvet sofa', 420, '+12 daily energy'],
  lamp: ['Disco lamp', 360, '+1 social training']
};
function worth(s) { return s.cash + s.bank + s.shares * s.stock + s.fizz * s.price + s.assets; }
root.City = {
  places,
  people,
  jobs,
  events,
  names,
  endings,
  gear,
  worth
};
})(typeof module === 'object' ? Object.assign(module.exports, require('./layout.js')) : window);
