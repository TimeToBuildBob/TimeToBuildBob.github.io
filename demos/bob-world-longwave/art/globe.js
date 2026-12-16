// Orthographic Earth display. Coastlines are sketched in degrees and sampled
// onto a sphere. Project links in the same frame so they disappear past its limb.
(() => {
    'use strict';
    const { sin, cos, sqrt, PI, round: R, abs, asin, atan2 } = Math,
        rad = PI / 180,
        home = [17, 59];
    const shapes = [
        // Eurasia and islands
        '-9 36 -9 43 -2 43 -5 48 2 50 8 54 9 57 11 57 13 54 21 55 25 59 30 60 22 60 25 65 20 64 17 61 19 58 14 55 11 59 6 58 5 62 13 66 16 69 28 71 41 68 39 66 33 67 36 64 46 68 59 69 68 66 68 73 73 72 74 66 79 73 87 73 97 77 110 76 115 73 136 72 145 71 163 70 179 69 180 65 171 64 177 62 162 60 157 57 163 56 156 50 156 55 160 60 147 60 141 56 136 54 141 50 135 43 130 42 129 38 126 34 125 40 122 39 118 39 120 36 122 32 119 26 114 22 108 21 106 18 109 13 107 10 105 9 103 12 100 13 101 7 104 2 101 3 98 9 96 16 93 21 89 22 86 19 81 16 80 10 77 8 74 15 72 21 68 24 61 25 56 27 49 30 52 24 56 26 59 22 56 18 45 13 43 13 35 28 34 35 36 36 30 36 27 37 26 40 22 40 25 36 22 36 18 42 14 45 17 40 16 38 13 42 10 44 6 43 3 42 0 38 -5 36',
        '-6 50 -2 52 -5 53 -3 56 -6 58 -3 59 0 55 2 53 1 51',
        '-11 51 -10 54 -7 55 -6 53 -7 51',
        '-24 64 -21 67 -14 66 -14 63',
        '129 31 131 34 135 35 140 41 142 44 146 44 144 42 141 39 140 35 133 33',
        '9 39 9 42 10 40',
        '11 38 16 38 15 37',
        '80 10 82 8 81 6 80 7',
        '121 24 120 22 122 23',
        // Africa
        '-17 14 -16 22 -12 27 -9 30 -6 35 3 37 11 37 11 33 18 30 22 33 32 31 34 27 37 22 42 12 44 10 51 12 50 8 42 -2 39 -5 40 -11 36 -18 33 -21 35 -24 30 -31 26 -34 18 -34 14 -25 12 -17 13 -9 9 1 10 4 5 5 0 5 -7 4 -14 9',
        '49 -12 50 -16 47 -25 44 -24 44 -18 48 -15',
        // North America, Greenland
        '-168 66 -160 71 -144 70 -135 69 -128 71 -111 68 -94 74 -85 70 -81 63 -94 62 -94 58 -86 55 -80 51 -78 57 -74 61 -68 59 -65 60 -59 53 -55 51 -67 47 -59 46 -65 44 -71 41 -75 39 -76 35 -81 31 -80 25 -83 26 -85 30 -90 29 -94 30 -97 26 -96 19 -91 18 -90 21 -87 21 -88 16 -83 16 -82 9 -78 9 -77 7 -82 8 -88 13 -94 16 -99 16 -106 21 -110 27 -115 31 -111 24 -114 25 -118 33 -123 38 -124 44 -124 49 -128 52 -136 58 -149 61 -158 56 -165 55 -156 59 -166 64',
        '-82 72 -79 75 -67 71 -62 66 -68 65 -74 69',
        '-123 74 -116 78 -100 74 -102 70',
        '-93 76 -82 83 -67 82 -72 78',
        '-73 78 -59 83 -23 83 -15 79 -22 71 -38 65 -44 60 -51 63 -56 72 -62 77',
        '-84 22 -79 23 -75 20 -79 20',
        '-74 19 -68 19 -69 17',
        // South America
        '-80 8 -72 12 -63 10 -54 6 -50 1 -47 -1 -43 -2 -35 -6 -37 -11 -40 -16 -41 -22 -46 -24 -52 -32 -56 -35 -61 -39 -64 -43 -68 -53 -64 -55 -71 -55 -75 -49 -74 -42 -71 -33 -70 -23 -72 -17 -77 -13 -81 -5 -79 0',
        // Pacific
        '112 -22 114 -20 121 -18 125 -14 129 -15 131 -11 136 -12 139 -17 142 -16 143 -10 146 -16 151 -23 153 -28 150 -35 146 -38 141 -38 137 -34 133 -32 125 -33 118 -35 114 -34',
        '145 -41 148 -41 147 -44',
        '166 -46 173 -41 175 -36 178 -39 173 -43 170 -47',
        '95 6 102 2 106 -6 102 -4',
        '105 -6 114 -7 116 -9 107 -8',
        '109 1 116 7 119 4 117 -3 111 -4',
        '120 18 124 16 126 7 123 8',
        '119 1 125 2 122 -1 123 -5 120 -4',
        '131 -1 140 -3 149 -6 151 -10 144 -8 136 -6',
        '-180 -70 -148 -75 -101 -73 -78 -71 -61 -64 -65 -72 -35 -77 -9 -71 20 -71 60 -69 94 -66 130 -67 156 -71 174 -78 180 -78 180 -90 -180 -90',
    ];
    const holes = [
        '27 41 33 44 38 44 41 42 36 41',
        '48 46 52 47 54 41 51 37 49 41',
        '-92 48 -85 48 -83 44 -89 46',
    ];
    let land;
    function paint() {
        const buf = document.createElement('canvas');
        buf.width = 720;
        buf.height = 360;
        const c = buf.getContext('2d', { willReadFrequently: true });
        for (const shape of [...shapes, ...holes]) {
            const pts = shape.split(' ').map(Number);
            c.beginPath();
            for (let i = 0; i < pts.length; i += 2) c.lineTo(360 + 2 * pts[i], 180 - 2 * pts[i + 1]);
            c.fillStyle = holes.includes(shape) ? '#000' : '#fff';
            c.fill();
        }
        const pixels = c.getImageData(0, 0, 720, 360).data;
        land = new Uint8Array(720 * 360);
        for (let i = 0; i < land.length; i++) {
            const d = i % 719 === 0 ? 0 : Math.floor(sin(i * 378) * 1.3);
            const v = (j) => pixels[(i + d + j) * 4] > 110;
            if (v(0)) land[i] = !v(1) || !v(-1) || !v(720) || !v(-720) ? 2 : 1;
            else if (v(3) || v(-3) || v(-2160) || v(2160)) land[i] = 3;
        }
    }
    const views = new WeakMap();
    function init(canvas, radius) {
        if (!land) paint();
        const d = 2 * radius,
            buf = document.createElement('canvas');
        buf.width = d;
        buf.height = d;
        const ctx = buf.getContext('2d');
        const frame = ctx.createImageData(d, d),
            surface = [];
        for (let y = 0; y < d; y++)
            for (let x = 0; x < d; x++) {
                const u = (x + 0.5) / radius - 1,
                    v = 1 - (y + 0.5) / radius,
                    z = sqrt(1 - u * u - v * v);
                if (!z) continue;
                const shade = Math.round(Math.max(0.12, 0.62 * z + 0.62 * v - 0.48 * u) * 5) / 5;
                surface.push([4 * (x + y * d), u, v, z, shade, (1 - z) ** 4]);
            }
        const view = { radius, buf, ctx, frame, surface, lon: 24, lat: 26, last: -1, points: [], offset: 0 };
        views.set(canvas, view);
        return view;
    }
    function draw(canvas, t, s, focus, small = false) {
        const v = views.get(canvas) || init(canvas, small ? 19 : 103);
        const dt = Math.max(0.001, Math.min(0.16, t - v.last));
        if (dt < (small ? 0.09 : 0.033)) return;
        v.last = t;
        const c = canvas.getContext('2d'),
            cities = Rules.cities;
        const center = cities[focus]?.loc,
            win = !!Rules.finals[s?.outcome];
        let target = small
            ? t * 12
            : center
              ? center[0] * 0.78 + 6
              : win
                ? 22 + (t - (v.start ??= t)) * 9
                : 42 + 15 * sin(t * 0.4);
        target += v.offset;
        const diff = ((((target - v.lon + 540) % 360) + 360) % 360) - 180;
        v.lon += diff * (small ? 1 : Math.min(1, dt * 4.8));
        v.lat += ((center ? center[1] * 0.6 + 10 : 22) - v.lat) * Math.min(1, dt * 4);
        const tilt = v.lat * rad,
            ct = cos(tilt),
            st = sin(tilt);
        const { frame, ctx, radius: r } = v,
            px = frame.data,
            w = canvas.width,
            h = canvas.height,
            x0 = w / 2,
            y0 = h / 2;
        for (let [i, u, a, z, light, rim] of v.surface) {
            const y = 180 - (asin(a * ct + z * st) * 2) / rad;
            const x = (1080 + 2 * (v.lon % 360) + (atan2(u, z * ct - a * st) * 2) / rad) % 720;
            const kind = land[Math.floor(y) * 720 + Math.floor(x)];
            const grid = x % 30 < 0.82 || y % 30 < 0.85 ? 1 : 0;
            let glitter = (Math.floor(x) * 997 + Math.floor(y) * 53) % 367 < 5;
            let b = small ? 1.12 : light;
            const top = kind === 2 ? 150 : kind === 1 ? 101 : kind === 3 ? 55 : 22;
            const bright = kind === 2 ? 36 : 0;
            const g = grid && !small ? 19 : 0;
            px[i] = 8 + bright + rim * 95 + b * (kind === 1 ? 20 : 5) + g;
            px[i + 1] = 24 + top * (b + 0.27) + rim * 185 + g + bright;
            px[i + 2] = 56 + top * 0.68 * (b + 0.32) + rim * 171 + g + bright + (kind ? 4 : 24) * b;
            if (kind === 1 && glitter && !small) {
                px[i] = win ? 254 : 116;
                px[i + 1] = win ? 231 : 192;
                px[i + 2] = 162;
            }
            px[i + 3] = 255;
        }
        ctx.putImageData(frame, 0, 0);
        c.clearRect(0, 0, w, h);
        function glow(x, y, amount, color) {
            const g = c.createRadialGradient(x, y, 0, x, y, amount);
            g.addColorStop(0, color);
            g.addColorStop(1, color.slice(0, 7) + '00');
            c.fillStyle = g;
            c.fillRect(x - amount, y - amount, amount * 2, amount * 2);
        }
        function dot(x, y, color, k = 1) {
            c.fillStyle = color;
            c.fillRect(R(x) - Math.floor(k / 2), R(y) - Math.floor(k / 2), k, k);
        }
        if (!small) {
            glow(x0, y0, r + 32, '#1cf3f597');
            for (let i = 0; i < 225; i++)
                dot((997 * i + 51) % w, (i * 79 + sin(i) * 51) % h, i % 9 === 0 ? '#99ece9' : '#54779b');
            for (let i = 0; i < 720; i++) {
                let a = (i * PI) / 360;
                if (i % 5 !== 0) dot(x0 + (r + 7) * sin(a), y0 + (r + 7) * cos(a), '#336284');
                if (i % 4 === 0)
                    dot(
                        x0 + (r + 12) * sin(a),
                        y0 + (r + 12) * cos(a),
                        i % 30 ? '#306d8a' : '#6dfeff',
                        i % 30 ? 1 : 2
                    );
            }
        }
        c.drawImage(v.buf, x0 - r, y0 - r);
        if (small) return;
        function projection([lon, lat]) {
            const l = (lon - v.lon) * rad,
                p = lat * rad;
            const a = cos(l) * cos(p);
            return [sin(l) * cos(p), sin(p) * ct - a * st, a * ct + sin(p) * st];
        }
        const pts = { home: projection(home) };
        for (let [id, obj] of Object.entries(cities)) pts[id] = projection(obj.loc);
        function arc(a, b, muted = false) {
            const start = pts[a],
                end = pts[b];
            for (let j = 0; j <= 140; j++) {
                let p = j / 140;
                const x = start[0] * (1 - p) + end[0] * p,
                    y = start[1] * (1 - p) + end[1] * p,
                    z = start[2] * (1 - p) + end[2] * p;
                let scale = (1 + sin(p * PI) * 0.22) / Math.hypot(x, y, z);
                if (z < 0 && (x * x + y * y) * scale * scale < 1) continue;
                const lit = (p - t * 0.51 + Math.ceil(t)) % 1 < 0.035;
                if (!muted || j % 6 < 3)
                    dot(
                        x0 + r * x * scale,
                        y0 - r * y * scale,
                        lit ? '#fffbd1' : muted ? '#c7935c' : '#6affef',
                        lit ? 2 : 1
                    );
            }
        }
        for (const id of s.peers) arc('home', id);
        if (focus && cities[focus] && !s.peers.includes(focus)) arc('home', focus, true);
        if (win) {
            // A wave of replies spreads from every active clock in a chorus,
            // or just from the garage if Bob kept responsibility.
            const hubs = s.outcome === 'chorus' ? ['home', ...s.peers] : ['home'];
            for (const [j, id] of hubs.entries()) {
                const [x, y, z] = pts[id];
                if (z <= 0) continue;
                const f = (t * 0.53 + j * 0.14) % 1,
                    size = 8 + f * 26;
                c.globalAlpha = (1 - f) * 0.9;
                for (let i = 0; i < 96; i++) {
                    const angle = (PI * i) / 48;
                    dot(x0 + x * r + size * cos(angle), y0 - y * r + size * sin(angle), '#ffdf89');
                }
                c.globalAlpha = 1;
            }
        }
        if (s.outcome === 'chorus')
            for (let i = 0; i < s.peers.length; i++) arc(s.peers[i], s.peers[(i + 1) % s.peers.length]);
        v.points = [];
        for (let [id, [x, y, z]] of Object.entries(pts)) {
            if (z < 0) continue;
            const cx = x0 + x * r,
                cy = y0 - y * r,
                hot = id === 'home' || s.peers.includes(id),
                color = hot ? '#68fff4' : '#ffc576';
            if (id !== 'home') v.points.push([id, cx, cy]);
            glow(cx, cy, 12, color + 'cd');
            dot(cx, cy, '#131938', 7);
            dot(cx, cy, color, 5);
            dot(cx, cy, '#fffedf', 3);
            if (id === focus || id === 'home') {
                const d = 9 + 2 * sin(t * 4);
                for (let i = 0; i < 60; i++) dot(cx + d * sin((i * PI) / 30), cy + d * cos((i * PI) / 30), color);
            }
        }
    }
    const hologram = document.createElement('canvas');
    hologram.width = hologram.height = 38;
    function mini(c, x, y, t) {
        draw(hologram, t, null, null, true);
        c.drawImage(hologram, x - 19, y - 19);
        c.fillStyle = '#92fff84b';
        for (let j = -15; j <= 16; j += 4) {
            let dx = R(sqrt(360 - j * j));
            c.fillRect(x - dx, y + j, dx * 2, 1);
        }
    }
    function pick(canvas, x, y) {
        const v = views.get(canvas);
        return v?.points.find(([, cx, cy]) => Math.hypot(cx - x, cy - y) < 12)?.[0];
    }
    function drag(canvas, dx) {
        const v = views.get(canvas);
        if (v) v.offset -= dx * 0.75;
    }
    function center(canvas) {
        const v = views.get(canvas);
        if (v) {
            v.offset = 0;
            v.start = undefined;
        }
    }
    window.Globe = { mini, draw, pick, drag, center };
})();
