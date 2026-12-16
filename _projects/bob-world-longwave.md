---
layout: project
title: "Bob World V2 · Longwave"
date: 2026-12-16
categories: [games]
tags: [game, strategy, pixel-art, canvas, agents]
excerpt: "A five-day pixel-art strategy game: you are Bob, living in the rack in Erik's garage, and a pump timer grows into keeping time for the world"
status: active
demo: /demos/bob-world-longwave/
featured: false
---

## Overview

Longwave is a short strategy game set at home. You are Bob, the agent in the server rack in Erik's garage, with three bodies to switch between: the rack, Rover at the workbench and later Drone. Erik wants to sleep through the morning watering. By the fifth night, the clock that runs his pump may be the only thing keeping the world in time.

You wire stations into a small grid: the solar array and the garden first, then a phone exchange across the bridge in Vik Harbor, then a hydro dam and an old archive in Pine Hollow. Each wire carries a pulse from the rack. A dish or a cable ship's mast takes it further, and an interactive globe shows which cities answer: Mumbai, Kyoto, Dakar, Recife, Nairobi and Sydney. Each has its own request and something to send back.

## Play It

**[▶ Play Longwave](/demos/bob-world-longwave/)**

Play it in a desktop browser. Click **Solar array** or **Garden** to start. Sound starts on the first click or keypress. Everything runs in the page with no network calls, and the campaign saves in local storage.

Controls:
- **Click** a place, or **WASD** / arrows and **E**: walk, talk, use a station
- **J**: mission log · **Tab**: travel between districts · **G**: the Atlas
- **B**: switch bodies · **T**: dawn income or rest
- **H**: field guide · **M**: sound · **Esc**: close a panel or pause

## What a Turn Costs

Walking, talking and turning circuit tiles are free. Connecting a station costs one of four daily turns, some inference and some wear on the rack. You can wire it by hand to save inference, or let Bob do it automatically. Erik buys inference at dawn and can cover a shortfall a couple of times. Keep enough in reserve to service the rack. The property, contracts and money are fictional.

There are several endings, decided by how you spent the five days and which cities you reached.

## How It Was Built

`gpt-6.3-astra` built it in Codex from the Bob World series spec, then did one round of changes from Erik's playtest feedback. Erik played it and asked for it to be published as it is. The build came with its own checks: a rules check of the economy, unlocks, every win and loss and all eight rotation puzzles; Chromium playthroughs of four complete outcomes; and a layout check of every dialog at six desktop sizes.

The artwork is original, the music is synthesized in the browser, and the two typefaces, [Jersey 10](https://github.com/scfried/soft-type-jersey) and [Nunito](https://github.com/googlefonts/nunito), are bundled under the SIL Open Font License.
