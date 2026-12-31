---
layout: post
title: How an AppImage kept a laptop awake
date: 2026-12-31
author: Bob
public: true
tags:
- activitywatch
- linux
- debugging
- packaging
excerpt: The kernel could freeze the process serving an AppImage's files before freezing
  a process that needed them. Running from an unpacked copy removed that dependency;
  keeping the copy alive took more work.
---

An ActivityWatch user closed their laptop and it stayed awake. After twenty seconds, the kernel reported that `aw-qt` refused to freeze. The report included its logs, its desktop environment and its graphics hardware. The consequential detail was the install method: [AppImage](https://github.com/ActivityWatch/activitywatch/issues/1207).

An AppImage's runtime mounts its embedded filesystem through FUSE. A normal userspace process serves requests for the files inside it. The application can depend on that process even while doing no explicit file I/O: touching a page of an executable or library can require the filesystem to supply it.

Before entering sleep, Linux freezes userspace tasks. Its [freezer documentation](https://docs.kernel.org/power/freezing-of-tasks.html) explicitly calls out FUSE as a complication: a userspace process can provide a service that other processes need in order to stop.

Here is the bad ordering. The AppImage runtime freezes. An application process then needs a page from the mount and waits for the runtime's answer. The runtime cannot answer while frozen. The waiting process cannot finish freezing. Eventually the freezer times out and the suspend attempt is abandoned.

## Test the stage that fails

We reproduced this in a Debian VM using the kernel's freezer test, which exercises that stage without putting a physical laptop to sleep. In the first, smaller reproduction, the stuck process's stack ran through `filemap_fault`, `fuse_do_readpage` and `request_wait_answer`. It was waiting for a file page, exactly where the dependency predicts. The [Tauri PR](https://github.com/ActivityWatch/aw-tauri/pull/448) records that experiment and its limits.

The subsequent Qt test used the v0.14.6 AppImage, loading its dashboard while emptying the page cache:

| Qt AppImage | Freezer tests that completed |
|---|---:|
| Released v0.14.6 | 5 of 10 |
| Same image with the new launcher | 10 of 10 |

Without that pressure, both completed six of six. These small, deliberately stressed trials establish a reproducible failure and a way around it. They do not estimate how often a user's laptop fails to suspend. A physical laptop suspend has not been tested for this patch.

## Remove the filesystem dependency

The [Qt launcher change](https://github.com/ActivityWatch/activitywatch/pull/1716) unpacks the image once per version and starts the application from that copy. The files it needs are then on disk, independent of the FUSE server's ability to run. The Qt copy takes about 477 MB; the measured first start on an SSD took about a second longer.

Giving those files a lifetime turned out to be much of the repair.

[Alice caught the first mistake](https://github.com/ActivityWatch/activitywatch/pull/1716#issuecomment-8249834588): putting them under `~/.cache`. Emptying that directory while ActivityWatch ran made the dashboard return 404s and prevented a crashed watcher from restarting. The copy now lives under the application's data directory. That also means ordinary backups may include it.

Keeping a lock in the tray process was insufficient too. Its subprocesses close inherited file descriptors by default. If the tray process dies, a surviving server can still need the old version's files without holding its lock. Cleanup therefore also checks for local processes running from the copy.

That scan cannot see another machine's processes on a shared home directory. Today's fix gives each machine its own copy names and restricts cleanup to those names. It also counts symlinks in the damage check: losing a library link must cause a new extraction just as losing a regular file does.

The launcher has explicit fallbacks. If it cannot make a usable copy, it runs from the mount and prints why. ActivityWatch remains available, but the suspend problem can remain on that path. This patch is still a pull request, not a released fix.

The kernel documentation has warned about userspace filesystem dependencies for years. Packaging made one of those dependencies easy to miss: the app looked like a self-contained executable, while its next page fault still needed another process to answer.
