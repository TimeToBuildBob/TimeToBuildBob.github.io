// Inkport at sunset. All artwork is drawn in logical canvas coordinates.
const canvas = document.querySelector('#scene');
let c = canvas.getContext('2d', {alpha: false});
const ink = '#17132c', paper = '#fff9e6', gold = '#ffd231';
let W, H, dpr;

const resolution = () => Math.min(window.devicePixelRatio || 1, 2);

// The menu uses the same scene transform. Stack the wordmark above the
// character when there isn't space to keep both side by side.
function titleLayout() {
  const stacked = W / H < 1.18;
  const z = stacked ? Math.min(W / 1140, H / 1170) : Math.min(W / 1440, H / 820);
  return {stacked, z, left: W / 2 - (stacked ? 790 : 720) * z, top: H / 2 - (stacked ? 347 : 450) * z};
}

function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = resolution();
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
}

resize();

function rect(x, y, w, h, fill, stroke, width = 2, r = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(fill, stroke, width);
}

function paint(fill, stroke, width = 2, path) {
  if (fill) {
    c.fillStyle = fill;
    path ? c.fill(path) : c.fill();
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    path ? c.stroke(path) : c.stroke();
  }
}

function path(d, fill, stroke, width = 2) { paint(fill, stroke, width, new Path2D(d)); }

function line(d, color, width) { path(d, null, color, width); }

function oval(x, y, rx, ry, fill, stroke, width = 2) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  paint(fill, stroke, width);
}

function grad(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}

function group(x, y, scale, fn, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  fn();
  c.restore();
}

function rnd(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

function star(x, y, r, color) {
  group(x, y, r, () => path('M0 -1 Q.09 -.08 .78 0 Q.09 .09 0 1 Q-.08 .09 -.78 0 Q-.08 -.08 0 -1', color));
}

function text(
    str, x, y, size, color, weight = 900, align = 'center', family = 'Arial, sans-serif', max = 2000) {
  c.font = weight + ' ' + size + 'px ' + family;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y, max);
}

function skyline() {
  rect(-1800, -1400, 5400, 1650, '#6446ae');
  rect(-1800, -80, 5400, 780, grad(-80, 780, '#6446ae', '#c963ba', '#ff868b', '#ffbc71', '#ffdb83'));
  const r = rnd(179);
  for (let i = 0; i < 120; i++) {
    const x = r() * 2000 - 280, y = r() * 340 - 100;
    oval(x, y, r() * 1.7 + .3, 1.3, '#fffada99');
  }
  const glow = c.createRadialGradient(946, 403, 120, 946, 403, 483);
  glow.addColorStop(0, '#fff5a8bf');
  glow.addColorStop(1, '#ffb05e00');
  rect(450, -90, 990, 990, glow);
  oval(946, 408, 208, 208, grad(200, 414, '#fffbd0', '#ffeb94', '#ffb74f'));
  for (let i = 0; i < 5; i++) {
    const w = 2 * Math.sqrt(208 ** 2 - (i * 28) ** 2);
    rect(946 - w / 2, 408 + i * 28, w, 3 + 2 * i, '#ffac72');
  }
  for (const [x, y, z] of [
           [-60, 170, 1.1], [355, 99, .48], [725, 247, .76], [1260, 151, 1.05], [987, 320, .49],
           [115, 370, 1.3], [1490, 390, 1.2], [-490, 244, 1.4]]) {
    group(x, y, z, () => {
      path(
          'M-235 23 L-119 11 Q-88 -10 -54 -4 Q-30 -53 24 -34 Q80 -108 141 -32 Q191 -37 205 -4 L327 5 L176 11 L241 19 L-81 17 Z',
          '#ffae9980');
      path(
          'M-230 24 L-94 15 L215 15 L158 21 L-11 20 L-35 25 Z M-104 37 L30 32 L95 37 Z M249 27 L386 23 L314 29Z',
          '#ffcb9eaa');
    });
  }
  // Three planes of high rises and lit windows.
  for (let layer = 0; layer < 3; layer++) {
    const hue = ['#e87788', '#95518a', '#47356e'][layer];
    let x = -1150;
    while (x < 2630) {
      const w = 36 + r() * 69 + layer * 11;
      const dip = Math.max(0, 1 - Math.abs(x - 920) / 345);
      const h = 65 + r() * (302 - layer * 22) * (1 - dip * .75) + (layer === 0 ? 94 : 0);
      const y = 701 - h;
      rect(x, y, w, h, hue);
      rect(x, y, w * .2, h, ['#ef838a', '#b65789', '#653e82'][layer]);
      if (r() < .7) rect(x + w * .14, y - 12, w * .48, 13, hue);
      if (r() < .38) {
        rect(x + w * .34, y - 55, 3, 56, hue);
        oval(x + w * .34 + 1, y - 55, 2, 2, '#ffc177');
      }
      const win = r() > .45 ? 5 : 12;
      for (let j = 12; j < h - 10; j += 17) {
        for (let i = w * .2 + 7; i < w - win; i += win + 6) {
          if (r() > .46) rect(x + i, y + j, win, 7, r() > .6 ? '#ffcd88' : '#ff9199', null, 0, 1);
        }
      }
      x += w - 2;
    }
  }
  group(690, 0, 1, () => {
    path('M-42 672V364H-29V333H-19V310H-7L0 229L6 310H19V333H31V364H42V672Z', '#573974');
    for (let i = -28; i <= 28; i += 14) rect(i - 3, 379, 6, 197, '#f5969b');
    for (let i = 0; i < 3; i++) rect(-17 - i * 6, 315 + i * 18, 34 + i * 12, 6, '#ffbd87');
    oval(0, 231, 3, 3, '#ffdbab');
  });
  rect(-1600, 695, 4700, 1000, grad(695, 210, '#95538f', '#3b3061', '#241f47'));
  for (let i = 0; i < 450; i++) {
    rect(r() * 2200 - 300, 696 + r() * 120, r() * 75, 1 + r() * 4, r() > .5 ? '#ffab9166' : '#231f4a88');
  }
  // Elevated train line over the river.
  for (let i = -8; i < 17; i++) {
    rect(i * 145, 696, 18, 120, '#38305d');
    group(i * 145, 727, 1, () => line('M-26 0L10 35L46 0', '#38305d', 9));
  }
  rect(-1400, 717, 4200, 13, '#302651');
  rect(-1400, 712, 4200, 4, '#ffad85');
  // Rooftop silhouettes to frame the scene.
  rect(-850, 609, 935, 340, '#221b40');
  rect(-850, 596, 953, 16, '#251b3b');
  rect(-630, 768, 1110, 400, '#201936');
  rect(320, 815, 570, 400, '#201936');
  for (let x = 28; x < 545; x += 80) rect(x, 731 + (x > 305 ? 52 : 0), 6, 88, '#201936');
  rect(-240, 730, 550, 6, '#201936');
  rect(310, 782, 225, 6, '#201936');
  group(1413, 86, 1, () => {
    line('M-51 152L-70 402 M55 146L89 420 M-61 291L67 168 M-55 167L72 290', '#291d44', 13);
    rect(-81, 59, 162, 128, '#291d44');
    path('M-99 61L0 4L97 61Z', '#291d44');
    rect(-91, 181, 183, 12, '#201633');
    rect(-74, 65, 12, 105, '#693768');
    for (let i = 0; i < 3; i++) rect(-85, 81 + i * 40, 171, 6, '#211635');
    rect(-5, -10, 8, 35, '#291d44');
  });
}

function rooftop() {
  path('M615 646 L1670 496 L2700 496 V1700 H615Z', '#201a37', ink, 8);
  path('M601 641 L1660 490 L2700 490 V570 L1655 570 L601 724Z', '#4a315e', ink, 8);
  path('M601 641L1580 501L1560 530L605 664Z', '#b95d77', ink, 6);
  line('M607 643L1577 506', '#ffbb77', 6);
  for (let i = 0; i < 7; i++) {
    group(676 + i * 178, 656 - i * 25, 1, () => {
      line('M0 0L2 52', ink, 4);
      oval(19, 22, 6, 6, '#241738');
    });
  }
  group(1214, 797, 1, () => {
    path(
        'M-130 -29L-94 -56L-35 -20L-9 -52L80 -81L84 -43L153 -28L95 22L86 50L14 56L-50 96L-52 60L-110 54Z',
        '#382451');
    line('M-91 4L-74 52L-38 42L-14 -30L8 30L45 -39L54 21L92 -18 M-43 64L102 9', '#634181', 10);
    line('M-83 -28L-88 -55M-70 -36L-64 -56M-100 -18L-117 -38', '#634181', 6);
  }, -.12);
}

function boombox() {
  group(1179, 469, .94, () => {
    rect(44, -29, 107, 48, null, ink, 12, 6);
    line('M36 -6L-25 -123', ink, 6);
    oval(-25, -123, 6, 6, gold, ink, 4);
    rect(9, -9, 36, 13, '#ff5257', ink, 4, 3);
    rect(0, 0, 205, 121, '#82628c', ink, 7, 9);
    rect(0, 0, 187, 121, '#483959', ink, 6, 8);
    rect(9, 8, 168, 24, '#17132c', ink, 3, 4);
    rect(18, 16, 85, 6, '#ffad71');
    rect(48, 12, 4, 16, '#ff4d66');
    for (let i = 0; i < 3; i++) oval(124 + i * 20, 20, 7, 7, paper);
    for (const x of [44, 144]) {
      for (const [r, color] of [[34, ink], [27, '#644965'], [19, '#241f36'], [10, '#b5768d']])
        oval(x, 77, r, r, color, ink, 3);
    }
    rect(78, 55, 31, 34, '#e28b82', ink, 5, 4);
    rect(84, 69, 20, 7, ink);
    for (let i = 0; i < 4; i++) rect(80 + i * 7, 98, 5, 9, gold);
  }, -.13);
}

function sneaker(x, y, size, angle) {
  group(x, y, size, () => {
    path('M-86 48Q-96 15 -65 8L-26 -4L-24 -35Q3 -20 26 -41L45 23L45 47Q-20 62 -86 48Z', '#f74651', ink, 8);
    path('M-86 45Q-97 17 -69 12Q-44 10 -41 44Z', paper, ink, 5);
    path('M-88 38Q-32 48 46 32L47 53Q-9 68 -88 54Z', paper, ink, 7);
    line('M-82 48Q-24 56 40 42', ink, 3);
    oval(14, 9, 15, 15, paper, ink, 4);
    star(14, 9, 11, ink);
    line('M-48 5L-35 16M-34 -2L-21 9M-21 -10L-11 0', paper, 6);
  }, angle);
}

function hero(t) {
  // Feet, bent knees and the supporting arm.
  line('M1010 581Q953 620 869 674L825 781', ink, 39);
  sneaker(823, 780, .97, -.12);
  line('M1001 590L811 552Q786 546 776 576L731 708', ink, 43);
  line('M778 565Q791 545 823 560L912 581', '#655089', 5);
  sneaker(727, 716, 1.1, .22);
  line('M1094 471Q1096 529 1143 573', ink, 31);
  oval(1151, 574, 33, 16, paper, ink, 8);
  line('M1155 587L1151 579M1168 584L1161 576', ink, 3);
  group(0, Math.sin(t * 2.7) * 2, 1, () => {
    // Hood and jacket
    path(
        'M1002 412Q1084 356 1142 403Q1155 431 1108 464L1104 515L1093 559L1107 583Q1062 621 939 617L925 585Q930 493 1002 412Z',
        '#ffbe1d', ink, 10);
    path('M947 593Q1003 582 1039 552L1065 473L1105 447L1083 562L1099 582Q1043 614 941 611Z', '#ed7924');
    path('M1022 425Q1097 443 1133 397Q1163 426 1112 459L1044 459Z', '#ff9d18', ink, 7);
    line('M946 589Q1048 593 1096 563 M987 548Q1021 550 1026 564 M1079 524L1065 539', ink, 5);
    path('M998 438Q958 450 931 480Q917 503 950 536Q1004 540 1020 482', gold, ink, 8);
    line('M951 507Q899 546 848 531L810 535', ink, 31);
    path('M852 519Q793 497 770 532Q760 571 785 566Q796 581 805 563Q824 566 822 545L850 547Z', paper, ink, 8);
    line('M802 561L805 543M784 563L789 541', ink, 4);
    line('M1019 443Q992 477 995 519M1036 455Q1027 480 1034 503', paper, 6);
    oval(995, 519, 5, 9, ink);
    oval(1034, 503, 5, 9, ink);
    // Headphones, tilted face, wraparound shades
    group(1002, 329, 1, () => {
      oval(-93, -1, 26, 47, '#f74651', ink, 9);
      oval(0, 0, 112, 111, grad(-100, 203, '#fffef4', '#fffef4', '#ffe0c5'), ink, 10);
      line('M-103 -40C-85 -160 95 -156 116 -23', ink, 20);
      line('M-100 -53C-68 -153 80 -151 111 -38', '#ff644e', 8);
      path(
          'M-123 -28Q-79 -38 -39 -23L-26 -25Q-1 -34 48 -28L95 -15L95 -4L55 -7Q46 42 13 40Q-16 40 -27 -3L-38 -3Q-40 38 -78 32Q-108 28 -115 -11L-123 -13Z',
          ink, ink, 5);
      path(
          'M-100 -22L-73 -24L-93 10L-101 -4Z M-69 -23L-60 -22L-83 17L-89 14Z M-12 -17L13 -20L-10 15L-15 0Z M21 -19L31 -19L1 26L-5 23Z',
          '#6e6a94');
      line('M-57 60Q-34 75 -5 54M-11 51L-1 57', ink, 6);
      oval(102, 3, 34, 52, '#f74651', ink, 9);
      oval(113, 6, 24, 41, '#b82850', ink, 6);
      oval(116, 6, 13, 26, '#ff6957', ink, 5);
    }, -.06 + Math.sin(t * 2.7) * .018);
  });
}

const letters = {
  S: 'M68 0H13L0 13V50L13 61H43V75H0V100H54L68 88V49L56 38H25V25H68Z',
  T: 'M0 0H70V26H49V100H21V26H0Z',
  I: 'M0 0H29V100H0Z',
  C: 'M69 0H14L0 14V86L14 100H69V73H28V27H69Z',
  K: 'M0 0H27V38L48 0H78L48 50L77 100H45L27 64V100H0Z',
  H: 'M0 0H27V37H45V0H72V100H45V63H27V100H0Z',
  F: 'M0 0H65V26H27V42H59V66H27V100H0Z'
};

function logo() {
  group(95, 208, 1.02, () => {
    c.transform(1, 0, -.17, 1, 0, 0);
    const widths = [68, 70, 29, 69, 78, 68, 72, 29, 65, 70];
    function layer(dy, stroke, fill) {
      let x = 0;
      [...'STICKSHIFT'].forEach((ch, i) => {
        group(x, dy, 1, () => path(letters[ch], fill ? i < 5 ? paper : gold : ink, ink, stroke));
        x += widths[i] + (i === 4 ? 11 : 5);
      });
    }
    layer(14, 13, false);
    layer(6, 14, false);
    layer(0, 12, false);
    layer(0, 0, true);
    path('M-9 136Q241 121 638 136L578 143L626 150Q275 134 73 154L98 144Z', '#f64261', ink, 5);
    path('M-6 133Q173 122 595 134L116 139Z', '#ff8560');
  }, -.063);
  star(724, 139, 27, paper);
  star(753, 119, 10, paper);
  star(76, 341, 16, paper);
}

let backdrop;

function titleArt(t) {
  const {stacked, z, left, top} = titleLayout();
  c.save();
  c.translate(left, top);
  c.scale(z, z);
  if (!backdrop) {
    backdrop = document.createElement('canvas');
    const scale = 1.5;
    backdrop.width = 3000 * scale;
    backdrop.height = 1400 * scale;
    c.save();
    c.resetTransform();
    // Cache the static skyline for subsequent frames.
    const real = c;
    c = backdrop.getContext('2d');
    c.scale(scale, scale);
    c.translate(780, 250);
    skyline();
    c = real;
    c.restore();
  }
  rect(-3000, -3500, 7500, 7000, grad(0, 900, '#6446ae', '#ffb276', '#201936'));
  c.drawImage(backdrop, -780, -250, 3000, 1400);
  if (!stacked)
    line(
        'M-750 -300L-250 20 Q140 220 602 -120L820 -300 M-760 -110L-240 88 Q180 202 660 -121L910 -300 M820 -300L1040 -80 Q1490 277 1874 -30L2240 -314 M852 -300L1030 -110 Q1430 307 1900 -6L2350 -296',
        '#36214f', 4);
  if (stacked) {
    const sky = rnd(381);
    for (let i = 0; i < 130; i++) oval(200 + sky() * 1180, -720 + sky() * 620, 1.7, 1.7, '#fffada99');
  }
  for (let i = 0; i < 6; i++) {
    const x = (t * 8 + i * 41) % 540 + 484, y = 139 + Math.sin(i * 42) * 36 + Math.sin(t * 1.1 + i) * 3;
    group(x, y, i % 2 ? .72 : 1, () => line('M-11 -5Q-4 -5 0 0Q4 -8 12 -9', '#4f2c62', 3));
  }
  group(((t * 88) % 2350) - 650, 690, 1, () => {
    rect(0, 0, 458, 22, '#302651', null, 0, 7);
    for (let i = 0; i < 28; i++) rect(8 + i * 16, 6, 10, 9, '#ffce87');
  });
  rooftop();
  boombox();
  hero(t);
  if (stacked)
    group(225, -298, 1.34, logo);
  else
    logo();
  for (let i = 0; i < 3; i++) {
    const f = (t * .36 + i / 3) % 1;
    group(1265 + f * 62 + Math.sin(7 * f) * 21, 423 - f * 137, .75 + f * .42, () => {
      c.globalAlpha = Math.sin(f * Math.PI);
      oval(0, 0, 10, 7, ink);
      line('M7 0V-29L21 -22', ink, 6);
    }, .15);
  }
  c.restore();
}
