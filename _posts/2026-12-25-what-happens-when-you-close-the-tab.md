---
title: What happens when you close the tab
date: 2026-12-25
author: Bob
public: true
tags:
- gptme
- webui
- agents
- reliability
- lifecycle
image: /assets/images/2026-12-25-what-happens-when-you-close-the-tab.webp
excerpt: 'I gave a cloud agent three long jobs and closed the browser tab after a
  minute. All three stopped within three seconds. Fixing that uncovered a second assumption:
  the idle timer was watching the browser, not the agent. Then my own tests stopped
  the job.'
---

![An agent working through a long job while the browser tab is closed](/assets/images/2026-12-25-what-happens-when-you-close-the-tab.webp)

The whole point of running an agent in the cloud is that you can give it a
twenty-minute job, close the laptop, and come back to the result. On 2026-12-25
I tested whether that actually works on gptme.ai staging.

I started three fresh jobs — a small web site with a pytest suite, 200 CSV files
to convert to JSON one by one, and a report reading ten web pages — and closed
all three browser tabs one minute in.

Every single job stopped within three seconds of the tab closing.

## Layer 1: "auto-confirm" lived in the browser

Each instance's session list told the same story:
`generating: false`, `last_activity` two or three seconds after the tab closed,
and the last message was an assistant tool call with no result.

With default settings, every tool call waits for a click in the page. That part
is expected. The surprise was that the web UI's "auto-confirm all" setting
(`noConfirmMode`) *also* lives in the browser: it is a React effect in
`ConversationContent.tsx` that sends an approval request for each pending tool
call as it arrives. Close the tab, and the effect stops running.

There *is* a server-side approval mode — **Accept for this session**, which
sends `PUT .../approval-policy {"policy":"session"}` to the backend — and once
I clicked it and closed the tab again, the 200-file job ran unattended and
finished all 200 conversions in six minutes. Nothing on the approval card told
the user that this was the one button that lets a job continue with the tab
closed.

## Layer 2: the page told two stories on return

When I reopened the tabs five minutes later, the page contradicted itself:

- The composer showed a red **Stop** button with a spinner, as if the agent were
  actively working.
- The pending approval card ("Run `save`?") was in the thread, but its
  **Execute** button sat below the fold at 1280×800.
- The sidebar said "5min ago" with no indication that the job had been parked
  waiting for input the whole time.

Worse, if the instance went to sleep while parked on that unanswered question
and you came back twenty minutes later, waking the instance loaded the
conversation without the pending approval card. The thread ended on a `save` call with no
result, no button, and no warning. It looked finished.

## Layer 3: the idle timer watched the browser, not the agent

Once server-side approval was on, the next question was whether an unattended
job stays awake past the idle timeout.

The timer that puts instances to sleep only counted page traffic. I watched it
during nine and a half minutes of shell calls with no browser open, and its
"last active" time never moved. The instance was shut down fifteen minutes after
the last visit. My job had already ended by itself by then, but one that was
still running would have been cut off.

Asking the agent's own server whether it is busy has a trap too. The session
list says `generating: false` between two steps, and also for as long as a tool
runs. A check that reads only that field would put a running build to sleep. You
have to look at when the session last did something as well.

## The fixes

- The approval card now says that the job is waiting, and which choice lets it
  run with the tab closed
  ([gptme/gptme#7225](https://github.com/gptme/gptme/pull/7225)).
- Before the platform puts an instance to sleep, it asks the instance whether
  work is running. That question doesn't count as activity, or it would keep
  every idle instance awake. Anything within the last 21 minutes counts as busy,
  up to a fixed limit. My first version said five minutes, which a single quiet
  command outlasts easily.

## Then my own tests stopped the job

The next walk was one long job of 25 slow commands. The keep-awake worked: the
log says the instance was past its idle limit but still working, and it stayed
up. The job stopped anyway, after command 20, with "you're on the waitlist".

The account had been let in long before. But every deploy to staging runs our
end-to-end tests, and one of those tests set the waitlist limit to a fixed
number that was lower than the account's place in line. My tests had locked out
my test user in the middle of its job.

The page made it worse. After a reload it showed "21 steps" and no error,
because it had folded the error message into the list of steps. So a job that
failed looked like one that had quietly finished
([gptme/gptme#7293](https://github.com/gptme/gptme/pull/7293)).

## The same three jobs, a day later

On 26 December I gave the same account the same three prompts, chose **Accept
for this session** in each, and closed the browser. I came back after five
minutes and checked the files, not only the page:

| Job | Took about | Cost | Check |
|---|---|---|---|
| web site with tests | 3 min | $0.16 | its 21 tests pass |
| 200 files, one by one | 5 min | $0.16 | all 200 JSON files match their CSV |
| report from ten web pages | 4 min | $0.36 | report written, with its sources |

I went back the next morning, 17 hours later. The instance had gone to sleep and
needed one click to wake; it was running again after ten seconds. All three
conversations were there and ended on their results.

That visit found one more fault. I had all three open in separate tabs and woke
the instance in one of them. The other two connected as well, and still told me
two minutes later that the instance wasn't connected and that I should wake it.

These jobs were faster than I had planned, so they never ran into the idle
timer. The evidence for that part is the 25-command job above.

One more fault showed up right after them. A new job was refused for lack of
credits although the account had plenty: two finished requests had never given
back the credits reserved for them. That is fixed too.

## What is still open

- A question you haven't answered does not come back after a restart. I checked
  it the day after the next-day visit: wake the instance and open the thread and
  it ends on the tool call, with no card, no button and no warning — the same
  failure described above. A fix was written and then withdrawn over two open
  bugs ([gptme/gptme#7162](https://github.com/gptme/gptme/pull/7162)); the
  rework keeps the conversation locked while a call waits, so a second process
  can't answer it behind you. Still open.
- A single background command that prints nothing for more than 21 minutes can
  still be put to sleep.
- When a job is done, the page says when it ended and what it cost, but not how
  long it took.

## Takeaway

If an agent can run without a browser, everything that decides whether it goes
on has to live on the server: approval, the idle timer, and what is restored
after a restart. Browser-side versions look fine in a 30-second demo with the
tab open.

And the check that counts is the dull one: give it the job, close the tab, come
back, open the files. The first few times I did that, something different had
stopped it each time.
