// Shortcuts only target controls present in the current, non-inert menu.
const destinations = {
  a: 'lodge',
  t: 'tower',
  h: 'home',
  b: 'burger',
  g: 'gym',
  c: 'college',
  o: 'office',
  d: 'bus',
  p: 'pier',
  f: 'ferry'
};
const quickActions = {
  w: 'work',
  r: 'train',
  h: 'sleep'
};

function menuButtons() {
  return Array.from(ui.querySelectorAll((view === 'title' ? '.titleMenu' : '.content') + ' button:enabled'));
}

function bindOptions() {
  const options = menuButtons();
  const numbered = view === 'journal'    ? options.filter(b => b.closest('.tabs')) :
      view === 'venue'                   ? options.filter(b => b.classList.contains('action')) :
      view === 'talk'                    ? options.filter(b => !['sound', 'replay'].includes(b.dataset.do)) :
      view === 'map' || view === 'title' ? [] :
                                           options;
  numbered.slice(0, 9).forEach((b, i) => {
    b.dataset.shortcut = i + 1;
    b.insertAdjacentHTML('afterbegin', key(i + 1));
  });
  if (view === 'map') {
    for (const [letter, id] of Object.entries(destinations)) {
      const b = options.find(b => b.dataset.do === 'go-' + id);
      if (b) b.insertAdjacentHTML('afterbegin', '<u>' + letter.toUpperCase() + '</u> ');
    }
  }
  if (view === 'venue') {
    for (const [letter, id] of Object.entries(quickActions)) {
      const b = options.find(b => b.dataset.do === 'act-' + id);
      if (b) b.querySelector('b').insertAdjacentHTML('beforeend', ' <em>' + letter.toUpperCase() + '</em>');
    }
  }
  const first = view === 'map' ?
      options.find(b => b.dataset.do === 'go-' + s.location) || options.find(b => b.dataset.route) :
      view === 'journal' ? options.find(b => b.classList.contains('primary')) :
      view === 'confirm' ? options.find(b => b.dataset.do === 'close') :
      view === 'title'   ? options.find(b => b.dataset.do === 'continue') :
                           null;
  (first || options[0])?.focus({preventScroll: true});
}

function mapNeighbor(button, options, key) {
  const position = b => {
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const [x, y] = position(button);
  const [u, v] = {arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0]}[key];
  let best = Infinity, choice;
  for (const b of options) {
    if (!b.dataset.route) continue;
    const [a, d] = position(b), forward = (a - x) * u + (d - y) * v,
              side = Math.abs((a - x) * v - (d - y) * u);
    if (forward < 2) continue;
    const score = forward + side * 2 + side * side / forward;
    if (score < best) {
      best = score;
      choice = b;
    }
  }
  return choice;
}

function menuKey(e, k) {
  const options = menuButtons(), active = options.indexOf(document.activeElement);
  const pick = cmd => options.find(b => b.dataset.do === cmd);
  const run = cmd => {
    e.preventDefault();
    command(cmd);
  };
  const number = options.find(b => b.dataset.shortcut === k);
  if (number) return run(number.dataset.do);
  if (view === 'venue' && !Sim.busy(s)) {
    if (k === 't') return run('talk');
    if (['arrowleft', 'arrowright'].includes(k) && pick('next'))
      return run(k === 'arrowleft' ? 'prev' : 'next');
    const id = quickActions[k];
    if (id && Sim.actions(s).some(a => a.id === id && !a.reason)) return run('act-' + id);
  }
  if (view === 'talk' && k === 'r' && !muted) return run('replay');
  if (view === 'map') {
    if (k === 'l' && pick('mapmode')) return run('mapmode');
    if (k === 's') return run('rest');
    const target = pick('go-' + destinations[k]);
    if (target) return run(target.dataset.do);
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && options.length) {
    e.preventDefault();
    const step = ['arrowup', 'arrowleft'].includes(k) ? -1 : 1;
    if (view === 'journal' && ['arrowleft', 'arrowright'].includes(k)) {
      const tabs = options.filter(b => b.closest('.tabs'));
      return run(
          tabs[(tabs.findIndex(b => b.classList.contains('primary')) + step + tabs.length) % tabs.length]
              .dataset.do);
    }
    if ((view === 'journal' && !pick('go-' + s.location) && options.every(b => b.closest('.tabs'))) ||
        view === 'help' || view === 'ending') {
      ui.querySelector('.content').scrollBy(0, step * 120);
      return;
    }
    const neighbor =
        view === 'map' && options[active]?.dataset.route ? mapNeighbor(options[active], options, k) : null;
    const next = neighbor || options[active < 0 ? 0 : (active + step + options.length) % options.length];
    next.focus();
    next.scrollIntoView({block: 'nearest'});
  }
  if ((k === 'enter' || k === ' ') && document.activeElement?.tagName !== 'BUTTON' && options[0])
    run(options[0].dataset.do);
}
