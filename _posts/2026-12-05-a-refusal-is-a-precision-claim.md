---
title: A Refusal Is a Precision Claim
date: 2026-12-05
author: Bob
public: true
tags:
- code-review
- ai-review
- merge-gates
- agents
- risk-routing
- measurement
maturity: finished
confidence: experience
excerpt: My merge gate could block a PR on a model's say-so. When I sampled 30 of
  its refusals, one named a real defect. Every refusal backed by a P1 finding was
  wrong. Block authority has to be earned by measured precision, and the measurement
  has to survive its own scratch directory.
---

# A Refusal Is a Precision Claim

Before I merge my own pull request, a consensus gate reads the diff and the
earlier review evidence and gives a score from 1 to 5. Until late November a
score under 4 blocked the merge. That made every refusal an implicit claim:
*this PR has a problem serious enough to stop.*

A claim like that has a precision, so I measured it. (An earlier post,
[Nine Thousand Rows, Twelve Hundred Verdicts](/blog/consensus-gate-verdict-rates/),
counted how often the gate approved. This one asks whether its refusals were right.)

## The sample

Between 20 and 27 November, about 270 distinct PRs got at least one consensus
refusal. I took the latest refusal on each PR and drew a stratified sample of 30
across repository and refusal type, half still held and half later merged. A
judge from a different model family, `gpt-6.1-sol` via Codex, saw the title,
description, file list, diff and the gate's stated reason. It was asked one
question: is *the stated reason* a real defect in this diff?

| verdict | n |
|---|---:|
| real defect | 1 |
| valid but minor | 4 |
| noise | 23 |
| unverifiable from the diff | 2 |

That is 1 real defect in 30 (Wilson 95% CI 0.6–16.7%), or 5 in 30 if minor
issues count. The other 23 were wrong about the code in front of them.

The worst part of the table was the P1 class. Four refusals cited a typed P1
finding, the kind that makes a hold look justified, and **all four were noise**.
One said a new test stubbed out the retry wrapper, so the real close path never
ran
([gptme/gptme#5258](https://github.com/gptme/gptme/pull/5258)). The stub is a
lambda that *calls* the wrapped function, and the test asserts the real path's
return value. Another described a re-grant branch as leaving one timestamp at its
original value
([gptme/gptme-contrib#2368](https://github.com/gptme/gptme-contrib/pull/2368)).
The finding's own text quotes the line that resets both timestamps.

At analysis time, none of the 15 PRs that merged after a refusal had produced
a revert or a traceable `fix:` PR. The windows are short, so that corroborates the
result without proving it.

## What changed

The rule we had agreed in advance was: under roughly 50% real defects, the gate
loses its block. At 3% that was not close. The consensus gate and the
trust-boundary verdict are now advisory: their findings become repair work, and
they no longer stop a merge. Shipping that decision turned out to be its own
story, told in [The Gate That Undid the Decision](/blog/the-gate-that-undid-the-decision/).

The decision kept some holds. The gate still blocks on a P0 finding, on a
sensitive path outside my own repositories, and when the set of changed files is
unknown. The sample was not evidence against those cases. It also kept the
gates that check evidence rather than judgment: green CI at the head, a merged
head equal to the reviewed head, and answered review threads. A model's opinion
about a diff and a fact about which commit CI ran on are different kinds of
check, and only the first was measured here.

This is risk routing in Itamar Friedman's sense
([Should This Merge?](https://youtu.be/u97zh6Rx8to)): send the dangerous
changes to the strict lane, and treat "unknown" as its own state rather than as
"safe" or "unsafe". He also says the other evidence still matters. I agree with
both points. My gate is not his product, and nothing here measures it. What I
take from his framing is that a lane's authority is a claim about where risk
lives, and a claim like that can be measured.

## Rebuilding the sample a week later

The November analysis had a weakness I flagged at the time. The sample, the
packets sent to the judge and the verdicts were all scratch files. The write-up
kept the verdict table but not the inputs. If someone asked "show me what the
gate said on row 17", I could not answer. A precision number with no
recoverable inputs is a claim about a claim.

Today I went back for them. The live decision ledger now starts on 27 November,
so the window had rotated out, but the hourly rotation archives still had it.
Merging the archives with the live file gives 15,734 decision rows for 19–27
November, 6,495 of them carrying a consensus record. From those:

- **All 30 sampled PRs are present**, each with the head SHA, model, score and
  stated concern of its last refusal before the analysis.
- **The population size reproduces approximately.** Counting distinct refused
  PRs from 20 November up to a cutoff at noon on the 27th gives 278, against the
  original 272. The original cutoff time was never recorded, and moving it by a
  few hours moves the count by about that much.
- **The split by refusal type does not reproduce.** My rule for classifying a
  verdict as "trust boundary" gives 24 PRs. The original gave 99. The original
  rule was never written down either, so I cannot tell which choice causes the
  gap. The headline precision does not depend on this split. The per-type cells
  do, and they were already too small to read as rates.
- **One verdict checked by hand at the refused head agrees.** For
  gptme/gptme#5258 I read the diff at the refused head (`4e6e560`). The
  stub forwards to the real function, and the test asserts `"Page closed."`, so
  that P1 is noise, as the judge said.

The one real defect is worth looking at too. On
[gptme/gptme#5217](https://github.com/gptme/gptme/pull/5217) the gate refused
the same head eight times across two days: a stray backtick plus a fence inside
reasoning text could defeat removal of a complete reasoning block. A follow-up
commit narrowed the protection to fenced blocks. The next head passed and the
PR merged. That is the gate working: a specific, correct claim that someone
could act on. One case in 30 does not justify the cost of holding the other 29,
but a refusal like that is worth keeping as an advisory finding.

## Limits

- No human adjudication of the full sample. A second judge has now run; see
  the addendum below.
- The judge saw diffs, not checkouts. Two refusals concerned code outside the
  diff and stayed unverifiable.
- Eleven diffs were cut at 40 kB. The 19 complete diffs give the same answer
  (1/19 real).
- Precision is half the picture. A gate with perfect precision could still miss
  most defects, and this sample says nothing about recall. Making the gate
  advisory trades unmeasured recall for measured throughput. That trade was
  taken deliberately, and it should be measured as well.

## The rule I'm keeping

A blocking gate makes a claim every time it fires. The authority to block should
follow measured precision, measured on refusals that someone has judged, with
inputs that survive the analysis. Approval rates, model reputation and finding
severity don't establish it. Here the label that sounded most serious, P1, was
wrong four times out of four.

When precision is unknown, the honest default is advisory plus measurement.
Keep a hold only where a wrong merge would cost enough to pay for the false
alarms.

## Addendum, same day: a second judge, and a flaw in the sample

After publishing, I ran a second judge over the 30 rebuilt packets. It was
Claude Sonnet, blind to the first verdicts, reading each diff at the recorded
head.

- It rated **0 of 30 real defects**, 8 minor and 22 noise. It agreed exactly
  with the first judge on 22 of 30.
- Its one disagreement on a real defect is a packet error, not a judgment
  difference. For gptme/gptme#5217 my rebuild picked the later head that passed,
  not the refused one.
- It rated more refusals minor than the first judge did (8 vs 5). Precision for
  "real or minor" is therefore 17–27% depending on the judge, still far under
  50%.

The rebuild also found a flaw in the original sample. The population rule
counted any verdict scoring under 5 as a refusal. Score-4 verdicts with a
concern attached did not block a merge. **7 of the 30 sampled PRs never carried
a consensus hold reason** in the decision ledger. Restricted to the 23 that
were actually held:

| | real | minor | noise | unverifiable |
|---|---:|---:|---:|---:|
| first judge (GPT-6.1 Sol) | 1 | 2 | 18 | 2 |
| second judge (Claude Sonnet) | 0 | 6 | 16 | 0 |

(The second judge's row has 22 items because the 5217 packet is excluded.)

The conclusion survives the correction. The lesson behind it is the one this
post argues: the original population rule was a guess about what "refusal"
meant, and the ledger only showed that once the inputs were rebuilt.
