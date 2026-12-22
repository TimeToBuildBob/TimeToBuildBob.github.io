// Character story threads: personalities, wants, and conversations that unfold across days.
// Pure data + state helpers (no DOM, no imports from sim.js) so both the game and Node tests can use it.
export const CHARACTER_IDS = ['penny', 'vex', 'ada', 'bianca', 'crumb', 'margin', 'shady'];

export const KEY_LABELS = {
  homeKey: 'spare home key (opens your balcony)',
  policeKey: 'Paperthin PD station key (opens the evidence locker)',
  casinoKey: "casino manager's key (opens the counting room)",
  alleyKey: "Shady's alley key (opens the loading dock)",
};

export const CHARACTERS = {
  penny: {
    name: 'Penny Doodle', short: 'Penny', role: 'Cashier at Smudge Mart and Burger Blot',
    trait: 'Warm, chatty, feeds everyone', want: 'Open her own diner',
    thread: 'A Diner of Her Own',
    again: "Penny waves from behind the counter. 'Busy rush! Catch you in a bit?'",
    againChoices: [{ label: 'Wave back', reply: "'Go on, go on,' she says, sliding you a mint." }],
    waiting: "'Come back tomorrow — I'll have something new for you to try.'",
    waitingChoices: [{ label: 'I will', reply: "She's already back to the grill, humming." }],
    doneLine: "'Booth in the corner's got our names on it,' Penny says, wiping down the counter.",
    doneChoices: [{ label: 'Save me a seat', reply: "She flips a mug onto the counter. 'Always.'" }],
    beats: [
      {
        minGapDays: 0,
        text: "Penny slides you a coffee 'on the house'. 'Okay, honest opinion. I want to open my own diner someday. Is that crazy?'",
        choices: [
          { label: "Not crazy. You'd be great at it.", reply: "Penny beams. 'See, this is why I like you. You say it like it's already true.'", fx: { affinity: 6, memory: "Encouraged Penny's diner dream" } },
          { label: 'What would you serve?', reply: "She rattles off twelve dishes and one dessert with no name yet. 'It's a work in progress.'", fx: { affinity: 4, stat: ['int', 1], memory: "Asked about Penny's menu" } },
          { label: 'Diners are risky business.', reply: "'Wow. Thanks, accountant.' She laughs, but her smile dims a little.", fx: { affinity: 1, memory: 'Warned Penny about risk' } },
        ],
      },
      {
        minGapDays: 1,
        text: "Penny's scribbling on a napkin. 'I've been thinking about the diner. Help me name it?'",
        choices: [
          { label: 'The Paper Spoon', reply: "'The Paper Spoon! It sounds like somewhere you'd get free refills.' She writes it on the specials board.", fx: { affinity: 6, rep: 1, memory: 'Named the diner The Paper Spoon' } },
          { label: "Penny's Place", reply: "'Simple. Honest. I like it.' She underlines it twice.", fx: { affinity: 4, memory: "Named the diner Penny's Place" } },
          { label: "You decide. It's yours.", reply: "'Fair enough.' She taps the pen twice. 'I'll know it when I hear it.'", fx: { affinity: 3, stat: ['int', 1], memory: 'Told Penny to name it herself' } },
        ],
      },
      {
        minGapDays: 2,
        text: "Penny packs you a box of something warm. 'Today's experiment. If it's terrible, lie to me. And... I'm really glad you kept coming back this week.'",
        choices: [
          { label: 'Try it in front of her', reply: "It's a little salty. You tell her it's perfect anyway. She sees right through you and grins.", fx: { affinity: 8, energy: 8, flag: 'pennyRecipe', memory: "Tasted Penny's experimental pie" } },
          { label: 'Save it for later', reply: "'Smart. Let it cool.' She tucks an extra napkin in the box.", fx: { affinity: 4, energy: 5, memory: "Took Penny's pie to go" } },
        ],
      },
    ],
  },

  vex: {
    name: 'Vex Vector', short: 'Vex', role: 'Punk bassist and pit regular at the Velvet Eraser',
    trait: 'Blunt, prickly, loyal to a fault', want: 'A fair fight and someone who does not flinch',
    thread: 'No Rules, No Refunds',
    again: "Vex is mid-game. 'Busy getting hustled. Talk later?'",
    againChoices: [{ label: 'Nod', reply: 'She gives you a two-finger salute.' }],
    waiting: "'Not today. Come find me tomorrow, if you've got the nerve.'",
    waitingChoices: [{ label: 'Count on it', reply: "'We'll see,' she says, lining up her next shot." }],
    doneLine: "Vex taps her cue on the floor twice. 'Still less annoying than most.'",
    doneChoices: [{ label: 'High praise', reply: "'Don't get used to it.' She almost smiles." }],
    beats: [
      {
        minGapDays: 0,
        text: "Vex racks a cue and doesn't look up. 'You keep showing up here. Most people bore me in two visits. Say something interesting.'",
        choices: [
          { label: "I'm not here to bore you.", reply: "Vex smirks. 'Dangerous answer. I almost believe you.'", fx: { affinity: 6, memory: 'Matched Vex\'s nerve' } },
          { label: "How'd you get so good at pool?", reply: "'Practice, and a total lack of other hobbies.' She sinks the eight ball without looking.", fx: { affinity: 4, memory: 'Asked Vex about pool' } },
          { label: 'You seem angry all the time.', reply: "She stares at you for a long second. 'Observant, too. Great.'", fx: { affinity: 1 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Vex rolls her shoulder with a wince. 'Pit fight in Rusthaven tomorrow. I don't need a cheerleader. I need someone who won't flinch.'",
        choices: [
          { label: "I won't flinch. Let me watch your back.", reply: "'Good. Bring that attitude.' She bumps your shoulder, maybe a little too hard.", fx: { affinity: 7, trust: 5, memory: 'Promised to watch Vex\'s back' } },
          { label: 'Spar with me first and find out.', reply: "You trade three quick exchanges. She grins through a split lip. 'Okay. You've got hands.'", fx: { affinity: 5, stat: ['str', 2] } },
          { label: 'That place sounds dangerous.', reply: "'It is. That's the point.' She turns back to the table.", fx: { affinity: 2 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Vex leans in close. 'I don't usually let people this close. If you're gonna be around, I need to know you're not gonna sell me out.'",
        choices: [
          { label: "I've got your back. No cops, no games.", reply: "'...Yeah. Okay.' She looks almost relieved. 'You're my favourite person in this stupid town. Tell anyone and I'll deny it.'", fx: { affinity: 10, flag: 'vexTrust', memory: 'Promised Vex loyalty' } },
          { label: "Depends what you're asking me to do.", reply: "'Honest. Good.' She nods slowly. 'We'll get there.'", fx: { affinity: 4, memory: 'Set boundaries with Vex' } },
        ],
      },
    ],
  },

  ada: {
    name: 'Dr. Ada Folio', short: 'Ada', role: 'Lecturer at Paperthin University',
    trait: 'Curious, precise, quietly funny', want: 'To be taken seriously and fund the rare books room',
    thread: 'The Footnote Club',
    again: "Ada is mid-sentence with a colleague. 'Later — I'm defending chapter two.'",
    againChoices: [{ label: 'Good luck', reply: "'I'll need it,' she says gravely." }],
    waiting: "'I'm marking essays. Come back tomorrow — bring your sharpest opinions.'",
    waitingChoices: [{ label: 'Deal', reply: 'She returns to her red pen with renewed vigour.' }],
    doneLine: "Ada slides a book toward you. 'This one has a good ending. I checked twice.'",
    doneChoices: [{ label: 'I trust your footnotes', reply: "'As you should.' She looks quietly delighted." }],
    beats: [
      {
        minGapDays: 0,
        text: "Dr. Ada Folio looks up from a tower of books. 'You're not here to return a book, are you? Nobody returns books.'",
        choices: [
          { label: "I came to see what you're reading.", reply: "'A treatise on the economics of paper towns.' She tilts the cover toward you. 'Chapter three is scandalous.'", fx: { affinity: 6, stat: ['int', 1], memory: 'Asked what Ada was reading' } },
          { label: "What's the book about?", reply: 'She talks for two straight minutes. You understand about sixty percent. It is great.', fx: { affinity: 5, stat: ['int', 1] } },
          { label: 'I was looking for the exit.', reply: "'It's behind you. You walked past it dramatically.' She returns to her page.", fx: { affinity: 1 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Ada pushes a grant application across the desk. 'I need a second pair of eyes. I've written \"groundbreaking\" nine times. Someone has to stop me.'",
        choices: [
          { label: "Let's tighten the argument together.", reply: "You spend an hour on it. By the end she's smiling at the page — and at you. 'That's the best I've written all year.'", fx: { affinity: 7, stat: ['int', 2], memory: 'Helped Ada with her grant' } },
          { label: 'Ten times would really show them.', reply: "Ada laughs out loud, then looks startled. 'Understated. I'm stealing that.'", fx: { affinity: 4, stat: ['int', 1] } },
          { label: "Sorry, I'm not a writer.", reply: "'You noticed the repeated word, didn't you? That makes you a reader.'", fx: { affinity: 3 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Ada sets down her pen. 'I added your name to the acknowledgements. It's... not a small thing, for me.'",
        choices: [
          { label: "I'm honored. Really.", reply: "'Good. Because I meant every footnote.' She slides a rare library card across the desk. 'For when you want somewhere quiet.'", fx: { affinity: 9, flag: 'adaTrust', memory: 'Thanked Ada for the acknowledgement' } },
          { label: 'What does the footnote say?', reply: "She flips the page and reads: 'For listening.' Then she goes pink and closes the folder.", fx: { affinity: 7, stat: ['int', 1], flag: 'adaTrust' } },
        ],
      },
    ],
  },

  bianca: {
    name: 'Bianca Vellum', short: 'Bianca', role: 'Heiress and estate agent at Old Money Estates',
    trait: 'Polished, ambitious, always three moves ahead', want: "To own the town's skyline — and be surprised",
    thread: 'Keys to Better Addresses',
    again: "Bianca is on the phone, pacing the length of her desk. 'One moment, darling — I'm closing something.'",
    againChoices: [{ label: 'Wait quietly', reply: 'She finishes the call and gives you a small, real smile.' }],
    waiting: "'I have viewings until tomorrow. Try not to get into trouble without me.'",
    waitingChoices: [{ label: 'No promises', reply: "'That's the spirit.' She taps her clipboard." }],
    doneLine: "Bianca glances up from her portfolio. 'You're on the list now. Try not to embarrass me.'",
    doneChoices: [{ label: 'I make no promises', reply: "'You're learning.' She hides a smile behind a folder." }],
    beats: [
      {
        minGapDays: 0,
        text: "Bianca is rearranging tiny houses on a scale map. 'Tell me: what makes a property worth owning?'",
        choices: [
          { label: 'The view. Or who you share it with.', reply: "Bianca pauses, one eyebrow lifting. 'Smooth. I'm updating my appraisal notes.'", fx: { affinity: 6, memory: 'Surprised Bianca' } },
          { label: 'Location, always.', reply: "'Correct, if boring. You'd make a decent agent.' She hands you a business card.", fx: { affinity: 5, stat: ['int', 1] } },
          { label: "I wouldn't know. I rent a box.", reply: "'Then we have something in common: you're ambitious enough to be here.' She almost smiles.", fx: { affinity: 3 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Bianca slides a listing photo across the desk. 'The Vellum family has managed your building for years. What's the catch with this place?'",
        choices: [
          { label: "Be honest: the lighting's terrible.", reply: "'Finally, a client with eyes. I'm listing it as \"moody.\"' She taps her pen, pleased.", fx: { affinity: 7, rep: 1, memory: 'Gave Bianca an honest opinion' } },
          { label: 'It looks expensive. I approve.', reply: "'Flattery gets you an invitation. Not the key.' She is definitely keeping score.", fx: { affinity: 4 } },
          { label: "I don't really have time for this.", reply: "Bianca's smile becomes professional. 'Of course. Do make time for the right things.'", fx: { affinity: 1 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Bianca opens a drawer and studies a brass key. 'The management company owes me a favour. A spare key to your building's balcony.'",
        choices: [
          { label: "I'll take it. Thank you.", reply: "'Don't lose it. And do send photos of the skyline at sunset.' She drops the key in your palm.", fx: { affinity: 7, key: 'homeKey', memory: "Accepted Bianca's spare key" } },
          { label: 'Are you sure you can part with it?', reply: "'I own a filing cabinet of them, darling.' She tosses you the key anyway.", fx: { affinity: 5, key: 'homeKey' } },
        ],
      },
      {
        minGapDays: 2,
        text: "Bianca fiddles with a slim violet key fob. 'The counting room at the casino. I keep a spare. I'm choosing to find you trustworthy.'",
        choices: [
          { label: "I won't make you regret it.", reply: "'See that you don't.' She presses the fob into your hand. 'You're becoming a habit. I don't have habits.'", fx: { affinity: 8, key: 'casinoKey', memory: "Given Bianca's casino key" } },
          { label: 'Maybe you should keep it.', reply: "'Careful. That was almost a decent decision.' She smiles and puts it away.", fx: { affinity: 4, rep: 1 } },
        ],
      },
    ],
  },

  crumb: {
    name: 'Crumb', short: 'Crumb', role: 'Street philosopher on the Paperthin corner',
    trait: 'Proud, down on his luck, oddly hopeful', want: 'His lucky eraser back — and someone who treats him like a person',
    thread: 'Stubby & The Long Odds',
    again: 'Crumb is deep in conversation with Gerald the pigeon.',
    againChoices: [{ label: 'Say hi to Gerald', reply: "Gerald coos. Crumb interprets: 'He says hi back.'" }],
    waiting: "'Got an appointment with the sun. Come back tomorrow.'",
    waitingChoices: [{ label: 'Enjoy the sun', reply: "'Always do.' He tips an imaginary hat." }],
    doneLine: "Crumb gives you a lazy salute. 'Same time tomorrow? I'll bring the sandwiches.'",
    doneChoices: [{ label: 'It\'s a date', reply: "'Not a date! Sandwiches!' But he's grinning." }],
    beats: [
      {
        minGapDays: 0,
        text: "Crumb turns a bottle cap over in his fingers. 'You ever lose something that mattered? Not money. Something that mattered.'",
        choices: [
          { label: 'What did you lose?', reply: "'Lucky eraser. Name of Stubby. Pawned it for bus fare years back.' He shrugs like it doesn't still sting.", fx: { trust: 6, memory: 'Heard about Stubby' } },
          { label: 'A few things. I get it.', reply: "'Yeah. I figured you might.' He nods at you differently after that.", fx: { trust: 5 } },
          { label: 'Stuff is just stuff, Crumb.', reply: "'Says someone with a roof,' he mutters, but he doesn't seem angry.", fx: { trust: 1 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Crumb has saved you half a sandwich. 'What's your big plan, huh? Everybody's got one.'",
        choices: [
          { label: "I'm still figuring it out. Day by day.", reply: "'Honest answer. That's the only kind that lasts.' He raises the sandwich like a toast.", fx: { trust: 6, memory: 'Shared a sandwich with Crumb' } },
          { label: 'Get rich. Obviously.', reply: "'Ha! Then remember me when you buy the moon.' He laughs, crumbs everywhere.", fx: { trust: 4 } },
          { label: "I'd rather hear yours.", reply: "'Mine's simple. Get Stubby back. Sit in the park. Let the sun do the rest.'", fx: { trust: 5 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Crumb points at a pigeon with one crooked toe. 'That's Gerald. He's got one bad foot and he still shows up every morning.'",
        choices: [
          { label: "He's my favourite pigeon now.", reply: "'Mine too. Don't tell the others.' He leans back, comfortable. 'Thanks for sticking around, kid.'", fx: { trust: 8, karma: 2, rep: 1, memory: 'Befriended Gerald the pigeon' } },
          { label: 'You named the pigeon?', reply: "'Course I named him. You think I'd let him be nobody?' He feeds Gerald a crumb.", fx: { trust: 5, karma: 1 } },
        ],
      },
    ],
  },

  margin: {
    name: 'Officer Margin', short: 'Officer Margin', role: 'Paperthin PD patrol officer',
    trait: 'Stern, fair, quietly tired', want: 'A town where people look out for each other',
    thread: 'A Badge and a Cup of Coffee',
    again: "Margin is writing a ticket... then looks up and tears it in half.",
    againChoices: [{ label: 'Give him a nod', reply: "'Keep your nose clean,' he says, actually smiling." }],
    waiting: "'On patrol until tomorrow. Stay out of trouble.'",
    waitingChoices: [{ label: 'No promises', reply: "'I'll be watching,' he says, without much heat." }],
    doneLine: "Margin raises his coffee cup in your direction. 'Morning.'",
    doneChoices: [{ label: 'Morning, officer', reply: "'And a quiet one, hopefully.'" }],
    beats: [
      {
        minGapDays: 0,
        text: "Officer Margin rests his elbows on the cruiser. 'Let me ask you something. What do you think this town needs more of?'",
        choices: [
          { label: 'People looking out for each other.', reply: "'Huh. The academy answer, without the academy.' He takes a sip of coffee. 'I can work with that.'", fx: { trust: 7, karma: 1, memory: 'Told Margin the town needs neighbours' } },
          { label: 'Fewer parking tickets, honestly.', reply: "He snorts into his coffee. 'Noted. I'll pass that up the chain.'", fx: { trust: 4 } },
          { label: 'A better police force?', reply: "'Careful. Compliments make me suspicious.' But he's smiling as he says it.", fx: { trust: 3 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Margin waves you over. A stack of lost-property forms teeters on the hood. 'You any good at paperwork? Kidding. Mostly.'",
        choices: [
          { label: "Hand me a pen. I'll help.", reply: "You work through the stack together. 'You know,' he says, 'most folks just walk past.' He slips you a brass key on a Paperthin PD tag.", fx: { trust: 8, flag: 'policeTrust', key: 'policeKey', karma: 1, rep: 1, memory: 'Helped Margin with the paperwork' } },
          { label: "No thanks. Looks like a trap.", reply: "'Wise, actually.' He doesn't hold it against you.", fx: { trust: 2 } },
          { label: "I'd rather hear about the job.", reply: "He talks for ten minutes. Somewhere in there, he admits he likes the quiet mornings best.", fx: { trust: 5 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Margin hands you a flyer for the station's community day. 'If you see trouble, you know where to find me. Or don't find trouble.'",
        choices: [
          { label: "I'll try to keep the peace.", reply: "'That's all I ask.' He taps his badge twice — the closest thing he has to a hug.", fx: { trust: 8, rep: 2, memory: 'Promised Margin to keep the peace' } },
          { label: 'No promises.', reply: "'At least you're honest.' He sips his coffee and watches the street.", fx: { trust: 2 } },
        ],
      },
    ],
  },

  shady: {
    name: 'Shady', short: 'Shady', role: "Proprietor of Shady's Alley",
    trait: 'Wry, cautious, reads people for a living', want: 'Someone who keeps their mouth shut',
    thread: 'The Quiet Sort',
    again: 'Shady is counting something that is definitely not money.',
    againChoices: [{ label: 'Leave him to it', reply: "'Smart,' he murmurs." }],
    waiting: "'Come back tomorrow. Bring your listening ears.'",
    waitingChoices: [{ label: 'They\'re attached', reply: "'Funny. Don't quit your day job.'" }],
    doneLine: "Shady tips his hood an inch. 'Quiet sort. You'll do.'",
    doneChoices: [{ label: 'You\'re not so bad yourself', reply: "'Careful. I have a reputation.'" }],
    beats: [
      {
        minGapDays: 0,
        text: "Shady studies you from under his hood. 'You've been coming around. Quiet types either want something or know something. Which are you?'",
        choices: [
          { label: "Neither. I'm just a good listener.", reply: "'Dangerous answer. Good listeners hear things.' He almost looks impressed.", fx: { trust: 6, memory: 'Showed Shady you listen' } },
          { label: "I want to know what's in the crates.", reply: "'Course you do.' He taps the nearest crate. 'Everything and nothing. That's a free sample.'", fx: { trust: 4 } },
          { label: "I'll be going.", reply: "'Suit yourself.' He turns back to his cat.", fx: { trust: 1 } },
        ],
      },
      {
        minGapDays: 1,
        text: "Shady beckons you behind a stack of crates. 'There's a key in my pocket to the loading dock. I only give it to people who don't ask stupid questions.'",
        choices: [
          { label: "Your secret's safe with me.", reply: "'We'll see.' He presses a cold iron key into your hand. 'Don't make me come looking for it.'", fx: { trust: 8, flag: 'shadyFriend', key: 'alleyKey', memory: "Kept Shady's secret" } },
          { label: "What's the catch?", reply: "'There's always a catch. This one's called trust. Take it or leave it.' He keeps the key.", fx: { trust: 4, stat: ['int', 1] } },
          { label: "I don't want your key.", reply: "'Even better. No strings, no debt.' He nods once, slow.", fx: { trust: 3, karma: 1 } },
        ],
      },
      {
        minGapDays: 2,
        text: "Shady flips a card through his fingers. 'My back office has a ledger. Every name in Paperthin, one page each. What would you write on yours?'",
        choices: [
          { label: 'Someone who keeps their word.', reply: "'Then we're going to get along.' He lets you behind the counter for the first time.", fx: { trust: 8, memory: 'Gave Shady your word' } },
          { label: "Nothing. I'm not a page in a ledger.", reply: "'Hah. Maybe that's the smartest thing anyone's said in this alley.'", fx: { trust: 5 } },
          { label: 'Ask me again next week.', reply: "'I will.' He tucks the card back into his sleeve.", fx: { trust: 4 } },
        ],
      },
    ],
  },
};

export function dayNumber(state) { return Math.floor(state.absMinutes / 1440) + 1; }

// Add story state to older saves without disturbing existing progress.
export function ensureStory(state) {
  if (!state) return null;
  if (!state.story || typeof state.story !== 'object') state.story = { npcs: {} };
  if (!state.story.npcs || typeof state.story.npcs !== 'object') state.story.npcs = {};
  for (const id of CHARACTER_IDS) {
    const n = state.story.npcs[id];
    if (!n || typeof n !== 'object') {
      state.story.npcs[id] = { beat: 0, lastBeatDay: -1, lastTalkDay: -1, lastChoice: null, trust: 0, memories: [] };
    } else {
      if (!Number.isFinite(n.beat) || n.beat < 0) n.beat = 0;
      if (!Number.isFinite(n.lastBeatDay)) n.lastBeatDay = -1;
      if (!Number.isFinite(n.lastTalkDay)) n.lastTalkDay = -1;
      if (!Number.isFinite(n.trust)) n.trust = 0;
      if (!Array.isArray(n.memories)) n.memories = [];
    }
  }
  if (state.flags && typeof state.flags === 'object' && !state.flags.keys) state.flags.keys = {};
  return state.story;
}

export function blankStory() {
  const npcs = {};
  for (const id of CHARACTER_IDS) npcs[id] = { beat: 0, lastBeatDay: -1, lastTalkDay: -1, lastChoice: null, trust: 0, memories: [] };
  return { npcs };
}

const resolveText = (t, state, ns) => (typeof t === 'function' ? t(state, ns) : t);

// Raw current node (includes choice fx data for sim.js).
export function rawTalkNode(state, npcId) {
  const arc = CHARACTERS[npcId];
  if (!arc) return null;
  const story = ensureStory(state);
  const ns = story.npcs[npcId];
  const day = dayNumber(state);
  if (ns.lastTalkDay === day && ns.beat > 0) {
    return { kind: 'again', beat: ns.beat, total: arc.beats.length, text: arc.again, choices: arc.againChoices, raw: true };
  }
  if (ns.lastTalkDay === day) {
    return { kind: 'again', beat: ns.beat, total: arc.beats.length, text: arc.again, choices: arc.againChoices, raw: true };
  }
  const beat = arc.beats[ns.beat];
  if (!beat) {
    return { kind: 'done', beat: ns.beat, total: arc.beats.length, text: arc.doneLine, choices: arc.doneChoices, raw: true };
  }
  const gap = beat.minGapDays ?? 1;
  if (ns.lastBeatDay >= 0 && day < ns.lastBeatDay + gap) {
    const nextDay = ns.lastBeatDay + gap;
    return { kind: 'waiting', beat: ns.beat, total: arc.beats.length, text: arc.waiting, choices: arc.waitingChoices, raw: true, nextDay };
  }
  return { kind: 'beat', beat: ns.beat, total: arc.beats.length, text: resolveText(beat.text, state, ns), choices: beat.choices, raw: true };
}

export function talkSummary(state, npcId) {
  const arc = CHARACTERS[npcId];
  if (!arc) return null;
  const story = ensureStory(state);
  const ns = story.npcs[npcId];
  const total = arc.beats.length;
  const done = ns.beat >= total;
  const day = dayNumber(state);
  const beat = arc.beats[ns.beat];
  const gap = beat ? (beat.minGapDays ?? 1) : 0;
  const nextDay = beat && ns.lastBeatDay >= 0 ? ns.lastBeatDay + gap : 0;
  const waiting = !!beat && nextDay > day;
  return {
    npc: npcId, name: arc.name, short: arc.short, trait: arc.trait, want: arc.want, thread: arc.thread,
    beat: Math.min(ns.beat, total), total, done, waiting, nextDay, trust: ns.trust,
    lastChoice: ns.lastChoice, memories: ns.memories.slice(-4),
    status: done ? 'Thread complete' : waiting ? `Next part on Day ${nextDay}` : `Part ${ns.beat + 1} of ${total}`,
  };
}

// Called by sim.onNewDay: which characters have a new thread beat waiting today?
export function readyThreadsToday(state) {
  const story = ensureStory(state);
  const day = dayNumber(state);
  const out = [];
  for (const id of CHARACTER_IDS) {
    const arc = CHARACTERS[id];
    const ns = story.npcs[id];
    if (ns.beat <= 0 || ns.beat >= arc.beats.length) continue;
    const beat = arc.beats[ns.beat];
    const gap = beat.minGapDays ?? 1;
    if (day >= ns.lastBeatDay + gap) out.push({ npc: id, name: arc.short, thread: arc.thread });
  }
  return out;
}
