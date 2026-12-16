/* A view from each clock. Each strip is 200 × 38 native pixels. */
(() => {
    'use strict';
    let c, t, linked, seed;
    const { round: R, cos, sin, PI } = Math;
    const ink = '#121933',
        steel = '#314568',
        gold = '#ffbd51',
        glow = '#fff4ae',
        mint = '#64f8db',
        cream = '#fff5dd',
        peach = '#ff965c',
        brick = '#af4b4d';
    const rnd = (n) => ((((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) * n) / 4294967296) | 0;
    function r(x, y, w, h, k) {
        c.fillStyle = k;
        c.fillRect(R(x), R(y), R(w), R(h));
    }
    function line(x, y, a, b, k, n = 1) {
        const d = Math.max(1, R(Math.max(Math.abs(x - a), Math.abs(y - b))));
        for (let i = 0; i <= d; i++) r(x + ((a - x) * i) / d, y + ((b - y) * i) / d, n, n, k);
    }
    function oval(x, y, w, h, k) {
        for (let i = -h; i <= h; i++) {
            const l = R(w * Math.sqrt(1 - (i * i) / (h + 0.28) ** 2));
            r(x - l, y + i, 2 * l + 1, 1, k);
        }
    }
    function light(x, y, size, k) {
        const g = c.createRadialGradient(x, y, 0, x, y, size);
        g.addColorStop(0, k);
        g.addColorStop(1, k.slice(0, 7) + '00');
        c.save();
        c.globalCompositeOperation = 'screen';
        r(x - size, y - size, size * 2, size * 2, g);
        c.restore();
    }
    function sky(a, b, d, night = false) {
        const g = c.createLinearGradient(0, 0, 0, 29);
        g.addColorStop(0, a);
        g.addColorStop(0.64, b);
        g.addColorStop(1, d);
        r(0, 0, 200, 38, g);
        if (night)
            for (let i = 0; i < 48; i++) {
                r(rnd(200), rnd(14), 1, 1, sin(t * 1.6 + i) > 0.75 ? '#fffbd9cc' : '#dbdbff59');
            }
        for (let i = 0; i < 12; i++) {
            const x = rnd(220) - 10,
                y = rnd(14) + 3;
            r(x, y, rnd(24) + 6, 1, '#ffecdf29');
            r(x + 4, y - 1, rnd(10) + 1, 1, '#ffecdf27');
        }
    }
    function skyline(y, level, k, detail, lit = false) {
        for (let x = -3; x < 205;) {
            const w = 4 + rnd(7),
                h = 2 + rnd(level),
                z = y - h;
            r(x, z, w, h, k);
            r(x, z, 2, h, detail);
            if (rnd(2)) r(x + w - 3, z - 2, 2, 2, k);
            if (rnd(4) === 1) r(x + 1, z - 4, 1, 6, k);
            if (lit)
                for (let i = 2; i < h; i += 3)
                    for (let j = 2; j < w - 1; j += 3)
                        if (rnd(3) === 0) r(x + j, z + i, 1, 1, linked ? (rnd(3) ? gold : glow) : detail);
            x += w + rnd(2);
        }
    }
    function water(h, k, shine) {
        r(0, h, 200, 38 - h, k);
        for (let j = 0; j < 175; j++) {
            const x = rnd(200),
                y = h + rnd(38 - h),
                phase = t * 2 + j;
            r(x + sin(phase) * 2, y, 1 + rnd(6), 1, cos(phase) > 0.6 ? shine : '#10163736');
        }
    }
    function reflection(x, y, k) {
        for (let j = 0; j < 38 - y; j += 2) {
            const f = sin(j * 3 + t * 2 + x);
            r(x + 3 * f, y + j, 2 + f * 2, 1, k);
        }
    }
    function birds(x, y) {
        for (let j = 0; j < 3; j++) {
            const a = ((x + R(t * 5) + j * 7) % 238) - 22,
                b = y + R(sin(j * 2 + t * 0.9) * 2),
                f = R(sin(t * 4 + j));
            r(a, b, 1, 1, ink);
            r(a - 1, b + f, 1, 1, ink);
            r(a + 1, b + f, 1, 1, ink);
        }
    }
    function dakar() {
        sky('#26254c', '#91668a', '#ff9753', true);
        oval(148, 10, 5, 5, '#ffb378');
        light(148, 10, 13, '#ff8b4266');
        skyline(23, 7, '#70516f', '#895f71');
        skyline(26, 7, '#303659', '#484569', true);
        water(26, '#2c507a', '#e592934e');
        reflection(145, 26, '#ffb2778c');
        // Berths and derricks
        for (let x of [154, 179]) {
            line(x, 11, x, 25, ink, 2);
            line(x, 7, x + 7, 24, ink);
            line(x - 7, 13, x, 8, ink);
            line(x, 8, x + 13, 13, ink);
            r(x - 8, 13, 24, 1, ink);
            r(x + 12, 14, 1, 6, ink);
        }
        r(144, 25, 56, 4, ink);
        r(145, 25, 55, 1, steel);
        for (let x = 149; x < 201; x += 9) {
            r(x, 28, 2, 4, ink);
            if (linked) {
                r(x, 24, 2, 1, glow);
                reflection(x, 30, '#ffd56ba4');
            }
        }
        // Lighthouse, limewashed bands and a beam sweeping over the water
        for (let i = 0; i < 10; i++) oval(rnd(54), 30 + rnd(5), 11, 3, ink);
        r(0, 33, 46, 6, ink);
        if (linked) {
            const a = 0.27 * cos(t * 1.6);
            for (let x = 1; x < 110; x++) {
                const w = x * 0.061;
                r(36 + x, 9 + x * a - w, 1, 1 + 2 * w, 'rgba(255,235,141,' + (0.55 - x / 200) + ')');
            }
        }
        for (let j = 0; j < 18; j++) {
            const w = R(j / 9);
            r(31 - w, 12 + j, 8 + 2 * w, 1, ink);
            r(32 - w, 12 + j, 5 + w, 1, j >= 4 && j <= 9 ? brick : '#ccb8ac');
        }
        r(29, 11, 12, 2, ink);
        r(31, 6, 8, 6, ink);
        r(32, 7, 6, 4, linked ? glow : steel);
        r(33, 4, 4, 2, ink);
        r(34, 2, 2, 3, ink);
        if (linked) light(35, 9, 10, '#ffc540cc');
        const x = linked ? ((t * 9 + 107) % 230) - 30 : 73,
            y = 30 + R(sin(t * 2) * 0.7);
        if (linked) for (let i = 0; i < 13; i++) r(x - i * 2, y + 5 + sin(i + t * 2), 3, 1, '#90eeffad');
        r(x + 6, y - 6, 17, 7, cream);
        r(x + 2, y, 26, 2, peach);
        r(x + 7, y - 9, 3, 4, ink);
        r(x + 14, y - 11, 1, 6, ink);
        r(x + 11, y - 9, 7, 1, ink);
        r(x + 7, y - 5, 15, 3, ink);
        for (let i = 0; i < 4; i++) r(x + 8 + i * 4, y - 4, 2, 2, linked ? gold : steel);
        r(x, y + 1, 31, 2, ink);
        r(x + 2, y + 3, 26, 2, ink);
        r(x + 6, y + 4, 19, 1, brick);
        if (linked) {
            r(x + 23, y - 3, 2, 2, mint);
            light(x + 14, y - 4, 8, '#ffb44d62');
        }
    }
    function palm(x, y, h) {
        line(x, y, x - 2, y - h, ink, 2);
        const v = y - h;
        for (let j = -1; j < 2; j += 2) {
            line(x, v, x + 6 * j, v - 5, ink, 2);
            line(x + 6 * j, v - 4, x + 9 * j, v - 3, ink);
            line(x, v, x + 9 * j, v + 1, ink, 2);
            line(x + 8 * j, v + 1, x + 11 * j, v + 4, ink);
            line(x - 1, v, x + 4 * j, v + 6, ink, 2);
            line(x, v, x + j, v - 7, ink);
        }
    }
    function recife() {
        sky('#112755', '#1e7898', '#b3ac92', true);
        oval(61, 7, 4, 4, '#f6fff7');
        light(61, 7, 11, '#99f7fa84');
        skyline(26, 13, '#225473', '#396989', true);
        for (let x of [11, 21, 72, 81, 151, 162, 183]) {
            let h = rnd(13) + 11;
            r(x, 24 - h, 8, h, '#23345a');
            r(x, 24 - h, 2, h, '#3f5675');
            for (let j = 0; j < h - 1; j += 3) r(x + 3, 25 - h + j, 4, 1, linked && j % 9 ? gold : steel);
        }
        for (let x = -5; x < 200; x += 14) {
            const y = 16 + rnd(6);
            r(x, y, 14, 26 - y, ink);
            r(x + 1, y + 1, 12, 25 - y, ['#75607e', '#866377', '#41718a', '#88756f'][rnd(4)]);
            for (let j = 0; j < 3; j++) r(x + 2 + j, y - j, 10 - j * 2, 1, brick);
            for (let j = 0; j < 3; j++) r(x + 2 + j * 4, y + 2, 2, 3, linked ? (j === 1 ? glow : gold) : ink);
            r(x, 25, 14, 1, ink);
        }
        r(0, 26, 200, 3, linked ? '#ffcd83' : '#8d827c');
        r(0, 28, 200, 1, cream);
        water(29, '#115876', '#48b3b68a');
        for (let x = 0; x < 200; x += 4) r(x, 30 + sin(t * 1.6 + x * 0.2), 4, 1, '#c8fff89a');
        if (linked)
            for (let x = 4; x < 204; x += 14) {
                light(x, 23, 9, '#ffbb5195');
                reflection(x, 29, '#f9ce719e');
                r(x, 25, 2, 1, glow);
            }
        for (let x of [6, 43, 113, 139, 193]) palm(x, 28, 9 + (x % 7));
    }

    function mumbai() {
        sky('#bf5762', '#ff9965', '#ffdc7f');
        oval(135, 15, 8, 8, glow);
        skyline(24, 14, '#ac6663', '#c97c61');
        skyline(27, 11, '#694563', '#965568', true);
        for (let x of [13, 25, 70, 153]) {
            r(x, 5 + (x % 8), 7, 23, '#604263');
            r(x + 1, 4 + (x % 8), 1, 22, '#864e63');
            r(x + 2, x % 8, 1, 9, '#604263');
        }
        birds(91, 4);
        r(0, 29, 200, 9, '#783958');
        skyline(38, 5, '#392445', ink, true);
        for (let x = 0; x <= 200; x += 39) {
            r(x, 31, 5, 9, ink);
            r(x - 4, 30, 13, 4, ink);
            r(x + 1, 8, 1, 18, ink);
            r(x, 9, 8, 1, ink);
            line(x, 13, x + 6, 9, ink);
        }
        r(0, 11, 200, 1, '#402140');
        r(0, 14, 200, 1, '#593450');
        const x = linked ? 208 - ((t * 36 + 175) % 262) : 24;
        for (let i = 0; i < 5; i++) {
            let a = R(x) + i * 46;
            if (linked && a > 206) a -= 262;
            r(a + 3, 18, 43, 11, ink);
            r(a + 4, 19, 40, 9, cream);
            r(a + 6, 17, 35, 2, ink);
            r(a + 4, 25, 40, 3, '#c93b58');
            r(a + 5, 20, 37, 5, ink);
            for (let j = 0; j < 8; j++) {
                r(a + 6 + j * 5, 21, 3, 3, linked ? gold : steel);
                if (linked && j % 3) r(a + 7 + j * 5, 23, 1, 1, ink);
            }
            if (!i) {
                r(a + 2, 24, 3, 5, brick);
                r(a + 2, 25, 2, 2, linked ? glow : ink);
                if (linked) light(a, 25, 12, '#ffc963b8');
            }
            if (i % 2 === 0) {
                line(a + 17, 17, a + 12, 14, ink);
                r(a + 11, 14, 9, 1, ink);
            }
        }
        r(0, 29, 200, 3, ink);
        r(0, 30, 200, 1, steel);
        for (let i = 0; i < 7; i++) r(5 + i * 30, 31, 6, 1, linked ? mint : steel);
        palm(184, 40, 20);
    }
    function kyoto() {
        sky('#4c3978', '#df7990', '#ffc18c', true);
        oval(82, 9, 5, 5, cream);
        for (let x = 0; x < 200; x++) {
            r(x, 16 + sin(x / 14) * 4 + sin(x / 7) * 2 + rnd(2), 1, 30, '#74527d');
            r(x, 19 + sin(x / 11) * 3 + rnd(3), 1, 30, '#393c63');
        }
        skyline(32, 8, '#532f54', '#77435f', true);
        r(0, 32, 200, 6, ink);
        // Hillside pagoda
        r(40, 1, 1, 34, ink);
        for (let j = 0; j < 4; j++) {
            const y = 8 + 6 * j,
                w = 7 + 2 * j;
            r(40 - w + 3, y, w * 2 - 5, 6, ink);
            for (let i = 0; i < 3; i++) r(36 + i * 4, y + 2, 1, 3, linked ? gold : brick);
            for (let i = -w; i <= w; i++) {
                const lift = R((Math.abs(i) / w) ** 2 * 2);
                r(40 + i, y - lift, 1, 2, ink);
            }
            r(37, y - 2, 7, 3, ink);
        }
        // Open lab overlooking the valley
        r(97, 16, 76, 19, ink);
        r(101, 14, 65, 3, ink);
        r(98, 17, 74, 15, '#744c67');
        r(98, 17, 74, 1, '#e39881');
        r(103, 19, 64, 11, ink);
        r(100, 31, 71, 2, '#ac6577');
        for (let j = 0; j < 8; j++) {
            const x = 104 + j * 8,
                lit = linked ? (j < 3 ? gold : mint) : '#254870';
            r(x, 20, 7, 9, lit);
            r(x, 24, 7, 1, '#1c283f6e');
            r(x + 1, 26 - (j % 3), 4, 3, ink);
            r(x, 28, 7, 2, ink);
            if (linked) r(x + 1, 26 - (j % 3), 3, 2, '#24789b');
        }
        for (let x of [109, 121]) {
            oval(x, 10, 5, 5, ink);
            oval(x, 10, 4, 4, steel);
            for (let j = 0; j < 3; j++) {
                const a = (j * PI * 2) / 3 + (linked ? t * 2 : 0);
                line(x, 10, x + cos(a) * 3, 10 + sin(a) * 3, linked ? mint : ink);
            }
        }
        r(154, 3, 1, 12, ink);
        r(149, 5, 12, 1, ink);
        r(151, 8, 7, 1, ink);
        r(153, 2, 3, 2, linked ? mint : brick);
        if (linked) {
            light(145, 24, 23, '#45ffe890');
            light(115, 24, 18, '#ffb55781');
        }
        for (let x of [0, 20, 65, 90, 178, 192]) {
            const y = (x % 7) + 20;
            r(x, y, 3, 17, ink);
            for (let i = 0; i < 13; i++) {
                const a = x - 9 + rnd(17),
                    b = y - 4 + rnd(8);
                oval(a, b, 4, 4, '#602954');
                oval(a - 1, b - 2, 4, 3, '#c45d80');
                r(a - 1, b - 5, 3, 2, '#ffacaa');
            }
        }
        for (let j = 0; j < 19; j++) r((15 * j + t * 4) % 211, (17 * j + t * 3) % 37, 1, 1, '#ffc1b7');
    }
    function nairobi() {
        sky('#1a344c', '#68909d', '#cce3be');
        for (let i = 0; i < 14; i++) {
            const x = rnd(211),
                y = rnd(8);
            oval(x, y, 21, 5, '#33526b');
            oval(x, y - 2, 22, 4, '#253f5a');
        }
        skyline(27, 11, '#385671', '#517083', true);
        for (let x of [88, 100, 105, 116]) {
            r(x, 11 + (x % 5), 5, 16, '#2d445f');
            r(x + 2, 6 + (x % 5), 1, 9, '#2a445d');
        }
        for (let x = 0; x < 200; x++) {
            r(x, 24 + sin(x / 19) * 3 + rnd(3), 1, 20, '#255358');
            r(x, 29 + sin(x / 15) * 2 + rnd(2), 1, 9, '#1b3c44');
            r(x, 36 - rnd(4), 1, 9, ink);
        }
        for (let x of [18, 84, 190]) {
            r(x, 20, 2, 16, ink);
            line(x, 29, x - 8, 20, ink);
            line(x, 26, x + 8, 18, ink);
            oval(x - 2, 20, 10, 2, ink);
            oval(x + 3, 18, 9, 2, ink);
        }
        for (let [x, y] of [
            [43, 10],
            [68, 16],
            [162, 8],
        ]) {
            line(x, y, x - 5, 32, ink, 2);
            line(x, y, x + 5, 32, ink, 2);
            for (let j = y + 5; j < 30; j += 5) r(x - 2, j, 6, 1, ink);
            r(x - 1, y - 2, 3, 2, linked ? mint : brick);
            if (linked) light(x, y, 7, '#77ffeeb3');
        }
        // Radome and weather feed
        r(125, 20, 25, 11, ink);
        r(127, 23, 20, 5, linked ? gold : steel);
        for (let i = 0; i < 4; i++) r(130 + i * 5, 23, 1, 5, ink);
        oval(137, 15, 8, 8, ink);
        oval(137, 15, 7, 7, '#6a8c9a');
        oval(135, 13, 5, 5, '#afccc9');
        if (linked) {
            r(131, 18, 13, 2, mint);
            light(137, 18, 14, '#5fffd083');
            const d = (t * 8) % 19;
            for (let i = 0; i < 23; i++) {
                const a = (i / 22) * PI;
                r(137 + d * cos(a), 16 - d * sin(a), 1, 1, '#b1ffedb5');
            }
        }
        for (let j = 0; j < 100; j++) {
            const x = (j * 31 - ((t * 13) % 211) + 218) % 211,
                y = ((j * 29 + t * 40) % 43) - 4;
            line(x, y, x - 1, y + 3, '#a7dcef6c');
        }
    }
    function sydney() {
        sky(linked ? '#6c86bf' : '#293d7f', linked ? '#ffcd90' : '#c9758b', '#ffe39b');
        const y = linked ? 14 + sin(t * 0.3) : 27;
        oval(117, y, 7, 7, glow);
        light(117, y, 22, '#ffda658f');
        skyline(25, 8, '#906984', '#af8184');
        for (let x of [3, 20, 33, 45, 49]) {
            r(x, (x % 7) + 5, 6, 19, '#4e5473');
            r(x + 1, (x % 7) + 3, 2, 20, '#8e7c91');
        }
        water(24, '#365c90', linked ? '#ffdd9e87' : '#e8929b6f');
        reflection(116, 24, linked ? glow : peach);
        // Bridge and sail roofs
        r(0, 20, 105, 2, ink);
        for (let i = 0; i < 75; i++) {
            const h = R(18 - 13 * sin((PI * i) / 74));
            r(28 + i, h, 1, 2, ink);
            r(28 + i, h + 3, 1, 1, ink);
            if (i % 4 === 0) r(28 + i, h, 1, 22 - h, ink);
        }
        for (let x of [25, 100]) {
            r(x, 14, 6, 12, ink);
            r(x + 1, 15, 2, 7, steel);
        }
        r(124, 24, 34, 2, ink);
        for (let [x, h] of [
            [125, 7],
            [132, 11],
            [140, 8],
            [148, 5],
        ]) {
            for (let i = 0; i < h; i++) {
                const w = R(11 * Math.sqrt(i / h));
                r(x, 24 - h + i, w, 1, cream);
                r(x + w - 4, 24 - h + i, 3, 1, '#9b93a3');
            }
        }
        birds(96, 5);
        // Telescope dome
        oval(193, 36, 47, 7, ink);
        r(157, 19, 41, 14, ink);
        r(159, 21, 37, 8, '#af5a59');
        for (let x = 162; x < 195; x += 6) r(x, 22, 3, 5, linked ? gold : steel);
        oval(177, 17, 12, 11, ink);
        oval(177, 17, 11, 10, steel);
        oval(173, 15, 7, 8, '#a7979e');
        r(164, 16, 27, 3, ink);
        r(165, 17, 25, 1, linked ? mint : steel);
        r(167, 20, 20, 8, '#654563');
        line(175, 11, 165, linked ? 1 : 9, ink, 4);
        line(175, 11, 165, linked ? 1 : 9, steel, 2);
        if (linked) {
            r(164, 1, 3, 3, mint);
            light(165, 2, 8, '#73ffe9bb');
            for (let i = 0; i < 5; i++) r(170 + i * 3, 23, 2, 3, i <= Math.floor(t * 2) % 5 ? mint : steel);
        }
    }
    const views = { dakar, recife, mumbai, kyoto, nairobi, sydney };
    function draw(canvas, seconds, id, online) {
        c = canvas.getContext('2d');
        t = seconds;
        linked = online;
        seed = 702;
        c.save();
        views[id]();
        c.restore();
    }
    window.Horizons = { draw };
})();
