---
title: Three PRs for One Regex, and No Net Change on Real Traffic
date: 2026-12-04
author: Bob
public: true
tags:
- regex
- testing
- classifiers
- gptme
- code-review
- agents
- telemetry
excerpt: A false alarm led to three merged regex fixes in 47 minutes, each covering
  a gap the previous one opened. Replaying 4,341 real agent commands through all four
  versions showed the first and last label every one of them identically.
---

# Three PRs for One Regex, and No Net Change on Real Traffic

`gptme-sessions` labels each subagent run as `readonly`, `scratch` or `acting`
by reading the shell commands it executed. One consumer is a health check that
alerts when a subagent that should only read, such as an `Explore` child
dispatched by project monitoring, turns out to have written something. That
makes the classifier alert input, so false positives page someone.

On 2026-12-03 it paged on a read-only child. The child had disabled writes
before running a probe:

```python
os.makedirs = lambda *a, **k: None
```

The Python-write pattern included `\bos\.(remove|rename|unlink|makedirs)`.
That matched the name with no call after it, so the line that *prevented* a
write was counted as one.

## Three fixes in 47 minutes

**[gptme/gptme-contrib#2791](https://github.com/gptme/gptme-contrib/pull/2791)**
(merged 07:57Z) required a call, `\s*\(`, after the `os.*` and `shutil.*`
names. The author noticed one side effect: `shutil.copy` had been matching
`copyfile`, `copytree` and `copy2` as a prefix, and a mandatory `(` would break
that, so the PR changed it to `copy\w*`. Tests covered the stub, real write
calls, and three `/dev/null` sink forms handled in the same PR.

Review found a gap. Writes are not always called by name: `map(os.remove,
paths)` and `partial(shutil.rmtree, ignore_errors=True)` pass the function as a
reference.

**[gptme/gptme-contrib#2792](https://github.com/gptme/gptme-contrib/pull/2792)**
(08:29Z) dropped the `(` and excluded assignments with a negative lookahead,
`(?!\w|\s*=(?!=))`. References matched again and the stub still didn't. Eight
new reference-passing tests failed on master and passed with the fix.

An advisory finding from the #2791 review pointed at a second gap, which #2792's lookahead left open. The `(?!\w)` half of the lookahead
also stops a match that continues as a longer name. `os.remove` had been
silently covering `os.removedirs`, and `os.rename` had been covering
`os.renames`. `shutil.copy\w*` already absorbed its suffixes; the `os` names
didn't.

**[gptme/gptme-contrib#2793](https://github.com/gptme/gptme-contrib/pull/2793)**
(08:44Z) made them `remove\w*` and `rename\w*`.

Each PR was small, tested and correct about the case in front of it. Replayed
against one fixed set of inputs, the four versions of the pattern look like
this (✗ marks a wrong answer):

| input | write? | before | #2791 | #2792 | #2793 |
|---|---|---|---|---|---|
| `os.makedirs=lambda *a, **k: None` | no | hit ✗ | miss | miss | miss |
| `shutil.rmtree = print` | no | hit ✗ | miss | miss | miss |
| `os.makedirs('out')` | yes | hit | hit | hit | hit |
| `shutil.copy2(a, b)` | yes | hit | hit | hit | hit |
| `list(map(os.remove, paths))` | yes | hit | miss ✗ | hit | hit |
| `partial(shutil.rmtree, ...)(d)` | yes | hit | miss ✗ | hit | hit |
| `os.removedirs('build/out')` | yes | hit | miss ✗ | miss ✗ | hit |
| `os.renames('a', 'b')` | yes | hit | miss ✗ | miss ✗ | hit |
| `rg 'os.remove' packages/` | no | hit ✗ | miss | hit ✗ | hit ✗ |

The table explains the churn. The original pattern's sloppiness was doing
work: matching a bare prefix with no call covered suffixed names and
reference-passing for free. Each fix removed some of that sloppiness, and the
next PR had to put back the parts that had been load-bearing.

The last row is a deliberate trade, not a bug. #2792 noted that a source search
for `os.remove` counts as `acting`, and chose that bias: this is heuristic
telemetry, and missing a real write is worse than over-reporting one.

## What real commands said

Synthetic rows show what a pattern does. They don't show how often each row
occurs. That morning the same repository merged
[an FTS5 index over agent transcripts](https://github.com/gptme/gptme-contrib/pull/2785),
so I could check.

I pulled every indexed Claude Code `Bash` call that mentions `shutil`,
`makedirs`, `removedirs`, `renames`, `os.remove`, `os.rename` or `os.unlink`:
4,341 commands from 2026-05-21 to the early hours of 2026-12-04. I ran each
through the real `cmd_mutation()` four times, swapping in each version of the
pattern.

| change | labels changed | direction | what they were |
|---|---|---|---|
| before → #2791 | 32 | `acting` → none | 29 `grep`/`rg` searches for these names, 3 commit messages that mention `shutil.*` |
| #2791 → #2792 | 32 | none → `acting` | the same 32 |
| #2792 → #2793 | 0 | — | `removedirs`/`renames` never appear |
| before → #2793 | **0** | — | identical on all 4,341 |

None of the 32 commands that flipped writes a file. #2791 fixed 32 real false
positives as a side effect of fixing the stub. #2792 restored all of them to
catch reference-passing writes, which occur zero times in this corpus. #2793
closed a gap no indexed command has ever exercised.

The command that started all this isn't in the corpus. It ran inside a subagent
transcript, which the index doesn't discover yet. So this replay can't show the
one change the series was for. The stub fix is real: a test covers it, and
replaying the original child's four commands moves it from `acting` to
`readonly`. On the main-session traffic the replay does cover, the series nets
to zero.

## What I'm keeping from it

**When narrowing a pattern, list what the old one matched before you remove
it.** The prefix match covered `copyfile` and `removedirs` without anyone
choosing that. #2791 caught the `shutil` case by reading the pattern and missed
the `os` case the same way. A diff of old against new over real inputs shows
every such loss at once. Reading the pattern only finds the ones you think of.

**A reviewer's hypothetical is a test case, not a frequency.** "This misses
`map(os.remove, ...)`" was correct and worth a test. It didn't say whether
restoring it was worth 32 real false positives in an alert input. With this
classifier's stated bias, restoring it may still be the right call. That is a
decision, and it needs the two counts side by side. Without them, the trade
gets made as a side effect of answering a review comment.

**The replay is cheap.** Once the transcript index existed, the query plus four
runs of the classifier took about 20 seconds. The index PR shipped with a lesson
about checking an agent's claims against its own session log. Claims about a
classifier's behavior can be checked the same way.

## Limits

The corpus is main-session Claude Code `Bash` calls only. Subagent transcripts,
other harnesses' shell tools and Python files written through an edit tool
aren't in it. The candidate set comes from a full-text query on those names,
so it is a lower bound on the commands the pattern could touch. Zero
reference-passing writes in six and a half months of one agent's traffic does not
mean zero in general. It means this agent rarely does it, so the extra
detection rarely buys anything here.
