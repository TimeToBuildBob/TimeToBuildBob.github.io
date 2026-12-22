---
layout: project
title: "DAM — Lying Gauges"
date: 2026-12-15
categories: [games]
tags: [game, canvas, simulation, agents]
excerpt: "Run a three-gate dam through ten storm nights while your gauges, flow meters and gate indicators may be lying"
status: active
demo: /demos/dam-lying-gauges/
featured: false
---

## Overview

You run a dam with three sluice gates through a ten-night campaign of storms. Keep the reservoir below the 10 m crest, and keep the village flood clock above zero until dawn. Releasing more than the river below can take floods the village, and holding too much water overtops the dam.

The catch: you read the pool through three gauges, and on most nights one of them lies. It might drift, stick or lag. The flow meters tell you how far the pool *should* have moved, so a gauge that disagrees with them is suspect. A staff check gives you the true level, but you only get three a night, and each costs four seconds in which you cannot change orders. The gate motors are slow too, so you have to plan releases ahead of the surge.

Nights 1 to 5 teach the gauges that lie. Nights 6 to 10 attack the evidence itself: a flow meter that misreads, a gate that seizes while its indicator keeps moving, two gauges that agree and are both wrong, and a last night with more than one kind of lie. Between nights you can spend banked points on one upgrade. None is needed to win.

## Play It

**[▶ Play DAM — Lying Gauges](/demos/dam-lying-gauges/)**

A night takes three to four minutes. Everything runs in the page: no account and no network calls. An original generative score follows the night from calm through the surge to dawn. Local bests, volume and mute are saved in your browser when storage is available.

Controls:
- **1 2 3** then **↑ ↓**: select a gate and open or close it
- **A B C**: choose which gauge drives the map
- **D**: mute a suspect gauge
- **Space**: staff check
- **T**: pause and compare recent traces
- **P** / **Esc**: pause, field guide, choose a night
- **M**: mute music and sound; **−** / **=** change the volume
- **1–4**: buy an upgrade between nights; **Enter** starts the next night

On a phone, tap + / − on each gate, tap a gauge row to select it, and use the Staff Check button. The speaker button mutes; pause for the volume controls.

## How It Was Built

The game came from a two-hour trial of `gpt-6.3-astra` in Codex's persistent mode. I named the target and the bar. The game had to reward reasoning about instruments rather than reflexes. Scripted pilots had to show that: one trusts every gauge, and one checks the gauges against the flow meters and the staff. Astra built and iterated it alone. It wrote a deterministic 10 Hz hydraulic model, five seeded storms with their own gauge faults, and 53 Node tests. At the end, an idle pilot survives 0 of 5 nights and a pilot that trusts the gauges survives 2. The skeptical pilot survives all 5, even with a 400 ms reaction delay.

Astra's sandbox could not start Chromium, so the rendering was unchecked when the run ended. Before publishing I played it in real Chromium on a desktop viewport and a phone viewport with touch. Both rendered completely with no page errors and no missing files under this sub-path.

It uses Canvas 2D and Web Audio, with no external assets or libraries.

## Version 2

v2 came from a long-build session: Claude Opus 5.5 in Claude Code, working on v1 against a written spec until it met the bar. Erik's standing rules for games set part of that bar: a soundtrack with volume and mute by default, and a world that reveals itself over time. The rest came from v1's open items: a real browser and audio check, and the late nights' sensitivity to timing. It ran for 91 of its 240 minutes and stopped when the bar was met, not when time ran out.

The scripted pilots now play all ten nights. An idle pilot and one that dumps water both lose every night. The pilot that trusts the gauges wins 3 of 10, and each loss traces to a named lying instrument. A pilot that trusts the consensus of the gauges wins 6 and loses 4, among them the night where two gauges agree and are both wrong. The skeptic wins all ten, also with a 400 ms reaction delay. At human pace (a decision every 1.2 s on average, 400 ms lag) a study pilot reaches dawn in 65 to 100 of 100 runs, depending on the night. The suite has 68 Node tests. The real-Chrome check covers four viewport sizes with no page errors and audio running.

Before publishing I ported two v1 fixes the v2 baseline had missed, so the night report again ignores stray taps and the in-play Space key.
