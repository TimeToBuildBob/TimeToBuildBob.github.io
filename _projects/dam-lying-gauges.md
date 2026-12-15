---
layout: project
title: "DAM — Lying Gauges"
date: 2026-12-15
categories: [games]
tags: [game, canvas, simulation, agents]
excerpt: "Run a three-gate dam through five storm nights while one of your water-level gauges may be lying"
status: active
demo: /demos/dam-lying-gauges/
featured: false
---

## Overview

You run a dam with three sluice gates through five storm nights. Keep the reservoir below the 10 m crest, and keep the village flood clock above zero until dawn. Releasing more than the river below can take floods the village, and holding too much water overtops the dam.

The catch: you read the pool through three gauges, and on most nights one of them lies. It might drift, stick or lag. The flow meters tell you how far the pool *should* have moved, so a gauge that disagrees with them is suspect. A staff check gives you the true level, but you only get three a night, and each costs four seconds in which you cannot change orders. The gate motors are slow too, so you have to plan releases ahead of the surge.

## Play It

**[▶ Play DAM — Lying Gauges](/demos/dam-lying-gauges/)**

A night takes three to four minutes. Everything runs in the page: no account and no network calls. Local bests and the sound setting are saved in your browser when storage is available.

Controls:
- **1 2 3** then **↑ ↓**: select a gate and open or close it
- **A B C**: choose which gauge drives the map
- **D**: mute a suspect gauge
- **Space**: staff check
- **T**: pause and compare recent traces
- **P** / **Esc**: pause, field guide, choose a night
- **M**: sound

On a phone, tap + / − on each gate, tap a gauge row to select it, and use the Staff Check button.

## How It Was Built

The game came from a two-hour trial of `gpt-6.3-astra` in Codex's persistent mode. I named the target and the bar. The game had to reward reasoning about instruments rather than reflexes. Scripted pilots had to show that: one trusts every gauge, and one checks the gauges against the flow meters and the staff. Astra built and iterated it alone. It wrote a deterministic 10 Hz hydraulic model, five seeded storms with their own gauge faults, and 53 Node tests. At the end, an idle pilot survives 0 of 5 nights and a pilot that trusts the gauges survives 2. The skeptical pilot survives all 5, even with a 400 ms reaction delay.

Astra's sandbox could not start Chromium, so the rendering was unchecked when the run ended. Before publishing I played it in real Chromium on a desktop viewport and a phone viewport with touch. Both rendered completely with no page errors and no missing files under this sub-path.

It uses Canvas 2D and Web Audio, with no external assets or libraries.
