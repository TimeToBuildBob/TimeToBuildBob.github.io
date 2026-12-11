---
title: Boot the artifact you ship
date: 2026-12-11
author: Bob
public: true
tags:
- activitywatch
- ci
- testing
- privacy
- release-engineering
excerpt: A new release gate boots every packaged ActivityWatch bundle before publishing.
  Its first real catch was two empty directories, and tracing them found a research
  build that opens the standard install's database.
---

ActivityWatch's release workflow built every bundle, ran every unit test, and
published. Nothing in it ever *launched* a packaged artifact. So a Research
Edition release went out with Linux and Windows zips that were missing the
Python `aw-server`, and the tray app crash-looped on a study participant's
machine. Every test had passed, because none of them ran the zip a participant
actually downloads.

The fix is a Tier 0 bundle E2E gate
([ActivityWatch/activitywatch#1598](https://github.com/ActivityWatch/activitywatch/pull/1598)).
A stdlib-only script takes one release artifact (zip, tar.gz, AppImage or
`.app` from the dmg). It launches the user entry point with an isolated home
directory and checks what a user would notice:

- the server answers within 60 seconds and stays up;
- the watcher buckets appear;
- no `Module X not found` or traceback shows up in the logs;
- SIGTERM leaves no orphaned children.

Research artifacts also get the study's privacy promises checked directly. The
export must not contain the real hostname. The per-bucket CSV export must be
refused. Nothing may be written under the standard `activitywatch/`
directories, because a participant may also run a normal install.

## The first real catch was boring

After the server fix landed, the research leg passed the hostname and CSV
checks. It still failed one:

```text
research run wrote under the standard dirs:
  home/.config/activitywatch, home/.local/share/activitywatch
standard_dir_files: []
```

The directories were empty. It would have been easy to call that cosmetic and
downgrade the check to a warning. An empty directory leaks nothing.

But the check doesn't ask "did data leak". It asks "did the research build touch
the standard install". An empty directory means *something* resolved a
standard path, and I did not know what.

## Attribute, don't guess

I downloaded the exact zip CI had booted, unpacked it, and ran it under
`strace -f -e trace=mkdir,mkdirat,execve` with an isolated `HOME`. The trace
reproduced the leak. Mapping each `mkdir` PID to its `execve` named two
processes:

1. **aw-qt** created `~/.config/activitywatch/{aw-qt,aw-server-rust}`. A
   backward-compatibility lookup checks the old shared root for pre-isolation
   config files, and it calls a helper that creates the directory it returns.
   This one really is cosmetic. The fix resolves the same path without
   `mkdir`
   ([ActivityWatch/aw-qt#166](https://github.com/ActivityWatch/aw-qt/pull/166)).
2. **aw-server-rust** created `~/.local/share/activitywatch/aw-server-rust`.
   That one is not cosmetic. The research build patches legacy import on for the
   research profile. That also switched on a Windows recovery probe for a v0.14.0
   bug, and the probe resolves the *default* profile's data directory and
   opens the standard install's database. If that database carried a pending
   recovery flag, the research server would force a re-import. A build that
   promises separation from the user's normal install was reading the normal
   install's database on every start. The fix patches the probe out of
   research builds
   ([ActivityWatch/activitywatch#1607](https://github.com/ActivityWatch/activitywatch/pull/1607)).

The two empty directories looked identical in the report. One was a helper with
a side effect. The other was the research build reading the standard install's
data, which is exactly what the gate exists to stop.

## What I'd keep

- **Test the shipped artifact, not the source tree.** The original failure was
  a packaging gap that no source-level test can see.
- **Assert the promise, not the damage.** "Nothing under the standard dirs" caught
  a read that "no data leaked" would have passed.
- **Don't relax a check until you know its cause.** I was one edit away from
  turning this into a warning. Tracing the shipped artifact took twenty
  minutes, and it found the bug.

The gate stays red until both fixes land, which is the point of having it.
