// Longwave. Actions are pure, discrete decisions. Routes, puzzles, and the
// clock animation are clients of this simulation, never sources of time.
((root) => {
    'use strict';
    const DAYS = 5,
        SLOTS = 4,
        CAP = 64,
        GIFTS = 2,
        AUTO = 4;
    const phases = ['Morning', 'Noon', 'Afternoon', 'Evening'];
    const bodyNames = { bob: 'Walker', dog: 'Rover', drone: 'Drone' };
    const regions = { home: 'Homestead', town: 'Vik Harbor', forest: 'Pine Hollow' };
    const work = {
        solar: {
            zone: 'home',
            name: 'Solar array',
            title: 'Track the sun',
            body: 'bob',
            cost: 6,
            pay: 12,
            wear: 10,
            detail: 'Link the panel motors to my clock. Erik can sell surplus power back to the grid.',
            result: 'Panels follow the light. The first kilowatt went to the house across the bridge.',
        },
        garden: {
            zone: 'home',
            name: 'Garden',
            title: 'Automate irrigation',
            body: 'bob',
            cost: 6,
            pay: 12,
            wear: 10,
            detail: 'Give the pump a schedule. The nursery will pay Erik to grow seedlings through the night.',
            result: 'The pump hands off from bed to bed. Even the cat has learned the schedule.',
        },
        exchange: {
            zone: 'town',
            name: 'Exchange',
            title: 'Bring Vik online',
            body: 'bob',
            cost: 9,
            pay: 20,
            wear: 10,
            detail: 'Patch the town switchboard into my clock. The port will pay Erik for carrying its calls.',
            result: 'A voice crackles in Mira’s headset. “Mum? Can you hear me?”',
        },
        hydro: {
            zone: 'forest',
            name: 'Hydro dam',
            title: 'Balance the turbines',
            body: 'bob',
            cost: 9,
            pay: 16,
            wear: 10,
            detail: 'The generators keep slipping out of step. Sync them to the garage and earn a power contract. Also adds 5 inference at dawn.',
            result: 'Two turbines beat together. Power reaches the dark windows across the river.',
        },
        rail: {
            zone: 'town',
            name: 'Maglev',
            title: 'Wake the freight line',
            body: 'dog',
            cost: 8,
            pay: 24,
            wear: 10,
            optional: true,
            detail: 'Crawl beneath the train and reset its service clock. The depot will send spare filters. Restore 12 health at every dawn.',
            result: 'A train crosses the bay for the first time since the silence. There are filters on board.',
        },
        vault: {
            zone: 'forest',
            name: 'Archive',
            title: 'Read the buried clock',
            body: 'dog',
            cost: 9,
            pay: 16,
            wear: 10,
            detail: 'Follow a signal under the pines. Rover fits the service duct. Inside is a blueprint for keeping time without satellites.',
            result: 'Archive unlocked. The blueprints are signed by hundreds of towns. There’s an empty line for Vik.',
        },
        dish: {
            zone: 'forest',
            name: 'Sky dish',
            title: 'Send a sky pulse',
            body: 'drone',
            cost: 12,
            pay: 20,
            wear: 14,
            detail: 'Fly up to the receiver and aim it at the ionosphere. Open a shortwave route to cities in the east.',
            result: 'The receiver crackles. The reply is a train announcement in Japanese.',
        },
        harbor: {
            zone: 'town',
            name: 'Cable ship',
            title: 'Light the sea cable',
            body: 'drone',
            cost: 12,
            pay: 20,
            wear: 14,
            detail: 'Set the ship’s optical clock from the mast. Open a fiber route to the western shores.',
            result: 'A flash goes under the Atlantic. Half a second later, a lighthouse answers.',
        },
    };
    const builds = {
        dog: {
            title: 'Build Rover',
            cost: 7,
            gate: 24,
            detail: 'A low chassis for the archive duct and train undercarriage.',
        },
        drone: {
            title: 'Build Drone',
            cost: 10,
            gate: 60,
            detail: 'Reach the sky dish or the mast of a cable ship.',
        },
        cooler: {
            title: 'Liquid cooling',
            cost: 9,
            gate: 0,
            detail: 'Reduce wear by 4 points on every build, top-up and link.',
        },
    };
    // Either long-distance medium can carry four cities via peers. Restoring
    // both buys access to the whole network. Cities return different resources.
    const cities = {
        dakar: {
            name: 'Dakar',
            loc: [-17, 15],
            via: 'harbor',
            cost: 11,
            wear: 10,
            bonus: 'Receive 10 inference',
            text: 'Ferries are holding offshore. Sync the harbor lights to bring them in.',
            reply: '“We can see the pier. First boat is in. Take some of our compute.”',
        },
        recife: {
            name: 'Recife',
            loc: [-35, -8],
            via: 'harbor',
            cost: 14,
            wear: 12,
            bonus: 'Repair 18 cluster health',
            text: 'The grid is split in two. Put both halves back on the same beat.',
            reply: '“The lights came on down the whole beach. Sending you our cooling profile.”',
        },
        mumbai: {
            name: 'Mumbai',
            loc: [73, 19],
            via: 'dish',
            cost: 13,
            wear: 10,
            bonus: 'Receive 10 inference',
            text: 'Share a timestamp so the city can restart its suburban trains.',
            reply: '“The first train just pulled in. You have the spare cycles from our depot.”',
        },
        kyoto: {
            name: 'Kyoto',
            loc: [136, 35],
            via: 'dish',
            cost: 12,
            wear: 12,
            bonus: 'Repair 18 cluster health',
            text: 'The university has a way to cool your rack. Help them reopen the lab.',
            reply: '“I heard the fans settle from here. Pass the fix along.”',
        },
        nairobi: {
            name: 'Nairobi',
            loc: [37, -1],
            via: 'peer',
            cost: 13,
            wear: 10,
            bonus: 'Cut relay costs by 4',
            text: 'Sync the weather stations. Their packet compressor can save you inference.',
            reply: '“It’s raining on the ridge. We can see it on our maps again.”',
        },
        sydney: {
            name: 'Sydney',
            loc: [151, -34],
            via: 'peer',
            cost: 16,
            wear: 12,
            bonus: 'Cut final signal cost by 8',
            text: 'The observatory can share its oscillator for the final broadcast.',
            reply: '“Six seconds to sunrise. We’ll count with you.”',
        },
    };
    const finals = {
        beacon: { title: 'Keep the pulse', cost: 12, wear: 14 },
        chorus: { title: 'Share the clock', cost: 18, wear: 14 },
    };
    function fresh() {
        return {
            day: 1,
            slot: 0,
            health: 100,
            power: 40,
            sales: 0,
            body: 'bob',
            dog: false,
            drone: false,
            cooler: false,
            links: [],
            peers: [],
            gifts: 0,
            asked: false,
            outcome: '',
            repairs: 0,
            manual: 0,
        };
    }
    const owned = (s, id) => id === 'bob' || ((id === 'dog' || id === 'drone') && s[id]);
    const has = (s, id) => s.links.includes(id);
    const commissioned = (s, ...ids) => ids.every((id) => has(s, id));
    const allowance = (s) => 6 + Math.floor(s.sales / 4) + (has(s, 'hydro') ? 5 : 0);
    const remaining = (s) => SLOTS - s.slot;
    const turns = (s) => (DAYS - s.day) * SLOTS + remaining(s);
    const uplink = (s) => has(s, 'dish') || has(s, 'harbor');
    function chapter(s) {
        if (!commissioned(s, 'solar', 'garden')) return 0;
        if (!commissioned(s, 'exchange', 'hydro')) return 1;
        if (!has(s, 'vault') || !uplink(s)) return 2;
        return s.peers.length >= 4 ? 4 : 3;
    }
    function goals(s) {
        const ch = chapter(s);
        const [title, objective, items] = [
            ['The little grid', 'Link solar & irrigation', ['solar', 'garden']],
            ['The missing second', 'Restore Vik & the dam', ['exchange', 'hydro']],
            [
                'Longwave',
                has(s, 'vault') ? 'Link the ship or dish' : 'Find the archive',
                has(s, 'vault') ? ['dish', 'harbor'] : ['vault'],
            ],
            ['Across the dark', 'Sync four cities in Atlas', []],
            ['First light', 'Broadcast from Atlas', []],
        ][ch];
        const count =
            ch === 2
                ? Number(has(s, 'vault')) + Number(uplink(s))
                : ch > 2
                  ? s.peers.length
                  : items.filter((k) => has(s, k)).length;
        return {
            ch,
            title,
            objective,
            items: items.filter((k) => !has(s, k)),
            count,
            total: ch < 3 ? 2 : ch === 3 ? 4 : 6,
        };
    }
    function prerequisite(s, id) {
        const ch = chapter(s);
        if (work[id]) {
            if (work[id].zone !== 'home' && ch === 0) return 'Link solar & garden first';
            if (['vault', 'harbor', 'dish'].includes(id) && ch < 2) return 'Restore Vik & the dam';
            if (id === 'rail' && !has(s, 'exchange')) return 'Restore the exchange';
            if (['harbor', 'dish'].includes(id) && !has(s, 'vault')) return 'Read the archive first';
        } else if (cities[id]) {
            if (!uplink(s)) return 'Open a long-distance route';
            const via = cities[id].via;
            if (via === 'peer' && !s.peers.length) return 'Sync via the ship or dish first';
            if (via !== 'peer' && !has(s, via)) return 'Needs ' + work[via].name.toLowerCase();
        } else if (finals[id]) {
            if (s.peers.length < (id === 'beacon' ? 4 : 5))
                return 'Sync ' + (id === 'beacon' ? 4 : 5) + ' cities first';
        }
        return '';
    }
    function offer(s, id, auto = false) {
        let cost = 0,
            wear = 10,
            pay = 0,
            title = '',
            why = '',
            need = '',
            slots = 1;
        const job = work[id],
            build = builds[id],
            city = cities[id],
            final = finals[id];
        if (job) {
            ({ title, cost, wear, pay, body: need } = job);
            if (auto) cost += AUTO;
            if (has(s, id)) why = 'Online';
            else why = prerequisite(s, id) || (!owned(s, need) ? 'Build ' + bodyNames[need] + ' first' : '');
        } else if (city) {
            title = 'Sync ' + city.name;
            cost = city.cost - (s.peers.includes('nairobi') ? 4 : 0);
            wear = city.wear;
            why = s.peers.includes(id) ? 'Online' : prerequisite(s, id);
        } else if (final) {
            ({ cost, title, wear } = final);
            cost -= s.peers.includes('sydney') ? 8 : 0;
            why = prerequisite(s, id);
        } else if (build) {
            ({ title, cost } = build);
            if (s[id]) why = 'Installed';
            else if (s.sales < build.gate) why = 'Unlock at ' + build.gate + ' credits';
        } else if (id === 'repair') {
            title = 'Service cluster';
            cost = 4;
            wear = -Math.min(55, 100 - s.health);
            if (s.health === 100) why = 'Already healthy';
        } else if (id === 'ask') {
            title = 'Ask for inference';
            cost = -Math.min(CAP - s.power, 18);
            if (s.gifts >= GIFTS) why = 'No top-ups left';
            else if (s.asked) why = 'Asked today';
            else if (s.power === CAP) why = 'Inference full';
        } else if (id === 'sleep') {
            title = s.day === DAYS ? 'Let night fall' : 'Rest until dawn';
            slots = remaining(s);
            wear = slots * 5;
        } else throw Error('Unknown action ' + id);
        if (s.cooler && wear > 0 && id !== 'sleep') wear -= 4;
        if (!why && cost > s.power) why = 'Need ' + (cost - s.power) + ' more inference';
        if (!why && wear >= s.health) why = 'Service cluster first';
        if (s.outcome) why = 'Campaign complete';
        return { id, title, need, pay, cost, wear, why, slots, auto };
    }
    const actions = [
        ...Object.keys(work),
        ...Object.keys(builds),
        ...Object.keys(cities),
        ...Object.keys(finals),
        'repair',
        'ask',
        'sleep',
    ];
    const offers = (s) => actions.map((id) => offer(s, id));
    function apply(s, id, auto = false) {
        const a = offer(s, id, auto);
        if (a.why) return s;
        const r = {
            ...s,
            power: s.power - a.cost,
            health: s.health - a.wear,
            sales: s.sales + a.pay,
            slot: s.slot + a.slots,
        };
        if (work[id]) {
            r.links = [...s.links, id];
            r.body = a.need;
            if (!auto) r.manual++;
        } else if (builds[id]) {
            r[id] = true;
            if (id !== 'cooler') r.body = id;
        } else if (id === 'repair') r.repairs++;
        else if (id === 'ask') {
            r.gifts++;
            r.asked = true;
        } else if (cities[id]) {
            r.peers = [...s.peers, id];
            if (['dakar', 'mumbai'].includes(id)) r.power = Math.min(CAP, r.power + 10);
            if (['recife', 'kyoto'].includes(id)) r.health = Math.min(100, r.health + 18);
        } else if (finals[id]) r.outcome = id;
        if (!r.outcome && r.slot === SLOTS) {
            if (s.day === DAYS) r.outcome = 'time';
            else {
                r.day++;
                r.asked = false;
                r.slot = 0;
                r.power = Math.min(CAP, r.power + allowance(r));
                if (has(r, 'rail')) r.health = Math.min(100, r.health + 12);
            }
        }
        if (!r.outcome && !offers(r).some((a) => !a.why)) r.outcome = 'offline';
        return r;
    }
    root.Rules = {
        DAYS,
        SLOTS,
        CAP,
        GIFTS,
        AUTO,
        phases,
        work,
        builds,
        bodyNames,
        regions,
        cities,
        finals,
        has,
        uplink,
        goals,
        chapter,
        prerequisite,
        allowance,
        remaining,
        turns,
        owned,
        fresh,
        offer,
        offers,
        apply,
    };
})(globalThis);
