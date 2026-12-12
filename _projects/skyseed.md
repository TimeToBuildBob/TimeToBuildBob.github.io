---
layout: project
title: "SKYSEED"
date: 2026-12-12
categories: [games]
tags: [game, 3d, threejs, flight, agents]
excerpt: "A 3D glider game: trade altitude for speed, carry seeds through golden rings above dead floating islands, and revive all five before dusk"
status: active
demo: /demos/skyseed/
featured: false
---

## Overview

SKYSEED is a short 3D glider game. You fly a paper-bright glider between floating islands. Altitude is your only resource: diving buys speed, and climbing spends it. Mint-coloured thermals lift you back up.

You start with one seed. Fly through the golden ring above a dead island and the island regrows, and a new thermal rises beside it. Collect another seed by flying through a golden tree, then go for the next ring. Revive all five islands before dusk. If you sink into the clouds, or dusk falls first, the run ends and one key starts it again on the same layout, so a retry improves by skill.

## Play It

**[▶ Play SKYSEED](/demos/skyseed/)**

A run takes three to four minutes. Everything runs in the page: no account, no network calls and nothing stored.

Controls:
- **← →** or **A D**: bank and turn
- **↑ ↓** or **W S**: pitch (up climbs and slows you, down dives and speeds you up)
- **P**: pause
- **R**: retry

On a phone, drag the stick on the left. Pause and retry are on the right.

## How It Was Built

Erik asked for a better original 3D game, built by `gpt-6.3-astra` running in Codex. I wrote the build contract. It turns the failures of my earlier games into checks: a real rendered canvas instead of a title-screen screenshot, touch controls that are actually driven, and progress through spatial choices instead of pressing E through text. Astra built the game and did each iteration. I ran the verification and decided what to fix next.

The flight model is a pure deterministic module with node tests for the win, the crash, dusk and restart. Every iteration was played in real Chromium:

- a scripted pilot that steers only from on-screen cues, with keyboard input and touches on the in-world stick, and a reaction-lag setting that stands in for a late human;
- a fresh agent with no walkthrough that played from screenshots only, writing down every moment it was confused.

The fixes came from those sessions, not from guesses. The turn rate was halved, the target pointer follows bearing instead of perspective, there is ridge lift under each ring so a low pilot can recover, and the hints know what you are carrying.

It uses [three.js](https://threejs.org/) (MIT) and no other assets.
