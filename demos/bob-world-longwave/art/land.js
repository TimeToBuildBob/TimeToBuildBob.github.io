/* The property, drawn once at native pixel resolution.
   All world coordinates, including the tree line beyond the camera, are in px. */
(() => {
    'use strict';
    const X = 224,
        Y = 168,
        W = 640 + 2 * X,
        H = 360 + 2 * Y;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d', { alpha: false });
    g.translate(X, Y);
    const { round: R, floor: F, sin: S, cos: C, abs: A, PI } = Math;
    let seed = 8734;
    function rand() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    const n = (a, b) => a + F((b - a + 1) * rand()),
        pick = (ar) => ar[F(rand() * ar.length)];
    function rect(x, y, w, h, c) {
        g.fillStyle = c;
        g.fillRect(R(x), R(y), R(w), R(h));
    }
    function ell(x, y, rx, ry, c) {
        for (let i = -F(ry); i <= ry; i++) {
            let dx = R(rx * Math.sqrt(1 - (i * i) / (ry + 0.35) ** 2));
            rect(x - dx, y + i, 1 + 2 * dx, 1, c);
        }
    }
    function rock(x, y, s) {
        ell(x + 1, y, s + 1, s / 2, '#34564788');
        ell(x, y - s / 2, s, s * 0.66, '#3b4347');
        ell(x, y - s / 2 - 1, s - 1, s * 0.63 - 1, '#646774');
        ell(x - 1, y - s + 1, s - 2, s * 0.32, '#a6a298');
        rect(x - s + 2, y - s - 1, s - 1, 1, '#dad0b6');
        rect(x + 1, y - 2, 2, 1, '#81818a');
    }
    function tuft(x, y, dark = false) {
        const c = dark ? '#417e51' : '#669e45';
        rect(x - 2, y, 5, 1, c);
        rect(x - 2, y - 1, 1, 1, c);
        rect(x, y - 2, 1, 2, c);
        rect(x + 2, y - 1, 1, 1, c);
        rect(x + 3, y - 2, 1, 1, dark ? '#83aa4e' : '#c3d95a');
    }
    function bud(x, y, c) {
        rect(x, y - 2, 1, 4, '#42734b');
        rect(x + 1, y, 1, 1, '#42734b');
        rect(x - 1, y - 3, 3, 2, '#aa7444');
        rect(x - 1, y - 4, 3, 2, c);
        rect(x, y - 5, 1, 3, c);
        rect(x, y - 4, 1, 1, '#ffec93');
    }
    function flowers(x, y, count, spread = 9) {
        let c = pick(['#fff9c1', '#ff9663', '#fff9da', '#ffdc41', '#fc92ae', '#bba5ff']);
        for (let i = 0; i < count; i++) {
            let a = x + n(-spread, spread),
                b = y + n(-6, 6);
            if (i % 2 === 0) tuft(a, b + 2, true);
            bud(a, b, c);
        }
    }
    const shade = '#173e4845';
    function tree(x, y, kind = 'oak', style = 0) {
        ell(x + 8, y, kind === 'oak' ? 29 : 19, 7, shade);
        ell(x, y, 12, 4, shade);
        Trees[kind](g, x, y, n(1, 58217), style);
    }
    function bush(x, y, style = 0) {
        ell(x + 3, y, 15, 4, shade);
        Trees.bush(g, x, y, n(1, 58217), style);
    }
    function fence(x, y, width) {
        rect(x, y - 1, width + 5, 4, shade);
        for (let h of [6, 12]) {
            rect(x, y - h, width + 1, 5, '#573a36');
            rect(x, y - h + 1, width, 3, '#ab6544');
            rect(x + 1, y - h + 1, width - 2, 1, '#f2ae63');
        }
        const m = Math.ceil(width / 21);
        for (let k = 0; k <= m; k++) {
            let a = x + R((width * k) / m);
            rect(a - 3, y - 15, 7, 16, '#50363a');
            rect(a - 2, y - 16, 5, 16, '#583834');
            rect(a - 2, y - 15, 5, 14, '#975339');
            rect(a - 2, y - 15, 3, 14, '#cc7a49');
            rect(a - 2, y - 15, 5, 2, '#ffc980');
            rect(a - 2, y - 13, 1, 9, '#efa65a');
            rect(a, y - 10, 1, 1, '#573a36');
            rect(a, y - 5, 1, 1, '#573a36');
            if (rand() < 0.7) tuft(a + 4, y, true);
        }
    }
    const stream = (y) => R(606 + S(y * 0.029) * 8 + S(y * 0.07) * 3 - y * 0.012);
    function river() {
        for (let y = -Y; y < H - Y; y++) {
            const x = stream(y),
                w = R(18 + 5 * S(y * 0.061));
            for (let [d, c] of [
                [6, '#629956'],
                [4, '#496642'],
                [3, '#844c38'],
                [2, '#c58148'],
                [0, '#2b6567'],
                [-1, '#63b9aa'],
                [-4, '#42a8ad'],
                [-7, '#3999ac'],
            ])
                rect(x - w - d, y, (w + d) * 2, 1, c);
            if (rand() > 0.35) rect(x + n(1 - w, w - 7), y, n(1, 8), 1, pick(['#91d5bd', '#50b9b2', '#388ea0']));
            if (rand() > 0.6) tuft(x + (w + 6) * pick([-1, 1]), y, true);
        }
        for (let i = 0; i < 75; i++) {
            const y = n(-120, 520),
                x = stream(y) + pick([-1, 1]) * n(14, 22);
            rock(x, y, n(3, 8));
        }
        for (let y of [142, 158, 246, 283, 335, 342]) {
            const x = stream(y) + n(-8, 8);
            ell(x, y + 1, 5, 2, '#27655d');
            ell(x, y, 5, 2, '#7eb546');
            rect(x - 3, y - 1, 4, 1, '#b1ce55');
            if (y % 3 === 0) bud(x, y + 2, '#ffb8bf');
        }
    }
    function bridge(start = 566, span = 70) {
        rect(start, 191, span, 30, '#453237');
        for (let x = start + 1; x < start + span - 1; x += 5) {
            rect(x, 191, 4, 29, pick(['#b87547', '#ce8952', '#b57248']));
            rect(x, 191, 1, 29, '#e5a56a');
            rect(x + 1, n(193, 202), 1, n(2, 8), '#93503b');
            rect(x + 2, 216, 1, 1, '#552b28');
            rect(x + 2, 194, 1, 1, '#552b28');
        }
        fence(start + 1, 194, span - 3);
        fence(start + 1, 222, span - 3);
    }
    function ground() {
        rect(-X, -Y, W, H, '#85b451');
        for (let i = 0; i < 2700; i++) {
            const x = n(-120, 770),
                y = n(-40, 460),
                rx = n(4, 26),
                ry = n(2, 10);
            let c = pick(['#90bb52', '#9ac355', '#85b451', '#a4c954', '#77ae54', '#80b04e']);
            for (let j = 0; j < 4; j++) ell(x + n(-12, 12), y + n(-4, 4), rx, ry, c);
        }
        for (let i = 0; i < 42000; i++) {
            let x = n(-40, 690),
                y = n(0, 400);
            rect(x, y, n(1, 4), 1, pick(['#b7d75873', '#648f4770', '#69973c77', '#dbdd6355']));
            if (rand() < 0.04) tuft(x, y);
        }
        for (let i = 0; i < 80; i++) flowers(n(0, 640), n(30, 380), n(2, 5));
    }
    function paths() {
        // Soft-edged, meandering gravel tracks. Union the masks before shading.
        const tracks = [
            [
                [108, 174, 15],
                [120, 198, 12],
                [152, 209, 14],
                [202, 211, 12],
                [264, 217, 12],
                [315, 208, 14],
                [381, 201, 13],
                [430, 205, 12],
                [488, 201, 14],
                [550, 205, 11],
                [680, 205, 10],
            ],
            [
                [174, 173, 21],
                [172, 208, 18],
            ],
            [
                [467, 148, 19],
                [471, 172, 14],
                [464, 196, 16],
                [447, 201, 11],
            ],
            [
                [320, 143, 12],
                [322, 177, 10],
                [315, 210, 12],
            ],
            [
                [295, 208, 12],
                [273, 234, 11],
                [276, 261, 10],
                [296, 282, 10],
                [350, 285, 11],
                [382, 268, 11],
                [389, 236, 10],
                [372, 206, 11],
            ],
            [
                [388, 265, 14],
                [428, 267, 13],
            ],
            [
                [173, 278, 8],
                [223, 274, 9],
                [282, 261, 7],
            ],
            [
                [330, 283, 12],
                [340, 301, 13],
                [334, 333, 14],
                [301, 366, 14],
                [279, 455, 19],
            ],
            [
                [131, 209, 9],
                [65, 214, 6],
                [24, 248, 5],
            ],
        ];
        const data = new Uint8Array(800 * 500);
        for (let path of tracks)
            for (let k = 1; k < path.length; k++) {
                const [x, y, r] = path[k - 1],
                    [xx, yy, rr] = path[k];
                const len = Math.hypot(xx - x, yy - y);
                for (let j = 0; j < len; j++) {
                    let f = j / len,
                        a = R(x + (xx - x) * f),
                        b = R(y + (yy - y) * f),
                        rad = R(r + (rr - r) * f + rand() * 1.8);
                    for (let v = -rad; v <= rad; v++) {
                        const w = R(Math.sqrt(rad * rad - v * v));
                        data.fill(1, (b + v) * 800 + a - w, (b + v) * 800 + a + w + 1);
                    }
                }
            }
        for (let i = 0; i < data.length; i++) {
            if (data[i] === 0) continue;
            let x = i % 800,
                y = F(i / 800);
            if (!data[i - 1] || !data[i + 1] || !data[i - 800] || !data[i + 800]) {
                ell(
                    x + n(-2, 2),
                    y + n(-1, 1),
                    n(1, 4),
                    n(1, 3),
                    pick(['#b9ba58', '#afbb53', '#bcaf4c', '#d4b853'])
                );
            }
        }
        for (let i = 0; i < data.length; i++) {
            if (!data[i]) continue;
            let x = i % 800,
                y = F(i / 800);
            let c =
                !data[i - 800] || !data[i - 1] || !data[i + 1]
                    ? '#cb924d'
                    : !data[i - 1600] || !data[i + 2] || !data[i - 2] || !data[i + 800]
                      ? '#e4ad55'
                      : '#f1c475';
            rect(x, y, 1, 1, c);
        }
        for (let i = 0; i < data.length; i++)
            if (data[i] && rand() < 0.06) {
                const x = i % 800,
                    y = F(i / 800);
                rect(x, y, n(1, 4), 1, pick(['#e7b66a', '#dca460', '#eeb969', '#ffdc8c']));
                if (rand() < 0.11) rect(x - 1, y - 1, 2, 1, '#ffe49e');
            }
        for (let i = 0; i < 6; i++)
            for (let j of [-1, 1]) {
                const x = R(472 - i * 2 + j * 6.5 + n(-1, 1)),
                    y = 166 + i * 6;
                ell(x, y, 6, 3, '#aa7450');
                ell(x, y - 1, 6, 3, '#d9b786');
                rect(x - 4, y - 3, 7, 1, '#ffdfaa');
            }
    }
    function forest() {
        for (let j = -128; j <= 590; j += 30) {
            for (let x = -220; x <= 890; x += n(20, 33)) {
                let y = j + n(-7, 7);
                if (y < 55 || x < 25 || x > 655 || y > 416) {
                    tree(
                        x,
                        y,
                        pick(['pine', 'pine', 'oak']),
                        y < 32 || y > 455 || x < -16 || x > 688 ? 1 : pick([1, 1, 0])
                    );
                }
            }
        }
        for (let x = 14; x < 590; x += n(23, 39))
            tree(x, n(70, 87), pick(['pine', 'oak', 'oak']), pick([1, 0, 1, 0, 0]));
        for (let x = 0; x < 610; x += n(18, 30)) bush(x, n(76, 92), pick([0, 1, 3]));
        fence(26, 94, 550);
        for (let j = 87; j <= 358; j += n(29, 48)) {
            tree(n(11, 33), j, pick(['pine', 'oak']), pick([0, 0, 1, 3]));
            bush(n(37, 53), j + n(3, 18));
            if (j < 202) tree(n(642, 658), j, 'oak', 0);
        }
        tree(60, 125, 'oak', 3);
        tree(38, 171, 'pine');
        for (let [x, y] of [
            [48, 188],
            [55, 193],
            [66, 176],
            [45, 306],
            [58, 334],
            [284, 121],
            [371, 114],
            [393, 140],
            [385, 149],
            [550, 174],
            [581, 165],
            [563, 153],
            [279, 154],
            [558, 239],
            [580, 293],
            [569, 305],
            [97, 236],
        ])
            bush(x, y, pick([0, 0, 1, 3]));
        for (let [x, y] of [
            [52, 200],
            [57, 211],
            [45, 252],
            [91, 202],
            [264, 179],
            [369, 131],
            [277, 146],
            [549, 168],
            [575, 174],
            [384, 150],
            [209, 237],
            [523, 237],
            [401, 301],
            [569, 308],
        ])
            rock(x, y, n(4, 9));
        for (let x = 20; x < 660; x += 26) {
            if (x < 308 || x > 371) bush(x, n(345, 379), pick([0, 1, 0, 3]));
        }
        for (let x = -10; x < 680; x += n(24, 38))
            if (x < 272 || x > 365) tree(x, n(394, 419), pick(['oak', 'pine']), pick([0, 0, 1, 3]));
        tree(62, 280, 'oak', 0);
        tree(388, 105, 'pine', 0);
        tree(291, 111, 'oak', 3);
        tree(577, 127, 'pine', 0);
        for (let [x, y] of [
            [280, 172],
            [367, 167],
            [542, 185],
            [558, 190],
            [396, 177],
            [262, 196],
            [261, 108],
            [268, 119],
            [354, 321],
            [566, 253],
            [293, 99],
            [408, 312],
            [60, 208],
            [70, 194],
            [104, 226],
            [34, 282],
            [61, 281],
            [201, 236],
            [122, 313],
            [310, 310],
            [270, 302],
        ])
            flowers(x, y, n(4, 10));
    }
    function lamp(x, y) {
        ell(x + 3, y, 6, 2, shade);
        rect(x - 2, y - 22, 5, 23, '#442d33');
        rect(x - 1, y - 20, 3, 20, '#a5583c');
        rect(x - 1, y - 20, 1, 19, '#ec9b4e');
        rect(x - 4, y - 29, 9, 10, '#432635');
        rect(x - 5, y - 30, 11, 3, '#2d2937');
        rect(x - 3, y - 32, 7, 3, '#383346');
        rect(x - 2, y - 32, 5, 1, '#6a6771');
        rect(x - 3, y - 27, 7, 6, '#ed9238');
        rect(x - 2, y - 27, 5, 5, '#ffec8c');
        rect(x - 1, y - 27, 3, 5, '#fff8bc');
    }
    function mailbox(x, y) {
        ell(x + 5, y, 9, 2, shade);
        rect(x - 2, y - 18, 6, 19, '#4e3431');
        rect(x - 1, y - 17, 3, 17, '#c87946');
        rect(x - 7, y - 23, 17, 11, '#3e2b34');
        rect(x - 5, y - 25, 13, 3, '#3e2b34');
        rect(x - 6, y - 22, 15, 9, '#a53734');
        rect(x - 5, y - 24, 12, 4, '#e55240');
        rect(x - 3, y - 24, 9, 1, '#ff9861');
        rect(x - 6, y - 22, 7, 9, '#4e2834');
        rect(x - 5, y - 22, 5, 8, '#bd3b37');
        rect(x - 4, y - 20, 3, 1, '#fce385');
        rect(x + 3, y - 28, 2, 11, '#4a2d2b');
        rect(x + 4, y - 28, 6, 4, '#ffcd61');
        tuft(x + 4, y + 1);
    }
    function setup() {
        ground();
        paths();
        river();
        forest();
        bridge();
        fence(79, 255, 140);
        fence(79, 314, 140);
        bush(86, 259, 1);
        bush(81, 305);
        flowers(200, 318, 7);
        flowers(78, 297, 7);
        rock(88, 276, 6);
        rock(212, 300, 4);
        fence(397, 325, 174);
        fence(235, 325, 62);
        mailbox(516, 185);
        for (let [x, y] of [
            [250, 314],
            [387, 323],
            [471, 332],
            [554, 329],
            [249, 239],
            [243, 275],
            [365, 236],
            [310, 239],
        ])
            flowers(x, y, n(4, 8));
        for (let [x, y] of [
            [260, 328],
            [402, 332],
            [565, 342],
        ])
            bush(x, y);
        for (let i = 0; i < 17; i++) {
            let a = (i * PI) / 8;
            if (S(a) > 0.6) continue;
            rock(331 + R(13 * C(a)), 247 + R(7 * S(a)), n(3, 5));
        }
        flowers(330, 247, 11, 11);
        flowers(335, 253, 8);
        lamp(299, 329);
        lamp(382, 329);
        lamp(269, 193);
        lamp(430, 186);
        // Grounding shadows behind both buildings, cast towards the lower right.
        for (let i = 0; i < 102; i++) rect(81 + i * 0.16, 101 + i, 173, 1, '#1a39415e');
        rect(76, 192, 174, 6, shade);
        for (let i = 0; i < 71; i++) rect(401 + i * 0.25, 87 + i, 151, 1, '#1c374475');
        rect(403, 148, 151, 6, shade);
        ell(332, 164, 42, 7, shade);
    }
    setup();
    // Continue into Vik on displays wider than the playable field.
    bridge(636, 640 + X - 636);
    function draw(c, t) {
        c.drawImage(canvas, -X, -Y);
        for (let i = 0; i < 36; i++) {
            let y = ((R(t * 9) + i * 17) % 450) - 36;
            if (y > 180 && y < 226) continue;
            let x = stream(y) + R(S(i * 11) * 11),
                l = R(5 * S(t * 2 + i * 11));
            if (l > 0) {
                c.fillStyle = '#bcffff';
                c.fillRect(x, y, l, 1);
            }
        }
    }
    window.Land = { draw };
})();
