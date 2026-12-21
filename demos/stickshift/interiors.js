// Cutaway interiors use the same local coordinates for stage, player and pointer.
function roomCamera() {
  const z = Math.max(.2, Math.min(W / 1030, (H - 160) / 555, 1.65));
  return {z, x: W / 2 - 465 * z, y: H / 2 - 258 * z};
}

function roomObjectAt(s, e) {
  const v = roomCamera(), x = (e.clientX - v.x) / v.z, y = (e.clientY - v.y) / v.z;
  return Rooms.plan(s).objects.find(
      o => o.action && Math.abs(x - o.x) <= Math.max(48, o.width / 2) &&
          y >= o.y - o.height - (o.kind === 'gate' ? 25 : 0) && y <= o.y + 29);
}

function roomName(s) {
  if (s.room.back) return Rooms.extras[s.location][0];
  return s.location === 'home' ? ['Unit 2B', 'The mansion', 'Your castle'][s.house] : places[s.location].name;
}

function roomWindow(x, w, night) {
  group(x, 33, 1, () => {
    rect(-w / 2, -5, w, 107, paper, ink, 4, 4);
    rect(
        5 - w / 2, 0, w - 10, 94, grad(0, 94, ...(night ? ['#394785', '#b17ab1'] : ['#63cbee', '#ffe898'])),
        ink);
    oval(w / 2 - 28, 24, 13, 13, night ? paper : gold);
    for (let i = 8; i < w - 19; i += 15) {
      const h = 21 + (i * 13) % 31;
      rect(i - w / 2, 94 - h, 14, h, '#655784');
      for (let j = 0; j < h - 10; j += 10) rect(i + 4 - w / 2, 99 - h + j, 4, 5, night ? gold : '#bcb3cf');
    }
    rect(-3, 0, 6, 94, paper, ink);
    rect(3 - w / 2, 38, w - 6, 5, paper, ink);
    rect(-w / 2 - 6, 94, w + 12, 9, paper, ink, 3);
  });
}

function roomShell(s, left, right, t) {
  const id = s.location, home = id === 'home', poor = home && !s.house,
        club = ['bar', 'casino', 'radio', 'ring'].includes(id),
        industrial = ['dock', 'alley', 'market', 'gym'].includes(id), w = right - left,
        col = places[id].color;
  const wall = home ? ['#c6ac95', '#ef9f8c', '#9c84bd'][s.house] :
      club          ? '#544075' :
      industrial    ? '#8497ab' :
                      col;
  const wood = home || club || ['college', 'hall', 'pawn', 'pier', 'lodge', 'tower'].includes(id);
  const floor = poor ? '#bc8261' : club ? '#755584' : wood ? '#d18a60' : industrial ? '#9ca8b7' : '#dad5c4';
  const rand = rnd(135);
  rect(left - 14, 6, w + 28, 520, '#483255', ink, 7, 10);
  rect(left, 12, w, 160, grad(12, 155, shade(wall, 24), wall), ink, 4);
  for (let i = left + 5; i < right - 8; i += 24) rect(i, 14, 7, 146, '#ffffff1c');
  rect(left, 142, w, 29, shade(wall, -44), ink, 3);
  rect(left, 162, w, 10, paper, ink, 3);
  rect(left, 173, w, 334, grad(173, 334, shade(floor, -24), floor, shade(floor, 12)), ink, 4);
  for (let j = 0; j < 334; j += wood ? 27 : 55) {
    for (let i = wood ? (j * 9) % 130 : 0; i < w; i += wood ? 136 : 75) {
      rect(
          left + i, 173 + j, Math.min(wood ? 136 : 75, w - i), Math.min(wood ? 27 : 55, 334 - j),
          rand() > .5 ? '#fff5b51f' : '#3313440e', '#301d442e', 1.5);
    }
    rect(left, 173 + j, w, 2, '#fffada40');
  }
  rect(left, 173, w, 22, '#25163630');
  if (wood) {
    const rug = poor ? '#967379' : home ? '#af375a' : '#503861';
    rect(278, 260, 374, 182, rug, '#33204677', 4, 8);
    rect(287, 269, 356, 164, null, poor ? '#b49791' : gold, 3, 6);
    for (let i = 0; i < 18; i++)
      for (let x of [271, 652]) rect(x, 266 + i * 10, 8, 4, rug);
    for (let i of [315, 615])
      for (let y of [291, 410]) star(i, y, 12, paper);
  }
  const forest = id === 'lodge' || id === 'tower';
  if (forest)
    ridgeView(s, left, right, t);
  else
    roomWindow(home ? left + 137 : left + 116, home && s.house ? 192 : 138, s.time >= 1140);
  if (poor) {
    line('M368 14l-11 30 9 10 -21 19 6 13 -15 20M357 44l-26 8 -3 13M805 17l-26 17 2 14', '#7c5e65', 3);
    group(590, 80, 1, () => {
      rect(-36, -47, 72, 94, '#ece0bd', ink, 2);
      rect(-30, -41, 60, 55, '#7355ac');
      oval(5, -16, 17, 17, '#ff815e');
      path('M-29 12L-7 -20 11 0 16 -9 29 12Z', ink);
      text('LOW TIDE', 0, 28, 12, ink);
      rect(-10, -50, 20, 7, '#f8e885');
    }, .09);
    line('M469 13V52', ink, 3);
    oval(469, 61, 12, 16, '#fff8b6', ink, 3);
    rect(461, 44, 16, 10, ink);
    for (let i = 0; i < 70; i++)
      rect(left + rand() * (w - 22), 198 + rand() * 290, 5 + rand() * 15, 2, '#29193c29');
  } else if (home) {
    roomWindow(right - 258, 160, s.time >= 1140);
    for (let i of [left + 30, right - 32]) {
      path('M' + (i - 18) + ' 15h36v113l-18 -14 -18 14Z', s.house === 2 ? '#9a2c61' : '#e95663', ink, 3);
      star(i, 61, 18, gold);
    }
    line('M465 12V75M408 66Q465 125 522 66', ink, 6);
    for (let x of [409, 437, 465, 493, 521]) {
      const y = 78 - Math.abs(x - 465) * .48;
      oval(x, y, 9, 16, '#fff8b6', ink, 3);
      rect(x - 9, y + 8, 18, 9, gold, ink);
    }
  } else if (!forest) {
    group(465, 71, 1, () => {
      rect(-144, -37, 288, 74, ink, shade(col, -20), 5, 12);
      rect(-136, -29, 272, 58, null, col, 2, 7);
      text(roomName(s).toUpperCase(), 0, 1, 24, col, 900, 'center', 'Arial', 239);
    });
    if (!forest && (!Rooms.extras[id] || s.room.back)) roomWindow(right - 110, 133, s.time >= 1140);
    if (industrial) line('M' + (left + 10) + ' 21h' + (w - 20), '#4a4659', 9);
  }
  if (club || s.items.lamp && home) {
    for (let i = 0; i < 48; i++)
      oval(
          left + 36 + rand() * (w - 72) + 16 * Math.cos(t + i), 182 + rand() * 302, 7, 4,
          ['#ffbaff70', '#fff58775', '#73fff689'][i % 3]);
  }
}

function roomProp(o, s, t) {
  const {kind: k, width: w} = o, col = places[s.location].color;
  const red = '#e55a68', aqua = '#62c7c1', wood = '#b66b49', dark = '#573d50', blue = '#6da4d4';
  group(o.x, o.y, 1, () => {
    const box = (x, y, w, h, color, r = 3) => rect(x, y, w, h, color, ink, 3, r);
    const legs = () => line('M-54 -3V-51H54V-3', ink, 9);
    if (k !== 'gate' && k !== 'exit') oval(0, -5, w * .55, 13, '#23133742');
    switch (k) {
      case 'gate': {
        const open = Rooms.extras[s.location][2](s);
        box(-45, -117, 90, 120, open ? ink : dark);
        box(-39, -109, 78, 110, open ? '#44305f' : '#986352');
        if (open)
          path('M-38 -108L-14 -96V-5L-38 0Z', wood, ink, 3);
        else {
          line('M-9 -52v-9a9 9 0 0 1 18 0v9', ink, 5);
          box(-14, -52, 28, 22, gold);
          oval(0, -41, 3, 5, ink);
        }
        oval(open ? -20 : 29, -40, 5, 5, gold, ink);
        box(-68, -142, 136, 28, open ? '#80e5b7' : paper, 6);
        text(o.label, 0, -127, 15, ink);
        break;
      }
      case 'exit':
        box(-66, -36, 132, 39, ink);
        text(o.label.toUpperCase() + '  ↓', 0, -16, 17, paper);
        break;
      case 'mat':
      case 'bed': {
        const b = k === 'bed';
        if (b) {
          legs();
          box(-85, -95, 168, 75, wood, 8);
        }
        box(-78, b ? -68 : -43, 156, b ? 57 : 40, paper, 14);
        box(-69, b ? -77 : -52, 66, 29, '#fff3cc', 11);
        box(-34, b ? -68 : -44, 113, b ? 58 : 42, b ? aqua : '#879da3', 10);
        rect(-23, b ? -66 : -42, 9, b ? 53 : 37, '#ffffff66');
        if (!b) rect(17, -28, 23, 14, '#dbc69e', ink, 1);
        break;
      }
      case 'sofa':
      case 'booth':
      case 'chair': {
        const color = k === 'sofa' ? '#ab5797' : red;
        box(-w / 2 + 6, -85, w - 12, 80, color, 16);
        box(-w / 2 + 7, -47, w - 14, 31, shade(color, 35), 10);
        for (let i of [-1, 1]) {
          box(i * (w / 2 - 12) - 12, -58, 24, 56, color, 9);
          oval(i * w * .18, -64, 4, 4, dark);
        }
        break;
      }
      case 'lamp':
        line('M0 -10V-92', ink, 7);
        box(-26, -13, 52, 13, aqua);
        oval(0, -98, 30, 30, '#f780d1', ink, 4);
        line('M-28 -99H28M-23 -82H23M-23 -115H23M0 -127V-69M-16 -120V-76M16 -120V-76', ink, 2);
        star(16, -115, 15, paper);
        break;
      case 'radio':
        line('M16 -36L40 -83', ink, 3);
        box(-41, -49, 82, 49, '#729096');
        oval(-20, -24, 14, 14, dark, ink);
        box(1, -37, 32, 12, gold);
        line('M4 -16H29', ink, 5);
        break;
      case 'box':
      case 'crate':
        box(-49, -79, 98, 79, wood);
        box(-49, -86, 98, 19, '#e1a564');
        if (k === 'crate')
          line('M-43 -61L43 -7M43 -61L-43 -7', ink, 5);
        else {
          rect(-7, -84, 14, 45, '#fee19d');
          text('STUFF', 0, -22, 16, ink);
        }
        break;
      case 'shelf':
      case 'bookcase':
        box(-68, -134, 136, 130, dark);
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 9; i++)
            box(-62 + i * 14, -124 + 42 * j + (i % 3) * 3, 12, 30 - (i % 3) * 3,
                [gold, blue, red, paper, aqua][(i + j) % 5], 1);
          box(-70, -95 + 42 * j, 140, 9, wood);
        }
        break;
      case 'desk':
      case 'table':
      case 'console':
      case 'cards':
      case 'bench':
      case 'books':
      case 'piano':
        legs();
        box(-66, -55, 132, 21, k === 'cards' ? aqua : wood);
        if (k === 'desk') {
          box(-33, -108, 66, 48, ink);
          rect(-27, -102, 54, 34, blue);
          line('M-14 -60H14', ink, 6);
        }
        if (k === 'table') {
          box(-17, -83, 34, 29, red);
          line('M0 -66V-93L9 -99', paper, 4);
        }
        if (k === 'books' || k === 'cards')
          for (let j = 0; j < 3; j++) box(-33 + 4 * j, -66 - 11 * j, 56, 11, [red, aqua, paper][j]);
        if (k === 'console' || k === 'piano') {
          box(-70, -100, 140, 60, dark);
          for (let i = 0; i < 13; i++)
            rect(-64 + i * 10, -77, 9, 30, k === 'piano' ? paper : [red, gold, aqua][i % 3]);
          for (let i = 0; i < 12; i++)
            if (i % 3) rect(-57 + i * 10, -78, 5, 17, ink);
        }
        break;
      case 'podium':
      case 'counter':
        group(0, -52, 1.32, () => stick(0, 0, col, t, false));
        box(-w / 2, -57, w, 55, shade(col, -28));
        box(-w / 2 - 4, -67, w + 8, 16, paper);
        text(places[s.location].label.toUpperCase(), 0, -28, 17, ink);
        break;
      case 'bag':
        line('M0 -132V-80', ink, 6);
        box(-30, -113, 60, 105, red, 19);
        rect(-29, -88, 58, 18, paper);
        break;
      case 'weights':
        line('M-67 -36H67', ink, 10);
        for (let i of [-55, -39, 39, 55]) box(i - 8, -67, 16, 65, blue);
        break;
      case 'mic':
      case 'scope':
        line('M-25 0L0 -29 25 0M0 -26V-73', ink, 6);
        group(0, -78, 1, () => {
          box(-34, -9, 60, 18, blue);
          box(20, -15, 18, 30, k === 'mic' ? dark : gold);
        }, -.32);
        break;
      case 'grill':
      case 'safe':
      case 'coffee':
      case 'slots':
        box(-49, -108, 98, 106, k === 'slots' ? red : '#80859b', 9);
        box(-39, -88, 78, 60, ink);
        if (k === 'safe') {
          oval(0, -58, 22, 22, blue, paper);
          line('M-14 -58H14M0 -72V-44', ink, 4);
        }
        if (k === 'slots') {
          box(-36, -76, 72, 33, paper);
          text('7 7 7', 0, -58, 22, red);
        }
        if (k === 'grill')
          for (let i = -25; i <= 25; i += 10) rect(i, -82, 4, 48, '#ff8650');
        if (k === 'coffee') box(-15, -56, 30, 25, paper);
        for (let i of [-28, -12, 4]) oval(i, -15, 5, 5, gold, ink);
        break;
      case 'car':
        car(0, -41, 2.38, red);
        break;
      case 'plant':
        for (let a = -2; a <= 2; a++)
          group(0, -25, 1, () => oval(0, -30, 10, 33, a % 2 ? aqua : '#78bc70', ink), a * .45);
        box(-24, -40, 48, 41, '#ed8156');
        break;
      case 'board':
      case 'chart':
        legs();
        box(-70, -112, 140, 87, '#235461');
        if (s.location === 'tower') {
          rect(-63, -105, 126, 73, paper);
          oval(34, -85, 11, 11, '#ffb255');
          path('M-57 -42L-17 -88L2 -66L17 -77L57 -42Z', '#9ad8bd', ink, 2);
          path('M-34 -70L-17 -88L-1 -70L-14 -73L-20 -66Z', paper, ink, 1);
        } else if (s.location === 'lodge') {
          text('TRAIL GUIDES', 0, -93, 15, paper);
          for (let i = 0; i < 3; i++) {
            const x = i * 40 - 40, color = i < s.photos.length ? gold : '#719296';
            oval(x, -51, 10, 8, color);
            for (let j = 0; j < 3; j++) oval(x - 10 + 10 * j, -62 - (j % 2) * 6, 4, 5, color);
          }
        } else
          line('M-54 -45L-26 -80 1 -58 43 -94M26 -94H43V-77', paper, 5);
        break;
      case 'trophy':
      case 'model':
        box(-41, -25, 82, 25, dark);
        if (k === 'model') {
          box(-30, -59, 60, 34, paper);
          path('M-41 -59L0 -92 41 -59Z', red, ink, 3);
        } else {
          box(-9, -54, 18, 29, gold);
          box(-32, -91, 64, 48, gold, 19);
          star(0, -68, 14, paper);
        }
        break;
    }
  });
}

function drawInterior(s, t, moving, face) {
  const v = roomCamera(), r = s.room, {left, right, objects} = Rooms.plan(s), near = Rooms.near(s);
  rect(0, 0, W, H, grad(0, H, '#392654', '#1a1731'));
  for (let i = -H; i < W; i += 39) line('M' + i + ' 0l' + H + ' ' + H, '#ffffff06', 13);
  group(v.x, v.y, v.z, () => {
    roomShell(s, left, right, t);
    const actors = [...objects, {...r, player: true}];
    if (s.location === 'home' && s.married) actors.push({x: 590, y: 360, partner: true});
    for (const o of actors.sort((a, b) => a.y - b.y)) {
      if (o.player || o.partner)
        group(
            o.x, o.y, 1.48,
            () => stick(
                0, 0, o.player ? gold : people[s.partner].color, t, o.player && moving, o.player,
                o.player ? face : 1));
      else
        roomProp(o, s, t);
    }
    for (const o of objects) {
      if (!o.action || ['exit', 'gate'].includes(o.action)) continue;
      const active = o.action === near?.action && o.x === near.x && o.y === near.y;
      const y = o.y + 15;
      rect(o.x - 47, y - 12, 94, 25, active ? gold : ink, ink, 2, 9);
      text(o.label, o.x, y + 1, 15, active ? ink : paper);
    }
  });
}
