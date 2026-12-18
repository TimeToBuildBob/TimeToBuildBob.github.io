// Street geometry in world pixels. Door coordinates are at the bottom of each facade.
// The street renderer, overview map and walking checks share these coordinates.
(function(root) {
const doors = {
  lodge: [3360, 453, 'Alderwood'],
  tower: [3830, 1440, 'Pine Ridge'],
  college: [290, 310, 'Campus Green'],
  gym: [278, 642, 'Campus Green'],
  hall: [746, 260, 'Civic Square'],
  police: [687, 645, 'Civic Square'],
  bank: [1118, 286, 'Crown Hill'],
  office: [1430, 342, 'Crown Hill'],
  mart: [538, 1035, 'Maple Row'],
  home: [946, 980, 'Maple Row'],
  burger: [1356, 977, 'Maple Row'],
  shop: [1950, 465, 'Eastbank'],
  cars: [1920, 850, 'Eastbank'],
  pawn: [699, 1380, 'The Cut'],
  casino: [324, 1392, 'The Cut'],
  bar: [1018, 1478, 'The Cut'],
  alley: [612, 1720, 'The Cut'],
  bus: [1440, 1344, 'South Quay'],
  dock: [1970, 1550, 'South Quay'],
  ferry: [242, 456, 'Low Tide'],
  radio: [664, 314, 'Sunset Point'],
  estate: [1150, 405, 'Sunset Point'],
  ring: [388, 908, 'Boardwalk'],
  market: [850, 803, 'Boardwalk'],
  pier: [1276, 1028, 'Boardwalk']
};
// Polygons are relative to the front step, deliberately independent of the
// center of the lot. The same outlines drive pointer and walking collision.
const lots = {
  lodge: [[-159, -10], [-159, -114], [-82, -166], [0, -215], [102, -113], [102, -10]],
  tower: [
    [-77, -8], [-59, -184], [-95, -184], [-95, -258], [0, -303], [95, -258], [95, -184], [59, -184], [77, -8]
  ],
  home: [[-109, -8], [-109, -162], [-80, -193], [58, -177], [89, -155], [89, -21], [66, -6]],
  burger: [[-95, -19], [-95, -114], [-52, -132], [130, -132], [161, -108], [161, -36], [123, -9], [-64, -6]],
  mart: [[-149, -25], [-149, -128], [-123, -148], [47, -148], [70, -123], [70, -7], [-110, -7]],
  office: [[-92, -9], [-92, -238], [-49, -304], [34, -304], [80, -238], [80, -9]],
  college: [
    [-141, -8], [-141, -143], [-50, -148], [-41, -215], [41, -215], [50, -142], [133, -130], [133, -21],
    [46, -7]
  ],
  hall: [[-121, -11], [-121, -140], [0, -207], [124, -138], [124, -11]],
  police: [[-75, -8], [-75, -184], [69, -184], [69, -116], [127, -112], [127, -17], [45, -8]],
  bank: [[-147, -23], [-147, -158], [-103, -181], [44, -181], [72, -156], [72, -8], [-124, -8]],
  gym: [[-96, -18], [-96, -126], [-37, -170], [44, -170], [106, -126], [106, -8], [0, -7]],
  shop: [[-155, -10], [-155, -136], [-28, -136], [18, -177], [77, -116], [77, -10]],
  dock: [[-115, -12], [-115, -143], [-30, -178], [105, -174], [105, -30], [65, -8]],
  cars: [[-114, -8], [-114, -116], [-95, -138], [58, -138], [112, -111], [112, -30], [75, -8]],
  casino:
      [[-132, -39], [-132, -127], [-66, -196], [66, -196], [132, -127], [132, -39], [93, -10], [-93, -10]],
  pawn: [[-56, -9], [-56, -135], [8, -203], [64, -203], [128, -135], [128, -9]],
  bar: [[-136, -9], [-136, -135], [-119, -173], [56, -173], [69, -135], [69, -9]],
  alley: [[-110, -6], [-110, -188], [110, -188], [110, -6]],
  bus: [[-134, -11], [-134, -106], [95, -106], [95, -15]],
  ferry: [[-77, -10], [-99, -95], [-74, -151], [125, -151], [148, -95], [119, -10]],
  radio: [[-98, -9], [-98, -141], [-10, -141], [45, -205], [112, -166], [121, -9]],
  pier: [[-106, -10], [-106, -110], [0, -176], [106, -110], [106, -10]],
  estate: [[-115, -10], [-115, -132], [12, -132], [12, -198], [122, -198], [126, -10]],
  market: [[-135, -9], [-135, -121], [-86, -157], [0, -112], [62, -157], [113, -121], [113, -9]],
  ring: [[-110, -24], [-146, -121], [-92, -158], [92, -158], [146, -121], [110, -24], [54, -9], [-54, -9]]
};
function onLot(id, x, y) {
  const [u, v] = doors[id];
  return inside(lots[id], x - u, y - v);
}
const worlds = [
  {
    size: [4300, 1800],
    mainland: [
      [3120, -220], [3040, 40], [3110, 260], [2980, 445], [2990, 691], [3060, 846], [2950, 1120],
      [2960, 1390], [2880, 1560], [3050, 1960], [4800, 1960], [4800, -220]
    ],
    causeway: [2180, 3070, 548, 62],
    lake: [3490, 1040, 215, 155],
    trailObstacles: [[3205, 1386, 90, 35], [3345, 1475, 36, 19], [3903, 425, 77, 23]],
    wildlife: [
      {
        id: 'fox',
        name: 'Red fox',
        x: 3890,
        y: 515,
        hint: 'By the boulders east of the lodge',
        caption: 'The tail came out sharp. The rest was a blur.'
      },
      {
        id: 'otter',
        name: 'River otter',
        x: 3320,
        y: 1150,
        hint: 'Southwest edge of Mirror Lake',
        caption: 'It posed for a full minute, then stole my shoelace.'
      },
      {
        id: 'owl',
        name: 'Eagle owl',
        x: 4060,
        y: 982,
        hint: 'On the eastern trail after 19:00',
        caption: 'A little offended by the flash.'
      }
    ],
    coast: [
      [24, 452], [80, 166], [230, 60], [536, 88], [703, 15], [1260, 15], [1618, 128], [1900, 92], [2132, 242],
      [2214, 540], [2214, 1170], [2160, 1748], [1775, 1748], [1585, 1553], [1310, 1553], [1140, 1768],
      [540, 1788], [217, 1700], [26, 1400]
    ],
    canal: [
      [1630, 0], [1580, 380], [1660, 684], [1580, 914], [1635, 1152], [1620, 1555], [1688, 1695],
      [1755, 1650], [1708, 1525], [1723, 1152], [1672, 914], [1750, 684], [1670, 380], [1720, 0]
    ],
    bridges: [[1630, 548, 216], [1650, 1046, 222], [1668, 1452, 207]],
    roads: [
      'M112 410H1460L1540 548H2110V1046H1540L1410 1116H112Z', 'M112 728H1208V410',
      'M112 1116V1450H780L878 1574H1192V1116', 'M1192 1452H1791V1250H2110V1046', 'M1791 1452V1650H2090'
    ],
    circle: {x: 1192, y: 1116, radius: 70},
    routes: [
      [
        [112, 410], [1460, 410], [1540, 548], [2110, 548], [2110, 1046], [1540, 1046], [1410, 1116],
        [1192, 1116], [112, 1116]
      ],
      [[112, 1116], [1192, 1116], [1192, 1574], [878, 1574], [780, 1450], [112, 1450]],
      [
        [1192, 1116], [1410, 1116], [1540, 1046], [2110, 1046], [2110, 1250], [1791, 1250], [1791, 1452],
        [1192, 1452]
      ],
      [[112, 410], [1208, 410], [1208, 728], [112, 728]]
    ],
    crossings: [
      [280, 410, 0], [758, 410, 0], [1086, 410, 0], [1387, 410, 0], [1930, 548, 0], [278, 728, 0],
      [660, 728, 0], [1085, 728, 0], [940, 1116, 0], [1348, 1116, 0], [539, 1116, 0], [320, 1450, 0],
      [1012, 1574, 0], [1444, 1452, 0], [1930, 1046, 0], [1990, 1650, 0]
    ],
    walks: [
      'M428 660H741', 'M222 345H583', 'M120 159V312', 'M450 1052H754', 'M1276 732H1516', 'M575 224V126',
      'M847 638V480', 'M846 1197V1340', 'M1801 625H2035', 'M2064 1590H1885', 'M1272 1196V1390',
      'M716 1700H971'
    ],
    obstacles: [[1091, 614, 57, 38], [258, 913, 98, 53]],
    notes: [
      [
        'span', 2620, 548, 'Between two shores', 'Halfway across the long bridge',
        'The bridge was built by a ferry captain who needed a holiday.'
      ],
      [
        'camp', 3200, 1500, 'Last marshmallow', 'At the camp south of Mirror Lake',
        'Ten sticks around a fire and nobody wants to fetch more wood.'
      ],
      [
        'court', 495, 584, 'Campus pickup', 'Beside the outdoor court',
        'The team voted to retire the ball. It was their only three-dimensional player.'
      ],
      [
        'fountain', 1092, 682, 'Wishful thinking', 'At the Crown Hill fountain',
        'The coins in the basin add up to a semester at Margin College.'
      ],
      [
        'pond', 276, 1002, 'Duck census', 'By the water west of Mini Mart',
        'Seven ducks, two impostors and a loaf of bread with diplomatic immunity.'
      ],
      [
        'mural', 392, 1640, 'After hours', 'Behind the casino in The Cut',
        'Someone painted the sunrise here so the night shift could see one.'
      ],
      [
        'wharf', 2063, 1118, 'Working harbor', 'At the Eastbank freight yard',
        'Every container says THIS WAY UP. No two agree.'
      ]
    ]
  },
  {
    size: [1530, 1210],
    coast: [
      [20, 590], [122, 247], [419, 168], [606, 24], [1035, 48], [1298, 167], [1493, 452], [1394, 700],
      [1469, 1138], [1070, 1174], [1019, 970], [598, 1076], [217, 1131], [66, 988]
    ],
    roads: ['M158 540H1364', 'M158 540V1001H610V540', 'M610 909H1090V540'],
    routes: [[[158, 540], [1090, 540], [1090, 909], [610, 909], [610, 1001], [158, 1001]]],
    crossings: [[250, 540, 0], [692, 540, 0], [1194, 540, 0], [392, 1001, 0], [836, 909, 0]],
    walks: ['M192 474H439', 'M812 300H946', 'M299 642H444', 'M1078 1090H1359'],
    obstacles: [],
    notes: [
      [
        'beacon', 1380, 380, 'Last light', 'At the eastern lighthouse',
        'The keeper puts on a shadow puppet show every time the fog rolls in.'
      ],
      [
        'wheel', 1332, 799, 'High tide', 'Near the Ferris wheel',
        'From the top you can see your entire life. And a suspiciously small bus.'
      ]
    ]
  }
];
function inside(poly, x, y) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [u, v] = poly[j];
    if ((b > y) !== (v > y) && x < (u - a) * (y - b) / (v - b) + a) odd = !odd;
  }
  return odd;
}
function walkable(area, x, y) {
  const w = worlds[area];
  if (w.circle && Math.hypot(x - w.circle.x, y - w.circle.y) < w.circle.radius - 31) return false;
  if (x < 0 || y < 0 || x > w.size[0] || y > w.size[1]) return false;
  if (w.mainland && x > 2175) {
    const [west, east, row, half] = w.causeway;
    if (x >= west && x <= east && Math.abs(y - row) <= half) return true;
    if (inside(w.mainland, x, y)) {
      if (w.trailObstacles.some(([a, b, r, h]) => ((x - a) / r) ** 2 + ((y - b) / h) ** 2 < 1)) return false;
      const [u, v, rx, ry] = w.lake;
      if (x >= 3235 && x <= 3371 && y >= 1111 && y <= 1166) return true;
      return ((x - u) / rx) ** 2 + ((y - v) / ry) ** 2 >= 1 && !onLot('lodge', x, y) && !onLot('tower', x, y);
    }
  }
  if (!inside(w.coast, x, y)) return false;
  if (w.canal && inside(w.canal, x, y) &&
      !w.bridges.some(([u, v, width]) => Math.abs(x - u) <= width / 2 && Math.abs(y - v) <= 57))
    return false;
  if (w.obstacles.some(([u, v, rx, ry]) => ((x - u) / rx) ** 2 + ((y - v) / ry) ** 2 < 1)) return false;
  return !w.lots.some(id => onLot(id, x, y));
}
const lowTide = new Set(['ferry', 'radio', 'estate', 'ring', 'market', 'pier']);
worlds.forEach((world, i) => world.lots = Object.keys(doors).filter(id => Number(lowTide.has(id)) === i));
root.Layout = {
  doors,
  worlds,
  lots,
  onLot,
  walkable
};
})(typeof module === 'object' ? module.exports : window);
