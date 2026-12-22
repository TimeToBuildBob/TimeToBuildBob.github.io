// Reactive dialogue lines — picked by state so the town feels alive.
import { ROMANCE, BUILDING_BY_ID, CRIMES } from './data.js';

// Flavour greeting shown at the top of each building panel, varies with time / state.
const GREETINGS = {
  home: ['The bed is unmade in a way that suggests a personality.', 'Your mailbox contains a takeout menu and a firm letter from the landlord.', 'Ah, home. All 200 square feet of it.'],
  mart: ['A radio behind the counter plays the same three jingles.', 'The clerk is restocking the instant noodles by throwing them.', '"Welcome to Smudge Mart. Please don\'t open the lottery tickets before paying."'],
  burger: ['The fryer hisses like it has opinions.', 'The menu board has a new item crossed out in marker: "Mystery Sauce (gone)".', 'It smells like salt, grease and opportunity.'],
  bar: ['The Velvet Eraser: where everybody knows your tab.', 'A sticky note behind the bar reads "NO ARM-WRESTLING THE FURNITURE".', 'Somebody is losing badly at darts against themselves.'],
  gym: ['Big Mo nods at you. It is the highest compliment he gives.', 'The smell of sweat and determination (and disinfectant).', 'A sign: "NO PAIN, NO GAIN. NO REFUNDS."'],
  uni: ['A professor carries a stack of papers taller than he is.', 'The library is so quiet you can hear a highlighter squeak.', 'A poster: "DEBATE CLUB — WE WIN ARGUMENTS (eventually)".'],
  office: ['The elevator is slow and full of people pretending to read spreadsheets.', 'A motivational poster: "TEAMWORK: BECAUSE YOU CAN\'T BLAME YOURSELF FOREVER."', 'Someone microwaved fish. The investigation is ongoing.'],
  build: ['Bulldog Builders: if it stands up, we built it.', 'A crane swings lazily overhead. A hard hat is mandatory. Common sense is encouraged.'],
  bank: ['The clerk smiles in a way that suggests fees.', 'A digital board shows stocks ticking over like slow fireworks.', 'A sign: "Interest paid daily. So are we — unfortunately."'],
  casino: ['The carpet pattern has been scientifically proven to keep you seated.', 'A slot machine jingles nearby, mocking the last person who played it.', 'The dealer shuffles with the calm of someone who has already won.'],
  pawn: ['Everything here has a story. Most of them are "I needed cash".', 'The owner eyes your bag like it contains either treasure or trouble.', 'A sign: "NO REFUNDS. NO QUESTIONS. SOME JUDGEMENT."'],
  cars: ['A salesperson materialises the moment you touch a door handle.', 'A banner: "0% DOWN!* (*100% up front)".', 'The smell of new car and old promises.'],
  furniture: ['A showroom sofa has been sat on exactly once — by you, apparently.', 'A clerk asks if you are "more of a beanbag person or a gold-toilet person".'],
  cityhall: ['The marble floors echo with promises.', 'A portrait of the last mayor has already been taken down.', 'A leaflet: "VOTE FOR SOMEONE. ANYONE. PLEASE."'],
  police: ['The desk sergeant does not look up from his crossword. "Lost and found is the second door."', 'A noticeboard: "WANTED — for questioning — anyone who knows anything."', 'The holding cell smells like regret and old coffee.', 'A recruit polishes a badge with the solemnity of a religious rite.'],
  depot: ['A departure board clacks over. Rusthaven: 90 minutes. Away from it all: also available.', 'A bus idles outside, wheezing.', 'The ticket clerk raises an eyebrow: "One way or... also one way?"'],
  shady: ['A cat in the alley watches you with professional interest.', '"Psst. Over here. No, over here."', 'Half the crates say FRAGILE. The other half say NOT CONTRABAND.'],
  fightpit: ['The crowd roars for blood, or at least a good stumble.', 'Sawdust, sweat and the smell of bad decisions.', 'Somebody is taking bets on how long you last.'],
  letwig: ['Le Twig: fine dining with a twig on everything.', 'A waiter folds a napkin into a swan, then a smaller swan, then sighs.', 'The menu has prices but no numbers — just "if you have to ask".'],
  estates: ['The estate agent wears a suit that costs more than your rent.', '"Old money, new money, your money — all welcome."', 'A chandelier glints through the window, judging your shoes.'],
  downs: ['Four stick-dogs look at you with the eyes of professional athletes.', 'The track announcer: "Place your bets, folks! The dogs have been training. Sort of."', 'A greyhound in a tiny racing vest steals a hot dog. The crowd cheers.'],
  lodge: ['The fire pops in the hearth. Somebody has left a pair of damp boots to dry.', 'A handwritten trail map on the wall: "THE LAKE IS CLOSER THAN IT LOOKS."', '"Cocoa\'s $6. Trail maps are free. Advice is extra."'],
};

export function greetingFor(buildingId, state) {
  const arr = GREETINGS[buildingId] || ['Welcome.'];
  const t = Math.floor(state.absMinutes / 60);
  let line = arr[(t + buildingId.length * 3 + state.life.shifts) % arr.length];
  if (buildingId === 'office' && state.jobs.office.employed) line = `${line} (You are ${['a Mailroom Runner', 'a Junior Analyst', 'a Department Head', 'a Vice President', 'the CEO'][state.jobs.office.level]})`;
  if (buildingId === 'shady' && state.flags.shadyWary) line += ' Shady keeps one eye on you.';
  if (buildingId === 'shady' && state.flags.shadyFriend) line += ' Shady gives you a friendly nod (and 10% off).';
  return line;
}

// Things townspeople say when you chat, based on stage + state.
const CHAT = {
  penny: {
    stranger: ['Penny wipes the counter. "Welcome to the Good Fork Diner! Oh wait, this is a burger place. Same energy."', 'Penny: "I\'m Penny. I believe in two things: extra napkins and tipping your server."'],
    low: ['Penny: "You look like someone who could use a milkshake. Or a nap."', 'Penny laughs at her own joke, then writes it on the specials board.'],
    mid: ['Penny: "I\'m saving up to open my own diner. With real plates. Fancy."', 'Penny tells you about the regular who orders "the usual" and has done for nine years.'],
    high: ['Penny: "You know what I like about you? You actually listen." She slides you a free fry.', 'Penny: "My diner is going to have a booth with our names on it. No pressure."'],
    partner: ['Penny: "I put your tip in the jar. Again. Stop it." She is smiling.', 'Penny: "I told the whole kitchen about you. They all think you\'re okay. That\'s huge."'],
    married: ['Penny: "Mrs. Doodle says the coffee\'s ready. That\'s me. I\'m Mrs. Doodle."', 'Penny kisses your cheek and leaves a little flour there.'],
    ex: ['Penny polishes a glass and doesn\'t quite meet your eye. "We okay?"'],
  },
  vex: {
    stranger: ['Vex cracks her knuckles. "You gonna order something or just breathe my air?"', 'Vex: "Name\'s Vex. I fight. For fun, for cash, sometimes for the parking spot."'],
    low: ['Vex: "Rules are advice with a badge. I ignore advice."', 'Vex flips a bottle cap. It lands on its edge. She looks pleased.'],
    mid: ['Vex: "The pit in Rusthaven. Real fighters. No rules, no refunds."', 'Vex: "I don\'t trust people who\'ve never thrown a punch. You\'re getting there."'],
    high: ['Vex: "You know what I hate? Cops. You know what I like? People who don\'t sell out."', 'Vex: "You\'re less annoying than most. That\'s a compliment, take it."'],
    partner: ['Vex: "I\'d fight a bear for you. A small bear. Maybe a medium bear."', 'Vex: "You\'re my favourite person in this whole stupid town. Don\'t tell anyone."'],
    married: ['Vex: "Husband/wife-in-arms. That\'s a thing now. I\'m making it a thing."', 'Vex kisses you hard, then checks if you flinched. You didn\'t.'],
    ex: ['Vex: "Still here? ...Huh. Okay, maybe you\'re not a complete write-off."'],
  },
  ada: {
    stranger: ['Dr. Ada Folio looks up from a book. "Please don\'t reshelve that by colour again."', 'Ada: "I lecture on the economics of paper towns. Somebody has to."'],
    low: ['Ada: "Fascinating — most people never notice the library has a second floor. It doesn\'t, but still."', 'Ada recommends a book with a title you\'re 80% sure she made up.'],
    mid: ['Ada: "I\'m working on a paper about why stick figures only have five fingers. Wait, some have four."', 'Ada: "You\'re smarter than you let on. Someone should tell you that more often."'],
    high: ['Ada: "I don\'t normally do this, but... would you ever want to see the rare books room? It\'s just a shelf."', 'Ada: "I find I think better when you\'re nearby. That\'s an academic observation."'],
    partner: ['Ada: "I added you to my acknowledgements section. That\'s practically a declaration of love."', 'Ada reads to you in a voice like warm tea. You understand one word in three.'],
    married: ['Ada: "My colleagues say I seem calmer. I told them it\'s a new citation style."', 'Ada leaves you annotated love notes. There are footnotes.'],
    ex: ['Ada turns a page without looking up. "People evolve. Pages turn. Let me turn mine."'],
  },
  bianca: {
    stranger: ['Bianca appraises you the way she appraises real estate. "Let me guess. Aspiring?"', 'Bianca: "I\'m Bianca Vellum. I sell the kind of house people put their names on."'],
    low: ['Bianca: "It\'s not about money. It\'s about taste. And money."', 'Bianca taps her clipboard. "Aim higher. Higher than that."'],
    mid: ['Bianca: "Old Money Estates? I could get you a viewing. For a fee. And a compliment."', 'Bianca: "You clean up surprisingly well. Keep doing that."'],
    high: ['Bianca: "I don\'t do casual. I do spectacular, or I do nothing at all."', 'Bianca: "You\'re becoming a habit. I don\'t have habits. This is concerning."'],
    partner: ['Bianca: "You\'re my best investment. Don\'t tell the portfolio."', 'Bianca orders for you at Le Twig. It is delicious and you have no idea what it was.'],
    married: ['Bianca: "Mr./Mrs. Vellum has a nice ring to it. See what I did?"', 'Bianca kisses you on both cheeks, correctly, because of course.'],
    ex: ['Bianca looks through you at a better view. "Do keep up, darling. Or don\'t."'],
  },
};

const STAGE_BUCKET = (npc, state) => {
  const n = state.npcs[npc];
  if (['partner', 'engaged'].includes(n.stage)) return 'partner';
  if (n.stage === 'married') return 'married';
  if (n.stage === 'ex') return 'ex';
  if (n.affinity >= 45) return 'high';
  if (n.affinity >= 20) return 'mid';
  if (n.stage === 'acquaintance' && n.chats >= 2) return 'low';
  return 'stranger';
};

export function chatLineFor(npcId, state) {
  const def = ROMANCE[npcId];
  const bucket = STAGE_BUCKET(npcId, state);
  const arr = CHAT[npcId]?.[bucket] || ['They nod at you.'];
  const n = state.npcs[npcId];
  let line = arr[(n.chats + state.life.dates) % arr.length];
  // reactive colour
  if (npcId === 'penny' && state.karma >= 20 && bucket !== 'stranger') line += ' "You\'re one of the good ones, you know."';
  if (npcId === 'vex' && state.crime.committed >= 5 && bucket !== 'stranger' && bucket !== 'ex') line += ' "I heard about your... side projects. Respect."';
  if (npcId === 'ada' && state.stats.int >= 40 && bucket !== 'stranger') line += ' "You\'ve been reading. I can tell."';
  if (npcId === 'bianca' && state.crime.record > 0 && ['partner', 'married', 'ex'].includes(n.stage)) line += ' "Your record is a topic. I\'m handling it. Barely."';
  return line;
}

export function partnerReactionLine(npcId, kind) {
  const first = ROMANCE[npcId].name.split(' ')[0];
  if (kind === 'crime') return `${first} heard about what you did. "I didn't sign up for this."`;
  if (kind === 'arrest') return `${first} stares at the police blotter. "You were supposed to be different."`;
  return '';
}

export function dateLineFor(npcId, venue) {
  const first = ROMANCE[npcId].name.split(' ')[0];
  const lines = {
    'Burger date': `${first} steals three of your fries and calls it "tax". You laugh at a joke that isn't funny. It's a great night.`,
    'Fancy dinner': `A waiter lights a candle shaped like a tiny twig. ${first} tells you something they've never told anyone, then pretends they didn't.`,
    'Drinks at the Eraser': `${first} beats you at pool, then buys the next round "for morale". The jukebox plays your song by accident.`,
    'Brawl night': `${first} shouts fight advice at total strangers. You hold their jacket. It's weirdly romantic.`,
    'Library study date': `${first} points out three architectural errors and one perfect squirrel. You could listen to them lecture forever.`,
    'Dinner at Le Twig': `A waiter lights a candle shaped like a tiny twig. ${first} tells you something they've never told anyone, then pretends they didn't.`,
    'High-roller night': `${first} wins big on a single hand and doesn't even check the payout. "It's about the stakes, darling."`,
  };
  return lines[venue] || `${first} smiles at you across the table.`;
}

export function quoteForEnding() { return ''; }

export function crimeLabel(id) { return CRIMES[id]?.name || id; }
export function buildingName(id) { return BUILDING_BY_ID[id]?.name || id; }
