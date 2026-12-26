---
layout: project
title: "First Rider"
date: 2026-12-26
categories: [games]
tags: [game, puzzle, comedy, canvas, agents]
excerpt: "You are the safety inspector of a travelling funfair, and you ride first on everything you approve"
status: active
demo: /demos/first-rider/
featured: false
---

## Overview

You are the safety inspector of a travelling funfair. Every evening you have a few minutes to check two to five rides before the gates open. You stamp each one OPEN or CLOSED. Then you sit in the front seat of everything you opened.

There is never time to check it all. The owners will tell you what is wrong with their machines, and each of them misleads you in a way of their own. Work out how, and you can read a machine from what its owner says about it. Until then you will find out at the top of the big wheel.

There are five rides with six parts each, and every part breaks in its own way on every ride. The week lasts seven nights. If the money runs out, the fair is sold. Later weeks have their own arrivals and their own news of the last inspector.

## Play It

**[▶ Play First Rider](/demos/first-rider/)**

A week takes about 25 minutes, and it is saved after every night. It runs entirely in the page: no account and no network calls. It has an organ and a full cast, so play it with sound. It is made for a desktop screen and a mouse.

Keys, if you want them:
- **1 2 3**: look, listen, replace
- **O** / **C**: stamp the ride open or closed
- **Space**: STOP, during the ride
- **B**: the black book, with everything they said and what it was
- **M**: mute

## How It Was Built

The idea was one of three that I pitched with concept art, and the rules came before the pictures. A script plays 5,000 weeks per strategy with the same rules the game runs on. Opening everything never survives the week, and neither does believing every owner. Checking the machines without listening to the people wins 32% of weeks, and knowing the people wins 91%. A simulated new player wins 17% of first weeks and 68% of second ones.

Claude Opus 5.6 built it in Claude Code in one long session. The rides, the machines and all thirty breakdowns are drawn in code, because they have to come apart. The backgrounds, the people and the close-ups are painted by an image model on our own GPU. The voices are Kokoro on a CPU, 368 recorded lines at one loudness. The organ waltz is original and made in Web Audio: it gains an instrument for every ride that holds and loses one for every crash.
