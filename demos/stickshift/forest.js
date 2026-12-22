// Alderwood is part of the same walkable map as Inkport.
function spruce(x, y, z, variant = 0) {
  group(x, y, z, () => {
    oval(8, 1, 39, 11, '#19463f55');
    rect(-7, -50, 14, 54, '#965547', ink, 3, 3);
    const colors = [
      ['#286558', '#37946c', '#71c375'], ['#20576a', '#327977', '#60b497'], ['#407755', '#65a957', '#b5d65b']
    ][variant];
    for (let i = 0; i < 3; i++)
      group(0, -24 - i * 27, 1 - i * .15, () => {
        path('M-42 0Q-25 -22 0 -79Q24 -22 42 0L17 -4L11 4L-4 -1L-14 4L-20 -3Z', colors[i], ink, 3.8);
        path('M-29 -11L0 -71L-5 -32L-12 -37Z', '#fff7a52f');
        path('M15 -24L34 -6L11 -11Z', '#1d384b42');
      });
  });
}

function trailSign(x, y, top, bottom, dir = 1) {
  group(x, y, 1, () => {
    oval(0, 0, 20, 6, '#2d204155');
    rect(-6, -98, 12, 100, '#965547', ink, 3);
    for (const [j, label] of [top, bottom].entries()) {
      if (!label) continue;
      group(0, -79 + j * 34, 1, () => {
        group(0, 0, 1, () => {
          c.scale(dir * (j ? -1 : 1), 1);
          path('M-79 -15H65L83 0L65 15H-79Z', j ? '#914c38' : '#235957', ink, 3);
        });
        text(label, 0, 1, 16, paper, 900, 'center', 'Arial', 127);
      });
    }
  });
}

function suspensionBridge(night, simple) {
  const [x, east, y, half] = Layout.worlds[0].causeway, w = east - x;
  group(x, y, 1, () => {
    rect(4, -half + 14, w, 2 * half + 13, '#24405b66', null, 0, 4);
    rect(0, -half, w, 2 * half, '#db9864', ink, 4);
    if (simple) {
      for (const side of [-1, 1]) rect(0, side * half - 6, w, 12, '#ba5147', ink, 3);
      for (const a of [181, 709]) rect(a - 12, -half - 13, 24, w * .17, gold, ink, 4);
      for (let i = 35; i < w; i += 40) rect(i, -half + 8, 3, half * 2 - 16, '#754a53');
      return;
    }
    for (let j = 0; j < w - 15; j += 19) {
      rect(j, -half, 19, 2 * half, j % 3 ? '#d59063' : '#e7a873', '#965f51', 1);
      for (const i of [-1, 1]) oval(j + 9, i * 48, 2, 2, ink);
      rect(j + 4, -28 + j % 8 * 6, 2, 27, '#f9d38c');
    }
    for (const side of [-1, 1]) {
      const v = side * half;
      rect(-6, v - 7, w + 12, 14, '#e75148', ink, 3, 3);
      for (let i = 0; i <= w; i += 44) {
        rect(i - 6, v - 22, 12, 29, '#fb7357', ink, 3, 2);
        rect(i - 9, v - 24, 18, 8, paper, ink, 2, 2);
      }
      rect(-5, v - 18, w + 10, 7, '#ffc471', ink, 2);
    }
    // The north towers carry a suspended cable. Keep the walking deck clear.
    for (const [a, b, h1, h2] of [[0, 181, 20, 230], [181, 709, 230, 230], [709, w, 230, 20]]) {
      const height = u => h1 + (h2 - h1) * u - (b - a) * .98 * u * (1 - u);
      for (let j = a + 26; j < b - 10; j += 26)
        rect(j, -half - height((j - a) / (b - a)), 3, height((j - a) / (b - a)), ink);
      const d = 'M' + a + ' ' + (-half - h1) + 'Q' + ((a + b) / 2) + ' ' +
          (-half - (h1 + h2) / 2 + (b - a) * .49) + ' ' + b + ' ' + (-half - h2);
      line(d, ink, 10);
      line(d, '#f16a4d', 5);
    }
    for (let u of [181, 709])
      group(u, -half, 1, () => {
        rect(-27, -22, 54, 31, '#632f4b', ink, 4, 3);
        path('M-22 -13L-12 -250H12L22 -13Z', '#e65148', ink, 4);
        path('M-11 -245H-2L-5 -20H-15Z', '#ff9d67');
        for (let h of [-236, -171, -101, -39]) rect(-24, h, 48, 13, '#ffb050', ink, 3, 3);
        oval(0, -261, 9, 10, night ? '#fff5b8' : '#ff7169', ink, 3);
        if (night) star(0, -262, 29, '#fffed9');
      });
    for (let i = 22; i < w; i += 132) {
      lamp(i, -half - 12, night);
      oval(i, half - 12, 6, 6, night ? paper : gold, ink, 2);
    }
    trailSign(101, -62, 'ALDERWOOD', 'INKPORT');
    trailSign(w - 76, -62, 'LODGE', 'INKPORT');
  });
}

function forestFloor(night, simple) {
  const world = Layout.worlds[0], land = polygon(world.mainland), rand = rnd(813);
  const trail =
      'M2960 548H3470Q3640 548 3755 488Q3920 423 3990 636L4045 947Q4090 1204 3960 1390L3820 1495Q3610 1600 3230 1460Q3070 1380 3224 1169Q3274 1080 3202 901Q3120 713 3310 548M3306 542L3360 439M3778 482Q3670 661 3780 869L3854 1055Q3910 1184 3760 1318L3633 1530';
  line(land, '#99ecda', 40);
  line(land, ink, 15);
  path(land, '#609653', '#f1c588', 11);
  c.save();
  c.clip(new Path2D(land));
  for (let i = 0; i < 100; i++) {
    oval(
        2960 + rand() * 1520, rand() * 1910, 75 + rand() * 225, 44 + rand() * 90,
        i % 3 ? '#37775e45' : '#b0df6236');
  }
  for (const [col, size] of [
           ['#266448', 164], ['#8fc262', 156], ['#bfc963', 103], ['#d79e60', 80], ['#f5cc84', 69]])
    line(trail, col, size);
  const [x, y, rx, ry] = world.lake;
  for (const [extra, color] of [
           [24, '#477b54'], [14, '#f3d795'], [6, ink], [3, '#a4efcf'], [0, '#52bfc3'], [-22, '#419bb2'],
           [-69, '#4384a8']])
    oval(x, y, rx + extra, ry + extra, color);
  if (!simple) {
    for (let i = 0; i < 76; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * .89;
      rect(
          x + r * rx * Math.cos(a) - 11, y + r * ry * Math.sin(a), 20 + rand() * 16, 3, '#c7ffe6a1', null, 0,
          2);
    }
    for (let i = 0; i < 27; i++) {
      const a = rand() * Math.PI * 2, u = x + Math.cos(a) * (rx - 18), v = y + Math.sin(a) * (ry - 19);
      oval(u, v, 13, 6, '#41925f', ink, 1.6);
      if (i % 3 === 0) oval(u, v - 4, 6, 5, '#ff95bb', ink, 1.5);
    }
    const corridor = new Path2D(trail);

    function onTrail(u, v, width) {
      // Canvas path hit tests take device pixels. Test in world space.
      c.save();
      c.resetTransform();
      c.lineWidth = width;
      const hit = c.isPointInStroke(corridor, u, v);
      c.restore();
      return hit;
    }

    for (let i = 0; i < 1050; i++) {
      const u = 2950 + rand() * 1460, v = rand() * 1840;
      if (((u - x) / (rx + 24)) ** 2 + ((v - y) / (ry + 24)) ** 2 < 1) continue;
      if (onTrail(u, v, 69)) continue;
      group(u, v, .6 + rand() * .5, () => {
        if (i % 4)
          line('M-4 -6L0 0L5 -8', '#19574570', 2);
        else {
          oval(0, 0, 3, 3, i % 8 ? gold : paper);
          oval(6, 4, 3, 3, '#fff8ce');
        }
      });
    }
    // Place groves on either side of the loop, keeping buildings and animals visible.
    const trees = [];
    for (let j = 0; j < 20; j++)
      for (let i = 0; i < 16; i++) {
        const u = 2940 + i * 94 + rand() * 42, v = j * 104 + rand() * 45, z = .8 + rand() * .55;
        if (((u - x) / (rx + 65)) ** 2 + ((v - y) / (ry + 135)) ** 2 < 1) continue;
        if (u < 3570 && v < 670 && v > 175 || u > 3650 && u < 4020 && v > 1070 && v < 1620) continue;
        if (world.wildlife.some(a => Math.abs(u - a.x) < 145 && Math.abs(v - a.y) < 150)) continue;
        if (u < 3410 && v > 1320 && v < 1680) continue;
        if (!onTrail(u, v - 46, 205)) trees.push([u, v, z]);
      }
    for (const [i, [u, v, z]] of trees.entries()) {
      if (i % 8 === 0)
        birch(u, v, z, true);
      else
        spruce(u, v, z, i % 3);
    }
    for (const [u, v, z] of [
             [3072, 383, 1.22], [3135, 419, .9], [3510, 419, 1.35], [3598, 409, .86], [3815, 359, 1.1],
             [4080, 495, 1.18], [3619, 807, .9], [4146, 937, 1.37], [4018, 1051, .86], [4055, 1587, 1.3],
             [3650, 1328, 1.15], [3100, 1520, 1.2], [3270, 1610, .88]])
      spruce(u, v, z);
    for (const [u, v] of [[3856, 432], [3913, 446], [3952, 435], [3219, 1020], [3683, 1151]]) {
      group(u, v, .72 + rand() * .5, () => {
        path('M-37 0L-27 -25L-5 -38L16 -32L35 -4L22 7H-22Z', '#7e8093', ink, 3);
        path('M-25 -24L-5 -36L12 -31L1 -20L-18 -14Z', '#bcb7ad');
      });
    }
    // Timber footbridge over the lake shallows.
    for (let i = 0; i < 8; i++) rect(3235 + i * 18, 1111, 17, 55, '#c77d52', ink, 2, 2);
    for (let u of [3237, 3307, 3371])
      for (let v of [1111, 1166]) oval(u, v, 6, 8, '#94584c', ink, 2);
    group(3186, 1411, 1, () => {
      path('M-79 0L-17 -118H69L134 0Z', '#f89f3b', ink, 4);
      path('M-79 0L-17 -118L52 0Z', '#ffdb72', ink, 4);
      path('M-63 0L-17 -80L26 0Z', '#594054', ink, 3);
      rect(53, -51, 38, 28, '#8bd7df', ink, 3);
      line('M-16 -112L-113 0M69 -112L159 0', ink, 2);
    });
    for (let i = 0; i < 10; i++)
      oval(3345 + 31 * Math.cos(i * .63), 1475 + 14 * Math.sin(i * .63), 10, 7, '#8c8a9b', ink, 2);
    bench(3537, 1246, 0);
    trailSign(3558, 598, 'FOX ROCKS', 'MIRROR LAKE');
    trailSign(3342, 1299, 'LOOKOUT', 'CAMP');
    trailSign(3966, 846, 'OWL TRAIL', 'LODGE');
  } else {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 6; i++) spruce(3070 + i * 239, rand() * 126 + j * 222, 1.2, i % 3);
    line(trail, '#ffdb8d', 55);
    oval(x, y, rx, ry, '#55bed2', ink, 5);
  }
  c.restore();
  suspensionBridge(night, simple);
}

function forestBuilding(p, night) {
  const lodge = p.id === 'lodge', glass = night ? '#ffe57b' : '#9ae0f1';
  if (lodge) {
    rect(-153, -118, 244, 107, '#9b5542', ink, 4);
    for (let j = 0; j < 8; j++)
      rect(-159, -118 + j * 14, 257, 14, j % 2 ? '#b76043' : '#c37a46', ink, 2.4, 6);
    rect(-120, -181, 38, 64, '#94584f', ink, 4);
    rect(-125, -189, 48, 13, paper, ink, 3);
    path('M-174 -112L-111 -169H66L108 -112Z', '#236055', ink, 4);
    path('M-88 -10V-112L0 -211L87 -112V-10Z', '#d6864b', ink, 4);
    line('M-101 -104L0 -218L100 -104', ink, 16);
    line('M-101 -104L0 -218L100 -104', '#458466', 9);
    oval(0, -153, 19, 19, glass, ink, 4);
    line('M-18 -153H18M0 -171V-135', ink, 3);
    for (let x of [-122, -55, 55]) {
      rect(x - 19, -76, 38, 43, glass, ink, 3);
      line('M' + x + ' -76v43m-19 -22h38', ink, 3);
      rect(x - 23, -36, 46, 9, paper, ink, 3);
    }
  } else {
    // Open timber lattice, wraparound observation deck and weather vane.
    line('M-73 -8L-48 -189H48L73 -8M-70 -14L53 -187M70 -14L-53 -187', ink, 15);
    line('M-73 -8L-48 -189H48L73 -8M-70 -14L53 -187M70 -14L-53 -187', '#a6634a', 8);
    rect(-78, -254, 156, 64, '#558778', ink, 4);
    for (let x = -68; x <= 48; x += 36) rect(x, -243, 29, 39, glass, ink, 3);
    line('M0 -298V-350', ink, 4);
    path('M1 -347L53 -335L1 -323Z', '#ff725f', ink, 3);
    path('M-99 -249L-53 -295H53L99 -249Z', '#cd5444', ink, 4);
    rect(-99, -189, 198, 13, '#cb7349', ink, 3);
    for (let x = -95; x <= 95; x += 19) rect(x, -211, 4, 22, ink);
    rect(-101, -216, 202, 7, paper, ink, 3);
    rect(-34, -83, 68, 74, '#b56344', ink, 4);
  }
  rect(-78, -124, 156, 41, '#22584b', ink, 4, 8);
  text(p.label.toUpperCase(), 0, -103, 23, paper);
  rect(-22, -71, 44, 65, '#663f39', ink, 4, 4);
  rect(-15, -64, 30, 26, glass, ink, 3);
  oval(12, -23, 3, 3, gold);
  for (let i = 0; i < 2; i++) rect(-28 - i * 6, -15 + i * 8, 56 + i * 12, 8, '#ecb572', ink, 3, 2);
  lamp(115, 0, night);
}

function wildAnimal(id, t, night) {
  const bob = Math.sin(t * 3) * 2;
  oval(0, 0, 37, 8, '#2d20414d');
  if (id === 'fox') {
    group(-20, -14, 1, () => {
      path('M0 -2Q-53 7 -53 -43Q-16 -46 0 -2Z', '#ef6a3b', ink, 3);
      path('M-51 -41Q-44 -41 -32 -37L-44 -23Q-50 -30 -51 -41Z', paper);
    }, Math.sin(t * 2) * .13);
    for (let x of [-17, 9]) rect(x, -16, 10, 18, ink, null, 0, 4);
    oval(-3, -21, 29, 16, '#ff7b37', ink, 3);
    group(16, -40 + bob, 1, () => {
      path('M-29 3L-20 -9L-22 -35L-5 -19H8L24 -35L23 -9L31 3L3 22Z', '#ff8039', ink, 3);
      path('M-25 3L2 17L27 3L15 0L2 8L-11 0Z', paper);
      for (let x of [-8, 12]) oval(x, -4, 3, 4, ink);
      oval(3, 10, 5, 4, ink);
    });
  } else if (id === 'otter') {
    path('M0 -13Q-41 2 -59 -22Q-39 -12 -24 -34Z', '#865742', ink, 3);
    oval(-4, -20, 25, 20, '#925944', ink, 3);
    oval(1, -18, 15, 16, '#f3d09e');
    group(6, -40 + bob, 1, () => {
      for (let d of [-1, 1]) oval(d * 20, -14, 8, 8, '#90563c', ink, 3);
      oval(0, 0, 28, 21, '#b67c50', ink, 3);
      oval(1, 8, 17, 11, '#ffdfb8');
      oval(1, 3, 5, 3, ink);
      for (let d of [-1, 1]) {
        oval(d * 12, -4, 3, 4, ink);
        for (let j = 0; j < 2; j++)
          line('M' + d * 9 + ' ' + (8 + j * 4) + 'l' + d * 26 + ' ' + (j ? 5 : -4), ink, 1.8);
      }
    });
  } else {
    rect(-5, -41, 10, 42, '#96684e', ink, 3);
    rect(-37, -31, 74, 13, '#b87746', ink, 3, 6);
    group(0, -54 + bob, 1, () => {
      path('M-24 -9L-32 -36L-10 -25H10L32 -36L24 -9Q34 25 0 27Q-34 25 -24 -9Z', '#775279', ink, 3);
      for (const d of [-1, 1]) {
        oval(d * 12, -6, 13, 16, paper, ink, 2);
        if (night) {
          oval(d * 12, -6, 9, 10, gold);
          oval(d * 12, -6, 5, 7, ink);
        } else
          line('M' + (d * 12 - 6) + ' -6q6 8 12 0', ink, 3);
      }
      path('M-6 7H6L0 15Z', gold, ink, 2);
    });
  }
}

function forestLife(s, t, night) {
  if (s.x < 1310) return;
  for (let j = 0; j < 4; j++) {
    const x = 2430 + j * 96 + Math.sin(.3 * t + j * .5) * 130, y = 785 + Math.cos(j * 2 + t * .4) * 58;
    group(
        x, y, 1,
        () => line(
            'M-19 ' + Math.sin(t * 5 + j) * 9 + 'Q-8 -8 0 5Q9 -8 19 ' + Math.sin(t * 5 + j) * 9, paper, 4));
  }
  if (s.x < 2070) return;
  for (const a of Layout.worlds[0].wildlife) {
    group(a.x, a.y, 1, () => {
      wildAnimal(a.id, t, night);
      if (!s.photos.includes(a.id)) {
        const asleep = a.id === 'owl' && !night;
        rect(-45, -130, 90, 27, asleep ? paper : gold, ink, 3, 9);
        text(asleep ? '19:00' : 'PHOTO', 0, -116, 15, ink);
      }
    });
  }
  for (let i = 0; i < 3; i++)
    oval(3345, 1467, 18 - i * 5, 25 - i * 4 + Math.sin(t * 7 + i) * 4, ['#fa503c', '#ffab26', '#ffeb86'][i]);
  for (let i = 0; i < 70; i++) {
    const x = 3090 + i * 317 % 1125 + Math.cos(t + i) * 23, y = 81 + i * 97 % 1560 + Math.sin(t + i) * 14;
    if (night) {
      oval(x, y, 10, 10, '#fbff8140');
      star(x, y, 5 + Math.sin(t * 2 + i) * 3, '#fff99f');
    } else if (i % 3 === 0)
      group(
          x, y, Math.sin(t * 5 + i) * .68,
          () => path(
              'M0 0Q-16 -17 -14 -3Q-7 11 0 0Q12 11 14 -5Q11 -15 0 0', i % 2 ? '#ff8b67' : gold, ink, 1.8));
  }
  for (let i = 0; i < 8; i++)
    star(3390 + i * 28, 1040 + Math.sin(i * 12) * 62, 6 + Math.sin(i + t * 2) * 4, paper);
}

function ridgeView(s, left, right, t) {
  const night = s.time >= 1140, rand = rnd(53), high = s.location === 'tower';
  c.save();
  c.beginPath();
  c.rect(left + 3, 17, right - left - 6, 124);
  c.clip();
  rect(
      left, 17, right - left, 124,
      grad(17, 124, ...(night ? ['#252452', '#7958a1'] : ['#63cde9', '#ffeaa4'])));
  if (night)
    for (let i = 0; i < 60; i++) star(rand() * 920, rand() * 114, 2 + Math.cos(i + t) * 1.5, paper);
  oval(673, 50, 21, 21, night ? paper : gold);
  for (let i = 0; i < 10; i++) {
    const u = i * 115 - 95, v = 52 + rand() * 55;
    group(u, v, 1, () => {
      path('M-138 108L0 0L135 108Z', i % 2 ? '#525a84' : '#7b84a7', ink, 2);
      path('M-35 28L0 0L35 28L16 25L9 31L-8 22L-21 29Z', paper);
    });
  }
  for (let i = 0; i < 32; i++)
    spruce(14 + i * 30, 160, high ? .26 + rand() * .16 : .55 + rand() * .42, i % 3);
  for (let i = left + 10; i < right; i += 146) rect(i, 12, 12, 134, '#884c44', ink, 3);
  if (night) line('M330 33L361 63L402 52L451 75L502 57', paper, 2);
  c.restore();
}

function drawPhoto(canvas, s) {
  const old = c, id = canvas.dataset.photo, known = s.photos.includes(id);
  c = canvas.getContext('2d');
  c.lineJoin = c.lineCap = 'round';
  rect(0, 0, 336, 180, id === 'owl' ? '#665a95' : '#9cdad0');
  oval(269, 41, 23, 23, id === 'owl' ? paper : gold);
  for (let i = 0; i < 8; i++) spruce(22 + i * 45, 130, .75 + (i % 3) * .17, i % 3);
  rect(0, 117, 336, 64, id === 'otter' ? '#53aebd' : '#80b965');
  if (id === 'otter') {
    for (let i = 0; i < 14; i++) rect((i * 71) % 329, 125 + i * 17 % 51, 27, 3, '#b3f3de');
    for (let x of [36, 273, 303]) oval(x, 153 - x % 29, 18, 8, '#5eac5c', ink, 2);
  } else if (id === 'fox') {
    for (let x of [15, 52, 256, 302])
      group(x, 136, 1, () => {
        path('M-25 0L-10 -25L10 -22L27 0Z', '#9b94a0', ink, 2);
        line('M-10 -22L8 -19', paper, 2);
      });
  } else {
    for (let i = 0; i < 14; i++) star(17 + i * 23, 8 + i * 19 % 46, 6, paper);
  }
  if (known) {
    group(175, 163, 1.43, () => wildAnimal(id, 0, true));
    star(250, 118, 15, paper);
  } else {
    rect(0, 0, 336, 180, '#262842aa');
    text('?', 168, 90, 68, paper);
  }
  for (const x of [1, -1])
    for (const y of [1, -1])
      group(168, 90, 1, () => {
        c.scale(x, y);
        line('M121 71H149V43', paper, 5);
      });
  c = old;
}
