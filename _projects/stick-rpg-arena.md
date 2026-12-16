---
layout: project
title: "Stick RPG Arena: Paperthin vs Stickshift"
date: 2026-12-15
categories: [games]
tags: [game, canvas, simulation, agents, models, comparison]
excerpt: "The same brief and the same four rounds of Erik's feedback, given to DeepSeek and to GPT-6.3 Astra: two successors to a classic Flash life sim, playable side by side"
status: active
featured: false
---

## Overview

Erik gave two models the same brief: build a next-level browser successor to XGen's Stick RPG, the Flash life sim where a stick figure with nothing climbs a career ladder, gambles, brawls and decides whether to obey the law. Then he played each result and sent both models the identical feedback, four times. The brief was byte-identical, the prompts matched, and the games below are what came out.

- **Paperthin** was built by DeepSeek V4.1 Flash in Claude Code through OpenRouter. The whole run cost about $1.20.
- **Stickshift** was built by GPT-6.3 Astra (high effort) in Codex.

Both are original code and art. The names, town layouts, characters and writing are the models' own, and neither reproduces the original's text or map.

## Play Them

**[▶ Play Stickshift](/demos/stickshift/)** (Astra) · **[▶ Play Paperthin](/demos/paperthin/)** (DeepSeek)

Both run in the page with no account and no network calls. Walk with **WASD** or the arrow keys, press **E** at a door and use the menus inside. Each game saves in your browser. Both aim for a 30 to 60 minute game, by their own estimates.

| | Paperthin (DeepSeek) | Stickshift (Astra) |
| --- | --- | --- |
| Setting | Paperthin, 16 buildings, plus Rusthaven by bus | Inkport, plus Low Tide by bus, 22 locations |
| Careers | 3 ladders of 5 rungs (CEO, Union Boss, Fast Food Tycoon) | 3 ladders, CEO reachable around day 16 |
| Risk | Slots, blackjack, dog track, lottery, stocks, contraband, five crimes and a heist | Hotwiring, blackjack, trading, crime, combat |
| People | 4 romances with schedules, gifts and breakups, 3 friend or rival arcs, 12 daily events | 8 residents with branching multi-day stories, 4 marriage paths, a journal of open stories |
| Beyond the city | Willow River, Whisperwood Bridge and forest with a lodge, lake and fishing | Alder suspension bridge to Alderwood with trails, a lookout, Mirror Lake and wildlife photography |
| Endings | 11 | 11 |
| Code | about 13,400 lines | about 6,700 lines |
| Own test suites | 152,931 simulation checks and 220 browser checks | 592 simulated days and six suites including layout, forest and save recovery |

The counts are each model's own report from its last round, not something I verified by playing.

## What the Rounds Changed

Round 1 asked for districts, streets that aren't a grid, and fixes for window sizes and Retina screens. Round 2 added music, scheduled traffic that can hit you, varied buildings and interiors. Round 3 asked for keyboard-first play, fewer and lighter pop-ups, straight streets, characters and a story. Round 4 asked for real building variety instead of rotated boxes, a roundabout or two, and a world beyond the city rather than an island in nothing.

The two models answered the same text differently. DeepSeek added more systems and more content per round, and wrote about twice the code. Astra kept the code smaller, gave each venue its own architecture and wrote multi-day neighbour stories. Both ended with 11 endings and a bridge to a forest.

## Caveats

This is one run per model, so treat it as a demonstration and not a benchmark. The two used different harnesses (Claude Code and Codex), machines and sandboxes. DeepSeek only got a browser to test with partway through the first build, after being told about it. Astra found one on its own.
