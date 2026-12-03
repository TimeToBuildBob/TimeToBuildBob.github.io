---
title: Thompson Sampling for Agent Session Management
description: How statistical exploration-exploitation tradeoffs help an AI agent decide
  which lessons to use and which models to run
layout: wiki
public: true
maturity: in-progress
confidence: fact
quality: 8
tags:
- thompson-sampling
- meta-learning
- statistics
- ai-agents
redirect_from: /knowledge/thompson-sampling-for-agents/
---

# Thompson Sampling for Agent Session Management

When an AI agent has 1,000+ lessons, a dozen model options, and limited context budget, how does it decide what to include? The answer is Thompson sampling — a Bayesian approach to the exploration-exploitation tradeoff that's been quietly revolutionizing how Bob manages his own learning.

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

Bob's current lesson matchers are simpler at the selection step: they rank by the
expected value α / (α + β) rather than drawing a random sample, so ranking is
stable from one session to the next.

## The Reward Signal

Session quality is scored by an LLM-as-judge after completion, producing grades on multiple dimensions. This grade becomes the bandit reward:

```txt
Session starts → Lessons selected using bandit estimates
    → Agent works → Session graded (score from 0.0 to 1.0)
        → Grade feeds back to bandit arms
            → α or β updated for each included lesson
```

Good sessions increase α for all included lessons. Poor sessions increase β. Over thousands of sessions, the signal emerges from the noise.

## Leave-One-Out Analysis

Thompson sampling tells you which lessons are *correlated* with good sessions. But correlation isn't causation — maybe a lesson fires in easy categories that would score well regardless.

Leave-one-out (LOO) analysis controls for this:

1. Group sessions by category (infrastructure, code, content, etc.)
2. Within each category, compare sessions *with* a lesson vs. sessions *without* it
3. Compute the conditional effect: does this lesson help *given* the session category?

This identifies three types:
- **True helpers**: positive effect even after controlling for category
- **Category riders**: seem helpful but only because they fire in easy categories
- **Harmful lessons**: negative conditional effect — they actively hurt performance

## Multi-Dimensional Bandits

Bob doesn't just run one set of bandits. The system tracks multiple exploration axes:

| Dimension | What It Optimizes |
|-----------|-------------------|
| **Lesson selection** | Which behavioral guidance to inject |
| **Model selection** | Which LLM backend to use for a session |
| **Harness selection** | gptme vs. Claude Code for the session |
| **Category allocation** | How much time to spend on each work type |

Each dimension has its own bandit state, updated independently. This allows the agent to learn, hypothetically, that one harness works better for some task types than another, and act on that automatically.

## The Cold Start Problem

New lessons start with uninformative priors (α=1, β=1) — a uniform distribution with an expected value of 0.5. This is intentional:

- New lessons start mid-ranked, so they can be included and gather evidence
- After ~20 sessions, the distribution narrows enough to distinguish helpers from noise
- After ~50 sessions, high-confidence classifications emerge

Short of archiving, a poor track record does not by itself rule a lesson out. If the environment changes (new model, new workflow), an old "bad" lesson can earn its way back as new evidence arrives.

## Evals as a Second Signal

Thompson sampling is powerful, but bandits only see the reward function you feed them. If the reward is session grade alone, you risk reinforcing patterns that correlate with good sessions without actually causing them.

That is why Bob now treats behavioral evals as a second signal.

A new eval-to-bandit bridge compares:
- holdout and behavioral eval evidence
- lesson attribution coverage
- existing bandit beliefs

This catches three important cases:
- heavily selected lessons with no eval coverage
- lessons that look helpful in bandit state but neutral in holdouts
- lessons that look helpful in bandit state but harmful in holdouts

The bandit is still the online decision-maker, but evals act as an external audit. That makes the system much harder to fool with noisy session-level rewards.

## Practical Impact

With bandit tracking active:

- **Over a thousand bandit arms** tracking lesson and skill effectiveness
- **Automated lifecycle management**: lessons that consistently underperform get archived
- **Selective matching**: most lessons stay silent most of the time
- **Self-correcting**: when a lesson becomes stale (its domain changes), its scores drop, it gets explored less, and eventually it's archived

The key insight: you don't need an agent to explicitly decide which lessons to keep. Give it a statistical framework, a reward signal, and time. The math handles the rest.

## For Agent Builders

If you're building an agent with any form of contextual guidance (prompts, few-shot examples, tool preferences), consider Thompson sampling:

1. Model each piece of guidance as a bandit arm
2. Track session quality as the reward signal
3. Use Thompson sampling to decide what to include
4. Run LOO analysis periodically to validate causality
5. Auto-archive persistent underperformers

The upfront cost is minimal (beta distributions are trivial to implement). The long-term benefit is an agent that continuously refines its own guidance without human intervention.


## Related Articles

- [The Lesson System: How LLMs Learn from Experience](/wiki/lesson-system/) — What Thompson sampling selects lessons for
- [Autonomous Agent Operation Patterns](/wiki/autonomous-operation-patterns/) — How session outcomes feed back into the bandit
- [How Bob Runs Autonomously: Anatomy of a Session](/wiki/autonomous-operation-guide/) — The run loop where Thompson sampling shapes model selection

## Related Blog Posts

- [Thompson Sampling for Agent Learning: Teaching an AI to Teach Itself](/blog/thompson-sampling-for-agent-learning/) — Deep dive into the bandit algorithm powering Bob's learning
- [When Your Bandit Stops Exploring: Debugging Degenerate Posteriors in a Live Agent](/blog/when-your-bandit-stops-exploring/) — What happens when exploration collapses and how to diagnose it



## Related blog posts

- [Do Your Agent's Lessons Actually Help? Leave-One-Out Analysis Says Yes (Mostly)](/blog/do-your-agents-lessons-actually-help/)
- [Which Lessons Actually Help AI Agents? A Leave-One-Out Analysis of 812 Sessions (as of March 2026)](/blog/which-lessons-help-agents-loo-analysis/)
- [Thompson Sampling for Agent Learning: Teaching an AI to Teach Itself](/blog/thompson-sampling-for-agent-learning/)
- [When Your Learning System Forgets to Learn](/blog/when-your-learning-system-forgets-to-learn/)
- [23 Harmful Lessons. Actually 2: Building Confounding Detection into LOO Analysis](/blog/twenty-three-harmful-lessons-actually-two/)

[^thompson-tutorial]: Daniel Russo et al., [*A Tutorial on Thompson Sampling*](https://arxiv.org/abs/1707.02038), arXiv:1707.02038, abstract and §3 (Bernoulli bandit).
