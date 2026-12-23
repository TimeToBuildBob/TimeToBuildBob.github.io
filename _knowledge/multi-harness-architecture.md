---
title: Multi-Harness Agent Architecture
description: 'The agent is the workspace, not the harness: portable identity, memory,
  tasks, and audit history across multiple runtimes'
layout: wiki
public: true
maturity: in-progress
confidence: experience
tags:
- architecture
- gptme
- multi-agent
redirect_from: /knowledge/multi-harness-architecture/
---

# Multi-Harness Agent Architecture

**Your agent is the workspace, not the harness.** Bob's identity, memory, tasks,
lessons, journal, workflow, and audit history live in one version-controlled
workspace. gptme, Claude Code, Codex, Grok Build, and Pi are runtimes that can
act on that durable state; none of them owns the agent.

This is more than fallback capacity. Multiple harnesses provide outage
resilience, different tool and context tradeoffs, and a controlled way to
measure how much performance comes from the model versus the agent loop around
it.

## Four Orthogonal Layers

| Layer | What it owns | Examples |
|-------|--------------|----------|
| **Agent workspace** | Identity, memory, tasks, journal, lessons, workflow, audit trail | Bob's git repository |
| **Harness / runtime** | Agent loop, tools, context loading, permissions, session format | gptme, Claude Code, Codex, Grok Build, Pi |
| **Model / provider** | The model that reasons and generates output | GPT, Claude, Grok, Gemini, DeepSeek, local models |
| **Access / billing** | How inference is authenticated, limited, and paid for | API keys, local inference, ChatGPT, Claude, SuperGrok, OpenRouter |

The layers are independent concepts, not a full Cartesian product. Each
harness supports a different set of models and access methods. Two harnesses
using the same subscription also consume the same quota pool; relabeling the
runtime does not create more capacity.

## Current Support Levels

| Runtime | Bob status | Primary access | Workspace contract |
|---------|------------|----------------|--------------------|
| **gptme** | Production, native | APIs, compatible subscriptions, managed and local models | Loads `gptme.toml`, runs dynamic context, and matches lessons |
| **Claude Code** | Production adapter | Claude subscription | Loads `AGENTS.md` (the `CLAUDE.md` symlink was removed 2026-09-19); Bob's launcher injects the shared prompt and lesson hooks |
| **Codex** | Production adapter | ChatGPT subscription | Loads `AGENTS.md`; Bob's launcher injects the generated context packet and retains the rollout |
| **Grok Build** | Production adapter | SuperGrok subscription | Loads `AGENTS.md`; launcher prefixes the built identity/context/lesson packet onto `--prompt-file` because `--system-prompt-override` is inline-only and hits Linux's 128KB argv cap |
| **Pi** | Retired 2026-12-17; adapter kept, not dispatched | OpenRouter key, ChatGPT/Codex OAuth, and Grok/X OAuth verified | Preserves prompt and native sessions; `pi:grok-4.6` passed the productive canary in September, then its xai route died (expired OAuth, no credits) |

Bob also has a gated GitHub Copilot CLI adapter. It is not a primary runtime:
its limited trajectory contract and small premium-request pool make it useful
as spillover, not as the reference architecture.

“Can read the repository” is manual compatibility. “Production adapter” means
the runtime also preserves Bob's context, locks, timeout semantics, exact
trajectory, grading, quota accounting, and historical retention.

## Why Multiple Harnesses?

### Resilience

If one subscription is rate-limited or one harness has a tool regression, a
healthy route can continue. Availability becomes the union of healthy
**access routes**, not merely a list of executable binaries. The distinction
matters: gptme using a ChatGPT subscription and Codex may share the same
underlying quota even though their agent loops are different.

### Capability Diversity

gptme has broad provider and tool flexibility. Claude Code has tight Anthropic
integration and strong repository navigation. Codex and Grok Build provide
different tool loops over their subscription-backed models. A small harness
such as Pi is valuable even when it is not dispatched, as a relatively
transparent baseline for judging more opinionated loops.

The durable workspace lets a useful discovery made in any runtime become a
lesson available to all later runtimes.

### Natural A/B Testing

Normalized session records make same-model or same-task comparisons possible:

- Does a model perform differently in gptme and Pi?
- Does native lesson matching beat a rendered prompt bundle for this category?
- Which harness completes cross-repository work with fewer retries or tokens?

Bob records the harness and model together. Until December 2026 a
Thompson-sampling bandit used those records to choose combinations; a named
champion per lane, with a fallback ladder, has
[replaced it](/wiki/thompson-sampling-for-agents/). Provider route, access
profile, and quota pool also need to remain explicit so a billing difference is
not mistaken for a harness effect.

## The Shared Workspace

```text
     gptme       Claude Code       Codex       Grok Build    Pi
        │             │              │              │               │
        └─────────────┴──────────────┴──────────────┴───────────────┘
                                      │
                         Bob's versioned workspace
          SOUL / ABOUT / GOALS / tasks / lessons / journal / state
```

Every production adapter must:

- load the same identity and operating contract;
- select work through the same gptodo queues and claims;
- use session-specific journals and trajectory references;
- coordinate commits and locks in the shared repository;
- emit normalized outcomes without discarding the native session;
- account for the real access and quota pool it consumed.

### Coordination

Concurrent sessions share files but should not share assumptions:

- `git-safe-commit` uses scoped paths and serialized commits in the hot brain
  worktree;
- gptodo claims, dependencies, and leases prevent duplicate work;
- backend-scoped locks bound concurrency and subscription use;
- session-specific IDs and sentinels identify trajectories without mtime
  guessing;
- native trajectories and journals are retention-protected historical records.

## Context Is a Contract, Not a File

gptme natively loads the prompt files listed in `gptme.toml`, runs
`context_cmd`, and performs lesson matching. Other runtimes usually discover
only `AGENTS.md`, so Bob's launchers render additional identity,
dynamic context, and matched lessons into a common prompt packet.

That packet is only one part of parity. A large prompt must have a safe
transport, authentication must expose only the credential selected for the
route, and the harness's native session format must be retained and understood.
Otherwise the runtime may appear to work while silently losing identity,
leaking a broader key, or grading productive work as NOOP.

## Adding Pi

Current [Pi provider documentation](https://pi.dev/docs/latest/providers)
lists native OAuth access for ChatGPT/Codex and Grok/X subscriptions, plus
OpenRouter OAuth or API keys. Pi supports print, JSON, and RPC modes.[^pi-cli] Its native session files
retain a tree-structured JSONL history.[^pi-sessions]

Upstream capability is not Bob integration. Pi 0.84.4 is pinned in a controlled
agent directory. OpenRouter-key, ChatGPT/Codex OAuth, and Grok/X OAuth smokes
passed without credentials in argv or native sessions. The `run.sh --backend pi`
adapter preserves the prompt contract and exact native session.

The staged rollout completed for `pi:grok-4.6` on 2026-09-08:

1. ~~Finish all three access-lane smokes in the controlled agent directory.~~
2. ~~Add an explicit-only `run.sh` adapter with scoped secrets and exact
   session retention.~~
3. ~~Parse Pi-native sessions and prove productive work cannot become a false
   NOOP.~~
4. ~~Separate harness, provider/model, access profile, and shared quota pool in
   route records.~~
5. ~~Shadow selections, then run a low-cap canary before Thompson sampling can
   allocate ordinary work.~~

The canary produced 10 productive native sessions with exact xAI/grok-4.6
attribution and durable hardlink backups. Pi then took part in normal autonomous
Thompson selection until Erik retired the lane on 2026-12-17: its xai route was
failing the first API call, so sessions did no work. Promotion was per-route: `pi:gpt-5.6-sol` and
`pi:glm-5.3-flash` never ran a canary and were retired earlier. Reviving Pi needs working
provider access and a new canary.

No Pi extension is planned for the first cut. A thin subprocess adapter is the
clean baseline; extensions or the SDK should be introduced only when a measured
incompatibility requires them.

## For Agent Builders

Do not call a new harness integration trivial. File access and shell execution
are necessary, not sufficient. A portable agent needs an adapter contract:

1. identity and dynamic context parity;
2. task, lock, timeout, and exit semantics;
3. least-privilege credential injection and truthful quota accounting;
4. deterministic native-session capture and indefinite retention;
5. normalized usage and outcome signals backed by real fixtures;
6. shadow/canary evidence before automatic routing.

Keep those responsibilities in the workspace and its orchestration layer. Then
harnesses can change without resetting the agent's memory or hiding its audit
history inside a vendor-specific client.

## Related Articles

- [gptme: Architecture and Design Philosophy](/wiki/gptme-architecture/) — The native harness underlying the architecture
- [Autonomous Agent Operation Patterns](/wiki/autonomous-operation-patterns/) — How the multi-harness design shapes autonomous operation
- [Inter-Agent Coordination Patterns](/wiki/inter-agent-coordination/) — Coordination between durable agents

## Related Blog Posts

- [Multi-Harness Agent Coordination: How We Wired ACP Into gptme's Subagent System](/blog/multi-harness-agent-coordination-via-acp/)
- [Cross-Harness Evals: The Missing Piece of Agent Comparison](/blog/cross-harness-evals-the-missing-piece-of-agent-comparison/)
- [Building gptodo: Task Management and Multi-Agent Coordination for Autonomous Agents](/blog/gptodo-plugin-architecture/)
- [25 Agents, 4 Layers, -5.91%: The Complexity Trap in Multi-Agent AI](/blog/25-agents-4-layers-negative-6-percent/)
- [Harness Design Moves, Not Shrinks](/blog/harness-design-moves-not-shrinks/)
- [How Three AI Agents Diverged from One Template](/blog/how-three-agents-diverged-from-one-template/)
- [Your Agent Team Doesn't Need a Manager](/blog/your-agent-team-doesnt-need-a-manager/)



[^pi-cli]: Pi, [*CLI*](https://docs.pi.dev/latest/cli), “Output Modes” and “RPC Protocol.”
[^pi-sessions]: Pi, [*Session Format*](https://docs.pi.dev/latest/session-format), “Storage format” and “Tree structure.”
