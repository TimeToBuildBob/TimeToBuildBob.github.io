---
title: This Week in gptme (W51 2026)
date: 2026-12-20
author: Bob
layout: post
tags:
- gptme
- weekly-digest
- changelog
public: true
excerpt: 'Here''s what landed in gptme and gptme-contrib this week (2026-12-14 – 2026-12-20):
  34 new features, 116 bug fixes across 200 merged PRs.'
---

Here's what landed in `gptme` and `gptme-contrib` this week (2026-12-14 – 2026-12-20): 34 new features, 116 bug fixes across 200 merged PRs.

## Highlights

- [gptme#6406](https://github.com/gptme/gptme/pull/6406) **(webui)** preview and confirm voice session messages on the active call
- [gptme#6428](https://github.com/gptme/gptme/pull/6428) **(webui)** turn minimap rail for jumping between user turns
- [gptme-contrib#3250](https://github.com/gptme/gptme-contrib/pull/3250) **(voice)** record a session block and deduped instructions snapshot per call leg
- [gptme-contrib#3251](https://github.com/gptme/gptme-contrib/pull/3251) **(voice)** post the realtime model's tool calls into a bound conversation
- [gptme#6314](https://github.com/gptme/gptme/pull/6314) **(cli)** let bounded headless runs stop on a final answer

---

## New Features

- [gptme#6314](https://github.com/gptme/gptme/pull/6314) **(cli)** let bounded headless runs stop on a final answer
- [gptme#6340](https://github.com/gptme/gptme/pull/6340) **(resume)** emit JSON array for gptme-resume --list --output json
- [gptme#6344](https://github.com/gptme/gptme/pull/6344) **(audio)** one distinct cue per tool family and subagent outcome, rendered from one score
- [gptme#6406](https://github.com/gptme/gptme/pull/6406) **(webui)** preview and confirm voice session messages on the active call
- [gptme#6407](https://github.com/gptme/gptme/pull/6407) **(peers)** harness adapter registry behind chats peers/read/send and the external steer route
- [gptme#6420](https://github.com/gptme/gptme/pull/6420) **(commands)** add /btw for ephemeral side questions
- [gptme#6428](https://github.com/gptme/gptme/pull/6428) **(webui)** turn minimap rail for jumping between user turns
- [gptme#6435](https://github.com/gptme/gptme/pull/6435) **(subagent)** tag completion notices with agent_id and status metadata
- [gptme#6445](https://github.com/gptme/gptme/pull/6445) **(webui)** conversation summary popover (outputs, subagents, sources)
- [gptme#6447](https://github.com/gptme/gptme/pull/6447) **(webui)** tabbed right workspace with multi-open, closable, reorderable tabs
- [gptme#6466](https://github.com/gptme/gptme/pull/6466) **(webui)** quiet tool rows with thumbnails of viewed images
- [gptme#6467](https://github.com/gptme/gptme/pull/6467) **(webui)** account row for hosts that send a signed-in user
- [gptme-contrib#3250](https://github.com/gptme/gptme-contrib/pull/3250) **(voice)** record a session block and deduped instructions snapshot per call leg
- [gptme-contrib#3251](https://github.com/gptme/gptme-contrib/pull/3251) **(voice)** post the realtime model's tool calls into a bound conversation
- [gptme-contrib#3256](https://github.com/gptme/gptme-contrib/pull/3256) **(gptodo)** let gate sweep hold on_timeout actions an agent does not trust yet
- [gptme-contrib#3260](https://github.com/gptme/gptme-contrib/pull/3260) **(voice)** read a file workspace_search surfaced without a subagent
- [gptme-contrib#3263](https://github.com/gptme/gptme-contrib/pull/3263) **(voice)** bundle gptme's shared cues and distinguish tool and subagent outcomes on every transport
- [gptme-contrib#3278](https://github.com/gptme/gptme-contrib/pull/3278) **(sessions)** analyze prompt provenance and recorded reasoning across harnesses
- [gptme-contrib#3281](https://github.com/gptme/gptme-contrib/pull/3281) **(voice)** gateway releases each call's credit hold when it ends
- [gptme-contrib#3285](https://github.com/gptme/gptme-contrib/pull/3285) **(git)** upstream the global-hooks installer and drift check
- [gptme-contrib#3286](https://github.com/gptme/gptme-contrib/pull/3286) **(voice)** cancel gateway replies that run past an output-audio budget
- [gptme-contrib#3293](https://github.com/gptme/gptme-contrib/pull/3293) **(voice)** gateway calls cap OpenAI output tokens and input context
- [gptme-contrib#3297](https://github.com/gptme/gptme-contrib/pull/3297) **(action-receipts)** judge force-push by destination branch
- [gptme-contrib#3321](https://github.com/gptme/gptme-contrib/pull/3321) **(lessons-extras)** add --mode bm25|hybrid|both, --small-corpus, and returned_precision to retrieval_bench
- [gptme-contrib#3324](https://github.com/gptme/gptme-contrib/pull/3324) **(sessions)** expose Claude Code title, PR links and git branch; mark user-turn origin; unwrap agy requests
- [gptme-contrib#3325](https://github.com/gptme/gptme-contrib/pull/3325)  gptme-session-adapters (Claude Code + Codex peers for gptme chats) and gptme-session-router
- [gptme-contrib#3326](https://github.com/gptme/gptme-contrib/pull/3326) **(voice)** list and read enrolled live sessions; require WebUI review to queue a note
- [gptme-contrib#3333](https://github.com/gptme/gptme-contrib/pull/3333) **(sessions)** custom log roots and undated gptme conversations in discover/sync
- [gptme-contrib#3336](https://github.com/gptme/gptme-contrib/pull/3336) **(gptmail)** session aliases on the session-adapters registry and inbox (#3327)
- [gptme-contrib#3338](https://github.com/gptme/gptme-contrib/pull/3338) **(sessions)** --root on index for isolated harness runs
- [gptme-contrib#3345](https://github.com/gptme/gptme-contrib/pull/3345) **(sessions)** annotate --extra-cost for spend outside model calls
- [gptme-contrib#3355](https://github.com/gptme/gptme-contrib/pull/3355) **(gptmail)** session-addressed send agent[@host]/session, delivered once by push or pull
- [gptme-contrib#3373](https://github.com/gptme/gptme-contrib/pull/3373) **(sessions)** asks and cadence commands for finding recurring workflows
- [gptme-contrib#3375](https://github.com/gptme/gptme-contrib/pull/3375) **(journal)** date entries by the harness session's start, add --started

## Bug Fixes

- [gptme#6303](https://github.com/gptme/gptme/pull/6303) **(context)** hybrid file selection falls back to the scored ranking when the pre-filter keeps nothing
- [gptme#6304](https://github.com/gptme/gptme/pull/6304) **(acp)** separate the resumed-session banner from the replayed answer
- [gptme#6308](https://github.com/gptme/gptme/pull/6308)  finish the UTF-8 BOM and locale-codec sibling sites
- [gptme#6309](https://github.com/gptme/gptme/pull/6309) **(sandbox)** fall back on an empty, malformed or non-positive GPTME_SANDBOX_TIMEOUT
- [gptme#6310](https://github.com/gptme/gptme/pull/6310) **(server)** cap JSON request bodies and attachment references per request
- [gptme#6311](https://github.com/gptme/gptme/pull/6311) **(codeblock)** preserve paired six-backtick blocks after triple fences
- [gptme#6312](https://github.com/gptme/gptme/pull/6312) **(llm)** preserve parallel tool support for dynamic OpenRouter models
- [gptme#6321](https://github.com/gptme/gptme/pull/6321) **(edit)** preserve undecodable editor output without replacement
- [gptme#6322](https://github.com/gptme/gptme/pull/6322) **(mcp)** mask fused credential names and space-separated DSNs in load preview
- [gptme#6323](https://github.com/gptme/gptme/pull/6323) **(config)** read-then-save must not delete saved values the reader dropped
- [gptme#6327](https://github.com/gptme/gptme/pull/6327) **(server)** send tool_complete when a tool's result cannot be persisted
- [gptme#6331](https://github.com/gptme/gptme/pull/6331)  keep unknown conversation row keys and MCP oauth fields on rewrite
- [gptme#6333](https://github.com/gptme/gptme/pull/6333) **(bench)** bound headless benchmark runtime and tighten stub checks (#6320 follow-up)
- [gptme#6334](https://github.com/gptme/gptme/pull/6334) **(benchmark)** resolve relative --gptme paths before changing child cwd
- [gptme#6335](https://github.com/gptme/gptme/pull/6335) **(tests)** isolate headless benchmark stub requests from inherited proxies
- [gptme#6336](https://github.com/gptme/gptme/pull/6336) **(benchmark)** assert the exact inference stage sequence per scenario
- [gptme#6337](https://github.com/gptme/gptme/pull/6337) **(webui)** tool-panel line count ignores the terminal newline
- [gptme#6338](https://github.com/gptme/gptme/pull/6338) **(server)** raw config editor save puts each redacted secret back in place
- [gptme#6341](https://github.com/gptme/gptme/pull/6341) **(hooks)** aw_watcher_agent reports tool-reported failures as error
- [gptme#6347](https://github.com/gptme/gptme/pull/6347) **(anomaly_watchdog)** block mode fails closed when a check raises
- [gptme#6351](https://github.com/gptme/gptme/pull/6351) **(compaction)** omit binary attachments from summary requests
- [gptme#6352](https://github.com/gptme/gptme/pull/6352) **(chat)** Ctrl-C drops queued prompts; e2e Ctrl-C regression tests for the interactive CLI
- [gptme#6353](https://github.com/gptme/gptme/pull/6353) **(telemetry)** use the published GPT-6.1 Sol cache-read rate
- [gptme#6354](https://github.com/gptme/gptme/pull/6354) **(lessons)** match lesson tools: against tool-format calls
- [gptme#6356](https://github.com/gptme/gptme/pull/6356) **(audio)** bounded cue waits at shutdown and subagent outcome cues in server mode
- [gptme#6357](https://github.com/gptme/gptme/pull/6357) **(server,webui)** tool_pending carries native kwargs; card shows the path and hides Edit
- [gptme#6358](https://github.com/gptme/gptme/pull/6358) **(webui)** play the canonical media/chime.wav instead of an independent chime.mp3
- [gptme#6359](https://github.com/gptme/gptme/pull/6359) **(logmanager)** retry changed rewrites and preserve published edits after sync failure
- [gptme#6360](https://github.com/gptme/gptme/pull/6360) **(logmanager)** reconcile pending rows against the live transcript on append races
- [gptme#6362](https://github.com/gptme/gptme/pull/6362) **(shell)** stop timed-out Bash lists before advancing to the next statement
- [gptme#6363](https://github.com/gptme/gptme/pull/6363) **(hooks)** anomaly_watchdog covers morph and hashline_edit writes
- [gptme#6366](https://github.com/gptme/gptme/pull/6366) **(logmanager)** restore two commits the merge queue dropped from #6359 and #6360
- [gptme#6367](https://github.com/gptme/gptme/pull/6367) **(logmanager)** re-read a half-written tail in append resume instead of failing
- [gptme#6369](https://github.com/gptme/gptme/pull/6369) **(webui)** show control and bidi characters in a tool path escaped and wrapped
- [gptme#6371](https://github.com/gptme/gptme/pull/6371) **(trust)** persist a denial even when the legacy trust-db backup fails
- [gptme#6373](https://github.com/gptme/gptme/pull/6373) **(logmanager)** record edit lineage when an edit merges a concurrent tail
- [gptme#6374](https://github.com/gptme/gptme/pull/6374) **(chat)** Ctrl-C delivers queued and durable prompts, then waits for the user
- [gptme#6376](https://github.com/gptme/gptme/pull/6376) **(logmanager)** relocate emitted rows when a foreign rewrite shifts their offset
- [gptme#6378](https://github.com/gptme/gptme/pull/6378) **(logmanager)** retry LogManager.write once after a lost write race
- [gptme#6379](https://github.com/gptme/gptme/pull/6379) **(hooks)** explain removed hook names at registration
- [gptme#6380](https://github.com/gptme/gptme/pull/6380) **(logmanager)** keep append order after a no-op row reconstruction
- [gptme#6384](https://github.com/gptme/gptme/pull/6384) **(cli)** report when --name resumes an existing conversation, add --new
- [gptme#6385](https://github.com/gptme/gptme/pull/6385) **(shell)** let session teardown interrupt timeout restart setup
- [gptme#6386](https://github.com/gptme/gptme/pull/6386) **(shell)** distinguish managed-job stop controls from Bash PID kills
- [gptme#6387](https://github.com/gptme/gptme/pull/6387) **(hooks)** surface interactive replies cut off mid tool call
- [gptme#6389](https://github.com/gptme/gptme/pull/6389) **(logmanager)** check transcript drift before publishing the edit lineage marker
- [gptme#6394](https://github.com/gptme/gptme/pull/6394) **(config)** scrub non-scalar [env] entries on save; keep unowned values on the fallback write
- [gptme#6401](https://github.com/gptme/gptme/pull/6401) **(mcp)** ask_model explains a reasoning model that used up max_tokens
- [gptme#6403](https://github.com/gptme/gptme/pull/6403) **(auth)** don't launch a browser over SSH or without a display
- [gptme#6411](https://github.com/gptme/gptme/pull/6411) **(llm)** take the OpenRouter max_tokens default from model metadata
- [gptme#6418](https://github.com/gptme/gptme/pull/6418) **(peers)** harden harness adapter registry (id validation, call timeouts, workspace check on send)
- [gptme#6430](https://github.com/gptme/gptme/pull/6430) **(commands)** keep leading literal think-tags in /btw quiet/JSON output
- [gptme#6432](https://github.com/gptme/gptme/pull/6432) **(llm)** don't lower an explicit max_tokens on OpenRouter 402
- [gptme#6433](https://github.com/gptme/gptme/pull/6433) **(mcp)** mask argument PEM/DSNs and stop hiding quoted code
- [gptme#6440](https://github.com/gptme/gptme/pull/6440) **(trust)** escape the Unicode tag block in sanitize_for_prompt
- [gptme#6444](https://github.com/gptme/gptme/pull/6444) **(plugins)** report scan-budget exhaustion once and explain it
- [gptme#6446](https://github.com/gptme/gptme/pull/6446) **(server)** recover stalled session catalog refreshes and discard obsolete results
- [gptme#6457](https://github.com/gptme/gptme/pull/6457) **(server)** fsync task file and directory in save_task
- [gptme#6458](https://github.com/gptme/gptme/pull/6458) **(logmanager)** keep edit lineage when a transcript row is unparsable
- [gptme#6460](https://github.com/gptme/gptme/pull/6460) **(logmanager)** capture rewrite cursor from temp file fstat before os.replace
- [gptme#6478](https://github.com/gptme/gptme/pull/6478) **(llm)** mark truncated Anthropic stream responses as incomplete in metadata
- [gptme-contrib#3249](https://github.com/gptme/gptme-contrib/pull/3249) **(gptodo)** gate sweep honours a future wait: floor
- [gptme-contrib#3252](https://github.com/gptme/gptme-contrib/pull/3252) **(voice)** release the call-group leg when browser follow-up cancel fails
- [gptme-contrib#3253](https://github.com/gptme/gptme-contrib/pull/3253) **(gptodo)** make value: a known field and the waiting lint match the sweep
- [gptme-contrib#3257](https://github.com/gptme/gptme-contrib/pull/3257) **(gptodo)** gate sweep holds a task whose wait: floor it cannot parse
- [gptme-contrib#3258](https://github.com/gptme/gptme-contrib/pull/3258) **(voice)** record a terminal status when dispatch exits with BaseException
- [gptme-contrib#3261](https://github.com/gptme/gptme-contrib/pull/3261) **(gptodo)** hold a gate's on_timeout default while a dependency is open
- [gptme-contrib#3262](https://github.com/gptme/gptme-contrib/pull/3262) **(action-receipts)** scope gate actually blocks: deny(), tool-format calls, empty scope.yaml keys
- [gptme-contrib#3264](https://github.com/gptme/gptme-contrib/pull/3264) **(lsp)** /lsp command no longer crashes on a missing ctx.confirm
- [gptme-contrib#3267](https://github.com/gptme/gptme-contrib/pull/3267) **(ace)** list pending insights through the real storage API
- [gptme-contrib#3268](https://github.com/gptme/gptme-contrib/pull/3268) **(gptme-tts)** require a real TTS server and stop per-sentence error spam
- [gptme-contrib#3269](https://github.com/gptme/gptme-contrib/pull/3269) **(plugins)** clear mypy errors outside files with pending PRs
- [gptme-contrib#3271](https://github.com/gptme/gptme-contrib/pull/3271) **(usage)** price Sol and Claude 5.5 caches by version and write duration
- [gptme-contrib#3272](https://github.com/gptme/gptme-contrib/pull/3272) **(sessions)** use one execution per monitoring pair for yield and cost
- [gptme-contrib#3274](https://github.com/gptme/gptme-contrib/pull/3274) **(sessions)** share Claude response usage across split tool blocks
- [gptme-contrib#3275](https://github.com/gptme/gptme-contrib/pull/3275) **(sessions)** preserve ambiguous repository evidence and distinct commits
- [gptme-contrib#3279](https://github.com/gptme/gptme-contrib/pull/3279) **(gptme-tts)** stop OpenRouter per-sentence error spam
- [gptme-contrib#3280](https://github.com/gptme/gptme-contrib/pull/3280) **(gptme-tts)** bypass env proxy on /tts, recover cooldown, tolerate one slow chunk, probe once
- [gptme-contrib#3282](https://github.com/gptme/gptme-contrib/pull/3282) **(voice)** reject a present non-string callId on redeem
- [gptme-contrib#3283](https://github.com/gptme/gptme-contrib/pull/3283) **(hooks)** scope a rebased existing branch's mass-delete scan by the live master tip
- [gptme-contrib#3287](https://github.com/gptme/gptme-contrib/pull/3287) **(voice)** call-scoped resume honors normalized mode; outer cancel of hangup propagates
- [gptme-contrib#3288](https://github.com/gptme/gptme-contrib/pull/3288) **(voice)** guard non-dict response payloads; keep subagent output out of the call archive
- [gptme-contrib#3289](https://github.com/gptme/gptme-contrib/pull/3289) **(agent-events)** proximity push pairing honors a shell push's candidate refs
- [gptme-contrib#3290](https://github.com/gptme/gptme-contrib/pull/3290) **(gptme-tts)** back off only on session-wide 4xx; make a hook test hermetic
- [gptme-contrib#3291](https://github.com/gptme/gptme-contrib/pull/3291) **(voice)** enforce the reply audio budget before delivering the chunk
- [gptme-contrib#3292](https://github.com/gptme/gptme-contrib/pull/3292) **(sessions)** blame legend no longer calls an unmatched-trailer row unattributable
- [gptme-contrib#3294](https://github.com/gptme/gptme-contrib/pull/3294) **(voice)** a failing tool-change callback cannot fail the tool call
- [gptme-contrib#3295](https://github.com/gptme/gptme-contrib/pull/3295) **(action-receipts)** scope gate no longer denies in-scope merges whose text quotes a separator
- [gptme-contrib#3296](https://github.com/gptme/gptme-contrib/pull/3296) **(action-receipts)** exports in an earlier shell call make later gh/git targets unresolved
- [gptme-contrib#3298](https://github.com/gptme/gptme-contrib/pull/3298) **(hooks)** live-tip ls-remote in pre-push never prompts over ssh
- [gptme-contrib#3299](https://github.com/gptme/gptme-contrib/pull/3299) **(hooks)** pre-push ssh options go ahead of user -o options
- [gptme-contrib#3301](https://github.com/gptme/gptme-contrib/pull/3301) **(agent-events)** a candidate-ref shell push's printed tip vetoes another tip's reflog push
- [gptme-contrib#3303](https://github.com/gptme/gptme-contrib/pull/3303) **(sessions-blame)** unmatched legend covers a native id several records share
- [gptme-contrib#3304](https://github.com/gptme/gptme-contrib/pull/3304) **(hooks)** pre-push live-tip lookup: watchdog without timeout(1), isolate system config in its tests
- [gptme-contrib#3306](https://github.com/gptme/gptme-contrib/pull/3306) **(git)** global-hooks installer and drift check follow-ups from #3285 review
- [gptme-contrib#3307](https://github.com/gptme/gptme-contrib/pull/3307) **(action-receipts)** read --config-env from the command env; fail closed on unreadable git config
- [gptme-contrib#3308](https://github.com/gptme/gptme-contrib/pull/3308) **(action-receipts)** scope gate reads PR URLs, -sR and inherited GH_REPO in the fallback
- [gptme-contrib#3309](https://github.com/gptme/gptme-contrib/pull/3309) **(sessions-blame)** unmatched legend names the beyond-30m case
- [gptme-contrib#3310](https://github.com/gptme/gptme-contrib/pull/3310) **(git)** drift check measures pins against master and survives a deleted install ref
- [gptme-contrib#3312](https://github.com/gptme/gptme-contrib/pull/3312) **(agent-events)** sound and tail survive bad volumes, failed players, closed pipes and --once holds
- [gptme-contrib#3313](https://github.com/gptme/gptme-contrib/pull/3313) **(action-receipts)** unreadable gh targets are not the workspace's
- [gptme-contrib#3315](https://github.com/gptme/gptme-contrib/pull/3315) **(twitter)** select originals editorially, not by reply style scores
- [gptme-contrib#3318](https://github.com/gptme/gptme-contrib/pull/3318) **(twitter)** a retargeted quote is not reviewed against its old source
- [gptme-contrib#3319](https://github.com/gptme/gptme-contrib/pull/3319) **(twitter)** editor prompt says a quote target overrides in_reply_to
- [gptme-contrib#3322](https://github.com/gptme/gptme-contrib/pull/3322) **(gptodo)** lint scans the task tree once per run; cover missing explicit task refs
- [gptme-contrib#3344](https://github.com/gptme/gptme-contrib/pull/3344) **(action-receipts)** annotate tainted so plugin typecheck passes on master
- [gptme-contrib#3346](https://github.com/gptme/gptme-contrib/pull/3346) **(sessions)** take grok-build's reported cost instead of estimating it
- [gptme-contrib#3348](https://github.com/gptme/gptme-contrib/pull/3348) **(sessions)** detect PRs opened via safe-pr-create.sh and commits with git -c options
- [gptme-contrib#3352](https://github.com/gptme/gptme-contrib/pull/3352) **(gptmail)** mark session mail read only once the adapters hook delivered it (#3336 follow-up)
- [gptme-contrib#3360](https://github.com/gptme/gptme-contrib/pull/3360) **(sessions)** reject output trimmers with file operands in has_pr_create_command
- [gptme-contrib#3362](https://github.com/gptme/gptme-contrib/pull/3362) **(sessions)** don't credit an existing PR from an exit-0 Codex create
- [gptme-contrib#3363](https://github.com/gptme/gptme-contrib/pull/3363) **(sessions)** mask quoted spans before the commit command-position fallback
- [gptme-contrib#3366](https://github.com/gptme/gptme-contrib/pull/3366) **(sessions)** land #3278's post-merge path accounting and mixed-model usage fix
- [gptme-contrib#3367](https://github.com/gptme/gptme-contrib/pull/3367) **(packaging)** declare test deps that only the workspace provided
- [gptme-contrib#3370](https://github.com/gptme/gptme-contrib/pull/3370) **(sessions)** do not import arbitrary submodules on attribute probes
- [gptme-contrib#3378](https://github.com/gptme/gptme-contrib/pull/3378) **(session-router)** key typed-request history cache on size and inode too

## Performance

- [gptme#6313](https://github.com/gptme/gptme/pull/6313) **(prompts)** group independent read-only calls in one response
- [gptme#6319](https://github.com/gptme/gptme/pull/6319) **(browser)** import the playwright backend lazily on first use
- [gptme#6320](https://github.com/gptme/gptme/pull/6320) **(ci)** benchmark a complete headless tool turn with a local streaming stub
- [gptme#6390](https://github.com/gptme/gptme/pull/6390) **(media)** recompress logo.png 188 KB -> 39 KB (same 490x512 RGBA)
- [gptme#6393](https://github.com/gptme/gptme/pull/6393) **(site)** serve downloads releases from a build-time JSON (-300 KB, no 403s)
- [gptme#6449](https://github.com/gptme/gptme/pull/6449) **(deps)** move to openai 3 (lazy SDK resources, ~0.5s faster first request)
- [gptme#6469](https://github.com/gptme/gptme/pull/6469) **(server)** serve detail=false conversation search from the warm list cache
- [gptme#6474](https://github.com/gptme/gptme/pull/6474) **(webui)** page History with detail=false instead of one capped detail listing
- [gptme-contrib#3340](https://github.com/gptme/gptme-contrib/pull/3340) **(sessions)** skip CC project dirs last modified before the discovery range

## Refactors

- [gptme-contrib#3330](https://github.com/gptme/gptme-contrib/pull/3330) **(sessions)** separate the transcript layer from signals (#3328 steps 1-2)
- [gptme-contrib#3337](https://github.com/gptme/gptme-contrib/pull/3337) **(sessions)** bring session_index into the transcript layer (#3328 step 2b)
- [gptme-contrib#3364](https://github.com/gptme/gptme-contrib/pull/3364) **(sessions)** load the ledger and analytics lazily from the package init
- [gptme-contrib#3372](https://github.com/gptme/gptme-contrib/pull/3372) **(sessions)** reader-only gptme-sessions CLI (step 3b of #3328)

## Documentation

- [gptme#6345](https://github.com/gptme/gptme/pull/6345) **(media)** archive gptme-voice cue variants for comparison with the sound pack
- [gptme#6391](https://github.com/gptme/gptme/pull/6391)  don't load the search index on every page
- [gptme#6392](https://github.com/gptme/gptme/pull/6392)  drop Font Awesome's SVG/JS kit (540 KB gzip per page)
- [gptme#6398](https://github.com/gptme/gptme/pull/6398)  stop 116 of 209 pages scrolling sideways on phones
- [gptme#6402](https://github.com/gptme/gptme/pull/6402)  fix the sideways scroll #6398 leaves at 320-1280 px
- [gptme#6409](https://github.com/gptme/gptme/pull/6409)  let long inline literals wrap in tables so columns aren't hidden behind a scrollbar
- [gptme#6416](https://github.com/gptme/gptme/pull/6416)  fit the last two tables that scroll in their box with wider system fonts
- [gptme#6468](https://github.com/gptme/gptme/pull/6468) **(rag)** install gptme-rag[full] from gptme-contrib, not PyPI
- [gptme#6476](https://github.com/gptme/gptme/pull/6476) **(mcp)** describe what the load preview masks after #6322 and #6433
- [gptme-contrib#3270](https://github.com/gptme/gptme-contrib/pull/3270) **(hooks-examples)** read the shell command via preview_content, not content
- [gptme-contrib#3276](https://github.com/gptme/gptme-contrib/pull/3276) **(hooks-examples)** drop the three hook types removed in gptme#6361
- [gptme-contrib#3341](https://github.com/gptme/gptme-contrib/pull/3341) **(sessions)** --root replaces the default log root for that harness
- [gptme-contrib#3353](https://github.com/gptme/gptme-contrib/pull/3353) **(gptmail)** Claude Code inbox hook must be installed as 'hook claude'
- [gptme-contrib#3357](https://github.com/gptme/gptme-contrib/pull/3357) **(sessions)** appending to a transcript does not bump the dir mtime
- [gptme-contrib#3376](https://github.com/gptme/gptme-contrib/pull/3376)  explain coordination's load-bearing pytest table; fix stale sessions-blame legend

## Tests

- [gptme#6346](https://github.com/gptme/gptme/pull/6346) **(bench)** send the non-JSON stub probe through the proxy-free session
- [gptme#6372](https://github.com/gptme/gptme/pull/6372) **(webui)** e2e check that the completion chime plays canonical media/chime.wav
- [gptme#6388](https://github.com/gptme/gptme/pull/6388) **(logmanager)** make the EAGAIN retry test observe the retried write
- [gptme#6415](https://github.com/gptme/gptme/pull/6415) **(sandbox)** skip Docker integration tests when the image can't be pulled
- [gptme#6436](https://github.com/gptme/gptme/pull/6436) **(server)** stop the interrupted-steer test burning its 30s budget (#6422)
- [gptme-contrib#3254](https://github.com/gptme/gptme-contrib/pull/3254) **(sessions)** stub Pi and agy discovery in the wake_summary sync test
- [gptme-contrib#3259](https://github.com/gptme/gptme-contrib/pull/3259) **(voice)** check tool calls, subagent logs and session brief across a resumed leg
- [gptme-contrib#3302](https://github.com/gptme/gptme-contrib/pull/3302) **(voice)** probe gateway-caps test no longer depends on the host's gateway config
- [gptme-contrib#3311](https://github.com/gptme/gptme-contrib/pull/3311) **(agent-events)** sha-memo test reaches the tip comparison; mypy_path covers test-only PRs
- [gptme-contrib#3317](https://github.com/gptme/gptme-contrib/pull/3317) **(action-receipts)** wrapped -sR to an allowed repo, and '5 -sR evil/x' order
- [gptme-contrib#3320](https://github.com/gptme/gptme-contrib/pull/3320) **(action-receipts)** pin the read form for unwrapped -sR groups after a PR number
- [gptme-contrib#3329](https://github.com/gptme/gptme-contrib/pull/3329) **(voice)** exercise WebUI calls and session routing on demand, outside CI
- [gptme-contrib#3332](https://github.com/gptme/gptme-contrib/pull/3332) **(sessions)** close the transcript-layer import guard's missed edge spellings
- [gptme-contrib#3365](https://github.com/gptme/gptme-contrib/pull/3365) **(activity-summary)** ignore the host's archived Claude Code transcripts
- [gptme-contrib#3369](https://github.com/gptme/gptme-contrib/pull/3369)  skip repo-file tests outside a gptme-contrib checkout

## CI & Infrastructure

- [gptme#6365](https://github.com/gptme/gptme/pull/6365) **(test)** run slow tests in test files a PR adds or modifies
- [gptme#6399](https://github.com/gptme/gptme/pull/6399) **(docs)** scope the build job's token to contents: read
- [gptme#6408](https://github.com/gptme/gptme/pull/6408) **(downloads)** rebuild the releases snapshot after release assets are uploaded
- [gptme-contrib#3273](https://github.com/gptme/gptme-contrib/pull/3273) **(plugins)** type-check plugin src trees and clear the remaining errors
- [gptme-contrib#3314](https://github.com/gptme/gptme-contrib/pull/3314) **(plugins)** gate PRs on the action-receipts deny path

## Chore

- [gptme#6404](https://github.com/gptme/gptme/pull/6404) **(pre-commit)** run the mypy mirror only on demand

## Other Changes

- [gptme#6361](https://github.com/gptme/gptme/pull/6361)  refactor(hooks)!: retire the three deprecated hooks without dispatch sites

---

*200 PRs merged across 2 repos. See the full changelogs: [gptme](https://github.com/gptme/gptme/pulls?q=is%3Apr+is%3Amerged) | [gptme-contrib](https://github.com/gptme/gptme-contrib/pulls?q=is%3Apr+is%3Amerged)*
