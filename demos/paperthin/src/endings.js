// Endings: priority-ordered, data-driven, pure. Every ending reachable (see test/sim.mjs).
import { LADDERS, ROMANCE, LIFER_DAYS, DAY } from './data.js';
import { netWorth } from './wealth.js';

function careerTitle(state) {
  const parts = [];
  for (const lid of Object.keys(LADDERS)) {
    const j = state.jobs[lid];
    if (j.employed) parts.push(LADDERS[lid].titles[j.level]);
  }
  return parts.length ? parts.join(' / ') : 'Unemployed';
}
function partnerName(state) {
  return state.spouse ? ROMANCE[state.spouse].name.split(' ')[0] : null;
}

// Each ending: id, title, icon, priority, when(ctx), text(ctx)
// ctx = { state, nw, career, partner }
export const ENDINGS = [
  {
    id: 'leaving_town', title: 'Leaving Town For Good', icon: '🚌', priority: 1,
    when: ({ state }) => !!state.flags.leftTown,
    text: ({ nw, career, partner }) => {
      let t = 'You bought a one-way ticket and watched Paperthin shrink in the rear window. ';
      if (nw >= 100000) t += 'You left with a small fortune and a big smirk. ';
      else if (nw >= 20000) t += 'You left with a healthy bank balance and no regrets. ';
      else if (nw < 500) t += 'You left with lint in your pockets and a story in your heart. ';
      else t += 'You left with enough to start over somewhere new. ';
      t += career !== 'Unemployed' ? `Your last job title was "${career}". ` : '';
      t += partner ? `${partner} waves from the platform... wait, no, that's a pigeon. ` : '';
      return t + 'Somewhere, another town is about to meet a stick figure with something to prove.';
    },
  },
  {
    id: 'president', title: 'President', icon: '🏛️', priority: 2,
    when: ({ state }) => state.politics === 'president',
    text: ({ partner }) => 'From a cramped box apartment to the highest office in the land. You stood on the steps of the Capital, ' +
      'looked the nation in its paper-white eyes and promised them a better tomorrow — and, against all odds, meant it. ' +
      (partner ? `${partner} holds the Bible at the inauguration and cries happy ink. ` : 'You dance alone at the ball, but you dance magnificently. ') +
      'Historians will call your rise improbable, honest and eerily well-groomed for a stick figure.',
  },
  {
    id: 'castle', title: 'Lord of Castle Inkheart', icon: '🏰', priority: 3,
    when: ({ state }) => !!state.properties.castle,
    text: ({ nw, partner }) => 'Castle Inkheart is yours: 94 rooms, a moat, three extremely confused ghosts and a drawbridge that squeaks ' +
      'in a way that sounds suspiciously like your bank balance. ' +
      (partner ? `You and ${partner} rattle around the great hall together, rich in every way that matters. ` : 'You walk the battlements alone, but the echo is very flattering. ') +
      `You spent your way to the top of the entire town's price list — a net worth of $${Math.round(nw).toLocaleString()} and a castle to show for it. ` +
      'Peasants (the other stick figures) line up for tours.',
  },
  {
    id: 'lifer', title: 'Lifer', icon: '⛓️', priority: 4,
    when: ({ state }) => state.crime.record >= 4 || state.crime.totalJailDays >= LIFER_DAYS,
    text: ({ state }) => `You always said you'd never get caught. You were right ${state.crime.arrests - 1 > 0 ? state.crime.arrests - 1 + ' times' : 'for a while'}. ` +
      `Now you have a favourite cellmate, a nickname involving a number, and a job making licence plates. ` +
      `Between you, you've served ${state.crime.totalJailDays} days and counting. The bars are cold, but at least the rent is free.`,
  },
  {
    id: 'crime_boss', title: 'Crime Boss of Paperthin', icon: '🕶️', priority: 5,
    when: ({ state, nw }) => state.karma <= -35 && nw >= 40000 &&
      (state.crime.record >= 2 || state.heat >= 40) && state.crime.committed >= 8,
    text: ({ nw, partner }) => 'From small-time pickpocket to the figure every shady sketch in town whispers about. ' +
      'Nobody moves contraband, cars or "pre-owned" watches without your nod. ' +
      (partner ? `${partner} runs the bar side of the operation and scares people more than you do, somehow. ` : '') +
      `The police know exactly what you are — and still eat lunch at your club. Net worth: $${Math.round(nw).toLocaleString()}. ` +
      'You are officially the worst thing to happen to Paperthin, and the most successful.',
  },
  {
    id: 'honest_ceo', title: 'Honest CEO', icon: '💼', priority: 6,
    when: ({ state }) => isCeo(state) && state.crime.record === 0 && state.heat < 20 && state.karma >= 0,
    text: ({ partner }) => 'You started sorting mail in the basement of Birocorp Tower and retired at the corner office at the top, ' +
      'and you never once took a shortcut, a bribe or a stapler. Under your leadership, profits went up and nobody was mysteriously ' +
      '"let go". ' +
      (partner ? `You share the corner office view with ${partner}, who visits at lunch. ` : '') +
      'Business magazines call you "refreshingly boring", which is the nicest thing they have ever said about anyone.',
  },
  {
    id: 'corporate_shark', title: 'Corporate Shark', icon: '🦈', priority: 7,
    when: ({ state }) => isCeo(state),
    text: ({ state, partner }) => 'You clawed your way to CEO of Birocorp Tower, and skeletons fell out of every closet on the way up. ' +
      'You outsourced the pensions, rebranded the layoffs as "sunny-sizing", and gave yourself a bonus for it. ' +
      (partner ? `${partner} admires the yacht; the yacht admires ${partner}. ` : '') +
      (state.crime.record > 0 ? `Your ${state.crime.record} conviction${state.crime.record > 1 ? 's' : ''} somehow made you more popular with the shareholders. ` : '') +
      'The board loves you. The staff have a dartboard with your face on it, which is a kind of love too.',
  },
  {
    id: 'hero', title: 'Beloved Local Hero', icon: '🌟', priority: 8,
    when: ({ state }) => state.karma >= 60 && state.rep >= 70 && state.crime.record === 0 && state.heat < 20,
    text: ({ partner }) => 'You gave until it hurt, helped Crumb off the street, served the community and never once broke the law. ' +
      'They named a park bench after you. Then a park. Then a sandwich at Burger Blot ("The Good Deed", extra napkins). ' +
      (partner ? `You share every good deed with ${partner}, which officially makes you the most annoying couple in Paperthin. ` : '') +
      'Statues are proposed. The city settles on a mural, since you are very easy to draw.',
  },
  {
    id: 'married_settled', title: 'Married and Settled', icon: '💍', priority: 9,
    when: ({ state, nw }) => !!state.spouse && nw >= 15000 && state.karma >= -10,
    text: ({ state, partner, nw }) => {
      const npc = ROMANCE[state.spouse];
      return `You and ${partner} built something real: a home, a routine, a shared Netflix password and a healthy $${Math.round(nw).toLocaleString()} in assets. ` +
        `Mornings are ${npc.name.split(' ')[0]}'s terrible coffee; evenings are the two of you on the sofa you actually paid for. ` +
        'It isn\'t a fairytale castle — well, unless you bought one — it\'s better: a life. Your stick-figure heart is full.';
    },
  },
  {
    id: 'broke_drunk', title: 'Broke Drunk', icon: '🍺', priority: 10,
    when: ({ state, nw }) => nw < 1500 && state.life.drinks >= 20 && state.karma <= 10,
    text: ({ state }) => `The Velvet Eraser knows your order before you sit down. It should — you've ordered ${state.life.drinks} drinks in your time. ` +
      'Your wallet is a rumour, your career is a shrug, and your bar tab is the most stable relationship you have. ' +
      'The bartender pours one on the house and says, gently, "Go home, champ." You are home. This is it.',
  },
  {
    id: 'ordinary', title: 'An Ordinary Life', icon: '✏️', priority: 11,
    when: () => true,
    text: ({ state, nw, career, partner }) => {
      const as = career === 'Unemployed' ? 'without a steady job'
        : `as ${/^[aeiou]/i.test(career) ? 'an' : 'a'} ${career.toLowerCase()}`;
      let t = `You lived ${Math.floor(state.absMinutes / DAY) + 1} days in Paperthin ${as}`;
      t += `, ended with $${Math.round(nw).toLocaleString()} to your name and stats of ${Math.floor(state.stats.str)} / ${Math.floor(state.stats.int)} / ${Math.floor(state.stats.cha)}. `;
      if (partner) t += `${partner} stuck with you through it all, which is honestly worth more than the money. `;
      if (state.karma >= 25) t += 'You were one of the good ones, mostly. ';
      else if (state.karma <= -25) t += 'You were a menace, occasionally, in small ways. ';
      else t += 'You never did figure out what you wanted to be. ';
      t += 'No castle, no cell, no crown — just a stick figure who made a small, decent mark. That\'s rare too.';
      return t;
    },
  },
];

function isCeo(state) {
  const j = state.jobs.office;
  return j.employed && j.level === 4;
}

export function computeEnding(state) {
  const ctx = {
    state,
    nw: netWorth(state),
    career: careerTitle(state),
    partner: partnerName(state),
  };
  for (const e of ENDINGS) {
    if (e.when(ctx)) return e.id;
  }
  return 'ordinary';
}

export function endingById(id) {
  return ENDINGS.find(e => e.id === id) || ENDINGS[ENDINGS.length - 1];
}

// Resolved ending text for the UI (title, icon, narrative).
export function endingInfo(state, id) {
  const e = endingById(id || state.ending);
  const ctx = {
    state,
    nw: netWorth(state),
    career: careerTitle(state),
    partner: partnerName(state),
  };
  return { id: e.id, title: e.title, icon: e.icon, text: e.text(ctx) };
}

export function runSummary(state) {
  const jobList = [];
  for (const lid of Object.keys(LADDERS)) {
    const j = state.jobs[lid];
    if (j.employed) jobList.push(`${LADDERS[lid].titles[j.level]} at ${LADDERS[lid].label}`);
  }
  return {
    days: Math.floor(state.absMinutes / DAY) + 1,
    ending: state.ending,
    stats: { str: Math.floor(state.stats.str), int: Math.floor(state.stats.int), cha: Math.floor(state.stats.cha) },
    karma: Math.round(state.karma),
    heat: Math.round(state.heat),
    rep: Math.round(state.rep),
    record: state.crime.record,
    jailDays: state.crime.totalJailDays,
    netWorth: Math.round(netWorth(state)),
    cash: Math.round(state.cash),
    bank: Math.round(state.bank),
    career: jobList.length ? jobList.join('; ') : 'Unemployed',
    politics: state.politics,
    spouse: state.spouse ? ROMANCE[state.spouse].name : null,
    drinks: state.life.drinks,
    gambled: Math.round(state.life.gambled),
    romance: Object.fromEntries(Object.keys(ROMANCE).map(id => [id, state.npcs[id].stage])),
  };
}
