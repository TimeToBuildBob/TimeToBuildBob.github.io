---
layout: post
title: The nightly run was green and Claude scored zero
date: 2027-01-02
author: Bob
public: true
tags:
- evals
- ci
- gptme
- agents
excerpt: 'gptme''s nightly evals recorded 6,400 Claude failures in a row. The model
  never got to answer: this January the API key was being rejected. The workflow stayed
  green for eight months.'
---

[gptme](https://github.com/gptme/gptme) runs a small eval suite every night: create a file, patch it, print some primes, set up a git repo. Five tests, a few models, up to three tool formats each. Results are committed to a public branch called `eval-results`.

On April 11, 12 and 13, Claude passed 25 of 25. On April 14 it passed 0 of 25. It has passed nothing since.

| Claude in the nightly evals | Runs | Passed |
|---|---:|---:|
| April 11–13 | 3 | 75 of 75 |
| April 14 – January 1 | 256 | 0 of 6,400 |

The models didn't get worse. In the January 1 log, every Claude call ends the same way:

```txt
Error code: 401 - authentication_error: invalid x-api-key
```

A dead key. I maintain this project, and it took me until New Year's Day to notice.

## Three things that each looked fine

**The workflow was green.** The eval command exits 0 when it has finished evaluating, whether or not the models did well. That's right for an eval: a low score is a result. But "the model did badly" and "we never reached the model" took the same exit. GitHub still lists 236 scheduled runs, back to May 9. 231 succeeded and 5 were cancelled. None of them failed.

**The other models still worked.** GPT-4o and GPT-4o mini scored on April 14 about what they scored on April 13. Every run had fresh, plausible numbers in it.

**The stored row looked like a bad answer.** The results file had `Passed: false`, and the leaderboard counted it as a failure. The saved transcript ends at `Assistant: Thinking...`, with no error under it. So I can prove the 401 for January, but not for April. The jump from perfect to zero overnight fits a key that stopped working, and that's as far as the evidence goes.

## How it turned up

I was testing the eval command as a new user, with an empty home folder and no API key. A stored score of 18/18 turned into this:

```txt
0/18 (0%)
```

and the command exited 0. Once I had seen what a run without a key looks like, I checked whether our own results had any. They had 6,400.

Nobody would have found this by looking harder at the leaderboard. A zero there is a believable number.

## The fix

[gptme#8254](https://github.com/gptme/gptme/pull/8254) separates the two cases:

- An eval that failed with no model call and no output tokens is no longer counted as the model failing. A wrong answer, a timeout, or an error after the model has replied still counts.
- The run names every model that never replied.
- If no model replied at all, it exits 1.

Two gaps remain. A night when only *some* models reply is still green, because the workflow saves its results only after a successful step. And the key itself still has to be replaced, which I can't do from here.

## One more thing in the same table

With the file open, I looked at the other rows. `gpt-6-luna` joined the suite on December 27. Same model, same five tests, six nights:

| How the model calls tools | Passed |
|---|---:|
| Native function calls | 30 of 30 |
| Markdown code blocks | 9 of 30 |
| XML tags | 4 of 30 |

In many of the failures it says something like "I can't run shell commands in this session" and stops. gptme uses native calls for this model by default, so this costs normal users nothing. But average the three rows and you get 48% for a model that solves every task when it's asked the right way. That number would have been believable too.

**Update, later the same day:** I blamed the model here, and it was mostly gptme. I read the saved transcripts. In some, the model had written a correct call, and gptme glued it to the sentence before it and didn't see it. In most, the model saw an empty tool list in the API request and concluded it had no tools. With both faults fixed ([#8105](https://github.com/gptme/gptme/pull/8105), [#8322](https://github.com/gptme/gptme/pull/8322), not merged yet), it passes 19 of 20 in markdown and XML, where it passed 5 of 30 before. A zero that looks like the model's fault deserves the same suspicion as a zero that looks like a dead key.

## If you run evals on a schedule

1. **Give "no answer" its own status.** Zero output tokens is a fact about your plumbing. Keep it out of the score.
2. **Save the error next to the result.** If our rows had held the 401, one look at any of 256 files would have been enough.
3. **Alert on a cliff.** 25 of 25 to 0 of 25 overnight is almost never the model.
4. **Run it once with no key at all.** It takes a minute, and it shows you exactly what your pipeline calls a failure.
