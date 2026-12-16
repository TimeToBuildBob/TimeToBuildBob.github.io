// The same signal path starts at the player's rack and ends at each new
// machine. Bits clockwise from north encode the sockets on a patch tile.
((root) => {
    'use strict';
    const paths = {
        solar: ['EEE', [1, 3]],
        garden: ['NEESE', [2, 3, 5]],
        exchange: ['ESENE', [1, 2, 4, 5]],
        hydro: ['ENEES', [1, 3, 4, 5]],
        rail: ['NEESSEEN', [2, 5, 6, 8]],
        vault: ['ESENNEES', [1, 4, 5, 6, 7]],
        dish: ['NESEESEN', [1, 2, 3, 5, 6, 7, 8]],
        harbor: ['SENNEESE', [0, 2, 3, 5, 6, 7, 8]],
    };
    const directions = 'NESW',
        delta = [
            [0, -1],
            [1, 0],
            [0, 1],
            [-1, 0],
        ];
    const turn = (m) => ((m << 1) & 15) | (m >> 3);
    function create(id) {
        const [steps, scramble] = paths[id];
        let x = 0,
            y = 1;
        const cells = [[x, y]];
        for (const char of steps) {
            const [dx, dy] = delta[directions.indexOf(char)];
            x += dx;
            y += dy;
            cells.push([x, y]);
        }
        const width = x + 1,
            masks = Array(width * 3).fill(0);
        cells.forEach(([a, b], i) => {
            const enter = (directions.indexOf(steps[i - 1] || 'E') + 2) % 4,
                exit = directions.indexOf(steps[i] || 'E');
            let mask = (1 << enter) | (1 << exit);
            if (scramble.includes(i)) for (let j = 0; j < (i % 3 === 0 ? 1 : 3); j++) mask = turn(mask);
            masks[b * width + a] = mask;
        });
        return { id, width, masks };
    }
    function live({ width: w, masks }) {
        const active = new Set();
        if (masks[w] & 8) active.add(w);
        for (const i of active) {
            for (let j = 0; j < 4; j++)
                if (masks[i] & (1 << j)) {
                    const x = (i % w) + delta[j][0],
                        y = Math.floor(i / w) + delta[j][1],
                        k = x + y * w;
                    if (x >= 0 && x < w && masks[k] & (1 << ((j + 2) % 4))) active.add(k);
                }
        }
        return { active, solved: active.has(2 * w - 1) && !!(masks[2 * w - 1] & 2) };
    }
    root.Patch = { create, turn, live };
})(globalThis);
