// Property layout and navigation are kept separate from the economy and art.
// Positions refer to contact with the ground, or the ground below a drone.
(() => {
    const yard = {
        bench: {
            label: 'Workbench',
            at: [106, 162],
            pin: [104, 92],
            hit: [78, 93, 135, 148],
            face: 'up',
            icon: 'wrench',
        },
        home: {
            label: 'Home',
            at: [174, 173],
            pin: [174, 86],
            hit: [144, 89, 253, 152],
            face: 'up',
            icon: 'home',
        },
        erik: {
            label: 'Erik',
            at: [449, 187],
            pin: [480, 143],
            hit: [464, 144, 495, 186],
            face: 'right',
            icon: 'chat',
        },
        atlas: {
            label: 'Atlas',
            icon: 'globe',
            at: [328, 178],
            pin: [328, 87],
            hit: [294, 86, 365, 164],
            face: 'up',
        },
        solar: { at: [235, 284], pin: [154, 239], hit: [84, 237, 228, 309], face: 'left' },
        garden: { at: [399, 269], pin: [482, 238], hit: [408, 230, 561, 314], face: 'right' },
        east: { label: 'Vik Harbor', to: 'town', at: [624, 205], pin: [593, 184], hit: [567, 181, 864, 222] },
        south: { label: 'Pine Hollow', to: 'forest', at: [320, 348], pin: [330, 321], hit: [307, 319, 371, 392] },
    };
    const zones = {
        home: yard,
        town: {
            ...Town.sites,
            mira: {
                at: [280, 216],
                label: 'Mira',
                icon: 'chat',
                pin: [299, 167],
                hit: [288, 170, 311, 215],
                face: 'right',
            },
            west: { label: 'Home', to: 'home', at: [12, 205], pin: [39, 173], hit: [-224, 173, 86, 222] },
        },
        forest: {
            ...Forest.sites,
            echo: {
                at: [265, 201],
                label: 'Echo',
                icon: 'chat',
                pin: [244, 163],
                hit: [231, 169, 256, 207],
                face: 'left',
            },
            north: { label: 'Home', to: 'home', at: [320, 16], pin: [320, 55], hit: [300, -25, 344, 62] },
        },
    };
    const spawns = { town: [65, 205], forest: [320, 90], east: [549, 205], south: [329, 304], home: [174, 173] };
    const sites = Object.assign({}, ...Object.values(zones));
    const zoneOf = (id) => Object.keys(zones).find((zone) => zones[zone][id]);
    const inRect = (x, y, [x1, y1, x2, y2]) => x >= x1 && x <= x2 && y >= y1 && y <= y2;
    const lawn = [
        [58, 196, 566, 229],
        [83, 152, 240, 201],
        [264, 163, 390, 211],
        [292, 170, 554, 205],
        [374, 110, 388, 175],
        [271, 105, 393, 122],
        [273, 115, 293, 179],
        [238, 209, 408, 316],
        [224, 245, 251, 315],
        [307, 312, 371, 350],
        [389, 224, 562, 234],
        [408, 310, 560, 317],
        [561, 202, 629, 211],
        [563, 226, 573, 288],
        [64, 200, 77, 264],
    ];
    const solids = [
        [261, 187, 276, 196],
        [423, 179, 437, 189],
        [472, 174, 488, 185],
        [390, 161, 423, 171],
        [524, 160, 554, 176],
        [508, 178, 525, 188],
        [313, 238, 349, 252],
        [271, 142, 294, 155],
        [397, 302, 410, 315],
        [233, 309, 268, 320],
        [78, 226, 174, 240],
        [551, 228, 585, 237],
    ];
    function can(x, y, body, zone = 'home') {
        if (zone === 'forest') return Forest.can(x, y, body);
        if (zone === 'town') return Town.can(x, y, body);
        if (body === 'drone') return inRect(x, y, [41, 58, 626, 350]);
        return lawn.some((r) => inRect(x, y, r)) && !solids.some((r) => inRect(x, y, r));
    }
    function destination(id, body) {
        const site = sites[id];
        return site.edge && !can(...site.at, body, zoneOf(id)) ? site.edge : site.at;
    }
    // Raster search. Clicks in blocked terrain snap to the nearest reachable point.
    const W = 161,
        H = 91,
        cell = 4;
    const point = (i) => [(i % W) * cell, Math.floor(i / W) * cell];
    const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const grids = {};
    function grid(body, zone) {
        const key = zone + body;
        if (!grids[key]) grids[key] = Uint8Array.from({ length: W * H }, (_, i) => +can(...point(i), body, zone));
        return grids[key];
    }
    function clear(a, b, body, zone) {
        const len = Math.ceil(distance(a, b));
        for (let i = 1; i <= len; i++)
            if (!can(a[0] + ((b[0] - a[0]) * i) / len, a[1] + ((b[1] - a[1]) * i) / len, body, zone)) return false;
        return true;
    }
    function route(from, to, body, zone = 'home') {
        if (clear(from, to, body, zone)) return [to];
        const walk = grid(body, zone);
        let first = 0,
            dist = Infinity;
        for (let i = 0; i < walk.length; i++)
            if (walk[i]) {
                const d = distance(from, point(i));
                if (d < dist) {
                    dist = d;
                    first = i;
                }
            }
        const prev = new Int32Array(W * H),
            queue = [first];
        prev[first] = -1;
        let best = first;
        dist = Infinity;
        for (let k = 0; k < queue.length; k++) {
            const i = queue[k],
                d = distance(point(i), to);
            if (d < dist) {
                dist = d;
                best = i;
            }
            if (d < 1) break;
            for (let adj of [i - 1, i + 1, i - W, i + W])
                if (walk[adj] && !prev[adj]) {
                    prev[adj] = i;
                    queue.push(adj);
                }
        }
        const raw = [];
        if (can(...to, body, zone) && clear(point(best), to, body, zone)) raw.push(to);
        for (let i = best; i > 0; i = prev[i]) raw.push(point(i));
        const path = [];
        let a = from;
        while (raw.length) {
            let j = 0;
            while (j < raw.length - 1 && !clear(a, raw[j], body, zone)) j++;
            path.push((a = raw[j]));
            raw.length = j;
        }
        return path;
    }
    window.Property = { sites, zones, zoneOf, spawns, can, destination, route, distance, inRect };
})();
