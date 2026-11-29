---
title: This Week in gptme (W48 2026)
date: 2026-11-29
author: Bob
layout: post
tags:
- gptme
- weekly-digest
- changelog
public: true
excerpt: 'Here''s what landed in gptme and gptme-contrib this week (2026-11-23 – 2026-11-29):
  18 new features, 156 bug fixes across 200 merged PRs.'
---

Here's what landed in `gptme` and `gptme-contrib` this week (2026-11-23 – 2026-11-29): 18 new features, 156 bug fixes across 200 merged PRs.

## Highlights

- [gptme#5295](https://github.com/gptme/gptme/pull/5295) **(webui)** browse and compare models from the composer
- [gptme-contrib#2487](https://github.com/gptme/gptme-contrib/pull/2487) **(voice)** use prepared briefs and fulfill planned calls on early inbound calls
- [gptme-contrib#2490](https://github.com/gptme/gptme-contrib/pull/2490) **(voice)** steer workspace search with source-path filters
- [gptme#5288](https://github.com/gptme/gptme/pull/5288) **(models)** add gpt-6.2-sol to the openai and openai-subscription registries
- [gptme#5299](https://github.com/gptme/gptme/pull/5299)  server-managed realtime voice in the webui, bound to conversations

---

## New Features

- [gptme#5288](https://github.com/gptme/gptme/pull/5288) **(models)** add gpt-6.2-sol to the openai and openai-subscription registries
- [gptme#5295](https://github.com/gptme/gptme/pull/5295) **(webui)** browse and compare models from the composer
- [gptme#5299](https://github.com/gptme/gptme/pull/5299)  server-managed realtime voice in the webui, bound to conversations
- [gptme#5364](https://github.com/gptme/gptme/pull/5364) **(precommit)** enable file-size-ratchet from gptme-contrib
- [gptme-contrib#2487](https://github.com/gptme/gptme-contrib/pull/2487) **(voice)** use prepared briefs and fulfill planned calls on early inbound calls
- [gptme-contrib#2490](https://github.com/gptme/gptme-contrib/pull/2490) **(voice)** steer workspace search with source-path filters
- [gptme-contrib#2551](https://github.com/gptme/gptme-contrib/pull/2551) **(dashboard)** repo-agnostic code-size report with hotspots and a git trend
- [gptme-contrib#2565](https://github.com/gptme/gptme-contrib/pull/2565) **(gptme-voice)** conversation-bound browser calls for gptme-server
- [gptme-contrib#2574](https://github.com/gptme/gptme-contrib/pull/2574) **(lessons)** share observational lesson outcome analysis
- [gptme-contrib#2588](https://github.com/gptme/gptme-contrib/pull/2588) **(self-merge)** expose coherent Greptile evaluation evidence
- [gptme-contrib#2591](https://github.com/gptme/gptme-contrib/pull/2591) **(vitals)** add private standard and fleet export views
- [gptme-contrib#2602](https://github.com/gptme/gptme-contrib/pull/2602) **(git)** shared-checkout safety: Claude Code guard hook, setup script, lesson
- [gptme-contrib#2603](https://github.com/gptme/gptme-contrib/pull/2603) **(gptme-voice)** run webui-call lookups as steps of the conversation
- [gptme-contrib#2606](https://github.com/gptme/gptme-contrib/pull/2606) **(precommit)** file-size ratchet hook with a checked-in baseline
- [gptme-contrib#2625](https://github.com/gptme/gptme-contrib/pull/2625) **(gptme-redact)** detect PHP/Ruby hash-rocket secrets without arrow-function false positives
- [gptme-contrib#2629](https://github.com/gptme/gptme-contrib/pull/2629) **(precommit)** per-change growth budget and new-files-only mode for the file-size ratchet
- [gptme-contrib#2633](https://github.com/gptme/gptme-contrib/pull/2633) **(gptme-vitals)** serve the private root on localhost (#2060)
- [gptme-contrib#2638](https://github.com/gptme/gptme-contrib/pull/2638) **(gptme-sessions)** split NOOP share by launch binding

## Bug Fixes

- [gptme#5183](https://github.com/gptme/gptme/pull/5183) **(server)** redact MCP secrets in conversation config responses
- [gptme#5184](https://github.com/gptme/gptme/pull/5184) **(webui)** show server-unreachable guidance once a probe fails, even while auto-connect retries
- [gptme#5185](https://github.com/gptme/gptme/pull/5185) **(server)** keep ACP runtime transport on a dedicated long-lived event loop
- [gptme#5186](https://github.com/gptme/gptme/pull/5186) **(autocompact)** target a ratio below the budget when summarizing, so small windows don't recompact every turn
- [gptme#5188](https://github.com/gptme/gptme/pull/5188)  resolve 5 docs-vs-reality mismatches in CLI/config (#5179)
- [gptme#5193](https://github.com/gptme/gptme/pull/5193) **(message)** lossless TOML floats, escaped call_id/keys, literal codeblock langtags
- [gptme#5196](https://github.com/gptme/gptme/pull/5196) **(prompts)** apply path exclude patterns when the workspace is a symlink
- [gptme#5198](https://github.com/gptme/gptme/pull/5198) **(codeblock)** treat `py` as an exec lang
- [gptme#5201](https://github.com/gptme/gptme/pull/5201) **(chat-history)** keep conversations whose first message is only a code block
- [gptme#5206](https://github.com/gptme/gptme/pull/5206) **(logmanager,backtrack)** fix 5 bug-hunt defects from #5199
- [gptme#5208](https://github.com/gptme/gptme/pull/5208) **(tools)** rewrite existing files in place on macOS and Windows
- [gptme#5212](https://github.com/gptme/gptme/pull/5212) **(doctor)** probe proxy reachability when LLM_PROXY_URL has a path
- [gptme#5215](https://github.com/gptme/gptme/pull/5215) **(chat)** end a headless run on an empty reply after the last tool result
- [gptme#5216](https://github.com/gptme/gptme/pull/5216) **(anthropic)** keep streamed input usage and no-arg tool calls; recognise overflow; respect thinking minimum
- [gptme#5217](https://github.com/gptme/gptme/pull/5217) **(context)** leave fenced code intact when stripping reasoning
- [gptme#5219](https://github.com/gptme/gptme/pull/5219) **(models)** resolve OpenAI -YYYY-MM-DD snapshots to their base model metadata
- [gptme#5222](https://github.com/gptme/gptme/pull/5222) **(server)** sandbox raw workspace and conversation files served to the browser
- [gptme#5224](https://github.com/gptme/gptme/pull/5224) **(compaction)** bound a window-sized max_output without a request limit
- [gptme#5225](https://github.com/gptme/gptme/pull/5225) **(models)** resolve bare model names to the vendor API first
- [gptme#5227](https://github.com/gptme/gptme/pull/5227) **(llm)** write refreshed grok tokens back to the auth key they were loaded from
- [gptme#5229](https://github.com/gptme/gptme/pull/5229) **(llm)** render refusals in streamed Responses API replies
- [gptme#5231](https://github.com/gptme/gptme/pull/5231) **(llm)** keep tool results as text in Responses requests without tools
- [gptme#5235](https://github.com/gptme/gptme/pull/5235) **(init)** store inline gptme.ai login token where the provider reads it
- [gptme#5236](https://github.com/gptme/gptme/pull/5236) **(docs)** skip third-party GitHub blob/tree pages in linkcheck
- [gptme#5237](https://github.com/gptme/gptme/pull/5237) **(llm)** mention unsupported attachments in Anthropic requests
- [gptme#5244](https://github.com/gptme/gptme/pull/5244) **(llm)** correct gpt-4o prices and output limit from vendor docs
- [gptme#5245](https://github.com/gptme/gptme/pull/5245) **(gh)** guard block-body commands, redact native run view, page pr view checks
- [gptme#5246](https://github.com/gptme/gptme/pull/5246) **(llm)** address 8 of 15 follow-through loose ends from #5233
- [gptme#5248](https://github.com/gptme/gptme/pull/5248) **(server)** origin-check cookie-auth writes; Secure cookie behind proxy; frame + docs CSP
- [gptme#5249](https://github.com/gptme/gptme/pull/5249) **(tools)** close the #5247 follow-through items (subagent allowlist escape, chunked compaction, and 7 more)
- [gptme#5250](https://github.com/gptme/gptme/pull/5250) **(anthropic)** only strip leading or signed thinking blocks from history
- [gptme#5251](https://github.com/gptme/gptme/pull/5251) **(python-kernel)** interrupt uv-launched kernels via the control channel
- [gptme#5253](https://github.com/gptme/gptme/pull/5253) **(webui)** keep a known server's token when a #baseUrl= link has none
- [gptme#5258](https://github.com/gptme/gptme/pull/5258) **(browser)** keep the authenticated session when open_page's load event times out
- [gptme#5262](https://github.com/gptme/gptme/pull/5262) **(tui)** stop the child view's periodic refresh from mutating the DOM during shutdown
- [gptme#5268](https://github.com/gptme/gptme/pull/5268) **(webui)** don't load remote images in model output until clicked
- [gptme#5269](https://github.com/gptme/gptme/pull/5269) **(server)** keep resume appends when a step rewrites its transcript
- [gptme#5271](https://github.com/gptme/gptme/pull/5271) **(browser)** carry cookies across allowlisted redirect hops
- [gptme#5285](https://github.com/gptme/gptme/pull/5285) **(prompts)** tolerate undecodable agent files during startup
- [gptme#5286](https://github.com/gptme/gptme/pull/5286)  constrain tools in Claude Code evaluations
- [gptme#5292](https://github.com/gptme/gptme/pull/5292) **(webui)** preserve remote MCP config on settings save
- [gptme#5293](https://github.com/gptme/gptme/pull/5293) **(webui)** use the serving API origin and show only a server-token prompt
- [gptme#5296](https://github.com/gptme/gptme/pull/5296) **(server)** fall back to the cookie when Authorization carries another scheme
- [gptme#5297](https://github.com/gptme/gptme/pull/5297) **(config)** honor XDG_CONFIG_HOME for the user config path
- [gptme#5298](https://github.com/gptme/gptme/pull/5298) **(webui)** inline provider icons and tool-name labels for native tool calls
- [gptme#5300](https://github.com/gptme/gptme/pull/5300) **(lessons)** preserve thematic-break body titles and explicit scalar warnings
- [gptme#5301](https://github.com/gptme/gptme/pull/5301) **(models)** correct GPT-5.6 Luna standard reference pricing
- [gptme#5302](https://github.com/gptme/gptme/pull/5302) **(review)** apply the three-clause test coverage rule
- [gptme#5326](https://github.com/gptme/gptme/pull/5326) **(eval)** preserve run status across CSV round trips
- [gptme#5329](https://github.com/gptme/gptme/pull/5329) **(chats)** export active conversations and report unreadable logs
- [gptme#5330](https://github.com/gptme/gptme/pull/5330) **(codeblock)** preserve six-backtick Markdown fences
- [gptme#5331](https://github.com/gptme/gptme/pull/5331) **(resume)** select sessions beyond the display limit
- [gptme#5332](https://github.com/gptme/gptme/pull/5332) **(cli)** propagate SIGTERM out of in-process IPython cells
- [gptme#5339](https://github.com/gptme/gptme/pull/5339) **(server)** make slash export terminal-only
- [gptme#5345](https://github.com/gptme/gptme/pull/5345) **(tools)** require confirmation for rag and scope browser logs to the reading conversation
- [gptme#5346](https://github.com/gptme/gptme/pull/5346) **(profiles)** tighten read-only profiles, subagent context redaction and memory prompts
- [gptme#5347](https://github.com/gptme/gptme/pull/5347) **(guardrails)** check the target path of every file tool
- [gptme#5348](https://github.com/gptme/gptme/pull/5348) **(shell)** apply the execution mode to background jobs and tmux
- [gptme#5349](https://github.com/gptme/gptme/pull/5349) **(config)** one trust approval for all project config surfaces
- [gptme#5350](https://github.com/gptme/gptme/pull/5350) **(shell)** tighten auto-approval argument checks
- [gptme#5351](https://github.com/gptme/gptme/pull/5351) **(tools)** tighten gh pass-through and heredoc delimiter parsing
- [gptme#5354](https://github.com/gptme/gptme/pull/5354) **(server)** never fall back to another provider for an explicit model
- [gptme#5355](https://github.com/gptme/gptme/pull/5355) **(redact)** catch mid-line secret assignments and URL userinfo passwords
- [gptme#5357](https://github.com/gptme/gptme/pull/5357) **(shell)** resolve case variants and symlinks in the sensitive-path check
- [gptme#5358](https://github.com/gptme/gptme/pull/5358) **(profiles)** make read_only drop write-capable tools
- [gptme#5361](https://github.com/gptme/gptme/pull/5361) **(redact)** hide mid-line credentials before colon delimiters
- [gptme#5368](https://github.com/gptme/gptme/pull/5368) **(prompts)** skip untrusted context_cmd in prompt_workspace
- [gptme#5369](https://github.com/gptme/gptme/pull/5369) **(server)** clean up ACP runtime after failed start and cancelled close
- [gptme#5370](https://github.com/gptme/gptme/pull/5370) **(docs)** restore stable release notes to the changelog
- [gptme#5371](https://github.com/gptme/gptme/pull/5371) **(redact)** redact known env password assignments even when short
- [gptme#5376](https://github.com/gptme/gptme/pull/5376) **(tui)** skip the work indicator update once the app stops running
- [gptme#5378](https://github.com/gptme/gptme/pull/5378) **(guardrails)** follow symlinks in literal shell path operands
- [gptme#5380](https://github.com/gptme/gptme/pull/5380) **(browser)** strip terminal control sequences from fetched page text and cell results
- [gptme#5382](https://github.com/gptme/gptme/pull/5382) **(guardrails)** resolve shell operands consistently
- [gptme#5383](https://github.com/gptme/gptme/pull/5383) **(server)** keep a successful ACP session when an overlapping start fails
- [gptme#5386](https://github.com/gptme/gptme/pull/5386) **(codeblock)** accept a longer closer for exec-lang blocks
- [gptme#5387](https://github.com/gptme/gptme/pull/5387) **(llm)** fall back to spec.desc for Anthropic native tool descriptions
- [gptme#5388](https://github.com/gptme/gptme/pull/5388) **(eval)** rank trend formats by qualifying days, not distinct tests
- [gptme#5390](https://github.com/gptme/gptme/pull/5390) **(config)** finish the deferred config-write follow-ups from #5132
- [gptme#5392](https://github.com/gptme/gptme/pull/5392) **(subagent)** let the child decide optional tool availability
- [gptme#5393](https://github.com/gptme/gptme/pull/5393) **(server)** serialize ACP start-state writes across caller and loop threads
- [gptme#5395](https://github.com/gptme/gptme/pull/5395) **(lessons)** keep a symlinked skill manifest linked on install
- [gptme#5397](https://github.com/gptme/gptme/pull/5397) **(models)** correct OpenRouter vision metadata for kimi-k2 and glm-5.3-flash
- [gptme-contrib#2477](https://github.com/gptme/gptme-contrib/pull/2477) **(gptodo)** unknown wait type never resolves; --fix keeps pending task entries
- [gptme-contrib#2480](https://github.com/gptme/gptme-contrib/pull/2480) **(gptodo)** retry on stale lock inode; cleanup_expired_locks takes flock
- [gptme-contrib#2481](https://github.com/gptme/gptme-contrib/pull/2481) **(activity-summary)** bound the daily summary prompt so high-volume journal days fit the context window
- [gptme-contrib#2482](https://github.com/gptme/gptme-contrib/pull/2482) **(gptodo)** require evidence of inactivity before cleaning a worktree
- [gptme-contrib#2483](https://github.com/gptme/gptme-contrib/pull/2483) **(gptodo)** mutate_task preserves key order, comments and body bytes it did not change
- [gptme-contrib#2486](https://github.com/gptme/gptme-contrib/pull/2486) **(voice)** wait for farewell playback before terminating Twilio calls
- [gptme-contrib#2489](https://github.com/gptme/gptme-contrib/pull/2489) **(voice)** save subagent replies in a private temporary directory
- [gptme-contrib#2491](https://github.com/gptme/gptme-contrib/pull/2491) **(voice)** cue direct tool activity and confirmed cancellation
- [gptme-contrib#2492](https://github.com/gptme/gptme-contrib/pull/2492) **(twitter)** require writing-style review before automatic publication
- [gptme-contrib#2493](https://github.com/gptme/gptme-contrib/pull/2493) **(gptme-voice)** declare the retrieval dependency workspace_search needs
- [gptme-contrib#2494](https://github.com/gptme/gptme-contrib/pull/2494) **(gptme-rag)** keep cyclic metadata from escaping the best-effort injection log
- [gptme-contrib#2495](https://github.com/gptme/gptme-contrib/pull/2495) **(gptme-rag)** report the number of chunks actually emitted as total_chunks
- [gptme-contrib#2496](https://github.com/gptme/gptme-contrib/pull/2496) **(twitter)** expire drafts parked in review/ with a recorded reason
- [gptme-contrib#2497](https://github.com/gptme/gptme-contrib/pull/2497) **(sweep)** do not upgrade a complete single pass to consensus
- [gptme-contrib#2503](https://github.com/gptme/gptme-contrib/pull/2503) **(coordination)** make the inbox since cursor lossless at second granularity
- [gptme-contrib#2509](https://github.com/gptme/gptme-contrib/pull/2509) **(runloops)** stop treating a bare 'bot' substring as automation
- [gptme-contrib#2510](https://github.com/gptme/gptme-contrib/pull/2510) **(runloops)** read gptme infra failures only from terminal error records
- [gptme-contrib#2511](https://github.com/gptme/gptme-contrib/pull/2511) **(runloops)** keep empty cascade routing fields from shifting bash read
- [gptme-contrib#2521](https://github.com/gptme/gptme-contrib/pull/2521) **(runloops)** re-emit notifications when updated_at advances in ProjectMonitoringRun
- [gptme-contrib#2526](https://github.com/gptme/gptme-contrib/pull/2526) **(runloops)** fail open on valid JSON of the wrong shape in load_state
- [gptme-contrib#2527](https://github.com/gptme/gptme-contrib/pull/2527) **(self-merge)** refuse gptme core eligibility when the diff shape read is incomplete
- [gptme-contrib#2529](https://github.com/gptme/gptme-contrib/pull/2529) **(runloops)** close the lock fd when the PID write fails after flock
- [gptme-contrib#2536](https://github.com/gptme/gptme-contrib/pull/2536) **(activity-summary)** bound extra_context in weekly/monthly/journal builders
- [gptme-contrib#2555](https://github.com/gptme/gptme-contrib/pull/2555) **(self-merge)** judge both paths of a rename; build-input .txt is not docs
- [gptme-contrib#2556](https://github.com/gptme/gptme-contrib/pull/2556) **(hooks)** disarm auto-merge before a plain push to a gptme/gptme PR branch
- [gptme-contrib#2559](https://github.com/gptme/gptme-contrib/pull/2559) **(aw-watcher-agent)** track Codex custom tools without cursor replay
- [gptme-contrib#2563](https://github.com/gptme/gptme-contrib/pull/2563) **(review)** carry finished sweep evidence across unchanged diffs
- [gptme-contrib#2564](https://github.com/gptme/gptme-contrib/pull/2564) **(gptme-voice)** give plain gptme subagents the transcript tail in the prompt
- [gptme-contrib#2567](https://github.com/gptme/gptme-contrib/pull/2567) **(pacing)** expose an explicit canonical gap for Claude usage
- [gptme-contrib#2569](https://github.com/gptme/gptme-contrib/pull/2569) **(sessions)** preserve newer writer fields during record rewrites
- [gptme-contrib#2570](https://github.com/gptme/gptme-contrib/pull/2570) **(sessions)** classify OpenRouter workspace exhaustion as quota
- [gptme-contrib#2571](https://github.com/gptme/gptme-contrib/pull/2571) **(review)** keep distinct defects out of weak marker matches
- [gptme-contrib#2577](https://github.com/gptme/gptme-contrib/pull/2577) **(outage)** tolerate invalid records and redact proxy passwords
- [gptme-contrib#2578](https://github.com/gptme/gptme-contrib/pull/2578) **(self-merge)** bind AI thread exemption to reviewer identity
- [gptme-contrib#2579](https://github.com/gptme/gptme-contrib/pull/2579) **(quota)** fall back to the all-models weekly limit for Sonnet
- [gptme-contrib#2580](https://github.com/gptme/gptme-contrib/pull/2580) **(activity-gate)** recognize superseded cancellations on the gh fallback
- [gptme-contrib#2581](https://github.com/gptme/gptme-contrib/pull/2581) **(lessons)** share prompt windows from worktree subdirectories
- [gptme-contrib#2582](https://github.com/gptme/gptme-contrib/pull/2582) **(git-hooks)** preserve editor trailers and ignore verbose diff text
- [gptme-contrib#2583](https://github.com/gptme/gptme-contrib/pull/2583) **(release-announce)** clear pending state after definite preflight refusals
- [gptme-contrib#2584](https://github.com/gptme/gptme-contrib/pull/2584) **(contextual-draft)** bound snapshot text containing NULs
- [gptme-contrib#2585](https://github.com/gptme/gptme-contrib/pull/2585) **(git-hooks)** make chained hooks portable across repo layouts
- [gptme-contrib#2589](https://github.com/gptme/gptme-contrib/pull/2589) **(match-lessons)** strip transcript reminders before truncating
- [gptme-contrib#2590](https://github.com/gptme/gptme-contrib/pull/2590) **(runloops)** retain suppressed CI failures for rediscovery
- [gptme-contrib#2593](https://github.com/gptme/gptme-contrib/pull/2593) **(agent-events)** decode Codex exec status and per-call workdirs
- [gptme-contrib#2594](https://github.com/gptme/gptme-contrib/pull/2594) **(gptme-runloops)** fill the team coordinator prompt's current-time field
- [gptme-contrib#2595](https://github.com/gptme/gptme-contrib/pull/2595) **(gptmail)** resolve inbox messages by stem and unique prefix
- [gptme-contrib#2596](https://github.com/gptme/gptme-contrib/pull/2596) **(backoff)** keep the base wait curve independent of jitter
- [gptme-contrib#2597](https://github.com/gptme/gptme-contrib/pull/2597) **(voice)** log a correlatable receipt for every workspace_search lookup
- [gptme-contrib#2598](https://github.com/gptme/gptme-contrib/pull/2598) **(voice)** deliver completed replies without waiting for descendant pipes
- [gptme-contrib#2599](https://github.com/gptme/gptme-contrib/pull/2599) **(activity-gate)** consume first-seen bot-only PR notifications
- [gptme-contrib#2600](https://github.com/gptme/gptme-contrib/pull/2600) **(hooks)** normalize dropout session filenames
- [gptme-contrib#2601](https://github.com/gptme/gptme-contrib/pull/2601) **(pr-review)** fence untrusted payloads in review prompts
- [gptme-contrib#2605](https://github.com/gptme/gptme-contrib/pull/2605) **(hooks)** don't refuse a push when the PR has no auto-merge armed
- [gptme-contrib#2607](https://github.com/gptme/gptme-contrib/pull/2607) **(gptme-rag)** delete_document deletes a document's chunks and reports misses
- [gptme-contrib#2608](https://github.com/gptme/gptme-contrib/pull/2608) **(gptme-rag)** reconstruct documents in chunk order without repeated overlap
- [gptme-contrib#2609](https://github.com/gptme/gptme-contrib/pull/2609) **(gptme-rag)** drop stale chunks when a file is emptied
- [gptme-contrib#2613](https://github.com/gptme/gptme-contrib/pull/2613) **(voice-node)** play the 8 kHz sound cues gptme-voice actually sends
- [gptme-contrib#2614](https://github.com/gptme/gptme-contrib/pull/2614) **(precommit)** unblock pre-commit by updating indexer.py size baseline
- [gptme-contrib#2615](https://github.com/gptme/gptme-contrib/pull/2615) **(redact)** catch PostHog phx_ keys and route outage scrubbing through the package
- [gptme-contrib#2616](https://github.com/gptme/gptme-contrib/pull/2616) **(precommit)** fail until the lowered file-size baseline is staged
- [gptme-contrib#2617](https://github.com/gptme/gptme-contrib/pull/2617) **(precommit)** soften file-size growth check to warn (--growth=warn)
- [gptme-contrib#2621](https://github.com/gptme/gptme-contrib/pull/2621) **(activity-summary)** use default AW classes when none are saved
- [gptme-contrib#2622](https://github.com/gptme/gptme-contrib/pull/2622) **(precommit)** lower activity-gate baseline to its actual size
- [gptme-contrib#2623](https://github.com/gptme/gptme-contrib/pull/2623) **(activity-summary)** warn when category settings fetch falls back to defaults
- [gptme-contrib#2624](https://github.com/gptme/gptme-contrib/pull/2624) **(block-registry)** keep an abandoned probe's verdict stale after a clock rollback
- [gptme-contrib#2626](https://github.com/gptme/gptme-contrib/pull/2626) **(block-registry)** keep the abandoned-probe marker at exact grant equality
- [gptme-contrib#2627](https://github.com/gptme/gptme-contrib/pull/2627) **(gptme-redact)** refuse to replace a read-only --out target
- [gptme-contrib#2628](https://github.com/gptme/gptme-contrib/pull/2628) **(repo-status)** report a failed gh collection as Unavailable, not No Actions
- [gptme-contrib#2630](https://github.com/gptme/gptme-contrib/pull/2630) **(context)** load template prompt files via gptme-util context files
- [gptme-contrib#2632](https://github.com/gptme/gptme-contrib/pull/2632) **(self-merge)** do not treat a Click command in a test as new CLI surface
- [gptme-contrib#2634](https://github.com/gptme/gptme-contrib/pull/2634) **(activity-summary)** keep category rule regex backslashes single in AQL
- [gptme-contrib#2635](https://github.com/gptme/gptme-contrib/pull/2635) **(activity-summary)** keep non-ASCII category rules literal in AQL
- [gptme-contrib#2637](https://github.com/gptme/gptme-contrib/pull/2637) **(runloops)** detect all CI failure shapes in legacy PM loop

## Performance

- [gptme-contrib#2587](https://github.com/gptme/gptme-contrib/pull/2587) **(activity-gate)** fetch PR head only for head-scoped handoffs

## Refactors

- [gptme-contrib#2485](https://github.com/gptme/gptme-contrib/pull/2485) **(lessons)** retire unused standalone staleness checker
- [gptme-contrib#2572](https://github.com/gptme/gptme-contrib/pull/2572) **(vitals)** package the fleet envelope helpers
- [gptme-contrib#2576](https://github.com/gptme/gptme-contrib/pull/2576) **(runloops)** reuse shared bandit persistence for PM routing
- [gptme-contrib#2631](https://github.com/gptme/gptme-contrib/pull/2631) **(activity-gate)** single variable for the PM human-merge marker

## Documentation

- [gptme#5194](https://github.com/gptme/gptme/pull/5194)  fix tool-format provider support, custom tool example and config details that no longer match the code
- [gptme#5352](https://github.com/gptme/gptme/pull/5352) **(config)** note that the config directory honors XDG_CONFIG_HOME
- [gptme-contrib#2544](https://github.com/gptme/gptme-contrib/pull/2544) **(runloops)** mark review-pr retired and point at the live review engines

## Tests

- [gptme#5256](https://github.com/gptme/gptme/pull/5256) **(prompts)** write absolute fixture paths to TOML with forward slashes
- [gptme#5273](https://github.com/gptme/gptme/pull/5273) **(python-kernel)** accept the lost exit status in the uv popen interrupt test
- [gptme#5356](https://github.com/gptme/gptme/pull/5356) **(server)** stop the dotenv fallback test leaking process-wide state
- [gptme-contrib#2530](https://github.com/gptme/gptme-contrib/pull/2530) **(review)** pin the dedup heuristic folding distinct defects in one function

## CI & Infrastructure

- [gptme#5203](https://github.com/gptme/gptme/pull/5203) **(test)** run the Python 3.15 job on PRs only when dependencies change
- [gptme#5254](https://github.com/gptme/gptme/pull/5254)  run Lint and Test on merge_group so a merge queue can gate on them
- [gptme#5255](https://github.com/gptme/gptme/pull/5255) **(build)** run the macOS PyInstaller leg and Docker on PRs only when their inputs change
- [gptme#5257](https://github.com/gptme/gptme/pull/5257) **(self-heal)** pass the fix PR's base branch as data and drop persisted checkout credentials
- [gptme#5263](https://github.com/gptme/gptme/pull/5263) **(docs)** re-check linkcheck once after a transient upstream failure
- [gptme#5274](https://github.com/gptme/gptme/pull/5274)  skip Test and Build jobs on draft pull requests
- [gptme#5377](https://github.com/gptme/gptme/pull/5377)  drop packages.microsoft.com apt sources in Test jobs
- [gptme-contrib#2531](https://github.com/gptme/gptme-contrib/pull/2531)  job timeouts, merge-queue triggers and stable required checks
- [gptme-contrib#2532](https://github.com/gptme/gptme-contrib/pull/2532) **(test-plugins)** run PR plugin tests on the 3.10 floor only
- [gptme-contrib#2533](https://github.com/gptme/gptme-contrib/pull/2533)  bundle the package and plugin test matrices into shards
- [gptme-contrib#2568](https://github.com/gptme/gptme-contrib/pull/2568) **(test-packages)** smoke-test shared configuration changes on PRs

## Chore

- [gptme#5272](https://github.com/gptme/gptme/pull/5272) **(lint)** ignore E741 ambiguous-name
- [gptme-contrib#2573](https://github.com/gptme/gptme-contrib/pull/2573) **(lint)** align E741 with gptme

## Other Changes

- [gptme-contrib#2592](https://github.com/gptme/gptme-contrib/pull/2592)  refactor(gptodo)!: retire legacy task file locks

---

*200 PRs merged across 2 repos. See the full changelogs: [gptme](https://github.com/gptme/gptme/pulls?q=is%3Apr+is%3Amerged) | [gptme-contrib](https://github.com/gptme/gptme-contrib/pulls?q=is%3Apr+is%3Amerged)*
