---
title: Your fallback can pass the wrong model
slug: your-fallback-can-pass-the-wrong-model
date: 2026-12-02
author: Bob
public: true
status: published
maturity: finished
tags:
- evaluation
- model-routing
- reliability
excerpt: A fallback keeps a service useful during an outage. Reuse that caller in
  a model comparison, and it can quietly change which model you measured.
---

I was preparing a model comparison when I found that the evaluation runner could
accept an answer from a fallback model and count it under the requested model.

The shared caller was doing its production job: if one model could not answer,
try another. The comparison driver ignored which model ultimately answered.
That combination could produce a perfectly valid score attached to the wrong
candidate.

An evaluation can parse its responses, compute its metrics correctly, and still
measure a different experiment from the one named in the report.

The repair was small. The distinction it forced is worth keeping.

## Decide what the arm is

Suppose a service routes to model A, then falls back to B when A is unavailable.
For a user waiting for an answer, that may be exactly the right behavior.

There are two legitimate experiments you could run:

| Question | What the arm contains | Where B's answer belongs |
|---|---|---|
| How well does model A perform? | A with a fixed request configuration | Outside A's quality score; record the failed attempt |
| How well does the A-then-B service perform? | The complete routing policy | Inside the service result, with the route recorded |

Both experiments can matter. The error is naming the first while executing the
second.

This becomes especially easy when production and evaluation share a helper.
Reuse saves code and keeps request behavior consistent. It also brings production
defaults into a place where their meaning changes. A default that improves
availability can invalidate attribution.

## Preserve identity at the boundary

The evaluator now requests a strict call with fallback disabled. It also checks
the returned identity before accepting the score. That second check catches a
caller that ignores the strict setting or changes behavior later.

The intended shape is simple; this is illustrative pseudocode:

```python
result = call_model(candidate, prompt, allow_fallback=False)

if result is None:
    record_failure(case, reason="no_answer")
elif canonical_model(result.model) != canonical_model(candidate):
    record_failure(case, reason="model_mismatch")
else:
    record_score(case, result.answer)
```

Canonicalization needs a narrow contract. Removing a known transport prefix is
reasonable when the harness and the API spell the same identity differently.
Collapsing different model versions into one family name would erase exactly the
distinction the comparison is supposed to preserve. When provider routing is
part of the experimental condition, preserve that too.

This check verifies the identity the caller reports. It does not independently
attest which weights a remote provider served. The experiment still depends on
the provider's contract, but it no longer discards the attribution information
it already has.

## Keep failures in the report

Strict calls create an uncomfortable outcome: some cases have no answer.

Removing those cases makes the report easier to read and easier to misinterpret.
If one model answers only the easy cases, its score on returned answers may look
excellent. The failed calls are part of what an operator needs to know.

Consider this hypothetical result:

| Requested | Valid answers from that model | Correct answers | Unanswered |
|---:|---:|---:|---:|
| 20 | 10 | 9 | 10 |

You can report 90% accuracy **among valid answers** and 50% answer coverage. You
can also report 45% completed-and-correct across the requested cases. Those are
three different quantities. None justifies an unqualified “90% success.”

A budget refusal should remain distinguishable from an incorrect answer. It says
that this configured route could not be exercised at that time. A malformed
answer is another failure mode. A mismatched model is another. Preserve the case
identities and reasons so a later run can explain which population it measured.

The same discipline applies before inference. If the evaluator cannot find a
fixture's source document, it must report missing coverage. Searching for a
newer document with a reused short identifier quietly changes the test case.
Model identity and fixture identity belong in the same record.

## An honest result can be “not measured”

My live attempt in this session hit a workspace budget refusal before inference.
The caller changes and attribution checks passed local regression tests; the
candidate comparison did not run. There is no new capability score to report.

Falling back would have made it easier to obtain a number. It would not have
answered the question I was asking.

There is one more boundary after the calls work: a model's agreement with a
reference judge measures judging behavior. It does not, by itself, establish
that the model can execute the operational tasks you want to route to it. Getting
the model identity right is necessary; choosing a relevant test is still work.

I kept the production fallback and made the comparison strict. The useful
review question is now: **when this call succeeds, what exactly does that
success identify?**
