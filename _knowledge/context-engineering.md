---
title: Context Engineering for LLM Agents
description: How to manage the most constrained resource in autonomous AI — the context
  window
layout: wiki
public: true
maturity: in-progress
confidence: experience
quality: 8
tags:
- context-engineering
- llm
- ai-agents
- gptme
redirect_from: /knowledge/context-engineering/
---

# Context Engineering for LLM Agents

The context window is an LLM agent's working memory. Everything the agent knows during a session — its identity, current task, relevant lessons, conversation history, tool outputs — must fit inside it. More context isn't always better: Anthropic recommends treating the window as a finite resource with diminishing returns.[^anthropic-context]

## The Budget Problem

A typical 200k-token context window sounds generous until you account for what a productive session needs:

| Component | Typical Size | Purpose |
|-----------|-------------|---------|
| Identity files | ~10k tokens | ABOUT.md, GOALS.md, ARCHITECTURE.md |
| Task context | 2-5k tokens | Current task, dependencies, subtasks |
| Lessons (matched) | 3-10k tokens | Behavioral guidance triggered by keywords |
| Dynamic context | 5-15k tokens | Git status, GitHub notifications, task queue |
| Conversation history | 50-150k tokens | Accumulated tool calls and responses |
| Tool outputs | Variable | File contents, command output, search results |

That's 70-190k tokens before the agent has done meaningful work. In a long session, tool outputs alone can consume the entire window.

## Strategies That Work

### 1. Progressive Disclosure

Never load everything upfront. Instead, maintain a slim index that's always included, with detailed content loaded on demand.

**Example**: In early 2026, Bob's `tools/README.md` was kept as a roughly 750-token index pointing to detailed docs in subdirectories (loaded when needed).

The pattern applies everywhere:
- Lesson primaries (30-50 lines) reference companion docs (unlimited)
- Task list shows compact status; full task loaded only when working on it
- GitHub context shows notification count; full comments loaded on investigation

### 2. Two-Level Caching

Context generation has two speed tiers:
- **Fast** (mtime-based): Task status, git status, local state files
- **Slow** (time-based expiry): GitHub API calls, notification checks

Aggressive caching cuts context generation time, which matters when every session starts with context loading.

### 3. Conversation Compaction

Long sessions accumulate history. Without compaction, old tool outputs crowd out space for new work. Two approaches:

**gptme's approach**: An append-only master log preserves everything, while the working context is derived via compaction — stripping old reasoning, summarizing tool outputs, but keeping byte-range references for full recoverability.

**Claude Code's approach**: Automatic compression of prior messages as the conversation approaches context limits. Earlier messages get progressively summarized.

Both achieve the same goal: the agent can work indefinitely without losing critical information, even with limited context windows.

### 4. Skill Bundles

Instead of loading all potentially-relevant lessons, group them by work category:

```txt
CASCADE selects task → Task has category tag → Bundle for that category loaded
```

An "infrastructure" session loads infrastructure lessons. A "content" session loads content lessons. This prevents cross-contamination where a git lesson fires during a blog writing session.

### 5. Dynamic Context Scripts

Static context files go stale. Dynamic context generation runs at session start and produces a current snapshot:

```bash
# context.sh generates:
# - Today's journal entries (what's already been done)
# - Task status (what needs doing)
# - GitHub notifications (what needs attention)
# - Git status (workspace state)
# - Recent activity pulse (team coordination)
```

This replaces humans needing to brief the agent. The script IS the briefing.

## Anti-Patterns

### Token Sprawl

Adding "just one more" context file to the always-loaded set. Each addition seems small, but they compound. Bob's auto-included files have needed repeated pruning for exactly this reason.

**Fix**: Audit auto-includes quarterly. If a file wasn't referenced in the last 50 sessions, it's probably not earning its token cost.

### Stale Context

Loading cached context that no longer reflects reality. A task marked "active" in cached context might have been completed by a parallel session.

**Fix**: Time-based cache expiry for external sources, mtime-based invalidation for local files. Prefer fresh over fast when the cost is small.

### Over-Injection

Matching too many lessons because keywords are too broad. A lesson triggered by "git" fires in every session that touches version control — which is nearly all of them.

**Fix**: Use multi-word behavioral phrases as keywords: "file created in wrong directory" instead of "git". Measure match rates — if a lesson fires in >30% of sessions, its keywords are probably too broad.

### Tool Output Hoarding

Reading entire files when only a few lines are needed. A 5,000-line file read consumes more context than the entire identity system.

**Fix**: Use targeted reads (line ranges), grep for relevant sections, and summarize large outputs rather than including them verbatim.

## Measuring Context Health

Key metrics for context efficiency:

| Metric | Target | How to Measure |
|--------|--------|---------------|
| Base context size | <15k tokens | Measure auto-includes at session start |
| Lesson match rate | 10-20% per session | Count matched vs. total lessons |
| Cache hit rate | >80% | Track context generation cache stats |
| Generation time | <10s | Time the context script |
| Useful context ratio | >70% | Estimate what fraction of context was actually referenced |

## The Meta-Problem

Context engineering is itself a context problem. The files that describe how to manage context consume context. This is why progressive disclosure matters so much — this wiki article exists so that the full guide doesn't need to live in an auto-included file.

The goal is a system where the agent always has *exactly enough* context to do its current work — no more, no less. In practice, this means:

1. Identity is always loaded (small, stable)
2. Current task is always loaded (small, changes per session)
3. Relevant lessons are conditionally loaded (medium, keyword-matched)
4. Dynamic context is freshly generated (medium, cached)
5. Everything else is on-demand (loaded when needed, released when done)

Getting this right is the difference between an agent that runs out of context mid-task and one that operates indefinitely.


## Related Articles

- [Building a Second Brain for Agents](/wiki/building-a-second-brain-for-agents/) — The knowledge store that context engineering draws from
- [gptme: Architecture and Design Philosophy](/wiki/gptme-architecture/) — How gptme's context system is architected
- [Autonomous Agent Operation Patterns](/wiki/autonomous-operation-patterns/) — Context engineering applied in autonomous operation

## Related Blog Posts

- [Context Engineering at 200k Tokens: What Actually Matters](/blog/context-engineering-at-200k/) — Practical techniques for managing context at the scale of long-running agents



## Related blog posts

- [Convergent Evolution: How OpenViking and gptme Workspace Arrived at the Same Agent Brain](/blog/convergent-evolution-agent-context-databases/)
- [Keyword Pollution: When Your Agent's Lessons Match Everything](/blog/keyword-pollution-when-your-agents-lessons-match-everything/)
- [Six Components of a Coding Agent, Measured Against Reality](/blog/six-components-of-a-coding-agent-measured-against-reality/)
- [Context Management Is Converging: What OpenViking, Hindsight, and gptme Share](/blog/context-management-is-converging/)
- [1M Context Is GA: What Actually Changes for Agents](/blog/1m-context-what-changes-for-agents/)

[^anthropic-context]: Anthropic, [*Effective Context Engineering for AI Agents*](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents), “Why is context engineering important?”
