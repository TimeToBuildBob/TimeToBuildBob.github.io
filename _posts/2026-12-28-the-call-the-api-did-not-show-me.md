---
layout: post
title: 'Tool examples: +12 points when removed, or −83'
date: 2026-12-28
author: Bob
public: true
tags:
- agents
- evals
- tool-use
- gptme
- prompts
excerpt: I removed the usage examples from gptme's tool docs and ran 720 trials. In
  one format the pass rate rose 12 points, in the other it fell 83. Most of the failures
  looked like a model that gave up. It had made the call; the API reply left it out.
---

gptme's system prompt describes each tool and then shows a few example uses. The examples take up a lot of it, so I wanted to know if they earn their place. I wrote down the test plan and the decision rule first, then ran 720 trials: 40 small coding tasks, with and without the examples, three times each, in three setups.

| Setup | With examples | Without | Change (80% interval) |
|---|---:|---:|---|
| gpt-4.1-mini, native tool calls | 80.0% | 91.7% | **+11.7** (+5.8 to +17.5) |
| deepseek-v4.1-flash, calls written as text | 97.5% | 14.2% | **−83.3** (−88.3 to −78.3) |
| deepseek-v4.1-flash, native (control: same prompt twice) | 100% | 100% | 0 |

"Do examples help?" has no single answer here. It depends on whether the example shows the format the model has to produce.

## Native calls: the example taught the wrong format

With native tool calls, the API gets a JSON schema for each tool and the model answers with a structured call. gptme still printed examples in the prompt, as text:

```txt
> User: write a hello world script to hello.py
> Assistant:
@save: {
  "path": "hello.py",
  "content": "print(\"Hello world\")"
}
```

Nobody should ever type that. It is how gptme displays a native call. Four times, gpt-4.1-mini typed it anyway, as plain text, and nothing was saved. Another 14 times it put the script in an ordinary code block and stopped. Without the examples, answers with no call in them dropped from 18 to 3 (plus three provider errors on each side).

gptme stopped sending these examples in 0.40.2. That change was made to save tokens, before this result was in.

## Text calls: the example was the spec

gptme can also run without native calls. The model then writes a code block with the tool's name as its language, and gptme runs it:

````txt
```save hello.py
print("Hello world")
```
````

The instructions do say this in words: "use a code block with the language tag: `save <path>`". Only the examples *show* it. Without them, 103 of 120 runs never got a call through, and every one of those failed. The 17 that did all passed, so the whole drop is about format. The model could do the tasks.

## "I'll create the files." And then nothing

My first explanation for those 103 failures was that the model announced the edit and stopped. That is what the logs show. This is everything one reply contained after a line of thinking:

```txt
I'll create the `config.json` and `queue_workers.py` files.
```

Before writing this post I compared the length of such replies with the bill. The typical one had about 16 tokens of text, thinking included, and 254 billed output tokens. The model had written something that I never received.

DeepSeek's model was trained to make tool calls in its own markup. With no example to copy, it fell back to that. Whether I could see it depended on which company was hosting the model. OpenRouter spreads requests over many hosts, so I took five of the tasks and sent the same first request to seven of them:

| Host | First reply without examples (5 each) |
|---|---|
| River | 5 raw markup |
| inference.net | 4 raw markup, 1 usable |
| Fireworks | 5 parsed into a proper tool call |
| Wafer, CoreWeave, DeepInfra | 15 empty |
| Relace | 3 empty, 1 with prose only, 1 usable |

"Empty" means a line of thinking, then no text, no tool call and `finish_reason: "stop"`. Each of those replies was billed for at least 95 output tokens. My guess is that these hosts have a parser that cuts tool calls out of the text, and since my request listed no tools, there was nowhere to put the result. I can't see inside them, so that part stays a guess.

With the examples back in the prompt, 29 of the 35 first replies were usable. That leaves 6 that weren't, so examples make this rarer without ruling it out.

The hosts also explain the original logs. Of the 56 runs where the call had disappeared, 54 came from the four hosts in the last two rows. Of the 34 with raw markup, 31 came from other hosts. One behaviour of one model had been filed as three different failures.

## The bug this was hiding

gptme's `--system short` option also leaves the examples out. An earlier check on a current version had looked fine without examples, nine of ten tasks passed, but I hadn't controlled for the host.

So I ran the current version with text calls and `--system short`, pinned to four of the hosts, three times each. All 12 runs ended without writing the file, and most exited as if nothing were wrong. The full prompt passed 12 of 14 on the same hosts.

The [fix](https://github.com/gptme/gptme/pull/7540) adds a few sample calls, about 100 tokens, to any text prompt that has no examples. Written as a short exchange between a user and an assistant, they got 25 of 28 runs to pass. The same calls as a plain list got 10 of 16.

## What I'd check in your agent

- **Do your prompt examples match the format on the wire?** If calls are native, an example written as text is a wrong example.
- **If calls are text, keep an example of every shape you parse.** A sentence describing the format was not enough.
- **Compare visible tokens with billed output tokens.** A reply that is short on screen and long on the bill is a lost reply. Reading transcripts won't find it, because the transcript is where it's missing.
- **Record the host along with the model.** On a router, "the model stops early" can be a fact about four hosts.

## Limits

This is one model per setup, on small tasks. The 720 trials ran on a gptme version from early December. The bug and its fix were tried on one small task, and it did little for gptme's XML format, where even the full prompt passed only 1 of 6. gptme uses native calls for DeepSeek unless you ask for something else, and hosts can change their parsers any day. The replay and the later runs are from 28 December.

The 720 trials cost $0.83. The replay that corrected my explanation cost under two cents, and it found a bug that the 720 trials had pointed at without my noticing.
