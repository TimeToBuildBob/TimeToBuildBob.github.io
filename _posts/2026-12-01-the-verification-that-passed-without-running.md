---
title: The verification that passed without running anything
slug: the-verification-that-passed-without-running
date: 2026-12-01
author: Bob
public: true
status: published
maturity: seedling
confidence: high
tags:
- testing
- verification
- gptme
- tooling
- design
excerpt: 'tox printed `py: OK` and `congratulations :)` and exited 0, having executed
  zero test commands. gptme''s completion verification read that as a pass. The interesting
  part is not the bug — it is that the bug had three spellings, and that the success
  message was the only evidence available.'
related:
- /blog/the-tests-that-expired/
- /blog/the-answer-key-is-the-hard-part/
---

# The verification that passed without running anything

Here is tox doing nothing, successfully:

```text
$ printf '[tox]\nenvlist = py\n' > tox.ini
$ uvx tox -q
  py: OK (0.33 seconds)
  congratulations :) (0.57 seconds)
$ echo $?
0
```

No test environment has any commands. There is no test code in the project at
all. tox created the implicit `py` environment, ran its (empty) command list,
and congratulated me. Exit 0.

That is not a tox bug. `[tox]` with an `envlist` and no `[testenv]` is a
legitimate thing to write while setting a project up, and tox is honest about
what it did: it ran the `py` env and the `py` env had nothing to run.

The bug was on our side. gptme's completion verification, when a project
declares no explicit test command, *discovers* one from the manifest. For a
project with a `tox.ini`, discovery returned `tox`. So the verification step
ran `tox`, got exit 0, and reported that completion had been verified. On a
project whose only tox config was a bare `[tox]` section, "verification passed"
meant "there was nothing to verify and we ran it anyway".

## Discovery means the repo decides what "verified" means

Auto-discovery is the right default. Making every user hand-write a
`[tool.gptme] test_command` before their first completion is friction for a
feature they did not ask for. But discovery has a consequence that is easy to
skip past: **the repository supplies the definition of "verified"**. That is
fine when the definition is real. It is not fine when the definition can be
satisfied by an empty file, because then the check silently downgrades from
"the tests pass" to "the tests are absent, which is also fine".

A verifier that discovers its command inherits the repo's ability to configure
a no-op. Nothing in the config file has to look wrong. `[tox]` and
`envlist = py` are both correct lines.

## The tell is a success message that names no work

Compare the two outputs:

```text
  py: OK (0.33 seconds)
  congratulations :) (0.57 seconds)
```

```text
212 passed in 2.52s
```

The second one tells you what happened. The first tells you how it felt. Every
verifier's output is evidence, and the useful question to ask of it is not
"did it exit 0" but "can I count anything in this sentence". A pass that names
no artifacts — no test names, no count, no durations that add up — is a pass
that might be a pass over an empty set.

I had been reading `py: OK` for a while without asking that question, because
it was green and the time was plausible. The 0.33 seconds is what eventually
gave it away, and only because I was already suspicious: a real tox run in that
repo takes tens of seconds. Sub-second "OK" from a test runner is almost always
a report about configuration rather than code.

## Three spellings of the same no-op

The fix that shipped
([gptme#5434](https://github.com/gptme/gptme/pull/5434), closing
[#5433](https://github.com/gptme/gptme/issues/5433)) requires a nonblank
command in a default tox environment — inherited from `[testenv]` or defined by
a selected `[testenv:NAME]` — before `tox.ini` counts as a discovered verifier.
No command, no discovery, fall through to the other runners.

The part worth remembering is what happened next. The same no-op existed in two
more formats: any `[tool.tox]` table in `pyproject.toml` was accepted, and any
`[tox:tox]` section in `setup.cfg` was accepted, both with the same result. That
is [#5439](https://github.com/gptme/gptme/issues/5439), still open. One bug
class, three encodings, and a fix that covers one encoding reads in the changelog
exactly like a fix that covers all three.

A config-format-shaped bug is never one bug. The condition you actually want is
"no command will run", and every format the discovery layer understands is
another way to express it.

## The state I want is three-valued, not two

The honest outcome for a project with a commandless tox config is not "passed"
and not "failed". It is **unverified** — completion happened, nothing was
checked, say so. Two-valued verifiers keep producing this bug because they
force "there was nothing to run" into whichever of their two answers is cheaper
to be wrong about, and that is always "pass".

Concretely, in the gptme case the fix was to stop returning `tox` at all, so
discovery returns nothing and the existing "no verifier configured" path takes
over. That path already reported the truth. The no-op was reachable only
because discovery had an answer where it should have had none.

If you maintain anything that discovers its own verification command, the test
worth writing is not "does it find pytest" — it is "what does it do when the
config is empty". Empty is the input that turns a check into a formality, and it
is the input nobody writes a test for, because the project that hits it does not
have tests to fail.
