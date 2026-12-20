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
  28 new features, 118 bug fixes across 200 merged PRs.'
---

Here's what landed in `gptme` and `gptme-contrib` this week (2026-12-14 – 2026-12-20): 28 new features, 118 bug fixes across 200 merged PRs.

## Highlights

- [gptme#6461](https://github.com/gptme/gptme/pull/6461) **(webui)** compact Markdown tables that read as part of the answer
- [gptme#6466](https://github.com/gptme/gptme/pull/6466) **(webui)** quiet tool rows with thumbnails of viewed images
- [gptme-contrib#3326](https://github.com/gptme/gptme-contrib/pull/3326) **(voice)** list and read enrolled live sessions; require WebUI review to queue a note
- [gptme-contrib#3465](https://github.com/gptme/gptme-contrib/pull/3465) **(voice)** GPT-Live-1.2 provider (--provider gpt-live)
- [gptme-contrib#3324](https://github.com/gptme/gptme-contrib/pull/3324) **(sessions)** expose Claude Code title, PR links and git branch; mark user-turn origin; unwrap agy requests

## From the Blog

- [A merged PR is not a closed bug](/blog/verify-first-gptme-6158/)

---

## New Features

- [gptme#6461](https://github.com/gptme/gptme/pull/6461) **(webui)** compact Markdown tables that read as part of the answer
- [gptme#6466](https://github.com/gptme/gptme/pull/6466) **(webui)** quiet tool rows with thumbnails of viewed images
- [gptme#6467](https://github.com/gptme/gptme/pull/6467) **(webui)** account row for hosts that send a signed-in user
- [gptme#6486](https://github.com/gptme/gptme/pull/6486) **(subagent)** default explorer/researcher/verifier to lean context
- [gptme#6519](https://github.com/gptme/gptme/pull/6519) **(watch)** load watch by default in interactive sessions
- [gptme#6530](https://github.com/gptme/gptme/pull/6530) **(webui)** tighter type scale and chrome density
- [gptme#6539](https://github.com/gptme/gptme/pull/6539) **(tui)** drive gptme and other agents over ACP with --acp
- [gptme#6570](https://github.com/gptme/gptme/pull/6570) **(site)** cookieless Cloudflare Web Analytics on gptme.org and docs
- [gptme#6593](https://github.com/gptme/gptme/pull/6593) **(site)** show how gptme grew alongside contributor stats
- [gptme#6612](https://github.com/gptme/gptme/pull/6612) **(webui)** recognize plugin native tool names via following tool-result call_id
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
- [gptme-contrib#3381](https://github.com/gptme/gptme-contrib/pull/3381) **(self-merge)** split reviewer and actor logins for GitHub App identity
- [gptme-contrib#3392](https://github.com/gptme/gptme-contrib/pull/3392) **(gptme-review)** match an App reviewer in both login spellings
- [gptme-contrib#3396](https://github.com/gptme/gptme-contrib/pull/3396) **(gptme-sessions)** roll subagent usage into cost; query --min-subagents/--sort
- [gptme-contrib#3397](https://github.com/gptme/gptme-contrib/pull/3397) **(sessions)** add 'active' view of running sessions across harnesses
- [gptme-contrib#3465](https://github.com/gptme/gptme-contrib/pull/3465) **(voice)** GPT-Live-1.2 provider (--provider gpt-live)
- [gptme-contrib#3470](https://github.com/gptme/gptme-contrib/pull/3470) **(gptodo)** --ungated-interval for the gate sweep's report-only probes
- [gptme-contrib#3492](https://github.com/gptme/gptme-contrib/pull/3492) **(runloops)** distinguish pre-work login expiry from quota and interrupted work

## Bug Fixes

- [gptme#6457](https://github.com/gptme/gptme/pull/6457) **(server)** fsync task file and directory in save_task
- [gptme#6458](https://github.com/gptme/gptme/pull/6458) **(logmanager)** keep edit lineage when a transcript row is unparsable
- [gptme#6460](https://github.com/gptme/gptme/pull/6460) **(logmanager)** capture rewrite cursor from temp file fstat before os.replace
- [gptme#6475](https://github.com/gptme/gptme/pull/6475) **(mcp)** mask punctuated and quoted-space DSN passwords; tighten key and code slots
- [gptme#6477](https://github.com/gptme/gptme/pull/6477) **(llm)** surface refusal text in OpenAI Chat Completions chat() and stream()
- [gptme#6478](https://github.com/gptme/gptme/pull/6478) **(llm)** mark truncated Anthropic stream responses as incomplete in metadata
- [gptme#6479](https://github.com/gptme/gptme/pull/6479) **(llm)** stamp incomplete before the final yield so break_on_tooluse sees truncation
- [gptme#6484](https://github.com/gptme/gptme/pull/6484) **(subagent)** report allowlist-excluded profile tools as excluded, not unknown
- [gptme#6485](https://github.com/gptme/gptme/pull/6485) **(subagent)** send the parent's tool schema from forks to reuse its prompt cache
- [gptme#6487](https://github.com/gptme/gptme/pull/6487) **(subagent)** tell a fork that the copied history is its parent's
- [gptme#6488](https://github.com/gptme/gptme/pull/6488) **(complete)** let native calls carry the subagent's answer
- [gptme#6492](https://github.com/gptme/gptme/pull/6492) **(config)** omit dataclass defaults from newly created config.toml
- [gptme#6493](https://github.com/gptme/gptme/pull/6493) **(server)** keep configless chats in their own workspace
- [gptme#6494](https://github.com/gptme/gptme/pull/6494) **(guardrails)** make csh statement re-reads linear in the statement length
- [gptme#6499](https://github.com/gptme/gptme/pull/6499) **(plugins)** use get_plugin_config() in /plugin commands and LessonIndex
- [gptme#6500](https://github.com/gptme/gptme/pull/6500) **(mcp)** mask fused key names, sig/code params and #/? URL passwords in load previews
- [gptme#6502](https://github.com/gptme/gptme/pull/6502) **(config)** validate user plugins, prompt.files and lessons.dirs are lists of strings
- [gptme#6504](https://github.com/gptme/gptme/pull/6504) **(shell)** retain the old process group before unlocking on timeout
- [gptme#6505](https://github.com/gptme/gptme/pull/6505) **(plugins)** show enabled status and entry-point plugins in /plugin
- [gptme#6506](https://github.com/gptme/gptme/pull/6506) **(server)** include session state and config in the conversation ETag
- [gptme#6507](https://github.com/gptme/gptme/pull/6507) **(prompts)** require agents to report what they actually ran (#6491)
- [gptme#6508](https://github.com/gptme/gptme/pull/6508) **(doctor)** validate folder-based plugins from [plugins].paths
- [gptme#6510](https://github.com/gptme/gptme/pull/6510) **(plugins)** survive unreadable distribution metadata in /plugin
- [gptme#6511](https://github.com/gptme/gptme/pull/6511) **(plugins)** match folder plugins against [plugins].enabled with normalized names
- [gptme#6512](https://github.com/gptme/gptme/pull/6512) **(config)** reject non-boolean mcp/context flags in user config
- [gptme#6513](https://github.com/gptme/gptme/pull/6513) **(config)** validate user prompt/user string fields and prompt.project/plugin tables
- [gptme#6514](https://github.com/gptme/gptme/pull/6514) **(plugins)** scan the editable module copy that Python imports
- [gptme#6515](https://github.com/gptme/gptme/pull/6515) **(plugins)** load all tools of a src-layout plugin given by its own path
- [gptme#6516](https://github.com/gptme/gptme/pull/6516) **(config)** report wrong types in hooks.scripts, plugin and lessons
- [gptme#6521](https://github.com/gptme/gptme/pull/6521) **(release)** publish each desktop platform even if macOS CI is starved
- [gptme#6522](https://github.com/gptme/gptme/pull/6522) **(parser)** stop before the model invents command output
- [gptme#6526](https://github.com/gptme/gptme/pull/6526) **(mcp)** make URL parameter masking linear on a long run of '?'
- [gptme#6528](https://github.com/gptme/gptme/pull/6528) **(hooks)** keep dirty-diff sections when git output is not UTF-8
- [gptme#6529](https://github.com/gptme/gptme/pull/6529) **(webui)** make compact-table row separators visible in dark mode
- [gptme#6532](https://github.com/gptme/gptme/pull/6532) **(docs)** restore sidebar toggles on mobile and desktop
- [gptme#6535](https://github.com/gptme/gptme/pull/6535) **(guardrails)** keep words after redirects; refuse captured stdin fed to a shell
- [gptme#6537](https://github.com/gptme/gptme/pull/6537) **(webui)** keep grouped replies visible and focused across disclosure
- [gptme#6546](https://github.com/gptme/gptme/pull/6546) **(config)** renaming and auto-naming must not revert saved settings
- [gptme#6547](https://github.com/gptme/gptme/pull/6547) **(shell)** tell the model how to show commands as text without running them
- [gptme#6548](https://github.com/gptme/gptme/pull/6548) **(context)** show non-ASCII filenames in directory listings
- [gptme#6549](https://github.com/gptme/gptme/pull/6549) **(llm)** abort runaway repetition loops on local providers and inside code fences
- [gptme#6550](https://github.com/gptme/gptme/pull/6550) **(acp)** send each tool result before the next call runs
- [gptme#6551](https://github.com/gptme/gptme/pull/6551) **(prompts)** respect comparison-only tasks, preserve defaults and report failed checks
- [gptme#6553](https://github.com/gptme/gptme/pull/6553) **(gh)** handle null user in GitHub PR comments from deleted accounts
- [gptme#6561](https://github.com/gptme/gptme/pull/6561) **(config)** read the trust db with tomllib and isolate it in tests
- [gptme#6565](https://github.com/gptme/gptme/pull/6565) **(guardrails)** fish export empty name, setenv dash-led name, linear function-header scan (follow-up to #5626)
- [gptme#6566](https://github.com/gptme/gptme/pull/6566) **(guardrails)** refuse fish_trace env-prefix launch and switch/case tracing
- [gptme#6567](https://github.com/gptme/gptme/pull/6567) **(lessons)** make GPTME_LESSONS_USE_HYBRID work again
- [gptme#6569](https://github.com/gptme/gptme/pull/6569) **(tui)** avoid fork/vfork Popen paths that emit libmalloc warnings on macOS
- [gptme#6575](https://github.com/gptme/gptme/pull/6575) **(ci)** stamp the release version into Android builds
- [gptme#6578](https://github.com/gptme/gptme/pull/6578) **(webui)** keep streamed code blocks with nested fences intact
- [gptme#6580](https://github.com/gptme/gptme/pull/6580) **(webui)** recognize native calls to every core tool
- [gptme#6588](https://github.com/gptme/gptme/pull/6588) **(guards)** make the tmux pkill fallback scan linear
- [gptme#6590](https://github.com/gptme/gptme/pull/6590) **(webui)** handle non-JSON error bodies in ApiClient
- [gptme#6592](https://github.com/gptme/gptme/pull/6592) **(guardrails)** judge the command behind sudo/doas VAR=value operands
- [gptme#6594](https://github.com/gptme/gptme/pull/6594) **(guardrails)** secret-reach refuses a command the word splitter cannot read
- [gptme#6595](https://github.com/gptme/gptme/pull/6595) **(mcp)** mask credential names with a later '?' and end values at the next '#'
- [gptme#6599](https://github.com/gptme/gptme/pull/6599) **(webui)** keep nested fences intact in Preview tabs
- [gptme#6606](https://github.com/gptme/gptme/pull/6606) **(subagent)** return ACP replies on launch and continuation
- [gptme#6607](https://github.com/gptme/gptme/pull/6607) **(subagent)** decline unattended ACP permission requests
- [gptme#6617](https://github.com/gptme/gptme/pull/6617) **(cli)** silence invalid persist env warnings during completion
- [gptme#6618](https://github.com/gptme/gptme/pull/6618) **(guardrails)** treat sudo -a/-c and doas -a values as option values
- [gptme-contrib#3315](https://github.com/gptme/gptme-contrib/pull/3315) **(twitter)** select originals editorially, not by reply style scores
- [gptme-contrib#3318](https://github.com/gptme/gptme-contrib/pull/3318) **(twitter)** a retargeted quote is not reviewed against its old source
- [gptme-contrib#3319](https://github.com/gptme/gptme-contrib/pull/3319) **(twitter)** editor prompt says a quote target overrides in_reply_to
- [gptme-contrib#3322](https://github.com/gptme/gptme-contrib/pull/3322) **(gptodo)** lint scans the task tree once per run; cover missing explicit task refs
- [gptme-contrib#3344](https://github.com/gptme/gptme-contrib/pull/3344) **(action-receipts)** annotate tainted so plugin typecheck passes on master
- [gptme-contrib#3346](https://github.com/gptme/gptme-contrib/pull/3346) **(sessions)** take grok-build's reported cost instead of estimating it
- [gptme-contrib#3348](https://github.com/gptme/gptme-contrib/pull/3348) **(sessions)** detect PRs opened via safe-pr-create.sh and commits with git -c options
- [gptme-contrib#3352](https://github.com/gptme/gptme-contrib/pull/3352) **(gptmail)** mark session mail read only once the adapters hook delivered it (#3336 follow-up)
- [gptme-contrib#3358](https://github.com/gptme/gptme-contrib/pull/3358) **(action-receipts)** fail closed on config-forced push when GIT_DIR is tainted
- [gptme-contrib#3360](https://github.com/gptme/gptme-contrib/pull/3360) **(sessions)** reject output trimmers with file operands in has_pr_create_command
- [gptme-contrib#3362](https://github.com/gptme/gptme-contrib/pull/3362) **(sessions)** don't credit an existing PR from an exit-0 Codex create
- [gptme-contrib#3363](https://github.com/gptme/gptme-contrib/pull/3363) **(sessions)** mask quoted spans before the commit command-position fallback
- [gptme-contrib#3366](https://github.com/gptme/gptme-contrib/pull/3366) **(sessions)** land #3278's post-merge path accounting and mixed-model usage fix
- [gptme-contrib#3367](https://github.com/gptme/gptme-contrib/pull/3367) **(packaging)** declare test deps that only the workspace provided
- [gptme-contrib#3368](https://github.com/gptme/gptme-contrib/pull/3368) **(review)** isolate outdated threads and shared-fp dispositions from new findings
- [gptme-contrib#3370](https://github.com/gptme/gptme-contrib/pull/3370) **(sessions)** do not import arbitrary submodules on attribute probes
- [gptme-contrib#3378](https://github.com/gptme/gptme-contrib/pull/3378) **(session-router)** key typed-request history cache on size and inode too
- [gptme-contrib#3379](https://github.com/gptme/gptme-contrib/pull/3379) **(review)** say why a round-capped head was not adjudicated
- [gptme-contrib#3383](https://github.com/gptme/gptme-contrib/pull/3383) **(action-receipts)** name the explicit-refspec escape in a tainted push deny
- [gptme-contrib#3385](https://github.com/gptme/gptme-contrib/pull/3385) **(agent-events)** read a Codex rollout's identity when following it from the middle
- [gptme-contrib#3387](https://github.com/gptme/gptme-contrib/pull/3387) **(sessions)** keep the transcript index usable after a reboot or a killed run
- [gptme-contrib#3398](https://github.com/gptme/gptme-contrib/pull/3398) **(aw-watcher-agent)** decode success and error from current Codex outputs
- [gptme-contrib#3399](https://github.com/gptme/gptme-contrib/pull/3399) **(agent-events)** read exit codes from Promise.allSettled Codex results
- [gptme-contrib#3401](https://github.com/gptme/gptme-contrib/pull/3401) **(action-receipts)** scope-check gh-stack merges like PR merges
- [gptme-contrib#3421](https://github.com/gptme/gptme-contrib/pull/3421) **(gptme-rag)** keep old chunks when FileWatcher reindex fails
- [gptme-contrib#3429](https://github.com/gptme/gptme-contrib/pull/3429) **(redact)** refuse NUL bytes in sanitize-doc via _read_input
- [gptme-contrib#3431](https://github.com/gptme/gptme-contrib/pull/3431) **(sessions)** record Grok commits and PRs in the shared deliverable shape
- [gptme-contrib#3433](https://github.com/gptme/gptme-contrib/pull/3433) **(sessions)** keep complete records before a torn UTF-8 line
- [gptme-contrib#3435](https://github.com/gptme/gptme-contrib/pull/3435) **(sessions)** don't restore archived rows on judge write-back
- [gptme-contrib#3439](https://github.com/gptme/gptme-contrib/pull/3439) **(codegraph)** detect git work trees without a .git directory
- [gptme-contrib#3440](https://github.com/gptme/gptme-contrib/pull/3440) **(rag)** anchor lesson frontmatter fences to whole lines
- [gptme-contrib#3441](https://github.com/gptme/gptme-contrib/pull/3441) **(redact)** treat mssql and amqp(s) URLs as connection strings
- [gptme-contrib#3443](https://github.com/gptme/gptme-contrib/pull/3443) **(gptme-sessions)** rewrite() must not restore rows archived since load
- [gptme-contrib#3445](https://github.com/gptme/gptme-contrib/pull/3445) **(redact)** refuse memory files the boundary auditor could not read
- [gptme-contrib#3448](https://github.com/gptme/gptme-contrib/pull/3448) **(gptme-redact)** redact mysql, mariadb, mongodb, and redis connection strings
- [gptme-contrib#3449](https://github.com/gptme/gptme-contrib/pull/3449) **(gptme-rag)** use git ls-files -z to preserve non-ASCII filenames
- [gptme-contrib#3450](https://github.com/gptme/gptme-contrib/pull/3450) **(rag)** parse frontmatter in lessons saved with a UTF-8 BOM
- [gptme-contrib#3451](https://github.com/gptme/gptme-contrib/pull/3451) **(gptme-redact)** match _PASS suffix and plural secret assignment names
- [gptme-contrib#3452](https://github.com/gptme/gptme-contrib/pull/3452) **(codegraph)** keep non-UTF-8 identifiers intact when parsing
- [gptme-contrib#3457](https://github.com/gptme/gptme-contrib/pull/3457) **(sessions)** show the import error when a full install is broken
- [gptme-contrib#3458](https://github.com/gptme/gptme-contrib/pull/3458) **(sessions,rag)** split JSONL only on newlines
- [gptme-contrib#3461](https://github.com/gptme/gptme-contrib/pull/3461) **(gptme-ace)** treat MODIFY pattern replacement content literally
- [gptme-contrib#3463](https://github.com/gptme/gptme-contrib/pull/3463) **(gptme-rag)** raise ChromaCatalogError on empty chroma.sqlite3 catalog
- [gptme-contrib#3467](https://github.com/gptme/gptme-contrib/pull/3467) **(gptodo)** detect symlink loops in parse_tasks_path on Python 3.13+
- [gptme-contrib#3468](https://github.com/gptme/gptme-contrib/pull/3468) **(gptme-rag)** match index glob patterns against POSIX relative paths
- [gptme-contrib#3469](https://github.com/gptme/gptme-contrib/pull/3469) **(rag)** skip a listed-then-vanished file instead of aborting the directory
- [gptme-contrib#3471](https://github.com/gptme/gptme-contrib/pull/3471) **(gptme-rag)** drop stale chunks when a file becomes binary or undecodable
- [gptme-contrib#3473](https://github.com/gptme/gptme-contrib/pull/3473) **(gptme-rag)** clear the search cache on every index write
- [gptme-contrib#3475](https://github.com/gptme/gptme-contrib/pull/3475) **(gptme-rag)** don't index symlink targets outside the scanned tree
- [gptme-contrib#3478](https://github.com/gptme/gptme-contrib/pull/3478) **(git)** retry git-safe-push-master when a hook rejection was a lost race
- [gptme-contrib#3479](https://github.com/gptme/gptme-contrib/pull/3479) **(sessions)** preserve index join columns when records are omitted or empty
- [gptme-contrib#3481](https://github.com/gptme/gptme-contrib/pull/3481)  tolerate null author/user in GitHub and Linear GraphQL responses
- [gptme-contrib#3482](https://github.com/gptme/gptme-contrib/pull/3482) **(gptme-sessions)** keep transcript indexed when ref extraction fails
- [gptme-contrib#3483](https://github.com/gptme/gptme-contrib/pull/3483) **(gptme-rag)** keep destination chunks on transient move read error
- [gptme-contrib#3484](https://github.com/gptme/gptme-contrib/pull/3484) **(aw-watcher-agent)** make first-run transcript imports work
- [gptme-contrib#3487](https://github.com/gptme/gptme-contrib/pull/3487) **(gptme-rag)** match empty frontmatter blocks without running to a later rule

## Performance

- [gptme#6469](https://github.com/gptme/gptme/pull/6469) **(server)** serve detail=false conversation search from the warm list cache
- [gptme#6474](https://github.com/gptme/gptme/pull/6474) **(webui)** page History with detail=false instead of one capped detail listing
- [gptme#6518](https://github.com/gptme/gptme/pull/6518) **(commands)** stop importing gptme.llm and gptme.tools with gptme.commands
- [gptme#6523](https://github.com/gptme/gptme/pull/6523) **(llm)** stop importing httpx with gptme.llm, and gptme.llm with LogManager
- [gptme#6557](https://github.com/gptme/gptme/pull/6557) **(logmanager)** stat-keyed cache for detail=False conversation metadata
- [gptme#6558](https://github.com/gptme/gptme/pull/6558) **(stats)** stop scanning older logs past --days cutoff
- [gptme#6560](https://github.com/gptme/gptme/pull/6560) **(lessons)** use the literal keyword fast path on non-ASCII text
- [gptme#6563](https://github.com/gptme/gptme/pull/6563) **(lessons)** make BM25 scoring independent of prompt length
- [gptme#6574](https://github.com/gptme/gptme/pull/6574) **(lessons)** batch keyword matching per prompt with a trigram index
- [gptme-contrib#3340](https://github.com/gptme/gptme-contrib/pull/3340) **(sessions)** skip CC project dirs last modified before the discovery range
- [gptme-contrib#3430](https://github.com/gptme/gptme-contrib/pull/3430) **(usage)** cache load_quota_config by file stat signature
- [gptme-contrib#3476](https://github.com/gptme/gptme-contrib/pull/3476) **(gptme-rag)** add ASCII literal fast path and LRU cache to lesson_matcher
- [gptme-contrib#3477](https://github.com/gptme/gptme-contrib/pull/3477) **(gptme-rag)** make BM25 scoring independent of prompt length

## Refactors

- [gptme-contrib#3330](https://github.com/gptme/gptme-contrib/pull/3330) **(sessions)** separate the transcript layer from signals (#3328 steps 1-2)
- [gptme-contrib#3337](https://github.com/gptme/gptme-contrib/pull/3337) **(sessions)** bring session_index into the transcript layer (#3328 step 2b)
- [gptme-contrib#3364](https://github.com/gptme/gptme-contrib/pull/3364) **(sessions)** load the ledger and analytics lazily from the package init
- [gptme-contrib#3372](https://github.com/gptme/gptme-contrib/pull/3372) **(sessions)** reader-only gptme-sessions CLI (step 3b of #3328)

## Documentation

- [gptme#6468](https://github.com/gptme/gptme/pull/6468) **(rag)** install gptme-rag[full] from gptme-contrib, not PyPI
- [gptme#6476](https://github.com/gptme/gptme/pull/6476) **(mcp)** describe what the load preview masks after #6322 and #6433
- [gptme#6533](https://github.com/gptme/gptme/pull/6533) **(acp)** describe editor setup, tool permissions and session replay
- [gptme#6538](https://github.com/gptme/gptme/pull/6538) **(acp)** show how to use gptme as an agent and a client
- [gptme#6579](https://github.com/gptme/gptme/pull/6579)  use the gptme.org palette instead of pydata's teal/violet/magenta
- [gptme#6585](https://github.com/gptme/gptme/pull/6585)  take colors and fonts from the gptme.org design tokens
- [gptme#6586](https://github.com/gptme/gptme/pull/6586)  site header mark, terminal-card code blocks, accent callouts
- [gptme-contrib#3341](https://github.com/gptme/gptme-contrib/pull/3341) **(sessions)** --root replaces the default log root for that harness
- [gptme-contrib#3353](https://github.com/gptme/gptme-contrib/pull/3353) **(gptmail)** Claude Code inbox hook must be installed as 'hook claude'
- [gptme-contrib#3357](https://github.com/gptme/gptme-contrib/pull/3357) **(sessions)** appending to a transcript does not bump the dir mtime
- [gptme-contrib#3376](https://github.com/gptme/gptme-contrib/pull/3376)  explain coordination's load-bearing pytest table; fix stale sessions-blame legend
- [gptme-contrib#3389](https://github.com/gptme/gptme-contrib/pull/3389) **(action-receipts)** describe unforced pushes under a tainted GIT_DIR

## Tests

- [gptme#6501](https://github.com/gptme/gptme/pull/6501) **(subagent)** never start a live agent in the developer's checkout
- [gptme#6527](https://github.com/gptme/gptme/pull/6527)  exclude gh from autouse test init
- [gptme#6534](https://github.com/gptme/gptme/pull/6534) **(acp)** exercise permissions, cancellation and session replay over stdio
- [gptme#6536](https://github.com/gptme/gptme/pull/6536) **(webui)** measure visible streaming progress and prompt stability
- [gptme#6554](https://github.com/gptme/gptme/pull/6554) **(webui)** verify a single approved write through skip, stop and reload
- [gptme#6568](https://github.com/gptme/gptme/pull/6568) **(webui)** verify scroll-then-close-source anchor stability (#6555)
- [gptme#6572](https://github.com/gptme/gptme/pull/6572) **(cli)** resume after Ctrl-C in a new process does not replay effects
- [gptme#6591](https://github.com/gptme/gptme/pull/6591) **(imports)** keep bare import gptme light and its selector snapshot intact
- [gptme#6608](https://github.com/gptme/gptme/pull/6608) **(webui)** exercise nested previews through chat renderer
- [gptme-contrib#3317](https://github.com/gptme/gptme-contrib/pull/3317) **(action-receipts)** wrapped -sR to an allowed repo, and '5 -sR evil/x' order
- [gptme-contrib#3320](https://github.com/gptme/gptme-contrib/pull/3320) **(action-receipts)** pin the read form for unwrapped -sR groups after a PR number
- [gptme-contrib#3329](https://github.com/gptme/gptme-contrib/pull/3329) **(voice)** exercise WebUI calls and session routing on demand, outside CI
- [gptme-contrib#3332](https://github.com/gptme/gptme-contrib/pull/3332) **(sessions)** close the transcript-layer import guard's missed edge spellings
- [gptme-contrib#3365](https://github.com/gptme/gptme-contrib/pull/3365) **(activity-summary)** ignore the host's archived Claude Code transcripts
- [gptme-contrib#3369](https://github.com/gptme/gptme-contrib/pull/3369)  skip repo-file tests outside a gptme-contrib checkout
- [gptme-contrib#3391](https://github.com/gptme/gptme-contrib/pull/3391) **(consortium)** skip rate-limit sleeps in unit tests (60s → 0.3s)
- [gptme-contrib#3437](https://github.com/gptme/gptme-contrib/pull/3437) **(sessions)** make the recursive-JSON fixtures interpreter-independent

## CI & Infrastructure

- [gptme#6473](https://github.com/gptme/gptme/pull/6473) **(security)** accept orjson PYSEC-2026-4403..4406 (optional dspy extras, no upstream fix)
- [gptme#6584](https://github.com/gptme/gptme/pull/6584) **(test)** don't run the test suite for docs theme assets
- [gptme#6596](https://github.com/gptme/gptme/pull/6596)  skip jobs a change can't affect; run the ones it can
- [gptme-contrib#3374](https://github.com/gptme/gptme-contrib/pull/3374) **(publish)** smoke-test the built wheel; publish gptme-wisdom; explain gptme-rag[full]
- [gptme-contrib#3390](https://github.com/gptme/gptme-contrib/pull/3390) **(publish)** add gptme-usage/gptme-sessions tags; resolve every extra before upload
- [gptme-contrib#3400](https://github.com/gptme/gptme-contrib/pull/3400) **(publish)** pin download-artifact and smoke setup-uv to commit SHAs
- [gptme-contrib#3460](https://github.com/gptme/gptme-contrib/pull/3460) **(publish)** import top-level wheel modules in smoke job

## Chore

- [gptme-contrib#3459](https://github.com/gptme/gptme-contrib/pull/3459) **(aw-watcher-agent)** add authors and project.urls metadata

---

*200 PRs merged across 2 repos. See the full changelogs: [gptme](https://github.com/gptme/gptme/pulls?q=is%3Apr+is%3Amerged) | [gptme-contrib](https://github.com/gptme/gptme-contrib/pulls?q=is%3Apr+is%3Amerged)*
