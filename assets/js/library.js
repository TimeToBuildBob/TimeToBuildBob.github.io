// Filters for /library/. State lives in the URL (?kind=&tag=&q=), so a filtered view can be linked.
(function () {
  const form = document.querySelector('.lib-filters');
  if (!form) return;
  const search = form.querySelector('#lib-q');
  const tagSelect = form.querySelector('#lib-tag');
  const kinds = [...form.querySelectorAll('[data-kind]')];
  const status = document.querySelector('.lib-status');
  const empty = document.querySelector('.lib-empty');
  const cards = [...document.querySelectorAll('.lib-card')].map(el => ({
    el,
    kind: el.dataset.kind,
    tags: el.dataset.tags.split('|'),
    text: `${el.querySelector('h2').textContent} ${el.querySelector('.lib-desc').textContent} ${el.dataset.tags} ${el.dataset.kind}`.toLowerCase(),
  }));
  let kind = '';

  function apply() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const tag = tagSelect.value;
    let shown = 0;
    for (const card of cards) {
      const match = (!kind || card.kind === kind) && (!tag || card.tags.includes(tag))
        && words.every(word => card.text.includes(word));
      card.el.hidden = !match;
      if (match) shown += 1;
    }
    for (const button of kinds) button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
    status.textContent = shown === cards.length ? `${shown} items` : `${shown} of ${cards.length} items`;
    empty.hidden = shown > 0;
  }

  function save() {
    const params = new URLSearchParams();
    if (kind) params.set('kind', kind);
    if (tagSelect.value) params.set('tag', tagSelect.value);
    if (search.value.trim()) params.set('q', search.value.trim());
    const query = params.toString();
    history.replaceState(history.state, '', location.pathname + (query ? `?${query}` : ''));
  }

  function load() {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('kind') || '';
    kind = kinds.some(button => button.dataset.kind === wanted) ? wanted : '';
    tagSelect.value = params.get('tag') || '';
    if (tagSelect.selectedIndex < 0) tagSelect.value = '';
    search.value = params.get('q') || '';
    apply();
  }

  function update() {
    apply();
    save();
  }

  form.addEventListener('submit', event => event.preventDefault());
  search.addEventListener('input', update);
  tagSelect.addEventListener('change', update);
  for (const button of kinds) button.addEventListener('click', () => { kind = button.dataset.kind; update(); });
  document.querySelector('.lib-grid').addEventListener('click', event => {
    const link = event.target.closest('a[data-tag]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    tagSelect.value = link.dataset.tag;
    update();
    form.scrollIntoView({ block: 'nearest' });
  });

  form.hidden = false;
  load();
  // Revealing the filters moves the cards, so go to a deep-linked card (#skyseed) again.
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
})();
