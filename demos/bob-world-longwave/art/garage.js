// Home. The carpentry, tools and machines form one cached pixel layer.
// The rack, terminal, and installed upgrades are painted over that layer.
(() => {
  'use strict';
  const ink = '#20253a';
  const black = '#101a2d';
  const iron = '#394462';
  const steel = '#61789a';
  const silver = '#a6c1cc';
  const cedar = '#7b3e39';
  const wood = '#a85e3e';
  const honey = '#d3894d';
  const pine = '#ffbf67';
  const cream = '#fff2ca';
  const red = '#ad4342';
  let layer, ctx;

  function r(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function cut(x, y, w, h, color, edge = 1) {
    r(x + edge, y, w - edge * 2, h, color);
    r(x, y + edge, w, h - edge * 2, color);
  }
  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    r(x - radius, y - radius, radius * 2, radius * 2, light);
  }

  function room() {
    // Foundation, recessed door track and mottled concrete.
    r(7, 26, 184, 114, ink);
    r(9, 138, 180, 2, '#4e4c5c');
    r(11, 80, 176, 58, '#55586e');
    const slate = ['#7c8093', '#85889a', '#818599', '#747b91', '#828597'];
    for (let j = 0; j < 4; ++j) {
      for (let i = 0; i < 7; ++i) {
        const x = 15 + i * 24, y = 81 + j * 13;
        r(x, y, 23, 12, slate[(i + 2 * j + i * j) % 5]);
        r(x, y, 23, 1, '#a7aec033');
        r(x, y, 1, 12, '#a7aec040');
        if ((i + j) % 3 === 0) {
          r(x + 4, y + 6, 3, 1, '#484e642b');
          r(x + 8, y + 5, 1, 1, '#5d5c6e57');
          r(x + 14, y + 9, 3, 1, '#f3eff92b');
        }
      }
    }
    r(11, 80, 176, 11, '#1a1e43a0');
    r(11, 91, 176, 6, '#1713394b');
    r(11, 97, 176, 5, '#1411321f');
    for (let j = 0; j < 15; ++j) {
      r(14, 81 + j * 4, 17 - j, 4, '#16153549');
      r(176, 81 + j * 4, 9, 4, '#15163930');
    }
    r(13, 133, 172, 5, iron);
    r(13, 134, 172, 2, silver);
    r(12, 137, 172, 1, '#8496a7');
    for (let x = 17; x < 185; x += 16) r(x, 135, 2, 1, '#485974');

    // Timber backing and support columns.
    r(11, 22, 176, 58, '#361f2c');
    for (let i = 0; i < 22; i++) {
      const x = 11 + i * 8;
      r(x, 23, 7, 55, ['#753c36', '#804339', '#824139', '#6e3935'][i % 4]);
      r(x, 24, 1, 54, '#975238');
      r(x + 3, 35 + (i * 13 % 16), 1, 17, '#2d19352b');
    }
    r(12, 75, 174, 6, '#472432');
    r(12, 76, 174, 1, cedar);
    for (const x of [13, 69, 132, 178]) {
      r(x, 23, 8, 58, '#401f2e');
      r(x + 1, 23, 4, 55, cedar);
      r(x + 1, 23, 1, 55, wood);
    }
    r(11, 25, 176, 12, '#2d1f3199');
    r(11, 25, 176, 6, '#241c2f77');
  }

  function frame() {
    // Painted red siding and ivory corner boards.
    for (const x of [5, 182]) {
      r(x - 1, 19, 13, 121, ink);
      r(x, 20, 10, 118, red);
      for (let y = 29; y < 138; y += 6) {
        r(x, y, 10, 1, '#752d37');
        r(x, y + 1, 10, 1, '#dd6146');
      }
      r(x, 25, 2, 114, '#efbc90');
      r(x, 25, 1, 114, cream);
      r(x + 8, 26, 2, 113, '#682534');
      r(x + 10, 26, 1, 112, '#3c2935');
      r(x, 26, 11, 14, '#1e16375e');
      // Concrete foot.
      cut(x - 2, 129, 15, 13, ink);
      r(x - 1, 130, 13, 5, '#d3b392');
      r(x - 1, 130, 12, 1, cream);
      r(x - 1, 135, 13, 6, '#88828b');
      r(x - 1, 135, 2, 6, '#baaeab');
      r(x + 9, 135, 3, 6, '#555169');
      r(x + 2, 138, 4, 1, '#76707d');
    }

    // Shallow charcoal tiles with broken reflections at the leading edges.
    for (let tier = 0; tier < 4; tier++) {
      const y = 2 + tier * 5, x = 4 - tier;
      r(x, y, 198 - 2 * x, 6, ink);
      for (let i = 0; i < 15; ++i) {
        const left = Math.max(x + 1, x + 1 + i * 14 - tier % 2 * 7);
        const right = Math.min(197 - x, x + 14 + i * 14 - tier % 2 * 7);
        if (right <= left) break;
        const w = right - left;
        const n = (i * 3 + tier * 7 + i * tier) % 5;
        r(left, y, w, 4, ['#45506a', '#3c4964', '#36415d', '#444e66', '#38445f'][n]);
        r(left, y, 1, 4, '#566380');
        r(left + 1, y + 4, w - 1, 1, '#293451');
        r(left + 1, y + 3, w - 2, 1, '#505b74');
        if (n < 3 && w > 6) r(left + 1, y + 3, 2 + n, 1, '#6d7f94');
      }
    }
    cut(5, 0, 188, 5, ink);
    r(6, 1, 186, 1, '#8799ab');
    r(6, 2, 186, 2, '#546482');
    for (let i = 19; i < 190; i += 29) r(i, 1, 1, 3, '#343e5a');
    for (let i = 0; i < 10; i++) {
      r(5 - (i >> 1), 2 + i * 2, 4, 2, ink);
      r(6 - (i >> 1), 2 + i * 2, 2, 2, '#95a5b4');
      r(189 + (i >> 1), 2 + i * 2, 4, 2, ink);
      r(190 + (i >> 1), 2 + i * 2, 2, 2, '#617189');
    }
    r(4, 26, 190, 5, '#492535');
    r(4, 28, 190, 1, '#8a433b');
    for (let i = 0; i < 11; i++) {
      r(26 - i, 30 + i, 4, 1, '#492535');
      r(25 - i, 30 + i, 2, 1, wood);
      r(168 + i, 30 + i, 4, 1, '#492535');
      r(168 + i, 30 + i, 2, 1, wood);
    }
    cut(0, 22, 198, 6, ink);
    r(1, 23, 196, 2, cream);
    r(1, 25, 196, 2, '#dca87f');
    for (let x = 13; x < 190; x += 45) {
      r(x, 24, 1, 1, '#bb886c');
      r(x + 3, 25, 1, 2, '#b67d65');
    }

    // Low, louvered exhaust vents on the roof.
    for (const x of [141, 159]) {
      r(x + 3, 9, 15, 11, '#1b1a2c73');
      cut(x, 5, 15, 13, ink);
      r(x + 1, 6, 13, 11, iron);
      r(x + 1, 6, 13, 1, silver);
      r(x + 1, 7, 1, 8, steel);
      r(x + 2, 8, 11, 7, black);
      for (let y = 9; y <= 13; y += 2) r(x + 2, y, 11, 1, steel);
    }

    // Creeper curling over the near corner.
    for (const [x, y] of [[3,21],[8,22],[2,25],[7,26],[4,30],[2,34],
                          [7,32],[5,38],[1,42],[4,46],[5,50],[2,53]]) {
      cut(x + 1, y + 1, 7, 6, '#23383a');
      cut(x, y, 7, 5, '#27583f');
      cut(x + 1, y - 1, 5, 5, '#498d44');
      r(x + 2, y, 2, 2, '#8fc649');
    }
    for (const [x, y] of [[8,27],[2,39]]) {
      cut(x,y,5,4,'#cf414b');
      r(x+1,y,3,2,'#ff7783');
      r(x+1,y+1,2,1,cream);
    }
  }

  function workbench() {
    // Pegboard, a hammer and two open-end spanners.
    r(20, 43, 48, 25, '#3b2231');
    r(21, 44, 46, 22, honey);
    r(22, 45, 44, 21, '#753830');
    for (let y = 46; y < 66; y += 3)
      for (let x = 23; x < 66; x += 3)
        r(x, y, 1, 1, '#401e2d');
    r(28, 50, 4, 13, '#42232e');
    r(28, 50, 2, 11, '#da7645');
    r(28, 50, 1, 11, pine);
    cut(24, 47, 11, 6, '#422133');
    r(24, 48, 9, 3, silver);
    r(24, 48, 8, 1, cream);
    r(24, 48, 2, 4, silver);
    for (const x of [38, 45]) {
      const y = x === 38 ? 47 : 49;
      r(x + 2, y + 3, 3, 60 - y, '#3b1e2d');
      r(x + 1, y + 3, 2, 58 - y, silver);
      r(x + 1, y + 4, 1, 56 - y, cream);
      r(x, y, 1, 3, cream);
      r(x + 3, y, 1, 3, silver);
      r(x, y + 2, 4, 2, silver);
      r(x + 1, 60, 2, 1, steel);
    }
    // A blueprint pinned to the board.
    r(52, 48, 12, 14, '#2c2340');
    r(52, 47, 12, 14, '#39677c');
    r(52, 47, 12, 1, silver);
    r(54, 51, 8, 4, silver);
    r(55, 52, 6, 2, '#39677c');
    r(56, 55, 4, 2, silver);
    r(54, 59, 5, 1, '#79a7bf');
    r(60, 59, 2, 1, '#79a7bf');
    r(57, 47, 2, 2, pine);

    // Low cabinet and warm butcher-block worktop.
    r(18, 83, 55, 10, '#231d365e');
    r(20, 70, 46, 21, ink);
    r(22, 73, 42, 16, '#442531');
    for (const x of [21, 61]) {
      r(x, 72, 4, 18, cedar);
      r(x, 74, 2, 16, wood);
    }
    for (let y = 74; y < 89; y += 5) {
      r(26, y, 19, 4, wood);
      r(26, y, 19, 1, honey);
      r(32, y + 1, 7, 2, '#603139');
      r(33, y + 1, 5, 1, silver);
    }
    r(46, 75, 14, 13, '#322439');
    r(48, 77, 5, 11, '#58516a');
    r(49, 77, 1, 11, '#7b7f96');
    r(54, 79, 4, 9, '#7b3836');
    r(54, 81, 4, 2, '#ce9059');
    r(46, 87, 14, 1, wood);
    r(18, 65, 50, 9, '#331d2d');
    r(19, 66, 48, 7, wood);
    r(19, 66, 48, 4, honey);
    r(19, 67, 48, 1, '#f4aa52');
    r(19, 69, 48, 1, pine);
    r(21, 71, 2, 1, cedar);
    r(62, 71, 2, 1, cedar);

    // Bright tool chest with steel handle and catches.
    r(26, 59, 9, 4, '#342335');
    r(28, 60, 5, 2, '#69322f');
    cut(20, 61, 21, 9, '#482235');
    r(21, 62, 19, 7, '#c33928');
    r(21, 62, 16, 7, '#ff631f');
    r(21, 62, 16, 1, '#ffb440');
    r(21, 65, 19, 1, '#9d281d');
    for (const x of [23, 33]) {
      r(x, 64, 2, 4, '#532235');
      r(x, 65, 2, 2, cream);
    }
    r(45, 65, 10, 4, silver);
    r(45, 65, 9, 3, cream);
    r(47, 66, 5, 1, steel);
    r(59, 60, 1, 6, pine);
    r(63, 58, 1, 6, silver);
    r(61, 59, 1, 5, red);
    r(58, 62, 7, 6, '#212339');
    r(59, 63, 5, 4, steel);
    r(59, 62, 5, 1, silver);
    lamp(42);
  }

  function lamp(x) {
    r(x - 1, 31, 2, 7, black);
    cut(x - 3, 35, 6, 4, ink);
    cut(x - 6, 37, 12, 4, ink);
    r(x - 5, 38, 10, 2, '#c45532');
    r(x - 5, 38, 5, 1, '#ef8a37');
    r(x - 6, 40, 12, 1, '#ffa442');
    r(x - 4, 41, 8, 1, '#ffefad');
    r(x - 2, 42, 4, 1, '#ffba32');
    glow(x, 47, 28, '#ff950c6a');
    glow(x, 42, 14, '#ffad2488');
    r(x - 3, 41, 6, 1, '#ffffdb');
  }

  function controls() {
    // Surface-mounted breaker and two cable runs.
    r(79, 32, 4, 56, black);
    r(80, 32, 1, 56, steel);
    cut(73, 47, 16, 20, ink);
    r(74, 48, 14, 17, iron);
    r(74, 48, 13, 15, '#64697f');
    r(74, 48, 13, 1, silver);
    r(75, 50, 11, 6, '#2b2839');
    r(76, 51, 9, 3, '#121d2f');
    r(76, 52, 4, 1, pine);
    r(76, 58, 4, 4, '#a73629');
    r(76, 58, 4, 1, '#ef7655');
    r(82, 58, 3, 4, iron);
    r(79, 85, 15, 3, black);
    r(80, 85, 15, 1, steel);
    for (let x = 136; x < 142; x += 3) {
      r(x, 54, 2, 25, black);
      r(x, 54, 1, 24, iron);
      r(130, x - 72, x - 128, 2, black);
    }
    r(135, 52, 7, 4, '#41232b');
    r(135, 52, 7, 2, steel);
    cut(133, 77, 10, 13, black);
    r(134, 78, 8, 10, iron);
    r(134, 78, 8, 1, steel);
    r(135, 80, 2, 1, pine);
    for (let y = 82; y < 87; y += 2) r(135, y, 6, 1, black);

    // High shelf with binders, carton and a trailing plant.
    r(141, 47, 38, 6, '#391e2d');
    r(142, 48, 36, 3, wood);
    r(142, 48, 36, 1, honey);
    r(145, 52, 3, 3, '#432031');
    r(173, 52, 3, 3, '#432031');
    for (let i = 0; i < 3; i++) {
      const x = 144 + i * 4;
      r(x, 38, 4, 9, ink);
      r(x, 38, 3, 9, [red, steel, wood][i]);
      r(x, 40, 3, 1, '#d7c6a9');
      r(x + 1, 45, 1, 1, ink);
    }
    r(157, 40, 10, 7, cedar);
    r(157, 40, 9, 6, honey);
    r(157, 40, 9, 1, pine);
    r(160, 40, 2, 3, '#f0b467');
    r(168, 41, 8, 6, red);
    r(168, 41, 6, 5, '#d46b45');
    r(167, 41, 10, 2, '#ec8e50');
    cut(167, 36, 12, 6, '#27583f');
    r(177, 42, 2, 12, '#244640');
    r(176, 44, 2, 2, '#56974b');
    r(178, 47, 2, 3, '#6c9d46');
    r(176, 50, 2, 2, '#68a344');
    r(176, 53, 2, 3, '#438356');
    for (const [x, y] of [[169, 34], [174, 35], [165, 37], [172, 37], [177, 39], [169, 39]]) {
      cut(x, y, 4, 4, '#4d9352');
      r(x, y, 2, 2, '#98c950');
    }

    // CRT monitor on a small writing desk.
    r(142, 83, 40, 9, '#1e193773');
    for (const x of [144, 174]) {
      r(x, 76, 6, 14, ink);
      r(x + 1, 76, 3, 13, cedar);
      r(x + 1, 77, 1, 12, wood);
    }
    r(145, 80, 33, 3, '#3a2533');
    r(159, 69, 3, 5, ink);
    r(141, 72, 40, 9, ink);
    r(142, 73, 38, 7, wood);
    r(142, 73, 38, 4, honey);
    r(142, 77, 38, 1, pine);
    r(154, 71, 13, 3, iron);
    cut(149, 55, 24, 17, ink);
    cut(150, 56, 22, 14, steel);
    r(151, 56, 20, 1, silver);
    r(151, 57, 20, 12, black);
    r(152, 58, 18, 10, '#18394d');
    r(153, 59, 5, 1, '#7bc5c8');
    r(153, 61, 8, 1, '#50768d');
    r(153, 63, 6, 1, '#50768d');
    r(153, 65, 3, 1, '#66b6b2');
    for (let i = 0; i < 4; i++) {
      const h = [4, 2, 5, 7][i];
      r(162 + 2 * i, 66 - h, 1, h, '#68c7bf');
    }
    r(151, 74, 16, 3, iron);
    r(151, 74, 16, 2, silver);
    for (let i = 153; i < 166; i += 2) r(i, 74, 1, 1, steel);
    r(171, 71, 6, 5, cedar);
    r(171, 71, 5, 4, '#d9c7a6');
    r(172, 71, 3, 1, cedar);
    r(176, 72, 2, 2, '#ba936c');
    glow(161, 62, 18, '#4689d533');
  }

  function rack() {
    // The chassis has a dark recessed face and broad reflective metal rails.
    cut(90, 81, 49, 16, '#17162c8c', 3);
    cut(90, 85, 45, 9, '#17162cad', 2);
    for (const x of [94, 122]) r(x, 89, 6, 4, black);
    cut(91, 33, 40, 58, black, 2);
    cut(92, 34, 38, 55, steel, 1);
    r(94, 34, 34, 1, silver);
    r(93, 35, 36, 3, '#415878');
    r(94, 36, 34, 1, steel);
    r(93, 38, 36, 51, black);
    for (const x of [92, 127]) {
      r(x, 38, 3, 50, '#3e5272');
      r(x, 38, 1, 46, steel);
      r(x, 38, 3, 1, silver);
      for (let y = 41; y < 87; y += 14) r(x + 1, y, 1, 1, black);
    }
    // Bob's display.
    cut(96, 39, 30, 18, steel);
    cut(97, 40, 28, 16, '#171e32');
    r(98, 41, 26, 6, '#24465b');
    r(98, 41, 26, 1, '#30516a');
    r(98, 47, 26, 1, '#20374c');
    // Blades and ventilation slots.
    for (let y = 59; y < 82; y += 6) {
      r(96, y, 30, 5, '#334663');
      r(96, y, 30, 1, '#546581');
      r(98, y + 1, 2, 3, '#7a8a9b');
      r(101, y + 1, 14, 3, black);
      for (let x = 102; x < 115; x += 2) r(x, y + 1, 1, 3, '#263754');
      r(116, y + 1, 9, 3, black);
    }
    r(96, 83, 30, 5, '#253551');
    r(96, 83, 30, 1, '#526885');
    for (let x = 98; x < 126; x += 3) r(x, 85, 2, 1, black);
    r(92, 89, 38, 1, '#29334b');

    // Floor dock and an insulated cable that wraps around Bob's body.
    r(95, 89, 6, 4, '#28334d');
    r(96, 92, 4, 2, black);
    for (const [x, y, w, h] of cable) r(x - 2, y - 2, w + 4, h + 4, '#171b36');
    cut(91, 111, 40, 17, '#2b2c4660', 4);
    cut(91, 109, 40, 17, ink, 4);
    cut(92, 110, 38, 15, steel, 3);
    cut(92, 111, 38, 12, black, 3);
    cut(95, 112, 32, 10, iron, 2);
    for (const x of [95, 123]) {
      r(x, 109, 4, 2, silver);
      r(x, 123, 4, 1, silver);
    }
  }

  const cable = [
    [97, 93, 2, 5], [95, 97, 3, 2], [86, 98, 10, 2],
    [84, 99, 3, 2], [83, 100, 2, 3], [82, 102, 2, 10],
    [83, 111, 2, 3], [84, 113, 3, 2], [86, 114, 7, 2]
  ];
  function power(t, health, level) {
    const low = health <= 25;
    const alive = health > 0;
    const hot = !alive ? '#4d5169' : low ? '#ff8043' : '#2ef6ee';
    const warm = !alive ? '#38485d' : low ? '#df442c' : '#1db7bd';
    const light = low ? '#ff4822' : '#05f9ff';
    const bright = low ? '#ffec9e' : '#bcffff';
    const pulse = Math.round(3 * Math.sin(t * (low ? 6 : 2.4)));
    for (const [x, y, w, h] of cable) r(x, y, w, h, warm);
    if (alive) {
      const step = Math.floor(t * 10) % 12;
      if (step < cable.length) r(...cable[step], bright);
      glow(88, 106, 19, light + '33');
      glow(111, 117, 30 + pulse, light + '45');
      glow(111, 59, 48, light + '24');
      glow(111, 48, 15 + pulse, light + '45');
    }
    // Same rhythm as Bob's eyes.
    for (const x of [104, 114]) {
      if (alive && t % 4.1 >= 0.125) {
        r(x, 44, 4, 8, hot);
        r(x, 44, 4, 1, bright);
        r(x, 51, 4, 1, warm);
      } else r(x, 49, 4, 2, hot);
    }
    for (let i = 0; i < 4; i++) {
      const y = 61 + i * 6;
      r(117, y, 2, 1, hot);
      if (alive && (Math.floor(t * 3 + i) % 5) > 0) r(120, y, 2, 1, i < level ? pine : warm);
      if (alive && (Math.floor(t * 5 + i * 3) % 7) > 3) r(123, y, 1, 1, bright);
    }
    for (const x of [93, 128]) {
      r(x, 48, 1, 17, warm);
      r(x, 67, 1, 9, warm);
      r(x, 45, 1, 2, hot);
    }
    r(98, 54, 26, 1, warm);
    r(99, 112, 24, 1, warm);
    r(99, 122, 24, 1, hot);
    r(111, 114, 3, 1, warm);
    r(110, 115, 3, 1, warm);
    r(109, 116, 3, 1, warm);
    r(108, 117, 6, 1, hot);
    r(110, 118, 3, 1, warm);
    r(109, 119, 3, 1, warm);
    r(108, 120, 3, 1, warm);
    for (const x of [94, 126]) r(x, 114, 2, 7, hot);
    r(107, 124, 8, 1, warm);
    if (alive && t % 1 < 0.55) r(157, 65, 2, 1, '#c2faed');
  }

  // Parked bodies fold up on small metal skids. No lit eyes while Bob's away.
  const shellPalette = {
    K:'#171e32', k:'#334260', o:'#24465b', t:'#257686', B:'#607999',
    b:'#91acbd', i:'#c4d5dc', w:'#e7ecec', y:'#ffb03d', R:'#de6232'
  };
  function shell(rows) {
    const runs = [];
    rows.trim().split(/\s+/).forEach((row, y, all) => {
      for (let x = 0; x < row.length;) {
        let end = x + 1;
        while (row[end] === row[x]) ++end;
        if (row[x] !== '.') runs.push([x - (row.length >> 1), y - all.length + 1,
          end - x, 1, shellPalette[row[x]]]);
        x = end;
      }
    });
    return runs;
  }
  const spares = {
    bob: shell(`
      ...KKK...........
      ...KyK...........
      ...KKKKKKKKKKK...
      ..KwwwwwwiiiibK..
      .KwiibbbbbbbbBbK.
      KbbKKKKKKKKKKKbBK
      KbKkkoooooKKKKKbK
      KtKooookKKKKKKKtK
      KbKKKKKKKKKKKKKBK
      .KbKoooooooooKBK.
      ..KibbiiiiibbBK..
      ...KKKKKKKKKKK...
      ..KbKyyyRRRRKbK..
      .KiibKibkbBKbbbK.
      .KbBKKbbBbBKKBBK.
      ..KiibKKKKKbiBK..
      ..KBBBKK.KKBBBK..
      ...KKKK...KKKK...
    `),
    dog: shell(`
      .KK...........KK.
      .KiK.........KbK.
      .KtbK.......KbtK.
      .KbtbKKKKKKKBtbK.
      .KbKwwwwwwiibKBK.
      .KiibbbbbbbbbbBK.
      KbbKKKKKKKKKKKbBK
      KtKkkoooooKKKKKtK
      KtKoooKKKKKKKKKtK
      KBKKKKKKKKKKKKKBK
      .KbKoooiKiiooKBK.
      .KKbbbiKKKibbbKK.
      KbKKKKKKKKKKKKKbK
      KBbKyyRRyRRRRKbBK
      .KiwbKKKKKKKbibK.
      .KBBBKK...KKBBBK.
      ..KKKK.....KKKK..
    `),
    drone: shell(`
      KkbbbkK.......KkbbbkK
      ..KiK...........KbK..
      ..KRKKKKKKKKKKKKKRK..
      ...KKiwwwwyRiibBKK...
      ....KibbbbRRbbbBK....
      ....KbKKKKKKKKKBK....
      KbbkKKkoooKKKKKKKkbbK
      .KiKKtoooKKKKKKtKKbK.
      .KRKKBKoooooooKBKKRK.
      ..KK.KibbyyRbbBK.KK..
      .....KkKKKKKKKkK.....
      ....KkK.KktkK.KkK....
      ...KKKKK.KKK.KKKKK...
    `)
  };
  function parked(state) {
    let x = 146;
    for (const body of ['bob', 'dog', 'drone']) {
      if (body === (state.body || 'bob') || (body !== 'bob' && !state[body])) continue;
      cut(x - 10, 102, 22, 9, '#1b213567', 2);
      cut(x - 11, 100, 23, 9, ink, 2);
      cut(x - 10, 101, 21, 7, steel, 2);
      cut(x - 9, 101, 19, 6, iron);
      r(x - 2, 107, 5, 1, honey);
      for (const [dx,dy,w,h,c] of spares[body]) r(x + dx, 105 + dy, w, h, c);
      x += 24;
    }
  }

  function coolingFan(t, alive) {
    cut(73, 47, 16, 19, ink);
    r(74, 48, 14, 17, steel);
    r(74, 48, 14, 1, silver);
    cut(74, 49, 14, 14, iron, 2);
    cut(75, 50, 12, 12, black, 3);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4 + (alive ? Math.floor(t * 12) * Math.PI / 10 : 0);
      for (let d = 2; d <= 5; d++) {
        const x = Math.round(d * Math.cos(a - d * .15));
        const y = Math.round(d * Math.sin(a - d * .15));
        r(80+x, 55+y, 2, 2, d === 5 && alive ? '#7ddade' : steel);
      }
    }
    cut(79, 54, 4, 4, iron);
    r(80, 55, 2, 2, silver);
    r(78, 63, 6, 1, alive ? '#6fe9d2' : ink);
  }

  window.Garage = {
    draw(context, x, y, t = 0, health = 100, level = 0, state) {
      ctx = context;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (!layer) {
        if (typeof OffscreenCanvas === 'function') {
          layer = new OffscreenCanvas(198, 142);
          ctx = layer.getContext('2d');
        }
        room();
        frame();
        workbench();
        controls();
        rack();
      }
      ctx = context;
      if (layer) ctx.drawImage(layer, 0, 0);
      power(t, health, level);
      if (state?.cooler) coolingFan(t, health > 0);
      if (state?.dog || state?.drone) parked(state);
      ctx.restore();
    }
  };
})();
