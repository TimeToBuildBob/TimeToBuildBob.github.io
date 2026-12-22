// Inkport's public spaces, coast and street activity. Ground layers are cached by town.js.
const polygon = points => 'M' + points.map(p => p.join(' ')).join('L') + 'Z';

function ground(area, night, simple = false) {
  const w = Layout.worlds[area], [width, height] = w.size, r = rnd(1357);
  const shore = polygon(w.coast);
  const sea = '#4db5c8', sidewalk = area ? '#ffdab0' : '#f3dbb9';
  rect(-600, -600, width + 1200, height + 1200, sea);
  if (!simple)
    for (let i = 0; i < 1900; i++) {
      rect(r() * (width + 700) - 350, r() * (height + 600) - 300, 6 + r() * 45, 3, '#9bede4', null, 0, 2);
    }
  for (const [color, thick] of [['#9dede0', 43], ['#76cfcf', 34], [ink, 14], ['#a77965', 8]])
    line(shore, color, thick);
  path(shore, area ? '#f8d68e' : '#a1d67a');
  c.save();
  c.clip(new Path2D(shore));
  if (!area) {
    path('M575 0H1705V548H1192V728H575Z', '#d4c6b7');
    path('M0 728H1192V548H1700V1116H0Z', '#bada86');
    path('M0 1116H1192V1900H0Z', '#9784a5');
    path('M1700 0H2300V1800H1192V1116H1410L1540 1046H1700Z', '#b0afad');
    path('M0 0H575V728H0Z', '#89ca73');
    if (!simple) {
      // Brick lanes in The Cut, pale flagstones below the financial towers.
      for (let j = 0; j < 20; j++)
        for (let i = 0; i < 18; i++) {
          rect(i * 65 + (j % 2) * 32, 1170 + j * 34, 63, 32, r() > .7 ? '#877597' : '#8f7ea0', null, 0, 4);
          rect(560 + i * 55, 30 + j * 25, 53, 23, '#e1d6c6', null, 0, 2);
        }
      for (let i = 0; i < 33; i++) rect(1731, 930 + i * 24, 580, 2, '#84889560');
    }
    const canal = polygon(w.canal);
    line(canal, ink, 19);
    line(canal, '#e0cba9', 14);
    path(canal, sea, '#6be1d2', 6);
    c.save();
    c.clip(new Path2D(canal));
    if (!simple)
      for (let i = 0; i < 80; i++) {
        const x = 1590 + r() * 130, y = r() * 1675;
        rect(x, y, 16, 3, '#b4ede2');
      }
    c.restore();
  } else {
    path('M0 50L1200 0L1350 258V540H0Z', '#aada88');
    path('M818 711L1087 795L1412 691L1497 1190L936 1180Z', '#dd9968');
    for (let i = 0; i < 30; i++) rect(1040, 773 + 15 * i, 451, 2, '#aa7262');
  }
  if (!simple) {
    for (let i = 0; i < 1600; i++) {
      const x = r() * width, y = r() * height;
      if (!area && (x > 1575 || y > 1140)) continue;
      rect(x, y, r() * 8 + 3, 3, '#33505124', null, 0, 1.5);
    }
    for (const d of w.walks) {
      c.save();
      c.setLineDash([12, 5]);
      line(d, '#fffae650', 19);
      c.restore();
    }
    for (const p of Object.values(places).filter(p => p.area === area)) {
      const len = ({
                    alley: 26,
                    home: 134,
                    burger: 137,
                    pier: 42,
                    ring: 56,
                    bar: 94,
                    shop: 90,
                    hall: 160,
                    cars: 200,
                    office: 80,
                    radio: 235,
                    estate: 138
                  })[p.id] ||
          104;
      line('M' + p.x + ' ' + (p.y - 12) + 'v' + len, sidewalk, 55);
      for (let j = 0; j * 23 + 10 < len; j++) rect(p.x - 27, p.y + 9 + j * 23, 54, 2, '#cca989');
      rect(p.x - 124, p.y - 17, 248, 58, sidewalk, null, 0, 13);
    }
  }
  // Stroke each pass across the whole network to merge intersections.
  for (const [col, weight] of [
           ['#655467', 131], [sidewalk, 127], ['#b09291', 108], [ink, 104], ['#585870', 100]]) {
    for (const d of w.roads) line(d, col, weight);
    if (w.circle) {
      const {x, y, radius} = w.circle, r = radius + 32 + (weight - 100) / 2;
      oval(x, y, r, r, col);
    }
  }
  if (!simple) {
    c.save();
    c.lineCap = 'butt';
    c.setLineDash([22, 19]);
    for (const d of w.roads) line(d, '#ffde8c', 4);
    c.restore();
    for (const [x, y, a] of w.crossings)
      group(x, y, 1, () => {
        rect(-22, -49, 44, 98, '#585870');
        for (let j = -5; j <= 5; j++) rect(-17, j * 9 - 3, 34, 6, '#fff2dc');
        rect(27, -39, 3, 33, paper);
        rect(-30, 6, 3, 33, paper);
      }, a);
  }
  if (w.circle) {
    const {x, y, radius} = w.circle;
    group(x, y, 1, () => {
      oval(0, 0, 100, 100, '#585870');
      oval(0, 0, 39, 39, sidewalk, ink, 3);
      oval(0, 0, 32, 32, '#68bd67', ink, 2);
      if (simple) return;
      for (let j = 0; j < 6; j++) {
        group(0, 0, 1, () => {
          path('M17 -66L-7 -67L-5 -62L-18 -68L-4 -80L-6 -73L17 -72Z', '#fff2dc');
        }, j * Math.PI / 3);
      }
      for (let j = 0; j < 12; j++)
        group(0, 0, 1, () => {
          oval(0, 24, 6, 6, j % 2 ? '#ff8b86' : paper, ink, 1);
          oval(0, 24, 2, 2, gold);
        }, j * Math.PI / 6);
      oval(0, 0, 14, 14, '#347950', ink, 2);
      star(0, -2, 15, gold);
    });
  }
  for (const [x, y, width] of w.bridges || [])
    for (const side of [-1, 1]) {
      rect(x - width / 2, y + side * 60 - 5, width, 10, '#ef785d', ink, 3, 4);
      for (let i = 0; i <= 6; i++)
        rect(x - width / 2 + i * width / 6 - 6, y + side * 60 - 9, 12, 18, '#ffbf6a', ink, 2, 2);
    }
  c.restore();
  if (!area) forestFloor(night, simple);
}

function bench(x, y, angle = 0) {
  group(x, y, 1, () => {
    rect(-29, -3, 64, 11, '#44345148', null, 0, 5);
    for (let k of [-22, 22]) rect(k, -25, 5, 30, ink);
    for (let j of [-22, -12, -6]) rect(-30, j, 60, 7, '#d78155', ink, 2, 2);
  }, angle);
}

function birch(x, y, size, pink = false) {
  group(x, y, size, () => {
    oval(8, 3, 39, 11, '#3a39574d');
    rect(-6, -47, 13, 48, '#99574e', ink, 3, 4);
    const colors = pink ? ['#c35979', '#f989a3', '#ffbdc0'] : ['#32856e', '#59b965', '#abdf67'];
    for (let i = 0; i < 3; i++) {
      const outer =
          'M-10 -21Q-38 -18 -36 -45Q-47 -63 -24 -74Q-20 -94 9 -87Q32 -87 32 -64Q53 -51 34 -35Q31 -15 12 -23Q3 -15 -10 -21';
      if (i === 0) path(outer, colors[i], ink, 3);
      if (i === 1) {
        oval(-11, -54, 23, 23, colors[i]);
        oval(9, -62, 21, 20, colors[i]);
        oval(11, -44, 17, 14, colors[i]);
      }
      if (i === 2) {
        oval(-14, -63, 11, 8, colors[i]);
        oval(2, -74, 9, 6, colors[i]);
        oval(-21, -47, 5, 3, colors[i]);
      }
    }
  });
}

function flowerBed(x, y) {
  group(x, y, 1, () => {
    rect(-31, -8, 64, 22, '#bb6e4b', ink, 2, 6);
    for (let i = 0; i < 6; i++) oval(-25 + i * 10, -6, 9, 9, '#46975c', ink, 1.4);
    for (let i = 0; i < 8; i++)
      oval(-25 + i * 7, -7 + i % 2 * 4, 4, 4, ['#ffcf33', '#ff749a', '#fffae7'][i % 3]);
  });
}

function containerBox(x, y, col) {
  group(x, y, 1, () => {
    rect(-53, -38, 106, 52, col, ink, 3, 3);
    rect(-53, -44, 106, 11, shade(col, 35), ink, 2);
    for (let j = 0; j < 12; j++) rect(j * 8 - 47, -29, 4, 39, shade(col, -35));
    rect(-31, -23, 41, 20, paper, ink, 2);
    text('F.C.', -10, -12, 14, ink);
  });
}

function crane(x, y) {
  group(x, y, 1, () => {
    rect(-46, 2, 92, 16, '#63627b', ink, 4, 4);
    rect(-15, -142, 30, 144, '#f1a433', ink, 4);
    for (let i = 0; i < 4; i++) line('M-11 ' + (-33 * i) + 'l22 -33', ink, 4);
    line('M-71 -151L5 -207L154 -151', ink, 5);
    rect(-5, -206, 15, 62, '#ffb431', ink, 4);
    rect(-76, -156, 238, 23, '#ffc347', ink, 4);
    for (let i = 0; i < 10; i++) line('M' + (-72 + i * 23) + ' -152l21 16', ink, 3);
    rect(-40, -132, 66, 47, '#ffa54d', ink, 4, 4);
    rect(-34, -126, 54, 25, '#98e6eb', ink, 3, 3);
    line('M130 -131V-65q18 17 0 22q-9 0 -9 -6', ink, 5);
  });
}

function streetFurniture(area, night) {
  if (area) {
    group(1353, 325, 1, () => {
      path('M-34 0L-18 -143H18L34 0Z', paper, ink, 4);
      path('M-30 -30H30L26 -64H-26ZM-24 -91H24L20 -120H-20Z', '#f7615c');
      rect(-23, -159, 46, 31, gold, ink, 4);
      path('M-30 -161L0 -191L30 -161Z', '#ff6666', ink, 4);
      rect(-10, -31, 20, 30, ink);
    });
    for (const [x, y] of [
             [160, 362], [335, 266], [480, 357], [876, 222], [1005, 404], [930, 455], [850, 350],
             [1153, 1104], [526, 729], [195, 718], [1420, 1102]]) {
      group(x, y, 1, () => {
        line('M0 0Q15 -46 -3 -88', ink, 15);
        line('M0 0Q15 -46 -3 -88', '#bc7558', 9);
        for (let i = 0; i < 6; i++)
          group(
              -3, -85, 1, () => path('M0 0Q26 -30 59 4Q26 0 0 8Z', i % 2 ? '#67c768' : '#329779', ink, 2.5),
              i * 1.04);
        oval(0, -80, 9, 9, '#95524d', ink, 2);
      });
    }
    for (const [x, y, col] of [
             [734, 431, '#f9757a'], [838, 436, '#59c7d7'], [1202, 806, '#ffd44a'], [430, 444, '#f97487'],
             [706, 676, '#67bde9'], [344, 721, '#fb8759']]) {
      group(x, y, .86, () => {
        oval(5, 2, 43, 12, '#42365e33');
        rect(-3, -48, 6, 52, ink);
        path('M-51 -34Q-42 -62 0 -68Q42 -62 51 -34Z', col, ink, 3);
        path('M-30 -34L0 -66L-10 -34ZM10 -34L0 -66L30 -34Z', paper);
        for (let i = 0; i < 5; i++) rect(-50 + i * 20, -34, 20, 9, i % 2 ? paper : col, ink, 2, [0, 0, 6, 6]);
        oval(0, -68, 4, 4, ink);
      });
    }
    for (let i = 0; i < 9; i++) {
      const x = 1086 + i * 45;
      rect(x - 6, 1142, 12, 20, '#90534d', ink, 2, 4);
      oval(x, 1141, 8, 4, '#e4ad70', ink, 2);
      if (i < 8) line('M' + x + ' 1144q22 15 45 0', ink, 3);
    }
    for (const [x, y] of [[264, 725], [432, 618], [618, 467], [902, 368], [992, 657]]) bench(x, y);
    return;
  }
  // Campus recreation court and the pond at the west end of Maple Row.
  group(491, 563, .76, () => {
    rect(-81, -72, 162, 144, '#dc845b', ink, 3, 10);
    rect(-71, -62, 142, 124, '#4aa39b', paper, 3);
    rect(-72, -1, 144, 3, paper);
    oval(0, 0, 20, 20, '#4aa39b', paper, 3);
    for (let k of [-1, 1]) {
      rect(-20, k === 1 ? 29 : -62, 40, 33, '#f39769', paper, 3);
      rect(-17, k * 53 - 3, 34, 6, paper, ink, 2);
      oval(0, k * 45, 9, 5, null, '#e65336', 4);
    }
    oval(49, 16, 8, 8, '#ff9348', ink, 2);
  });
  for (const [rx, ry, col] of [[109, 65, '#559456'], [102, 57, '#b1ece2'], [98, 53, '#56bbd4']])
    oval(258, 913, rx, ry, col);
  for (let i = 0; i < 6; i++) rect(198 + i * 23, 882 + i % 3 * 21, 19, 3, '#9de9ed');
  // Crown Hill fountain garden.
  oval(1091, 614, 57, 51, '#459264', ink, 3);
  oval(1091, 614, 52, 36, paper, ink, 3);
  oval(1091, 611, 47, 30, '#61cde4', ink, 2);
  rect(1084, 565, 14, 47, paper, ink, 3, 4);
  oval(1091, 564, 26, 10, paper, ink, 3);
  oval(1091, 560, 22, 6, '#59cddd');
  for (const [x, y, a] of [
           [170, 348, 0], [535, 220, .2], [910, 309, 0], [856, 513, 1.6], [255, 1021, -.12], [731, 904, .08],
           [1276, 739, 0], [745, 1590, 1.6], [1307, 1512, .1]])
    bench(x, y, a);
  // Picket fences, pocket gardens and rows of campus trees.
  for (const [x, y, n] of [[623, 833, 11], [818, 1054, 5], [1470, 827, 4], [412, 217, 9]]) {
    rect(x, y - 10, n * 16, 6, paper, ink, 2);
    for (let i = 0; i <= n; i++)
      group(x + i * 16, y, 1, () => path('M-5 0V-21L0 -26L5 -21V0Z', paper, ink, 1.6));
  }
  const grove = [
    [130, 255],  [188, 145],  [374, 170],  [438, 248],  [501, 182],  [469, 309],  [521, 292],  [629, 133],
    [642, 315],  [875, 249],  [917, 146],  [971, 274],  [1235, 185], [1288, 311], [337, 519],  [361, 859],
    [562, 656],  [402, 974],  [364, 1022], [333, 1044], [735, 874],  [796, 839],  [1075, 856], [1088, 864],
    [1297, 784], [1444, 802], [1490, 929], [1551, 797], [1840, 254], [2110, 466]
  ];
  for (const [i, [x, y]] of grove.entries()) birch(x, y, .82 + i % 4 * .1, i % 4 === 0 || i === 23);
  for (const [x, y] of [
           [667, 300], [815, 311], [1037, 322], [1326, 366], [376, 354], [734, 961], [1064, 1028],
           [1330, 1050], [497, 824], [1780, 821]])
    flowerBed(x, y);
  // Eastbank's water tower, timber racks and paint-striped loading bays.
  group(1773, 418, 1, () => {
    oval(12, 1, 55, 14, '#41355744');
    line('M-29 1L-22 -88M29 1L22 -88M-25 -9L22 -78M24 -9L-22 -78', ink, 7);
    rect(-47, -138, 94, 63, '#bd6f55', ink, 4, 7);
    for (let i = -3; i <= 3; i++) rect(i * 12, -134, 4, 55, '#9b514b');
    for (let j of [-83, -130]) rect(-49, j, 98, 6, '#63607f', ink, 2, 2);
    path('M-55 -137L0 -172L55 -137Z', '#516682', ink, 4);
    oval(0, -105, 16, 16, gold, ink, 3);
    text('E', 0, -104, 22, ink);
  });
  for (const [x, y] of [[1906, 190], [1988, 199], [2105, 363]]) {
    group(x, y, .85, () => {
      for (let j = 0; j < 4; j++) rect(-42, -40 + j * 10, 84, 11, '#ebac69', ink, 2, 2);
      for (let x of [-30, 24]) rect(x, -41, 6, 41, '#494361');
    }, -.09);
  }
  for (const [x, y] of [[1820, 1158], [1934, 1140], [1745, 645], [1911, 479]]) {
    for (let j = 0; j < 7; j++) line('M' + (x + j * 12) + ' ' + y + 'l8 -13', '#ffdc5d', 5);
  }
  for (let i = 0; i < 5; i++) {
    const x = 1759 + i * 19;
    path('M' + x + ' 773l6 -21l6 21Z', '#fe6c47', ink, 2);
    rect(x - 2, 772, 16, 4, ink);
    rect(x + 3, 764, 6, 3, paper);
  }
  // Parking court and freight yard.
  for (const x of [1818, 1985]) {
    rect(x - 65, 851, 130, 58, '#868599', paper, 3);
    car(x, 897, 1.36, x === 1818 ? '#62c6fc' : x === 1899 ? '#ff8250' : gold);
  }
  group(1890, 1207, .63, () => crane(0, 0));
  for (const [x, y, k] of [
           [1990, 1158, 1], [1990, 1196, 0], [1920, 1358, 2], [2000, 1358, 0], [1793, 1195, 2],
           [2142, 1382, 1], [2132, 1441, 1]]) {
    containerBox(x, y, ['#f87b59', '#68b1cc', '#e2b447'][k]);
  }
  // The old retaining wall behind the casino.
  rect(179, 1558, 274, 80, '#594572', ink, 4, 6);
  for (let i = 0; i < 4; i++) rect(183, 1569 + i * 19, 266, 3, '#8e668b');
  group(315, 1595, 1, () => {
    c.transform(1, 0, -.2, 1, 0, 0);
    text('THE CUT', 3, 5, 52, ink);
    text('THE CUT', 0, 0, 52, '#ff95bb');
    star(-120, -8, 16, gold);
    star(119, 8, 15, gold);
  }, -.067);
  for (const [x, y] of [[209, 1274], [484, 1351], [468, 1663], [775, 1688], [867, 1382], [1114, 1696]]) {
    rect(x - 23, y - 28, 46, 32, '#527677', ink, 3, 5);
    rect(x - 26, y - 33, 52, 10, '#71a09b', ink, 3, 2);
    for (let i = 0; i < 3; i++) rect(x - 14 + i * 11, y - 20, 5, 16, '#385468');
    oval(x + 29, y - 4, 10, 10, '#3d3654', ink, 2);
  }
}

function paintTown(s, night) {
  const n = area(s), [w, h] = citySize(s);
  ground(n, night);
  streetFurniture(n, night);
  for (const p of buildings(s)) building(p, night, s);
  if (!n) {
    for (const [x, y, width] of [[190, 1175, 304], [823, 1184, 237], [454, 1517, 274]]) {
      group(x, y, 1, () => {
        line('M0 0q' + width / 2 + ' 57 ' + width + ' 0', ink, 3);
        for (let i = 1; i < 12; i++) {
          const a = i / 12;
          oval(width * a, 114 * a * (1 - a) + 5, 5, 7, [gold, '#ff879f', '#76ebd1'][i % 3], ink, 1.5);
        }
      });
    }
  }
  if (night) {
    rect(-1300, -1100, w + 2600, h + 2200, '#1c194d70');
    for (const p of buildings(s)) {
      const g = c.createRadialGradient(p.x + 123, p.y - 34, 2, p.x + 123, p.y - 34, 125);
      g.addColorStop(0, '#ffdd8490');
      g.addColorStop(1, '#ffcf6a00');
      rect(p.x - 5, p.y - 161, 255, 255, g);
      if (p.district === 'The Cut') {
        c.save();
        c.shadowColor = '#f641a0';
        c.shadowBlur = 15;
        const [dx, dy, w] = ({
          alley: [-55, -125, 110],
          bar: [-110, -132, 128],
          casino: [-131, -123, 262],
          pawn: [-46, -130, 145]
        })[p.id];
        group(p.x, p.y, 1, () => rect(dx, dy, w, 36, null, '#ff83cc', 3, 7));
        c.restore();
      }
    }
  }
}

// Sample the actual road curves once so traffic follows bends and stays in lane.
const tracks = new Map();

function follow(d, distance, lane, fn) {
  if (!tracks.has(d)) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.setAttribute('d', d);
    const len = el.getTotalLength(), count = Math.ceil(len / 6);
    const points = Array.from({length: count + 1}, (_, i) => el.getPointAtLength(i * len / count));
    tracks.set(d, {len, count, points});
  }
  const {len, count, points} = tracks.get(d);
  const closed = d.endsWith('Z'), loop = distance % (len * 2);
  const heading = closed || loop < len ? 1 : -1;
  const n =
      Math.min(count - .00001, (closed ? distance % len : Math.min(loop, 2 * len - loop)) / len * count);
  const i = Math.floor(n), a = points[i], b = points[i + 1];
  const angle = Math.atan2(b.y - a.y, b.x - a.x) + (heading < 0 ? Math.PI : 0);
  fn(a.x + (b.x - a.x) * (n - i) - lane * Math.sin(angle),
     a.y + (b.y - a.y) * (n - i) + lane * Math.cos(angle), angle);
}

function wheel(t, night) {
  group(1308, 719, .83, () => {
    line('M-65 84L0 -16L65 84', ink, 17);
    line('M-65 84L0 -16L65 84', '#f75a64', 10);
    rect(-92, 80, 184, 15, '#fcc559', ink, 4, 6);
    oval(0, -16, 100, 100, null, ink, 9);
    oval(0, -16, 100, 100, null, paper, 4);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + t * .18, x = 100 * Math.cos(a), y = -16 + 100 * Math.sin(a);
      c.beginPath();
      c.moveTo(0, -16);
      c.lineTo(x, y);
      paint(null, ink, 2.8);
      rect(x - 15, y, 30, 22, ['#ff6c7d', gold, '#4fc3ef'][i % 3], ink, 3, 7);
      rect(x - 10, y + 3, 20, 8, night ? gold : paper, ink, 1.5, 4);
    }
    oval(0, -16, 17, 17, gold, ink, 4);
    star(0, -16, 13, paper);
  });
}

function activity(n, t, night) {
  traffic(n, night, t);
  if (n) {
    wheel(t, night);
    if (night) group(1354, 178, 1, () => path('M0 0L490 -54V54Z', '#fff7a73b'), Math.sin(t * .7) * .4);
  } else {
    // Fountain spray, swimmers on the pond and a tug beyond the quay.
    for (let j = 0; j < 10; j++) {
      const f = (t * 1.1 + j / 10) % 1;
      for (let i of [-1, 1]) oval(1091 + i * 36 * f, 559 - 112 * f * (1 - f) + 48 * f, 3, 4, '#e4fffd');
    }
    for (let i = 0; i < 3; i++) {
      const x = 246 + Math.sin(.75 * t + i) * 49, y = 893 + i * 21 + Math.cos(t + i) * 4;
      group(x, y, 1, () => {
        c.scale(Math.cos(.75 * t + i) > 0 ? 1 : -1, 1);
        line('M-22 4H4', '#c7f5f2', 3);
        oval(0, 0, 10, 6, paper, ink, 1.6);
        oval(7, -7, 6, 6, paper, ink, 1.6);
        rect(10, -6, 6, 3, gold);
        oval(8, -9, 1, 1, ink);
      });
    }
    group(1363 + Math.sin(t * .22) * 119, 1654 + Math.sin(2 * t) * 4, 1, () => {
      rect(-3, -75, 13, 35, ink);
      rect(-32, -52, 67, 39, paper, ink, 3, 4);
      for (let i = -1; i <= 1; i++) rect(i * 18 - 6, -45, 12, 16, '#56abc1', ink, 2, 3);
      path('M-60 -27H64L45 2H-39Z', '#ee685a', ink, 4);
      line('M-56 -2Q-22 6 56 -3', '#d6ffff', 5);
    });
  }
  // Pedestrians have their own routes, separate from the named contacts.
  for (const [i, d] of Layout.worlds[n].walks.entries()) {
    if (night && i % 3 === 0) continue;
    follow(d, t * (36 + i % 3 * 5) + i * 91, 0, (x, y, a) => {
      if (!Layout.walkable(n, x, y)) return;

      stick(
          x, y, ['#f5c278', '#a57fd5', '#65c3de', '#f87988'][i % 4], t + i, true, false,
          Math.cos(a) > 0 ? 1 : -1);
    });
  }
}

// Reserve two thirds of the travel map for densely packed city labels.
// Apply the same projection to the terrain, destinations and player marker.
function atlasX(s, x) {
  const [w] = citySize(s);
  if (area(s)) return x / w;
  return x <= 2230 ? x / 2230 * .68 : .68 + (x - 2230) / (w - 2230) * .32;
}

function drawOverview(canvas, s) {
  const real = c, [w, h] = citySize(s);
  c = canvas.getContext('2d');
  c.lineJoin = c.lineCap = 'round';
  for (const [a, b] of area(s) ? [[0, w]] : [[0, 2230], [2230, w]]) {
    const l = atlasX(s, a) * canvas.width, r = atlasX(s, b) * canvas.width;
    c.save();
    c.beginPath();
    c.rect(Math.floor(l), 0, Math.ceil(r - l) + 1, canvas.height);
    c.clip();
    c.translate(l, 0);
    c.scale((r - l) / (b - a), canvas.height / h);
    c.translate(-a, 0);
    ground(area(s), false, true);
    c.restore();
  }
  if (!area(s)) {
    text('ALDER BRIDGE', atlasX(s, 2620) * canvas.width, 221, 24, ink);
    for (const a of Layout.worlds[0].wildlife) {
      const x = atlasX(s, a.x) * canvas.width, y = a.y * canvas.height / h;
      oval(x, y, 15, 15, s.photos.includes(a.id) ? '#93edbe' : gold, ink, 3);
      text(s.photos.includes(a.id) ? '✓' : '?', x, y + 1, 19, ink);
    }
  }
  const X = atlasX(s, s.x) * canvas.width, Y = s.y / h * canvas.height;
  oval(X, Y, 19, 19, paper, ink, 4);
  oval(X, Y, 12, 12, '#fd3960', ink, 2);
  c = real;
}
