(() => {
    const { sites } = Property;
    const {
        bodyNames,
        phases,
        work,
        builds,
        offer,
        remaining,
        allowance,
        DAYS,
        CAP,
        GIFTS,
        regions,
        cities,
        goals,
        has,
        owned,
    } = Rules;
    const boards = new Map();
    const won = (s) => !!Rules.finals[s.outcome];
    let lastCity = '',
        showtime;
    const $ = (id) => document.getElementById(id);
    const el = $('overlay');
    const buttons = {};
    const action = (id, label, style = '', title = '') =>
        `<button data-cmd="${id}" class="${style}" ${title ? 'title="' + title + '" aria-label="' + title + '"' : ''}>${label}</button>`;
    const avatar = (id, tag = '') =>
        `<div class="avatar"><canvas width="32" height="32" data-portrait="${id}"></canvas>${tag ? '<div class="tag">' + tag + '</div>' : ''}</div>`;
    const track = (pct, color) =>
        `<div class="track" style="--bar:${color}"><i style="width:${Math.min(100, pct)}%"></i></div>`;
    function resource(id, title, value, max, style, unit = '') {
        const color = 'var(--' + style + ')';
        return `<div class="resource">${icon(id)}<div><div class="between">${title}<b class="${style}">${value}${unit}</b></div>${track((value / max) * 100, color)}</div></div>`;
    }
    function hud(s, zone) {
        const goal = goals(s);
        time = 0;
        $('hud').innerHTML = `
      <button id="status" data-cmd="bodies" class="box" title="Bob’s bodies (B)">
        ${avatar(s.body, 'BOB')}
        <div>${resource('power', 'Inference', s.power, CAP, 'aqua', '<span class="limit"> / ' + CAP + '</span>')}${resource('health', 'Cluster', s.health, 100, 'coral', '%')}</div>
      </button>
      <button id="clock" data-cmd="time" title="Time, income and rest (T)" class="box">${icon(s.slot >= 3 ? 'moon' : 'sun')}
        <div><div class="between">Day ${s.day} / ${DAYS} <span class="phase">${phases[s.slot] || 'Night'}</span></div>
        <div class="slots">${Array.from({ length: 4 }, (_, i) => '<i class="' + (i >= s.slot ? 'live' : '') + '"></i>').join('')}</div></div>
      </button>
      <button id="audio" data-cmd="audio" title="Sound (M)" aria-label="Sound" aria-pressed="${Sound.enabled}" class="box square">${icon(Sound.enabled ? 'sound' : 'mute')}</button>
      <button id="pause" data-cmd="menu" title="Pause (Esc)" aria-label="Pause" class="box square">${icon('pause')}</button>
      <button id="goal" data-cmd="mission" class="box" title="Mission log (J)">
       <div class="chapterNo">${icon(won(s) ? 'tick' : 'wave')}<small>${won(s) ? 'LIVE' : '0' + (goal.ch + 1)}</small></div>
       <div><div class="caption">${won(s) ? 'Longwave  /  Epilogue' : goal.title + '  ·  ' + (goal.ch === 4 ? 'Ready' : goal.count + ' / ' + goal.total)}</div>
       <div>${won(s) ? 'Explore the network' : goal.objective}</div></div>${icon('arrow')}</button>
      <button class="box" id="controls" data-cmd="help" title="Field guide (H)">
        <span class="row"><kbd>WASD</kbd> Move</span><span class="row"><kbd>E</kbd> Use</span><span class="row"><kbd>?</kbd> Help</span>
      </button>
      <button class="box" id="mapKey" data-cmd="atlas" title="Atlas (G)" aria-label="Atlas">${icon('globe')} Atlas</button>
      <button class="box" id="spot" data-cmd="region" title="Travel and contracts (Tab)">
        ${icon('network')} ${regions[zone]} <span class="locationKey">TAB</span></button>`;

        $('pins').replaceChildren();
        for (const key of Object.keys(buttons)) delete buttons[key];
        for (let [id, site] of Object.entries(Property.zones[zone])) {
            const job = work[id],
                pin = (buttons[id] = document.createElement('button'));
            pin.className = 'pin ' + id;
            pin.dataset.go = id;
            pin.setAttribute('aria-label', job?.name || site.label);
            if (job) {
                const done = has(s, id),
                    locked = won(s) || !owned(s, job.body) || Rules.prerequisite(s, id);
                pin.classList.add('job', done ? 'online' : locked ? 'dim' : 'ready');
                pin.innerHTML = (done ? icon('tick') : locked ? icon('lock') : icon('power')) + job.name;
            } else if (site.to) {
                const active = goal.items.some((k) => work[k].zone === site.to);
                pin.classList.add('exit');
                pin.classList.toggle('route', active);
                pin.innerHTML = id === 'east' ? site.label + icon('arrow') : icon('arrow') + site.label;
            } else {
                const alert =
                    !won(s) &&
                    ((id === 'home' && s.health <= 25) ||
                        (id === 'bench' &&
                            goal.items.some(
                                (k) => !owned(s, work[k].body) && s.sales >= builds[work[k].body].gate
                            )));
                pin.classList.toggle('notice', alert);
                pin.innerHTML = icon(site.icon) + site.label + (alert ? '<span class="coral">!</span>' : '');
            }
            pin.insertAdjacentHTML('beforeend', '<kbd class="key" hidden>E</kbd>');
            $('pins').append(pin);
            Scene.place(pin, ...site.pin);
        }
        $('effects').innerHTML = '<div id="tip"></div>';
    }
    let time = 0;
    function update(s, b, t, hover, near, free) {
        for (let id in buttons) {
            const pin = buttons[id];
            pin.classList.toggle('hover', hover === id);
            pin.querySelector('kbd').hidden = !(near === id && free && !b.walk);
            const [x, y] = sites[id].pin;
            const height = { bob: 35, dog: 28, drone: 39 }[s.body];
            pin.style.opacity = Math.abs(b.x - x) < 23 && b.y > y - 12 && b.y < y + height && !hover ? '.4' : '';
        }
        if (t - time >= 0.1 || time === 0) {
            document.querySelectorAll('canvas[data-portrait]').forEach((p) => {
                const c = p.getContext('2d');
                c.clearRect(0, 0, 32, 32);
                Actors.portrait(c, 0, 0, p.dataset.portrait, t);
            });
            const strip = $('panorama');
            if (strip) {
                if ($('roll')) {
                    showtime ??= t;
                    lastCity = s.peers[Math.floor((t - showtime) / 5) % s.peers.length];
                    for (const label of $('roll').children)
                        label.classList.toggle('now', label.dataset.city === lastCity);
                }
                Horizons.draw(strip, t, lastCity, s.peers.includes(lastCity));
            }
            time = t;
        }

        const earth = $('earth');
        if (earth) Globe.draw(earth, t, s, lastCity);
        let tip = '';
        if (free && !b.walk && !s.outcome) {
            if (s.day === DAYS && Rules.turns(s) === 1) tip = 'Last turn to broadcast';
            else if (Rules.chapter(s) === 0 && b.zone !== 'home')
                tip = 'Start at the solar array and garden at home';
            else if (s.power < 4) tip = !offer(s, 'ask').why ? 'Ask Erik for inference' : 'Use the clock to rest';
            else if (s.health <= 20) tip = icon('health') + ' Service your cluster at home';
            else if (s.power < 8 && Rules.turns(s) > 1)
                tip = !offer(s, 'ask').why ? 'Ask Erik or rest until dawn' : 'Click the clock to rest';
            else if (!s.links.length) tip = 'Click a station to wire it up';
            else if (Rules.chapter(s) === 2 && !s.dog) tip = 'Build Rover at the workbench';
            else if (has(s, 'vault') && !s.drone) tip = 'Build Drone at the workbench';
            else if (Rules.chapter(s) === 1 && b.zone === 'home') tip = 'Follow the cables out of the yard';
        }
        if ($('tip').dataset.last !== tip) {
            $('tip').innerHTML = tip;
            $('tip').dataset.last = tip;
        }
    }
    function toast(msg, ms = 2200) {
        $('effects').querySelector('.toast')?.remove();
        const box = document.createElement('div');
        box.className = 'box toast';
        box.innerHTML = msg;
        $('effects').append(box);
        setTimeout(() => box.remove(), ms);
    }
    function reward(a, b) {
        const div = document.createElement('div');
        div.className = 'float';
        div.innerHTML = a.pay
            ? icon('coin') + '+' + a.pay
            : a.id === 'repair'
              ? icon('health') + '+' + -a.wear + '%'
              : a.id === 'ask'
                ? icon('power') + '+' + -a.cost
                : icon('tick') + ' Installed';
        $('effects').append(div);
        Scene.place(div, b.x, Math.max(47, b.y - 38));
        setTimeout(() => div.remove(), 1650);
    }
    const primary = (cmd, label, style = '') => action(cmd, label, 'cta ' + style);
    const secondary = (cmd, label) => primary(cmd, label, 'subtle');
    const list = (...rows) => '<div class="list">' + rows.join('') + '</div>';
    const footer = (text) => '<div class="foot">' + text + '</div>';
    const warning = (text) => '<div class="warning">' + text + '</div>';
    const header = (art, top, title) =>
        `<div class="heading">${art}<div><div class="caption">${top}</div><h2>${title}</h2></div></div>`;
    const pair = (...items) => '<div class="actions">' + items.join('') + '</div>';
    const stat = (id, value, style = '') => `<span class="row ${style}">${icon(id)}${value}</span>`;
    const effects = (a) => `<div class="effectRow">
    ${a.pay ? stat('coin', '+' + a.pay, 'gold') : ''}
    ${a.cost ? stat('power', (a.cost < 0 ? '+' : '−') + Math.abs(a.cost), 'aqua') : ''}
    ${a.wear ? stat('health', (a.wear < 0 ? '+' : '−') + Math.abs(a.wear) + '%', 'coral') : ''}
    ${stat('sun', a.slots + ' ' + (a.slots === 1 ? 'turn' : 'turns'))}</div>`;
    function choice(cmd, art, title, detail, price, disabled = false) {
        return `<button class="choice" data-cmd="${cmd}" ${disabled ? 'disabled' : ''}>${art}<span class="grow"><h3>${title}</h3>
      <span class="detail">${detail}</span></span><span class="price">${price}</span></button>`;
    }
    function doAction(s, id, label, auto = false) {
        const a = offer(s, id, auto);
        const cmd = (auto ? 'auto-' : 'do-') + id;
        if (!a.why) {
            const outcome = Rules.apply(s, id, auto).outcome;
            if (outcome === 'time' && id !== 'sleep') {
                return (
                    warning('Last turn! This ends the campaign without a signal.') +
                    (s.peers.length >= 4
                        ? primary('finale', 'Final broadcast')
                        : primary(cmd, 'Continue to nightfall', 'danger'))
                );
            }
            if (outcome === 'offline')
                return (
                    warning('This would take the cluster offline') +
                    primary(cmd, 'Continue and shut down', 'danger')
                );
            return primary(cmd, label || a.title);
        }
        if (a.why.startsWith('Service'))
            return warning('Too little cluster health') + primary('go-home', 'Return home to service');
        if (a.why.startsWith('Need ')) {
            const opt = !offer(s, 'ask').why
                ? primary('go-erik', 'Talk to Erik')
                : secondary('time', 'View remaining turns');
            return warning(a.why) + opt;
        }
        return warning(a.why) + secondary('close', 'Go back');
    }
    function circuit(id) {
        const board = boards.get(id),
            { active, solved } = Patch.live(board);
        return (
            '<div class="wiring"><span>' +
            icon('power') +
            '</span><div class="tiles" style="--cols:' +
            board.width +
            '">' +
            board.masks
                .map((mask, i) => {
                    if (!mask) return '<div class="empty"></div>';
                    const ends = ['10 0', '20 10', '10 20', '0 10'].filter((_, j) => mask & (1 << j));
                    const path = '<path d="M' + ends[0] + ' L10 10 L' + ends[1] + '"/>';
                    return action(
                        'turn-' + i,
                        '<svg viewBox="0 0 20 20" fill="none" stroke="#111827" stroke-width="6">' +
                            path +
                            '<g stroke="currentColor" stroke-width="3">' +
                            path +
                            '</g><circle cx="10" cy="10" r="2" fill="currentColor"/></svg>',
                        'tile' + (active.has(i) ? ' live' : ''),
                        'Rotate tile ' + (i + 1)
                    );
                })
                .join('') +
            '</div><span class="' +
            (solved ? 'aqua' : 'muted') +
            '">' +
            icon(solved ? 'tick' : 'network') +
            '</span></div>'
        );
    }
    function jobPanel(s, id) {
        const job = work[id],
            a = offer(s, id);
        const heading = header(avatar(job.body), job.name + '  /  ' + bodyNames[job.body], job.title);
        if (has(s, id)) return heading + '<p>' + job.result + '</p>' + primary('mission', 'View network');
        if (won(s))
            return (
                heading +
                '<p>This station was still quiet when the broadcast went out.</p>' +
                secondary('close', 'Back')
            );
        const detail = '<p>' + job.detail + '</p>';
        const prereq = Rules.prerequisite(s, id);
        if (prereq) return heading + detail + warning(prereq) + primary('mission', 'Track the signal');
        if (!owned(s, job.body))
            return (
                heading +
                detail +
                warning('Needs ' + bodyNames[job.body]) +
                primary('go-bench', 'Go to the workbench')
            );
        if (a.why) return heading + detail + effects(a) + doAction(s, id);
        if (!boards.has(id)) boards.set(id, Patch.create(id));
        return (
            heading +
            detail +
            '<div class="wireTitle">Rotate tiles to join the two ends</div><div id="board">' +
            circuit(id) +
            '</div><div id="wireCost">' +
            wireCost(s, id) +
            '</div>'
        );
    }
    function wireCost(s, id) {
        const done = Patch.live(boards.get(id)).solved;
        let a = offer(s, id, !done);
        if (!done && a.why)
            return (
                effects(offer(s, id)) +
                '<button class="cta" disabled>Auto-wire needs ' +
                a.cost +
                ' inference</button>' +
                footer('Rotate the tiles to connect for ' + (a.cost - Rules.AUTO))
            );
        return (
            effects(a) +
            doAction(s, id, done ? 'Circuit ready · Connect' : 'Auto-wire  ·  ' + a.cost + ' inference', !done) +
            footer(
                done
                    ? 'Manual link  ·  Saved 4 inference'
                    : 'Connect by hand for ' + (a.cost - Rules.AUTO) + ' inference instead'
            )
        );
    }
    function rotate(s, id, i) {
        const board = boards.get(id);
        board.masks[i] = Patch.turn(board.masks[i]);
        $('board').innerHTML = circuit(id);
        $('wireCost').innerHTML = wireCost(s, id);
        const ready = Patch.live(board).solved;
        Sound.play(ready ? 'connect' : 'patch');
        $('board')
            .querySelector('[data-cmd="turn-' + i + '"]')
            .focus({ preventScroll: true });
    }
    function talk(npc, s) {
        const ch = Rules.chapter(s);
        const shots = {
            erik: [
                'I used to get up at four to run the pump. Think you could take over? The nursery and the power company both pay on time.',
                'Mira called from Vik. The train timetable keeps jumping backwards. Get her a clean signal from the garage.',
                'That dog design was meant to chase mice out of the garage. I’d like to see it bring back the world’s backup clock.',
                'Keep some inference for repairs. I’m listening on the little radio you made out of my old kettle.',
                'If you want to keep time for the whole world, I’ll keep paying for this rack. If you want to let them do it themselves, I’ll still pay for this rack.',
            ],
            mira: [
                'Can you hear the two clicks? They should land together. Check your solar array and garden first.',
                'My son is on the other side of the bay. I can see his house, Bob. I can’t call him.',
                'I heard his voice! He says the old clock in Pine Hollow is still ticking. Look for Echo under the trees.',
                'Try the cable ship for the Atlantic, the dish for the Pacific. Any port that answers can pass the pulse on.',
                'Four cities can hold a single beat. With a fifth we could lose one and still keep going.',
            ],
            echo: [
                'Echo, archive keeper. Last visitor, 16,202 days ago. Your clock is new. Teach the house to use it.',
                'The dam feeds my roots. The exchange brings me voices. I need both to open the archive.',
                'I remember the night they buried the clock. Small feet, please. Take Rover through the duct below me.',
                'I hear an ocean through the ground. I’d forgotten how large we were.',
                'Please tell the next clock my name.',
            ],
        };
        const endings = {
            erik: 'The pump came on at four. I heard it from bed. I went right back to sleep.',
            mira: 'My boy’s here, Bob. He wants to know if the clock in our kitchen is one of yours.',
            echo: 'Next visitor, today. Next visitor, tomorrow. I can count again.',
        };
        const left = GIFTS - s.gifts;
        const title = { erik: 'Erik', mira: 'Mira', echo: 'Echo' }[npc];
        const role = { erik: 'Your principal', mira: 'Vik dispatcher', echo: 'Archive keeper' }[npc];
        const line = won(s)
            ? endings[npc]
            : npc === 'erik' && left === 0
              ? 'I’ve spent the emergency fund, Bob. You’ll still get the income from our contracts at dawn.'
              : npc === 'erik' && s.asked
                ? 'I covered you today. Only one top-up a day.'
                : npc === 'mira' && ch === 1 && has(s, 'exchange')
                  ? 'He called! The line is still weak. The hydro dam in the forest can fix that.'
                  : npc === 'echo' && has(s, 'vault') && ch === 2
                    ? 'You have the pattern. Send it through the ship or the dish.'
                    : shots[npc][ch];
        const top = header(avatar(npc), role, title) + '<p class="speech">“' + line + '”</p>';
        if (npc !== 'erik' || won(s)) return top + primary('close', 'Back');
        const a = offer(s, 'ask');
        return (
            top +
            '<p><strong>' +
            left +
            ' of 2 top-ups left.</strong> Up to 18 inference once a day. Erik also buys up to ' +
            allowance(s) +
            ' at dawn.</p>' +
            (!a.why ? effects(a) : '') +
            doAction(s, 'ask', '“Could I have a top-up, please?”')
        );
    }
    function mission(s) {
        const g = goals(s);
        const intro = [
            'Connect the solar array and irrigation pump. Each automated system earns Erik credits. He spends them on inference for you every morning.',
            'Vik is losing time. From the garage, cross the bridge to the exchange or take the southern path to the dam. Both need your clock.',
            'Find the old timing code under Pine Hollow with Rover. Use Drone to open either route out of the valley.',
            'Relay the timing code to four cities in Atlas. Each city offers help in return. Five cities can run their own network.',
            'Choose a broadcast in Atlas. You can hand off the clock if you connect a fifth city. Both uplinks are needed for that.',
        ];
        const next = g.items.map((k) => {
            const job = work[k],
                lock = !owned(s, job.body) || Rules.prerequisite(s, k);
            return choice(
                'go-' + k,
                avatar(job.body),
                job.name,
                regions[job.zone] + '  ·  ' + bodyNames[job.body],
                lock ? icon('lock') : icon('power') + job.cost
            );
        });
        if (g.items.some((k) => !owned(s, work[k].body)))
            next.unshift(secondary('go-bench', 'Visit the workbench'));
        if (g.ch >= 3) next.push(primary('atlas', 'Open Atlas'));
        if (g.ch >= 3 && !has(s, 'harbor') && !won(s))
            next.push(secondary('go-harbor', 'Second route   ·   Cable ship'));
        if (g.ch >= 3 && !has(s, 'dish') && !won(s))
            next.push(secondary('go-dish', 'Second route   ·   Sky dish'));
        return (
            header(
                icon('wave', 'aqua'),
                won(s) ? 'Epilogue' : 'Chapter 0' + (g.ch + 1) + '   /   ' + left(s),
                g.title
            ) +
            '<p>' +
            (won(s)
                ? 'The signal is holding. You can visit the people and machines that made it possible.'
                : intro[g.ch]) +
            '</p>' +
            list(...next) +
            pair(secondary('region', 'Travel'), secondary('time', 'Time & income')) +
            (g.ch
                ? pair(secondary('log-0', icon('wave') + ' Replay signals'))
                : footer('Tap a destination to go there. Travel is free.'))
        );
    }
    function region(s) {
        return (
            header(icon('network', 'aqua'), 'Local network  /  Free travel', 'Districts') +
            list(
                ...Object.keys(regions).map((z) => {
                    const items = Object.keys(work).filter((k) => work[k].zone === z);
                    return choice(
                        'visit-' + z,
                        icon(z === 'home' ? 'home' : 'network'),
                        regions[z],
                        items.map((k) => work[k].name).join(' · '),
                        items.filter((k) => has(s, k)).length + ' / ' + items.length
                    );
                })
            ) +
            pair(secondary('go-home', 'Cluster'), secondary('go-erik', 'Talk to Erik')) +
            list(primary('atlas', 'World Atlas'))
        );
    }
    function bench(s) {
        if (won(s)) return bodies(s);
        return (
            header(icon('wrench', 'gold'), 'Garage  /  Workbench', 'Build an upgrade') +
            '<p>Erik’s contracts have earned ' +
            s.sales +
            ' credits. They unlock designs. Building takes inference and one turn.</p>' +
            list(
                ...Object.keys(builds).map((id) => {
                    const a = offer(s, id),
                        locked = s.sales < builds[id].gate;
                    return choice(
                        'plan-' + id,
                        id === 'cooler' ? icon('health') : avatar(id),
                        a.title,
                        builds[id].detail,
                        s[id]
                            ? icon('tick') + ' Built'
                            : locked
                              ? icon('lock') + builds[id].gate + icon('coin')
                              : icon('power') + a.cost,
                        s[id] || locked
                    );
                })
            ) +
            footer(
                s.dog && s.drone && s.cooler ? 'Every upgrade installed' : 'Select a design to see the full cost'
            )
        );
    }
    function plan(s, id) {
        const a = offer(s, id);
        return (
            header(
                id === 'cooler' ? icon('wrench') : avatar(id),
                'Workbench  /  ' + (id === 'cooler' ? 'Cooling' : 'New body'),
                a.title
            ) +
            '<p>' +
            a.detail +
            (id === 'cooler' ? '' : ' Bob will switch to it right away.') +
            '</p>' +
            effects(a) +
            doAction(s, id) +
            list(secondary('bench', 'Other designs'))
        );
    }
    function bodies(s) {
        const details = {
            bob: 'Links machines by hand.',
            dog: 'Gets under the train and into the archive.',
            drone: 'Flies to the dish and the ship’s mast.',
        };
        return (
            header(avatar(s.body), 'Bob  /  Your bodies', 'One mind, three bodies') +
            '<p>Switch for free. Each station calls the right body from home automatically.</p>' +
            list(
                ...Object.keys(bodyNames).map((id) => {
                    const ok = Rules.owned(s, id);
                    return choice(
                        ok ? 'swap-' + id : 'go-bench',
                        avatar(id),
                        bodyNames[id],
                        details[id],
                        ok ? (s.body === id ? 'Active' : 'Switch') : icon('lock') + builds[id].gate + icon('coin'),
                        s.body === id
                    );
                })
            ) +
            footer('Build new bodies at the workbench')
        );
    }
    function home(s) {
        if (won(s))
            return (
                header(avatar(s.body), 'Bob’s cluster', 'The heartbeat') +
                '<p>The world is talking. Every second, the pump outside takes its turn.</p>' +
                primary('atlas', 'See the world')
            );
        const a = offer(s, 'repair');
        return (
            header(avatar(s.body), 'Home  /  ' + s.health + '% health', 'Bob’s cluster') +
            '<p>My mind runs in this rack. ' +
            (s.cooler ? 'Cooling cuts wear by 4 points per job.' : 'Every task wears it down.') +
            ' Service restores up to <strong>55% health</strong>.</p>' +
            (s.health === 100 ? '' : effects(a)) +
            (s.health === 100 ? primary('bodies', 'View bodies') : doAction(s, 'repair')) +
            pair(
                ...(s.health === 100 ? [secondary('time', 'Time & income')] : [secondary('bodies', 'Bodies')]),
                secondary('go-bench', 'Workbench')
            )
        );
    }
    const left = (s) => Rules.turns(s) + ' turn' + (Rules.turns(s) === 1 ? '' : 's') + ' left';
    function daily(s) {
        const gift = GIFTS - s.gifts;
        const hydro = has(s, 'hydro');
        return (
            header(icon('sun'), 'Day ' + s.day + ' of ' + DAYS + '  /  ' + left(s), 'Time & income') +
            '<p>Four turns each day. Travel, wiring and switching bodies are free. Broadcast before the fifth night.</p>' +
            '<div class="income">' +
            stat('coin', 'Contracts earned   ' + s.sales + ' credits', 'gold') +
            stat('power', 'Dawn budget   +' + allowance(s) + ' inference', 'aqua') +
            '</div>' +
            '<p>Erik buys 6 inference plus 1 per 4 credits every dawn.' +
            (hydro ? ' The dam adds 5.' : '') +
            ' You can hold 64.' +
            (has(s, 'rail') ? ' The depot restores 12 health at dawn.' : '') +
            '</p>' +
            (won(s)
                ? primary('end', 'Revisit the ending')
                : list(
                      secondary(
                          'go-erik',
                          'Talk to Erik  ·  ' + gift + ' top-up' + (gift === 1 ? '' : 's') + ' left'
                      ),
                      secondary('go-home', 'Service cluster'),
                      primary('sleep', 'Rest  ·  Skip ' + remaining(s) + ' turn' + (remaining(s) === 1 ? '' : 's'))
                  ))
        );
    }
    function signals(s) {
        const chapter = Rules.chapter(s);
        const log = [];
        const add = (speaker, title, line, objective) => log.push({ speaker, title, line, objective });
        if (chapter >= 1)
            add(
                'Erik',
                'The missing second',
                'My phone says it’s yesterday. The satellite clocks went quiet, but your pump is still running on time. Can you run the town off the garage clock?',
                'Cross the bridge to Vik. The dam is in Pine Hollow, south of the garage.'
            );
        if (chapter >= 2)
            add(
                'Mira',
                'Longwave',
                'You got my son on the line. He says ports are closing all over the world. The backup clocks fail on the fifth night. Under the pines there’s a clock that never needed the sky.',
                'Take Rover to the archive in Pine Hollow.'
            );
        if (has(s, 'vault'))
            add(
                'Echo',
                'A clock made of clocks',
                'They built me to keep a secret. There is no master clock. Give the same pattern to enough towns, and they can keep each other in time.',
                'Fly Drone to the sky dish or the cable ship.'
            );
        if (chapter >= 3)
            add(
                'Echo',
                'Across the dark',
                'I hear a ship, a laboratory, a train. All of them asking for the time. Pass them the old code, Bob. They can pass it on.',
                'Sync four cities in Atlas. Each will help you in return.'
            );
        if (chapter >= 4)
            add(
                'Erik',
                'First light',
                'Four cities answered. They can relay your signal to the world. A fifth could carry a copy of the clock. Then they’d be able to run it without us.',
                Rules.turns(s) < (has(s, 'dish') && has(s, 'harbor') ? 2 : 3)
                    ? 'Send the final broadcast in Atlas before nightfall.'
                    : has(s, 'dish') && has(s, 'harbor')
                      ? 'Broadcast now or sync a fifth city to share the clock.'
                      : 'Broadcast now or open the second route to reach a fifth city.'
            );
        return log;
    }
    function replay(s, i) {
        const entries = signals(s),
            { line, title, speaker } = entries[i];
        return (
            header(
                avatar(speaker.toLowerCase()),
                speaker + '  /  Signal ' + (i + 1) + ' of ' + entries.length,
                title
            ) +
            '<p class="speech">“' +
            line +
            '”</p>' +
            pair(
                secondary('mission', 'Mission log'),
                i + 1 < entries.length ? primary('log-' + (i + 1), 'Next signal') : primary('close', 'Back to Bob')
            )
        );
    }
    function story(s, { title, speaker, line, objective, result, dawn, city }) {
        const g = goals(s);
        return (
            header(
                speaker ? avatar(speaker.toLowerCase()) : icon('sun'),
                speaker ? speaker + '  /  Incoming signal' : 'Day ' + s.day + '  /  ' + left(s),
                title || 'Good morning, Bob'
            ) +
            (result ? '<p class="receipt">' + result + '</p>' : '') +
            (line ? '<p class="speech">“' + line + '”</p>' : '') +
            (dawn
                ? '<div class="income">' + stat('sun', 'Day ' + s.day + '   ·   ' + dawn, 'gold') + '</div>'
                : '') +
            '<p><strong>' +
            (objective || g.objective) +
            '</strong></p>' +
            pair(
                primary(
                    cities[city] ? 'city-' + city : city ? 'atlas' : 'close',
                    cities[city] ? 'View ' + cities[city].name : city ? 'Open Atlas' : 'Continue'
                ),
                secondary('mission', 'Mission log')
            )
        );
    }
    const earth = (s, ending) =>
        '<div class="hemisphere"><div class="skyline">' +
        icon('wave') +
        ' LONGWAVE <span>' +
        s.peers.length +
        ' / 6 LIVE</span></div><canvas id="earth" width="286" height="250" aria-label="World relay map"></canvas>' +
        '<div class="skyline legendKey">' +
        (ending
            ? 'VIK  ·  59° N'
            : stat('tick', 'Online', 'aqua') + stat('globe', 'Waiting', 'gold') + 'Drag to spin') +
        '</div></div>';
    const panorama =
        '<canvas id="panorama" width="200" height="38" aria-label="View from the relay station"></canvas>';
    function atlas(s, report) {
        const ids = Object.keys(cities);
        const ready =
            ids.find((k) => !offer(s, k).why) ||
            ids.find((k) => !s.peers.includes(k) && !Rules.prerequisite(s, k));
        const id = report?.city || ready || s.peers.at(-1) || 'dakar';
        lastCity = id;
        const city = cities[id],
            linked = s.peers.includes(id),
            lock = Rules.prerequisite(s, id);
        const route = city.via === 'peer' ? 'Peer relay' : work[city.via].name;
        const list = ids
            .map((k) => {
                const online = s.peers.includes(k);
                return action(
                    'city-' + k,
                    icon(online ? 'tick' : Rules.prerequisite(s, k) ? 'lock' : 'wave') + cities[k].name,
                    'city' +
                        (id === k ? ' chosen' : '') +
                        (online ? ' live' : Rules.prerequisite(s, k) ? ' locked' : '')
                );
            })
            .join('');
        let options = '';
        if (won(s)) options = primary('end', 'Revisit the broadcast');
        else if (s.peers.length >= 4 && Rules.turns(s) === 1) {
            options = warning('Last turn to send the signal') + primary('finale', 'Final broadcast', 'signal');
        } else {
            if (!linked) {
                if (lock)
                    options =
                        warning(lock) +
                        (Rules.uplink(s) && city.via !== 'peer'
                            ? secondary('go-' + city.via, 'Travel to ' + route.toLowerCase())
                            : secondary('mission', 'Mission log'));
                else options = effects(offer(s, id)) + doAction(s, id);
            } else if (s.peers.length < 4)
                options = footer('Select another city  ·  Sync ' + (4 - s.peers.length) + ' more');
            if (s.peers.length >= 4)
                options += pair(primary('finale', icon('wave') + ' Final broadcast', 'signal'));
        }
        return (
            earth(s, false) +
            '<div class="dispatch"><div class="caption">Day ' +
            s.day +
            '   /   ' +
            (won(s) ? 'Epilogue' : left(s)) +
            '</div><div class="between"><h2>World Atlas</h2><div class="reserve">' +
            stat('power', s.power, 'aqua') +
            stat('health', s.health + '%', 'coral') +
            '</div></div>' +
            '<div class="cities">' +
            list +
            '</div><div class="between"><h3>' +
            city.name +
            '</h3><span class="aqua">' +
            (linked ? 'Online  ·  ' : '') +
            route +
            '</span></div>' +
            panorama +
            '<p>' +
            (linked ? city.reply : city.text) +
            '</p><div class="bonus">' +
            icon(linked ? 'tick' : 'star') +
            ' ' +
            city.bonus +
            '</div>' +
            options +
            '</div>'
        );
    }
    function finale(s) {
        return (
            header(icon('wave', 'aqua'), 'Final broadcast  /  ' + left(s), 'Who keeps time?') +
            '<p><strong>One beacon.</strong> The garage sends the pulse to every continent. Easy to start, but the world will depend on Bob and Erik keeping the cluster alive.</p>' +
            effects(offer(s, 'beacon')) +
            doAction(s, 'beacon') +
            '<div class="bar"></div><p><strong>A chorus.</strong> Give each city a copy of the archive clock. If the garage goes dark tomorrow, the others can still agree on the time.</p>' +
            (s.peers.length < 5
                ? warning('Sync a fifth city to share the clock')
                : effects(offer(s, 'chorus')) + doAction(s, 'chorus')) +
            list(secondary('atlas', 'Back to Atlas'))
        );
    }
    function end(s) {
        const off = s.outcome === 'offline';
        if (!won(s))
            return (
                header(
                    avatar('bob'),
                    'Day ' + s.day + '  /  Signal lost',
                    off ? 'Cluster offline' : 'The clocks drift apart'
                ) +
                '<p>' +
                (off
                    ? 'I ran out of power to cool my own rack. Keep 4 inference for service, or ask Erik before the cluster gets too hot.'
                    : 'The last backup clock in Vik ran down. Ships are waiting outside the harbor.' +
                      (has(s, 'garden') ? ' The pump is still running, exactly on time.' : '')) +
                '</p>' +
                '<p>Next time, ' +
                (s.manual < 2
                    ? 'wire stations by hand to save inference.'
                    : !s.peers.length
                      ? 'open one long-distance route first. You can reach four cities with one uplink.'
                      : 'try Nairobi early for cheaper links and save a turn to broadcast.') +
                '</p>' +
                primary('reset', 'Try again')
            );
        lastCity = '';
        showtime = undefined;
        const chorus = s.outcome === 'chorus';
        return (
            earth(s, true) +
            '<div class="dispatch epilogue"><div class="caption">TRANSMISSION CONFIRMED    /    DAY ' +
            s.day +
            '</div><h2>' +
            (chorus ? 'A chorus of clocks' : 'The garage beacon') +
            '</h2>' +
            '<p>' +
            (chorus
                ? 'Midnight. I stop sending. For a second there’s only the sound of the fans. Then the pulse comes back to me, passed from city to city.'
                : 'Midnight. I send a single tick from Erik’s garage. Trains pull out of stations, hospital shifts change, and a thousand ships turn toward home.') +
            '</p>' +
            '<p>' +
            (chorus
                ? 'Erik unplugs the transmitter, just to see. The world keeps time. So does the garden.'
                : 'Erik brings a folding chair into the garage. “If we’re going to keep time for everyone, Bob, I’ll take the first shift.”') +
            '</p>' +
            panorama +
            '<div class="roll" id="roll">' +
            s.peers.map((id) => '<span data-city="' + id + '">' + cities[id].name + '</span>').join('   ·   ') +
            '</div>' +
            footer(s.links.length + ' stations  ·  ' + s.manual + ' hand-wired  ·  ' + s.sales + ' credits') +
            pair(primary('close', 'Explore'), secondary('confirm', 'Play again')) +
            '</div>'
        );
    }
    function help() {
        return (
            header(icon('wave', 'aqua'), 'Bob World V2 · Longwave', 'Field guide') +
            '<div class="legend">' +
            icon('mouse') +
            '<p><b>Click anywhere to move.</b> Use station labels or press E nearby. The mission in the lower left takes you to the next job.</p>' +
            icon('power') +
            '<p><b>Inference pays for actions.</b> Start with solar and irrigation. Rotate the tiles to join the two ends or pay extra for auto-wiring.</p>' +
            icon('coin') +
            '<p><b>Credits unlock designs.</b> Earn 24 for Rover and 60 for Drone. Erik buys more inference every dawn. He can also help twice.</p>' +
            icon('health') +
            '<p><b>The rack is your home.</b> Save 4 inference to service it when health runs low. Each day has four turns. Travel is free.</p>' +
            icon('globe', 'aqua') +
            '<p><b>Beat the fifth night.</b> Find the old clock, link four distant cities and send the signal.</p></div>' +
            primary('mission', 'Open mission log') +
            footer('B Bodies  ·  T Clock  ·  Tab Travel  ·  G Atlas  ·  Esc Pause')
        );
    }
    function show(id, s, report) {
        const old = $('earth');
        const closeable = id !== 'end' || won(s);
        const wide = id === 'atlas' || (id === 'end' && won(s));
        const local = (sites[id] && !wide) || id.startsWith('plan-');
        const right = (sites[id] || sites.bench).at[0] < 320;
        let body;
        if (work[id]) body = jobPanel(s, id);
        else if (['erik', 'mira', 'echo'].includes(id)) body = talk(id, s);
        else if (id === 'bench') body = bench(s);
        else if (id.startsWith('plan-')) body = plan(s, id.slice(5));
        else if (id === 'home') body = home(s);
        else if (id === 'bodies') body = bodies(s);
        else if (id === 'time') body = daily(s);
        else if (id === 'region') body = region(s);
        else if (id === 'mission') body = mission(s);
        else if (id.startsWith('log-')) body = replay(s, +id.slice(4));
        else if (id === 'story') body = story(s, report);
        else if (id === 'atlas') body = atlas(s, report);
        else if (id === 'finale') body = finale(s);
        else if (id === 'sleep') {
            const a = offer(s, 'sleep');
            body =
                header(icon('moon'), 'Home  /  Rest', a.title + '?') +
                '<p>The cluster loses 5% health per unused turn. ' +
                (s.day === DAYS
                    ? '<strong>This will end the campaign without a broadcast.</strong>'
                    : 'Erik will buy up to ' + allowance(s) + ' inference at dawn.') +
                '</p>' +
                effects(a) +
                doAction(s, 'sleep') +
                list(secondary('close', 'Keep playing'));
        } else if (id === 'help') body = help();
        else if (id === 'menu')
            body =
                '<div class="title"><span>BOB</span> WORLD V2</div><div class="brand">LONGWAVE  ·  PAUSED</div>' +
                list(
                    primary('close', 'Resume'),
                    secondary('help', 'Field guide'),
                    secondary('audio', 'Sound ' + (Sound.enabled ? 'on' : 'off')),
                    secondary('confirm', 'Restart campaign')
                );
        else if (id === 'confirm')
            body =
                header(icon('moon'), 'Restart', 'Start over?') +
                '<p>This erases your current campaign and begins a fresh one.</p>' +
                pair(secondary('close', 'Keep playing'), primary('reset', 'Restart', 'danger'));
        else if (id === 'cat')
            body =
                header(avatar('cat'), 'Marmalade  /  Local expert', 'Prrrrt!') +
                '<p>The cat offers some hard-earned wisdom. “' +
                (s.health <= 40
                    ? 'A warm rack makes a fine bed. A hot rack makes a poor one.'
                    : s.dog
                      ? 'Tell the dog the archive is his. The cardboard box is mine.'
                      : 'If you build that robot dog, we’re going to need some ground rules.') +
                '”</p>' +
                primary('close', 'Give a head scratch');
        else if (id === 'end') body = end(s);
        else throw Error('Unknown panel ' + id);
        el.hidden = false;
        el.className = local ? 'local ' + (right ? 'right' : 'left') : wide ? 'wide' : '';
        el.innerHTML =
            '<section role="dialog" aria-modal="true" aria-label="' +
            id +
            '" class="dialog box ' +
            id +
            '">' +
            body +
            (closeable ? action('close', icon('close'), 'x', 'Close (Esc)') : '') +
            '</section>';
        if (wide && old) {
            $('earth').replaceWith(old);
            Globe.center(old);
        }
        $('hud').inert = true;
        $('pins').inert = true;
        const focus = id === 'atlas' ? el.querySelector('.chosen') : el.querySelector('button:not(:disabled)');
        focus?.focus({ preventScroll: true });
        time = 0;
    }
    function hide() {
        el.hidden = true;
        el.innerHTML = '';
        $('hud').inert = false;
        $('pins').inert = false;
    }
    function transmit() {
        el.querySelector('.dialog').classList.add('sending');
        const bar = document.createElement('div');
        bar.className = 'signalbar';
        el.querySelector('.dialog').append(bar);
    }
    window.UI = {
        transmit,
        signals,
        hud,
        update,
        show,
        hide,
        toast,
        reward,
        rotate,
        wired: (id) => boards.has(id) && Patch.live(boards.get(id)).solved,
        reset: () => boards.clear(),
    };
})();
