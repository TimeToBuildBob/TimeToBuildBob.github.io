/* The old observatory. A hydro plant and a buried archive share a narrow
   clearing with a radio telescope. Maps are static, power and water are live. */
(() => {
  'use strict';
  const sites = {
    hydro: { at: [180, 185], pin: [181, 107], hit: [68, 79, 210, 177], face: 'up' },
    dish: { at: [429, 83], edge: [469, 193], pin: [393, 66], hit: [411, 37, 573, 183], face: 'right' },
    vault: { at: [300, 305], edge: [279, 309], pin: [300, 237], hit: [240, 238, 363, 309], face: 'up' },
  };
  const assets = ['hydro', 'dish', 'vault'];
  const ink = '#111c30',
    steel = '#334359',
    deep = '#172a40',
    ice = '#80feff',
    sun = '#ffe495',
    rust = '#be623d';
  const { sin, cos, round: R, PI, sqrt, floor: F, min, max, abs, ceil } = Math,
    turn = PI * 2;
  const left = 224,
    up = 168,
    width = 640 + 2 * left,
    height = 360 + 2 * up;
  let c,
    seed = 774213,
    paper;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const n = (lo, hi) => lo + F((hi - lo + 1) * rand()),
    pick = (a) => a[F(rand() * a.length)];
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(R(x), R(y), R(w), R(h));
  }
  function box(x, y, w, h, color, line = ink) {
    rect(x, y, w, h, line);
    rect(x + 1, y + 1, w - 2, h - 2, color);
  }
  function oval(x, y, rx, ry, color) {
    for (let i = -F(ry); i <= ry; i++) {
      const dx = R(rx * sqrt(1 - (i * i) / (ry + 0.28) ** 2));
      rect(x - dx, y + i, 1 + 2 * dx, 1, color);
    }
  }
  function line(a, b, k, w = 1) {
    const len = max(abs(b[0] - a[0]), abs(b[1] - a[1])),
      r = F(w / 2);
    for (let i = 0; i <= len; i++)
      rect(a[0] + ((b[0] - a[0]) * i) / (len || 1) - r, a[1] + ((b[1] - a[1]) * i) / (len || 1) - r, w, w, k);
  }
  function stroke(p, k, w = 1) {
    for (let i = 1; i < p.length; i++) line(p[i - 1], p[i], k, w);
  }
  function poly(p, k) {
    const ys = p.map((a) => a[1]);
    for (let y = ceil(min(...ys)); y < max(...ys); y++) {
      const spans = [];
      let a = p.at(-1);
      for (const b of p) {
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y))
          spans.push(R(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])));
        a = b;
      }
      spans.sort((a, b) => a - b);
      for (let j = 1; j < spans.length; j += 2) rect(spans[j - 1], y, spans[j] - spans[j - 1] + 1, 1, k);
    }
  }
  function glow(x, y, r, color) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + '00');
    rect(x - r, y - r, r * 2, r * 2, grad);
  }
  const shade = '#0b213e75';
  function tree(x, y, z = 1, pine = true) {
    oval(x + 7, y, R(18 * z), 5, shade);
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    Trees[pine ? 'pine' : 'oak'](c, 0, 0, n(0, 15), 1);
    c.restore();
  }
  function bush(x, y) {
    oval(x + 3, y, 15, 4, shade);
    Trees.bush(c, x, y, n(0, 15), 1);
  }
  function moss(x, y, w, green = false) {
    const leaf = green
      ? ['#1b6348', '#529452', '#8aba54', '#b7d75e']
      : ['#104249', '#236455', '#3b8054', '#70a958'];
    for (let i = 0; i < w / 1.6; i++) {
      const a = n(x, x + w),
        b = n(y - 2, y + 2),
        l = n(2, 6);
      rect(a, b - 2, l, 4, leaf[0]);
      rect(a, b - 3, l, 3, leaf[1]);
      rect(a, b - 3, l - 1, 2, leaf[n(2, 3)]);
    }
  }
  function vine(x, y, h, green = false) {
    for (let i = 0; i < h; i++) {
      if (!n(0, 3)) x += pick([-1, 1]);
      rect(x, y + i, 2, 1, '#153e43');
      if (!n(0, 2)) {
        const d = pick([-1, 1]);
        rect(x + d, y + i, 3, 2, '#184645');
        rect(x + d, y + i, 2, 1, green ? '#a1c852' : '#69a955');
      }
    }
  }
  function rock(x, y, r) {
    oval(x + 2, y, r + 2, r * 0.43, shade);
    const shape = [
      [x - r, y - 2],
      [x - r + 1, y - r * 0.8],
      [x - 3, y - r * 1.1],
      [x + r - 2, y - r * 0.92],
      [x + r, y - 3],
      [x + 2, y + 1],
    ];
    poly(shape, '#243047');
    stroke([...shape, shape[0]], deep);
    poly(
      [
        [x - r + 1, y - 2],
        [x - r + 2, y - r * 0.8],
        [x - 4, y - r],
        [x + 1, y - r * 0.85],
        [x - 1, y - 2],
      ],
      '#3c5664'
    );
    poly(
      [
        [x - r + 2, y - r * 0.7],
        [x - 3, y - r * 1.05],
        [x + r - 3, y - r * 0.9],
        [x + 1, y - r * 0.58],
      ],
      '#64877d'
    );
    rect(x - r + 3, y - r * 0.82, 3, 1, '#93b992');
    if (r > 8) moss(x - r + 2, y - r * 0.85, r - 2);
  }
  function cliff(x, y, w, h) {
    const hues = ['#1b3348', '#314756', '#4f666b', '#718274', '#88a271'];
    for (let i = x; i < x + w;) {
      const size = n(8, 21),
        a = y + n(-3, 4),
        d = n(6, h - 3),
        l = n(4, 8);
      rect(i, a, size + 1, h, deep);
      rect(i, a, size - 2, h, hues[0]);
      rect(i, a, size - 4, d, hues[1]);
      rect(i, a, size - 2, l, hues[2]);
      rect(i + 1, a, size - 4, l - 2, hues[3]);
      rect(i + 1, a, size - 3, 1, hues[4]);
      for (let j = 0; j < 4; j++) rect(i + n(1, size - 4), a + n(l, h), 1, n(1, 6), pick(hues.slice(0, 2)));
      if (!n(0, 2)) vine(i + 5, a, n(5, h));
      if (n(0, 2)) moss(i - 2, a, size);
      i += size - 1;
    }
  }
  function terrain() {
    rect(-left, -up, width, height, '#346c59');
    for (let j = 0; j < 1100; j++) {
      const x = n(-75, 735),
        y = n(-50, 420),
        w = n(5, 30),
        h = n(4, 15);
      const k = pick(['#347257', '#337658', '#266057', '#296857', '#3e7d56', '#428359']);
      for (let i = 0; i < 4; i++) oval(x + n(-16, 16), y + n(-9, 9), w, h, k);
    }
    for (let j = 0; j < 24500; j++) {
      let x = n(-30, 700),
        y = n(-40, 390);
      rect(x, y, n(1, 3), 1, pick(['#25636199', '#8acd6d55', '#0e394954', '#78c75b44']));
      if (!n(0, 25)) tuft(x, y);
    }
    for (let j = 0; j < 1300; j++) {
      const x = n(0, 640),
        y = n(0, 360);
      rect(x, y, n(1, 3), 1, pick(['#92be62', '#6da567', '#65a96f', '#327163']));
    }
    // Upstream ravine. Each step into the distance has more mountain haze.
    for (let y = -120; y <= 447; y += 28) {
      for (let x = -left; x < width - left; x += n(14, 32)) {
        if (y > 54 && y < 411 && x > 20 && x < 632) continue;
        if (x > 284 && x < 356 && y > 9) continue;
        tree(x, y + n(-10, 10), y < 0 ? 0.85 : n(10, 14) * 0.1, n(0, 6) > 0);
      }
      if (y < 34) rect(-left, -up, width, up + y + 7, '#96ebeb34');
    }
    cliff(-80, 42, 335, 54);
    cliff(359, 39, 425, 57);
    for (let x = -50; x < 710; x += n(17, 34)) {
      if (x > 267 && x < 359) continue;
      tree(x, n(58, 78), n(10, 14) * 0.1);
      if (!n(0, 1)) bush(x + n(-7, 7), n(71, 81));
    }
    for (const [x, y, z] of [
      [255, 104, 1.42],
      [275, 109, 0.9],
      [391, 95, 1.3],
      [415, 114, 0.89],
      [371, 107, 0.8],
      [590, 185, 1.25],
      [608, 194, 1.56],
    ])
      tree(x, y, z);
  }
  function tuft(x, y) {
    rect(x - 2, y, 4, 1, '#205744');
    rect(x - 1, y - 1, 1, 2, '#205744');
    rect(x + 1, y - 2, 1, 2, '#357a49');
    rect(x - 2, y - 2, 1, 1, '#76aa50');
    rect(x + 2, y - 3, 1, 1, '#9cc362');
  }
  function flowers(x, y, count = 8, colors = ['#89caff', '#50cbd6', '#e4fbb6']) {
    for (let i = 0; i < count; i++) {
      const a = x + n(-9, 8),
        b = y + n(-4, 4),
        h = n(3, 8),
        col = pick(colors);
      rect(a, b - h, 1, h, '#184d4b');
      tuft(a, b);
      rect(a - 1, b - h + 1, 3, 2, '#28334f');
      rect(a - 1, b - h, 3, 2, col);
      rect(a, b - h - 1, 1, 2, '#fff5b8');
    }
  }

  const paths = [
    [
      [320, -78, 18],
      [327, 24, 16],
      [317, 70, 17],
      [318, 115, 18],
      [344, 151, 18],
      [348, 184, 20],
      [316, 205, 18],
    ],
    [
      [169, 179, 17],
      [212, 191, 15],
      [259, 201, 15],
      [316, 205, 17],
      [395, 194, 13],
      [451, 192, 15],
      [486, 193, 15],
    ],
    [
      [253, 200, 13],
      [220, 223, 13],
      [200, 260, 14],
      [240, 297, 13],
      [280, 308, 12],
      [333, 309, 14],
      [380, 296, 15],
      [408, 261, 14],
      [400, 224, 13],
      [407, 192, 13],
    ],
    [
      [420, 194, 13],
      [483, 221, 8],
      [523, 233, 6],
    ],
  ];
  function pathDistance(x, y) {
    let d = Infinity;
    for (const p of paths)
      for (let i = 1; i < p.length; i++) {
        const [a, b, r] = p[i - 1],
          dx = p[i][0] - a,
          dy = p[i][1] - b;
        const q = max(0, min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
        d = min(d, sqrt((a + dx * q - x) ** 2 + (b + dy * q - y) ** 2) - r - (p[i][2] - r) * q);
      }
    return d;
  }
  function pathsAndShadows() {
    // The path mask is also the collision map for the two walking bodies.
    for (let y = -25; y < 341; y++)
      for (let x = 141; x < 542; x++) {
        const d = pathDistance(x, y);
        if (d > 8) continue;
        if (d > 1) {
          if (!n(0, 34)) oval(x, y, n(3, 7), n(1, 4), pick(['#4d8358', '#648552', '#669953']));
          continue;
        }
        const colors = ['#557855', '#747c56', '#99815b', '#bb9665', '#c6a575', '#dfb982'];
        const q = d + n(-1, 1) + sin(x * 0.25) * sin(y * 0.17);
        const b = q > 0 ? 0 : q > -1 ? 1 : q > -2 ? 2 : q > -4 ? 3 : 4;
        rect(x, y, 1, 1, colors[b]);
        if (!n(0, 14)) rect(x - 3, y, 3, 1, colors[max(0, b + pick([-1, 1]))]);
        if (!n(0, 130)) rect(x - 2, y, 2, 1, '#f1cb88');
      }
    for (let y = 15; y < 152; y += 11) {
      const offset = R(5 * sin(y * 0.047) + max(0, y - 103) * 0.61);
      for (let j = -1; j < 2; j++) {
        const a = 320 + offset + j * 9 + n(-1, 1),
          b = y + n(-1, 1);
        oval(a, b, 5, 4, '#826550');
        oval(a, b - 1, 5, 4, '#928674');
        rect(a - 3, b - 4, 7, 1, '#d7c584');
        rect(a + 2, b - 2, 1, 3, '#696655');
      }
    }
    for (let j = 0; j < 46; j++) {
      const x = n(175, 482),
        y = n(167, 300);
      if (abs(pathDistance(x, y)) < 4) tuft(x, y);
    }
  }
  function riverX(y) {
    return 71 + 19 * sin((y - 112) * 0.034) - 11 * sin((y + 126) * 0.022);
  }
  function riverW(y) {
    return 40 + 7 * sin(y * 0.048) + 13 * cos(y * 0.027);
  }
  function gorge() {
    for (let y = 55; y < 500; y++) {
      const x = R(riverX(y)),
        w = R(riverW(y));
      for (const [d, k] of [
        [12, '#273b48'],
        [8, '#172a40'],
        [6, '#265467'],
        [3, '#40a7a5'],
        [-2, '#208c98'],
        [-6, '#1d798e'],
        [-12, '#286885'],
      ]) {
        rect(x - w - d, y, (w + d) * 2, 1, k);
      }
      for (let j = 0; j < 4; j++)
        rect(x + n(2 - w, w - 4), y, n(1, 8), 1, pick(['#50ceaf80', '#12416755', '#339ca5ad', '#4db3b672']));
      if (!n(0, 7)) rect(x + n(1 - w, w - 7), y, 6, 1, '#93e7cb');
    }
    for (let y = 134; y < 391; y += n(4, 17)) {
      const x = R(riverX(y)),
        w = R(riverW(y));
      for (let side of [-1, 1]) rock(x + side * (w + n(-2, 12)), y, n(6, 14));
    }
    for (let x = 0; x < 5; x++) {
      const y = n(252, 348),
        u = riverX(y) + n(-15, 15);
      rock(u, y, n(4, 9));
    }
    // Still upper pool set into the cliffs.
    for (let y = 59; y < 113; y++) {
      const w = min(79, 35 + (y - 59) * 2) + n(-2, 2);
      rect(94 - w, y, w * 2, 1, y < 64 ? '#1e5361' : y < 75 ? '#276b7b' : '#247f88');
      for (let j = 0; j < 5; j++)
        rect(n(94 - w, 83 + w), y, n(1, 11), 1, pick(['#133c5599', '#37afb580', '#80e4c274']));
    }
    for (const [x, y, z] of [
      [20, 102, 1.3],
      [27, 116, 1.08],
      [2, 158, 1.3],
      [155, 89, 0.85],
      [202, 98, 1.2],
      [228, 150, 1.34],
      [267, 150, 1.08],
    ])
      tree(x, y, z);
  }
  function hazard(x, y, w) {
    rect(x, y, w, 4, '#42303a');
    for (let a = x + 1; a < x + w - 3; a += 6) line([a, y + 3], [a + 3, y], '#ed953b', 2);
  }
  function railing(x, y, w, h = 10) {
    for (let i = 0; i <= w; i += 9) {
      rect(x + i, y - h, 2, h + 1, ink);
      rect(x + i, y - h, 1, h, '#a9653c');
    }
    rect(x, y - h + 5, w, 1, steel);
    rect(x, y - h, w, 2, ink);
    rect(x, y - h, w, 1, '#f3a650');
  }
  function girder(a, b, w = 4) {
    line(a, b, ink, w + 2);
    line(a, b, steel, w);
    line([a[0] - 1, a[1] - 1], [b[0] - 1, b[1] - 1], '#86a1a2', 1);
  }
  function pipe(path, w = 8) {
    stroke(path, ink, w + 3);
    stroke(path, '#80413b', w);
    stroke(
      path.map(([x, y]) => [x - 1, y - 1]),
      rust,
      w - 3
    );
    stroke(
      path.map(([x, y]) => [x - 2, y - 2]),
      '#e99150'
    );
  }
  function concrete(x, y, w, h) {
    box(x, y, w, h, '#4c5565');
    rect(x + 1, y + 1, w - 5, h - 3, '#75818a');
    rect(x + 1, y + 1, w - 5, 2, '#a9b5b1');
    for (let i = 0; i < w * h * 0.04; i++) {
      const a = n(x + 1, x + w - 5),
        b = n(y + 4, y + h - 4);
      rect(a, b, 1, n(1, 3), pick(['#808e8e', '#5c6977', '#9ea59d']));
    }
    rect(x + 1, y + 1, 1, h - 3, '#abb8a7');
    rect(x + 2, y + h - 5, w - 4, 4, '#313b50');
    for (let j = 0; j < w * 0.1; j++) vine(x + n(2, w - 4), y + 1, n(4, 18));
  }
  function hydro() {
    // Buttresses, penstocks, twin sluices and a cantilevered service gantry.
    oval(116, 166, 63, 14, shade);
    poly(
      [
        [9, 93],
        [148, 89],
        [173, 172],
        [6, 169],
      ],
      ink
    );
    for (const x of [18, 43, 78, 111, 138]) concrete(x, 93, 22, 78);
    for (const x of [46, 82]) box(x, 102, 35, 65, '#143954');
    for (const x of [22, 121, 140]) {
      pipe(
        [
          [x, 100],
          [x, 127],
          [x + 5, 139],
          [x + 5, 157],
          [x + 14, 166],
        ],
        12
      );
      for (const y of [114, 128, 149]) {
        box(x - 8 + (y > 128 ? 5 : 0), y, 16, 5, steel);
        rect(x - 6 + (y > 128 ? 5 : 0), y + 1, 12, 1, '#88a196');
      }
    }
    concrete(12, 86, 142, 18);
    rect(17, 91, 133, 2, '#304050');
    for (const x of [44, 81]) {
      box(x, 92, 36, 16, '#202e41');
      for (let j = 0; j < 4; j++) rect(x + 2, 94 + 3 * j, 32, 1, '#526576');
      hazard(x + 2, 91, 32);
    }
    for (const x of [14, 40, 77, 114, 142]) {
      box(x, 78, 9, 23, '#4d6770');
      rect(x + 1, 79, 6, 21, '#858f8b');
      box(x - 1, 74, 11, 8, '#9b5140');
      rect(x + 1, 75, 7, 2, '#f7ac5d');
      rect(x + 1, 99, 6, 2, '#e18d47');
    }
    railing(15, 86, 132, 7);
    rect(15, 86, 139, 3, steel);
    rect(14, 86, 139, 1, '#a3c4b5');
    moss(11, 85, 19, true);
    vine(29, 86, 27);
    vine(26, 86, 15);
    moss(121, 85, 29);
    vine(130, 87, 28);
    // Turbine control hut and a big mechanical governor wheel.
    oval(180, 174, 42, 10, shade);
    concrete(147, 124, 59, 53);
    box(145, 119, 63, 10, '#483340');
    rect(146, 120, 61, 3, '#bf5d32');
    rect(146, 120, 61, 1, '#ffb55a');
    rect(150, 129, 53, 4, '#233243');
    for (let x = 151; x < 198; x += 11) box(x, 134, 10, 9, '#162a47');
    box(168, 147, 21, 30, '#263f54');
    rect(170, 148, 17, 28, '#506c75');
    box(171, 149, 15, 12, '#172a3d');
    rect(171, 165, 14, 2, '#29394b');
    for (let x = 193; x <= 199; x += 2) rect(x, 151, 1, 16, '#233950');
    box(160, 172, 40, 6, '#819497');
    box(164, 176, 32, 5, '#54646c');
    rect(166, 177, 28, 1, '#c7c498');
    box(151, 111, 16, 9, steel);
    rect(152, 112, 14, 1, '#a2ad96');
    line([160, 111], [160, 95], ink, 2);
    rect(157, 94, 5, 4, '#f28a45');
    moss(175, 119, 33, true);
    vine(199, 120, 24, true);
    vine(197, 120, 16, true);
    oval(140, 148, 19, 19, ink);
    oval(140, 148, 17, 17, '#7e4137');
    oval(140, 148, 15, 15, '#152c41');
    for (let j = 0; j < 13; j++) {
      const a = (j * turn) / 13;
      rect(140 + 16 * cos(a), 148 + 16 * sin(a), 1, 1, '#f3ac6f');
    }
    rock(130, 171, 8);
    rock(144, 178, 11);
    bush(215, 171);
    flowers(214, 176);
    flowers(139, 190, 7, ['#fc8069', '#f7a453']);
  }
  function flow(t, on) {
    for (const x of [45, 82]) {
      const w = on ? 31 : 23,
        x0 = x + (on ? 1 : 6);
      for (let i = 0; i < w; i++) {
        const d = abs(i - w / 2),
          z = (3 * i + F(i / 7)) % 11;
        const top = 104 + (z % 3) * 2;
        rect(
          x0 + i,
          top,
          1,
          174 - top,
          d > w / 2 - 2 ? '#307b98' : z < 4 ? '#84d9df' : z < 7 ? '#55b6cf' : '#60c8cf'
        );
        const q = (t * (on ? 73 : 55) + i * 4.5 + z * 14) % 60;
        const trail = (t * 43 + sin(i * 4.5) * 12 + 30) % 40;
        rect(x0 + i, top + trail, 1, 7, '#91e6dfaa');
        if (z < 4) rect(x0 + i, 166 - trail * 0.2, 1, 8, '#cff3e8bb');
        rect(x0 + i, top + q, 1, min(11, 174 - top - q), z < 4 ? '#d7f4e3' : '#abede7');
      }
      for (let i = 0; i < 6; i++) {
        const phase = (t * 0.68 + i / 6) % 1,
          dx = x0 + w * 0.5,
          dy = 178 + phase * 12;
        c.globalAlpha = 1 - phase;
        rect(dx - w * 0.5 * phase, dy, w * phase, 1, '#93efe5');
        rect(dx - w * 0.5 * phase - 3, dy - 1, 4, 1, '#93efe5');
        rect(dx + w * 0.5 * phase - 2, dy - 1, 5, 1, '#93efe5');
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {
        const f = t * 5 + i * 19,
          dx = x0 + (w * i) / 9;
        oval(dx, 175 + 2 * sin(f), 6, 4, '#5abcc2');
        oval(dx, 171 + 2 * sin(f), 4, 3, '#e4ffea');
        if (i % 2) rect(dx + sin(f) * 5, 162 + sin(f) * 4, 2, 2, '#e1fff5');
        rect(dx - sin(f) * 4, 173 + cos(f) * 5, 3, 1, '#ddfff1');
        rect(dx, 171 + sin(f) * 2, 2, 1, '#aad9d6');
      }
    }
    for (let j = 0; j < 17; j++) {
      const y = 178 + ((j * 27 + t * 26) % 166);
      rect(riverX(y) + sin(11 * j) * 0.68 * riverW(y), y, 3 + (j % 7), 1, '#95ebcf');
    }
    const a = on ? t * 1.6 : 0;
    for (let i = 0; i < 8; i++) {
      const q = a + (turn * i) / 8;
      line([140 + 5 * cos(q + 0.3), 148 + 5 * sin(q + 0.3)], [140 + 12 * cos(q), 148 + 12 * sin(q)], '#bd633e', 3);
      rect(140 + 11 * cos(q) - 1, 147 + 11 * sin(q), 2, 1, on ? ice : '#ffc879');
    }
    oval(140, 148, 6, 6, '#835249');
    oval(140, 148, 4, 4, '#a4a08b');
    oval(140, 148, 2, 2, on ? ice : deep);
    if (on)
      for (let x = 152; x < 199; x += 11) {
        rect(x, 135, 8, 7, '#e88336');
        rect(x + 1, 135, 7, 5, '#ffce67');
        rect(x + 1, 135, 7, 2, '#fffebe');
      }
    for (let x = 173; x < 185; x += 3) rect(x, 154 + sin(t * 3 + x) * 2, 2, 2, on ? ice : '#f48346');
  }
  // Project rings of the reflector from a paraboloid, with a second skin
  // tucked behind the lip. The receiver sits at the intersection of 4 spars.
  const bowl = (a, r, z = 0) => {
    const d = r * r * 0.0055 - z;
    return [
      513 - 0.65 * d + r * (0.692 * cos(a) + 0.316 * sin(a)),
      124 - 0.625 * d + r * (-0.721 * cos(a) + 0.302 * sin(a)),
    ];
  };
  function arc(radius, offset = 0, from = 0, to = turn) {
    return Array.from({ length: 121 }, (_, i) => bowl(from + ((to - from) * i) / 120, radius, offset));
  }
  function dish() {
    oval(517, 179, 73, 18, shade);
    oval(516, 175, 53, 14, shade);
    // Motorized turntable.
    for (let x of [459, 542]) {
      concrete(x, 153, 20, 24);
      girder([x + 9, 158], [514, 106], 9);
    }
    box(458, 169, 112, 11, '#627987');
    rect(459, 171, 108, 2, '#b3c2b0');
    rect(461, 176, 105, 4, '#303a53');
    for (let x = 463; x < 560; x += 14) rect(x, 174, 2, 2, ink);
    box(471, 161, 80, 11, '#983b32');
    rect(473, 162, 76, 3, '#ec7742');
    box(477, 150, 71, 13, deep);
    for (let x = 478; x < 543; x += 4) rect(x, 151, 1, 9, '#516079');
    girder([492, 161], [502, 122], 12);
    girder([530, 160], [520, 122], 12);
    girder([487, 134], [536, 134], 7);
    box(460, 147, 24, 24, '#45596a');
    rect(461, 148, 19, 3, '#97a5a4');
    rect(461, 151, 3, 18, rust);
    box(466, 152, 14, 10, deep);
    rect(469, 165, 11, 2, deep);
    hazard(484, 162, 18);
    hazard(532, 162, 18);
    // Side ribs.
    const edge = arc(83),
      back = arc(83, 7);
    for (let j = 0; j < 20; j++) {
      const a = (turn * j) / 20;
      girder([518, 123], bowl(a, 81, 4), 5);
    }
    stroke(back, ink, 6);
    stroke(back, '#45526c', 4);
    for (let j = 0; j < 40; j++) {
      const a = (turn * j) / 40;
      line(bowl(a, 82), bowl(a, 82, 9), ink, 3);
      line(bowl(a, 82), bowl(a, 82, 8), j % 5 ? '#b4b6ae' : '#eb7942');
    }
    poly(edge, ink);
    stroke(edge, ink, 5);
    const colors = [
      '#455d78',
      '#586e87',
      '#70869b',
      '#8e9fab',
      '#a2b3bb',
      '#b7c8ca',
      '#d4e0d4',
      '#edeedc',
      '#fffae1',
    ];
    for (let ring = 0; ring < 7; ring++) {
      const inner = ring * 12,
        outer = min(82, inner + 12);
      for (let j = 0; j < 24; j++) {
        const a = (turn * j) / 24,
          b = (turn * (j + 1)) / 24;
        const vertices = arc(outer, 0, a, b)
          .filter((_, k) => k % 20 === 0)
          .concat(arc(inner, 0, b, a).filter((_, k) => k % 20 === 0));
        const l = R(4.2 + ring * 0.18 + sin(a + 0.06) * 2.1 - cos(a) * 0.5);
        poly(vertices, colors[min(8, max(0, l + n(-1, 1)))]);
      }
    }
    for (let r = 12; r < 79; r += 12) stroke(arc(r), '#263b5f7c');
    for (let j = 0; j < 24; j++) {
      const a = (turn * j) / 24;
      const points = Array.from({ length: 38 }, (_, k) => bowl(a, 7 + 2 * k));
      stroke(points, '#344863aa');
      if (j % 3 === 0)
        stroke(
          points.map(([x, y]) => [x - 1, y]),
          '#f8faf2ab'
        );
    }
    stroke(edge, '#2c415f', 4);
    stroke(edge, '#ffecce', 2);
    for (let j = 0; j < 16; j++) {
      const a = (turn * j) / 16;
      stroke(arc(83, 0, a, a + 0.09), j % 2 ? rust : '#95a1ab', 3);
      const [x, y] = bowl(a, 83);
      rect(x - 1, y - 1, 2, 2, ink);
    }
    // Three narrow orange maintenance stripes on the windward panels.
    for (let i = 0; i < 3; i++) {
      const a = 4.82 + i * 0.075;
      stroke(arc(78, 0, a, a + 0.045), '#ef8344', 3);
      stroke(arc(75, 0, a, a + 0.045), '#a04f38', 2);
    }
    const focus = [438, 52];
    for (let j = 0; j < 4; j++) {
      const a = (turn * (j + 0.5)) / 4;
      const pt = bowl(a, 79);
      girder(pt, focus, 2);
      oval(...pt, 4, 4, ink);
      oval(...pt, 3, 3, '#f57839');
      const [x, y] = pt;
      rect(x - 1, y - 2, 3, 1, '#ffda82');
    }
    // Suspended focus cabin and calibrator.
    line([455, 66], [433, 46], ink, 10);
    line([455, 66], [433, 46], '#a14436', 8);
    line([455, 64], [433, 44], '#f9763b', 4);
    line([453, 62], [432, 43], '#ffcd76', 1);
    line([443, 62], [454, 50], ink, 5);
    line([443, 62], [454, 50], '#586a7d', 3);
    oval(431, 45, 7, 7, ink);
    oval(431, 45, 5, 5, '#62738a');
    oval(430, 44, 4, 4, '#24374e');
    line([426, 41], [419, 34], ink, 3);
    line([426, 40], [419, 33], '#ec995a', 1);
    moss(544, 174, 26);
    vine(554, 174, 11);
    bush(572, 182);
    rock(579, 192, 9);
    flowers(561, 189, 11, ['#fb9b5b', '#ffd658', '#ec7679']);
    // A fallen service ladder by the base.
    for (let i = 0; i < 5; i++) {
      const y = 178 + i * 3;
      rect(497 - i, y, 29, 3, '#455369');
      rect(497 - i, y, 29, 1, '#acb7a3');
    }
    railing(527, 178, 28, 8);
    box(458, 172, 26, 8, '#293948');
    box(462, 164, 18, 14, '#984437');
    rect(463, 164, 16, 2, '#ffd06b');
    rect(465, 167, 12, 7, ink);
    for (let j = 465; j < 477; j += 3) rect(j, 175, 2, 1, '#ffb257');
  }
  function tracking(t, on) {
    const color = on ? ice : sin(t * 3) > 0.4 ? '#ffe89a' : '#ee5d32';
    oval(418, 33, 2, 2, color);
    oval(430, 44, 2, 2, color);
    if (!on) {
      rect(466, 170, 3, 2, '#f89547');
      return;
    }
    for (let j = 0; j < 6; j++) {
      const i = 2 + R(2 * sin(j + t * 4));
      rect(465 + 2 * j, 173 - i, 1, i, ice);
    }
    const f = (t * 0.33) % 1;
    c.globalAlpha = sin(f * PI) * 0.78;
    stroke(arc(20 + f * 62), ice, 2);
    stroke(arc(17 + f * 62), '#eaffff');
    c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.55 + (i * turn) / 3;
      oval(...bowl(a, 82), 2, 2, ice);
    }
  }
  function vault() {
    oval(305, 281, 73, 18, shade);
    cliff(232, 250, 134, 34);
    for (const [x, y, z] of [
      [238, 254, 0.73],
      [361, 254, 0.94],
      [376, 258, 0.64],
    ])
      tree(x, y, z);
    for (let i = 0; i < 5; i++) bush(241 + 29 * i, 250 + n(-5, 5));
    // Stepped battlements, exposed pipes and the low maintenance hatch.
    poly(
      [
        [239, 289],
        [239, 266],
        [254, 245],
        [342, 245],
        [361, 268],
        [361, 290],
      ],
      ink
    );
    poly(
      [
        [241, 286],
        [241, 267],
        [255, 247],
        [341, 247],
        [359, 268],
        [359, 287],
      ],
      '#647385'
    );
    poly(
      [
        [246, 268],
        [256, 249],
        [339, 249],
        [353, 268],
      ],
      '#a5a58b'
    );
    for (let x of [248, 322]) {
      concrete(x, 266, 25, 24);
      box(x + 3, 268, 20, 16, '#273248');
      for (let j = 0; j < 4; j++) rect(x + 5, 270 + j * 3, 16, 1, '#697285');
      pipe(
        [
          [x + 2, 286],
          [x + 2, 258],
          [x + 6, 255],
          [x + 20, 255],
          [x + 24, 259],
          [x + 24, 277],
        ],
        6
      );
    }
    const arch = [
      [266, 293],
      [266, 263],
      [279, 248],
      [321, 248],
      [334, 263],
      [334, 293],
    ];
    stroke(arch, ink, 10);
    stroke(arch, '#a74d38', 6);
    stroke(
      arch.map(([x, y]) => [x - 1, y - 1]),
      '#f8a363',
      2
    );
    poly(
      [
        [270, 294],
        [270, 264],
        [280, 251],
        [320, 251],
        [330, 264],
        [330, 294],
      ],
      deep
    );
    box(276, 270, 49, 26, '#314055');
    box(281, 274, 39, 23, '#0c182b');
    for (let x = 282; x < 320; x += 4) rect(x, 275, 2, 6 + (x % 5), '#43536a');
    rect(281, 292, 40, 5, '#1b2b40');
    for (let j = 0; j < 4; j++) {
      rect(277 - j * 2, 297 + j * 2, 46 + j * 4, 2, '#38445e');
      rect(277 - j * 2, 297 + j * 2, 46 + j * 4, 1, '#8a9187');
    }
    hazard(267, 290, 13);
    hazard(322, 290, 13);
    for (let x of [270, 322]) {
      box(x, 267, 9, 23, ink);
      rect(x + 1, 268, 7, 21, '#46536b');
      box(x + 2, 269, 5, 16, '#26324b');
      box(x, 288, 9, 8, '#46536b');
    }
    for (const [r, k] of [
      [17, ink],
      [15, '#657789'],
      [13, deep],
      [11, rust],
      [10, '#14283d'],
    ])
      oval(300, 259, r, r, k);
    for (let j = 0; j < 12; j++) {
      const a = (turn * j) / 12;
      rect(299 + 14 * cos(a), 258 + 14 * sin(a), 2, 2, j % 2 ? '#e89954' : ink);
    }
    for (const [x, y, w] of [
      [227, 262, 15],
      [237, 282, 10],
      [248, 255, 16],
      [327, 252, 11],
      [345, 266, 17],
      [364, 279, 14],
    ]) {
      moss(x, y, w, true);
      vine(x + 3, y, 13, true);
    }
    rock(240, 286, 9);
    rock(234, 279, 12);
    rock(367, 288, 9);
    rock(356, 291, 6);
    flowers(257, 296);
    flowers(348, 297);
  }
  function hatch(t, on) {
    const color = on ? ice : sin(t * 3) > 0.5 ? '#ff8b38' : '#dc5031';
    stroke(
      [
        [300, 252],
        [306, 259],
        [300, 266],
        [294, 259],
        [300, 252],
      ],
      color,
      2
    );
    rect(299, 257, 2, 4, color);
    if (!on) return;
    for (let i = 0; i < 2; i++) {
      const a = t + i * PI;
      oval(300 + 13 * cos(a), 259 + 13 * sin(a), 1, 1, ice);
    }
    rect(281, 275, 39, 21, ink);
    for (let j = 0; j < 6; j++) {
      const x = j * 2;
      rect(281 + x, 275 + j, 1, 21 - j * 2, j % 2 ? '#33818a' : ice);
      rect(319 - x, 275 + j, 1, 21 - j * 2, j % 2 ? '#33818a' : ice);
    }
    rect(294, 283, 13, 9, '#237d8b');
    rect(295, 284, 11, 8, '#73ffe9');
    for (let x of [274, 326]) rect(x, 270, 1, 14, ice);
    for (let j = 0; j < 4; j++)
      rect(297 - j, 296 + j * 2, 7 + j * 2, 1, j === F(t * 6) % 4 ? '#ddfff1' : '#4c9791');
  }
  const conduits = {
    hydro: [
      [320, 127],
      [299, 148],
      [299, 166],
      [271, 194],
      [213, 194],
      [204, 185],
      [181, 185],
      [181, 179],
    ],
    dish: [
      [339, 128],
      [353, 142],
      [412, 142],
      [445, 175],
      [445, 185],
      [473, 185],
      [473, 178],
    ],
    vault: [
      [333, 139],
      [347, 153],
      [347, 189],
      [335, 201],
      [313, 201],
      [300, 214],
      [300, 242],
    ],
  };
  const tracks = {};
  function cables() {
    for (const id of assets) {
      const shape = conduits[id];
      stroke(shape, ink, 6);
      stroke(shape, '#47516a', 4);
      stroke(shape, '#16293f', 2);
      const points = (tracks[id] = []);
      for (let j = 1; j < shape.length; j++) {
        const [x, y] = shape[j - 1],
          dx = shape[j][0] - x,
          dy = shape[j][1] - y,
          len = max(abs(dx), abs(dy));
        for (let i = 0; i < len; i++) points.push([x + (i * dx) / len, y + (i * dy) / len]);
      }
      for (let i = 13; i < points.length - 3; i += 34) {
        const [x, y] = points[i];
        box(x - 4, y - 4, 8, 7, '#ba6c36');
        rect(x - 3, y - 3, 6, 2, '#ffd56d');
      }
    }
    oval(329, 130, 16, 12, ink);
    oval(329, 129, 15, 10, '#77879a');
    oval(329, 128, 12, 9, deep);
    for (let i = 0; i < 8; i++) {
      const a = (turn * i) / 8;
      rect(328 + 11 * cos(a), 127 + 8 * sin(a), 2, 2, '#dd9b47');
    }
  }
  function pulses(t, s) {
    for (const id of assets)
      if (s.links.includes(id)) {
        const path = tracks[id];
        for (let i = 0; i < path.length; i++) {
          const off = (1000 + i - F(t * 45)) % 50;
          rect(...path[i], 1, 1, off < 8 ? '#d9fff3' : '#10ddde');
          if (off === 7) rect(path[i][0] - 1, path[i][1] - 1, 3, 3, ice);
        }
      }
    const live = assets.filter((id) => s.links.includes(id)).length;
    for (let i = 0; i < 3; i++) {
      const a = (i * turn) / 3 - PI / 2;
      oval(329 + 5 * cos(a), 128 + 4 * sin(a), 2, 2, i < live ? ice : '#db6937');
    }
  }
  function woodland() {
    for (const x of [111, 135, 172]) tree(x, 249 + n(-16, 20), n(7, 12) * 0.1);
    for (const [x, y, z] of [
      [14, 235, 1.3],
      [203, 351, 0.92],
      [464, 295, 1.03],
      [504, 333, 1.41],
      [573, 307, 1.08],
      [622, 318, 1.34],
      [606, 274, 1.1],
      [637, 218, 1.1],
    ])
      tree(x, y, z);
    for (let x = -25; x < 672; x += n(12, 26)) {
      const y = n(391, 428);
      tree(x, y, n(8, 12) * 0.1, n(0, 7) > 0);
      if (!n(0, 1)) bush(x + n(-12, 10), y - 50);
    }
    for (const [x, y] of [
      [26, 272],
      [129, 252],
      [141, 258],
      [155, 244],
      [159, 264],
      [180, 275],
      [163, 320],
      [194, 311],
      [221, 328],
      [250, 339],
      [349, 344],
      [380, 336],
      [406, 301],
      [439, 285],
      [476, 299],
      [589, 271],
      [537, 298],
      [533, 286],
      [607, 210],
      [412, 175],
      [390, 161],
      [281, 171],
      [276, 142],
      [261, 132],
      [234, 176],
      [355, 78],
      [376, 89],
    ])
      bush(x, y);
    for (const [x, y] of [
      [264, 163],
      [281, 177],
      [231, 154],
      [318, 161],
      [372, 170],
      [391, 166],
      [415, 181],
      [568, 249],
      [465, 264],
      [445, 291],
      [489, 273],
      [185, 264],
      [162, 282],
      [125, 203],
      [229, 314],
      [259, 331],
      [309, 345],
      [371, 330],
    ])
      rock(x, y, n(5, 11));
    const pink = ['#cc5288', '#ff88a4', '#ffaf92'];
    for (const [x, y] of [
      [177, 280],
      [206, 302],
      [227, 320],
      [305, 341],
      [375, 337],
      [409, 308],
      [470, 278],
      [495, 275],
      [586, 266],
      [530, 203],
      [408, 178],
      [389, 170],
      [340, 94],
      [349, 110],
      [286, 126],
      [235, 181],
      [179, 229],
      [383, 227],
      [210, 235],
      [235, 216],
      [377, 290],
    ])
      flowers(x, y, n(5, 13), n(0, 1) ? pink : undefined);
    // Hazes settle in the folds of the ravine.
    glow(175, 46, 124, '#a4e7ca39');
    glow(74, 38, 86, '#72d6ec24');
    glow(386, 26, 112, '#8adbc434');
    glow(133, 181, 64, '#7beedc1b');
    glow(275, 277, 116, '#68e0db0a');
    glow(320, 290, 120, '#68e0db12');

    // Faint sunlight through the dusty air.
    for (const [x, y, span] of [
      [204, 139, 26],
      [313, 207, 36],
      [381, 213, 15],
      [550, 237, 50],
      [398, 156, 9],
    ]) {
      const beam = c.createLinearGradient(0, y - 135, 0, y + 16);
      beam.addColorStop(0, '#ffec8618');
      beam.addColorStop(0.45, '#f9eda339');
      beam.addColorStop(1, '#fff48400');
      poly(
        [
          [x - 115, y - 203],
          [x - 115 + span, y - 203],
          [x + span * 2, y + 20],
          [x, y + 20],
        ],
        beam
      );
      poly(
        [
          [x - 128, y - 203],
          [x - 123, y - 203],
          [x - 6, y + 20],
          [x - 11, y + 20],
        ],
        beam
      );
    }
    margins();
    const fall = c.createRadialGradient(320, 148, 150, 320, 148, 407);
    fall.addColorStop(0, '#0e224500');
    fall.addColorStop(0.56, '#0b234324');
    fall.addColorStop(1, '#080e29b5');
    rect(-left, -up, width, height, fall);
  }
  function margins() {
    // Tall and panoramic windows see past the play area.
    for (let i = 0; i < 114; i++) {
      const x = R(324 - i * 0.12 + sin(i * 0.1) * 4),
        w = R(17 - i * 0.14),
        y = -26 - i;
      rect(x - w, y, w * 2, 1, '#686d55');
      rect(x - w + 1, y, w * 2 - 2, 1, '#b59265');
      rect(x - w + 3, y, w * 2 - 6, 1, '#c7ab7c');
      if (w > 6) rect(x + n(3 - w, w - 4), y, 2, 1, '#d9b980');
    }
    for (let x = 282; x < 345; x += 12) tree(x, -90 + n(-12, 10), 0.88);
    tree(296, -32, 0.85);
    tree(346, -45, 0.89);
    tree(299, 0, 0.8);
    tree(358, -5, 0.9);
    glow(314, -99, 135, '#96cbcca9');
    for (let x = -left; x < width - left; x += n(12, 21)) {
      if (x < -10 || x > 655) tree(x, n(103, 140), n(10, 14) * 0.1);
      tree(x, n(485, 526), n(11, 14) * 0.1);
      tree(x, n(542, 589), n(11, 14) * 0.1);
    }
  }
  function init() {
    paper = document.createElement('canvas');
    paper.width = width;
    paper.height = height;
    c = paper.getContext('2d', { alpha: false });
    c.imageSmoothingEnabled = false;
    c.translate(left, up);
    terrain();
    pathsAndShadows();
    gorge();
    hydro();
    dish();
    vault();
    cables();
    woodland();
    rock(39, 173, 10);
    rock(28, 177, 7);
    for (let y = 230; y < 330; y += 17) {
      const x = F(riverX(y) - riverW(y) + 7);
      oval(x, y + 1, 5, 2, '#1c344b');
      oval(x, y, 5, 2, '#7ab66b');
      rect(x - 2, y - 2, 3, 1, '#bace7c');
      if (y % 3 === 0) rect(x - 1, y - 4, 2, 3, '#fdac9a');
    }
  }
  function draw(ctx, t, s) {
    if (!paper) init();
    c = ctx;
    c.drawImage(paper, -left, -up);
    flow(t, s.links.includes('hydro'));
    tracking(t, s.links.includes('dish'));
    hatch(t, s.links.includes('vault'));
    pulses(t, s);
  }
  function lights(ctx, t, s) {
    c = ctx;
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let j = 0; j < 34; j++) {
      const x = R(30 + ((j * 239) % 564) + sin(t * 0.72 + j) * 7),
        y = R(98 + ((j * 197) % 231) + 5 * sin(j * 77 + t * 1.1));
      c.globalAlpha = 0.5 + 0.4 * cos(t + j);
      glow(x, y, 5, '#00ffe796');
      rect(x, y, 1, 1, '#9bfff1');
    }
    c.globalAlpha = 1;
    glow(90, 166, 55, '#18eaff54');
    glow(300, 259, 24, s.links.includes('vault') ? '#25f2ff91' : '#fa5c2844');
    if (s.links.includes('vault')) glow(300, 294, 34, '#25eaff9c');
    if (s.links.includes('dish')) {
      glow(430, 44, 32, '#43fbff92');
      glow(478, 105, 68, '#44e8eb4c');
    }
    if (s.links.includes('hydro')) {
      glow(178, 140, 38, '#ff8e1c91');
      glow(140, 148, 16, '#3fefff6e');
    }
    c.restore();
  }
  function can(x, y, body) {
    if (body === 'drone') return x >= 27 && x <= 612 && y >= 12 && y <= 336;
    if (x < 151 || x > 530 || y < 12 || y > 325) return false;
    if ((y < 178 && x < 214) || (y < 186 && x > 430) || (x > 500 && y >= 222)) return false;
    if (x > 230 && x < 380 && y > 224 && y < 296) return false;
    if (y >= 173 && y <= 196 && x >= 162 && x <= 213) return true;
    if (y >= 179 && y <= 207 && x >= 448 && x <= 493) return true;
    if (y > 274 && y < 306 && x > 267 && x < 333) return body === 'dog' && y >= 299 && x >= 285 && x <= 314;
    return pathDistance(x, y) < 7;
  }
  window.Forest = { draw, lights, sites, can };
})();
