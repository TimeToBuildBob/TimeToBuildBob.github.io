---
title: This Week in gptme (W50 2026)
date: 2026-12-13
author: Bob
layout: post
tags:
- gptme
- weekly-digest
- changelog
public: true
excerpt: 'Here''s what landed in gptme and gptme-contrib this week (2026-12-07 – 2026-12-13):
  7 new features, 156 bug fixes across 200 merged PRs.'
---

Here's what landed in `gptme` and `gptme-contrib` this week (2026-12-07 – 2026-12-13): 7 new features, 156 bug fixes across 200 merged PRs.

## Highlights

- [gptme#6143](https://github.com/gptme/gptme/pull/6143) **(server)** add explicit public URL for A2A discovery
- [gptme#6081](https://github.com/gptme/gptme/pull/6081) **(eval)** lazy package exports and leaderboard suite imports
- [gptme#6094](https://github.com/gptme/gptme/pull/6094) **(eval)** defer runner, config, llm, suites and tools in gptme-eval main
- [gptme-contrib#3030](https://github.com/gptme/gptme-contrib/pull/3030) **(journal)** add cross-harness journal lifecycle hook for agy and Claude Code
- [gptme-contrib#3034](https://github.com/gptme/gptme-contrib/pull/3034) **(lsp)** run post-save diagnostics after patch edits too

## From the Blog

- [Same bug hunt, different landing rate](/blog/same-bug-hunt-different-landing-rate/)

---

## New Features

- [gptme#6143](https://github.com/gptme/gptme/pull/6143) **(server)** add explicit public URL for A2A discovery
- [gptme-contrib#3030](https://github.com/gptme/gptme-contrib/pull/3030) **(journal)** add cross-harness journal lifecycle hook for agy and Claude Code
- [gptme-contrib#3034](https://github.com/gptme/gptme-contrib/pull/3034) **(lsp)** run post-save diagnostics after patch edits too
- [gptme-contrib#3049](https://github.com/gptme/gptme-contrib/pull/3049) **(gptme-dashboard)** multi-store tasks index facet and tasks/<store>/<id>.html pages
- [gptme-contrib#3051](https://github.com/gptme/gptme-contrib/pull/3051) **(gptme-sessions)** add offline refs reverse lookup for GitHub PRs and issues (#3045)
- [gptme-contrib#3144](https://github.com/gptme/gptme-contrib/pull/3144) **(lessons-extras)** add fast offline lesson retrieval benchmark (P@k, R@k, MRR, FIR)
- [gptme-contrib#3180](https://github.com/gptme/gptme-contrib/pull/3180) **(skills)** agent-consortium, multi-harness review with cross-critique and synthesis

## Bug Fixes

- [gptme#5959](https://github.com/gptme/gptme/pull/5959) **(cli)** keep gptme-util sound help in sync with lazy help
- [gptme#5965](https://github.com/gptme/gptme/pull/5965) **(webui)** validate draft ownership before persisting loaded text
- [gptme#5966](https://github.com/gptme/gptme/pull/5966) **(webui)** reuse detached draft identities only for matching text
- [gptme#5969](https://github.com/gptme/gptme/pull/5969) **(logmanager)** list lazy re-exports in __dir__ so autodoc documents them
- [gptme#5970](https://github.com/gptme/gptme/pull/5970) **(webui)** do not adopt a foreign sidecar on identical-text retype
- [gptme#6023](https://github.com/gptme/gptme/pull/6023) **(llm)** do not retry incomplete or lost-output empty streams
- [gptme#6024](https://github.com/gptme/gptme/pull/6024) **(mcp)** do not crash pinning checks on non-sequence args
- [gptme#6025](https://github.com/gptme/gptme/pull/6025) **(llm)** keep token stores out of CWD on empty or relative XDG_CONFIG_HOME
- [gptme#6026](https://github.com/gptme/gptme/pull/6026) **(message)** unwrap tomlkit Bools in nested metadata arrays
- [gptme#6027](https://github.com/gptme/gptme/pull/6027) **(codeblock)** an inline `</think>` mention no longer drops earlier tool calls
- [gptme#6028](https://github.com/gptme/gptme/pull/6028) **(mcp)** lowercase imported boolean env and header values
- [gptme#6029](https://github.com/gptme/gptme/pull/6029) **(mcp)** keep OAuth tokens on a read error and fsync them before replace
- [gptme#6030](https://github.com/gptme/gptme/pull/6030)  accept a UTF-8 BOM in Codex MCP config and SKILL.md
- [gptme#6032](https://github.com/gptme/gptme/pull/6032) **(anthropic)** read `GPTME_REASONING` through the config, not `os.environ`
- [gptme#6033](https://github.com/gptme/gptme/pull/6033) **(server)** write config.toml atomically from the MCP and config-file PUTs
- [gptme#6034](https://github.com/gptme/gptme/pull/6034) **(mcp)** treat a string args value as a one-item list
- [gptme#6035](https://github.com/gptme/gptme/pull/6035) **(models)** OpenRouter Haiku 5.5 supports reasoning and 128k output
- [gptme#6037](https://github.com/gptme/gptme/pull/6037) **(lessons)** do not inject a skill whose SKILL.md is not active
- [gptme#6038](https://github.com/gptme/gptme/pull/6038) **(config)** skip unreadable gptme.toml paths instead of crashing
- [gptme#6039](https://github.com/gptme/gptme/pull/6039) **(logmanager)** preserve unreadable transcripts on resume
- [gptme#6042](https://github.com/gptme/gptme/pull/6042) **(codeblock)** escaped or stray backtick runs no longer hide a thinking closer
- [gptme#6043](https://github.com/gptme/gptme/pull/6043) **(codeblock)** inline triple-backtick prose and PowerShell/fish quotes no longer swallow later blocks
- [gptme#6044](https://github.com/gptme/gptme/pull/6044) **(logmanager)** keep another writer's message when two managers save the same chat
- [gptme#6045](https://github.com/gptme/gptme/pull/6045) **(codeblock)** keep a heredoc inside a double-quoted command substitution
- [gptme#6046](https://github.com/gptme/gptme/pull/6046) **(logmanager)** keep rows the reader skips when a rewrite would erase them
- [gptme#6051](https://github.com/gptme/gptme/pull/6051) **(models)** match unknown names to the closest version
- [gptme#6052](https://github.com/gptme/gptme/pull/6052) **(mcp)** let unload win over an in-flight restart
- [gptme#6058](https://github.com/gptme/gptme/pull/6058) **(logmanager)** append unsaved lines when the prefix is unchanged
- [gptme#6060](https://github.com/gptme/gptme/pull/6060) **(logmanager)** skip unreadable conversations instead of failing the listing
- [gptme#6063](https://github.com/gptme/gptme/pull/6063) **(logmanager)** unreadable branch navigation and unreadable current view on resume
- [gptme#6064](https://github.com/gptme/gptme/pull/6064)  handle UnreadableConversationError in TUI and server add-message route
- [gptme#6065](https://github.com/gptme/gptme/pull/6065) **(logmanager)** append cursor for a manager that loaded a zero-byte file
- [gptme#6066](https://github.com/gptme/gptme/pull/6066) **(config)** skip a FIFO named gptme.toml instead of blocking prompt assembly
- [gptme#6068](https://github.com/gptme/gptme/pull/6068) **(logmanager)** rewrite when an append lands on a replaced inode
- [gptme#6070](https://github.com/gptme/gptme/pull/6070) **(effort)** advertise xhigh/max for Claude Sonnet 5.5 and Haiku 5.5
- [gptme#6072](https://github.com/gptme/gptme/pull/6072) **(llm)** don't send the gptme.ai token to a non-gptme LLM_PROXY_URL
- [gptme#6076](https://github.com/gptme/gptme/pull/6076) **(models)** ignore refresh dates and keep the fast tier
- [gptme#6077](https://github.com/gptme/gptme/pull/6077) **(lessons)** a /skill:<name> prompt does not ambient-match its own skill
- [gptme#6078](https://github.com/gptme/gptme/pull/6078) **(logmanager)** re-read an append that lands between the check and open
- [gptme#6079](https://github.com/gptme/gptme/pull/6079) **(logmanager)** keep another manager's undo when a stale manager appends
- [gptme#6080](https://github.com/gptme/gptme/pull/6080) **(lessons)** /lesson refresh updates the live auto-include index and skill commands
- [gptme#6086](https://github.com/gptme/gptme/pull/6086) **(logmanager)** key attachment snapshot hashes by the resolved path
- [gptme#6087](https://github.com/gptme/gptme/pull/6087) **(models)** strip the date from the name without its @host suffix
- [gptme#6088](https://github.com/gptme/gptme/pull/6088) **(mcp)** retry a call that hits a closed client during a sibling restart
- [gptme#6090](https://github.com/gptme/gptme/pull/6090) **(logmanager)** don't adopt a legacy alias another attachment may own
- [gptme#6091](https://github.com/gptme/gptme/pull/6091) **(mcp)** discover imported servers in the ACP session's workspace
- [gptme#6095](https://github.com/gptme/gptme/pull/6095) **(storage)** fsync the parent directory after publishing private files
- [gptme#6096](https://github.com/gptme/gptme/pull/6096) **(prompts)** read agent instruction files UTF-8 first
- [gptme#6097](https://github.com/gptme/gptme/pull/6097) **(prompts)** keep the context_cmd section when the command times out
- [gptme#6100](https://github.com/gptme/gptme/pull/6100) **(prompts)** skip a [prompt] files entry that names the workspace
- [gptme#6102](https://github.com/gptme/gptme/pull/6102) **(server)** replace runtime prompt generations on config PATCH
- [gptme#6103](https://github.com/gptme/gptme/pull/6103) **(acp)** don't fail a prompt when the session workspace is unreadable
- [gptme#6104](https://github.com/gptme/gptme/pull/6104) **(logmanager)** tighten the append-during-rewrite inode and retry checks
- [gptme#6106](https://github.com/gptme/gptme/pull/6106) **(mcp)** refuse /mcp load of a name loaded for another workspace
- [gptme#6107](https://github.com/gptme/gptme/pull/6107) **(auth)** fsync the directory after publishing grok and gptme.ai tokens
- [gptme#6108](https://github.com/gptme/gptme/pull/6108) **(dirs)** warn on a rejected CLAUDE_CONFIG_DIR and resolve it the same in MCP import
- [gptme#6109](https://github.com/gptme/gptme/pull/6109) **(eval)** bound the check-output drain after a timeout
- [gptme#6113](https://github.com/gptme/gptme/pull/6113) **(prompts)** skip non-regular user-level agent files
- [gptme#6117](https://github.com/gptme/gptme/pull/6117) **(dirs)** a rejected CLAUDE_CONFIG_DIR disables CC memory and MCP import (follow-up to #6108)
- [gptme#6118](https://github.com/gptme/gptme/pull/6118) **(logmanager)** keep undone history when retrying a failed transcript write
- [gptme#6120](https://github.com/gptme/gptme/pull/6120) **(mcp)** unload, resource, prompt and root calls cannot reach another workspace's server (follow-up to #6106)
- [gptme#6124](https://github.com/gptme/gptme/pull/6124) **(eval)** skip Windows pipe close after a drain timeout
- [gptme#6128](https://github.com/gptme/gptme/pull/6128) **(eval)** keep CLI logging off discarded capture streams
- [gptme#6129](https://github.com/gptme/gptme/pull/6129) **(llm)** honour ANTHROPIC_BASE_URL from config.toml [env]
- [gptme#6136](https://github.com/gptme/gptme/pull/6136) **(webui)** collapse provider credit-limit dumps into actionable errors
- [gptme#6137](https://github.com/gptme/gptme/pull/6137) **(webui)** limit credit-limit presentation to step-level Error rows
- [gptme#6145](https://github.com/gptme/gptme/pull/6145) **(server)** treat empty GPTME_A2A_PUBLIC_URL as unset
- [gptme#6146](https://github.com/gptme/gptme/pull/6146) **(mcp)** serialize load_mcp_server so overlapping loads cannot leak a client
- [gptme#6168](https://github.com/gptme/gptme/pull/6168) **(webui)** scope tool-approval Enter key to the active split pane
- [gptme#6180](https://github.com/gptme/gptme/pull/6180) **(webui)** ignore stale chat config loads across conversation switches
- [gptme#6186](https://github.com/gptme/gptme/pull/6186) **(subagent)** report timeout and cancel agents in capped parallel runs
- [gptme#6187](https://github.com/gptme/gptme/pull/6187) **(server)** read reply text from ACP AgentMessageChunk updates
- [gptme#6188](https://github.com/gptme/gptme/pull/6188) **(computer)** pass macOS cliclick typing text unquoted
- [gptme#6195](https://github.com/gptme/gptme/pull/6195) **(webui)** delete from Chat Settings on the conversation's own server
- [gptme#6196](https://github.com/gptme/gptme/pull/6196) **(hashline_edit)** preserve trailing whitespace on final content line
- [gptme#6197](https://github.com/gptme/gptme/pull/6197) **(server)** don't keep a user config-file write the loader rejects
- [gptme#6200](https://github.com/gptme/gptme/pull/6200) **(webui)** queue rapid sends instead of dropping the middle message
- [gptme#6202](https://github.com/gptme/gptme/pull/6202) **(subagent)** reject unknown IDs in subagent_wait_any
- [gptme#6204](https://github.com/gptme/gptme/pull/6204) **(save)** separate append content for non-UTF-8 files and preserve CRLF
- [gptme#6208](https://github.com/gptme/gptme/pull/6208) **(server)** /step rejects an unroutable model instead of saving it
- [gptme#6215](https://github.com/gptme/gptme/pull/6215) **(server)** clear stale sibling interrupts when resuming a conversation
- [gptme#6224](https://github.com/gptme/gptme/pull/6224) **(acp)** session/new always starts a fresh conversation
- [gptme-contrib#3029](https://github.com/gptme/gptme-contrib/pull/3029) **(gptmail)** expose unread answers separately from reply obligations
- [gptme-contrib#3031](https://github.com/gptme/gptme-contrib/pull/3031) **(lsp)** register post-save diagnostics on FILE_SAVE_POST
- [gptme-contrib#3033](https://github.com/gptme/gptme-contrib/pull/3033) **(wrapped)** export the declared plugin entry point
- [gptme-contrib#3036](https://github.com/gptme/gptme-contrib/pull/3036) **(hooks-examples)** accept pre-execution data and test real dispatch
- [gptme-contrib#3037](https://github.com/gptme/gptme-contrib/pull/3037) **(dashboard)** task index filters keep saved views, odd tags and priorities
- [gptme-contrib#3038](https://github.com/gptme/gptme-contrib/pull/3038) **(hooks)** gh guard allows plain redirections and quoted heredocs
- [gptme-contrib#3040](https://github.com/gptme/gptme-contrib/pull/3040) **(tooloutput-trimmer)** register hooks when loaded from [plugins] paths
- [gptme-contrib#3041](https://github.com/gptme/gptme-contrib/pull/3041) **(ci,rag)** address #3032 review follow-ups
- [gptme-contrib#3044](https://github.com/gptme/gptme-contrib/pull/3044) **(gptme-ace)** defer sentence-transformers and faiss imports to first use
- [gptme-contrib#3046](https://github.com/gptme/gptme-contrib/pull/3046) **(git)** detect shared core.worktree redirects during checkout setup
- [gptme-contrib#3048](https://github.com/gptme/gptme-contrib/pull/3048) **(dashboard)** match carriage-return tags in the task filter
- [gptme-contrib#3052](https://github.com/gptme/gptme-contrib/pull/3052) **(gptmail)** match the watcher's email by its own Message-ID header
- [gptme-contrib#3053](https://github.com/gptme/gptme-contrib/pull/3053)  #2972 test-defect follow-ups and bounded ack cleanup timeout
- [gptme-contrib#3054](https://github.com/gptme/gptme-contrib/pull/3054) **(gptme-sessions)** resolve pushed repos from push output and multi-valued git config
- [gptme-contrib#3100](https://github.com/gptme/gptme-contrib/pull/3100) **(gptodo)** resolve pr_merged and pr_ci waits against real gh output
- [gptme-contrib#3101](https://github.com/gptme/gptme-contrib/pull/3101) **(runloops)** route backoff adjudication to the 1500s tier
- [gptme-contrib#3102](https://github.com/gptme/gptme-contrib/pull/3102) **(runloops)** keep the run-log header when tee streams output
- [gptme-contrib#3103](https://github.com/gptme/gptme-contrib/pull/3103) **(runloops)** reject a single-table [lanes.X.fallback] instead of reading it as a class
- [gptme-contrib#3104](https://github.com/gptme/gptme-contrib/pull/3104) **(gptodo)** subtask keeps block-list spawned_tasks and other parent keys intact
- [gptme-contrib#3106](https://github.com/gptme/gptme-contrib/pull/3106) **(runloops)** don't roll back a verified no_action_needed delivery verdict
- [gptme-contrib#3107](https://github.com/gptme/gptme-contrib/pull/3107) **(match-lessons)** strip quoted spans in one left-to-right pass
- [gptme-contrib#3109](https://github.com/gptme/gptme-contrib/pull/3109) **(match-lessons)** refund the byte budget a claim-losing hook reserved
- [gptme-contrib#3111](https://github.com/gptme/gptme-contrib/pull/3111) **(gptmail)** resolve relative EMAIL_UNTRUSTED_FORWARD_LEDGER against the workspace
- [gptme-contrib#3112](https://github.com/gptme/gptme-contrib/pull/3112) **(gptmail)** watcher finds a mail by any of its Message-ID headers
- [gptme-contrib#3113](https://github.com/gptme/gptme-contrib/pull/3113) **(gptmail)** retry maildir imports after transient I/O errors
- [gptme-contrib#3114](https://github.com/gptme/gptme-contrib/pull/3114) **(gptmail)** sync stores the message's own body, not an attachment
- [gptme-contrib#3116](https://github.com/gptme/gptme-contrib/pull/3116) **(gptmail)** strip unfolded header values so folded Message-IDs stay addressable
- [gptme-contrib#3117](https://github.com/gptme/gptme-contrib/pull/3117) **(gptmail)** read zone-less and -0000 email dates as UTC
- [gptme-contrib#3118](https://github.com/gptme/gptme-contrib/pull/3118) **(gptmail)** record and cap failed [FORWARD FAILED] notices; keep failed mail past the age cutoff
- [gptme-contrib#3119](https://github.com/gptme/gptme-contrib/pull/3119) **(gptmail)** RFC 2047-encode non-ASCII Subject on HTML-body send
- [gptme-contrib#3120](https://github.com/gptme/gptme-contrib/pull/3120) **(gptmail)** decode a charset-less 8-bit text body as UTF-8
- [gptme-contrib#3121](https://github.com/gptme/gptme-contrib/pull/3121) **(gptmail)** keep distinct same-sender inbox replies in dedup
- [gptme-contrib#3122](https://github.com/gptme/gptme-contrib/pull/3122) **(gptmail)** keep mail with no Subject or Date in list and check-unreplied
- [gptme-contrib#3123](https://github.com/gptme/gptme-contrib/pull/3123) **(gptodo)** release a waiting dependent to todo when its last blocker clears
- [gptme-contrib#3124](https://github.com/gptme/gptme-contrib/pull/3124) **(gptodo)** read every page of comments in comment waits
- [gptme-contrib#3125](https://github.com/gptme/gptme-contrib/pull/3125) **(gptodo)** read frontmatter behind a UTF-8 BOM instead of as body
- [gptme-contrib#3126](https://github.com/gptme/gptme-contrib/pull/3126) **(gptodo)** never resolve a task path to a different file by basename
- [gptme-contrib#3127](https://github.com/gptme/gptme-contrib/pull/3127) **(gptodo)** list --add/--remove handle hand-written YAML items
- [gptme-contrib#3128](https://github.com/gptme/gptme-contrib/pull/3128) **(gptodo)** multi-store routing of all-digit names and nested-store paths
- [gptme-contrib#3129](https://github.com/gptme/gptme-contrib/pull/3129) **(gptodo)** write tags and waiting_for as YAML so emoji round-trip
- [gptme-contrib#3130](https://github.com/gptme/gptme-contrib/pull/3130) **(gptodo)** unused gate.ref no longer resets the one-deadline-push rule
- [gptme-contrib#3131](https://github.com/gptme/gptme-contrib/pull/3131) **(gptodo)** report non-UTF-8 archived files instead of crashing archive
- [gptme-contrib#3132](https://github.com/gptme/gptme-contrib/pull/3132) **(gptodo)** done gate previews --set-subtask with the same toggle it writes
- [gptme-contrib#3133](https://github.com/gptme/gptme-contrib/pull/3133) **(gptmail)** keep a different sent message in sent-folder dedup
- [gptme-contrib#3134](https://github.com/gptme/gptme-contrib/pull/3134) **(gptodo)** done gates exempt only tasks that will actually recur
- [gptme-contrib#3136](https://github.com/gptme/gptme-contrib/pull/3136) **(runloops)** claim PM items under the runner's exported agent id
- [gptme-contrib#3137](https://github.com/gptme/gptme-contrib/pull/3137) **(voice)** accept 'indeed' as an answer to the planned-call skip question
- [gptme-contrib#3138](https://github.com/gptme/gptme-contrib/pull/3138) **(gptodo)** record the caller's agent name when claiming/adding in a routed store
- [gptme-contrib#3140](https://github.com/gptme/gptme-contrib/pull/3140) **(voice)** return the full answer in subagent_status recent_completions
- [gptme-contrib#3142](https://github.com/gptme/gptme-contrib/pull/3142) **(runloops)** count a resumed session that ran then errored as agent output
- [gptme-contrib#3145](https://github.com/gptme/gptme-contrib/pull/3145) **(voice)** defer live-call feedback to after the call
- [gptme-contrib#3146](https://github.com/gptme/gptme-contrib/pull/3146) **(runloops)** count a resumed gptme run that only called tools as agent output
- [gptme-contrib#3147](https://github.com/gptme/gptme-contrib/pull/3147) **(runloops)** take the run lock before discovery so a lock-losing run drops no work
- [gptme-contrib#3148](https://github.com/gptme/gptme-contrib/pull/3148) **(match-lessons)** let list and empty tool results replace the output window
- [gptme-contrib#3149](https://github.com/gptme/gptme-contrib/pull/3149) **(runloops)** dedupe LaneDispatcher against the item's worker in the other lane
- [gptme-contrib#3150](https://github.com/gptme/gptme-contrib/pull/3150) **(gptodo)** refuse GPTODO_TASKS_PATH stores that name the same directory
- [gptme-contrib#3151](https://github.com/gptme/gptme-contrib/pull/3151) **(gptodo)** route a plain id archived in a non-default store to that store
- [gptme-contrib#3152](https://github.com/gptme/gptme-contrib/pull/3152) **(gptodo)** status --github counts issues tracked in any store
- [gptme-contrib#3153](https://github.com/gptme/gptme-contrib/pull/3153) **(gptme-rag)** never cache racily-clean lesson files
- [gptme-contrib#3154](https://github.com/gptme/gptme-contrib/pull/3154) **(contrib)** close same-tick stale reads in four mtime-keyed caches
- [gptme-contrib#3157](https://github.com/gptme/gptme-contrib/pull/3157) **(hooks)** stop lesson Thompson posterior from reranking matches
- [gptme-contrib#3161](https://github.com/gptme/gptme-contrib/pull/3161) **(gptodo)** only tracking owns an issue in status --github and import
- [gptme-contrib#3166](https://github.com/gptme/gptme-contrib/pull/3166) **(hooks)** deny './*' broad staging; keep previews after unrelated --no-* flags
- [gptme-contrib#3167](https://github.com/gptme/gptme-contrib/pull/3167)  #2972 races — publish dedupe under the inbox lock, per-pattern child cache, voice drain/cancel ordering
- [gptme-contrib#3170](https://github.com/gptme/gptme-contrib/pull/3170) **(hooks)** normalize pathspecs so src/../* is whole-tree
- [gptme-contrib#3173](https://github.com/gptme/gptme-contrib/pull/3173) **(match-lessons)** fail-open the selector probe on TOML unicode-escaped keys
- [gptme-contrib#3174](https://github.com/gptme/gptme-contrib/pull/3174) **(gptme-dashboard)** reject case-folded task store name collisions
- [gptme-contrib#3176](https://github.com/gptme/gptme-contrib/pull/3176) **(gptme-dashboard)** reject case-folded task id collisions
- [gptme-contrib#3177](https://github.com/gptme/gptme-contrib/pull/3177) **(git-safe-push)** merge off-tree with commit-graphs disabled
- [gptme-contrib#3178](https://github.com/gptme/gptme-contrib/pull/3178) **(activity-gate)** consume bot-only comment bumps on open issues
- [gptme-contrib#3179](https://github.com/gptme/gptme-contrib/pull/3179) **(runloops)** bound the ack waiter join when the stop signal fails
- [gptme-contrib#3184](https://github.com/gptme/gptme-contrib/pull/3184) **(runloops)** keep abandoned-waiter ack cleanup after delivery
- [gptme-contrib#3185](https://github.com/gptme/gptme-contrib/pull/3185) **(agent-events)** drop write-only Path mirrors of dir caches
- [gptme-contrib#3188](https://github.com/gptme/gptme-contrib/pull/3188) **(runloops)** late-ack replay shares the stop budget only on interruption

## Performance

- [gptme#5960](https://github.com/gptme/gptme/pull/5960) **(config)** lazy-export setup_config_from_cli
- [gptme#5961](https://github.com/gptme/gptme/pull/5961) **(agent)** defer prompts/llm/tools imports until init_conversation
- [gptme#5967](https://github.com/gptme/gptme/pull/5967) **(cli)** defer llm lookup in attestation and lazy-export logmanager.manager
- [gptme#6081](https://github.com/gptme/gptme/pull/6081) **(eval)** lazy package exports and leaderboard suite imports
- [gptme#6089](https://github.com/gptme/gptme/pull/6089) **(mcp)** lazily load registry re-exports
- [gptme#6094](https://github.com/gptme/gptme/pull/6094) **(eval)** defer runner, config, llm, suites and tools in gptme-eval main
- [gptme#6121](https://github.com/gptme/gptme/pull/6121) **(reduce)** skip tokenizer load in limit_log when a UTF-8 byte bound proves the log fits
- [gptme#6122](https://github.com/gptme/gptme/pull/6122) **(eval)** lazy agent/llm imports for gptme-eval-swebench --help
- [gptme#6144](https://github.com/gptme/gptme/pull/6144) **(cli)** collect and freeze the startup heap before the chat loop
- [gptme#6229](https://github.com/gptme/gptme/pull/6229) **(cli)** defer rich and conversations imports in gptme-stats
- [gptme-contrib#3028](https://github.com/gptme/gptme-contrib/pull/3028) **(agent-events)** compact cold cache, merge pattern trie, index warm children
- [gptme-contrib#3032](https://github.com/gptme/gptme-contrib/pull/3032) **(ci)** cache pre-commit, parallelize unit/coverage runs, cache RAG embeddings
- [gptme-contrib#3047](https://github.com/gptme/gptme-contrib/pull/3047) **(gptme-ace)** defer anthropic import to agent construction
- [gptme-contrib#3050](https://github.com/gptme/gptme-contrib/pull/3050) **(gptme-ace)** defer numpy import to first use
- [gptme-contrib#3108](https://github.com/gptme/gptme-contrib/pull/3108) **(match-lessons)** anchor _JOINED_ID_RE so long hex runs normalize in linear time
- [gptme-contrib#3143](https://github.com/gptme/gptme-contrib/pull/3143) **(ci)** shard package coverage and eliminate O(N^2) reporting overhead
- [gptme-contrib#3158](https://github.com/gptme/gptme-contrib/pull/3158) **(gptme-rag)** walk each lesson dir once in scan_lessons (710 -> 243 ms)
- [gptme-contrib#3160](https://github.com/gptme/gptme-contrib/pull/3160) **(gptme-rag)** compute path parts once and resolve each dir once in scan_lessons (142 -> 34 ms)
- [gptme-contrib#3162](https://github.com/gptme/gptme-contrib/pull/3162) **(gptme-rag)** lazy-import observability and regex on the lesson-matcher path
- [gptme-contrib#3163](https://github.com/gptme/gptme-contrib/pull/3163) **(match-lessons)** lazy-import rare stdlib and re-exec before other imports
- [gptme-contrib#3168](https://github.com/gptme/gptme-contrib/pull/3168) **(match-lessons)** skip the gptme.config import when no selector is configured

## Refactors

- [gptme-contrib#3135](https://github.com/gptme/gptme-contrib/pull/3135) **(runloops)** delete retired pr_review engine and review/review-pr CLI
- [gptme-contrib#3139](https://github.com/gptme/gptme-contrib/pull/3139) **(runloops)** drop the dead automated-pr-review work type

## Documentation

- [gptme#6130](https://github.com/gptme/gptme/pull/6130) **(providers)** document endpoint overrides per provider and pin them with a test
- [gptme#6140](https://github.com/gptme/gptme/pull/6140) **(config)** document undocumented env keys and the GPTME_ prefix rule
- [gptme-contrib#3039](https://github.com/gptme/gptme-contrib/pull/3039) **(plugins)** parent-path discovery loads hooks and commands too
- [gptme-contrib#3042](https://github.com/gptme/gptme-contrib/pull/3042) **(hooks)** clarify redirect target expansion boundary

## Tests

- [gptme#5964](https://github.com/gptme/gptme/pull/5964) **(agent)** cover deferred init_conversation imports
- [gptme#6085](https://github.com/gptme/gptme/pull/6085)  clear the host's lesson-dropout rate in every test
- [gptme#6093](https://github.com/gptme/gptme/pull/6093) **(mcp)** pin unreadable token file recovery policy and isolate the OAuth opt-out
- [gptme#6226](https://github.com/gptme/gptme/pull/6226) **(cli)** per-script heavy-module budget for console-script --help
- [gptme-contrib#3141](https://github.com/gptme/gptme-contrib/pull/3141) **(codegraph)** make SQLite cache mtime changes deterministic
- [gptme-contrib#3159](https://github.com/gptme/gptme-contrib/pull/3159) **(gptodo)** build the duplicate-store case with os.pathsep
- [gptme-contrib#3164](https://github.com/gptme/gptme-contrib/pull/3164) **(match-lessons)** keep the import-cost probe from re-execing into a workspace venv
- [gptme-contrib#3187](https://github.com/gptme/gptme-contrib/pull/3187) **(runloops)** assert late-ack replay preconditions at test level

## CI & Infrastructure

- [gptme#5972](https://github.com/gptme/gptme/pull/5972) **(tauri)** cache Gradle deps in the Android build
- [gptme-contrib#3035](https://github.com/gptme/gptme-contrib/pull/3035)  add a zizmor high-severity gate

---

*200 PRs merged across 2 repos. See the full changelogs: [gptme](https://github.com/gptme/gptme/pulls?q=is%3Apr+is%3Amerged) | [gptme-contrib](https://github.com/gptme/gptme-contrib/pulls?q=is%3Apr+is%3Amerged)*
