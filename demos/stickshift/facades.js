// Each building is composed around a real doorstep at (0,0).
function facade(p, night, s) {
  const id = p.id, col = p.color, lit = night ? '#ffe38b' : '#8bd7ea';
  const sign = (x, y, w, bg = paper, fg = ink, title = p.label.toUpperCase(), sz = 21) => {
    rect(x - w / 2, y - 17, w, 37, ink, ink, 3, 7);
    rect(x - w / 2, y - 20, w, 35, bg, ink, 3, 7);
    text(title, x, y - 1, sz, fg, 950, 'center', 'Arial, sans-serif', w - 14);
  };
  const windowpane = (x, y, w, h, tint = lit) => {
    rect(x, y, w, h, tint, ink, 3, 3);
    path(
        'M' + (x + 2) + ' ' + (y + 2) + 'h' + (w * .58) + 'l-' + (w * .58) + ' ' + (h * .67) + 'Z',
        '#ffffff59');
    rect(x + w / 2 - 1.5, y, 3, h, ink);
    rect(x - 3, y + h - 2, w + 6, 5, paper, ink, 2, 2);
  };
  const door = (fill = '#474265', glass = lit) => {
    rect(-21, -71, 42, 65, fill, ink, 4, 4);
    rect(-14, -64, 28, 30, glass, ink, 3, 2);
    oval(12, -24, 3, 3, gold);
    rect(-26, -10, 52, 10, paper, ink, 3, 3);
  };
  const roll = (x, y, w, h) => {
    rect(x, y, w, h, '#99a1ba', ink, 3, 2);
    for (let i = 8; i < h - 4; i += 10) rect(x + 2, y + i, w - 4, 3, '#5d607b');
    rect(x + w / 2 - 8, y + h - 11, 16, 5, ink);
  };
  const canopy = (x, y, w, k) => {
    for (let j = 0; j < k; j++) {
      const n = w / k;
      rect(x + j * n, y, n, 21, j % 2 ? paper : col, ink, 2, [0, 0, 6, 6]);
    }
  };
  const icon = (x, y, k = 1, angle = 0) => group(x, y, k, () => landmark(id, col), angle);
  const bulbs = (x, y, n, space = 15) => {
    for (let j = 0; j < n; j++) oval(x + j * space, y, 4, 4, night ? '#fffccd' : gold);
  };
  group(12, 9, 1, () => path(polygon(Layout.lots[id]), '#25203e40'));
  if (id === 'tower' || id === 'lodge') return forestBuilding(p, night);
  if (id === 'home' && !s.house) {
    // Weathered walk-up, external stairs and a clothesline.
    rect(-110, -196, 179, 187, '#ef9264', ink, 4);
    path('M69 -196L91 -175V-24L69 -9Z', '#b86051', ink, 4);
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++) {
        rect(-106 + i * 30 + (j % 2) * 14, -182 + j * 24, 23, 9, '#d47d58', null, 0, 2);
      }
    rect(-110, -211, 181, 17, '#973f43', ink, 3, 2);
    rect(-122, -202, 199, 13, '#ffb460', ink, 4, 3);
    rect(-81, -233, 22, 25, '#b56350', ink, 3);
    rect(-86, -238, 32, 8, paper, ink, 3);
    for (const x of [-95, -42, 11]) windowpane(x, -178, 34, 41);
    windowpane(-94, -77, 43, 43);
    flowerBed(-74, -28);
    line('M-100 -98L-53 -137M-100 -127H49M-97 -146V-123H51V-146Z', ink, 3);
    for (let x = -93; x <= 51; x += 11) rect(x, -145, 3, 21, ink);
    for (let i = 0; i < 5; i++) rect(-102 + i * 8, -102 - i * 6, 17, 4, ink);
    door('#794754');
    sign(0, -95, 112, gold);
    rect(33, -61, 24, 34, '#eee0ca', ink, 2, 3);
    for (let i = 0; i < 3; i++) rect(37, -55 + i * 10, 16, 4, ink);
    return;
  }
  if (id === 'burger') {
    // Streamlined corner diner. Wrap the glazing around the east corner.
    rect(-92, -105, 250, 96, '#ff8059', ink, 4, 26);
    rect(-89, -93, 244, 64, paper, ink, 3, 16);
    for (let i = 0; i < 21; i++) rect(-77 + i * 10, -22, 10, 9, i % 2 ? paper : ink);
    windowpane(-77, -74, 46, 37);
    windowpane(32, -74, 71, 37);
    windowpane(107, -74, 36, 37);
    rect(-99, -119, 264, 37, '#e94d41', ink, 4, 17);
    rect(-93, -111, 250, 8, gold, null, 0, 4);
    sign(74, -106, 147);
    icon(-46, -146, 1.12);
    door('#ec5442');
    return;
  }
  if (id === 'mart') {
    rect(-145, -135, 205, 126, col, ink, 4, 4);
    path('M-145 -135L-121 -155H77V-28L60 -9V-135Z', '#539570', ink, 4);
    windowpane(-133, -74, 98, 50);
    for (let i = 0; i < 5; i++) rect(-127 + i * 18, -44, 12, 16, ['#ff7b55', gold, paper][i % 3], ink, 1, 2);
    sign(-45, -119, 210, '#217563', paper);
    canopy(-153, -96, 219, 11);
    icon(-119, -146, .72);
    door();
    return;
  }
  if (id === 'pawn') {
    // Narrow Victorian shop with a stepped Dutch gable and three hanging balls.
    path('M-56 -9V-138H-35V-158H-15V-178H8V-203H64V-178H87V-158H107V-138H128V-9Z', '#bc5d47', ink, 4);
    for (let i = 0; i < 4; i++) rect(-53 + i * 22, -137 - 20 * i, 178 - 44 * i, 6, '#ffd28c', ink, 2);
    oval(36, -166, 15, 15, lit, ink, 3);
    line('M36 -180V-151M22 -166H50', ink, 3);
    rect(-52, -89, 176, 77, '#573650', ink, 3);
    windowpane(31, -75, 79, 51, '#f5b561');
    for (let j = 0; j < 6; j++) rect(36 + 14 * j, -73, 3, 50, ink);
    sign(36, -109, 194, '#473449', '#ffde79', '★ PAWN ★');
    line('M-45 -120H-112M-101 -120V-86M-69 -120V-86M-85 -120V-63', ink, 4);
    for (const [x, y] of [[-101, -84], [-69, -84], [-85, -62]]) {
      oval(x, y, 13, 13, gold, ink, 3);
      oval(x - 4, y - 4, 4, 4, paper);
    }
    door('#ac674e');
    return;
  }
  if (id === 'office') {
    // Glass tower with a recessed sky lobby and vertical metal fins.
    path('M-92 -9V-238H-69V-278H-49V-304H34V-279H58V-238H80V-9Z', '#396193', ink, 4);
    rect(-43, -298, 71, 24, lit, ink, 3);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++)
        rect(
            -83 + i * 26, -224 + j * 22, 22, 18,
            night ? (i + j * 3) % 4 ? '#23466d' : '#ffd489' : (i % 2 ? '#729edb' : '#9fe3f4'), ink, 1);
    for (let i of [-65, 46]) rect(i, -275, 9, 262, paper, ink, 2);
    for (let i of [-88, -46, 30, 58]) rect(i, -72, 14, 60, lit, ink, 2);
    sign(-5, -98, 189, '#274273', paper);
    icon(-7, -242, .83);
    door();
    return;
  }
  if (id === 'radio') {
    // A turntable studio with a record-shaped sign and transmission mast.
    line('M-79 -141L-55 -264L-31 -141ZM-73 -180L-42 -211H-68L-38 -180Z', ink, 4);
    oval(-55, -264, 7, 7, '#ff5361', ink, 2);
    for (const k of [-1, 1])
      for (let i = 0; i < 2; i++)
        line('M' + (-55 + k * (13 + i * 11)) + ' -281q' + k * 16 + ' 18 0 36', ink, 3);
    rect(-98, -141, 219, 132, '#7656a7', ink, 4, 27);
    rect(-96, -80, 215, 48, lit, ink, 3, 18);
    for (let i = -75; i <= 104; i += 25) rect(i, -80, 4, 48, ink);
    oval(51, -143, 62, 62, ink, paper, 3);
    for (let i of [35, 42, 49, 54]) oval(51, -143, i, i, null, '#735d99', 2);
    oval(51, -143, 26, 26, '#ff777d', ink, 2);
    text('FM', 51, -142, 21, ink);
    sign(-38, -112, 132, '#4b326a', paper);
    door('#ff847b');
    return;
  }
  if (id === 'estate') {
    // A waterfront show villa with a tiled roof and open arcade.
    rect(-114, -114, 241, 104, '#ffd69b', ink, 4);
    rect(11, -180, 110, 85, paper, ink, 4, 12);
    for (const x of [25, 75]) windowpane(x, -152, 32, 40);
    for (const x of [-92, -49, 48, 93]) {
      rect(x - 16, -80, 32, 68, '#705472', ink, 3, [16, 16, 0, 0]);
      rect(x - 11, -72, 22, 40, lit, null, 0, [12, 12, 0, 0]);
    }
    for (const [x, y, w] of [[-133, -100, 278], [-2, -166, 139]]) {
      path('M' + x + ' ' + y + 'l23 -32h' + (w - 46) + 'l23 32Z', '#df6451', ink, 4);
      for (let i = 0; i < w - 9; i += 12) rect(x + i, y - 4, 12, 11, '#ff8b67', ink, 2, 4);
    }
    sign(-50, -129, 139);
    door('#358e88');
    flowerBed(83, -15);
    return;
  }
  if (id === 'college') {
    for (let i of [-1, 1]) {
      const u = i * 94;
      rect(u - 41, -138, 82, 127, shade(col, -21), ink, 4);
      for (let j = 0; j < 2; j++) windowpane(u - 28, -115 + j * 56, 56, 36);
      rect(u - 45, -144, 90, 12, paper, ink, 3);
    }
    rect(-54, -174, 108, 165, col, ink, 4);
    path('M-63 -165L0 -221L63 -165Z', '#67518c', ink, 4);
    oval(0, -157, 20, 20, paper, ink, 4);
    line('M0 -170V-157L12 -150', ink, 3);
    sign(0, -103, 144);
    door('#69487c');
    return;
  }
  if (id === 'home') {
    if (s.house === 2) {
      rect(-110, -139, 185, 131, '#ad9dcc', ink, 4);
      for (const x of [-83, 55]) {
        rect(x - 30, -181, 60, 173, '#c8bae2', ink, 4, 7);
        path('M' + (x - 37) + ' -169l37 -77l37 77Z', '#ba5062', ink, 4);
        for (let y of [-144, -72]) rect(x - 9, y, 18, 42, lit, ink, 3, [9, 9, 1, 1]);
      }
      for (let i = -48; i < 30; i += 24) rect(i, -158, 16, 21, '#ad9dcc', ink, 3);
      sign(-9, -107, 134, '#533c74', gold, 'CASTLE');
    } else {
      rect(-105, -155, 180, 146, '#ffe7b0', ink, 4);
      path('M-119 -151L-76 -206H39L89 -151Z', '#558e94', ink, 4);
      for (const x of [-91, -47, -3, 41]) windowpane(x, -140, 26, 34);
      windowpane(-92, -74, 52, 47);
      sign(-15, -90, 188, paper, ink, 'MANSION');
      for (const x of [-102, 55]) rect(x, -68, 12, 56, paper, ink, 3);
    }
    door('#923d54');
    return;
  }
  if (id === 'bank') {
    // A circular vault dominates the west wing of the savings bank.
    rect(-145, -103, 214, 94, col, ink, 4, 9);
    rect(-133, -143, 194, 44, '#257070', ink, 4, 8);
    rect(-114, -170, 142, 24, '#277475', ink, 4, 5);
    for (let i = 0; i < 8; i++) rect(-105 + i * 17, -165, 10, 19, lit, ink, 2);
    rect(-149, -117, 222, 12, paper, ink, 3);
    sign(-35, -121, 151, '#225958', paper, '$ BANK');
    oval(-87, -57, 50, 50, '#596481', ink, 4);
    oval(-87, -57, 40, 40, '#b1c8cc', ink, 3);
    for (let i = 0; i < 8; i++)
      group(-87, -57, 1, () => {
        oval(0, 32, 3, 3, ink);
        rect(-3, 19, 6, 8, ink);
      }, i * Math.PI / 4);
    oval(-87, -57, 22, 22, gold, ink, 3);
    text('$', -87, -56, 31, ink);
    rect(28, -74, 33, 49, '#478289', ink, 3, 3);
    rect(34, -67, 21, 17, lit, ink, 2);
    rect(35, -40, 19, 5, ink);
    door('#235957');
    return;
  }
  if (id === 'hall') {
    rect(-118, -137, 236, 128, col, ink, 4, 4);
    path('M-128 -139L0 -206L128 -139Z', shade(col, -24), ink, 4);
    line('M-119 -140L0 -199L119 -140', paper, 5);
    text('★', 0, -159, 34, paper);
    for (let x of [-104, -57, 37, 84]) {
      rect(x, -95, 20, 81, paper, ink, 3);
      rect(x - 4, -23, 28, 12, paper, ink, 3);
    }
    sign(0, -114, 207);
    door('#934b49');
    for (let i = 0; i < 2; i++) rect(-35 - i * 10, -13 + i * 6, 70 + i * 20, 7, '#efe6d5', ink, 2, 2);
    return;
  }
  if (id === 'police') {
    rect(-76, -151, 145, 143, col, ink, 4, 6);
    rect(56, -103, 78, 94, '#5276ae', ink, 4);
    roll(64, -87, 61, 73);
    rect(-79, -158, 152, 16, '#3b5f9a', ink, 3);
    sign(-7, -109, 139);
    icon(-9, -156, .84);
    windowpane(-66, -76, 31, 53);
    door();
    return;
  }
  if (id === 'gym') {
    oval(0, -110, 97, 58, col, ink, 4);
    for (let i = 1; i <= 3; i++) oval(0, -110, i * 24, 58, null, shade(col, -48), 3);
    rect(-100, -116, 200, 105, '#287777', ink, 4, 9);
    for (let i of [-1, 1]) windowpane(i * 59 - 26, -70, 52, 40);
    icon(0, -157, .92);
    sign(0, -103, 190);
    door();
    return;
  }
  if (id === 'casino') {
    // A stepped neon marquee stretches above an octagonal entrance.
    path('M-132 -39V-127H-101V-159H-66V-196H66V-159H101V-127H132V-39L93 -10H-93Z', '#532e67', ink, 4);
    for (const d of [-1, 1])
      group(0, 0, 1, () => {
        c.scale(d, 1);
        for (let j = 0; j < 3; j++) {
          const x = 54 + j * 32;
          rect(x, -185 + j * 34, 6, 97 - j * 33, '#f578b7', null, 0, 3);
        }
        rect(49, -70, 49, 45, '#c64979', ink, 3, 7);
        text(d > 0 ? '♥' : '♠', 73, -47, 30, paper);
        line('M32 -27V-70H104L124 -48', gold, 4);
      });
    icon(0, -155, 1.08);
    sign(0, -101, 248, '#9b2861', gold, 'C A S I N O', 25);
    for (let y of [-127, -78]) bulbs(-110, y, 16);
    door('#f76185');
    return;
  }
  if (id === 'ring') {
    // Stadium bowl with exposed stands, pennants and floodlights.
    for (let x of [-112, 112]) {
      line('M' + x + ' -122v-60', ink, 7);
      rect(x - 24, -196, 48, 29, '#515273', ink, 3, 3);
      for (let i = 0; i < 6; i++)
        oval(x - 15 + i % 3 * 15, -188 + Math.floor(i / 3) * 13, 5, 5, night ? gold : paper);
    }
    for (let x of [-57, -5, 47]) {
      line('M' + x + ' -124v-66', ink, 3);
      path('M' + x + ' -190l34 11 -34 11Z', x === -5 ? paper : col, ink, 2);
    }
    oval(0, -123, 146, 40, '#8e405e', ink, 4);
    for (let i = 0; i < 4; i++) oval(0, -117 + i * 6, 130 - i * 14, 32 - i * 4, null, '#ffb686', 4);
    path('M-146 -121Q0 -64 146 -121L112 -24Q0 5 -112 -24Z', col, ink, 4);
    for (let x of [-114, -89, -64, 64, 89, 114]) line('M' + x + ' -91l' + (-x * .19) + ' 68', paper, 9);
    rect(-54, -75, 108, 66, '#573954', ink, 4, [33, 33, 0, 0]);
    sign(0, -90, 188, ink, paper, '★ ARENA ★');
    door('#be484f');
    return;
  }
  if (id === 'bar') {
    rect(-136, -135, 205, 126, '#5a385b', ink, 4, 4);
    for (let j = 0; j < 9; j++) rect(-132, -127 + j * 13, 198, 3, '#864d66');
    path('M-142 -129L-119 -173H56L79 -129Z', '#4a304f', ink, 4);
    for (let i = 0; i < 4; i++) rect(-115, -168 + i * 9, 169, 4, '#915473');
    sign(-46, -112, 128, '#352946', '#ff94c2', '♫ BAR');
    oval(30, -153, 41, 41, '#382442', ink, 4);
    icon(30, -150, .91);
    windowpane(-119, -79, 74, 47, '#d85893');
    text('LIVE', -82, -54, 19, paper);
    door('#a84d69');
    return;
  }
  if (id === 'bus') {
    // Open-sided platform with a route board and a cantilevered roof.
    rect(-127, -80, 208, 67, '#b2ddeb', ink, 3);
    for (let i = 0; i < 5; i++) rect(-125 + i * 51, -81, 6, 75, ink);
    rect(-139, -115, 234, 36, col, ink, 4, 10);
    rect(-146, -89, 248, 12, paper, ink, 3, 5);
    rect(39, -69, 35, 46, paper, ink, 3);
    for (let j = 0; j < 4; j++) rect(45, -61 + j * 9, 23, 4, j === 0 ? '#f84d48' : ink);
    sign(-23, -105, 175);
    door();
    bench(-84, -17);
    return;
  }
  if (id === 'ferry') {
    // Former harbor terminal. The ticket hall still has portholes.
    path('M-99 -95H148L119 -10H-77Z', '#226886', ink, 4);
    rect(-74, -143, 199, 61, paper, ink, 4, 12);
    rect(-88, -151, 225, 17, '#ea6658', ink, 3, 6);
    for (const x of [-55, 54, 94]) oval(x, -53, 15, 15, lit, paper, 4);
    rect(-98, -92, 241, 10, '#ec7568', ink, 3);
    rect(62, -182, 40, 31, '#454565', ink, 3);
    rect(57, -188, 50, 12, '#fc826a', ink, 3);
    sign(20, -110, 179);
    door('#d45b54');
    return;
  }
  if (id === 'pier') {
    for (let x of [-91, -38, 37, 90]) rect(x - 6, -134, 12, 126, '#c17d54', ink, 3);
    rect(-110, -28, 220, 17, '#e7a14e', ink, 3);
    path('M-126 -99L0 -176L126 -99Z', '#df567c', ink, 4);
    path('M-88 -99L0 -176L-40 -99ZM88 -99L0 -176L40 -99Z', paper, ink, 2);
    canopy(-120, -99, 240, 13);
    sign(0, -118, 137);
    door('#e4587b');
    for (let x of [-89, 40]) bulbs(x, -65, 4, 16);
    return;
  }
  if (id === 'market') {
    // A canvas produce stall framed by two overlapping parasols.
    rect(-123, -106, 230, 97, '#765042', ink, 4);
    for (let x of [-86, 62]) {
      rect(x - 51, -60, 102, 49, '#ca8156', ink, 3);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 5; i++)
          oval(x - 37 + i * 18, -58 - j * 13, 10, 10, [gold, '#83bc58', '#f66651'][(i + j) % 3], ink, 2);
      for (let y of [-42, -30]) rect(x - 48, y, 96, 5, '#98503d');
      path('M' + (x - 68) + ' -91q9 -50 68 -66q59 16 68 66Z', col, ink, 4);
      path('M' + (x - 30) + ' -91l30 -66 30 66Z', paper, ink, 2);
      canopy(x - 68, -99, 136, 7);
    }
    sign(-7, -108, 134, '#226b56', paper);
    door();
    return;
  }
  if (id === 'shop') {
    // A long display window in a furniture showroom with a house-shaped portal.
    rect(-155, -119, 224, 109, '#f69aa9', ink, 4, 5);
    windowpane(-143, -94, 100, 69);
    rect(-129, -65, 72, 37, '#ce5572', ink, 3, 9);
    rect(-136, -48, 86, 20, '#fb8588', ink, 3, 6);
    for (const x of [-128, -73]) rect(x, -49, 14, 24, '#ffca60', ink, 2, 4);
    path('M-40 -11V-116L18 -177L77 -116V-11Z', '#b75171', ink, 4);
    line('M-48 -114L18 -181L85 -114', paper, 5);
    sign(-66, -122, 197);
    door('#f8c460');
    return;
  }
  // Old industrial shells and a converted showroom.
  const dealer = id === 'cars', x = -111;
  rect(x, -125, 222, 116, col, ink, 4, 5);
  if (dealer) {
    rect(-112, -138, 224, 45, '#4e6794', ink, 3, 15);
    windowpane(-102, -86, 71, 64);
    windowpane(32, -86, 70, 64);
    icon(66, -134, .89);
  } else {
    path('M' + x + ' -123v-53l74 32v-32l74 32v-32l74 32v22Z', shade(col, -34), ink, 4);
    roll(x + 8, -83, 74, 66);
    if (id === 'dock') roll(33, -83, 69, 66);
  }
  sign(x + 110, -108, 176);
  door();
}
