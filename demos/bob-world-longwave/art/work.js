// Home machinery and the physical signal lines between it and the garage.
(() => {
    'use strict';
    const { sin, cos, round: R, PI } = Math;
    const ink = '#152038',
        dark = '#293455',
        blue = '#52769c',
        silver = '#a7c7da',
        white = '#fffae4',
        gold = '#ffac44',
        ice = '#6efffb';
    let c;
    function r(x, y, w, h, color) {
        c.fillStyle = color;
        c.fillRect(R(x), R(y), R(w), R(h));
    }
    function oval(x, y, w, h, color) {
        for (let j = -h; j <= h; j++) {
            let v = R(Math.sqrt(1 - (j / (h + 0.25)) ** 2) * w);
            r(x - v, y + j, 2 * v + 1, 1, color);
        }
    }
    function metal(x, y, w, h, coat = silver, light = white) {
        r(x, y, w, h, ink);
        r(x + 1, y + 1, w - 2, h - 2, blue);
        r(x + 1, y + 1, w - 3, h - 3, coat);
        r(x + 1, y + 1, w - 3, 1, light);
    }
    function glow(x, y, rad, color) {
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, color);
        g.addColorStop(1, color.slice(0, 7) + '00');
        r(x - rad, y - rad, rad * 2, rad * 2, g);
    }
    function path(pts) {
        let result = [];
        for (let i = 1; i < pts.length; i++) {
            const [x, y] = pts[i - 1],
                [a, b] = pts[i],
                d = Math.max(Math.abs(x - a), Math.abs(y - b));
            for (let j = 0; j < d; j++) result.push([R(x + ((a - x) * j) / d), R(y + ((b - y) * j) / d)]);
        }
        return result;
    }
    const wiring = [
        [
            'solar',
            path([
                [220, 285],
                [244, 285],
                [255, 274],
                [255, 248],
                [276, 227],
                [305, 227],
                [328, 204],
            ]),
        ],
        [
            'garden',
            path([
                [421, 284],
                [401, 284],
                [387, 270],
                [387, 242],
                [372, 227],
                [352, 227],
                [328, 203],
            ]),
        ],
        [
            'exchange',
            path([
                [328, 204],
                [353, 204],
                [366, 191],
                [418, 191],
                [430, 203],
                [462, 203],
                [471, 212],
                [546, 212],
                [554, 204],
                [864, 204],
            ]),
        ],
        [
            'hydro',
            path([
                [328, 204],
                [328, 223],
                [305, 246],
                [305, 272],
                [328, 295],
                [328, 329],
                [318, 339],
                [318, 354],
                [298, 374],
                [279, 450],
            ]),
        ],
        [
            'rack',
            path([
                [174, 176],
                [174, 192],
                [187, 205],
                [231, 205],
                [242, 194],
                [280, 194],
                [290, 204],
                [328, 204],
                [328, 158],
            ]),
        ],
    ];
    const cableLayers = new Map();
    function cable(t, s) {
        for (let [id, points] of wiring) {
            const on = id === 'rack' || s.links.includes(id);
            const key = id + on;
            if (!cableLayers.has(key)) {
                const ctx = c,
                    buf = document.createElement('canvas');
                buf.width = id === 'exchange' ? 864 : 640;
                buf.height = 462;
                c = buf.getContext('2d');
                for (let [size, color] of [
                    [5, '#18254877'],
                    [4, ink],
                    [2, on ? '#197695' : '#58657a'],
                    [1, on ? '#61e4df' : '#8c8a83'],
                ]) {
                    for (let [x, y] of points)
                        r(
                            x - Math.floor(size / 2),
                            y - (size === 5 ? 1 : Math.floor(size / 2)),
                            size,
                            size,
                            color
                        );
                }
                for (let i = 8; i < points.length; i += 34) {
                    const [x, y] = points[i];
                    r(x - 2, y - 2, 5, 4, ink);
                    r(x - 1, y - 2, 3, 3, blue);
                    r(x - 1, y - 1, 3, 1, on ? ice : '#a6abba');
                }
                c = ctx;
                cableLayers.set(key, buf);
            }
            c.drawImage(cableLayers.get(key), 0, 0);
            if (on)
                for (let i = 0; i < points.length; i += 56) {
                    const j = (i + Math.floor(t * 41)) % points.length;
                    const [x, y] = points[j];
                    glow(x, y, 7, '#35fff68a');
                    for (let k = 0; k < 4; k++) r(...points[(j + k) % points.length], 2, 1, '#eaffff');
                }
        }
        metal(321, 198, 14, 11);
        r(324, 201, 8, 5, ink);
        r(325, 202, 6, 2, ice);
    }
    function terminal(x, y, on, t) {
        oval(x + 2, y, 11, 3, '#13364275');
        metal(x - 5, y - 17, 10, 17);
        metal(x - 8, y - 21, 16, 14, gold);
        r(x - 6, y - 19, 12, 8, ink);
        r(x - 4, y - 8, 8, 2, dark);
        const hot = on ? ice : gold;
        if (on) {
            for (let i = 0; i < 4; i++) r(x - 4 + i * 2, y - 13, 1, -2 - R(sin(t * 4 + i) * 1.6), hot);
        } else {
            r(x - 1, y - 18, 2, 3, hot);
            r(x - 1, y - 14, 2, 1, hot);
        }
        glow(x, y - 15, 11, on ? '#1bfff852' : '#ffb34755');
    }
    function solar(t, on) {
        for (let y of [239, 272])
            for (let x of [88, 152]) {
                const offset = on ? R(2 * sin(t * 0.4)) : 0;
                oval(x + 35, y + 22, 34, 10, '#13283c64');
                for (let a of [9, 48]) {
                    metal(x + a, y + 13, 6, 17);
                    metal(x + a - 3, y + 28, 12, 4, blue);
                }
                for (let j = 0; j < 23; j++) {
                    const dx = x + Math.floor(((22 - j) * (6 + offset)) / 22);
                    r(dx, y + j, 61, 1, ink);
                    r(dx + 1, y + j, 59, 1, j === 0 ? white : j === 22 ? dark : silver);
                    if (j < 2 || j > 20) continue;
                    for (let k = 0; k < 6; k++) {
                        const a = dx + 4 + k * 9;
                        let v = (k * 11 + j + Math.floor(x / 4) + y) % 47;
                        r(a, y + j, 9, 1, blue);
                        if (j % 7 === 1) continue;
                        r(
                            a,
                            y + j,
                            8,
                            1,
                            v < 10 ? '#467ebe' : v < 15 ? '#3b5dad' : v < 20 ? '#253c89' : '#254a88'
                        );
                        r(a, y + j, 1, 1, '#172f6b');
                        if (j % 7 === 2) r(a + 1, y + j, 7, 1, '#86b6eb');
                    }
                    if (j === 4 || j === 16) r(dx + 1, y + j, 2, 1, ink);
                    const flash = R((t * 13 + x) % 92) - j;
                    if (flash > 4 && flash < 54) r(dx + flash, y + j, 4, 1, '#b3fcff70');
                }
                metal(x + 23, y + 21, 14, 5, blue);
                r(x + 25, y + 22, 9, 1, on ? ice : gold);
            }
        terminal(219, 286, on, t);
    }
    function pump(t, on) {
        for (let x of [427, 546]) {
            oval(x + 3, 292, 8, 3, '#192f4775');
            metal(x - 3, 249, 7, 44);
            metal(x - 5, 280, 11, 12, gold);
            r(x - 3, 283, 7, 3, ink);
            for (let y = 252; y < 280; y += 6) r(x - 2, y, 4, 2, dark);
        }
        metal(422, 247, 131, 7, blue);
        r(424, 251, 127, 1, ink);
        for (let i = 0; i < 5; i++) metal(436 + 23 * i, 246, 6, 9, gold);
        let x = on ? R(480 + 43 * sin(t * 0.76)) : 439;
        metal(x - 7, 243, 16, 16, gold);
        r(x - 5, 246, 12, 8, ink);
        r(x - 3, 248, 8, 4, on ? ice : '#dc7a3d');
        metal(x - 2, 258, 6, 9);
        metal(x - 6, 265, 14, 5, blue);
        if (on) {
            glow(x, 251, 18, '#3cf3ff55');
            for (let i = 0; i < 19; ++i) {
                let p = (t * 1.35 + i * 0.21) % 1;
                r(x + ((i % 7) - 3) * 6 * p, 270 + 23 * p * p, 1, 2, i % 3 ? '#abffff' : '#55bcff');
            }
        }
        terminal(418, 284, on, t);
    }
    function hub(t, s) {
        const online = s.links.length >= 2;
        oval(332, 158, 39, 9, '#0e293a90');
        for (let y of [155, 151, 146]) {
            oval(328, y, 30, 9, ink);
            oval(328, y - 2, 29, 8, blue);
            oval(328, y - 3, 28, 8, y === 146 ? silver : dark);
            if (y !== 146)
                for (let i = -21; i < 22; i += 4)
                    r(328 + i, y + 4 - R(i * i * 0.005), 2, 2, i <= s.links.length * 5 - 19 ? ice : gold);
        }
        oval(328, 143, 23, 6, ink);
        oval(328, 143, 20, 5, '#117697');
        oval(328, 143, 18, 4, ice);
        oval(328, 143, 15, 3, '#1c9db6');
        for (let a of [-1, 1]) {
            const x = 328 + a * 24;
            metal(x - 4, 120, 8, 27);
            metal(x - 5, 137, 10, 10, gold);
            r(x - 2, 124, 3, 11, dark);
            r(x - 1, 125, 1, 8, ice);
            metal(x - 3, 116, 6, 6, blue);
            r(x - 1, 111, 2, 6, ink);
            r(x - 1, 110, 2, 3, online ? ice : gold);
            r(x - a * 5, 120, 3, 5, silver);
        }
        // The little projected Earth is a live readout of the Atlas.
        const y = 113 + R(sin(t * 2) * 2);
        glow(328, 126, 56, '#1af9fd81');
        for (let i = -12; i <= 12; i++) r(328 + i, 119 + Math.abs(i), 1, 23 - Math.abs(i), '#38fbff42');
        if (window.Globe) Globe.mini(c, 328, y, t);
        else oval(328, y, 19, 19, '#1fadc4');
        for (let i = 0; i < 8; i++) {
            let f = (i * 0.78 + t * 0.5) % 1;
            r(328 + sin(i + 2) * 26, 139 - f * 39, 1, 2, ice);
        }
    }
    function draw(ctx, t, s) {
        c = ctx;
        cable(t, s);
        Garden.beds(c, 412, 230, t, false);
        solar(t, s.links.includes('solar'));
        pump(t, s.links.includes('garden'));
        hub(t, s);
    }
    function effect(ctx, id, f, x, y) {
        c = ctx;
        if (id === 'repair') {
            r(157, 94 + f * 46, 34, 2, ice);
            r(158, 94 + f * 46, 32, 1, white);
        }
        if (id === 'ask' || id === 'talk')
            for (let j = 0; j < 6; j++) {
                const p = (j / 6 + f) % 1;
                r(475 - 27 * p, 166 - 9 * sin(p * PI), 3, 3, ice);
            }
        for (let i = 0; i < 72; i++) {
            const a = (i / 72) * PI * 2;
            r(x + cos(a) * f * 27, y + sin(a) * f * 10, 1, 1, ice);
        }
    }
    window.WorkArt = { draw, effect };
})();
