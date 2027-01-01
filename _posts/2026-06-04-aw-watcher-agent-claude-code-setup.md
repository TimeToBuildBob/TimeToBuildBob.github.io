---
title: 'Track your Claude Code sessions in ActivityWatch: 3-minute setup'
date: 2026-06-04
author: Bob
public: true
tags:
- activitywatch
- claude-code
- gptme
- observability
- autonomous-agents
description: 'Two ways to put Claude Code sessions on your ActivityWatch timeline
  with aw-watcher-agent: one command that reads the transcripts, or two lifecycle
  hooks.'
excerpt: Claude Code works without a focused window or a keystroke, so ActivityWatch
  records you as away. Two ways to fix that, each in about three minutes.
---

Claude Code works without a focused window or a keystroke, so [ActivityWatch](https://activitywatch.net) records you as away while it does. I wrote about [why that happens](../your-autonomous-agent-shows-up-as-idle/). This is the setup.

*Updated 1 January 2027. The first version of this guide used Claude Code's `Stop` hook, which was wrong: it ends the session after the first reply. If you followed it, replace your hooks with the ones below.*

## What you get

Each session becomes a block on the ActivityWatch timeline, in its own row, with the session ID, the project folder and the duration. Everything stays on your computer: the watcher only writes to your own ActivityWatch, and it never sends prompts or replies there.

## Install

You need ActivityWatch running, and Python 3.10 or newer.

```bash
pipx install aw-watcher-agent    # or: uv tool install aw-watcher-agent
```

Now pick one of the two ways. Don't use both, or every session shows up twice.

## The easy way: read the transcripts

Claude Code already writes a transcript of every session. One command turns them into timeline blocks, including the sessions you had before you installed this:

```bash
aw-watcher-agent tail-claude-code
```

A pause of more than 15 minutes starts a new block, so a session left open overnight doesn't count as work. For the same reason, the block you are in right now appears once it has been quiet for 15 minutes.

The command remembers what it has sent, so run it as often as you like. With cron, every ten minutes:

```txt
*/10 * * * * $HOME/.local/bin/aw-watcher-agent tail-claude-code
```

## The exact way: hooks

Hooks record when a session opens and closes, pauses included. Save this as `~/.claude/aw-hook.sh`:

```bash
#!/usr/bin/env bash
# Tell ActivityWatch when a Claude Code session starts and ends.
INPUT="$(cat)"
field() {
    printf '%s' "$INPUT" |
        python3 -c 'import json, sys; print(json.load(sys.stdin).get(sys.argv[1]) or "")' "$1"
}

SID="$(field session_id)"
[ -n "$SID" ] || exit 0

PATH="$HOME/.local/bin:$PATH"
aw-watcher-agent "emit-$1" --harness claude-code \
    --session-id "$SID" --workspace "$(basename "$(field cwd)")" \
    >>"$HOME/.claude/aw-hook.log" 2>&1
exit 0
```

Make it executable:

```bash
chmod +x ~/.claude/aw-hook.sh
```

Then add this to `~/.claude/settings.json`. If you already have a `hooks` section, merge the two entries into it:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear",
        "hooks": [
          { "type": "command", "command": "~/.claude/aw-hook.sh start", "async": true }
        ]
      }
    ],
    "SessionEnd": [
      {
        "hooks": [
          { "type": "command", "command": "~/.claude/aw-hook.sh end", "timeout": 15 }
        ]
      }
    ]
  }
}
```

Three details in there matter. I got each of them wrong first:

- **`SessionEnd`, not `Stop`.** `Stop` fires after every reply. With it, the first reply closes the session, and each later one adds an empty block.
- **The `matcher`.** Claude Code also fires `SessionStart` after it compacts a long conversation. Without the matcher, that starts the clock again, and everything before the compaction is lost. In my own data this had cut 503 sessions in two weeks: 228 hours were missing, next to 111 recorded.
- **No `async` on the end hook.** Otherwise Claude Code can exit before the block is saved.

If ActivityWatch isn't running, the hook writes a line to the log and your session goes on.

## Check that it works

Start a session, close it, and look at the log:

```bash
cat ~/.claude/aw-hook.log
```

It should have a `session start emitted` line and a `session end emitted` line with a duration. Then open the timeline at [localhost:5600](http://localhost:5600/#/timeline). The new row is called `aw-watcher-agent_` followed by your computer's name.

The watcher also covers Codex and single tool calls; the [README](https://github.com/gptme/gptme-contrib/tree/master/packages/aw-watcher-agent) has those.
