// One continuous performance per character. The next visit remembers the previous decision.
// Each chapter has an opening, two possible follow-ups and two conclusions.
// From chapter two there are two openings. The final three lines are for return visits.
(function(root) {
const scripts = {
  kit: [
    'A seat by the window',
    [
      'Hey, new neighbor. Got a second? They\'re cutting the midnight bus. That\'s the only warm place I get to write.',
      'A petition? What do I put at the top? Dear people who sleep indoors?',
      'You\'d read my stuff? Even the one about the pigeon with a mortgage?',
      'All right. I\'ll put a poem on every empty seat tonight. Let\'s see who reads it.',
      'Maybe you\'re right. I\'ll keep the good pages in my coat.',
      'Somebody wrote back! In pencil. Right under my last line. Should I look for them?',
      'I kept the pages. Then I woke up with someone else\'s poem in my pocket. Should I look for them?',
      'Oh, a personal ad. Desperately seeking someone with appalling handwriting. What if they\'re shy?',
      'Leave another verse? That\'s practically flirting. Do I sign it?',
      'There. Signed. First time I\'ve put my name on anything in years.',
      'No name, then. Just a little drawing of a pigeon.',
      'The driver called me Kit today. Turns out she wrote the poem. She\'s got an offer for us.',
      'The driver drew a second pigeon next to mine. She wrote the poem! She\'s got an offer for us.',
      'She wants us to read on the last bus. I shake when people look at me. Any ideas?',
      'She\'ll keep the heater on till dawn if I do a reading. How do I get through that?',
      'You and me, alternating lines. I\'ll take the odd ones. Obviously.',
      'Through the driver\'s microphone, behind the curtain. I think I could do that.',
      'I still ride at midnight. Want to hear what I\'m working on?',
      'Two birds bought a house on a wire. The rent was high. The view was higher.',
      'Just sit here a minute, then. Quiet\'s hard to come by.'
    ]
  ],
  sol: [
    'Table for two',
    [
      'Mind watching my breakfast? Dispatch keeps calling. My little sister was supposed to meet me here an hour ago.',
      'She\'s twelve. She knows the way. Am I allowed to worry yet?',
      'She did leave a note. Says she\'s done eating alone. Am I really that bad?',
      'I\'ll trade my next shift. She deserves a whole morning.',
      'I\'ll bring her along on my rounds. She ought to know where I go.',
      'Got the morning off. She showed up in a tiny paramedic uniform. Guess what she wants.',
      'She rode with me yesterday. Had a hundred questions, then one that stopped me cold.',
      'She wants to know why I couldn\'t save Dad. What would you tell her?',
      'She asked if I get scared like Dad did. What am I supposed to say?',
      'I\'ll tell her the truth. I miss him too.',
      'Maybe we could start with a good memory. He made pancakes shaped like whales.',
      'We both cried into our cereal. Then she gave me a list. Top item? Sundays together.',
      'We made pancakes. They looked like feet. Now she wants every Sunday together.',
      'I\'d have to give up the weekend bonus. Think we can make it work?',
      'I could ask the team to cover. Am I asking too much?',
      'Done. You\'re invited, by the way. Bring syrup.',
      'I\'ll start with every other week. A promise I can actually keep.',
      'I\'ve got ten minutes before my next call. Breakfast?',
      'Scoot over. The best seats are by the ketchup.',
      'Rain check, then. Take care on the crossings.'
    ]
  ],
  mia: [
    'The last page',
    [
      'Somebody keeps tearing the last page out of our books. Today I caught him. He\'s eight.',
      'Ban a kid from the library? What\'s next, arresting ducks for loitering?',
      'I did ask why. He says endings make people leave. What do I do with that?',
      'I\'ll give him a blank page. Let him decide who stays.',
      'I\'ll sit and read with him. Right to the bitter end.',
      'He wrote an ending. The hero misses her bus and stays forever. Sound familiar?',
      'We finished the book together. He asked me if I was leaving too. How did he know?',
      'I got a job offer across the water. Twice the pay. Would you take it?',
      'It\'s a floating library. I\'d be away six months. Should I go?',
      'I\'ll take the job. I\'ve never even slept on a boat.',
      'I\'ll stay. But I want a library that moves.',
      'I signed on. The captain gave me one crate for books. One! What goes in it?',
      'I\'m turning the midnight bus into a library. I\'ve got one shelf. What goes on it?',
      'The classics? Even the ones where everyone dies?',
      'Local writers? Even the guy who writes about pigeons?',
      'We\'ll start with his story. He can read the last page himself.',
      'I\'ll leave one space empty. For a book we haven\'t written yet.',
      'I\'m sorting returns. Want a recommendation?',
      'Try the one with your name in the margins. I kept thinking of you.',
      'Fine. But I\'m renewing your card anyway.'
    ]
  ],
  rex: [
    'The fall guy',
    [
      'You ever watch a guy fall through a window and think, man, I hope he gets a credit?',
      'That was me in the car commercial. They credited the car. Should I complain?',
      'Yeah, I know what I signed. Think they\'d let me do a scene with words?',
      'I\'m going back tomorrow. I want a line. Just one.',
      'I\'ll shoot my own scene. My cousin has a camera. And a window.',
      'They gave me a line! It\'s just the word goodbye. Can I run it by you?',
      'We filmed my scene. I\'m great till I have to say goodbye. Can we practice?',
      'Goodbye. Too much? My face is doing something weird.',
      'Goodbye! See? It comes out like I\'m selling tires. Any tips?',
      'I\'ll picture my brother leaving on the last bus. Yeah. That\'ll do it.',
      'I\'ll say it like a joke. People do that when they\'re scared.',
      'I thought about my brother and lost it. They kept the take. Should I show him?',
      'They laughed, then the whole room went quiet. My brother wants to see it.',
      'We haven\'t spoken in three years. What if he doesn\'t pick up?',
      'He thinks I blame him for leaving. How do you even start that call?',
      'Hey, it\'s me. I miss you. Yeah. I can say that.',
      'Two tickets in the mail. I\'ll save him a seat.',
      'Got a new trick. Wanna see?',
      'Watch closely. I can fall for somebody standing perfectly still.',
      'Smart. The insurance only covers me.'
    ]
  ],
  lux: [
    'Dead air',
    [
      'Listen to this beat. Hear that hiss? That\'s the brakes on the midnight bus. They\'re killing my favorite instrument.',
      'A protest song? You want me to rhyme transit with pants fit?',
      'Sample the driver? She only says move back. Is that enough?',
      'I\'m making a track out of the whole route. Everybody gets four bars.',
      'Fine. Just me and the brakes. No guest stars.',
      'The passengers sound incredible. Then somebody sent a tape with my mother\'s voice on it.',
      'I isolated the hiss and heard my mother singing in the background. I nearly dropped the deck.',
      'She used to busk outside the station. Should I let people hear her?',
      'We haven\'t talked since I quit piano. Should I call before I play it?',
      'I\'ll call. If she picks up, you\'re doing the talking.',
      'I\'ll keep that cut for myself. Some things stay off the air.',
      'Guess who answered on the first ring? Now she wants a spot in my set.',
      'I took her voice out. Then she showed up at sound check. With a keyboard.',
      'A duet with my mother. Can you imagine my reputation?',
      'She only knows waltzes. How am I supposed to dance to that?',
      'Okay. One, two, three. One, two, three. Oh, that\'s filthy.',
      'I\'ll let her open. First time I\'ve ever shared the lights.',
      'You\'re back. Taking requests till the roof caves in.',
      'A slow one? Dangerous. Somebody might catch feelings.',
      'Bass it is. Hold on to your fillings.'
    ]
  ],
  pip: [
    'Lost and found',
    [
      'Somebody turned in a whole bus stop. Bench, sign, timetable. Where do I even file that?',
      'Stolen property, right? Then why did the city report it missing six months ago?',
      'A prank? The kids who carried it in were crying. What do you think I should do?',
      'I\'ll check the old route maps. Off the clock.',
      'I\'ll ask the night driver. She knows every curb in town.',
      'Checked the maps. That stop serves the night clinic. On paper, the clinic doesn\'t exist.',
      'The driver says it\'s the stop for the night clinic. City says there\'s no clinic there.',
      'Budget office says it\'s a clerical error. Should I put my name on the complaint?',
      'Funny thing. My captain signed the closure order. Should I go over his head?',
      'I\'ll file it. If they stick me on parking duty, I\'m coming for your scooter.',
      'I\'ll get the nurses to sign instead. Hard to misplace a whole ward.',
      'My complaint came back stamped urgent. In my own handwriting. I\'ve been assigned my own case.',
      'Thirty nurses signed. The city put the bench back. Facing a wall.',
      'I have one evening to fix this before the vote. Who do we call?',
      'I could move it myself, but that won\'t save the route. Who do we call?',
      'Local radio. Good. Let them explain it with a microphone in their face.',
      'The clinic, then. We\'ll walk the whole council there in the dark.',
      'No emergencies today. Care to test my detective skills?',
      'You\'ve got sugar on your sleeve. Another double bun?',
      'All right. You have the right to remain mysterious.'
    ]
  ],
  jo: [
    'Return address',
    [
      'Last delivery of the day. Tiny blue box. My name on the label, in my dad\'s handwriting.',
      'Open it? He left ten years ago. What if it\'s just another excuse?',
      'Return to sender? The address is a bench on the pier. Do I really go back there?',
      'Here goes. It\'s a bell. From my first bike.',
      'I\'ll sit on the box for a night. Figuratively. I broke a lamp that way.',
      'I rang that bell at the pier. A guy on a tandem rang back. Guess who.',
      'I finally opened it. A bike bell. And a ticket to the pier where Dad\'s waiting.',
      'He wants to ride the old delivery route together. Do I owe him that?',
      'He says he can explain everything in one lap. Should I hear him out?',
      'One lap. I\'ll steer. Last time he took the lead we lost a decade.',
      'I\'ll ask for a letter. I need time to read between the lines.',
      'We rode till sunrise. Turns out he kept every postcard I ever sent.',
      'His letter came. He kept every postcard I ever sent. Even the rude ones.',
      'He\'d like to see me next week. What if he disappears again?',
      'He wants a second chance. I want a spare tire and a nap. Am I being unfair?',
      'Coffee next Tuesday. If he\'s late, we split the pastries.',
      'I\'ll take the week off. Let him wait for a change.',
      'Race you to the corner?',
      'On three! One, two... oh, you\'re fast!',
      'Fair enough. My knees just sent you a thank you card.'
    ]
  ],
  zip: [
    'Soft opening',
    [
      'You didn\'t see me carrying a sack of flour. Got it? My crew thinks I lift for fun.',
      'Yeah, I bake. Laugh and you\'re getting the burnt ones. Can you keep a secret?',
      'You smelled the cinnamon? Great. The whole block knows. What do I tell the crew?',
      'I\'ll tell them. If anybody laughs, no frosting.',
      'Midnight deliveries only. You\'re my first regular.',
      'I told the crew. They want matching aprons. I think I\'ve lost control.',
      'My secret bakery lasted one night. Someone followed the trail of icing.',
      'Now the landlord wants a cut. Think I should rent a real kitchen?',
      'I\'ve got forty orders and one tiny oven. Where am I gonna bake all that?',
      'I\'ll ask the burger place for the night shift. Don\'t tell them I said please.',
      'I\'ll put the whole crew to work. Everyone\'s got an oven, right?',
      'The burger place gave us a trial run. We sold out before midnight.',
      'We baked in six kitchens. Half the rolls came out square. People loved them.',
      'There\'s one left. The kid who used to pick on me wants it. What do I charge?',
      'My old rival\'s in line. Says he hasn\'t eaten today. What\'s the price?',
      'On the house. But he\'s doing dishes.',
      'Double. And I\'ll slip a second one in the bag.',
      'Back for more punishment? I mean pastries.',
      'Extra icing. You look like you could use a win.',
      'Plain it is. You\'re tougher than you look.'
    ]
  ],
};
root.Scripts = scripts;
const answers = {
  kit: [
    'What about a petition?', 'Can I read your poems?', 'Let the passengers read them.',
    'Keep them safe for now.', 'Put an ad in the paper.', 'Leave a verse on the seat.', 'Sign your name.',
    'Give them a clue instead.', 'What’s the offer?', 'What’s in it for us?', 'I’ll read with you.',
    'Read from behind a curtain.', 'Let’s hear it.', 'Can we sit quietly?'
  ],
  sol: [
    'Is she old enough to come alone?', 'Did she say anything?', 'Take the morning off.',
    'Let her see you at work.', 'Does she ask about your dad?', 'Does she worry about you?',
    'Tell her what hurts.', 'Tell her a happy story.', 'Can you afford that?', 'Who could cover for you?',
    'Make Sundays yours.', 'Start small. Keep your word.', 'Save me a seat.', 'Next time.'
  ],
  mia: [
    'Ban him for a week.', 'Have you asked why?', 'Let him rewrite the ending.',
    'Read the last page together.', 'You got the offer?', 'Where are you going?', 'Take the leap.',
    'Bring the adventure here.', 'A few classics.', 'What about local writers?',
    'Give that kid the first word.', 'Keep a space for our story.', 'Pick something for me.',
    'I’m still reading the last one.'
  ],
  rex: [
    'Was that you in the ad?', 'You did sign a contract.', 'Ask for a speaking part.', 'Make your own movie.',
    'Show me what you’ve got.', 'Give me the loud version.', 'Who do you miss?', 'Hide the hurt in a joke.',
    'Call him right now.', 'How did you leave things?', 'Start with “I miss you.”',
    'Invite him to the premiere.', 'Impress me.', 'Maybe another day.'
  ],
  lux: [
    'Write a protest song.', 'Record the driver too.', 'Give everyone a solo.',
    'Just the hiss. Keep it spare.', 'Where did she sing?', 'Do you still talk?', 'Ask her first.',
    'Keep this one private.', 'A family reunion on stage?', 'What does she play?', 'Try it together.',
    'Give her the opening slot.', 'Something slow.', 'Make the windows shake.'
  ],
  pip: [
    'Sounds like theft.', 'A student prank?', 'Check the old maps.', 'Talk to the driver.',
    'What does the city say?', 'Who signed the order?', 'File it under your name.', 'Ask the nurses to sign.',
    'How much time do we have?', 'Forget the bench. Save the bus.', 'Go live on the radio.',
    'Make the council walk it.', 'What can you deduce?', 'No interrogations today.'
  ],
  jo: [
    'Open it.', 'Send it back.', 'Let’s open it together.', 'Sleep on it.', 'Does he want a ride?',
    'Does he have an explanation?', 'One lap. Your terms.', 'Get it in writing.', 'Will you see him again?',
    'What do you want?', 'Try one coffee.', 'Take some space.', 'You’re on!', 'Let’s walk.'
  ],
  zip: [
    'What are you baking?', 'You smell like cinnamon.', 'Tell them the truth.', 'Deliver after dark.',
    'You’ll need a proper kitchen.', 'How many orders?', 'Borrow the burger grill.', 'Get the crew involved.',
    'Any left for the neighborhood?', 'Who’s next in line?', 'Free if he helps out.',
    'Charge double. Be generous.', 'Load mine up.', 'Plain, please.'
  ]
};
const outcomes = {
  kit: ['Reading together', 'A voice behind the curtain'],
  sol: ['Sunday breakfasts', 'Alternate Sundays'],
  mia: ['A child’s first reading', 'An empty space for us'],
  rex: ['Calling his brother', 'Two tickets sent'],
  lux: ['A family duet', 'A solo opening'],
  pip: ['The radio appeal', 'A midnight walk'],
  jo: ['Coffee with Dad', 'A week to think'],
  zip: ['Doing dishes', 'A double helping']
};
function scene(s, id) {
  const record = s.stories?.[id] || {chapter: 0, trust: 0};
  const {chapter: n, last = 0} = record;
  const start = [0, 5 + last, 11 + last, 17][n];
  return {
    record,
    start,
    title: scripts[id][0],
    lines: scripts[id][1],
    choices: answers[id].slice(n * 4, n * 4 + 4),
    follow: [1, 7, 13, null][n],
    reply: [3, 9, 15, 18][n],
    outcome: n === 3 ? outcomes[id][last] : ''
  };
}
function resolve(s, id, [first = 0, last = 0] = []) {
  const {record, reply} = scene(s, id);
  const {chapter: n} = record;
  const close = s.friends.includes(id) || s.given[id] || s.partner === id;
  const empathy = {kit: 1, sol: 1, mia: 1, rex: 0, lux: 1, pip: 0, jo: 1, zip: 0}[id];
  const trust = (n < 3 && first === empathy ? 2 : 1) + (close ? 1 : 0);
  s.stories[id] = {
    chapter: Math.min(3, n + 1),
    trust: Math.min(record.trust + trust, 10),
    last: n === 3 ? record.last : last,
    first,
    day: s.day
  };
  if (s.bond[id] !== undefined) s.bond[id] = Math.min(100, s.bond[id] + 6 + trust + (last === 0 ? 1 : 0));
  return {
    line: scripts[id][1][reply + last],
    trust,
    bonus: n === 2 ? (last ? {intelligence: 2} : {rep: 3}) : {}
  };
}
// Three regulars can keep the midnight route running. Late supporters count too.
function supporters(s) {
  return Object.values(s.stories || {}).filter(r => r.chapter === 3 && r.trust >= 4).length;
}
root.Story = {
  supporters,
  scene,
  resolve
};
})(typeof module === 'object' ? module.exports : window);
