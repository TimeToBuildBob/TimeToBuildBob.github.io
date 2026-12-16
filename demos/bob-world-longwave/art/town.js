// Vik. Stone quays, tidal harbour and a stranded train on the north line.
// Only the moving machinery, water glints and restored lights run every frame.
(() => {
    'use strict';
    const sites = {
        exchange: { at: [206, 197], pin: [206, 145], hit: [138, 40, 274, 183], face: 'up' },
        rail: { at: [475, 188], edge: [475, 216], pin: [475, 108], hit: [359, 95, 611, 192], face: 'up' },
        harbor: { at: [533, 247], edge: [373, 285], pin: [580, 245], hit: [406, 227, 625, 331], face: 'up' },
    };
    const plaza = [
        [8, 199, 112, 213],
        [86, 180, 326, 244],
        [137, 188, 295, 256],
        [295, 180, 375, 236],
        [348, 201, 620, 227],
        [273, 226, 392, 300],
        [301, 256, 381, 315],
    ];
    const blocks = [
        [138, 160, 274, 188],
        [102, 171, 126, 185],
        [335, 150, 364, 203],
        [307, 179, 325, 193],
        [117, 239, 166, 264],
        [265, 276, 311, 310],
        [85, 169, 101, 186],
        [281, 170, 299, 184],
    ];
    function can(x, y, body) {
        if (body === 'drone') return x >= 8 && x <= 624 && y >= 55 && y <= 332;
        if (body === 'dog' && x >= 466 && x <= 484 && y >= 188 && y <= 206) return true;
        const inside = ([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b;
        return plaza.some(inside) && !blocks.some(inside);
    }

    const { round: R, cos, sin, PI } = Math;
    const ink = '#18233b',
        dark = '#253556',
        steel = '#3b5774',
        blue = '#5f8299',
        mist = '#9ab4c1',
        ivory = '#fff4cc',
        white = '#e1e4d7',
        sand = '#c6c5b6',
        gold = '#ffc75f',
        lemon = '#ffec8c',
        rust = '#843e3c',
        red = '#bf5136',
        copper = '#ed713d',
        peach = '#ffa158',
        sea = '#1d6274',
        teal = '#288c93',
        jade = '#4db5aa',
        cyan = '#38f5e1',
        ice = '#ccfff2';
    let seed, c, base;
    function roll(n) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        return (((seed >>> 0) / 4294967296) * n) | 0;
    }
    const pick = (arr) => arr[roll(arr.length)];
    function r(x, y, w, h, k) {
        c.fillStyle = k;
        c.fillRect(R(x), R(y), R(w), R(h));
    }
    function box(x, y, w, h, k, border = ink) {
        r(x, y, w, h, border);
        r(x + 1, y + 1, w - 2, h - 2, k);
    }
    function oval(x, y, w, h, k) {
        for (let i = -h; i <= h; i++) {
            const l = R(w * Math.sqrt(1 - (i * i) / (h + 0.26) ** 2));
            r(x - l, y + i, 2 * l + 1, 1, k);
        }
    }
    function line(x, y, a, b, k, n = 1, m = n) {
        const d = Math.max(1, Math.abs(a - x), Math.abs(b - y));
        for (let i = 0; i <= d; i++) r(x + ((a - x) * i) / d, y + ((b - y) * i) / d, n, m, k);
    }
    function cable(x, y, end, v, bow, k) {
        for (let i = x; i <= end; i++) {
            const f = (i - x) / (end - x);
            r(i, y + (v - y) * f + 4 * bow * f * (1 - f), 1, 1, k);
        }
    }
    // Scanline polygons keep the slant of the painted metal bevels crisp.
    function poly(k, ...p) {
        let min = 999,
            max = -999;
        for (let i = 1; i < p.length; i += 2) {
            min = Math.min(p[i], min);
            max = Math.max(p[i], max);
        }
        for (let y = min; y < max; y++) {
            const hits = [];
            for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) {
                if (y < p[a + 1] !== y < p[b + 1])
                    hits.push(R(p[a] + ((p[b] - p[a]) * (y - p[a + 1])) / (p[b + 1] - p[a + 1])));
            }
            hits.sort((a, b) => a - b);
            for (let j = 0; j < hits.length; j += 2) r(hits[j], y, hits[j + 1] - hits[j], 1, k);
        }
    }
    function ramp(y, h, stops) {
        const g = c.createLinearGradient(0, y, 0, y + h);
        stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
        return g;
    }
    function lettering(x, y, name, k, s = 1) {
        const font = {
            V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
            I: ['111', '010', '010', '010', '010', '010', '111'],
            K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
            0: ['0110', '1001', '1001', '1001', '1001', '1001', '0110'],
            1: ['010', '110', '010', '010', '010', '010', '111'],
            7: ['1111', '0001', '0010', '0010', '0100', '0100', '0100'],
        };
        for (const letter of name) {
            font[letter].forEach((row, j) => {
                for (let i = 0; i < row.length; i++) if (row[i] === '1') r(x + i * s, y + j * s, s, s, k);
            });
            x += (font[letter][0].length + 1) * s;
        }
    }

    function fjord() {
        // Sky through low sea mist. Stepped clouds and a pale solar disc.
        r(-224, -168, 1088, 285, ramp(-60, 160, ['#3d8fc2', '#75c8e3', '#ffd29b', '#fff5c3']));
        oval(324, 36, 21, 21, '#fffbc546');
        oval(324, 36, 15, 15, '#fff9ce');
        for (let i = 0; i < 75; i++) {
            const x = roll(1088) - 224,
                y = roll(220) - 144,
                l = roll(60) + 12;
            const k = y < 30 ? '#fff5cd9e' : '#fffee6b5';
            r(x, y, l, 2, k);
            for (let j = 0; j < 4; j++) oval(x + roll(l), y - 1, roll(13) + 5, roll(6) + 1, k);
            r(x - 6, y + 4, l / 2, 1, k);
            r(x + roll(l), y + 7, roll(l), 1, '#ffeece93');
        }
        let hill = 70;
        for (let z = 0; z < 2; z++) {
            for (let x = -224; x < 864; x++) {
                const y = 70 + z * 13 + 7 * sin(x / 44 + z) + 4 * sin(x / 14 - z) + roll(3);
                hill = 0.8 * hill + 0.2 * y;
                r(x, hill, 1, 118 - hill, z ? '#a1aeb6' : '#c3c0bd');
            }
        }
        // Distant housing, near industrial blocks, and the spires on the headland.
        function block(x, y, w, z) {
            const light = ['#d9d3c5', '#acbbbf', '#879fb0'][z],
                shadow = ['#acb8c2', '#819ead', '#5f7c96'][z];
            r(x, y, w, 109 - y, shadow);
            const fw = w - 2 - roll(w / 2);
            r(x, y + 1, fw, 107 - y, light);
            r(x + 2, y - 2, roll(fw) + 2, 2, shadow);
            r(x, y, fw, 1, z === 2 ? '#dee1d5' : '#ece5cc');
            if (roll(2)) r(x + w - 4, y - 8, 1, 10, shadow);
            if (roll(3) === 0) r(x + 1, y + 3, 2, 100 - y, shadow);
            else
                for (let j = y + 3; j < 105; j += 4)
                    for (let i = 1; i < fw - 2; i += 4) if (roll(4)) r(i + x, j, 2, 2, roll(9) ? shadow : ivory);
            if (roll(3) === 0) for (let j = y + 4; j < 103; j += 6) r(x + fw, j, w - fw, 2, '#44567271');
        }
        for (let z = 0; z < 3; z++)
            for (let x = -220; x <= 864;) {
                const w = roll(z * 4 + 10) + 7;
                const f = (1 + sin(x / 36 + 0.2) + 0.4 * sin(x / 15)) * 0.5;
                block(x, 89 + z * 3 - roll(16) - R(f * (3 - z) * 10), w, z);
                x += w - roll(4);
            }
        for (let [x, y, w] of [
            [64, 57, 15],
            [87, 29, 25],
            [119, 53, 22],
            [380, 42, 26],
            [411, 17, 19],
            [434, 42, 19],
            [652, 26, 34],
        ]) {
            block(x, y, w, 2);
            poly('#55728e', x, y + 3, x + w - 6, y - 9, x + w, y + 3);
            r(x + w - 6, y - 17, 1, 20, '#52708c');
            r(x + w - 6, y - 17, 1, 2, peach);
            r(x + 1, y + 3, 2, 101 - y, '#dedac7');
            r(x + 4, y + 3, 4, 101 - y, '#57758c');
            for (let j = 4; j < 101 - y; j += 5) r(x + 5, y + j, 2, 2, '#91c7c7');
            if (w > 20) {
                r(x + 8, y + 5, 10, 96 - y, '#6b8ca3');
                for (let j = 0; j < 2; j++) r(x + 10 + 4 * j, y + 6, 2, 91 - y, '#b3c2c2');
            }
        }
        for (let j = 0; j < 2; j++) {
            const x = 342 + j * 46;
            block(x, 62, 12, 2);
            poly('#4f7186', x - 1, 63, x + 6, 31 + j * 4, x + 13, 63);
            line(x + 6, 36, x + 6, 26 + j * 4, '#607e9a');
            r(x + 1, 63, 8, 2, ivory);
            r(x + 2, 66, 2, 7, '#466682');
            r(x + 6, 66, 2, 7, '#466682');
        }
        for (let x = -220; x < 865; x += 9) {
            const y = 89 + roll(8);
            r(x, y, 12, 108 - y, '#496988');
            r(x + 2, y - 2, 5, 4, '#4e6f8b');
            r(x, y, 7, 1, mist);
            r(x + 1, y + 2, 5, 7, '#65879c');
            r(x + 1, y + 3, 4, 1, '#ebc483');
        }
        r(-224, 105, 1088, 4, '#4d6980');
        r(-224, 104, 1088, 1, '#97a3a2');
        r(-224, 0, 1088, 109, ramp(8, 101, ['#ffc98a00', '#ffecc700', '#ffce9627']));
        // The entire lower half is ocean under the piers.
        r(-224, 109, 1088, 419, ramp(109, 285, ['#6bb8bf', '#2389a0', '#1b7f95', '#236b8d', '#1b5276']));
        for (let x = -224; x < 864; x += 8) {
            const h = 12 + roll(28);
            const k = pick(['#517f9c50', '#305f8660', '#ffe0ac76', '#275c8143']);
            for (let i = 0; i < h; i += 1 + roll(3)) r(x + roll(8), 109 + i, 1 + roll(10), 1 + roll(2), k);
        }
        for (let i = 0; i < 9300; i++) {
            const x = roll(1088) - 224,
                y = 109 + roll(419);
            const k = pick(['#12558656', '#71dad465', '#b0e5c750', '#78ced24c', '#0f436f59']);
            const n = 2 + roll(y < 160 ? 9 : 17);
            r(x, y, n, 1, k);
            if (y > 240 && roll(4) === 1) r(x + 3, y + 1, n - 1, 1, k);
        }
        for (let y = 109; y < 203; y += 2) r(309 + roll(36), y, roll(23) + 2, 1, '#ffecb685');
    }

    function viaduct() {
        // Cross-fjord suspension spans over the distant passenger line.
        for (let x = -206; x < 880; x += 169) {
            r(x + 2, 112, 10, 5, '#235b7380');
            r(x + 2, 96, 7, 18, '#325473');
            r(x + 3, 97, 2, 15, '#92a9ad');
            r(x + 2, 47, 3, 44, '#4e6790');
            r(x + 2, 47, 1, 37, '#e7daba');
            r(x + 9, 47, 3, 44, '#3f5e82');
            r(x + 9, 47, 1, 37, '#b3c2bb');
            for (let y = 50; y < 86; y += 17) r(x + 4, y, 6, 2, '#465d80');
            cable(x + 4, 50, x + 173, 50, 32, '#506c8b');
            cable(x + 11, 54, x + 180, 54, 30, '#597392');
            for (let j = 0; j < 169; j += 7) {
                const f = j / 169,
                    y = R(50 + 128 * f * (1 - f));
                r(x + 4 + j, y, 1, 90 - y, '#4e6e8f');
            }
            r(x + 2, 45, 2, 2, peach);
            r(x + 9, 45, 2, 2, peach);
        }
        r(-224, 91, 1088, 6, '#355676');
        r(-224, 91, 1088, 1, '#ebc998');
        r(-224, 95, 1088, 1, '#7992a2');
        for (let x = -225; x < 865; x += 8) r(x, 92, 4, 1, '#738e99');
    }

    function mooring(x, y) {
        oval(x + 2, y, 6, 2, '#19284090');
        box(x - 3, y - 9, 7, 10, rust);
        box(x - 4, y - 10, 9, 5, copper);
        r(x - 3, y - 9, 6, 1, gold);
        r(x - 2, y - 5, 2, 4, peach);
    }
    function rail(x, y, w) {
        r(x, y - 12, w, 2, dark);
        r(x, y - 13, w, 1, sand);
        r(x, y - 7, w, 1, dark);
        for (let i = 0; i < w; i += 15) {
            r(x + i, y - 13, 2, 14, ink);
            r(x + i, y - 12, 1, 10, blue);
            r(x + i - 1, y - 1, 4, 2, dark);
        }
    }
    function terrace(x, y, w, h, wood = false) {
        const edge = y + h;
        for (let j = 0; j < 39; j++) {
            const l = roll(13) - 3;
            r(x + l, edge + 14 + j, w + 9 - roll(24), 1, j < 11 ? '#153d61a6' : '#14456375');
            r(x + roll(w), edge + 14 + j, roll(13), 1, '#b7bda859');
        }
        box(x, edge, w, 22, steel);
        r(x + 1, edge + 1, w - 2, 7, dark);
        r(x + 1, edge + 12, w - 2, 8, '#274263');
        for (let i = x + 1; i < x + w - 5; i += 18) {
            box(i, edge + 6, 5, 16, dark);
            r(i + 1, edge + 7, 1, 13, blue);
            if (i % 3 === 0) r(i + 6, edge + 9, 5, 1, ink);
        }
        for (let i = x + 3; i < x + w - 20; i += 35) {
            oval(i + 5, edge + 12, 5, 6, ink);
            oval(i + 5, edge + 12, 4, 5, dark);
            oval(i + 5, edge + 12, 2, 3, ink);
            r(i + 2, edge + 8, 4, 1, blue);
            line(i + 1, edge + 3, i + 4, edge + 10, ink);
        }
        r(x + 1, edge + 19, w - 2, 1, '#438794');
        r(x, edge + 21, w, 1, ink);
        r(x + 1, edge + 23, w - 2, 1, '#6dddd1');
        box(x, y, w, h + 4, wood ? '#855442' : '#758298');
        const step = wood ? 5 : 12;
        for (let j = 0; j < h; j += step) {
            const s = wood ? 61 : 24;
            for (let i = -(j % 24 ? 11 : 1); i < w - 2; i += s) {
                const start = Math.max(2, i),
                    len = Math.min(w - 2, i + s - 1) - start;
                if (len < 2) continue;
                const k = wood
                    ? pick(['#c48754', '#b87851', '#b57a53', '#c88859'])
                    : pick(['#a5a9ae', '#b4b6b2', '#aaadb0', '#acb4b3', '#a0abb3']);
                r(x + start, y + j + 1, len, Math.min(step - 1, h - j), k);
                if (len > 6) {
                    r(x + start, y + j + 1, len, 1, wood ? '#e1a966' : '#c6c7bd');
                    r(x + start + 1, y + j + 2, 1, 1, '#4046686a');
                    if (roll(2)) r(x + start + roll(len - 5), y + j + 3, 4, 1, '#53537a32');
                    if (roll(4) === 0) r(x + start + 1, y + j + 4, 2, 1, '#4e4f7754');
                }
            }
        }
        r(x + 1, edge, w - 2, 1, ivory);
        r(x + 1, edge + 1, w - 2, 2, sand);
        for (let i = x + 2; i < x + w - 4; i += 12) r(i, edge + 1, 1, 2, blue);
    }
    function deck() {
        terrace(404, 150, 464, 80);
        terrace(79, 170, 338, 84);
        terrace(265, 239, 139, 82, true);
        // level connection between stone quay and wooden pier
        for (let k = 0; k < 4; k++) {
            r(285, 239 + k * 4, 111, 3, blue);
            r(285, 239 + k * 4, 111, 1, white);
            r(285, 239 + k * 4 + 1, 111, 1, sand);
            r(285, 239 + k * 4 + 3, 111, 1, steel);
        }
        r(404, 207, 18, 18, '#abb2b2');
        r(404, 217, 18, 1, '#c7c4c0');
        r(404, 216, 18, 1, '#79849a');
        r(423, 223, 445, 2, gold);
        for (let i = 426; i < 862; i += 32) r(i, 220, 17, 1, '#ebd693');
        for (let i = 102; i < 246; i += 32) r(i, 236, 16, 2, '#f1d38f');
        for (let y = 177; y < 249; y += 8) r(83, y, 2, 4, steel);
        rail(84, 176, 64);
        rail(266, 175, 84);
        for (let x = 452; x < 864; x += 42) mooring(x, 232);
        for (let [x, y] of [
            [92, 252],
            [259, 251],
            [322, 321],
            [394, 319],
            [395, 279],
        ])
            mooring(x, y);
        for (let x = 269; x <= 393; x += 127) r(x, 251, 2, 65, '#53404d');
        for (let y = 255; y <= 314; y += 8) r(397, y, 3, 5, gold);
        // Wood bridge to the west bank.
        terrace(-224, 189, 310, 33, true);
        r(-224, 189, 312, 34, '#835045');
        for (let x = -225; x < 86; x += 6) {
            r(x + 1, 190, 5, 32, pick(['#b87547', '#ce8952', '#b57248']));
            r(x + 1, 190, 1, 32, '#e5a56a');
            r(x + 2, 193 + roll(17), 1, 3 + roll(5), '#985039');
            r(x + 3, 216, 1, 1, '#623532');
        }
        for (let y of [195, 226]) {
            for (let j = 0; j < 2; j++) {
                box(-226, y - 13 + 6 * j, 312, 5, '#aa6543', '#442d34');
                r(-226, y - 12 + 6 * j, 310, 1, '#f3af66');
            }
            for (let i = -222; i <= 84; i += 20) {
                box(i - 2, y - 16, 6, 16, '#91543b', '#492e31');
                r(i - 1, y - 15, 2, 14, '#dc8b4e');
                r(i - 1, y - 15, 4, 2, '#ffcb71');
            }
        }
        r(86, 191, 2, 31, sand);
        r(88, 191, 2, 31, steel);
        // Painted orange queue line and footpath markings.
        for (let i = 0; i < 4; i++) r(193 + i * 7, 218, 4, 11, '#d7d4be');
        for (let i = 0; i < 4; i++) r(352 + i * 7, 261, 4, 8, '#f7be71');
        for (let x = 111; x < 310; x += 151) {
            box(x, 220, 17, 8, blue, dark);
            for (let j = 0; j < 7; j++) r(x + 2 + j * 2, 221, 1, 6, dark);
        }
    }
    function conduit(path, t, active, layer) {
        const k = active ? jade : steel;
        let n = 0;
        for (let i = 1; i < path.length; i++) {
            const [x, y] = path[i - 1],
                [u, v] = path[i];
            const d = Math.max(Math.abs(x - u), Math.abs(y - v));
            for (let j = 0; j < d; j++, n++) {
                const px = R(x + ((u - x) * j) / d),
                    py = R(y + ((v - y) * j) / d);
                if (layer === 0) {
                    r(px - 3, py - 2, 7, 7, '#465572');
                    r(px - 2, py - 2, 5, 5, ink);
                } else if (layer === 1) {
                    r(px - 1, py - 1, 3, 3, k);
                    r(px, py, 1, 1, active ? cyan : dark);
                } else if (active) {
                    const f = (Math.floor(t * 40) + 1440 - n) % 67;
                    if (f < 10) r(px - 1, py - 1, 3, 3, f < 4 ? ice : cyan);
                }
            }
        }
    }
    const wires = [
        [
            'exchange',
            [
                [84, 205],
                [170, 205],
                [183, 218],
                [203, 218],
                [206, 215],
                [206, 178],
            ],
        ],
        [
            'rail',
            [
                [206, 215],
                [219, 202],
                [278, 202],
                [294, 218],
                [470, 218],
                [475, 213],
                [475, 179],
            ],
        ],
        [
            'harbor',
            [
                [326, 218],
                [326, 277],
                [341, 292],
                [402, 292],
            ],
        ],
    ];
    function cableBed() {
        for (let [, path] of wires) conduit(path, 0, false, 0);
        for (let [, path] of wires) conduit(path, 0, false, 1);
        for (let [x, y] of [
            [206, 215],
            [326, 218],
        ]) {
            box(x - 6, y - 5, 13, 11, steel);
            box(x - 4, y - 4, 9, 8, dark);
            r(x - 2, y - 2, 5, 3, copper);
        }
    }
    function vent(x, y, w, h) {
        box(x, y, w, h, steel);
        for (let i = 2; i < h; i += 3) r(x + 1, y + i, w - 2, 1, dark);
    }
    function rib(x, y, h) {
        box(x, y, 9, h, steel);
        r(x + 1, y + 1, 5, h - 2, sand);
        r(x + 1, y + 1, 1, h - 2, ivory);
        r(x - 1, y + h - 6, 11, 5, dark);
        r(x, y + h - 5, 8, 2, blue);
    }
    function exchange() {
        for (let i = 0; i < 18; i++) r(145 + i, 172 + i, 132, 1, '#21324c80');
        box(138, 138, 137, 45, dark);
        // Two copper-winged halls, each framing a bank of switchgear.
        for (let x of [138, 224]) {
            box(x, 129, 51, 9, rust);
            r(x + 1, 130, 49, 4, copper);
            r(x + 1, 130, 49, 1, peach);
            for (let i = 0; i < 6; i++) r(x + i * 7 + 4, 130, 1, 6, red);
            box(x, 137, 51, 43, steel);
            for (let y of [146, 158]) {
                for (let j = 0; j < 7; j++) {
                    box(x + 3 + j * 6, y, 6, 10, sea);
                    r(x + 4 + j * 6, y + 1, 3, 2, teal);
                }
            }
            box(x - 1, 138, 53, 6, sand);
            r(x, 139, 51, 1, ivory);
            for (let j = 0; j < 5; j++) r(x + j * 9 + 4, 146, 1, 21, dark);
            rib(x + 2, 138, 43);
            rib(x + 39, 138, 43);
            r(x + 10, 170, 28, 5, sand);
            r(x + 10, 170, 28, 1, ivory);
            r(x + 13, 172, 3, 2, copper);
        }
        // Copper-clad middle drum with a tinted panoramic window.
        box(172, 88, 69, 94, ink);
        for (const [x, w, k] of [
            [173, 6, blue],
            [177, 8, sand],
            [181, 20, ivory],
            [199, 18, white],
            [214, 19, mist],
            [232, 7, steel],
        ])
            r(x, 89, w, 64, k);
        for (let x = 176; x <= 236; x += 8) r(x, 91, 1, 54, '#2c425837');
        box(179, 107, 55, 26, steel);
        r(180, 108, 53, 16, sea);
        r(183, 109, 27, 13, teal);
        poly(jade, 191, 109, 201, 109, 191, 122, 181, 122);
        poly(jade, 204, 109, 207, 109, 197, 122, 194, 122);
        for (let x = 181; x < 234; x += 6) r(x, 108, 1, 16, dark);
        for (let x = 185; x <= 227; x += 7) r(x, 126, 4, 2, ink);
        box(167, 133, 79, 6, steel);
        r(168, 134, 77, 2, blue);
        box(170, 139, 73, 9, rust);
        r(171, 140, 68, 4, copper);
        r(172, 140, 55, 2, peach);
        box(176, 147, 61, 36, steel);
        box(189, 149, 35, 34, dark);
        box(193, 152, 27, 27, ink);
        box(196, 156, 21, 19, sea, mist);
        r(198, 158, 17, 13, dark);
        for (let i = 0; i < 3; i++) r(200, 160 + i * 4, 11 + i * 2, 2, i === 0 ? red : steel);
        for (let x of [178, 226]) rib(x, 147, 35);
        for (let i = 0; i < 4; i++) {
            const l = 183 - i * 2;
            r(l, 177 + i * 3, 47 + i * 4, 3, dark);
            r(l + 1, 177 + i * 3, 45 + i * 4, 1, mist);
            r(l + 1, 178 + i * 3, 45 + i * 4, 1, steel);
        }
        box(165, 119, 10, 58, ink);
        box(238, 119, 10, 58, ink);
        vent(166, 127, 7, 48);
        vent(240, 127, 7, 48);
        // Phase antenna towers on either side of the crown.
        for (let [x, y] of [
            [151, 71],
            [258, 61],
        ]) {
            box(x, y, 4, 130 - y, blue);
            r(x + 1, y - 12, 1, 13, dark);
            r(x, y - 14, 3, 3, red);
            box(x - 2, y + 22, 8, 32, sand);
            r(x - 1, y + 23, 2, 30, ivory);
            box(x - 3, 117, 10, 13, steel);
            r(x - 1, 120, 6, 2, gold);
            for (let j = 0; j < 3; j++) r(x - 2, y + 3 + j * 6, 7, 2, dark);
        }
        cable(155, 96, 179, 73, 12, dark);
        cable(239, 82, 261, 90, 8, dark);
        // Circular microwave aperture and concentric segmented copper rings.
        box(202, 14, 9, 48, steel);
        r(205, 2, 2, 16, dark);
        r(204, 3, 4, 4, copper);
        box(199, 23, 15, 28, copper);
        r(200, 24, 5, 21, peach);
        r(202, 25, 1, 18, ivory);
        for (let j = 0; j < 3; j++) r(197, 23 + j * 7, 19, 2, dark);
        const ring = (radius, color) => oval(206, 73, radius, radius, color);
        for (let y of [80, 77, 73]) {
            oval(206, y, 41, 40, ink);
            oval(206, y, 40, 39, steel);
        }
        ring(39, white);
        ring(37, sand);
        ring(35, dark);
        ring(33, copper);
        ring(30, rust);
        ring(28, ink);
        ring(26, sea);
        ring(22, dark);
        ring(20, ink);
        ring(19, steel);
        ring(17, dark);
        ring(12, sea);
        ring(10, ink);
        for (let j = 0; j < 32; j++) {
            const ca = cos((j * PI) / 16),
                sa = sin((j * PI) / 16);
            const spoke = (a, b, k, m) => line(206 + ca * a, 73 + sa * a, 206 + ca * b, 73 + sa * b, k, m);
            spoke(23, 26, dark, 1);
            spoke(30, 33, rust, 1);
            if (j % 2 === 0) spoke(35, 38, blue, 1);
            if (j > 15 && j < 24) spoke(31, 32, peach, 1);
            if (j % 4 === 0) {
                spoke(29, 38, ink, 3);
                spoke(31, 38, blue, 2);
                spoke(13, 17, steel, 2);
            }
        }
        ring(8, steel);
        ring(6, red);
        ring(4, peach);
        ring(2, lemon);
        for (let x of [156, 241]) {
            poly(ink, x, 128, x, 99, x + 7, 85, x + 15, 85, x + 15, 132, x + 4, 132);
            poly(white, x + 1, 126, x + 1, 100, x + 8, 86, x + 13, 86, x + 13, 131, x + 5, 131);
            r(x + 9, 88, 4, 42, blue);
            r(x + 6, 91, 2, 23, copper);
            r(x + 4, 106, 5, 22, mist);
            r(x + 5, 108, 3, 13, dark);
            box(x + 1, 122, 12, 8, rust);
            r(x + 2, 123, 8, 3, copper);
        }
    }
    function switchLight(t, on) {
        if (!on) {
            r(201, 160, 11, 2, sin(t * 4) > 0 ? peach : rust);
            r(205, 4, 2, 2, sin(t * 4) > 0 ? lemon : red);
            return;
        }
        for (let j = 0; j < 16; j++) {
            const k = (j + Math.floor(t * 4)) % 16 < 4 ? ice : cyan;
            for (let i = 0; i < 8; i++) {
                const a = ((j + i / 9) * PI) / 8;
                r(205 + cos(a) * 25, 72 + sin(a) * 25, 2, 2, k);
            }
            if (j % 2 === 0) {
                const a = (j * PI) / 8 - t * 0.8;
                r(205 + cos(a) * 14, 72 + sin(a) * 14, 2, 2, cyan);
            }
        }
        oval(206, 73, 6, 6, jade);
        oval(206, 73, 5, 5, cyan);
        oval(205, 72, 3, 3, ice);
        for (let i = 0; i < 3; i++) r(200, 160 + i * 4, 11 + i * 2, 2, i === Math.floor(t * 5) % 3 ? ice : cyan);
        for (let j = 0; j < 4; j++)
            for (let y of [147, 159]) {
                r(150 + j * 6, y, 4, 7, j % 2 ? jade : gold);
                r(235 + j * 6, y, 4, 7, j % 3 ? jade : peach);
            }
        for (let x of [161, 246]) r(x, 108, 3, 12, cyan);
        for (let x of [151, 258]) r(x, x === 151 ? 57 : 47, 3, 3, sin(t * 5) > 0 ? ice : jade);
        r(204, 3, 4, 4, cyan);
    }
    function station() {
        for (let x = 360; x < 865; x += 106) {
            r(x, 73, 3, 111, dark);
            r(x + 1, 74, 1, 108, blue);
            r(x - 7, 75, 15, 3, dark);
            line(x, 91, x + 8, 78, steel);
            cable(x, 77, x + 106, 77, 8, dark);
            cable(x, 84, x + 106, 84, 5, steel);
        }
        // Curved terminal roof and glass ribs.
        poly(ink, 332, 135, 350, 112, 381, 99, 540, 99, 579, 111, 606, 134, 606, 177, 332, 177);
        poly(sea, 334, 136, 351, 113, 382, 101, 539, 101, 578, 112, 604, 135, 604, 176, 334, 176);
        poly(teal, 353, 115, 385, 102, 535, 102, 565, 115);
        poly(jade, 394, 103, 431, 103, 410, 124, 373, 124);
        for (let x = 370; x < 563; x += 16) {
            line(x, 106, x - 22, 140, steel, 4, 1);
            line(x, 106, x - 22, 140, mist);
        }
        for (let [x, y, a, b] of [
            [333, 134, 351, 110],
            [351, 110, 382, 98],
            [382, 98, 539, 98],
            [539, 98, 578, 110],
            [578, 110, 606, 134],
        ]) {
            line(x, y, a, b, ink, 3, 8);
            line(x + 1, y + 1, a + 1, b + 1, copper, 2, 5);
            line(x + 1, y + 1, a + 1, b + 1, gold, 2, 2);
        }
        box(333, 124, 530, 7, steel);
        r(335, 125, 527, 2, ivory);
        for (let x = 353; x < 861; x += 53) rib(x, 129, 48);
        box(332, 166, 534, 31, steel);
        for (let x = 334; x < 860; x += 43) {
            box(x, 172, 40, 17, dark);
            box(x, 174, 38, 7, ink);
            r(x + 4, 176, 3, 2, blue);
            r(x + 21, 176, 11, 2, steel);
            r(x, 190, 43, 3, blue);
        }
        r(332, 166, 531, 2, white);
        r(332, 184, 531, 2, mist);
        r(332, 191, 531, 2, ink);
        r(334, 196, 528, 5, '#18244770');
        for (let x = 339; x < 858; x += 39) {
            box(x, 183, 12, 16, steel);
            r(x + 2, 184, 6, 13, blue);
            r(x + 2, 184, 2, 14, mist);
            r(x + 3, 191, 7, 2, dark);
            r(x + 1, 197, 11, 2, ink);
        }
        // Low service hatch where Rover can get under the guideway.
        box(454, 169, 43, 29, ink);
        for (let x of [454, 489]) {
            box(x, 174, 8, 25, copper);
            for (let y = 175; y <= 192; y += 6) line(x + 1, y, x + 6, y + 3, dark, 1, 3);
        }
        r(455, 170, 41, 3, steel);
        r(457, 170, 37, 1, gold);
        r(465, 176, 21, 2, red);
        r(465, 181, 21, 2, rust);
        // Vertical VIK terminal sign.
        box(338, 114, 24, 80, dark);
        box(334, 111, 32, 31, ink);
        box(336, 113, 28, 27, sea);
        r(338, 115, 24, 2, peach);
        lettering(342, 122, 'VIK', ivory);
        box(339, 144, 22, 55, copper);
        r(340, 145, 5, 50, peach);
        r(356, 145, 4, 52, rust);
        box(342, 150, 15, 24, dark);
        for (let i = 0; i < 3; i++) {
            line(344, 156 + i * 6, 349, 153 + i * 6, white);
            line(349, 153 + i * 6, 354, 156 + i * 6, white);
        }
        box(335, 190, 30, 11, steel);
        r(336, 191, 27, 2, mist);
    }
    function train() {
        // Streamlined two-tone northbound set. The nose is an inclined glass canopy.
        poly(
            ink,
            376,
            159,
            382,
            148,
            407,
            131,
            423,
            126,
            579,
            126,
            583,
            132,
            583,
            165,
            577,
            172,
            388,
            172,
            377,
            167
        );
        poly(
            white,
            378,
            159,
            383,
            149,
            408,
            132,
            423,
            128,
            578,
            128,
            581,
            133,
            581,
            164,
            576,
            170,
            388,
            170,
            379,
            166
        );
        poly(sand, 380, 162, 578, 160, 579, 166, 576, 170, 388, 170);
        poly(ivory, 385, 151, 408, 132, 423, 128, 577, 128, 580, 131, 422, 132);
        poly(ink, 385, 149, 409, 133, 433, 133, 411, 150);
        poly(sea, 390, 147, 410, 134, 428, 134, 409, 148);
        poly(teal, 396, 145, 412, 135, 418, 135, 403, 147);
        line(409, 135, 416, 135, mist);
        r(415, 147, 163, 4, dark);
        poly(dark, 412, 151, 431, 135, 577, 135, 578, 151);
        for (let x = 432; x < 570; x += 18) {
            box(x, 136, 15, 14, sea);
            r(x + 1, 137, 13, 5, teal);
            r(x + 2, 137, 3, 3, jade);
            r(x + 2, 147, 11, 1, steel);
        }
        poly(copper, 380, 158, 407, 155, 416, 151, 580, 151, 580, 156, 417, 156, 401, 160, 379, 162);
        line(412, 157, 580, 157, red);
        r(392, 164, 189, 4, steel);
        r(402, 165, 178, 2, dark);
        box(384, 153, 13, 5, blue);
        for (let x of [445, 540]) {
            box(x, 134, 20, 34, blue);
            box(x + 1, 135, 18, 30, sand);
            box(x + 3, 136, 14, 14, teal);
            r(x + 9, 135, 2, 30, dark);
            r(x + 1, 152, 8, 4, copper);
            r(x + 11, 152, 8, 4, copper);
            r(x + 5, 158, 3, 2, dark);
            r(x + 12, 158, 3, 2, dark);
        }
        lettering(421, 156, '07', steel);
        for (let x = 583; x < 860; x += 118) {
            box(x, 131, 8, 35, steel);
            box(x + 7, 126, 111, 45, sand);
            r(x + 8, 128, 109, 32, white);
            r(x + 8, 128, 109, 2, ivory);
            box(x + 8, 135, 109, 16, dark);
            for (let i = 0; i < 6; i++) box(x + 11 + i * 17, 136, 15, 13, teal);
            r(x + 8, 151, 109, 5, copper);
            r(x + 8, 156, 109, 1, red);
            r(x + 8, 164, 109, 4, steel);
        }
    }
    function trainLight(t) {
        for (let x = 432; x < 620; x += 18) {
            if ((x >= 445 && x < 465) || (x >= 539 && x < 560) || x > 561) continue;
            r(x + 2, 139, 11, 9, gold);
            r(x + 2, 140, 9, 3, lemon);
            r(x + 4, 146, 3, 2, rust);
            r(x + 5, 144, 2, 2, rust);
        }
        r(385, 154, 11, 3, lemon);
        r(386, 154, 7, 2, ivory);
        for (let x of [445, 540]) {
            r(x + 4, 137, 5, 12, peach);
            r(x + 11, 137, 5, 12, peach);
            r(x + 2, 132, 16, 2, cyan);
        }
        for (let i = 0; i < 3; i++) {
            const k = i === 2 - (Math.floor(t * 4) % 3) ? ice : jade;
            line(344, 156 + i * 6, 349, 153 + i * 6, k, 1, 2);
            line(349, 153 + i * 6, 354, 156 + i * 6, k, 1, 2);
        }
        r(465, 176, 21, 2, cyan);
        r(465, 181, 21, 2, jade);
        for (let x = 379; x < 860; x += 8) r(x, 172, 5, 1, (x + R(t * 66)) % 100 < 23 ? ice : teal);
    }

    function ship() {
        // A broad cable-laying ship, stern to the quay.
        for (let j = 0; j < 21; j++) {
            const x = 427 + roll(21) + j;
            r(x, 323 + j, roll(33) + 119 - 2 * j, 1, '#12234498');
            r(x + roll(117), 323 + j, roll(31), 1, pick(['#e2774e78', '#3da5ac76', '#20274684']));
        }
        for (let i = 0; i < 7; i++) {
            r(437 + roll(128), 327 + roll(15), roll(42), 1, '#7bc7bd88');
        }
        cable(395, 274, 430, 285, 3, ink);
        cable(394, 311, 428, 292, 5, dark);
        // Aft fairlead, two reels of subsea cable and their deck gantry.
        box(415, 272, 46, 16, dark);
        box(419, 259, 7, 39, red);
        box(485, 259, 7, 39, red);
        box(418, 255, 74, 7, copper);
        r(419, 256, 65, 2, gold);
        for (let x of [448, 484]) {
            oval(x, 274, 18, 18, ink);
            oval(x, 274, 17, 17, red);
            oval(x, 274, 15, 15, peach);
            oval(x, 274, 13, 13, ink);
            for (let j = 12; j > 0; j -= 3) oval(x, 274, j, j, j % 2 ? dark : steel);
            oval(x, 274, 6, 6, copper);
            oval(x, 274, 3, 3, ink);
            for (let i = 0; i < 8; i++) {
                const ca = cos((i * PI) / 4),
                    sa = sin((i * PI) / 4);
                line(x + 6 * ca, 274 + 6 * sa, x + 14 * ca, 274 + 14 * sa, copper, 2);
            }
        }
        line(404, 292, 417, 276, ink, 5);
        line(405, 292, 417, 276, steel, 3);
        line(416, 276, 447, 262, ink, 3);
        line(416, 276, 447, 262, blue, 1);
        // Mast, aerials and cabin.
        for (let x of [511, 576]) {
            box(x, 239, 10, 39, rust);
            r(x + 1, 240, 6, 32, red);
            box(x - 1, 237, 12, 8, dark);
            r(x + 1, 247, 8, 4, ivory);
        }
        cable(468, 262, 533, 214, 11, dark);
        cable(533, 214, 585, 267, 7, ink);
        box(530, 208, 7, 54, steel);
        r(531, 209, 2, 52, white);
        box(518, 227, 31, 4, sand);
        box(523, 217, 21, 4, sand);
        for (let x of [518, 545]) r(x, 221, 2, 6, dark);
        r(532, 201, 2, 12, dark);
        r(531, 200, 4, 3, copper);
        for (let x of [522, 552]) {
            oval(x, 242, 6, 5, ink);
            oval(x, 242, 5, 4, sand);
            oval(x - 1, 240, 3, 2, ivory);
        }
        box(508, 258, 73, 31, sand);
        r(511, 265, 50, 20, white);
        box(520, 265, 15, 23, dark);
        r(522, 267, 11, 21, steel);
        r(523, 269, 9, 7, sea);
        r(523, 271, 6, 2, jade);
        for (let j = 0; j < 4; j++) box(540 + j * 9, 269, 6, 8, sea);
        poly(ink, 502, 246, 584, 246, 578, 265, 509, 265);
        poly(white, 504, 247, 582, 247, 577, 263, 510, 263);
        box(500, 245, 85, 5, copper);
        r(502, 246, 72, 1, peach);
        for (let i = 0; i < 8; i++) {
            box(510 + i * 8, 251, 8, 10, sea);
            r(511 + i * 8, 252, 4, 4, teal);
            r(511 + i * 8, 252, 2, 2, jade);
        }
        rail(420, 293, 179);
        poly(ink, 414, 286, 554, 286, 570, 278, 628, 278, 614, 303, 599, 323, 438, 323, 421, 309);
        poly(red, 416, 288, 555, 288, 571, 280, 625, 280, 612, 302, 598, 321, 439, 321, 422, 308);
        poly(copper, 418, 288, 555, 288, 571, 280, 605, 280, 588, 304, 423, 304);
        poly(rust, 427, 310, 606, 310, 598, 321, 439, 321);
        poly(dark, 429, 313, 603, 313, 597, 321, 439, 321);
        line(419, 291, 556, 291, ivory, 1, 2);
        line(556, 291, 572, 283, ivory, 2);
        r(571, 282, 50, 2, ivory);
        for (let x = 437; x < 546; x += 12) {
            oval(x, 298, 3, 3, ink);
            oval(x, 298, 2, 2, steel);
            r(x - 1, 297, 2, 1, mist);
        }
        lettering(575, 293, 'VIK', ivory);
        for (let x of [468, 537]) {
            line(x, 286, x + 5, 304, ink, 2);
            oval(x + 5, 305, 6, 7, ink);
            oval(x + 5, 305, 5, 6, dark);
            oval(x + 5, 305, 3, 4, ink);
            oval(x + 5, 305, 2, 3, red);
            r(x + 2, 300, 3, 1, steel);
        }
        line(429, 321, 598, 321, '#8de1d6');
        r(494, 326, 43, 1, '#abe4d5');
    }
    function shipLight(t) {
        for (let j = 0; j < 8; j++) {
            r(511 + j * 8, 252, 6, 8, gold);
            r(511 + j * 8, 252, 4, 4, ivory);
        }
        for (let i = 0; i < 4; i++) r(541 + i * 9, 270, 4, 6, lemon);
        for (let x = 437; x < 546; x += 12) oval(x, 298, 2, 2, gold);
        for (let i = 0; i < 2; i++) {
            const d = (i / 2 + t * 0.66) % 1;
            c.globalAlpha = 1 - d;
            for (let j = 0; j < 24; j++) {
                const a = (j - 12) / 12;
                r(533 + cos(a) * (8 + d * 22), 212 + sin(a) * (8 + d * 22), 2, 2, ice);
                r(533 - cos(a) * (8 + d * 22), 212 + sin(a) * (8 + d * 22), 2, 2, ice);
            }
        }
        c.globalAlpha = 1;
        r(531, 200, 4, 3, cyan);
        line(405, 292, 418, 277, cyan);
        line(418, 277, 447, 263, cyan);
        for (let i = 0; i < 7; i++) {
            const w = R(5 + 3 * sin(i + t * 2));
            r(516 + 8 * i + w, 324 + 4 * (i % 3), w, 1, '#f8cb7aaf');
        }
    }
    function container(x, y, k, m) {
        box(x, y, 58, 27, k);
        r(x + 1, y + 1, 56, 5, m);
        r(x + 2, y + 2, 42, 1, '#fffada85');
        r(x + 1, y + 5, 56, 2, ink);
        for (let i = 0; i < 12; i++) {
            r(x + 3 + i * 4, y + 9, 3, 15, '#152c4840');
            r(x + 3 + i * 4, y + 9, 1, 15, m);
        }
        r(x + 3, y + 22, 6, 2, sand);
        for (let i = 0; i < 2; i++) r(x + 49 + i * 4, y + 8, 2, 17, dark);
        r(x + 30, y + 14, 11, 6, m);
        r(x + 32, y + 16, 7, 1, ink);
    }
    function crane() {
        // Harbour gantry in the near foreground. Its triangular span frames the water.
        terrace(-224, 321, 353, 211);
        for (let y = 330; y <= 560; y += 26)
            for (let x = -232; x < 99; x += 59)
                if (x < 0 || y > 372) container(x, y, pick([red, steel, sea]), pick([blue, peach, teal]));
        r(5, 339, 110, 4, dark);
        r(5, 360, 110, 4, dark);
        for (let x = 14; x < 117; x += 10) {
            r(x, 338, 2, 6, steel);
            r(x, 359, 2, 6, steel);
        }
        line(32, 344, 61, 305, ink, 12);
        line(33, 344, 62, 307, rust, 9);
        line(37, 344, 62, 307, copper, 4);
        line(88, 344, 58, 306, ink, 12);
        line(88, 344, 58, 307, copper, 8);
        for (let x of [22, 82]) {
            box(x, 341, 26, 16, dark);
            r(x + 1, 342, 22, 6, steel);
            for (let j = 0; j < 2; j++) box(x + 2 + j * 13, 352, 9, 7, blue);
        }
        box(47, 297, 38, 21, rust);
        vent(50, 301, 13, 13);
        box(61, 294, 31, 25, copper);
        r(63, 296, 24, 3, peach);
        box(63, 299, 28, 12, sea);
        r(77, 300, 1, 10, dark);
        line(67, 307, 70, 301, teal, 4);
        line(81, 307, 84, 301, jade, 2);
        // Orange diagonal lattice boom
        line(47, 306, 164, 258, ink, 7);
        line(49, 307, 166, 259, peach, 3);
        line(44, 297, 161, 249, ink, 7);
        line(46, 298, 163, 250, copper, 3);
        for (let i = 0; i < 13; i++) {
            let x = 51 + i * 9,
                y = 298 - R((i * 48) / 13);
            line(x, y, x + 8, y + 5, ink, 3);
            line(x, y, x + 8, y + 5, copper);
        }
        line(35, 302, 63, 269, ink, 4);
        line(64, 269, 82, 289, ink, 4);
        line(65, 269, 82, 289, copper, 2);
        line(63, 269, 164, 249, dark);
        line(64, 273, 143, 258, dark);
        box(28, 289, 31, 21, copper);
        vent(31, 294, 23, 11);
        box(58, 267, 11, 7, rust);
        r(59, 268, 9, 2, peach);
        for (let x of [161, 166]) r(x, 259, 1, 40, dark);
        box(159, 248, 11, 14, red);
        r(160, 249, 8, 2, peach);
        oval(164, 255, 3, 3, ink);
        oval(164, 255, 1, 1, sand);
        line(163, 298, 139, 314, dark);
        line(165, 298, 189, 314, dark);
        box(159, 292, 11, 9, peach);
        r(163, 297, 3, 6, ink);
        container(135, 312, red, copper);
        for (let i = 0; i < 3; i++) r(159 + i * 3, 293, 2, 3, dark);
        // Cargo on the far edge outside a typical 16:9 viewport.
        terrace(670, 270, 240, 290);
        for (let y = 290; y < 564; y += 28)
            for (let x = 696; x < 865; x += 59) {
                const [k, m] = pick([
                    [red, copper],
                    [sea, teal],
                    [steel, blue],
                    [sea, teal],
                    [blue, mist],
                ]);
                container(x, y, k, m);
            }
        rail(679, 281, 184);
        for (let y = 296; y < 554; y += 40) mooring(678, y);
    }
    function lighthouse() {
        // Navigation beacon on the end of a little breakwater.
        for (let y = 156; y < 181; y += 1) r(-224 + roll(9), y, 285 + roll(12), 1, '#15547778');
        for (let i = 0; i < 25; i++) {
            const x = roll(78) - 18,
                y = 145 + roll(13),
                w = 6 + roll(9);
            oval(x, y, w, 7, dark);
            oval(x - 1, y - 2, w - 1, 5, steel);
            r(x - 3, y - 6, 5, 2, blue);
        }
        box(5, 143, 47, 10, steel);
        r(8, 144, 36, 3, sand);
        poly(ink, 15, 145, 21, 91, 36, 91, 43, 145);
        poly(white, 17, 144, 22, 91, 35, 91, 40, 144);
        poly(mist, 32, 144, 31, 96, 35, 96, 40, 144);
        poly(red, 20, 115, 22, 103, 36, 103, 38, 115);
        poly(rust, 32, 115, 32, 103, 36, 103, 38, 115);
        poly(copper, 20, 115, 22, 103, 26, 103, 25, 115);
        box(21, 131, 10, 14, rust);
        r(23, 133, 5, 10, red);
        box(26, 118, 5, 8, sea);
        box(16, 87, 25, 8, steel);
        box(19, 74, 19, 15, gold);
        r(21, 75, 10, 12, lemon);
        for (let x of [22, 28, 34]) r(x, 74, 2, 13, dark);
        poly(ink, 14, 76, 27, 65, 41, 76);
        poly(copper, 17, 74, 27, 67, 38, 74);
        r(27, 59, 2, 8, dark);
        r(27, 57, 2, 3, lemon);
        for (let i = 0; i < 4; i++) r(14 + i * 9, 85, 2, 5, ink);
        r(13, 83, 31, 2, ink);
        r(13, 89, 31, 2, ink);
        for (let i = 0; i < 17; i++)
            r(roll(30) + 5, 156 + roll(18), roll(8) + 2, 1, pick(['#ffd2888f', '#fb784d65']));
    }
    function crate(x, y) {
        r(x + 3, y + 2, 21, 18, '#15273f77');
        box(x, y, 19, 17, rust);
        box(x + 1, y + 1, 17, 4, peach);
        r(x + 1, y + 5, 17, 2, copper);
        for (let j = 0; j < 3; j++) r(x + 3, y + 8 + j * 3, 13, 2, copper);
        for (let j = 0; j < 2; j++) r(x + 4 + j * 9, y + 1, 2, 15, dark);
    }
    function planter(x, y) {
        oval(x + 3, y, 13, 4, '#1c323e55');
        box(x - 11, y - 8, 23, 9, steel);
        r(x - 10, y - 7, 17, 6, sand);
        r(x - 10, y - 7, 19, 1, ivory);
        r(x + 3, y - 6, 4, 4, copper);
        for (let j = 0; j < 13; j++) {
            const h = roll(9) + 6,
                s = x - 7 + roll(15);
            line(s, y - 9, s + roll(5) - 2, y - h - 5, roll(2) ? '#256358' : '#2e8264', 2);
            r(s, y - h - 4, 2, 3, pick(['#5da457', '#3a924f', '#a2c74d', '#89c550']));
            if (j % 2 === 0) r(s - 1, y - h - 5, 2, 2, j % 4 ? gold : peach);
        }
    }
    function streetLight(x, y) {
        r(x, y - 1, 14, 3, '#22223b50');
        box(x - 4, y - 8, 10, 9, blue);
        box(x - 2, y - 46, 6, 41, steel);
        r(x - 1, y - 45, 1, 38, sand);
        box(x - 4, y - 42, 10, 17, ink);
        r(x - 3, y - 41, 7, 15, sea);
        r(x - 2, y - 40, 4, 12, peach);
        box(x - 6, y - 48, 14, 7, steel);
        r(x - 5, y - 47, 10, 1, white);
        box(x - 4, y - 53, 10, 6, mist);
        r(x - 3, y - 52, 6, 2, white);
        r(x - 2, y - 13, 5, 2, copper);
    }
    function furniture() {
        planter(114, 184);
        planter(316, 185);
        streetLight(92, 185);
        streetLight(289, 180);
        streetLight(608, 200);
        crate(274, 285);
        crate(291, 288);
        crate(281, 272);
        crate(140, 238);
        crate(119, 242);
        // Coil of orange safety rope and mooring fittings.
        for (let i = 0; i < 3; i++) {
            oval(276, 317 - i * 3, 8, 4, ink);
            oval(276, 316 - i * 3, 7, 3, red);
            oval(276, 315 - i * 3, 6, 2, peach);
            oval(276, 315 - i * 3, 4, 1, dark);
        }
        line(275, 311, 285, 313, copper, 2);
        line(285, 313, 302, 308, copper, 2);
        for (let [x, y] of [
            [94, 236],
            [320, 270],
            [574, 219],
            [288, 198],
        ]) {
            box(x, y, 9, 4, blue);
            r(x + 1, y + 1, 7, 1, sand);
        }
        for (let x of [291, 426, 552, 586]) {
            const y = x === 291 ? 202 : 207;
            for (let j = 0; j < 2; j++) {
                line(x + j * 5, y, x + j * 5 + 3, y + 2, '#fff3c0', 2);
                line(x + j * 5 + 3, y + 2, x + j * 5, y + 4, '#fff3c0', 2);
            }
        }
        // Light and shadow on the bridge.
        for (let x = -208; x < 80; x += 24) {
            line(x, 193, x + 6, 200, '#482b4244', 3);
        }
    }

    function weathering() {
        // A little salt, paint wear and grazing light keep the enamel readable
        // next to the much more intricately tiled background.
        for (let x = 416; x < 575; x += 7) r(x, 162, 2, 1, blue);
        for (let x of [423, 472, 513, 564]) {
            r(x, 159, 5, 1, sand);
            r(x + 1, 158, 1, 1, dark);
        }
        for (let x = 403; x < 571; x += 44) {
            r(x, 170, 23, 1, dark);
            r(x + 4, 169, 11, 1, blue);
        }
        for (let j = 0; j < 90; j++) {
            const x = 437 + roll(142),
                y = 305 + roll(12);
            r(x, y, roll(3) + 1, 1, roll(2) ? '#2a223849' : '#ffb3674d');
        }
        for (let [x, y] of [
            [145, 128],
            [252, 128],
            [380, 162],
            [499, 282],
            [586, 280],
            [622, 284],
        ]) {
            box(x - 1, y - 1, 4, 4, dark);
            r(x, y, 1, 1, sand);
        }
        for (let j = 0; j < 26; j++) {
            const x = 316 + roll(62),
                y = 272 + roll(45);
            if ((y > 281 && y < 300) || x < 334) continue;
            r(x, y, 2, 1, '#fdc66566');
        }
        for (let x = 171; x < 243; x += 7) r(x, 113, 1, 3, '#ebcca969');
        // Tight highlights under canopy and on the riveted corners.
        for (let x = 388; x < 545; x += 14) {
            r(x, 99, 3, 1, gold);
            r(x + 2, 100, 1, 1, rust);
            line(x, 109, x + 5, 109, '#36597588');
        }
        for (let i = 0; i < 5; i++) {
            const y = 131 + i * 3;
            r(198, y, 15, 1, '#b45f3538');
        }
        // Curved underside of the terminal and cast shadows.
        poly('#19274447', 366, 186, 595, 186, 605, 196, 390, 203, 366, 199);
        for (let i = 0; i < 2; i++) {
            const x = 127 + i * 143;
            line(x, 191, x + 19, 191, '#2d486739', 2);
        }
        r(421, 285, 78, 2, '#17284181');
        r(509, 264, 71, 2, '#2139536f');
        for (let x = 336; x < 355; x += 3) r(x, 198, 2, 1, mist);
        for (let x of [113, 316]) r(x - 9, 171, 13, 1, '#c9dd857f');
        // Paint stencilled on the antenna and station supports.
        for (let x of [162, 240]) {
            r(x, 117, 6, 2, sand);
            r(x, 122, 6, 2, red);
            for (let i = 0; i < 3; i++) r(x + 1, 95 + i * 2, 3, 1, dark);
        }
        r(143, 171, 6, 1, steel);
        r(249, 171, 6, 1, steel);
        r(581, 300, 9, 1, peach);
    }

    // Distant facades regain a few squares of light when Vik reconnects.
    function restoredSkyline(t, dusk) {
        c.globalAlpha = dusk * 0.88;
        const glowTone = [gold, ivory, '#ffb567', '#9ae3e8'];
        for (let [x, y, w] of [
            [64, 57, 15],
            [87, 29, 25],
            [119, 53, 22],
            [380, 42, 26],
            [411, 17, 19],
            [434, 42, 19],
            [652, 26, 34],
        ]) {
            for (let i = 0; i < 14; i++) {
                const px = x + 2 + ((i * 3 + x) % ((w / 4) | 0)) * 3,
                    py = y + 4 + ((i * 19) % (81 - y));
                if (i % 5 === 0 && sin(t * 0.3 + i * x) < 0.2) continue;
                r(px, py, 2, 2, glowTone[i % 4]);
            }
        }
        for (let i = 0; i < 25; i++) {
            r(63 + ((i * 23) % 74), 90, 2, 1, gold);
            r(271 + ((i * 7) % 58), 90, 2, 1, gold);
            const x = (i % 2 ? 77 : 270) + ((i * 21) % 52);
            r(x + 2 * sin(t * 3 + i), 112 + i, 4, 1, glowTone[i % 4]);
        }
        c.globalAlpha = 1;
    }

    function motion(t, s) {
        // Water glints outside the playable terraces.
        for (let j = 0; j < 200; j++) {
            const x = ((j * 397) % 1088) - 224,
                y = ((j * 71) % 403) + 111,
                phase = t * 2 + j * 3.1;
            const onWater =
                (y > 355 && x > 135 && x < 660) ||
                (x > 198 && x < 260 && y > 282) ||
                (x > 408 && x < 652 && y > 345) ||
                (x > 76 && x < 136 && y > 111 && y < 171) ||
                (x > 267 && x < 330 && y > 111 && y < 164);
            if (onWater && sin(phase) > 0.26) {
                const w = 2 + R(6 * sin(phase));
                r(x + 7 * cos(phase), y, w, 1, sin(phase) > 0.87 ? '#fff5cd' : '#8bd8d4');
            }
        }
        // Distant white gulls sweep between the towers.
        for (let i = 0; i < 6; i++) {
            const x = R((t * 10 + (i < 3 ? 271 : 645) + i * 13) % 1088) - 224,
                y = R(30 + 18 * sin(i + t * 0.24) + i * 4),
                d = R(1.7 * sin(t * 4 + i));
            line(x - 4, y + d, x - 2, y - 1, '#fffcee');
            line(x - 2, y - 1, x, y, '#fffcee');
            line(x, y, x + 2, y - 1, '#fffcee');
            line(x + 2, y - 1, x + 4, y + d, '#fffcee');
        }
        // Swedish harbour ensign at the stern.
        r(421, 238, 2, 20, dark);
        for (let i = 0; i < 15; i++) {
            const y = R(240 + sin(t * 4 - i * 0.45) + i / 11);
            r(422 + i, y, 1, 8, i === 5 || i === 6 ? gold : sea);
            r(422 + i, y + 3, 1, 2, gold);
            r(422 + i, y, 1, 1, i === 5 || i === 6 ? lemon : blue);
        }
        if (s.links.includes('rail')) {
            // Once the point is live, trains on the far line start to move.
            const x = R(864 - ((t * 38) % 1260));
            for (let i = 0; i < 68; i++) {
                const v = x + i;
                if ((v < 44 && v > 12) || (v > 136 && v < 277) || v > 328) continue;
                r(v, 87 + (i < 4 ? 2 : 0), 1, i < 4 ? 2 : 4, ivory);
                if (i % 5 !== 0 && i > 4) r(v, 88, 1, 2, sea);
                if (i % 17 === 0) r(v, 87, 1, 4, steel);
                r(v, 90, 1, 1, copper);
            }
        }
    }

    function setup() {
        base =
            typeof OffscreenCanvas === 'function'
                ? new OffscreenCanvas(1088, 696)
                : document.createElement('canvas');
        base.width = 1088;
        base.height = 696;
        c = base.getContext('2d', { alpha: false });
        c.translate(224, 168);
        seed = 453299;
        fjord();
        viaduct();
        lighthouse();
        deck();
        cableBed();
        exchange();
        station();
        train();
        ship();
        crane();
        furniture();
        weathering();
    }
    function draw(ctx, t, s) {
        if (!base) setup();
        c = ctx;
        c.save();
        c.drawImage(base, -224, -168);
        motion(t, s);
        for (let [id, path] of wires)
            if (s.links.includes(id)) {
                conduit(path, t, true, 1);
                conduit(path, t, true, 2);
            }
        switchLight(t, s.links.includes('exchange'));
        if (s.links.includes('rail')) trainLight(t);
        if (s.links.includes('harbor')) shipLight(t);
        c.restore();
    }
    function lights(ctx, t, s, dusk = 1) {
        c = ctx;
        c.save();
        c.globalCompositeOperation = 'screen';
        function glow(x, y, radius, hue, intensity) {
            const g = c.createRadialGradient(x, y, 0, x, y, radius);
            g.addColorStop(0, hue);
            g.addColorStop(1, hue + '00');
            c.globalAlpha = intensity;
            r(x - radius, y - radius, 2 * radius, 2 * radius, g);
        }
        const on = s.links.includes('exchange');
        if (on && dusk > 0.18) restoredSkyline(t, dusk);
        const col = on ? '#2ef8ed' : '#ff7935';
        glow(206, 73, 44, col, 0.12 + dusk * 0.15);
        glow(206, 73, 14, col, 0.47 + 0.14 * sin(t * 3));
        glow(206, 161, 21, col, 0.14 + dusk * 0.26);
        for (let [x, y] of [
            [92, 151],
            [289, 146],
            [608, 166],
            [27, 81],
        ]) {
            glow(x, y, 39, '#ff9944', dusk * 0.59);
            glow(x, y, 12, '#ffc056', dusk * 0.75 + 0.06);
            glow(x, y + 38, 30, '#ffc769', dusk * 0.25);
        }
        if (s.links.includes('rail')) {
            glow(392, 155, 27, '#ffca73', dusk * 0.5 + 0.13);
            glow(475, 178, 25, '#4ef5ef', dusk * 0.43 + 0.14);
            for (let j = 0; j < 7; j++) glow(434 + j * 19, 143, 21, '#ffa653', dusk * 0.36);
        }
        if (s.links.includes('harbor')) {
            glow(533, 201, 30, '#27ffff', 0.39 + dusk * 0.24);
            glow(533, 201, 11, '#ccfff6', 0.3 + 0.16 * sin(t * 5));
            for (let j = 0; j < 4; j++) glow(519 + j * 16, 256, 26, '#ffad54', 0.1 + dusk * 0.49);
        }
        for (let [id, path] of wires)
            if (s.links.includes(id)) for (let [x, y] of path) glow(x, y, 13, '#3ef6ef', 0.19 + dusk * 0.27);
        c.restore();
    }
    window.Town = { sites, can, draw, lights };
})();
