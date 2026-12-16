/* Erik's cottage. Local coordinates in 176 x 136 art pixels. */
(() => {
  'use strict';
  const ink = '#20253a', wine = '#5c293b', red = '#ad4342', sun = '#dd6146';
  const cream = '#fff2ca', straw = '#dca87f', linen = '#f2d9a8', umber = '#995963';

  function paint(c, night) {
    let seed = 19312;
    const random = n => ((seed = (1664525 * seed + 1013904223) >>> 0) >>> 8) % n;
    const pick = arr => arr[random(arr.length)];
    function r(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function box(x, y, w, h, color, outline = ink) {
      r(x, y, w, h, outline);
      r(x + 1, y + 1, w - 2, h - 2, color);
    }
    function slope(ax, ay, bx, by, height, color) {
      for (let x = ax; x <= bx; x++) {
        r(x, Math.round(ay + (by - ay) * (x - ax) / (bx - ax)), 1, height, color);
      }
    }

    function wall(x, y, w, h) {
      r(x, y, w, h, wine);
      for (let a = x + 1; a < x + w - 4; a += 5) {
        r(a, y, 4, h, pick([red, red, '#ba4440', '#b63e3e']));
        r(a, y, 1, h, sun);
        r(a + 3, y, 1, h, '#93323b');
        r(a + random(3), y + random(h - 5), 1, 5, '#d45140');
        r(a + random(3), y + random(h - 1), 1, 2, '#983538');
      }
    }
    function timber(x, y, w, h) {
      r(x, y, w, h, wine);
      r(x + 1, y, w - 2, h, straw);
      r(x + 1, y, w - 3, h - 2, linen);
      r(x + 1, y, 1, h - 4, cream);
      r(x + 2, y + h - 9, 1, 4, straw);
    }

    // Brick plinth and vertical board and batten siding.
    box(8, 109, 155, 16, '#584655');
    for (let j = 0; j < 2; j++) {
      for (let x = 9; x < 160;) {
        const y = 116 + 4 * j, w = Math.min(7 + random(7), 162 - x);
        r(x, y, w - 1, 3, pick(['#9b7780', '#94707a', '#b18a7d']));
        r(x, y, w - 3, 1, '#c19c86');
        x += w;
      }
    }
    r(6, 55, 159, 62, ink);
    wall(7, 62, 155, 52);
    timber(7, 62, 7, 54);
    timber(157, 62, 7, 54);
    r(7, 114, 157, 2, wine);
    r(7, 114, 156, 1, '#803740');
    r(7, 62, 157, 11, '#4020367a');
    r(7, 62, 157, 8, '#35192f75');
    r(57, 72, 60, 44, '#411f358a');

    // Curved overlapping roof tiles. Vary the seams, weathering and glaze.
    function tiles(cx, y, half, rows, flare, shade) {
      const rowH = 6;
      for (let row = 0; row < rows; row++) {
        const base = y + rowH * row;
        const left = cx - half - row * flare, right = cx + half + row * flare;
        r(left - 1, base, right - left + 2, 8, ink);
        r(left, base, right - left, 7, '#8e3237');
        for (let a = left; a < right; a += 8) {
          const w = Math.min(right - a, 8);
          const light = shade(a, row);
          const face = light ? pick(['#dd5d38', '#dc5b35', '#cd5134', '#d85334', '#e9693b']) :
            pick(['#a13c3a', '#a53838', '#bd4635']);
          const shine = light ? '#ee8045' : '#cc5540';
          const shadow = light ? '#a93734' : '#822d37';
          r(a, base, w, 6, face);
          r(a + w - 1, base, 1, 6, shadow);
          r(a, base + 4, w, 2, shadow);
          r(a, base + 5, w, 1, wine);
          if (w < 4) continue;
          r(a + 1, base + 1, w - 3, 4, face);
          r(a, base + 1, 1, 3, shine);
          r(a + 1, base + 4, w - 4, 1, shine);
          if (random(3) === 0) r(a + 2, base + 4, 2, 1, light ? '#ffae60' : '#de6740');
          if (random(4) === 0) r(a + 1, base + 2, 2, 1, shine);
        }
      }
      const left = cx - half - (rows - 1) * flare, width = (cx - left) * 2;
      const bottom = y + rowH * rows;
      r(left - 1, bottom, width + 2, 5, ink);
      r(left, bottom, width, 3, umber);
      r(left, bottom, width, 2, linen);
      r(left, bottom, width, 1, cream);
      for (let x = left + 4; x < left + width - 3; x += 8) {
        r(x, bottom + 3, 3, 4, wine);
        r(x, bottom + 3, 2, 2, straw);
      }
    }
    tiles(85, 16, 77, 8, 1, (x, row) => x + row * 2 < 93 || x - row * 3 > 114);
    box(7, 12, 156, 6, '#aa3739');
    for (let i = 8; i < 161; i += 9) {
      r(i, 13, 8, 3, '#e9713e');
      r(i, 13, 7, 1, '#ffa951');
      r(i, 16, 1, 1, '#cd4a33');
    }
    // Let the tiles overhang beneath the ridge, with shadow at the dormer.
    for (let i = 0; i < 8; i++) {
      r(7 - i, 16 + i * 6, 1, 6, ink);
      r(8 - i, 16 + i * 6, 1, 6, '#ff9644');
      r(161 + i, 16 + i * 6, 1, 6, '#a63d3d');
      r(162 + i, 16 + i * 6, 1, 6, ink);
    }
    for (let i = 0; i < 7; i++) {
      r(106 + i * 4, 17 + 3 * i, 5, 6, '#35192f55');
      r(115, 36 + 4 * i, 19, 4, '#3211364b');
    }
    // Chimney and its shadow.
    c.save();
    c.translate(108, 0);
    for (let i = 0; i < 9; i++) r(30 + i, 19 + i, 16, 1, '#42192f66');
    box(23, 3, 16, 24, '#733543');
    for (let row = 0; row < 6; row++) {
      const y = 7 + row * 3, left = 2 + (row % 2) * 3;
      r(24, y, left, 2, '#c76549');
      r(25 + left, y, 8 - left, 2, '#ae473f');
      r(34, y, 4, 2, '#883743');
      r(24, y, 1, 1, '#ed9864');
    }
    box(21, 1, 20, 6, '#8e625d');
    r(22, 2, 18, 1, linen);
    r(22, 3, 12, 2, '#cc8c70');
    box(22, 24, 19, 4, '#643340');
    r(23, 25, 16, 1, '#9d4c49');
    c.restore();

    // Silver aerial, mast bracket and insulated feed.
    slope(31, 31, 53, 38, 4, '#30193679');
    for (let y = 28; y < 68; y++) {
      const x = Math.round(33 - (y - 28) * .63);
      r(x, y, 2, 1, '#492736');
      r(x + 2, y + 1, 1, 1, '#743040');
    }
    box(24, 29, 15, 5, '#394462');
    r(25, 30, 12, 1, '#a6c1cc');
    box(29, -11, 5, 42, '#61789a');
    r(30, -10, 1, 39, '#e0f4ff');
    for (const [y, span] of [[-7, 17], [2, 13]]) {
      box(31 - span, y, span * 2 + 1, 4, '#a6c1cc');
      r(32 - span, y + 1, span * 2 - 1, 1, '#e0f4ff');
      for (let dx of [-span, span]) {
        box(30 + dx, y - 3, 3, 10, '#a6c1cc');
        r(31 + dx, y - 2, 1, 4, '#e0f4ff');
      }
      box(28, y - 1, 7, 6, '#61789a');
      r(29, y, 4, 1, '#a6c1cc');
      r(30, y + 1, 2, 2, '#cdeeff');
    }
    box(28, -14, 7, 6, '#992e45');
    box(26, 22, 11, 8, '#394462');
    r(27, 23, 8, 2, '#a6c1cc');
    r(28, 26, 2, 2, '#ffbf67');
    r(31, 26, 4, 1, '#61789a');

    // White, deep-set casements, blue sky and the lights of home.
    function windowAt(x, y, w, h) {
      r(x, y, w + 3, h + 4, '#48203396');
      box(x, y, w, h, straw, wine);
      r(x + 1, y + 1, w - 3, h - 3, cream);
      box(x + 3, y + 3, w - 6, h - 6, night ? '#ffaf45' : '#ef9446', '#713345');
      r(x + 4, y + 4, w - 8, 2, night ? '#e8743c' : '#a05d55');
      r(x + 4, y + 7, w - 8, h - 11, night ? '#ffdc6b' : '#ffbd50');
      r(x + 4, y + h - 10, w - 8, 6, night ? '#fff2a1' : '#ffe080');
      for (let i = 0; i < 6; i++) {
        r(x + 9 - i, y + 5 + i, 2, 1, '#fffac58f');
        r(x + w - 10 - i, y + h - 10 + i, 3, 1, '#fffac57a');
      }
      const mx = x + w / 2 - 1, my = y + Math.floor(h * .46);
      r(mx, y + 2, 3, h - 4, '#975744');
      r(mx, y + 2, 2, h - 4, linen);
      r(x + 2, my, w - 4, 3, '#b0634d');
      r(x + 2, my, w - 4, 2, cream);
      box(x - 2, y - 2, w + 4, 4, linen, wine);
      r(x - 1, y - 1, w + 1, 1, cream);
      box(x - 2, y + h - 2, w + 4, 5, straw, wine);
      r(x - 1, y + h - 1, w + 1, 1, cream);
    }
    windowAt(21, 77, 26, 26);
    windowAt(123, 77, 26, 26);

    // Gabled dormer with a carved vergeboard and little attic window.
    for (let x = 48; x <= 120; x++) {
      const y = Math.floor(2 + Math.abs(x - 84) * .9);
      r(x, y, 1, 66 - y, ink);
      if (x < 52 || x > 116) continue;
      r(x, y + 3, 1, 63 - y, [wine, sun, '#c14c41', '#c14c41', red][x % 5]);
      r(x, y + 5, 1, 11, '#3f1b3380');
    }
    for (const [ax, ay, bx, by] of [[43, 36, 84, 0], [84, 0, 125, 36]]) {
      slope(ax, ay, bx, by, 11, ink);
      slope(ax, ay + 1, bx, by + 1, 3, ax === 43 ? '#fc9249' : '#ae4338');
      slope(ax, ay + 3, bx, by + 3, 1, wine);
      slope(ax, ay + 4, bx, by + 4, 5, cream);
      slope(ax, ay + 7, bx, by + 7, 2, straw);
    }
    timber(50, 42, 6, 24);
    timber(112, 42, 6, 24);
    box(79, 11, 11, 6, straw, wine);
    r(80, 12, 9, 2, cream);
    box(81, 15, 7, 5, linen, wine);
    r(82, 16, 5, 2, cream);
    r(83, 20, 3, 2, wine);
    r(84, 19, 1, 2, straw);
    r(82, 4, 5, 1, ink);
    r(83, 2, 3, 2, ink);
    windowAt(72, 26, 24, 28);

    // Front door, recessed under the porch.
    box(69, 77, 30, 43, straw, wine);
    box(71, 79, 26, 41, '#31585c');
    for (let i = 0; i < 4; i++) {
      const x = 73 + i * 6;
      r(x, 84, 5, 33, '#367975');
      r(x, 91, 1, 24, '#50a187');
      r(x + 4, 89, 1, 27, '#28565d');
    }
    box(75, 85, 18, 14, '#204551');
    r(77, 87, 14, 9, night ? '#ffe89b' : '#e69a4c');
    r(77, 91, 14, 5, night ? '#ffefbe' : '#ffd162');
    r(83, 86, 2, 11, '#325760');
    r(76, 91, 16, 1, '#325760');
    for (let x of [75, 85]) {
      box(x, 102, 8, 12, '#438b7f', '#224755');
      r(x + 1, 103, 5, 1, '#6bab8f');
    }
    box(91, 100, 4, 5, '#eba741');
    r(92, 101, 2, 1, '#fff3a1');
    r(62, 78, 35, 7, '#26173470');

    // Raised verandah and steps.
    box(49, 116, 71, 10, '#a35b45');
    for (let i = 0; i < 14; i++) r(51 + 5 * i, 118, 4, 6, '#7f4947');
    box(48, 114, 73, 6, '#cb8152');
    r(49, 115, 71, 1, '#ffcb79');
    box(69, 114, 30, 5, '#804446', wine);
    r(71, 115, 26, 2, '#ce6551');
    for (let j = 0; j < 3; j++) {
      const x = 66 - j * 2, y = 118 + j * 6, w = 36 + j * 4;
      box(x, y, w, 7, '#80454a');
      r(x + 1, y + 1, w - 2, 3, '#d58a55');
      r(x + 1, y + 3, w - 2, 1, '#ffbc71');
      r(x + 1 + j * 3, y + 1, 5, 1, '#bb6246');
      r(x + 22 - j * 2, y + 2, 9, 1, '#eda362');
      r(x + 27 + j, y + 1, 3, 1, '#bc6348');
      r(x + 2, y + 4, 1, 1, '#40283b');
      r(x + w - 3, y + 4, 1, 1, '#40283b');
    }
    for (const x of [53, 109]) {
      timber(x, 76, 7, 43);
      r(x, 79, 7, 6, '#65283960');
      box(x - 1, 82, 9, 4, straw, wine);
      box(x - 1, 110, 9, 8, linen, wine);
      r(x, 111, 7, 1, cream);
      r(x, 114, 7, 1, straw);
    }
    tiles(84, 59, 30, 3, 3, (x, row) => x < 113 - 7 * row);

    // Iron lantern and bracket.
    r(101, 82, 2, 10, ink);
    r(100, 87, 5, 1, ink);
    box(99, 88, 7, 9, '#cd693c');
    r(98, 89, 9, 1, ink);
    r(100, 90, 5, 5, night ? '#ffca54' : '#ffac3a');
    r(101, 91, 2, 4, '#fff3a9');
    r(101, 97, 3, 1, ink);

    function leaves(x, y) {
      r(x - 2, y, 5, 3, '#1d3d3b');
      r(x - 1, y - 1, 3, 5, '#1d3d3b');
      r(x - 2, y - 1, 4, 3, pick(['#3f824c', '#539a4d', '#2c7050']));
      r(x - 1, y - 2, 2, 2, '#80b64f');
      if (random(4) === 1) r(x - 1, y - 2, 1, 1, '#d1d850');
    }
    function blossom(x, y) {
      r(x - 1, y - 1, 3, 4, '#a02950');
      r(x - 2, y, 5, 2, '#be3b61');
      r(x - 1, y - 2, 2, 4, '#fa5483');
      r(x - 2, y - 1, 5, 2, '#ff7091');
      r(x - 1, y - 2, 2, 1, '#ffbfad');
      r(x, y, 1, 1, '#ffed89');
    }
    for (const x of [20, 122]) {
      box(x + 1, 103, 26, 9, '#b86246');
      r(x + 2, 107, 24, 2, '#7e3940');
      box(x - 1, 103, 30, 4, '#ef9357');
      r(x + 2, 112, 3, 2, wine);
      r(x + 22, 112, 3, 2, wine);
      for (let i = 0; i < 16; i++) leaves(x + 2 * i - 1, 101 + random(4));
      for (let i = 0; i < 5; i++) blossom(x + 3 + 5 * i, 98 + random(5));
      leaves(x + 13, 104);
      leaves(x + 15, 106);
    }
    // Climbing vine by the left corner.
    for (let i = 0; i < 22; i++) {
      const j = Math.min(i, 17);
      const x = Math.round(9 + 3 * Math.sin(j * .66) + (i - j) * 3);
      leaves(x, 121 - j * 3);
      if (random(2)) leaves(x + 3, 119 - j * 3);
    }
    for (let i = 0; i < 9; i++) leaves(2 + i * 2, 122 - random(4));
    blossom(12, 90);
    blossom(6, 107);
    blossom(9, 116);

    // A little stack of birch beside the wall.
    box(144, 121, 31, 5, '#86534a');
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 4 - j; i++) {
        const x = 145 + 7 * i + 3 * j, y = 117 - j * 6;
        r(x - 2, y - 3, 7, 7, ink);
        r(x - 2, y - 2, 7, 5, '#ad7951');
        r(x - 1, y - 3, 5, 6, '#e8b873');
        r(x, y - 3, 4, 1, '#ffe59a');
        r(x, y - 1, 3, 3, '#a55e45');
        r(x + 1, y, 1, 1, '#f2c078');
      }
    }
    box(142, 100, 32, 4, '#834747');
    r(143, 101, 30, 1, '#c76f4d');
    r(144, 104, 2, 15, '#563442');
    r(170, 104, 2, 15, '#563442');
    for (let i = 0; i < 5; i++) leaves(166 + 2 * i, 123 - random(3));
    // Pot by the door.
    box(44, 118, 10, 10, '#ac4d36');
    r(45, 119, 4, 7, '#ec7946');
    box(42, 116, 14, 5, '#e77642');
    r(43, 117, 11, 1, '#ffae5d');
    for (let i = 0; i < 7; i++) leaves(43 + 2 * i, 113 + random(3));
    blossom(44, 113);
    blossom(48, 110);
    blossom(53, 112);
  }

  const cache = [];
  function draw(c, x, y, t = 0, darkness = 0) {
    c.save();
    c.translate(Math.round(x), Math.round(y));
    // A drift of wood smoke.
    for (let i = 0; i < 6; i++) {
      const p = ((t * .21 + i / 6) % 1);
      const h = Math.round(p * 39), w = Math.round(2 + p * 5);
      const a = 138 + Math.round(24 * p * p + 3 * Math.sin(t * 1.6 - p * 6));
      c.fillStyle = `rgba(255,235,208,${.62 * (1 - p)})`;
      c.fillRect(a - w + 1, -h - w, w * 2 - 1, w * 2 + 1);
      c.fillRect(a - w, -h - w + 2, 1, w * 2 - 3);
      c.fillRect(a + w, -h - w + 2, 1, w * 2 - 3);
    }
    const variant = darkness > .4 ? 1 : 0;
    if (typeof OffscreenCanvas === 'function') {
      if (!cache[variant]) {
        cache[variant] = new OffscreenCanvas(176, 150);
        const layer = cache[variant].getContext('2d');
        layer.translate(0, 14);
        paint(layer, variant);
      }
      c.drawImage(cache[variant], 0, -14);
    } else paint(c, variant);
    c.fillStyle = (t % 2 < .42) ? '#ff704c' : '#c53a50';
    c.fillRect(29, -13, 5, 3);
    c.fillStyle = (t % 2 < .42) ? '#fff29f' : '#ff824b';
    c.fillRect(30, -13, 2, 2);
    c.restore();
  }
  window.Cottage = {draw};
})();
