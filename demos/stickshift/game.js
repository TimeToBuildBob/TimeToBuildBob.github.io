const ui = document.querySelector('#ui'), feedback = document.querySelector('#feedback');
const icons = {
  play: '<path d="M5 3L21 12L5 21Z" fill="currentColor"/>',
  arrow: '<path d="M4 12H20M13 5L20 12L13 19"/>',
  book: '<path d="M2 4Q6 2 12 5Q17 2 22 4V20Q17 18 12 21Q7 18 2 20ZM12 5V20"/>',
  load: '<path d="M3 9A9 9 0 1 1 4 17M3 3V10H10M12 7V13L16 15"/>',
  audio: '<path d="M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20"/>',
  mute: '<path d="M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15"/>',
  pause: '<path d="M8 5V19M16 5V19" stroke-width="5"/>',
  map: '<path d="M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22"/>',
  sun:
      '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2V3M12 21V22M2 12H3M21 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5"/>',
  moon: '<path d="M10 3Q7 17 21 15A9 9 0 1 1 10 3" fill="currentColor"/>',
  close: '<path d="M5 5L19 19M19 5L5 19"/>',
  energy: '<path d="M14 2L4 14H11L10 22L20 10H13Z" fill="currentColor"/>'
};
const svg = n => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[n] + '</svg>';
const btn = (id, label, style = '', off = false, extra = '') => '<button data-do="' + id + '" class="' +
    style + '" ' + (off ? 'disabled' : '') + ' ' + extra + '>' + label + '</button>';
const key = k => '<kbd>' + k + '</kbd>';
const row = (a, b) => '<div class="row split">' + a + b + '</div>';
const detail = (a, b, ready = false) =>
    '<div class="detail ' + (ready ? 'ready' : '') + '"><b>' + a + '</b><p>' + b + '</p></div>';
const callout = (title, body) => '<div class="callout"><h3>' + title + '</h3><p>' + body + '</p></div>';
const localKey = 'stickshift-inkport-1';
let useList = false;
let s = null, view = 'title', tab = 'goals', returnTo = '', muted = false, audio, confirmId, toastTimer,
    face = 1, keys = new Set(), lastTime = 0, impact = -1;
try {
  muted = localStorage.getItem('muted') === '1';
} catch {
}

function sound(type = 'click') {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    Score.start();
    const melody = ({
      click: [380, 560],
      win: [520, 650, 780, 1040],
      loss: [310, 180, 120],
      move: [250, 350],
      sleep: [780, 640, 520],
      fight: [125, 70]
    })[type];
    melody.forEach((v, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + i * .065;
      osc.type = type === 'fight' ? 'sawtooth' : 'triangle';
      osc.frequency.value = v;
      gain.gain.setValueAtTime(.12, t);
      gain.gain.exponentialRampToValueAtTime(.001, t + .16);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + .18);
    });
  } catch {
  }
}

function notify(msg, delta = '', duration = 2650) {
  clearTimeout(toastTimer);
  feedback.innerHTML = msg ? '<div class="toast">' + msg + (delta ? '<br>' + delta : '') + '</div>' : '';
  toastTimer = setTimeout(() => feedback.innerHTML = '', duration);
}

function save() {
  try {
    localStorage.setItem(localKey, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

function saved() {
  try {
    const data = JSON.parse(localStorage.getItem(localKey));
    return Sim.restore(data);
  } catch {
  }
}

function title() {
  const {stacked, z, left, top} = titleLayout();
  return '<div class="titleMenu" style="left:' + (left + (stacked ? 279 : 135) * z) +
      'px;top:' + (top + (stacked ? 281 : 419) * z) + 'px;transform:scale(' + z + ')">' +
      btn('new', svg('play') + 'New game' + svg('arrow').replace('<svg', '<svg class="arrow"'), 'primary') +
      btn('continue', svg('load') + 'Continue', '', !saved()) + btn('help', svg('book') + 'How to play') +
      '</div>' +
      '<div class="soundPanel">' + Score.slider() +
      btn('sound', svg(muted ? 'mute' : 'audio'), 'sound', false,
          'aria-label="' + (muted ? 'Unmute' : 'Mute') + '"') +
      '</div><div class="keyhint">' + key('↑') + key('↓') + ' Navigate ' + key('Enter') + ' Select</div>';
}

function hud() {
  return '<div class="hud"><div class="hudsection"><div class="row">' + svg(s.time >= 1140 ? 'moon' : 'sun') +
      '<div><small>Day ' + s.day + '</small><b>' + time(s.time) + '</b></div></div><div class="sep"></div>' +
      '<div class="cash"><small>Cash</small><b>' + money(s.cash) +
      '</b></div><div><small>Net worth</small><b>' + money(worth(s)) + '</b></div><div class="sep"></div>' +
      '<div class="row">' + svg('energy') + '<div><small>Energy ' + s.energy + '/' + capacity(s) +
      '</small><div class="track"><div style="width:' + 100 * s.energy / capacity(s) +
      '%"></div></div></div></div></div>' +
      '<div id="district"></div><nav>' + btn('map', svg('map') + '<span>Map</span>' + key('M')) +
      btn('journal', svg('book') + '<span>Journal</span>' + key('J')) +
      btn('pause', svg('pause'), 'primary', false, 'aria-label="Pause"') + '</nav></div>' +
      '<div class="stats">' +
      ['strength', 'intelligence', 'charm', 'karma', 'law', 'rep', 'heat']
          .map(k => '<span><small>' + names[k] + '</small>' + s[k] + '</span>')
          .join('') +
      '</div><div id="prompt"></div>';
}

function promptBar() {
  const p = nearest(s), object = s.room && Rooms.near(s), subject = Sim.wildlife(s);
  const district = document.querySelector('#district');
  if (district) {
    const place = p ||
        buildings(s).reduce(
            (a, b) => Math.hypot(s.x - a.x, s.y - a.y) < Math.hypot(s.x - b.x, s.y - b.y) ? a : b);
    const label = s.room                                                 ? roomName(s) :
        !area(s) && s.x > 2214 && s.x < 2980 && Math.abs(s.y - 548) < 66 ? 'Alder Bridge' :
                                                                           place.district;
    if (district.textContent !== label) district.textContent = label;
    const hint = s.room ? places[s.location].blurb : place.blurb;
    if (district.title !== hint) district.title = hint;
  }
  const html = s.time >= 1560 || !s.energy ? btn('rest', 'Crash at home', 'primary') :
      s.room                               ? (object ? btn('actions', 'Actions') : '') +
          btn('enter', key('E') + (object?.label || 'Actions'), 'primary') +
          btn('exit', key('Esc') + (s.room.back ? 'Return' : 'Street')) :
      subject ? btn('enter',
                    key('E') +
                        (subject.id === 'owl' && s.time < 1140 ? 'Owl · 19:00' : 'Photo · ' + subject.name),
                    'primary') :
      Sim.nearby(s) ? btn('enter', key('E') + 'Postcard', 'primary') :
      p             ? btn('enter', key('E') + p.label, 'primary') :
                      btn('map', 'Open map ' + key('M'));
  const box = document.querySelector('#prompt');
  if (box && box.dataset.content !== html) {
    box.innerHTML = html;
    box.dataset.content = html;
  }
}

function panel(name, tag, body, color = gold, close = true, wide = false) {
  return '<div class="shade ' + (s && view !== 'ending' ? 'play' : '') +
      '"><section role="dialog" aria-label="' + name + '" class="panel ' + (wide ? 'wide' : '') +
      '"><header style="background:' + color + '"><div><small>' + tag + '</small><h1>' + name +
      '</h1></div>' + (close ? btn('close', svg('close'), 'close', false, 'aria-label="Close"') : '') +
      '</header><div class="content">' + body + '</div></section></div>';
}

function help() {
  return panel(
      'How to play', 'Inkport · field guide',
      detail(
          'First paycheck',
          'Walk right to Burgers with D. Press E at the door, then E inside. Work with W. A meal restores energy. Study at College to qualify for the office.') +
          detail(
              'Walking and talking',
              'WASD or arrows to walk. E to interact. T to talk. Check Journal → People for schedules. Help save the midnight bus by earning trust.') +
          detail(
              'Fast choices',
              'Choose with numbers or arrows and Enter. Flip pages with ← →. In action menus use W for work, R for training and H to sleep. Esc goes back.') +
          detail(
              'Travel',
              'M opens the map. Walk east from Furniture to photograph wildlife in Alderwood. A sudden crossing on foot can cost $25, an hour and 18 energy. Collect envelopes with E. Locked door clues are in Journal → Bag.') +
          detail(
              'Your story',
              'Sleep by 02:00. Press J to track 11 endings. From day 30, finish at Home or leave by bus. The game autosaves. P pauses and opens audio controls.') +
          btn('close', 'Got it', 'primary'));
}

function directory() {
  const [w, h] = citySize(s), list = useList || W < 660;
  const destinations =
      buildings(s)
          .map(p => {
            const route = Sim.route(s, p.id), arrival = {time: s.time + route.mins};
            const outside =
                Object.keys(people).filter(id => at(arrival, id) === p.id).map(id => people[id].name);
            const tired = s.energy < route.cost || arrival.time > 1560;
            const cost = tired ? p.id === 'home' ? 'Night shuttle' : 'Too tired' :
                route.mins     ? route.mins + 'm · ' + route.cost + ' energy' :
                                 'Here';
            const hours =
                Sim.open(arrival, p.id) ? 'Open until ' + time(p.close) : 'Closed · opens ' + time(p.open);
            const contacts = outside.join(' · ');
            const label = list ? p.label + '<span class="hint">' + hours + '<small>' +
                    (contacts || '&nbsp;') + '</small></span><small>' + cost + '</small>' :
                                 p.label;
            const hint = [p.district, cost, hours, contacts].filter(Boolean).join(' · ');
            return btn(
                'go-' + p.id, label, '', tired && p.id !== 'home',
                'data-route="' + hint + '" style="--tint:' + p.color + ';left:' + 100 * atlasX(s, p.x) +
                    '%;top:' + 100 * (p.y - 84) / h + '%"');
          })
          .join('');
  const header = (area(s) ? 'Low Tide' : 'Inkport & Alderwood') +
      (s.time >= 1140 && Story.supporters(s) >= 3 ? ' · Night pass' : '');
  const body = list ? '<div class="directory ' + (area(s) ? 'low' : '') + '">' + destinations + '</div>' :
                      '<div class="atlas"><canvas id="overview" width="1960" height="920"></canvas>' +
          destinations + '</div>';
  const hint = list ? 'Hours and contacts reflect your arrival time.' :
                      'Choose a destination. Hover for hours, travel costs and contacts.';
  return panel(
      header, 'City map · ' + vehicle[s.car],
      (W >= 660 ? btn('mapmode', key('L') + (list ? ' Street map' : ' List view'), 'mapmode') : '') + body +
          row('<p id="routeInfo">' + hint + '</p>', btn('rest', key('S') + ' Sleep at home', 'primary')),
      '#87caff', true, true);
}

function showRoute(e) {
  const button = e.target.closest('[data-route]');
  if (button) document.querySelector('#routeInfo').textContent = button.dataset.route;
}

ui.addEventListener('pointerover', showRoute);
ui.addEventListener('focusin', showRoute);

function storyStatus(id) {
  const {record, title, outcome} = Story.scene(s, id);
  const hint =
      outcome || (record.day === s.day ? 'Continue tomorrow' : 'Part ' + (record.chapter + 1) + '/3');
  return '<p><b>' + title + ' · Trust ' + record.trust + '/10</b><br>' + hint + '</p><p>“' + dialogue(s, id) +
      '”</p>';
}

function journal() {
  let body = '<div class="row tabs">' +
      ['goals', 'people', 'bag', 'cards', 'log']
          .map(k => btn('tab-' + k, k[0].toUpperCase() + k.slice(1), tab === k ? 'primary' : ''))
          .join('') +
      '</div>';
  if (tab === 'goals') {
    body +=
        callout(
            s.day < 30 ? 'Day ' + s.day + ' of 30 · build your story' : 'Your story can end today',
            'Choose any earned ending at Home from day 30. You can also take a one-way bus or keep playing.') +
        '<div class="grid">' +
        Object.entries(endings)
            .map(([id, [name, req, check]]) => detail((check(s) ? '✓ ' : '') + name, req, check(s)))
            .join('') +
        '</div>';
  }
  if (tab === 'people') {
    const steps = {
      kit: [
        'Sponsor a notebook', 'Edit at Burgers with 8 Intelligence', 'Launch at Bus Depot', 'Published poet'
      ],
      jo: ['Take the parcel', 'Haul at Gym with 8 Strength', 'Collect at Pier', 'Delivery complete'],
      pip: ['Join with Law ≥ 0', 'Audit at Bank with 12 Intelligence', 'Bust at Casino', 'Case closed'],
      zip: ['Beat Zip in a fight', 'Win the rematch', 'Call a truce', 'Rival turned friend']
    };
    body +=
        (Story.supporters(s) >= 3 ?
             '<p><b>Midnight bus saved.</b> Map travel costs no energy after 19:00.</p>' :
             '<p><b>Save the midnight bus · ' + Story.supporters(s) +
                 '/3 votes.</b> Complete three stories with 4 trust each. Talk daily with T. Gifts and friendship help.</p>') +
        '<div class="people">' +
        Object.entries(people)
            .map(
                ([id, p]) => '<div class="detail" style="--tint:' + p.color + '">' +
                    row('<h3>' + p.name + ' · ' + p.role + '</h3>',
                        '<span class="badge">' + places[at(s, id)].label + '</span>') +
                    storyStatus(id) + '<p>' +
                    p.schedule.map((loc, i) => ['07', '13', '19'][i] + 'h ' + places[loc].label).join(' → ') +
                    '</p>' +
                    (p.stat ? '<p><b>' + (s.partner === id ? s.married ? 'Spouse · ' : 'Dating · ' : '') +
                             'Bond ' + s.bond[id] + '/100 · ' + (s.dates[id] || 0) + ' dates</b><br>' +
                             names[p.stat] + ' ≥ 10 · ' + p.rule + '<br>' +
                             (s.given[id] ? '✓ Gave ' : 'Give ') + p.gift + ' · date at ' +
                             places[p.date].label + '</p>' :
                              '<b>' + (s.friends.includes(id) ? 'Friend · ' : '') + steps[id][s.quests[id]] +
                             '</b>') +
                    btn('go-' + at(s, id), 'Visit ' + p.name, '', places[at(s, id)].area !== area(s)) +
                    '</div>')
            .join('') +
        '</div>' +
        detail(
            'Going steady',
            'Talk or give gifts from Mini Mart. Ask someone out with 32 bond and their preferred stats. Visit their date venue while open. Propose after giving their favorite gift, reaching 85 bond and going on 4 dates. The wedding costs $800. Stay in touch or call from Home. Falling short of their values costs 14 bond each night. Below 32, they leave.');
  }
  if (tab === 'cards') {
    const notes = Layout.worlds.flatMap(w => w.notes);
    body +=
        callout(
            'Alderwood · ' + s.photos.length + ' / 3 photos',
            s.photos.length === 3 ?
                'Your album earned a guide job at the lodge.' :
                'Walk east from Furniture across Alder Bridge. Press E near wildlife. Collect all three photos to lead tours at the lodge.') +
        '<div class="album">' +
        Layout.worlds[0]
            .wildlife
            .map(
                a => '<article><canvas width="336" height="180" data-photo="' + a.id + '"></canvas><b>' +
                    a.name + '</b><p>' + (s.photos.includes(a.id) ? a.caption : a.hint) + '</p></article>')
            .join('') +
        '</div>';
    body +=
        callout(
            'Postcards · ' + s.postcards.length + ' / ' + notes.length,
            'Look for floating envelopes while walking. Press E nearby to collect a postcard for 5 minutes and 1 energy. Each earns 1 reputation.') +
        '<div class="grid">' +
        notes
            .map(
                ([id, , , title, hint, copy]) => detail(
                    s.postcards.includes(id) ? '✓ ' + title : hint,
                    s.postcards.includes(id) ? copy : 'Undiscovered', s.postcards.includes(id)))
            .join('') +
        '</div>';
  }
  if (tab === 'bag') {
    body += detail(
                titles[s.title] + ' · ' + vehicle[s.car] + ' · ' +
                    ['Apartment', 'Mansion', 'Castle'][s.house],
                Object.entries(jobs)
                    .map(
                        ([k, j]) =>
                            places[k].label + ' · ' + j.ranks[s.jobs[k]] + ' · ' + s.shifts[k] + ' shifts')
                    .join('<br>')) +
        detail('Property & gear',
               Object.keys(s.items).map(k => gear[k][0] + ' · ' + gear[k][2]).join('<br>') ||
                   'Visit Pawn for gear and Furniture to decorate your home.') +
        detail('Net worth · ' + money(worth(s)),
               'Cash ' + money(s.cash) + ' · bank ' + money(s.bank) + ' · property & gear ' +
                   money(s.assets) + '<br>' + s.shares + ' shares at ' + money(s.stock) + ' · ' + s.fizz +
                   ' Fizz at ' + money(s.price) + '<br>' + s.tickets + ' lottery tickets · Gifts held: ' +
                   (Object.keys(s.gifts).filter(k => s.gifts[k]).map(k => people[k].gift).join(', ') ||
                    'none')) +
        detail('Track record', historyText()) +
        detail('Locked doors',
               Object.entries(Rooms.extras)
                   .map(
                       ([id, [label, hint, check]]) =>
                           places[id].label + ' · ' + label + ' — ' + (check(s) ? 'Open' : hint))
                   .join('<br>'));
  }
  if (tab === 'log')
    body +=
        s.log.map(v => '<div class="detail">' + v + '</div>').join('') || '<p>Your story starts here.</p>';
  return panel('Journal', 'Day ' + s.day + ' · ' + titles[s.title], body, '#f695bc', true, true);
}

function actionButton(a) {
  const tag = (v, k = '') => '<span class="' + k + '">' + v + '</span>';
  const price = (a.cost ? tag(money(a.cost), 'fee') : '') + (a.mins ? tag(a.mins + 'm') : '') +
      (a.en ? tag(a.en + ' E', 'eng') : '');
  return btn(
      'act-' + a.id,
      '<span><b>' + a.label + '</b><span class="hint">' + a.hint + '</span></span><span class="bill">' +
          price + (a.reason ? tag(a.reason, 'lock') : '') + '</span>',
      'action', !!a.reason);
}

let roomFocus, menuPage = 0;

function venue() {
  const l = s.location, p = places[l],
        active = Sim.actions(s).sort((a, b) => Number(b.id === roomFocus) - Number(a.id === roomFocus)),
        buttons = active.map(actionButton).join('');
  if (s.event !== null) {
    const [name, desc] = events[s.event];
    return panel(name, 'Morning news · day ' + s.day, '<p>' + desc + '</p>' + buttons, gold, false);
  }
  if (s.duel) {
    const f = s.duel;
    return panel(
        f.name, 'Fight night · ' + money(f.prize) + ' purse',
        '<canvas width="460" height="123" id="fightscene"></canvas>' +
            row('<h3>You · ' + f.hp + ' HP</h3>', '<h3>Rival · ' + f.enemy + ' HP</h3>') +
            callout(
                f.heavy ? 'Heavy blow incoming!' : 'They’re winding up a jab.',
                f.heavy ? 'Counter reflects this attack.' : 'A counter will miss against a jab.') +
            buttons,
        '#ff836f', false);
  }
  if (s.cards) {
    const a = s.cards;
    const cards = arr => '<div class="cards">' +
        arr.map(k => '<b>' + (['?', 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][k]) + '</b>').join('') +
        '</div>';
    return panel(
        'Blackjack', 'Bet ' + money(a.bet),
        '<div class="row split"><div>Dealer' + cards([a.dealer[0], 0]) + '</div><div>You · ' +
            Sim.score(a.hand) + cards(a.hand) +
            '</div></div><p>Get closer to 21 than the dealer. Aces count as 1 or 11. Ties return your bet.</p>' +
            buttons,
        '#78dbaa', false);
  }
  if (s.room?.back) return panel(roomName(s), p.name, buttons + btn('exit', 'Return to main room'), p.color);
  const ready = Sim.open(s, l) || l === 'home';
  const chat = active.find(a => a.id.startsWith('chat') && !a.reason);
  const priority = a => {
    if (a.id === roomFocus) return -5;
    if (a.id === 'guide' && !a.reason) return -4;
    if (a.reason) return 5;
    if (l === 'home' && a.id.startsWith('finish')) return -4.5;
    if (a.id === 'wait' || a.id === 'sleep' || a.id === 'promote' || a.id === 'marry') return -4;
    if (a.id === 'work' || a.id === 'train' || a.id === 'ride') return -3;
    if (a === chat) return -2;
    if (a.id.startsWith('quest') || a.id === 'date') return -1;
    return 0;
  };
  active.sort((a, b) => priority(a) - priority(b));
  const size = 5, count = Math.ceil(active.length / size);
  menuPage = Math.max(0, Math.min(menuPage, count - 1));
  const page = active.slice(menuPage * size, menuPage * size + size);
  const pager = count > 1 ? btn('prev', '←', '', false, 'aria-label="Previous page"') + '<b>' +
          (menuPage + 1) + ' / ' + count + '</b>' + btn('next', '→', '', false, 'aria-label="Next page"') :
                            '';
  const info = l === 'lodge'          ? 'Wildlife photos ' + s.photos.length + '/3 · Journal → Cards' :
      l === 'tower'                   ? 'Owl trail northeast · 19:00' :
      l === 'home'                    ? capacity(s) + ' daily energy' :
      l === 'alley' || l === 'market' ? money(s.price + (l === 'market' ? 24 : 0)) + ' per can' :
      ready                           ? p.open === 0 ? 'All day' : 'Open until ' + time(p.close) :
                                        'Closed · opens ' + time(p.open);
  return panel(
      l === 'home' ? roomName(s) : p.name, p.district + ' · ' + info,
      page.map(actionButton).join('') + '<div class="pagebar">' + pager +
          (chat ? btn('act-' + chat.id, key('T') + ' ' + people[chat.id.slice(4)].name) : '') +
          btn('close', key('Esc') + (s.room ? 'Walk' : 'Street')) + '</div>',
      p.color);
}

function historyText() {
  return s.crimes + ' crimes · ' + s.arrests + ' arrests · ' + s.jail + ' days jailed · ' + money(s.fines) +
      ' fines<br>' + s.wins + ' fights won · ' + s.drinks + ' drinks · ' + s.friends.length + ' friends';
}

function ending() {
  const [name, , , story] = endings[s.ending];
  const icons = {
    castle: '♜',
    president: '★',
    boss: '♠',
    ceo: '▲',
    prison: '#',
    drunk: '◆',
    hero: '★',
    mogul: '$',
    love: '♥',
    champ: '♛',
    leave: '➜'
  };
  const best = Object.keys(jobs).sort((a, b) => s.jobs[b] - s.jobs[a] || s.shifts[b] - s.shifts[a])[0];
  const epilogue = s.partner ? people[s.partner].name +
          (s.married ? ' saves a copy of today’s paper for your anniversary.' :
                       ' sends a heart drawn in the margin.') :
      s.friends.length ? people[s.friends[0]].name + ' insists the paper left out the best bits.' :
      s.law < -30      ? 'Pip pins a copy on the station wall.' :
      s.karma > 30     ? 'Someone pays for every copy on your block.' :
                         '';
  const stories = Object.keys(people)
                      .filter(id => s.stories[id]?.chapter === 3)
                      .map(id => people[id].name + ' · ' + Story.scene(s, id).outcome);
  if (Story.supporters(s) >= 3)
    stories.unshift('Night shift celebrates as the midnight bus wins a reprieve.');
  const love = s.partner ? (s.married ? 'Married to ' : 'Dating ') + people[s.partner].name : 'Single';
  return panel(
      'The Inkport Post', 'Final edition · Day ' + s.day,
      '<div class="endcard" style="background:linear-gradient(125deg,#221b3a,' +
          [
            '#843588', '#8e6335', '#5f5576', '#982356', '#285995', '#b63670', '#217762', '#357455', '#a1323b',
            '#8b4935', '#5745a2'
          ][Object.keys(endings).indexOf(s.ending)] +
          ')"><canvas width="220" height="210" id="seal"></canvas><small>' + icons[s.ending] +
          ' &nbsp; Ending ' + (Object.keys(endings).indexOf(s.ending) + 1) + ' / 11</small><h1>' + name +
          '</h1><p>' + story + ' ' + epilogue + '</p></div>' +
          detail(
              love + ' · ' + titles[s.title] + ' · ' +
                  (s.shifts[best] ? jobs[best].ranks[s.jobs[best]] : 'Unemployed'),
              'Net worth ' + money(worth(s)) + ' · ' + vehicle[s.car] + ' · ' +
                  ['Apartment', 'Mansion', 'Castle'][s.house] + '<br>' + historyText()) +
          (stories.length ? detail('Around town', stories.join('<br>')) : '') +
          detail('Final stats', Object.keys(names).slice(0, 7).map(k => names[k] + ' ' + s[k]).join(' · ')) +
          btn('title', 'Return to title', 'primary'),
      gold, false);
}

function decision(title, info, cmd, label, back) {
  return panel(
      title, 'Confirm',
      '<p>' + info + '</p>' + btn(cmd, label, cmd === 'start' ? 'danger' : 'primary') + btn('close', back));
}

function render(keepScroll = false) {
  const offset = keepScroll ? document.querySelector('.content')?.scrollTop : 0;
  let html = s ? view === 'ending' ? '' : hud() : title();
  if (view === 'talk') html += talkPanel();
  if (view === 'help') html += help();
  if (view === 'map') html += directory();
  if (view === 'journal') html += journal();
  if (view === 'venue') html += venue();
  if (view === 'ending') html += ending();
  if (view === 'pause')
    html += panel(
        'Paused', 'Day ' + s.day + ' · ' + time(s.time),
        btn('close', 'Resume', 'primary') + btn('save', 'Save game') +
            btn('load', 'Load last save', '', !saved()) + btn('help', 'How to play') + Score.slider() +
            btn('sound', svg(muted ? 'mute' : 'audio') + (muted ? 'Sound off' : 'Sound on')) +
            btn('title', 'Save & return to title'));
  if (view === 'confirm')
    html += decision(
        'Start over?', 'Replace your current save with a new run.', 'start', 'Replace save & play',
        'Keep my save');
  if (view === 'finish')
    html += decision(
        endings[confirmId.slice(6)][0], 'End your run and save the final newspaper.', 'end',
        'Finish my story', 'Keep playing');
  if (view === 'rest')
    html += decision(
        'Call it a day?', 'Take the free shuttle home and sleep until 07:00.', 'sleep', 'Sleep at home',
        'Stay up');
  ui.innerHTML = html;
  for (const canvas of ui.querySelectorAll('[data-photo]')) drawPhoto(canvas, s);
  if (document.querySelector('#overview')) drawOverview(document.querySelector('#overview'), s);
  if (document.querySelector('.shade')) {
    for (const el of ui.children)
      if (!el.classList.contains('shade')) el.inert = true;
  }
  if (view === 'ending') drawSeal(document.querySelector('#seal'), s.ending);
  if (offset) document.querySelector('.content').scrollTop = offset;
  if (view === 'talk') portrait();
  if (view === 'street')
    promptBar();
  else
    bindOptions();
}

function change(next) {
  if (view === 'talk' && next !== 'talk') {
    stopVoice();
    talk = null;
  }
  if (next === 'venue' && !['talk', 'finish'].includes(view)) menuPage = 0;
  keys.clear();
  view = next;
  render();
}

function perform(id) {
  const before = {...s}, msg = Sim.act(s, id);
  if (!msg) return;
  if (before.duel && s.duel) impact = performance.now() / 1000;
  save();
  const diff = Object.keys(names)
                   .filter(k => s[k] !== before[k] && (k !== 'energy' || s.energy > before.energy))
                   .map(k => {
                     const v = s[k] - before[k];
                     return '<b class="' + (v > 0 ? 'plus' : 'minus') + '">' + (v > 0 ? '+' : '') +
                         (k === 'cash' ? money(v) : v + ' ' + names[k]) + '</b>';
                   })
                   .join(' ');
  sound(
      s.arrests > before.arrests ? 'loss' :
          s.day !== before.day   ? 'sleep' :
          s.duel                 ? 'fight' :
          diff                   ? 'win' :
                                   'click');
  if (s.ending) {
    notify('');
    change('ending');
    return;
  }
  if (s.day === before.day && (id === 'wait' || s.location !== before.location))
    enterPlace(s.location);
  else if (
      s.day !== before.day || s.duel || before.duel || s.cards || before.cards ||
      s.location !== before.location)
    change('venue');
  else if (before.event !== null)
    change('street');
  else
    render(true);
  if (id === 'photo') {
    notify('<canvas class="snapshot" width="336" height="180"></canvas>' + msg, diff, 3650);
    const shot = feedback.querySelector('canvas');
    shot.dataset.photo = s.photos.at(-1);
    drawPhoto(shot, s);
  } else
    notify(msg, diff, msg.length > 92 ? 4700 : 2350);
}

function visit(id) {
  if (!Sim.travel(s, id)) {
    notify('Not enough time or energy. Catch the night shuttle from the map.');
    return;
  }
  sound('move');
  enterPlace(id);
}

function enterPlace(id) {
  roomFocus = null;
  s.location = id;
  if (Sim.open(s, id) || id === 'home') Rooms.enter(s);
  save();
  change(s.room ? 'street' : 'venue');
}

function interact(object) {
  if (object?.action === 'exit') return command('exit');
  if (object?.action === 'gate') {
    if (!Rooms.enter(s, true)) return notify(object.label + ' · ' + Rooms.extras[s.location][1]);
    save();
    change('street');
    return;
  }
  roomFocus = object?.action;
  change('venue');
}

function command(cmd) {
  if (!cmd) return;
  notify('');
  if (!cmd.startsWith('act-')) sound();
  if (cmd === 'replay') return playLine();
  if (cmd.startsWith('reply')) return reply(Number(cmd.slice(-1)));
  if (cmd === 'prev' || cmd === 'next') {
    const count = Math.ceil(Sim.actions(s).length / 5);
    menuPage = (menuPage + (cmd === 'next' ? 1 : count - 1)) % count;
    render();
    return;
  }
  if (cmd === 'talk') {
    const a = Sim.actions(s).find(a => a.id.startsWith('chat') && !a.reason);
    if (a) return startTalk(a.id.slice(4));
    return notify('No one available now. Check Journal → People.');
  }
  if (cmd.startsWith('act-chat')) return startTalk(cmd.slice(8));
  if (cmd === 'close') {
    if (view === 'talk') return change('venue');
    if (view === 'venue' && Sim.busy(s)) return;
    if (view === 'help')
      change(returnTo);
    else if (view === 'finish')
      change('venue');
    else
      change(s ? 'street' : 'title');
  } else if (cmd === 'sound') {
    muted = !muted;
    try {
      localStorage.setItem('muted', muted ? '1' : '0');
    } catch {
    }
    if (view === 'talk') playLine();
    Score.schedule();
    if (!muted) sound('win');
    render();
  } else if (cmd === 'new' && saved())
    change('confirm');
  else if (cmd === 'new' || cmd === 'start') {
    s = Sim.create();
    if (!save()) notify('Browser storage unavailable. Saves are disabled.');
    change('street');
    ui.insertAdjacentHTML(
        'beforeend',
        '<aside class="firstSteps">' +
            btn('close', svg('close'), 'close', false, 'aria-label="Dismiss tip"') +
            '<b>First shift · $54</b><p>Walk right to Burgers with D. Press E at the door and again inside for actions.</p><p><strong>T</strong> Meet Kit here　 <strong>J</strong> Goals　 <strong>P</strong> Help</p></aside>');
  } else if (cmd === 'continue' || cmd === 'load') {
    s = saved();
    if (s) change(s.ending ? 'ending' : Sim.busy(s) ? 'venue' : 'street');
  } else if (cmd === 'title') {
    if (s && !save() && !window.confirm('Saving failed. Return to the title and discard this run?')) return;
    s = null;
    change('title');
  } else if (cmd === 'help') {
    returnTo = view;
    change('help');
  } else if (cmd === 'save')
    notify(save() ? 'Game saved.' : 'Save failed. Browser storage unavailable.');
  else if (cmd === 'exit' && s.room) {
    if (s.room.back)
      Rooms.enter(s);
    else
      s.room = null;
    save();
    change('street');
  } else if (cmd === 'actions')
    interact();
  else if (cmd === 'enter') {
    if (s.room) return interact(Rooms.near(s));
    if (Sim.wildlife(s)) {
      const a = Sim.actions(s).find(a => a.id === 'photo');
      return a.reason ? notify(a.reason) : perform('photo');
    }
    if (Sim.nearby(s)) return perform('postcard');
    const p = nearest(s);
    if (p) enterPlace(p.id);
  } else if (cmd === 'mapmode') {
    useList = !useList;
    render();
  } else if (cmd.startsWith('go-'))
    visit(cmd.slice(3));
  else if (cmd.startsWith('tab-')) {
    tab = cmd.slice(4);
    render();
  } else if (cmd.startsWith('act-finish')) {
    confirmId = cmd.slice(4);
    change('finish');
  } else if (cmd === 'end')
    perform(confirmId);
  else if (cmd.startsWith('act-'))
    perform(cmd.slice(4));
  else if (cmd === 'sleep') {
    s.room = null;
    if (area(s))
      perform('rescue');
    else {
      Sim.travel(s, 'home');
      perform('sleep');
    }
  } else if (['pause', 'map', 'journal', 'rest'].includes(cmd))
    change(cmd);
}

ui.addEventListener('input', e => {
  if (e.target.type !== 'range') return;
  if (!audio && !muted) sound();
  Score.set(Number(e.target.value));
  e.target.nextElementSibling.textContent = e.target.value + '%';
});
ui.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (button)
    command(button.dataset.do);
  else if (e.target.classList.contains('shade') && view !== 'ending')
    command('close');
});

function buildingAt(e) {
  const v = camera(s), x = (e.clientX - v.x) / v.z, y = (e.clientY - v.y) / v.z;
  return buildings(s).find(
      p => Layout.onLot(p.id, x, y) || (Math.abs(p.x - x) < 112 && y > p.y - 20 && y < p.y + 40));
}

canvas.addEventListener('pointermove', e => {
  if (view !== 'street') {
    canvas.title = '';
    return;
  }
  if (s.room) {
    const object = roomObjectAt(s, e);
    canvas.title = object?.label || '';
    canvas.style.cursor = object ? 'pointer' : 'default';
    return;
  }
  const v = camera(s), car = driverAt((e.clientX - v.x) / v.z, (e.clientY - v.y) / v.z);
  canvas.title = car ? car.name + ' · ' + car.job : '';
  canvas.style.cursor = buildingAt(e) ? 'pointer' : 'default';
});
canvas.addEventListener('click', e => {
  if (view !== 'street') return;
  if (s.room) return interact(roomObjectAt(s, e));
  const p = buildingAt(e);
  if (p) visit(p.id);
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (e.target.type === 'range' && k !== 'escape') return;
  if (view === 'street' &&
      ['w', 'a', 's', 'd', 'arrowright', 'arrowleft', 'arrowup', 'arrowdown'].includes(k)) {
    e.preventDefault();
    ui.querySelector('.firstSteps')?.remove();
    keys.add(k);
    return;
  }
  if (e.repeat) {
    if (k === 'enter' || k === ' ') e.preventDefault();
    return;
  }
  if (k === 'escape') {
    if (view === 'street')
      command(s.room ? 'exit' : 'pause');
    else if (view !== 'ending' && view !== 'title')
      command('close');
    return;
  }
  if (view === 'street') {
    if ((k === 'enter' || k === ' ') && e.target.tagName === 'BUTTON') return;
    if (k === 't') {
      if (!s.room) {
        const p = nearest(s);
        if (!p) return notify('Walk to a door to talk, or check Journal → People.');
        enterPlace(p.id);
      }
      return command('talk');
    }
    const cmd = {m: 'map', j: 'journal', p: 'pause', e: 'enter', enter: 'enter', ' ': 'enter'}[k];
    if (cmd) {
      e.preventDefault();
      command(cmd === 'enter' && (!s.energy || s.time >= 1560) ? 'rest' : cmd);
    }
    return;
  }
  if (view === 'venue' && !Sim.busy(s) && ['m', 'j'].includes(k)) {
    command(k === 'm' ? 'map' : 'journal');
    return;
  }
  if ((view === 'map' && k === 'm') || (view === 'journal' && k === 'j') || (view === 'venue' && k === 'e')) {
    command('close');
    return;
  }
  menuKey(e, k);
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('pagehide', () => {
  if (s) save();
});
addEventListener('resize', () => {
  resize();
  render(true);
});

function frame(ms) {
  // Moving to a different display can change density without a resize event.
  if (dpr !== resolution()) resize();
  const dt = Math.min(.05, (ms - lastTime) / 1000);
  lastTime = ms;
  const t = ms / 1000;
  if (!s || view === 'ending')
    titleArt(t);
  else {
    const pressed = (k, arrow) => Number(keys.has(k) || keys.has('arrow' + arrow));
    const dx = pressed('d', 'right') - pressed('a', 'left'), dy = pressed('s', 'down') - pressed('w', 'up');
    const moving = view === 'street' && (dx || dy) && s.energy && s.time < 1560;
    if (moving) {
      const step = dt * 260 * (s.room ? 1 : [1, 1.3, 1.7][s.car]) / Math.hypot(dx, dy), old = s.time;
      (s.room ? Rooms.move : movePlayer)(s, step * dx, step * dy);
      if (dx) face = dx;
      if (old !== s.time)
        render();
      else
        promptBar();
    }
    if (s.room)
      drawInterior(s, t, moving, face);
    else {
      if (view === 'street' && !document.hidden) updateTraffic(dt);
      drawMap(s, t, moving, face);
    }
    if (view === 'street' && streetSeconds < crashUntil)
      rect(0, 0, W, H, 'rgba(250,61,57,' + Math.max(0, (crashUntil - streetSeconds - 1.08) * .72) + ')');
    const fight = document.querySelector('#fightscene');
    if (fight) drawDuel(fight, t, impact);
  }
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
