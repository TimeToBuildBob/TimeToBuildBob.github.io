(() => {
    'use strict';
    const { sites, route, can, distance, inRect, destination } = Property;
    const $ = (id) => document.getElementById(id);
    const scene = $('scene'),
        keys = new Set();
    const SAVE = 'bob-world-v1-longwave',
        MUTE = 'bob-world-v1-mute';
    const b = { zone: 'home', x: 174, y: 173, dir: 'down', walk: false, act: false, path: [] };
    const particles = [];
    let s = Rules.fresh(),
        panel = '',
        hover = '',
        near = '',
        arrival = null,
        busy = false;
    let queued = null;
    let previous = 0,
        t = 0,
        lastStep = 0,
        jobDelay = 0,
        jobDone;
    function save() {
        try {
            localStorage.setItem(SAVE, JSON.stringify({ s, zone: b.zone, x: b.x, y: b.y, dir: b.dir }));
        } catch {}
    }
    function load() {
        try {
            Sound.enabled = localStorage.getItem(MUTE) !== '1';
            const data = JSON.parse(localStorage.getItem(SAVE));
            if (
                data &&
                Property.zones[data.zone] &&
                can(data.x, data.y, data.s.body, data.zone) &&
                Rules.owned(data.s, data.s.body) &&
                data.s.day >= 1 &&
                data.s.day <= Rules.DAYS
            ) {
                Rules.offers(data.s);
                s = data.s;
                b.zone = data.zone;
                b.x = data.x;
                b.y = data.y;
                b.dir = data.dir;
            }
        } catch {}
    }
    function refresh() {
        UI.hud(s, b.zone);
        audioState();
        Sound.time(s.slot);
        if (panel === 'menu' || panel === 'confirm') {
            Scene.draw(s, b, t, 0, particles);
            UI.update(s, b, t, '', '', false);
        }
    }
    function reset() {
        s = Rules.fresh();
        UI.reset();
        Object.assign(b, { zone: 'home', x: 174, y: 173, dir: 'down', walk: false, act: false, path: [] });
        particles.length = 0;
        hover = '';
        arrival = null;
        hide();
        refresh();
        save();
        Sound.play('chime');
    }
    function stop() {
        b.path.length = 0;
        arrival = null;
        b.walk = false;
    }
    function audioState() {
        Sound.place(
            ['atlas', 'finale', 'end'].includes(panel) ? 'atlas' : b.zone,
            Rules.chapter(s),
            s.peers.length
        );
        Sound.pause(document.hidden || panel === 'menu' || panel === 'confirm');
    }
    function show(id, report) {
        queued = null;
        stop();
        keys.clear();
        hover = '';
        panel = id;
        UI.show(id, s, report);
        audioState();
        if (!['end', 'story'].includes(id)) Sound.play(id === 'cat' ? 'cat' : 'open');
    }
    function hide() {
        panel = '';
        UI.hide();
        audioState();
        hover = '';
        scene.style.cursor = '';
    }
    function dismiss() {
        if (panel !== 'end' || Rules.finals[s.outcome]) {
            hide();
            Sound.play('close');
        }
    }
    function delay(seconds, callback) {
        busy = true;
        jobDelay = seconds;
        jobDone = callback;
    }
    function spark(x, y, color, n = 18, star = true) {
        for (let i = 0; i < n; ++i) {
            const a = (i * 6.28) / n,
                speed = 9 + Math.random() * 34;
            particles.push({
                x,
                y,
                vx: speed * Math.cos(a),
                vy: speed * Math.sin(a) - 18,
                w: 1 + (i % 3 === 0),
                life: 0.42 + Math.random() * 0.32,
                color,
                star: star && i % 2 === 0,
            });
        }
    }
    function walkTo(point, callback) {
        keys.clear();
        b.path = route([b.x, b.y], point, s.body, b.zone);
        arrival = callback;
        Sound.play(s.body === 'drone' ? 'fly' : 'click');
    }
    function equip(body, then) {
        if (!Rules.owned(s, body)) return;
        if (body === s.body) return then();
        s = { ...s, body };
        if (!can(b.x, b.y, body, b.zone)) [b.x, b.y] = Property.spawns[b.zone];
        b.dir = 'down';
        spark(b.x, b.y - 14, '#5dfff6');
        Sound.play('swap');
        refresh();
        save();
        delay(0.21, then);
    }
    function visit(zone, from) {
        if (panel) hide();
        stop();
        keys.clear();
        hover = '';
        near = '';
        particles.length = 0;
        b.zone = zone;
        [b.x, b.y] = Property.spawns[from === 'west' ? 'east' : from === 'north' ? 'south' : zone];
        b.dir = from === 'west' ? 'left' : from === 'north' ? 'up' : zone === 'town' ? 'right' : 'down';
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
            scene.animate([{ filter: 'brightness(.4) saturate(.5)' }, { filter: 'none' }], {
                duration: 420,
                easing: 'ease-out',
            });
        Sound.play('travel');
        refresh();
        save();
    }
    function go(id) {
        if (panel) hide();
        if (id === 'spares') return show('bodies');
        if (id === 'cat') {
            const [x, y] = Scene.cat(t);
            return walkTo([x, y + 10], () => show('cat'));
        }
        const site = sites[id],
            zone = Property.zoneOf(id),
            job = Rules.work[id];
        if (zone !== b.zone) visit(zone);
        const travel = () =>
            walkTo(destination(id, s.body), () => {
                if (site.to) return visit(site.to, id);
                b.dir = site.face;
                show(id);
            });
        if (job && !Rules.has(s, id) && Rules.owned(s, job.body)) equip(job.body, travel);
        else travel();
    }
    function reportFor(old, id, a) {
        const chapter = Rules.chapter(s);
        let story = {},
            result = '';
        const city = Rules.cities[id],
            job = Rules.work[id];
        if (job) result = job.result + '  +' + a.pay + ' credits.';
        if (city) result = city.name + '  ·  ' + city.reply;
        if (id === 'repair') result = 'Cluster serviced  ·  ' + s.health + '% health';
        if (id === 'ask') result = 'Erik bought you ' + -a.cost + ' inference.';
        if (Rules.builds[id])
            result =
                id === 'cooler'
                    ? 'Cooling installed  ·  4 less wear per task'
                    : Rules.bodyNames[id] + ' online  ·  Press B to change bodies';
        if (Rules.chapter(old) !== chapter || id === 'vault') story = UI.signals(s).at(-1);
        const dawn = old.day !== s.day;
        const before = Math.min(Rules.CAP, old.power - a.cost + (['dakar', 'mumbai'].includes(id) ? 10 : 0));
        return {
            ...story,
            result,
            city: city ? id : chapter >= 3 ? 'atlas' : '',
            dawn: dawn
                ? '+' +
                  (s.power - before) +
                  ' inference' +
                  (Rules.has(s, 'rail') ? '   ·   Filters delivered' : '')
                : '',
        };
    }
    function perform(id, auto = false) {
        const a = Rules.offer(s, id, auto);
        if (a.why) return Sound.play('error');
        const site = a.need
            ? id
            : Rules.builds[id]
              ? 'bench'
              : id === 'ask'
                ? 'erik'
                : id === 'repair'
                  ? 'home'
                  : '';
        if (
            site &&
            (b.zone !== Property.zoneOf(site) ||
                distance([b.x, b.y], sites[site].at) > 1 ||
                (a.need && a.need !== s.body))
        )
            return go(site);
        if (a.need && !auto && !UI.wired(id)) return;
        const city = Rules.cities[id],
            final = Rules.finals[id];
        if (city || final) UI.transmit();
        else hide();
        keys.clear();
        stop();
        b.act = !city && !final;
        b.task = id;
        b.progress = 0;
        Sound.play(a.pay ? 'work' : Rules.builds[id] ? 'build' : city ? 'signal' : final ? 'broadcast' : id);
        const color = a.pay ? '#ffeb8c' : id === 'repair' ? '#ffb59d' : '#78fff4';
        spark(b.x, b.y - 17, color, 16);
        delay(0.53, () => {
            const old = s;
            s = Rules.apply(s, id, auto);
            b.act = false;
            b.dir = 'down';
            refresh();
            save();
            if (s.outcome) {
                if (final) for (let x = 45; x < 640; x += 60) spark(x, 98 + 42 * Math.sin(x), '#ffdf67', 25);
                Sound.play(final ? 'win' : 'fail');
                return show('end');
            }
            const report = reportFor(old, id, a);
            if (report.title || report.dawn) {
                Sound.play(report.title ? 'story' : 'chime');
                return show('story', report);
            }
            if (city) return show('atlas', { city: id });
            UI.reward(a, b);
            spark(b.x, b.y - 20, color);
            if (a.pay) {
                Sound.play('coins');
                UI.toast(Rules.work[id].result, 3400);
            } else if (id === 'ask') UI.toast('Erik  ·  “Of course, Bob. Make it count.”');
            else UI.toast(report.result);
        });
    }
    function command(id) {
        if (id === 'audio') {
            const on = Sound.toggle();
            try {
                localStorage.setItem(MUTE, +!on + '');
            } catch {}
            refresh();
            if (panel === 'menu') UI.show('menu', s);
            return;
        }
        if (busy) return;
        if (id === 'reset') reset();
        else if (id === 'close') {
            hide();
            Sound.play('close');
        } else if (id.startsWith('do-')) perform(id.slice(3));
        else if (id.startsWith('auto-')) perform(id.slice(5), true);
        else if (id.startsWith('city-')) show('atlas', { city: id.slice(5) });
        else if (id.startsWith('visit-')) visit(id.slice(6));
        else if (id.startsWith('turn-')) UI.rotate(s, panel, +id.slice(5));
        else if (id.startsWith('go-')) go(id.slice(3));
        else if (id.startsWith('swap-')) {
            hide();
            equip(id.slice(5), () => UI.toast(Rules.bodyNames[s.body] + ' online'));
        } else show(id);
    }
    function hit(x, y) {
        if (
            b.zone === 'home' &&
            (s.dog || s.drone) &&
            inRect(x, y, [198, 143, 221 + 24 * (s.dog && s.drone), 161])
        )
            return 'spares';
        for (let [id, site] of Object.entries(Property.zones[b.zone])) if (inRect(x, y, site.hit)) return id;
        const [cx, cy] = Scene.cat(t);
        return b.zone === 'home' && distance([x, y], [cx, cy - 7]) < 12 ? 'cat' : '';
    }
    function nearby() {
        let id = '',
            min = 24;
        for (let [key, site] of Object.entries(Property.zones[b.zone])) {
            const d = distance([b.x, b.y], destination(key, s.body));
            if (d < min) {
                id = key;
                min = d;
            }
        }
        if (b.zone === 'home' && distance([b.x, b.y], Scene.cat(t)) < Math.min(min, 17)) id = 'cat';
        return id;
    }
    function face(dx, dy) {
        if (!dx && !dy) return;
        b.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    }
    function move(dt) {
        b.walk = false;
        const speed = s.body === 'drone' ? 300 : s.body === 'dog' ? 251 : 205;
        let dx = +keys.has('d') - keys.has('a'),
            dy = +keys.has('s') - keys.has('w');
        if (dx || dy) {
            face(dx, dy);
            const step = (dt * speed * 0.67) / Math.hypot(dx, dy),
                n = Math.ceil(step);
            for (let i = 0; i < n; i++) {
                const x = b.x + (dx * step) / n,
                    y = b.y + (dy * step) / n;
                if (dx && can(x, b.y, s.body, b.zone)) {
                    b.x = x;
                    b.walk = true;
                }
                if (dy && can(b.x, y, s.body, b.zone)) {
                    b.y = y;
                    b.walk = true;
                }
            }
            for (const [id, site] of Object.entries(Property.zones[b.zone])) {
                if (site.to && inRect(b.x, b.y, site.hit)) {
                    if (
                        (id === 'east' && dx > 0 && b.x > 618) ||
                        (id === 'west' && dx < 0 && b.x < 18) ||
                        (id === 'south' && dy > 0 && b.y > 340) ||
                        (id === 'north' && dy < 0 && b.y < 22)
                    )
                        return visit(site.to, id);
                }
            }
        } else if (b.path.length) {
            let step = dt * speed;
            while (step > 0 && b.path.length) {
                const [x, y] = b.path[0];
                dx = x - b.x;
                dy = y - b.y;
                const len = Math.hypot(dx, dy);
                face(dx, dy);
                if (len <= step) {
                    b.x = x;
                    b.y = y;
                    b.path.shift();
                } else {
                    b.x += (step * dx) / len;
                    b.y += (step * dy) / len;
                }
                step -= len;
            }
            b.walk = !!b.path.length;
            if (!b.walk) {
                const fn = arrival;
                arrival = null;
                if (fn) fn();
            }
        }
        if (b.walk && s.body !== 'drone' && t - lastStep > (s.body === 'dog' ? 0.15 : 0.19)) {
            lastStep = t;
            Sound.play('step');
            if (b.y > 198) spark(b.x, b.y - 1, '#ffecaa88', 2, false);
        }
    }
    const motion = {
        arrowup: 'w',
        arrowdown: 's',
        arrowleft: 'a',
        arrowright: 'd',
        w: 'w',
        a: 'a',
        s: 's',
        d: 'd',
    };
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const k = e.key.toLowerCase();
        Sound.start();
        if (k === 'm' && !e.repeat) {
            command('audio');
            return;
        }
        if (e.repeat && ['e', 'enter', ' '].includes(k)) {
            e.preventDefault();
            return;
        }
        if (busy) {
            e.preventDefault();
            return;
        }
        if (k === 'escape' && !e.repeat) {
            if (panel) dismiss();
            else show('menu');
            return;
        }
        if (panel) {
            const btn = [...$('overlay').querySelectorAll('button:not(:disabled)')];
            const i = btn.indexOf(document.activeElement);
            if (motion[k] || k === 'tab') {
                e.preventDefault();
                const d = motion[k] === 'a' || motion[k] === 'w' || e.shiftKey ? -1 : 1;
                btn[(i + d + btn.length) % btn.length].focus();
            } else if ((k === 'e' || k === 'enter' || k === ' ') && !e.repeat) {
                e.preventDefault();
                (btn[i] || btn[0])?.click();
            }
            return;
        }
        if (k === 'tab') {
            e.preventDefault();
            if (!e.repeat) show('region');
            return;
        }
        if (motion[k]) {
            e.preventDefault();
            if (!keys.has(motion[k])) {
                stop();
                keys.add(motion[k]);
                document.activeElement?.blur();
            }
        } else if (!e.repeat) {
            if (k === 'b') show('bodies');
            if (k === 'g') show('atlas');
            if (k === 'j') show('mission');
            if (k === '?' || k === 'h') show('help');
            if (k === 't') show('time');
            if (k === 'e' || (k === ' ' && document.activeElement === document.body)) {
                e.preventDefault();
                if (near) go(near);
                else UI.toast('Move closer or click a place to visit', 1700);
            }
        }
    });
    document.addEventListener('keyup', (e) => keys.delete(motion[e.key.toLowerCase()]));
    window.addEventListener('blur', () => keys.clear());
    document.addEventListener('visibilitychange', audioState);
    document.addEventListener('pointerdown', () => Sound.start(), true);
    let drag = null;
    document.addEventListener('pointerdown', (e) => {
        if (busy || e.target.id !== 'earth') return;
        const rect = e.target.getBoundingClientRect();
        drag = { x: e.clientX, dx: 0, rect };
        e.target.setPointerCapture(e.pointerId);
    });
    document.addEventListener('pointercancel', () => (drag = null));
    document.addEventListener('pointerup', (e) => {
        if (!drag) return;
        const { rect, dx } = drag;
        drag = null;
        if (dx > 4 || panel !== 'atlas' || e.target.id !== 'earth') return;
        const id = Globe.pick(
            e.target,
            ((e.clientX - rect.left) * e.target.width) / rect.width,
            ((e.clientY - rect.top) * e.target.height) / rect.height
        );
        if (id) show('atlas', { city: id });
    });
    document.addEventListener('pointermove', (e) => {
        if (drag && e.target.id === 'earth') {
            const dx = e.clientX - drag.x;
            drag.x = e.clientX;
            drag.dx += Math.abs(dx);
            Globe.drag(e.target, (dx * e.target.width) / drag.rect.width);
        }
        if (panel || busy) return;
        if (e.target === scene) {
            hover = hit(...Scene.toWorld(e.clientX, e.clientY));
            scene.style.cursor = hover ? 'pointer' : 'crosshair';
        } else hover = e.target.closest('button')?.dataset.go || '';
    });
    document.addEventListener('click', (e) => {
        if (busy && panel) return;
        const button = e.target.closest('button');
        if (button?.dataset.cmd) {
            command(button.dataset.cmd);
            return;
        }
        if (panel) {
            if (e.target === $('overlay')) dismiss();
            return;
        }
        if (button?.dataset.go || e.target === scene) {
            const p = Scene.toWorld(e.clientX, e.clientY);
            const id = button?.dataset.go || hit(...p);
            const visit = () => (id ? go(id) : walkTo(p, null));
            if (busy) queued = visit;
            else visit();
        }
    });
    function animate(now) {
        const dt = Math.max(0.001, Math.min(0.05, (now - previous) / 1000));
        previous = now;
        if (panel !== 'menu' && panel !== 'confirm') {
            t += dt;
            if (busy) {
                jobDelay -= dt;
                if (b.act) b.progress = Math.min(1, 1 - jobDelay / 0.53);
                if (jobDelay <= 0) {
                    busy = false;
                    const fn = jobDone;
                    jobDone = null;
                    fn();
                    if (queued && !panel && !busy) {
                        const visit = queued;
                        queued = null;
                        visit();
                    }
                }
            } else if (!panel) move(dt);
            near = nearby();
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if (p.life <= 0) {
                    particles.splice(i, 1);
                    continue;
                }
                p.x += dt * p.vx;
                p.y += dt * p.vy;
                p.vy += dt * 70;
            }
            Scene.draw(s, b, t, dt, particles);
            UI.update(s, b, t, hover, near, !panel && !busy);
        }
        requestAnimationFrame(animate);
    }
    load();
    Scene.resize();
    refresh();
    if (s.outcome) show('end');
    window.addEventListener('resize', () => {
        Scene.resize();
        refresh();
    });
    requestAnimationFrame(animate);
})();
