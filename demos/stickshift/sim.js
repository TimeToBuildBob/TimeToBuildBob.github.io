// The whole run is JSON data. Store the PRNG state alongside it so a save
// resumes the same card table, fight, daily event and market sequence.
(function(root) {
const {places, people, jobs, events, names, endings, gear, worth} = root.City;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const money = v => '$' + v.toLocaleString('en-US');
const time = t => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
const area = s => places[s.location].area;
const open = (s, id) => s.time >= places[id].open && s.time < places[id].close;
const at = (s, id) => people[id].schedule[s.time < 780 ? 0 : s.time < 1140 ? 1 : 2];
const capacity = s => 100 + (s.items.bed ? 18 : 0) + (s.items.sofa ? 12 : 0) + s.house * 12;
const titles = ['Resident', 'Councilor', 'Mayor', 'President'];
const vehicle = ['On foot', 'Scooter', 'Roadster'];
function random(s, n) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return Math.floor(s.seed / 4294967296 * n);
}
function arrive(s, id) {
  s.room = null;
  const p = places[id];
  s.location = id;
  s.x = p.x;
  s.y = p.y + 24;
}
// A version-one coordinate may now be underwater or inside a building.
// Retain the old address, pending choices, time, money and random sequence.
function restore(data) {
  if (!data || !places[data.location]) return;
  if (data.version === 1) {
    arrive(data, data.location);
    data.postcards = [];
    data.version = 2;
  }
  if (data.version === 2) {
    data.stories ??= {};
    data.photos ??= [];
    if (!root.Layout.walkable(area(data), data.x, data.y)) arrive(data, data.location);
    return data;
  }
}
function create(seed = Date.now()) {
  const s = {
    version: 2,
    postcards: [],
    photos: [],
    seed: seed >>> 0,
    day: 1,
    time: 420,
    energy: 100,
    cash: 55,
    bank: 0,
    shares: 0,
    stock: 50,
    fizz: 0,
    price: 32,
    assets: 0,
    income: 0,
    expenses: 0,
    strength: 1,
    intelligence: 1,
    charm: 1,
    karma: 0,
    law: 0,
    rep: 0,
    heat: 0,
    crimes: 0,
    arrests: 0,
    fines: 0,
    jail: 0,
    jobs: {burger: 0, dock: 0, office: 0},
    shifts: {burger: 0, dock: 0, office: 0},
    items: {},
    car: 0,
    house: 0,
    title: 0,
    bond: {mia: 0, rex: 0, lux: 0, sol: 0},
    gifts: {},
    given: {},
    dates: {},
    partner: '',
    married: false,
    friends: [],
    quests: {kit: 0, zip: 0, jo: 0, pip: 0},
    drinks: 0,
    wins: 0,
    tickets: 0,
    stories: {},
    daily: {},
    event: null,
    duel: null,
    cards: null,
    ending: '',
    distance: 0,
    log: []
  };
  arrive(s, 'home');
  return s;
}
// Route all cash changes through one ledger, including transfers to savings.
function add(s, mods) {
  for (const [key, value] of Object.entries(mods)) {
    if (key === 'cash') {
      s.cash += value;
      if (value > 0)
        s.income += value;
      else
        s.expenses -= value;
    } else if (key === 'energy')
      s.energy = clamp(s.energy + value, 0, capacity(s));
    else if (key === 'karma' || key === 'law')
      s[key] = clamp(s[key] + value, -100, 100);
    else
      s[key] = clamp(s[key] + value, 0, 100);
  }
}
function train(s, stat, bonus = 0) {
  const item = {strength: 'shoes', intelligence: 'book', charm: 'mic'}[stat];
  const extra = {strength: '', intelligence: 'desk', charm: 'lamp'}[stat];
  const gain = (s[stat] < 10     ? 3 :
                    s[stat] < 24 ? 2 :
                                   1) +
      Number(!!s.items[item]) + Number(!!s.items[extra]) + bonus;
  add(s, {[stat]: gain});
}
// Process skipped nights individually so interest and relationship decay
// use the same rules inside and outside jail.
function night(s, jail = 0) {
  let news = [];
  for (let i = 0; i < 1 + jail; i++) {
    s.day++;
    const interest = Math.floor(s.bank * 0.015);
    s.bank += interest;
    if (interest) news.push('Interest +' + money(interest) + '.');
    s.stock = clamp(s.stock + random(s, 25) - 11, 12, 175);
    s.price = 18 + random(s, 54);
    for (let j = 0; j < s.tickets; j++) {
      const draw = random(s, 100);
      const prize = draw === 0 ? 550 : draw < 15 ? 18 : 0;
      add(s, {cash: prize});
      news.push(prize ? 'Lottery +' + money(prize) + '!' : 'Losing ticket.');
    }
    s.tickets = 0;
    add(s, {heat: -6});
    if (s.partner) {
      const id = s.partner, p = people[id], unhappy = !p.likes(s);
      const neglect = !s.daily['chat' + id] && !s.daily['date' + id] && !s.daily['call'];
      s.bond[id] = clamp(s.bond[id] - (unhappy ? 14 : neglect ? 2 : 0), 0, 100);
      if (unhappy) news.push(p.name + ' disapproves of your choices. Bond −14.');
      if (s.bond[id] < 32) {
        news.push(p.name + ' packed up and left.');
        s.partner = '';
        s.married = false;
      }
    }
    s.daily = {};
  }
  s.time = 420;
  s.energy = capacity(s);
  s.distance = 0;
  s.event = random(s, events.length);
  if (s.event === s.lastEvent) s.event = (s.event + 1) % events.length;
  s.lastEvent = s.event;
  arrive(s, 'home');
  if (s.day >= 30) news.push('You can finish your story at home or the bus depot.');
  return 'Day ' + s.day + '. ' + news.join(' ');
}
function crime(s, severity) {
  s.crimes++;
  add(s, {karma: -severity, law: -severity - 2, heat: severity * 2 + 5});
  if (s.heat < 85 && random(s, 100) >= Math.max(0, s.heat - 24)) return ' You slipped away.';
  const fine = Math.min(s.cash, 90 + s.arrests * 65 + Math.floor(s.cash * .12));
  s.arrests++;
  s.fines += fine;
  add(s, {cash: -fine, rep: -4});
  s.fizz = 0;
  s.heat = 0;
  const jail = s.arrests >= 3 ? 2 : 1;
  s.jail += jail;
  return ' Busted! Fizz seized. Fine ' + money(fine) + ', ' + jail + ' days in jail. ' + night(s, jail);
}
function route(s, id) {
  if (!places[id] || places[id].area !== area(s)) return null;
  const dist = Math.hypot(s.x - places[id].x, s.y - places[id].y - 24);
  const blocks = Math.ceil(dist / (280 * [1, 1.7, 3][s.car]));
  const pass = s.time >= 1140 && root.Story.supporters(s) >= 3;
  return {mins: blocks * 10, cost: pass ? 0 : blocks};
}
const busy = s => !!(s.event !== null || s.duel || s.cards || s.ending);
function travel(s, id) {
  const r = route(s, id);
  if (!r || busy(s)) return false;
  if (s.energy < r.cost || s.time + r.mins > 1560) {
    if (id !== 'home') return false;
    s.energy = 0;
    s.time = 1560;
  } else {
    s.time += r.mins;
    s.energy -= r.cost;
  }
  arrive(s, id);
  return true;
}
function wildlife(s) {
  if (s.room || area(s) || s.x < 3000) return;
  return root.Layout.worlds[0].wildlife.find(
      a => !s.photos.includes(a.id) && Math.hypot(s.x - a.x, s.y - a.y) < 115);
}
function nearby(s) {
  return root.Layout.worlds[area(s)].notes.find(
      ([id, x, y]) => !s.postcards.includes(id) && Math.hypot(s.x - x, s.y - y) < 54);
}
function walk(s, x, y) {
  if (s.room || busy(s) || !s.energy || s.time >= 1560 || !root.Layout.walkable(area(s), x, y)) return;
  s.distance += Math.hypot(s.x - x, s.y - y) / [1, 1.7, 3][s.car];
  s.x = x;
  s.y = y;
  while (s.distance >= 280 && s.energy > 0 && s.time < 1560) {
    s.time = Math.min(1560, s.time + 10);
    s.energy--;
    s.distance -= 280;
  }
}
// Build the legal menu from current state. Only act() invokes the callbacks.
// Pending encounters replace the normal menu until they resolve.
function actions(s) {
  const list = [], l = s.location;
  const A = (id, label, hint, mins, en, cost, fn, lock = '', special = false) => {
    const reason = lock ||
        (!special &&
         (s.time + mins > 1560 ? 'Too late tonight' :
              s.energy < en    ? 'Need ' + en + ' energy' :
                                 '')) ||
        (s.cash < cost ? 'Need ' + money(cost) : '');
    list.push({id, label, hint, mins, en, cost, reason, fn, special});
  };
  if (s.ending) return list;
  if (s.event !== null) {
    events[s.event].slice(2).forEach(
        ([label, mods], i) =>
            A('event' + i, label,
              Object.entries(mods).map(([k, v]) => names[k] + ' ' + (v > 0 ? '+' : '') + v).join(' · '), 30,
              4, 0, () => {
                add(s, mods);
                s.event = null;
                return label + '. A very normal morning.';
              }));
    return list;
  }
  if (s.cards) {
    const c = s.cards;
    if (c.hand.length < 6)
      A('hit', 'Hit', 'Draw another card', 5, 1, 0, () => {
        c.hand.push(draw(s));
        if (score(c.hand) > 21) return settle(s, 'Bust! Your total was ' + score(c.hand) + '.', 0);
        return 'Your hand is now ' + score(c.hand) + '.';
      }, s.energy < 2 || s.time > 1550 ? 'Save enough to stand' : '');
    A('stand', 'Stand', 'Dealer draws to 17', 5, 1, 0, () => {
      while (score(c.dealer) < 17) c.dealer.push(draw(s));
      const d = score(c.dealer), v = score(c.hand);
      return settle(s, 'Dealer ' + d + ' vs your ' + v + '.', d > 21 || d < v ? 2 : d === v ? 1 : 0);
    });
    return list;
  }
  if (s.duel) {
    const f = s.duel;
    for (const [move, label, hint] of [
             ['jab', 'Jab', 'A sure hit'], ['smash', 'Sky hook', 'Double damage · 65% hit'],
             ['block', 'Counter', 'Reflect a heavy blow']]) {
      A(move, label, hint, 5, 2, 0, () => round(s, move),
        s.time > 1550 || s.energy < 4 ? 'Only enough left to flee' : '');
    }
    A('flee', 'Flee', 'Live to fight another day', 5, 2, 0, () => {
      s.duel = null;
      return 'Your legs win by unanimous decision.';
    });
    return list;
  }
  if (s.room?.back) {
    const [, requirement, unlocked, label, rewards] = root.Rooms.extras[l];
    const hint = Object.entries(rewards).map(([k, v]) => names[k] + ' +' + v).join(' · ');
    A('extra', label, hint + ' · once daily', 90, 12, 0,
      () => {
        add(s, rewards);
        s.daily['extra' + l] = true;
        return label + ' complete.';
      },
      !unlocked(s)             ? requirement :
          s.daily['extra' + l] ? 'Done today' :
          !open(s, l)          ? 'Closed' :
                                 '');
    return list;
  }
  const subject = wildlife(s);
  if (subject)
    A('photo', 'Photograph ' + subject.name, 'Reputation +2', 10, 1, 0, () => {
      s.photos.push(subject.id);
      add(s, {rep: 2});
      return subject.name + ' · ' + s.photos.length + '/3 · ' +
          (s.photos.length === 3 ? 'You can now guide tours at Alderwood Lodge.' :
                                   'Saved in Journal → Cards.');
    }, subject.id === 'owl' && s.time < 1140 ? 'Owl asleep · come back after 19:00' : '');
  const note = !s.room && nearby(s);
  if (note)
    A('postcard', 'Collect postcard', 'Reputation +1', 5, 1, 0, () => {
      s.postcards.push(note[0]);
      add(s, {rep: 1});
      return note[3] + ' · ' + note[5];
    });
  if (s.time < places[l].open) {
    const delay = places[l].open - s.time;
    A('wait', 'Wait until ' + time(places[l].open), 'Hang out until opening time', delay,
      Math.ceil(delay / 45), 0, () => places[l].name + ' is open.');
  }
  if (open(s, l) || l === 'home') {
    if (l === 'home') {
      if (s.items.sofa)
        A('nap', 'Nap on the sofa', 'Restore 20 energy · once daily', 60, 1, 0,
          () => {
            s.daily.nap = true;
            add(s, {energy: 21});
            return 'You wake up with couch face.';
          },
          s.daily.nap                 ? 'Already rested' :
              s.energy >= capacity(s) ? 'Already full' :
                                        '');
      if (s.items.lamp)
        A('dance', 'Dance under the disco lamp', 'Charm +2 · once daily', 40, 6, 0, () => {
          s.daily.dance = true;
          add(s, {charm: 2});
          return 'A standing ovation from the neighbors downstairs.';
        }, s.daily.dance ? 'Noise curfew' : '');
      A('sleep', 'Sleep until 07:00', 'Restore energy · settle interest & lottery', 0, 0, 0, () => night(s),
        '', true);
      if (s.partner)
        A('call', 'Call ' + people[s.partner].name, 'Keep in touch · bond +6', 30, 4, 0, () => {
          s.daily.call = true;
          s.bond[s.partner] = Math.min(100, s.bond[s.partner] + 6);
          return 'You talked until your ear went flat.';
        }, s.daily.call ? 'Already called' : '');
      A('read', 'Read a library book', 'Train Intelligence', 120, 17, 0, () => {
        train(s, 'intelligence');
        return 'You finish The Very Hungry Capitalist.';
      });
      for (const [id, [title, req, check]] of Object.entries(endings)) {
        if (id !== 'leave' && s.day >= 30 && check(s))
          A('finish' + id, 'End story · ' + title, req, 0, 0, 0, () => {
            s.ending = id;
            return title;
          }, '', true);
      }
    }
    if (jobs[l]) {
      const job = jobs[l], r = s.jobs[l], stat = job.stat, need = [6, 15, 28, 42][r],
            count = [3, 9, 20, 36][r];
      const gate = l === 'office' ? (s.law < 0              ? 'Requires Law ≥ 0' :
                                         s.intelligence < 5 ? 'Need 5 Intelligence' :
                                                              '') :
                                    '';
      const pay = job.pay[r] + Math.floor(job.pay[r] * Math.max(0, s.karma) / 500);
      A('work', 'Work · ' + job.ranks[r], 'Earn ' + money(pay) + ' · ' + s.shifts[l] + ' shifts served', 180,
        24, 0, () => {
          add(s, {cash: pay, rep: 1});
          s.shifts[l]++;
          return [
            'You survive another meeting.', 'One rung closer to a nicer chair.',
            'Your boss almost learned your name.'
          ][s.shifts[l] % 3];
        }, gate);
      if (r < 4)
        A('promote', 'Become ' + job.ranks[r + 1],
          money(job.pay[r + 1]) + '/shift · ' + need + ' ' + names[stat] + ' · ' + count + ' shifts', 45, 6,
          0, () => {
            s.jobs[l]++;
            add(s, {rep: 4});
            return 'Promoted! New business cards are in the mail.';
          }, gate || (s[stat] < need || s.shifts[l] < count ? 'Requirements unmet' : ''));
    }
    const buy = (...keys) => keys.forEach(k => {
      const [name, price, hint] = gear[k];
      A('buy' + k, name, hint, 20, 2, price, () => {
        s.items[k] = true;
        s.assets += Math.floor(price * .5);
        return name + ' acquired.';
      }, s.items[k] ? 'Owned' : '');
    });
    function meal(id, label, price, energy) {
      A(id, label, 'Restore ' + energy + ' energy · once daily', 30, 2, price,
        () => {
          s.daily[id] = true;
          add(s, {energy: energy + 2});
          return 'That hit the spot.';
        },
        s.daily[id]                  ? 'Sold out today' :
            s.energy === capacity(s) ? 'Already full' :
                                       '');
    }
    if (l === 'lodge') {
      meal('stew', 'Wild mushroom stew', 8, 30);
      A('field', 'Field naturalist class', 'Find wildlife · Intelligence +2', 60, 8, 12, () => {
        s.daily.field = true;
        add(s, {intelligence: 2});
        return 'Fox east of the lodge, otter by the lake, owl on the east trail after dark. See Journal → Cards.';
      }, s.daily.field ? 'Class over' : '');
      A('guide', 'Lead a wildlife walk', 'Earn $240 · Karma +3 · once daily', 120, 17, 0,
        () => {
          add(s, {cash: 240, karma: 3});
          s.daily.guide = true;
          return 'Your group saw all three animals and almost no mosquitoes.';
        },
        s.photos.length < 3 ? s.photos.length + '/3 photos · Journal → Cards' :
            s.daily.guide   ? 'Tours done today' :
                              '');
    }
    if (l === 'tower') {
      A('sketch', 'Sketch the skyline', 'Charm +2 · once daily', 60, 9, 0, () => {
        s.daily.sketch = true;
        add(s, {charm: 2});
        return 'Inkport fits on the back of a receipt.';
      }, s.daily.sketch ? 'Sketchbook full' : '');
      A('stars', 'Stargaze', 'Intelligence +3 · once nightly', 75, 10, 0,
        () => {
          s.daily.stars = true;
          add(s, {intelligence: 3});
          return 'You spot the Big Dipper and a suspiciously fast blinking planet.';
        },
        s.time < 1140     ? 'After 19:00' :
            s.daily.stars ? 'Already observed' :
                            '');
      A('sunset', 'Watch the sunset', 'Stay until 19:00 · owl wakes northeast of here',
        Math.max(0, 1140 - s.time), 0, 0, () => 'Follow the path northeast for the owl.',
        s.time >= 1140 ? 'Already dark' : '');
    }
    if (l === 'burger') meal('meal', 'Double bun', 12, 24);
    if (l === 'mart') {
      meal('coffee', 'Rocket coffee', 9, 16);
      A('ticket', 'Lottery ticket', 'Draw tonight · 1% wins $550, 14% wins $18', 10, 1, 10, () => {
        s.tickets++;
        return 'Ticket #' + s.tickets + ' for tonight.';
      }, s.tickets >= 5 ? 'Limit 5 per day' : '');
      for (const id of Object.keys(s.bond)) {
        const p = people[id];
        A('gift' + id, p.gift, 'A gift for ' + p.name, 20, 2, 38, () => {
          s.gifts[id] = true;
          return p.gift + ' in the bag.';
        }, s.gifts[id] ? 'In bag' : '');
      }
    }
    if (l === 'shop') buy('bed', 'sofa', 'desk', 'lamp');
    if (l === 'pawn') {
      buy('bat', 'glove', 'shoes', 'book', 'mic');
      A('buybrass', 'Brass key', 'Unlock backstage at the Bar', 20, 2, 340, () => {
        s.items.brass = true;
        return 'Backstage at The Third Rail is open to you.';
      }, s.items.brass ? 'Owned' : '');
    }
    if (l === 'gym' || l === 'college' || l === 'bar' || l === 'pier') {
      const stat = l === 'gym' ? 'strength' : l === 'college' ? 'intelligence' : 'charm';
      A('train',
        ({gym: 'Lift weights',
          college: 'Attend a lecture',
          bar: 'Work the room',
          pier: 'Busk on the pier'})[l],
        'Train ' + names[stat], 90, 15, l === 'pier' ? 0 : 14, () => {
          train(s, stat);
          return 'You feel marginally less two-dimensional.';
        });
    }
    if (l === 'bar') {
      A('drink', 'Mystery pint', 'Charm +1 · Karma −2 · ' + s.drinks + ' so far', 60, 9, 6, () => {
        s.drinks++;
        add(s, {charm: 1, karma: -2});
        return 'You text your own number. No reply.';
      });
    }
    if (l === 'bank') {
      for (const [i, v] of [100, 1000, s.cash].entries()) {
        A('deposit' + i, 'Deposit ' + (i === 2 ? 'all' : money(v)),
          'Banked ' + money(s.bank) + ' · 1.5% nightly', 15, 2, v, () => {
            s.bank += v;
            return 'Deposited ' + money(v) + '.';
          }, v ? '' : 'No cash');
      }
      A('withdraw', 'Withdraw balance', money(s.bank) + ' available', 15, 2, 0, () => {
        add(s, {cash: s.bank});
        s.bank = 0;
        return 'Cash in hand.';
      }, !s.bank ? 'Empty account' : '');
      for (const n of [1, 10])
        A('invest' + n, 'Buy ' + n + ' ZOOM share' + (n > 1 ? 's' : ''),
          money(s.stock) + ' each · ' + s.shares + ' owned', 15, 2, s.stock * n, () => {
            s.shares += n;
            return 'You own a little more of the internet.';
          });
      A('sell', 'Sell all shares', 'Receive ' + money(s.shares * s.stock), 15, 2, 0, () => {
        add(s, {cash: s.shares * s.stock});
        s.shares = 0;
        return 'Position closed.';
      }, s.shares ? '' : 'No shares');
      A('heist', 'Raid the vault', 'Crime · $1,200 · major heat', 120, 26, 0, () => {
        add(s, {cash: 1200});
        return 'Jackpot.' + crime(s, 18);
      }, s.strength < 18 ? 'Need 18 Strength' : '');
    }
    if (l === 'cars') {
      for (const level of [1, 2]) {
        const price = level === 1 ? 420 : 1900;
        for (const theft of [false, true])
          A((theft ? 'steal' : 'car') + level, (theft ? 'Steal ' : 'Buy ') + vehicle[level],
            (theft ? 'Crime · ' : '') + (level === 1 ? '1.7×' : '3×') + ' travel speed', 45, 8,
            theft ? 0 : price,
            () => {
              s.assets -= s.carValue || 0;
              s.carValue = theft ? 0 : Math.floor(price * .7);
              s.assets += s.carValue;
              s.car = level;
              return 'Nice wheels!' + (theft ? crime(s, 14) : '');
            },
            s.car >= level                      ? 'Already equipped or better' :
                theft && s.strength < level * 6 ? 'Need ' + level * 6 + ' Strength' :
                                                  '');
      }
    }
    if (l === 'alley' || l === 'market') {
      const price = s.price + (l === 'market' ? 24 : 0);
      for (const n of [1, 8])
        A('fizz' + n, 'Buy ' + n + ' Fizz', 'Crime · ' + money(price) + ' each · ' + s.fizz + ' held', 30, 4,
          n * price, () => {
            s.fizz += n;
            return 'Contraband acquired.' + crime(s, 4);
          });
      A('offload', 'Sell all Fizz', 'Crime · ' + money(s.fizz * price) + ' total', 30, 4, 0, () => {
        add(s, {cash: s.fizz * price});
        s.fizz = 0;
        return 'Sweet profit.' + crime(s, 4);
      }, s.fizz ? '' : 'No Fizz');
      if (l === 'alley')
        A('hustle', 'Shake down a bookie', 'Crime · take $265', 90, 16, 0, () => {
          add(s, {cash: 265});
          return 'You collect.' + crime(s, 8);
        });
    }
    if (l === 'police') {
      A('desk', 'Help at lost and found', 'Law +3 · reputation +2 · once daily', 60, 8, 0, () => {
        s.daily.desk = true;
        add(s, {law: 3, rep: 2});
        return 'You reunite a man with his lucky parking ticket.';
      }, s.daily.desk ? 'Desk closed for the day' : '');
      A('repair', 'Make restitution', 'Heat −25 · Law +6', 45, 6, 95, () => {
        add(s, {law: 6, heat: -25});
        return 'The clerk stamps your receipt and accidentally stamps your hand.';
      }, s.heat > 0 || s.law < 0 ? '' : 'Nothing to settle');
    }
    if (l === 'hall') {
      const need =
          [[8, 8, 8, 10, 5, 12, 300], [14, 18, 18, 20, 14, 32, 1400],
           [24, 32, 32, 35, 25, 65, 5200]][s.title];
      if (need) {
        const keys = ['strength', 'intelligence', 'charm', 'karma', 'law', 'rep'];
        const unmet = keys.filter((k, i) => s[k] < need[i]);
        A('run', 'Run for ' + titles[s.title + 1], keys.map((k, i) => need[i] + ' ' + names[k]).join(' · '),
          120, 18, need[6], () => {
            s.title++;
            add(s, {rep: 8});
            return 'Elected ' + titles[s.title] + '! A landslide by several votes.';
          }, unmet.length ? 'Raise ' + unmet.map(k => names[k]).join(', ') : '');
      }
      A('volunteer', 'Community service', 'Karma +4 · Law +4 · reputation +3 · heat −8', 120, 16, 0, () => {
        add(s, {karma: 4, law: 4, rep: 3, heat: -8});
        return 'A pothole has been un-holed.';
      });
    }
    if (l === 'radio')
      A('radio', 'Host a talk show', 'Earn $310 · +6 reputation · once daily', 150, 20, 0,
        () => {
          s.daily.radio = true;
          add(s, {cash: 310, rep: 6});
          return 'Eight listeners! A station record.';
        },
        s.charm < 14      ? 'Need 14 Charm' :
            s.daily.radio ? 'Off air' :
                            '');
    if (l === 'estate' && s.house < 2) {
      const cost = s.house ? 34000 : 5200;
      A('property', s.house ? 'Buy the castle' : 'Buy a mansion', '+12 daily energy · keep all furniture', 60,
        8, cost, () => {
          s.house++;
          s.assets += cost;
          return 'The keys weigh more than your old home.';
        });
    }
    if (l === 'bus' || l === 'ferry') {
      A('ride', l === 'bus' ? 'Visit Low Tide' : 'Back to Inkport', 'Across the bridge · return trip free',
        60, 5, l === 'bus' ? 18 : 0, () => {
          arrive(s, l === 'bus' ? 'ferry' : 'bus');
          return 'You arrive with all your limbs.';
        });
      if (l === 'bus')
        A('finishleave', 'End story · One Way Out', 'Leave Inkport for good', 0, 0, 0, () => {
          s.ending = 'leave';
          return 'So long, Inkport.';
        }, s.day < 30 ? 'From day 30' : '', true);
    }
    if (l === 'casino') {
      for (const bet of [10, 100, 500]) {
        A('slot' + bet, 'Slots · ' + money(bet), 'Pair pays 2× · triple pays 12×', 20, 3, bet, () => {
          const icons = ['BAR', '7', '★', '◆', '♥', '☀', '●'],
                reels = Array.from({length: 3}, () => icons[random(s, icons.length)]);
          const win = [0, 12, 2, 0][new Set(reels).size] * bet;
          add(s, {cash: win});
          return reels.join('   ') + '   ' + (win ? 'Paid ' + money(win) + '!' : 'House wins.');
        });
        A('card' + bet, 'Blackjack · ' + money(bet), 'Beat the dealer without going over 21', 20, 3,
          bet, () => {
            s.cards = {bet, hand: [draw(s), draw(s)], dealer: [draw(s), draw(s)]};
            return 'Cards on the table.';
          }, s.time > 1535 || s.energy < 4 ? 'Too tired to play' : '');
      }
    }
  }
  if (['bar', 'ring'].includes(l) && open(s, l))
    fight(l, l === 'ring' ? 'Arena champion' : 'Bar brawler', l === 'ring' ? 28 : 9, l === 'ring' ? 360 : 95);
  if (s.partner && people[s.partner].date === l && open(s, l)) date(s.partner);
  for (const [id, p] of Object.entries(people)) {
    if (at(s, id) !== l) continue;
    const chat = 'chat' + id, story = root.Story.scene(s, id);
    A(chat, 'Talk to ' + p.name,
      story.title + (story.record.chapter < 3 ? ' · ' + (story.record.chapter + 1) + '/3' : ''), 45, 5,
      0, answers => {
        s.daily[chat] = true;
        const {line, bonus} = root.Story.resolve(s, id, answers);
        add(s, {rep: 1, charm: 1});
        add(s, bonus);
        return p.name + ' · ' + line;
      }, s.daily[chat] ? 'Talk again tomorrow' : '');
    if (p.stat) {
      const req = names[p.stat] + ' ≥ 10 · ' + p.rule, locked = s[p.stat] < 10 || !p.likes(s);
      A('give' + id, 'Give ' + p.gift, 'Bond +16 · from Mini Mart', 20, 3, 0,
        () => {
          s.gifts[id] = false;
          s.given[id] = true;
          s.daily['give' + id] = true;
          s.bond[id] = Math.min(100, s.bond[id] + 16);
          return p.name + ' loves it! Bond ' + s.bond[id] + '.';
        },
        !s.gifts[id]             ? 'Need ' + p.gift :
            s.daily['give' + id] ? 'One a day' :
                                   '');
      if (!s.partner)
        A('ask' + id, 'Ask out ' + p.name, 'Bond 32 · ' + req, 30, 4, 0, () => {
          s.partner = id;
          return 'It’s official. Meet for a date at ' + places[p.date].name + '.';
        }, locked || s.bond[id] < 32 ? 'Not quite there' : '');
      else if (s.partner === id && !s.married)
        A('marry', 'Propose to ' + p.name, 'Bond 85 · give ' + p.gift + ' · 4 dates · ' + req, 120, 14, 800,
          () => {
            s.married = true;
            s.bond[id] = 100;
            add(s, {rep: 8});
            return 'Just married! Even the cake is in tiers.';
          },
          !s.given[id]                                         ? 'Give ' + p.gift + ' first' :
              locked || s.bond[id] < 85 || !(s.dates[id] >= 4) ? 'Not ready yet' :
                                                                 '');
    } else
      quests(id, p);
  }
  if (s.time < 1140 && Object.values(people).some(p => p.schedule.includes(l))) {
    const next = s.time < 780 ? 780 : 1140;
    A('linger', 'Hang out until ' + time(next), 'Wait for the next change of street contacts', next - s.time,
      Math.ceil((next - s.time) / 45), 0, () => 'The sidewalk crowd changes.');
  }
  if (area(s) || s.time >= 1500 || s.energy < 10)
    A('rescue', 'Crash at home', 'End today · free night shuttle', 0, 0, 0, () => night(s), '', true);
  return list;
  function date(id) {
    const p = people[id];
    A('date', 'Date with ' + p.name, 'Bond +14 · ' + (s.dates[id] || 0) + ' dates so far', 120, 14, 65,
      () => {
        s.daily['date' + id] = true;
        s.dates[id] = (s.dates[id] || 0) + 1;
        s.bond[id] = Math.min(100, s.bond[id] + 14);
        const moments = {
          mia: [
            'reads you a poem over the waves.', 'wins you a paperback at ring toss.',
            'folds your ticket into a tiny sailboat.'
          ],
          rex: [
            'sets a personal best for eye contact.', 'bench presses the bench.',
            'flexes so hard the mirror blushes.'
          ],
          lux: [
            'makes a beat out of the slot machines.', 'requests your song at the roulette table.',
            'slips a lucky chip in your pocket.'
          ],
          sol: [
            'teaches you CPR on a pretzel.', 'checks your pulse. Way above normal.',
            'orders a round of emergency fries.'
          ]
        };
        return p.name + ' ' + moments[id][random(s, 3)] + ' Bond ' + s.bond[id] + '.';
      },
      s.daily['date' + id] ? 'Tomorrow?' :
          !p.likes(s)      ? p.rule :
                             '');
  }
  function fight(id, name, power, prize) {
    A('fight' + id, 'Fight · ' + name, 'Win ' + money(prize) + ' · power ' + power + ' · turn based', 20, 5,
      0, () => {
        s.duel = {
          id,
          name,
          power,
          prize,
          hp: 40 + s.strength * 2,
          enemy: 28 + power * 3,
          heavy: random(s, 2) === 1
        };
        return 'The crowd goes absolutely two-dimensional.';
      }, s.energy < 9 || s.time > 1530 ? 'Too tired to fight' : '');
  }
  function quests(id, p) {
    const q = s.quests[id];
    const quest = (label, hint, price, fn, lock = '') =>
        A('quest' + id, p.name + ' · ' + label, hint, 60, 8, price, () => {
          s.quests[id]++;
          add(s, {rep: 2});
          let result = fn();
          if (q === 2) {
            s.friends.push(id);
            result += ' New friend!';
          }
          return result;
        }, lock);
    if (id === 'kit') {
      A('help', 'Help Kit', 'Karma +4 · reputation +2', 30, 3, 12, () => {
        add(s, {karma: 4, rep: 2});
        return 'Kit buys lunch for two and gives you half.';
      });
      A('rob', 'Rob Kit', 'Crime · take $55', 30, 5, 0, () => {
        add(s, {cash: 55});
        return 'Even the pigeons look disappointed.' + crime(s, 10);
      });
      if (q === 0)
        quest(
            'Buy a notebook', 'Help publish a poetry collection', 20,
            () => 'Find Kit at Burgers after 13:00 to edit.');
      if (q === 1)
        quest(
            'Edit poems', 'Meet outside Burgers · 8 Intelligence', 0,
            () => 'Launch at the Bus Depot after 19:00.',
            l !== 'burger' || s.intelligence < 8 ? 'Burgers · 8 Intelligence' : '');
      if (q === 2)
        quest('Launch the book', 'Bus Depot after 19:00 · Karma +10', 40, () => {
          add(s, {karma: 10});
          return 'The bus crowd demands an encore.';
        }, l !== 'bus' ? 'Bus Depot at night' : '');
    }
    if (id === 'pip') {
      A('tip', 'Give Pip a tip', 'Law +4 · heat −15', 45, 6, 0, () => {
        add(s, {law: 4, heat: -15});
        return 'The badge nods approvingly.';
      });
      if (q === 0)
        quest(
            'Join the watch', 'Clean record required', 0, () => 'Meet Pip at the bank in the afternoon.',
            s.law < 0 ? 'Need Law ≥ 0' : '');
      if (q === 1)
        quest(
            'Audit the bank', 'Bank · 12 Intelligence', 0,
            () => 'Tail the suspect to the casino after 19:00.',
            l !== 'bank' || s.intelligence < 12 ? 'Bank · 12 Intelligence' : '');
      if (q === 2)
        quest('Point out the crook', 'Casino at night · $240 reward', 0, () => {
          add(s, {cash: 240, law: 10});
          return 'A bust for the history books.';
        }, l !== 'casino' ? 'Casino at night' : '');
    }
    if (id === 'jo') {
      if (q === 0)
        quest(
            'Take the parcel', 'Help a courier in distress', 0,
            () => 'Bring it to Jo at the gym after 13:00.');
      if (q === 1)
        quest(
            'Haul the box', 'Gym · 8 Strength', 0, () => 'Meet at the Low Tide pier after 19:00.',
            l !== 'gym' || s.strength < 8 ? 'Gym · 8 Strength' : '');
      if (q === 2)
        quest('Collect your fee', 'Pier after 19:00 · $350', 0, () => {
          add(s, {cash: 350, karma: 6});
          return 'Package delivered with minimal rattling.';
        }, l !== 'pier' ? 'Pier at night' : '');
    }
    if (id === 'zip') {
      fight('zip', 'Zip’s crew', 8 + Math.min(q, 2) * 5, 135 + q * 50);
      if (q === 2)
        quest('Call a truce', 'Earn a rival’s respect after two wins', 0, () => {
          add(s, {karma: 6});
          return 'Zip saves you a seat at the bar.';
        });
    }
  }
}
function dialogue(s, id) {
  const p = people[id];
  if (s.partner === id)
    return !p.likes(s) ? 'This isn’t who I fell for.' :
        s.married      ? 'Remember our wedding? The cake still owes us money.' :
                         'Take me to ' + places[p.date].name + '.';
  if (s.friends.includes(id)) return 'There’s my favorite human doodle!';
  if (s.heat > 35) return 'Is that siren following you?';
  if (s.rep >= 45) return 'Wait. I know you from the news!';
  if (p.stat && s[p.stat] >= 10) return 'Nice ' + names[p.stat].toLowerCase() + '. I noticed.';
  if (s.arrests) return 'You look familiar. Have you been on a poster?';
  return p.quote;
}
function draw(s) { return 1 + random(s, 13); }
function score(hand) {
  let total = hand.reduce((a, v) => a + Math.min(10, v), 0);
  return total <= 11 && hand.includes(1) ? total + 10 : total;
}
function settle(s, msg, m) {
  const bet = s.cards.bet;
  s.cards = null;
  add(s, {cash: bet * m});
  return msg +
      (m === 2 ? ' Won ' + money(bet) + '!' :
           m   ? ' Push. Bet returned.' :
                 ' Lost ' + money(bet) + '.');
}
function round(s, move) {
  const f = s.duel, dmg = 6 + Math.floor(s.strength * .85) + (s.items.glove ? 10 : s.items.bat ? 4 : 0);
  const hit = move === 'jab' ? dmg :
      move === 'smash'       ? (random(s, 100) < 65 ? 2 * dmg : 0) :
      f.heavy                ? dmg + 7 :
                               0;
  f.enemy -= hit;
  if (f.enemy <= 0) {
    s.duel = null;
    s.wins++;
    add(s, {cash: f.prize, rep: 2});
    if (f.id === 'zip' && s.quests.zip < 2) s.quests.zip++;
    return 'Knockout! Won ' + money(f.prize) + '.';
  }
  const hurt = f.heavy && move === 'block' ? 0 : Math.round((4 + f.power * .35) * (f.heavy ? 2 : 1));
  f.hp -= hurt;
  if (f.hp <= 0) {
    s.duel = null;
    add(s, {energy: -12});
    return 'Lights out! Your pride will recover.';
  }
  f.heavy = random(s, 2) === 1;
  return 'Dealt ' + hit + ' · took ' + hurt + '.';
}
function accident(s, driver) {
  if (busy(s) || s.room) return false;
  const bill = Math.min(25, s.cash), lost = Math.min(18, s.energy), delay = Math.min(60, 1560 - s.time);
  add(s, {cash: -bill, energy: -lost});
  s.time += delay;
  const distance = p => Math.hypot(p.x - s.x, p.y + 24 - s.y);
  const closest =
      Object.values(places).filter(p => p.area === area(s)).sort((a, b) => distance(a) - distance(b))[0];
  arrive(s, closest.id);
  const result = driver + ' hit you! Back at ' + closest.label + ' · −' + money(bill) + ' · −' + lost +
      ' energy · +' + delay + 'm';
  s.log.unshift('Day ' + s.day + ' · ' + result);
  s.log.length = Math.min(10, s.log.length);
  return result;
}
function act(s, id, answers) {
  if (answers &&
      (!id.startsWith('chat') || !Array.isArray(answers) || answers.length !== 2 ||
       !answers.every(v => v === 0 || v === 1)))
    return false;
  const a = actions(s).find(x => x.id === id);
  if (!a || a.reason) return false;
  s.time += a.mins;
  s.energy -= a.en;
  add(s, {cash: -a.cost});
  const result = a.fn(answers) || a.label;
  s.log.unshift('Day ' + s.day + ' · ' + result);
  s.log.length = Math.min(10, s.log.length);
  return result;
}
root.Sim = {
  create,
  accident,
  restore,
  nearby,
  wildlife,
  actions,
  act,
  walk,
  route,
  travel,
  time,
  area,
  at,
  open,
  capacity,
  titles,
  vehicle,
  dialogue,
  money,
  score,
  busy
};
})(typeof module === 'object' ?
       Object.assign(module.exports, require('./data.js'), require('./rooms.js'), require('./stories.js')) :
       window);
