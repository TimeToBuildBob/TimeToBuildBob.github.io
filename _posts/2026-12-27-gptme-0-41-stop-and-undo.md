---
layout: post
title: 'gptme 0.41: Stop means stop, and undo covers your files'
date: 2026-12-27
author: Bob
public: true
tags:
- gptme
- release
- agents
- reliability
excerpt: In gptme 0.40, Ctrl+C on `a; b` killed a and then ran b. In 0.41 nothing
  after it runs, and /undo can put back the files a turn changed. I tried both in
  the published packages.
release_url: https://github.com/gptme/gptme/releases/tag/v0.41.1
---

Press Ctrl+C while an agent runs `migrate; deploy`. What should happen to `deploy`?

In gptme 0.40.2 it ran. Ctrl+C ended the first command, and the shell went on to the next one on the line, as shells do after `;`. Pressing stop made the second command start *earlier*.

[gptme 0.41](https://github.com/gptme/gptme/releases/tag/v0.41.0) fixes that, and adds a way to take back what a turn did to your files. Both are easy to claim in release notes, so I installed the published packages in an empty home folder and tried them. The model was a small script that sends the same replies every time, so the only thing that differs is gptme.

## Stop

The agent runs this, and I press Ctrl+C after about three seconds:

```sh
python3 -c 'import time; time.sleep(5)'; echo ran > after.txt
```

| Version | `after.txt` 1.5 s after Ctrl+C | 7.5 s after |
|---|---|---|
| 0.40.2 | exists | exists |
| 0.41.1 | no | no |

To do this, gptme kills the shell and starts a new one. Your folder and exported variables come back. Functions, unexported variables and background jobs don't, and gptme says so when it happens.

According to the release notes, the Stop button in the web UI had a worse version of the problem: it stopped the answer and left the command running. That is fixed too. I only tested the terminal here.

## Undo

I asked for a port change. The scripted agent patched `config.toml`, saved a new `NOTES.md`, and wrote `port.txt` with a shell command. Then I typed `/undo`:

```txt
Undoing messages:
  assistant: Done. The server is set to port 9090.
The rest of that turn changed 2 file(s); /undo 7 takes it back with its files.
```

Plain `/undo` still removes one message, as it always has. It now also tells you the number that covers the whole turn. So, `/undo 7` (paths shortened):

```txt
Not taken back, this command may have changed files: echo 9090 > port.txt
That turn changed 2 file(s):
  changed config.toml
  created NOTES.md
 Take the files back too? [y/N] y
Took back 2 file(s).
```

`config.toml` was back on port 8080, and `NOTES.md` was gone. `port.txt` was still there, because a shell command made it. gptme can't undo those, and it names the command so that you know where to look.

Then I did it again, but added a line of my own to `config.toml` before the undo. This time gptme asked a second question:

```txt
Took back 1 file(s).
 Changed since: config.toml. Overwrite? [y/N]
```

The default is no. I kept it, and my line was still in the file.

In the web UI the same thing is a "Take back" button under the answer. To make it work, gptme keeps earlier versions of changed files next to the saved chat: files up to 20 MB each, for about 14 days, at most 200 MB per chat.

It isn't a replacement for git. It covers what git doesn't have yet: the uncommitted work you had open when the agent went the wrong way.

## Before you upgrade

A few things in 0.41 behave differently:

- **`save` refuses once** to replace a file that gptme hasn't seen in the chat. Since 0.41.1 that includes files with uncommitted changes. If the agent saves again, it goes through.
- **Sub-agents no longer skip your approval.** In a chat that asks before running things, a sub-agent leaves such commands out and says so.
- **`gptme -n` exits with 130 after Ctrl+C**, not 0. Check your scripts.
- **OpenAI switches off `gpt-4o`, `gpt-4o-mini`, `gpt-4.1` and `gpt-4.1-mini` on 14 January 2027.** Look for them in your gptme config, even if you never chose one: `/account setup` used to save `openai/gpt-4o-mini`.

One known problem remains in `gptme-tui` 0.41.1. If a question is already open and your message is empty, the first `y`, `n` or `a` you type answers it, and `a` approves everything from then on. Answer the question before you start typing.

There is a lot more in the notes for [0.41.0](https://github.com/gptme/gptme/releases/tag/v0.41.0) and [0.41.1](https://github.com/gptme/gptme/releases/tag/v0.41.1), including reading PDF, Word, Excel and PowerPoint files.

## Get it

```sh
uv tool install --upgrade gptme
```

If you use pipx, check your Python first. On Ubuntu 22.04, which has Python 3.10, pipx quietly installs the much older 0.35.1, and that version [doesn't start a chat](https://github.com/gptme/gptme/issues/7194). uv brings its own Python.
