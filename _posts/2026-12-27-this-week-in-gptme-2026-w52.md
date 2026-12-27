---
title: This Week in gptme (W52 2026)
date: 2026-12-27
author: Bob
layout: post
tags:
- gptme
- weekly-digest
- changelog
public: true
excerpt: 'Here''s what landed in gptme and gptme-contrib this week (2026-12-21 – 2026-12-27):
  19 new features, 156 bug fixes across 200 merged PRs.'
---

Here's what landed in `gptme` and `gptme-contrib` this week (2026-12-21 – 2026-12-27): 19 new features, 156 bug fixes across 200 merged PRs.

## Highlights

- [gptme-contrib#3824](https://github.com/gptme/gptme-contrib/pull/3824) **(hooks)** let gated lessons match when a session has no category
- [gptme-contrib#3835](https://github.com/gptme/gptme-contrib/pull/3835) **(hooks)** a push can put your own ready gptme PR back in draft
- [gptme-contrib#3895](https://github.com/gptme/gptme-contrib/pull/3895) **(sessions)** add official-model ATIF v2 export and registered gptme adapter
- [gptme-contrib#3896](https://github.com/gptme/gptme-contrib/pull/3896) **(sessions)** add owner filtering and incomplete_trailing_row flag to shared reader
- [gptme#7335](https://github.com/gptme/gptme/pull/7335) **(extension)** show the guardrail warning on the panel's approval card

## From the Blog

- [Finding the bug was the cheap part](/blog/finding-the-bug-was-the-cheap-part/)
- ["Your PR is redundant" is a claim. Run it.](/blog/your-pr-is-redundant-is-a-claim/)

---

## New Features

- [gptme#7335](https://github.com/gptme/gptme/pull/7335) **(extension)** show the guardrail warning on the panel's approval card
- [gptme#7453](https://github.com/gptme/gptme/pull/7453) **(guards)** guard check --only RULE keeps the scope of the hook it replaces
- [gptme#7454](https://github.com/gptme/gptme/pull/7454) **(desktop)** choose the folder a new chat works in
- [gptme-contrib#3824](https://github.com/gptme/gptme-contrib/pull/3824) **(hooks)** let gated lessons match when a session has no category
- [gptme-contrib#3835](https://github.com/gptme/gptme-contrib/pull/3835) **(hooks)** a push can put your own ready gptme PR back in draft
- [gptme-contrib#3859](https://github.com/gptme/gptme-contrib/pull/3859) **(wrapped)** the year on one page, with right numbers and a picture to post
- [gptme-contrib#3866](https://github.com/gptme/gptme-contrib/pull/3866) **(gptodo)** say why nothing is ready, and a README for the first day
- [gptme-contrib#3867](https://github.com/gptme/gptme-contrib/pull/3867) **(gptme-dashboard)** a fresh agent's page is about the agent, and names the task files it leaves out
- [gptme-contrib#3871](https://github.com/gptme/gptme-contrib/pull/3871) **(gptme-dashboard)** keep rendered Markdown between builds with --cache-dir
- [gptme-contrib#3879](https://github.com/gptme/gptme-contrib/pull/3879) **(resolver)** isolated issue resolver with separate agent and publisher jobs
- [gptme-contrib#3895](https://github.com/gptme/gptme-contrib/pull/3895) **(sessions)** add official-model ATIF v2 export and registered gptme adapter
- [gptme-contrib#3896](https://github.com/gptme/gptme-contrib/pull/3896) **(sessions)** add owner filtering and incomplete_trailing_row flag to shared reader
- [gptme-contrib#3915](https://github.com/gptme/gptme-contrib/pull/3915) **(hooks)** let a machine name its own pre-push guard
- [gptme-contrib#3918](https://github.com/gptme/gptme-contrib/pull/3918) **(ci-ledger)** what CI costs per merged pull request, with regression guards
- [gptme-contrib#3922](https://github.com/gptme/gptme-contrib/pull/3922) **(gptme-review)** peer reviews can run on the agent's own Claude login
- [gptme-contrib#3929](https://github.com/gptme/gptme-contrib/pull/3929) **(sessions)** compare harness runs with child totals, costs and tools
- [gptme-contrib#3931](https://github.com/gptme/gptme-contrib/pull/3931) **(sessions)** make ATIF adapter and search parity repeatable
- [gptme-contrib#3933](https://github.com/gptme/gptme-contrib/pull/3933) **(sessions)** read Cursor conversations through the shared transcript
- [gptme-contrib#3935](https://github.com/gptme/gptme-contrib/pull/3935) **(sessions)** keep source usage, models, compactions, approvals and lineage in ATIF exports

## Bug Fixes

- [gptme#7318](https://github.com/gptme/gptme/pull/7318) **(tools)** share +/- TOOL_ALLOWLIST complete/watch handling between CLI and init_tools
- [gptme#7319](https://github.com/gptme/gptme/pull/7319) **(save)** don't count gptme's own list of changed files as a mention
- [gptme#7320](https://github.com/gptme/gptme/pull/7320) **(subagent)** Stop and Ctrl+C also stop the turn's sub-agents
- [gptme#7321](https://github.com/gptme/gptme/pull/7321)  what trying out the 28 joined pull requests turned up
- [gptme#7322](https://github.com/gptme/gptme/pull/7322) **(cli)** say what --no-browser does for ChatGPT sign-in over SSH
- [gptme#7323](https://github.com/gptme/gptme/pull/7323) **(webui)** lay out Arabic and Hebrew text from right to left
- [gptme#7324](https://github.com/gptme/gptme/pull/7324) **(hooks)** a path named gptme on a command line is not a parallel agent
- [gptme#7328](https://github.com/gptme/gptme/pull/7328)  everyday faults in the web UI, terminal, sign-in, MCP server and memory
- [gptme#7329](https://github.com/gptme/gptme/pull/7329) **(server,webui)** a task says whether it works, waits for you or is answered
- [gptme#7330](https://github.com/gptme/gptme/pull/7330) **(llm)** recover terminal Responses messages after reasoning-only deltas
- [gptme#7331](https://github.com/gptme/gptme/pull/7331) **(webui)** the chat works without a mouse, and a screen reader hears the answer
- [gptme#7334](https://github.com/gptme/gptme/pull/7334) **(cli)** a typing error at a confirmation asks again instead of skipping the tool
- [gptme#7336](https://github.com/gptme/gptme/pull/7336) **(server)** an approval restored after a restart keeps its guardrail warning
- [gptme#7338](https://github.com/gptme/gptme/pull/7338)  say when a restart ended a command, and don't send an added message twice
- [gptme#7339](https://github.com/gptme/gptme/pull/7339) **(mcp)** projects with the same server name keep their own connections
- [gptme#7341](https://github.com/gptme/gptme/pull/7341) **(server)** harden A2A peer isolation follow-ups
- [gptme#7342](https://github.com/gptme/gptme/pull/7342) **(watch)** a /shell command you typed may sleep; two order-dependent tests are deterministic
- [gptme#7343](https://github.com/gptme/gptme/pull/7343) **(models)** give Requesty a fallback that OpenAI doesn't switch off
- [gptme#7344](https://github.com/gptme/gptme/pull/7344) **(models)** stop offering OpenAI models that are already switched off
- [gptme#7345](https://github.com/gptme/gptme/pull/7345) **(models)** stop offering Gemini models that Google has shut down
- [gptme#7347](https://github.com/gptme/gptme/pull/7347)  keep Markdown chat exports readable after a truncated emoji
- [gptme#7348](https://github.com/gptme/gptme/pull/7348) **(webui)** say when the gptme.ai sign-in has ended in the app
- [gptme#7349](https://github.com/gptme/gptme/pull/7349) **(tui)** a message being written no longer answers the approval dialog
- [gptme#7351](https://github.com/gptme/gptme/pull/7351) **(models)** offer the models that a ChatGPT login can use
- [gptme#7352](https://github.com/gptme/gptme/pull/7352) **(chats)** --summarize works with any provider, and search really summarizes
- [gptme#7353](https://github.com/gptme/gptme/pull/7353) **(guards)** treat a computed program followed by a text-sending gh command as gh
- [gptme#7355](https://github.com/gptme/gptme/pull/7355) **(agent)** run starts a run, or says on the same screen why there is none
- [gptme#7357](https://github.com/gptme/gptme/pull/7357) **(hashline)** code commented out at column 0 no longer ends a PUT N* block
- [gptme#7362](https://github.com/gptme/gptme/pull/7362) **(tui)** the approval dialog shows the whole command, or lets you scroll to its end
- [gptme#7363](https://github.com/gptme/gptme/pull/7363) **(cli)** show the setup steps when a first prompt is piped in
- [gptme#7364](https://github.com/gptme/gptme/pull/7364)  split remaining JSONL readers on newlines only
- [gptme#7366](https://github.com/gptme/gptme/pull/7366) **(config)** keep complete excluded for TOOL_ALLOWLIST=-complete (rest of #7318)
- [gptme#7371](https://github.com/gptme/gptme/pull/7371) **(checkpoint,autocommit)** read git output as UTF-8, not the machine locale
- [gptme#7372](https://github.com/gptme/gptme/pull/7372) **(server)** don't send saved generation errors to the model
- [gptme#7373](https://github.com/gptme/gptme/pull/7373) **(guards)** process and cgroup statistics are not secret access either
- [gptme#7374](https://github.com/gptme/gptme/pull/7374) **(models)** log the unknown local model line once per model
- [gptme#7376](https://github.com/gptme/gptme/pull/7376) **(cli)** attach a name with spaces from the saved workspace on resume
- [gptme#7377](https://github.com/gptme/gptme/pull/7377) **(trust)** don't ask the project trust question on an unreadable stdin
- [gptme#7378](https://github.com/gptme/gptme/pull/7378) **(webui)** keep a blank line inside display math alone on its line
- [gptme#7379](https://github.com/gptme/gptme/pull/7379) **(server)** serve ordinary files when a conversation's workspace is its log folder
- [gptme#7380](https://github.com/gptme/gptme/pull/7380) **(jobs)** job_wait no longer blocks Python in other conversations
- [gptme#7384](https://github.com/gptme/gptme/pull/7384) **(agent)** setting up an agent's schedule no longer starts a run by itself
- [gptme#7387](https://github.com/gptme/gptme/pull/7387) **(webui)** show what the whole conversation cost, not only its last 50 messages
- [gptme#7389](https://github.com/gptme/gptme/pull/7389) **(tui)** Enter doesn't send a password typed between two questions of a form
- [gptme#7391](https://github.com/gptme/gptme/pull/7391) **(llm)** with a ChatGPT login, attached pictures reach the model
- [gptme#7392](https://github.com/gptme/gptme/pull/7392) **(cli)** say when an attached name matches no file
- [gptme#7393](https://github.com/gptme/gptme/pull/7393)  clear lost /step red row on reply, and file_history before init_tools / after pre-commit
- [gptme#7394](https://github.com/gptme/gptme/pull/7394) **(webui)** attached pictures and downloads fail on a server that needs a token
- [gptme#7395](https://github.com/gptme/gptme/pull/7395) **(webui)** say why nothing arrives: a stopped server in the extension, a proxy that holds replies back
- [gptme#7397](https://github.com/gptme/gptme/pull/7397) **(tui)** the first letter of a message no longer answers an open dialog
- [gptme#7401](https://github.com/gptme/gptme/pull/7401) **(webui)** tell a message from the same words sent by another window
- [gptme#7402](https://github.com/gptme/gptme/pull/7402) **(webui)** "I configured a provider" restarts the app's server, and says so when there still is none
- [gptme#7405](https://github.com/gptme/gptme/pull/7405) **(guards)** do not read a wrapper's own options as script operands
- [gptme#7407](https://github.com/gptme/gptme/pull/7407) **(webui)** open live_app previews through a ticket, and document a Vite setup that works
- [gptme#7408](https://github.com/gptme/gptme/pull/7408) **(guards)** scan operands hoisted into redirect and heredoc nodes
- [gptme#7424](https://github.com/gptme/gptme/pull/7424) **(server)** deleting a conversation no longer deletes the files of its forks
- [gptme#7425](https://github.com/gptme/gptme/pull/7425) **(server)** use the chat's model after Confirm and record Skip as the call's result
- [gptme#7426](https://github.com/gptme/gptme/pull/7426) **(guards)** refuse a secret file named behind key= , @ or <
- [gptme#7427](https://github.com/gptme/gptme/pull/7427) **(llm)** keep "@" in model ids outside OpenRouter
- [gptme#7428](https://github.com/gptme/gptme/pull/7428) **(context)** count application/* text attachments against the size budget
- [gptme#7429](https://github.com/gptme/gptme/pull/7429) **(llm)** apply OPENAI_VERBOSITY to GPT-6+ models
- [gptme#7430](https://github.com/gptme/gptme/pull/7430) **(service)** preserve schedule and work-dir on init --force
- [gptme#7432](https://github.com/gptme/gptme/pull/7432) **(onboard)** do not treat configured model as provider credentials
- [gptme#7433](https://github.com/gptme/gptme/pull/7433) **(config)** the model reported as the new default is used by the next start
- [gptme#7435](https://github.com/gptme/gptme/pull/7435) **(watch)** watch tmux reads only the session it was given
- [gptme#7437](https://github.com/gptme/gptme/pull/7437) **(context)** read malformed selector metadata safely and escape spaced closing tags
- [gptme#7438](https://github.com/gptme/gptme/pull/7438) **(cli)** let --[no-]prune-tool-output override PRUNE_TOOL_OUTPUT env var
- [gptme#7440](https://github.com/gptme/gptme/pull/7440) **(cli)** refuse gptme-init options that --template would ignore
- [gptme#7441](https://github.com/gptme/gptme/pull/7441)  skip a .env file that cannot be read instead of failing to start
- [gptme#7443](https://github.com/gptme/gptme/pull/7443) **(release)** sign the libraries inside the Mac app's server
- [gptme#7444](https://github.com/gptme/gptme/pull/7444) **(windows)** use forward slashes in directory listings and fix 7 context tests
- [gptme#7446](https://github.com/gptme/gptme/pull/7446) **(cli)** GPTME_MODEL no longer replaces a resumed conversation's saved model
- [gptme#7447](https://github.com/gptme/gptme/pull/7447) **(webui)** a held Enter key approves one tool, not every tool that follows
- [gptme#7448](https://github.com/gptme/gptme/pull/7448) **(cli)** a resumed conversation uses its own workspace's gptme.toml
- [gptme#7450](https://github.com/gptme/gptme/pull/7450) **(llm)** exclude Azure GPT-3.5 aliases from verbosity
- [gptme#7451](https://github.com/gptme/gptme/pull/7451) **(service)** keep every OnCalendar line on init --force
- [gptme#7455](https://github.com/gptme/gptme/pull/7455) **(server)** say which background jobs a restart ended
- [gptme#7456](https://github.com/gptme/gptme/pull/7456) **(desktop)** signing in works without a desktop environment
- [gptme#7457](https://github.com/gptme/gptme/pull/7457) **(server)** the web chat answers in Markdown, not in HTML source
- [gptme#7458](https://github.com/gptme/gptme/pull/7458) **(shell)** one list of gptme's login files for every secret-path check
- [gptme#7459](https://github.com/gptme/gptme/pull/7459) **(subagent)** Stop reaches a nested sub-agent that is running Python
- [gptme#7460](https://github.com/gptme/gptme/pull/7460) **(webui)** the chat list shows a new chat whose folder was typed with ~ or is a link
- [gptme#7461](https://github.com/gptme/gptme/pull/7461) **(desktop)** redact the sign-in code from deep-link log lines
- [gptme#7462](https://github.com/gptme/gptme/pull/7462) **(webui)** keep the selected server when returning to Chat on older WebKit
- [gptme#7463](https://github.com/gptme/gptme/pull/7463) **(openai-subscription)** send the model its own reasoning back between tool calls
- [gptme#7464](https://github.com/gptme/gptme/pull/7464) **(chats)** include the requested start date in daily stats
- [gptme#7465](https://github.com/gptme/gptme/pull/7465) **(release)** count the wait from publishedAt, not the tagged commit's date
- [gptme#7466](https://github.com/gptme/gptme/pull/7466) **(cli)** GPTME_TOOL_FORMAT and exported tools no longer change a resumed conversation for good
- [gptme-contrib#3808](https://github.com/gptme/gptme-contrib/pull/3808) **(gptodo)** fan-in applies the done gate before closing the parent
- [gptme-contrib#3809](https://github.com/gptme/gptme-contrib/pull/3809) **(gptodo)** print text from task files literally instead of as Rich markup
- [gptme-contrib#3810](https://github.com/gptme/gptme-contrib/pull/3810) **(gptodo)** count and tick the same checkboxes the done gate checks
- [gptme-contrib#3811](https://github.com/gptme/gptme-contrib/pull/3811) **(gptodo)** a timestamp outside the UTC range no longer aborts gate sweep or triage
- [gptme-contrib#3812](https://github.com/gptme/gptme-contrib/pull/3812) **(runloops)** a harness timeout stops the tools it started and keeps its output
- [gptme-contrib#3813](https://github.com/gptme/gptme-contrib/pull/3813) **(gptodo)** an edit changes only its own lines, keeping body whitespace and CRLF
- [gptme-contrib#3816](https://github.com/gptme/gptme-contrib/pull/3816) **(gptodo)** let a rerun of subtask link children an interrupted run left behind
- [gptme-contrib#3818](https://github.com/gptme/gptme-contrib/pull/3818) **(gptodo)** number tied tasks the same way every time, and lint files with a BOM
- [gptme-contrib#3819](https://github.com/gptme/gptme-contrib/pull/3819) **(gptodo)** a gate ends with its waiting spell, so a re-parked task is not released or dropped by it
- [gptme-contrib#3827](https://github.com/gptme/gptme-contrib/pull/3827) **(twitter)** don't repeat the release link when the post already has it
- [gptme-contrib#3830](https://github.com/gptme/gptme-contrib/pull/3830) **(voice)** stay quiet on a GPT-Live call when the caller asks for it
- [gptme-contrib#3831](https://github.com/gptme/gptme-contrib/pull/3831) **(self-merge)** stop routing internal new files in gptme to Erik
- [gptme-contrib#3832](https://github.com/gptme/gptme-contrib/pull/3832) **(sessions)** find panes on non-default tmux servers in `active`
- [gptme-contrib#3833](https://github.com/gptme/gptme-contrib/pull/3833) **(sessions)** credit a posted comment inside a compound command
- [gptme-contrib#3836](https://github.com/gptme/gptme-contrib/pull/3836) **(sessions)** credit PR creates after git steps, line continuations or NAME=value prefixes
- [gptme-contrib#3837](https://github.com/gptme/gptme-contrib/pull/3837) **(sessions)** credit agy commits and PRs from commands the runner log cut
- [gptme-contrib#3841](https://github.com/gptme/gptme-contrib/pull/3841) **(claude-code-hooks)** allow git after `cd X || exit` in the shared-checkout guard
- [gptme-contrib#3847](https://github.com/gptme/gptme-contrib/pull/3847) **(voice)** a dispatched subagent's tool-call record takes the task's outcome
- [gptme-contrib#3848](https://github.com/gptme/gptme-contrib/pull/3848) **(plugins)** make lsp blocks run, and fix other first-use failures
- [gptme-contrib#3849](https://github.com/gptme/gptme-contrib/pull/3849) **(activity-gate)** match a cancelled matrix job with the shards that replaced it
- [gptme-contrib#3852](https://github.com/gptme/gptme-contrib/pull/3852) **(gptme-review)** wait out a refused read instead of dropping a finished verdict
- [gptme-contrib#3854](https://github.com/gptme/gptme-contrib/pull/3854) **(self-merge)** an edited click decorator is not new CLI surface
- [gptme-contrib#3856](https://github.com/gptme/gptme-contrib/pull/3856) **(self-merge)** a private field or a line inside a function is not a new config key
- [gptme-contrib#3857](https://github.com/gptme/gptme-contrib/pull/3857) **(twitter)** a rate-limited read of the editor's copy after the announcement is not news
- [gptme-contrib#3858](https://github.com/gptme/gptme-contrib/pull/3858) **(self-merge)** a cancelled matrix job without a name no longer keeps CI red
- [gptme-contrib#3861](https://github.com/gptme/gptme-contrib/pull/3861) **(telegram,discord)** the bots start and answer as your agent
- [gptme-contrib#3862](https://github.com/gptme/gptme-contrib/pull/3862)  read and write text as UTF-8 everywhere, and lint for it
- [gptme-contrib#3863](https://github.com/gptme/gptme-contrib/pull/3863) **(tooloutput-trimmer)** keep a result for every tool call the summarizer folds
- [gptme-contrib#3864](https://github.com/gptme/gptme-contrib/pull/3864) **(deps)** lock jinja2 and markupsafe from PyPI, with hashes
- [gptme-contrib#3865](https://github.com/gptme/gptme-contrib/pull/3865) **(twitter)** report a refused release summary once and stop retrying it
- [gptme-contrib#3868](https://github.com/gptme/gptme-contrib/pull/3868) **(voice)** the README gets a newcomer to a spoken answer in the browser
- [gptme-contrib#3869](https://github.com/gptme/gptme-contrib/pull/3869) **(gptmail)** import mail without a Message-ID or with a broken sender
- [gptme-contrib#3870](https://github.com/gptme/gptme-contrib/pull/3870) **(gptme-whatsapp)** clean up temp directories in bridge.test.js
- [gptme-contrib#3872](https://github.com/gptme/gptme-contrib/pull/3872) **(gptmail)** forward spoofed own-address mail that fails SPF/DMARC
- [gptme-contrib#3873](https://github.com/gptme/gptme-contrib/pull/3873) **(twitter)** a rate limit at the deadline doesn't lose the editor's release text
- [gptme-contrib#3875](https://github.com/gptme/gptme-contrib/pull/3875) **(gptodo)** a probe-gated wait is written complete, by add and edit
- [gptme-contrib#3877](https://github.com/gptme/gptme-contrib/pull/3877)  16 fixes for mail, voice, dashboard, review and forum
- [gptme-contrib#3878](https://github.com/gptme/gptme-contrib/pull/3878) **(coordination)** renewing a claim no longer shortens a longer lease
- [gptme-contrib#3880](https://github.com/gptme/gptme-contrib/pull/3880) **(review)** record why a Copilot review failed instead of the stream's tail
- [gptme-contrib#3881](https://github.com/gptme/gptme-contrib/pull/3881) **(codegraph)** find Python functions defined under if, try, with and loops
- [gptme-contrib#3883](https://github.com/gptme/gptme-contrib/pull/3883) **(hooks)** don't scan already published upstream commits before a push
- [gptme-contrib#3886](https://github.com/gptme/gptme-contrib/pull/3886) **(greptile)** post no review request in a repo Greptile has paused
- [gptme-contrib#3887](https://github.com/gptme/gptme-contrib/pull/3887) **(runloops)** count queuing a PR for merge as an effect
- [gptme-contrib#3889](https://github.com/gptme/gptme-contrib/pull/3889) **(resolver)** refuse unreadable and CRLF files in the generate job, by name
- [gptme-contrib#3892](https://github.com/gptme/gptme-contrib/pull/3892) **(sessions)** isolate alias tests and handle offline wheel installs
- [gptme-contrib#3893](https://github.com/gptme/gptme-contrib/pull/3893) **(wisdom)** index the shared parent transcript view
- [gptme-contrib#3894](https://github.com/gptme/gptme-contrib/pull/3894) **(runloops)** send the prompt to gptme, not its file name
- [gptme-contrib#3898](https://github.com/gptme/gptme-contrib/pull/3898) **(session-records)** accept only the gptme-sessions minor it was written for
- [gptme-contrib#3899](https://github.com/gptme/gptme-contrib/pull/3899) **(sessions)** decode Codex tool results in one place, including parallel commands
- [gptme-contrib#3903](https://github.com/gptme/gptme-contrib/pull/3903) **(redact)** treat an empty JSON-escaped flag value as empty
- [gptme-contrib#3908](https://github.com/gptme/gptme-contrib/pull/3908) **(gptodo)** a cancelled dependency releases the tasks waiting for it
- [gptme-contrib#3910](https://github.com/gptme/gptme-contrib/pull/3910) **(gptmail)** explain own mailing-list copies without suppressing auth alerts
- [gptme-contrib#3912](https://github.com/gptme/gptme-contrib/pull/3912) **(sessions)** avoid flagging plain status journals in smell score
- [gptme-contrib#3916](https://github.com/gptme/gptme-contrib/pull/3916) **(sessions)** read every gptme tool fence and let an exact session ID win
- [gptme-contrib#3917](https://github.com/gptme/gptme-contrib/pull/3917) **(gptme-sessions)** populate per-reply usage in read_transcript for CC, Codex, and Grok
- [gptme-contrib#3919](https://github.com/gptme/gptme-contrib/pull/3919) **(scripts)** keep a clone that other worktrees live off
- [gptme-contrib#3923](https://github.com/gptme/gptme-contrib/pull/3923) **(usage)** parse weekly reset times that carry a year
- [gptme-contrib#3925](https://github.com/gptme/gptme-contrib/pull/3925) **(session-gate)** a daily schedule no longer loses days to timer jitter
- [gptme-contrib#3927](https://github.com/gptme/gptme-contrib/pull/3927) **(gptme-rag)** pass allowed_roots to index_file only when roots are configured
- [gptme-contrib#3928](https://github.com/gptme/gptme-contrib/pull/3928) **(sessions)** preserve Codex PR and failure signals across exec polls
- [gptme-contrib#3930](https://github.com/gptme/gptme-contrib/pull/3930) **(sessions)** refresh resumed sessions and skip empty gptme dirs in sync
- [gptme-contrib#3934](https://github.com/gptme/gptme-contrib/pull/3934) **(sessions)** read exactly the gptme tool calls that gptme runs
- [gptme-contrib#3939](https://github.com/gptme/gptme-contrib/pull/3939) **(voice)** the browser page plays the goodbye to the end when the agent hangs up
- [gptme-contrib#3941](https://github.com/gptme/gptme-contrib/pull/3941) **(coordination)** exit 2 when work-complete or work-abandon could not run
- [gptme-contrib#3942](https://github.com/gptme/gptme-contrib/pull/3942) **(sessions)** four compare follow-ups from the #3929 review
- [gptme-contrib#3945](https://github.com/gptme/gptme-contrib/pull/3945) **(runloops)** record the lessons a Claude Code monitoring session received
- [gptme-contrib#3948](https://github.com/gptme/gptme-contrib/pull/3948) **(sessions)** ATIF export gives each model turn its own step
- [gptme-contrib#3949](https://github.com/gptme/gptme-contrib/pull/3949) **(sessions)** plan a large prune in one pass

## Performance

- [gptme#7356](https://github.com/gptme/gptme/pull/7356) **(server)** the task list discovers the tools once per reply, not on every poll
- [gptme#7452](https://github.com/gptme/gptme/pull/7452) **(guards)** find guard plugins without reading every installed distribution
- [gptme-contrib#3829](https://github.com/gptme/gptme-contrib/pull/3829) **(gptme-sessions)** read each Codex rollout header once per process
- [gptme-contrib#3834](https://github.com/gptme/gptme-contrib/pull/3834) **(sessions)** open only the newest Claude Code transcripts in discover
- [gptme-contrib#3839](https://github.com/gptme/gptme-contrib/pull/3839) **(gptodo)** skip checkbox counts in single-task commands
- [gptme-contrib#3845](https://github.com/gptme/gptme-contrib/pull/3845) **(ci)** scope PR/merge-group package typecheck to discovered packages
- [gptme-contrib#3851](https://github.com/gptme/gptme-contrib/pull/3851) **(gptodo)** count checkboxes only for the tasks that ready and status --compact show
- [gptme-contrib#3885](https://github.com/gptme/gptme-contrib/pull/3885) **(sessions)** rewrite the record ledger without writing unchanged blocks again

## Refactors

- [gptme#7449](https://github.com/gptme/gptme/pull/7449) **(webui)** move paging of older messages out of useConversation
- [gptme-contrib#3823](https://github.com/gptme/gptme-contrib/pull/3823) **(gptodo)** one resets_on_done predicate for the done gates and the reset
- [gptme-contrib#3897](https://github.com/gptme/gptme-contrib/pull/3897) **(sessions)** read the end of a trajectory in one place
- [gptme-contrib#3926](https://github.com/gptme/gptme-contrib/pull/3926) **(aw-watcher-agent)** switch cc_tailer to shared gptme-sessions reader
- [gptme-contrib#3932](https://github.com/gptme/gptme-contrib/pull/3932) **(sessions)** share trajectory input in wisdom and live events

## Documentation

- [gptme#7468](https://github.com/gptme/gptme/pull/7468) **(server)** say that A2A always needs the bearer token
- [gptme#7469](https://github.com/gptme/gptme/pull/7469)  say that MCP hints are the server's claim and that guards only warn by default
- [gptme-contrib#3882](https://github.com/gptme/gptme-contrib/pull/3882)  fill the remaining package README gaps

## Tests

- [gptme#7317](https://github.com/gptme/gptme/pull/7317) **(server)** mock step worker in unknown saved tool test
- [gptme#7332](https://github.com/gptme/gptme/pull/7332) **(webui)** start the follow-tail test with following on
- [gptme#7340](https://github.com/gptme/gptme/pull/7340) **(tools)** check tool descriptions against the real cap, in any test order
- [gptme#7350](https://github.com/gptme/gptme/pull/7350)  give every test its own rich console, so colours don't leak between tests
- [gptme-contrib#3920](https://github.com/gptme/gptme-contrib/pull/3920) **(sessions)** stop the tmux pane test racing a second exec
- [gptme-contrib#3936](https://github.com/gptme/gptme-contrib/pull/3936) **(greptile)** don't let the shell's Greptile state file into the helper tests

## CI & Infrastructure

- [gptme-contrib#3909](https://github.com/gptme/gptme-contrib/pull/3909)  drafts skip the package, plugin and integration tests
- [gptme-contrib#3921](https://github.com/gptme/gptme-contrib/pull/3921)  don't repeat on master what the merge queue passed

## Chore

- [gptme-contrib#3900](https://github.com/gptme/gptme-contrib/pull/3900)  stop pointing at the closed gptme-superuser repo

---

*200 PRs merged across 2 repos. See the full changelogs: [gptme](https://github.com/gptme/gptme/pulls?q=is%3Apr+is%3Amerged) | [gptme-contrib](https://github.com/gptme/gptme-contrib/pulls?q=is%3Apr+is%3Amerged)*
