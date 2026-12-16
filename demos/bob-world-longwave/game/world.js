(() => {
    'use strict';
    const screen = document.getElementById('scene'),
        c = screen.getContext('2d', { alpha: false });
    const dim = {},
        R = Math.round,
        S = Math.sin,
        C = Math.cos;
    function resize() {
        const unit = Math.min(innerWidth / 633, innerHeight / 356);
        const w = 2 * Math.ceil(innerWidth / unit / 2),
            h = 2 * Math.ceil(innerHeight / unit / 2);
        screen.width = w;
        screen.height = h;
        c.imageSmoothingEnabled = false;
        dim.dx = w / 2 - 320;
        dim.dy = h / 2 - 180;
        dim.sx = innerWidth / w;
        dim.sy = innerHeight / h;
        document.documentElement.style.fontSize = unit + 'px';
    }
    function toWorld(x, y) {
        return [x / dim.sx - dim.dx, y / dim.sy - dim.dy];
    }
    function place(el, x, y) {
        el.style.left = (x + dim.dx) * dim.sx + 'px';
        el.style.top = (y + dim.dy) * dim.sy + 'px';
    }
    function glow(x, y, r, color) {
        const grad = c.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, color);
        grad.addColorStop(1, color.slice(0, 7) + '00');
        c.fillStyle = grad;
        c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function tint(color, strength) {
        if (strength <= 0) return;
        c.fillStyle = color;
        c.globalAlpha = strength;
        c.fillRect(-dim.dx, -dim.dy, screen.width, screen.height);
        c.globalAlpha = 1;
    }
    function lighting(t, dusk, warmth, zone, s) {
        tint('#ff9944', 0.085 * warmth);
        c.globalCompositeOperation = 'multiply';
        tint('#6352a5', dusk * 0.72);
        c.globalCompositeOperation = 'source-over';
        tint('#2f2471', dusk * 0.25);
        c.globalCompositeOperation = 'screen';
        if (zone === 'home') {
            c.globalAlpha = 0.6 + 0.4 * dusk;
            glow(174, 118, 48, '#05faff2f');
            glow(174, 163, 26, '#2bfaff4b');
            glow(105, 102, 28, '#ffb32641');
            c.globalAlpha = 0.08 + 0.92 * dusk;
            for (const [x, y] of [
                [299, 305],
                [382, 305],
                [269, 169],
                [430, 162],
                [495, 119],
                [427, 117],
                [528, 117],
                [477, 67],
                [105, 98],
            ]) {
                glow(x, y, 47, '#ff8b195d');
                glow(x, y, 18, '#ffca4ab5');
                glow(x, y, 8, '#ffea8adb');
            }
            for (const [x, y] of [
                [265, 192],
                [298, 323],
                [383, 321],
                [432, 188],
                [481, 174],
                [481, 198],
                [330, 306],
                [110, 130],
            ]) {
                glow(x, y, 57, '#ff963851');
            }
            glow(174, 132, 62, '#09c5ff57');
            glow(328, 125, 44, '#33e5f876');
        } else {
            c.globalAlpha = 1;
            (zone === 'town' ? Town : Forest).lights(c, t, s, dusk);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        // Damp the perimeter, leaving a pool of sunlight in the yard.
        const fall = c.createRadialGradient(320, 175, 125, 320, 175, 430);
        fall.addColorStop(0, '#18103e00');
        fall.addColorStop(0.64, '#111a390d');
        fall.addColorStop(1, '#0e133881');
        c.fillStyle = fall;
        c.fillRect(-dim.dx, -dim.dy, screen.width, screen.height);
        for (let i = 0; i < 48; i++) {
            const x = R(((i * 255 + t * 4) % 711) - 40 + 6 * C(i * t * 0.05)),
                y = R(((i * 117) % 369) - 10 + 13 * S(t * 0.5 + i));
            let q = S(i * 7.7 + t * 0.9);
            if (zone === 'home' && q > 0 && (x < 62 || x > 265 || y > 198)) {
                c.globalAlpha = q * 0.85;
                if (dusk > 0.35) glow(x, y, 4, '#f9ea5177');
                c.fillStyle = '#fffcaf';
                c.fillRect(x, y, 1, 1);
                if (q > 0.88) c.fillRect(x - 1, y, 3, 1);
            }
        }
        c.globalAlpha = 1;
        if (zone === 'home' && dusk < 0.6)
            for (let [x0, y0, j] of [
                [392, 191, 0],
                [549, 252, 4],
                [252, 240, 2],
            ]) {
                const x = R(x0 + 20 * C(j + t * 0.71) + 6 * S(t * 2)),
                    y = R(y0 + 9 * S(t * 1.3 + j) + 2 * S(t * 4));
                let w = R(1.35 + S(t * 19));
                c.fillStyle = '#283649';
                c.fillRect(x, y, 1, 3);
                c.fillStyle = j === 4 ? '#ffe5f6' : '#fff885';
                c.fillRect(x - w, y - 1, w, 3);
                c.fillRect(x + 1, y - 1, w, 3);
            }
    }
    function cat(t) {
        const u = t % 28;
        const f = u < 8 ? 0 : u < 12 ? (u - 8) / 4 : u < 24 ? 1 : 1 - (u - 24) / 4;
        return [
            R(349 - 47 * f),
            R(264 + 5 * S(f * 3)),
            u < 6 || (u > 13 && u < 21) ? 'down' : u >= 12 ? 'right' : 'left',
            f > 0 && f < 1,
        ];
    }
    function target(x, y, t) {
        x = R(x);
        y = R(y);
        let r = 7 + R(S(t * 9)),
            dx;
        for (let i = -4; i <= 4; i++) {
            dx = R(r * Math.sqrt(1 - (i * i) / 16));
            c.fillStyle = '#3b2536a4';
            c.fillRect(x - dx - 1, y + i, 3, 3);
            c.fillRect(x + dx - 1, y + i, 3, 3);
        }
        for (let i = -4; i <= 4; i++) {
            dx = R(r * Math.sqrt(1 - (i * i) / 16));
            c.fillStyle = '#fff4ae';
            c.fillRect(x - dx, y + i, 2, 1);
            c.fillRect(x + dx, y + i, 2, 1);
        }
    }
    // Visiting the valley after the broadcast reveals where the pulse lives.
    const sources = {
        home: { home: [174, 117], solar: [215, 274], garden: [421, 277], atlas: [328, 114] },
        town: { exchange: [206, 75], rail: [534, 140], harbor: [517, 217] },
        forest: { hydro: [118, 149], vault: [300, 260], dish: [433, 125] },
    };
    function heartbeat(zone, t, s) {
        const chorus = s.outcome === 'chorus';
        const color = chorus ? '#97fff5' : '#ffd072';
        for (const [id, [x, y]] of Object.entries(sources[zone])) {
            if (id !== 'home' && id !== 'atlas' && !s.links.includes(id)) continue;
            const f = (t * 0.64 + (chorus ? 0 : (x + y) * 0.0015)) % 1;
            c.globalAlpha = (1 - f) * 0.65;
            glow(x, y, 18 + f * 32, color + '84');
            for (let i = 0; i < 100; i++) {
                const v = i * 0.06283;
                c.fillStyle = color;
                c.fillRect(R(x + C(v) * (11 + 24 * f)), R(y + S(v) * (5 + 11 * f) - 22 * f), 1, 1);
            }
            c.globalAlpha = 1;
        }
    }
    let dusk = 0,
        warm = 0;
    function draw(s, b, t, dt, particles) {
        const f = Math.min(1, dt * 4);
        dusk += (([0.02, 0, 0.12, 0.87][s.slot] ?? 0.87) - dusk) * f;
        warm += (([0.22, 0, 0.94, 0.33][s.slot] ?? 0.33) - warm) * f;
        c.setTransform(1, 0, 0, 1, dim.dx, dim.dy);
        c.fillStyle = '#122334';
        c.fillRect(-dim.dx, -dim.dy, screen.width, screen.height);
        const zone = b.zone;
        const player = () => Actors[s.body](c, R(b.x), R(b.y), t, b.dir, b.walk, b.act);
        if (zone === 'home') {
            Land.draw(c, t);
            Garage.draw(c, 63, 54, t, s.outcome === 'offline' ? 0 : s.health, +s.dog + +s.drone, s);
            Cottage.draw(c, 393, 27, t, dusk);
            WorkArt.draw(c, t, s);
            if (b.path.length) target(...b.path.at(-1), t);
            const [x, y, dir, walk] = cat(t);

            const behind = s.body !== 'drone' && b.y < 183;
            if (behind) player();
            Actors.erik(
                c,
                480,
                184,
                t,
                Math.hypot(b.x - 480, b.y - 184) < 60
                    ? b.x < 480
                        ? 'left'
                        : 'right'
                    : t % 9 < 6
                      ? 'down'
                      : 'left',
                false
            );
            Actors.cat(c, x, y, t, dir, walk);
            if (!behind && s.body !== 'drone') player();
        } else {
            const town = zone === 'town';
            (town ? Town : Forest).draw(c, t, s);
            if (b.path.length) target(...b.path.at(-1), t);
            const ny = town ? 210 : 201;
            if (b.y < ny && s.body !== 'drone') player();
            if (town) Actors.mira?.(c, 299, 210, t);
            else Actors.echo?.(c, 244, 201, t);
            if (b.y >= ny && s.body !== 'drone') player();
        }
        lighting(t, dusk, warm, zone, s);
        if (Rules.finals[s.outcome]) heartbeat(zone, t, s);
        if (s.body === 'drone') player();
        else if (dusk > 0.1) {
            // Recover some of the enamel highlights under the evening sky.
            c.globalAlpha = dusk * 0.7;
            player();
            c.globalAlpha = 1;
        }
        if (b.act) WorkArt.effect(c, b.task, b.progress, b.x, b.y);
        c.globalCompositeOperation = 'screen';
        c.globalAlpha = 0.18 + dusk * 0.7;
        glow(R(b.x), R(b.y) - 14, 28, '#46e7ff59');
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        for (let p of particles) {
            c.globalAlpha = Math.min(1, p.life * 3);
            c.fillStyle = p.color;
            c.fillRect(R(p.x), R(p.y), p.w, p.w);
            if (p.star) {
                c.fillRect(R(p.x) - 1, R(p.y), 3, 1);
                c.fillRect(R(p.x), R(p.y) - 1, 1, 3);
            }
        }
        c.globalAlpha = 1;
    }
    window.Scene = { draw, resize, place, toWorld, cat };
})();
