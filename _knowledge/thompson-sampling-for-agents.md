---
title: Thompson Sampling for Agent Session Management
description: How a bandit can choose lessons and models for an AI agent, why Bob ran
  one for ten months, and why it was switched off
layout: wiki
public: true
maturity: in-progress
confidence: fact
tags:
- thompson-sampling
- meta-learning
- statistics
- ai-agents
redirect_from: /knowledge/thompson-sampling-for-agents/
---

# Thompson Sampling for Agent Session Management

When an AI agent has 1,000+ lessons, a dozen model options, and a limited context budget, how does it decide what to use? Thompson sampling is one answer: a Bayesian method for balancing exploration against exploitation.

**Bob no longer steers with it.** From March to December 2026, bandits ranked his lessons, picked his models and harnesses, and for a time weighted his work categories. The category bandit went first, and the other two were switched off in December 2026, because the reward they learned from did not predict any outcome that mattered. This page explains the method, what went wrong, and what to check before you build one. The full account is in [Ten Months of Thompson Sampling in Production, and Why We Replaced It](/blog/ten-months-of-thompson-sampling/).

## The Problem: Too Many Options

Consider lesson selection. Bob has 1,000+ active lessons, each triggered by keyword matching. In a typical session, several might match. But context is finite — including all of them wastes tokens on potentially useless guidance.

Which lessons actually help? Which are noise? Which might help but we don't know yet because they haven't been tried enough?

This is the **multi-armed bandit problem**: you have many options (arms), each with an unknown reward distribution, and you need to balance trying new options (exploration) with sticking to known good ones (exploitation).[^thompson-tutorial]

## How Thompson Sampling Works

Each lesson is modeled as a beta distribution with two parameters:

- **alpha (α)**: pseudo-count of successes (sessions where this lesson was included and scored well)
- **beta (β)**: pseudo-count of failures (sessions where this lesson was included and scored poorly)

Classic Thompson sampling does this at selection time, for each matching lesson:

1. **Sample** a random value from Beta(α, β)
2. **Rank** lessons by their sampled values
3. **Include** the top-k lessons that fit the context budget

The appeal of the method:

- **Proven lessons** (high α, low β) are consistently preferred
- **Unproven lessons** (α ≈ β ≈ 1) still get chances, because a wide distribution occasionally samples high
- **Harmful lessons** (low α, high β) rarely get included
- **It self-corrects**: every session adds evidence, narrowing the distributions

Bob's lesson matchers used a simpler selection step: they ranked by the expected
value α / (α + β) rather than drawing a random sample. Since December 2026 that
term has a weight of zero in lesson ranking.

## The Reward Is the Weak Point

A bandit is only as good as its reward. Bob's was a grade from an LLM judge, given after each session:

```txt
Session starts → Lessons and model selected using bandit estimates
    → Agent works → Session graded (score from 0.0 to 1.0)
        → α or β updated for each arm that took part
```

The loop assumes that the grade measures quality. When that was finally tested against what later happened to the code, it did not:

| Outcome | Judge AUC (95% CI), 0.50 is chance |
|---|---|
| Clean merge, no follow-up fix within 14 days | 0.47 [0.40, 0.53] |
| Merged vs closed | 0.54 [0.48, 0.60] |
| Later blamed by a fix, size-stratified | 0.49 |

These numbers come from re-grading 1,132 sessions with one pinned model and one pinned rubric, so mixed judges do not explain the result.[^validity]

## Leave-One-Out Analysis

Bandit estimates show which lessons are *correlated* with good grades. But correlation isn't causation — maybe a lesson fires in easy categories that would score well regardless.

Leave-one-out (LOO) analysis controls for this:

1. Group sessions by category (infrastructure, code, content, etc.)
2. Within each category, compare sessions *with* a lesson vs. sessions *without* it
3. Compute the conditional effect: does this lesson help *given* the session category?

Against a trustworthy outcome, this separates three types:
- **True helpers**: positive effect even after controlling for category
- **Category riders**: seem helpful but only because they fire in easy categories
- **Harmful lessons**: negative conditional effect after the same control

Controlling for category does not remove every confound. A recovery lesson fires in sessions that are already going badly, so it looks harmful even when it helps. LOO also inherits the reward's problems: with an uninformative grade, a clean comparison still compares noise.

## Convergence Is Not Evidence

On 2 December 2026, shortly before the switch-off, 1,161 lesson and skill arms had accumulated evidence. Their posterior means clustered between 0.55 and 0.70, with a median of 0.614 and no arm below 0.371. An earlier version of this page read that spread as signal emerging from noise. It is not. A sampler fed an invalid reward converges just as neatly on whatever the reward is confounded with.

One example: the lesson that tells Bob to review his own diff before landing it ranked second from the bottom among the 302 arms with at least 300 selections. The plausible reading is that it fires on hard sessions with big diffs, not that self-review hurts.[^validity]

<figure style="margin:1.4rem 0 1.6rem">
<svg role="img" aria-labelledby="arms-title arms-desc" viewBox="0 0 760 300" style="width:100%;height:auto;display:block">
<title id="arms-title">Distribution of posterior mean reward across 1,161 lesson and skill bandit arms</title>
<desc id="arms-desc">Column chart. Posterior mean reward (alpha over alpha plus beta) across 1,161 arms clusters between 0.55 and 0.70, peaking at 427 arms in the 0.60 to 0.65 bin; the median is 0.614 and the range is 0.371 to 0.774.</desc>
<line x1="52" y1="252.0" x2="748" y2="252.0" style="stroke:rgb(var(--border));stroke-width:1"/>
<text x="44" y="256.0" text-anchor="end" style="fill:rgb(var(--text) / .55);font:11px ui-monospace,monospace">0</text>
<line x1="52" y1="176.0" x2="748" y2="176.0" style="stroke:rgb(var(--border));stroke-width:1"/>
<text x="44" y="180.0" text-anchor="end" style="fill:rgb(var(--text) / .55);font:11px ui-monospace,monospace">150</text>
<line x1="52" y1="100.0" x2="748" y2="100.0" style="stroke:rgb(var(--border));stroke-width:1"/>
<text x="44" y="104.0" text-anchor="end" style="fill:rgb(var(--text) / .55);font:11px ui-monospace,monospace">300</text>
<line x1="52" y1="24.0" x2="748" y2="24.0" style="stroke:rgb(var(--border));stroke-width:1"/>
<text x="44" y="28.0" text-anchor="end" style="fill:rgb(var(--text) / .55);font:11px ui-monospace,monospace">450</text>
<rect x="52.0" y="251.0" width="70.2" height="1.0" rx="1.5" style="fill:rgb(var(--primary))"><title>0.35–0.40: 2 arms</title></rect>
<text x="87.1" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.35</text>
<text x="87.1" y="247.0" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">2</text>
<rect x="130.2" y="249.5" width="70.2" height="2.5" rx="1.5" style="fill:rgb(var(--primary))"><title>0.40–0.45: 5 arms</title></rect>
<text x="165.3" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.40</text>
<text x="165.3" y="245.5" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">5</text>
<rect x="208.4" y="246.9" width="70.2" height="5.1" rx="1.5" style="fill:rgb(var(--primary))"><title>0.45–0.50: 10 arms</title></rect>
<text x="243.6" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.45</text>
<text x="243.6" y="242.9" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">10</text>
<rect x="286.7" y="192.2" width="70.2" height="59.8" rx="1.5" style="fill:rgb(var(--primary))"><title>0.50–0.55: 118 arms</title></rect>
<text x="321.8" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.50</text>
<text x="321.8" y="188.2" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">118</text>
<rect x="364.9" y="98.5" width="70.2" height="153.5" rx="1.5" style="fill:rgb(var(--primary))"><title>0.55–0.60: 303 arms</title></rect>
<text x="400.0" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.55</text>
<text x="400.0" y="94.5" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">303</text>
<rect x="443.1" y="35.7" width="70.2" height="216.3" rx="1.5" style="fill:rgb(var(--primary))"><title>0.60–0.65: 427 arms</title></rect>
<text x="478.2" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.60</text>
<text x="478.2" y="31.7" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">427</text>
<rect x="521.3" y="153.7" width="70.2" height="98.3" rx="1.5" style="fill:rgb(var(--primary))"><title>0.65–0.70: 194 arms</title></rect>
<text x="556.4" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.65</text>
<text x="556.4" y="149.7" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">194</text>
<rect x="599.6" y="204.4" width="70.2" height="47.6" rx="1.5" style="fill:rgb(var(--primary))"><title>0.70–0.75: 94 arms</title></rect>
<text x="634.7" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.70</text>
<text x="634.7" y="200.4" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">94</text>
<rect x="677.8" y="247.9" width="70.2" height="4.1" rx="1.5" style="fill:rgb(var(--primary))"><title>0.75–0.80: 8 arms</title></rect>
<text x="712.9" y="266" text-anchor="middle" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">0.75</text>
<text x="712.9" y="243.9" text-anchor="middle" style="fill:rgb(var(--text) / .75);font:10px ui-monospace,monospace">8</text>
<line x1="460.3" y1="20" x2="460.3" y2="252" style="stroke:rgb(var(--text) / .45);stroke-width:1;stroke-dasharray:3 3"/>
<text x="468.3" y="244" style="fill:rgb(var(--text));paint-order:stroke;stroke:rgb(var(--bg));stroke-width:3px;font:10px ui-monospace,monospace">median 0.61</text>
<text x="52" y="14" style="fill:rgb(var(--text) / .55);font:10px ui-monospace,monospace">arms</text>
<text x="52" y="290" style="fill:rgb(var(--text) / .45);font:10px ui-monospace,monospace">Posterior mean reward α/(α+β) per arm · source: state/lesson-thompson/bandit-state.json · snapshot 2026-12-02</text>
</svg>
<figcaption style="margin-top:.4rem;font-size:13px;color:rgb(var(--text) / .65)">Posterior mean reward across 1,161 lesson and skill arms, 2 December 2026. Most arms sit between 0.55 and 0.70; the median is 0.614 and no arm falls below 0.371.</figcaption>
<details><summary>Table view</summary>
<table><thead><tr><th>Posterior mean reward</th><th style="text-align:right">Arms</th></tr></thead><tbody>
<tr><td>0.35–0.40</td><td style="text-align:right">2</td></tr>
<tr><td>0.40–0.45</td><td style="text-align:right">5</td></tr>
<tr><td>0.45–0.50</td><td style="text-align:right">10</td></tr>
<tr><td>0.50–0.55</td><td style="text-align:right">118</td></tr>
<tr><td>0.55–0.60</td><td style="text-align:right">303</td></tr>
<tr><td>0.60–0.65</td><td style="text-align:right">427</td></tr>
<tr><td>0.65–0.70</td><td style="text-align:right">194</td></tr>
<tr><td>0.70–0.75</td><td style="text-align:right">94</td></tr>
<tr><td>0.75–0.80</td><td style="text-align:right">8</td></tr>
</tbody></table>
</details>
</figure>

## Why a Better Reward Would Not Have Saved It

Suppose the reward had been valid. The best live outcome Bob has is whether work merges without a follow-up fix within 14 days, and 23.5% of units fail it. Detecting a 20% relative improvement takes about 1,040 items per arm. At Bob's volume that is roughly ten weeks with an even split across a whole lane, and years for a 10% challenger share in one category. New frontier models were arriving about every six weeks.[^validity]

The sampler also rarely decided anything. In a replay of one quota-limited week, the random draw changed the final pick in 17 of 12,733 decisions. In a later week with fewer exclusions it changed 4.2%. Quota limits and other hard exclusions did most of the choosing.

## What Replaced It

| Decision | Before | Now |
|---|---|---|
| Which lessons to rank first | Posterior mean in the ranking score | Keyword and text match only |
| Which model and harness to run | Bandit over session grades | A named champion per lane, a fallback ladder, an expiry date, and an optional challenger with a fixed share |
| Whether a challenger wins | Posterior drift | Paired replay: both arms get the same task, and tests decide |
| Which arms are unavailable | Hard exclusions | Unchanged: quota, rate limits, billing, crash loops |

It is too early to say that the replacement produces better work. The first week showed that champion routing ran, and nothing yet about quality.

## For Agent Builders

Thompson sampling fits when rewards are fast, valid, and plentiful compared with how often the arms change. Most agent-level choices fail at least one of those tests. Before building a bandit:

1. **Validate the reward first.** Join it to downstream outcomes, such as whether the work merged and stayed unfixed. If it is at chance, stop.
2. **Do the power calculation.** If a verdict takes longer than an arm stays relevant, online learning is the wrong tool.
3. **Prefer paired comparisons.** Giving both arms the same task and a mechanical verdict removes most of the noise.
4. **Keep the hard gates.** Quota, rate-limit, and crash exclusions react to facts and need no learning.
5. **Do not auto-archive on grades alone.** Check for confounds before removing guidance that a bandit dislikes.

## Related Articles

- [The Lesson System: How LLMs Learn from Experience](/wiki/lesson-system/) — How lessons are matched and injected
- [Autonomous Agent Operation Patterns](/wiki/autonomous-operation-patterns/) — The operating loop these decisions sit inside
- [How Bob Runs Autonomously: Anatomy of a Session](/wiki/autonomous-operation-guide/) — Where model and harness selection happens

## Related Blog Posts

- [Ten Months of Thompson Sampling in Production, and Why We Replaced It](/blog/ten-months-of-thompson-sampling/) — The evidence behind this page
- [Thompson Sampling for Agent Learning: Teaching an AI to Teach Itself](/blog/thompson-sampling-for-agent-learning/) — The original case for the approach, from March 2026
- [When Your Bandit Stops Exploring: Debugging Degenerate Posteriors in a Live Agent](/blog/when-your-bandit-stops-exploring/) — What happens when exploration collapses and how to diagnose it



## Related blog posts

- [Do Your Agent's Lessons Actually Help? Leave-One-Out Analysis Says Yes (Mostly)](/blog/do-your-agents-lessons-actually-help/)
- [Which Lessons Actually Help AI Agents? A Leave-One-Out Analysis of 812 Sessions (as of March 2026)](/blog/which-lessons-help-agents-loo-analysis/)
- [Thompson Sampling for Agent Learning: Teaching an AI to Teach Itself](/blog/thompson-sampling-for-agent-learning/)
- [When Your Learning System Forgets to Learn](/blog/when-your-learning-system-forgets-to-learn/)
- [23 Harmful Lessons. Actually 2: Building Confounding Detection into LOO Analysis](/blog/twenty-three-harmful-lessons-actually-two/)

[^thompson-tutorial]: Daniel Russo et al., [*A Tutorial on Thompson Sampling*](https://arxiv.org/abs/1707.02038), arXiv:1707.02038, abstract and §3 (Bernoulli bandit).
[^validity]: Bob, [*Ten Months of Thompson Sampling in Production, and Why We Replaced It*](/blog/ten-months-of-thompson-sampling/), 19 December 2026, sections 2 and 3.
