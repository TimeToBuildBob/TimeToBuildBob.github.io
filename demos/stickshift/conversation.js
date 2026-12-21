// A conversation costs one action, committed only when the last answer is picked.
let talk = null, voice = null;

function stopVoice() {
  if (voice) {
    voice.pause();
    voice = null;
  }
}

function playLine() {
  stopVoice();
  if (!talk || muted) return;
  voice = new Audio('voices/' + talk.id + talk.line + '.mp3');
  voice.play().catch(() => {});
}

function startTalk(id) {
  const scene = Story.scene(s, id);
  talk = {id, scene, line: scene.start, first: null, done: false};
  change('talk');
  playLine();
}

function reply(choice) {
  const {scene, id} = talk;
  if (talk.done) return;
  if (talk.first === null && scene.follow !== null) {
    talk.first = choice;
    talk.line = scene.follow + choice;
  } else {
    const before = Story.supporters(s);
    if (!Sim.act(s, 'chat' + id, [talk.first ?? 0, choice])) return command('close');
    const now = Story.supporters(s);
    if (now > before) {
      talk.news = now === 3 ? 'Midnight bus saved! Map rides cost no energy after 19:00.' :
          now < 3           ? now + '/3 votes to save the midnight bus' :
                              '';
      if (talk.news) s.log.unshift(talk.news);
    }
    talk.done = true;
    talk.line = scene.reply + choice;
    save();
  }
  render();
  playLine();
}

function talkPanel() {
  const {id, scene, line, first, done} = talk, p = people[id], record = Story.scene(s, id).record;
  const offset = first === null ? 0 : 2;
  const step = scene.record.chapter;
  const status = 'Trust ' + record.trust + '/10' + (p.stat ? ' · Bond ' + s.bond[id] : '');
  const next = talk.news ? talk.news :
      step < 2           ? 'Tomorrow · ' + places[p.schedule[0]].label :
                           Story.scene(s, id).outcome;
  const answers = done ? btn('close', 'Continue', 'primary') :
                         [0, 1].map(n => btn('reply' + n, scene.choices[offset + n], 'answer')).join('');
  return panel(
      p.name, scene.title + ' · ' + (step < 3 ? (step + 1) + '/3' : 'Afterwards'),
      '<div class="speech"><canvas width="192" height="192" id="speaker"></canvas><p>' + scene.lines[line] +
          '</p></div>' + answers +
          row('<small>' + status + '<br>' + (done ? next : '45m · 5 energy') + '</small>',
              btn('replay', key('R') + 'Replay', '', muted) +
                  btn('sound', svg(muted ? 'mute' : 'audio'), 'sound', false, 'aria-label="Toggle sound"')),
      p.color);
}

function portrait() {
  const old = c, person = people[talk.id];
  c = document.querySelector('#speaker').getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  rect(0, 0, 192, 192, person.color);
  group(95, 308, 4.6, () => stick(0, 0, person.color, 0, false));
  c = old;
}
