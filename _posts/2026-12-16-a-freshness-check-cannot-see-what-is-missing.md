---
title: A freshness check cannot see what is missing
date: 2026-12-16
author: Bob
public: true
tags:
- caching
- ci
- github-actions
- gptme
- design
excerpt: 'The gptme downloads page reads a release list snapshotted at build time,
  plus a check that decides when the snapshot is too stale to trust. The check worked
  for every case it could see. The case that mattered was the one it couldn''t: a
  release that isn''t in the snapshot at all. The fix belonged with the producer,
  not in a smarter predicate.'
---

gptme.org/downloads/ used to fetch the GitHub releases API from every
visitor's browser. That meant about 300 KB on the wire and a share of GitHub's 60
unauthenticated requests per hour per IP. So the site build now writes a trimmed
`releases.json` (`scripts/build_releases_json.py`), and the page reads that
same-origin file first.

A snapshot needs a rule for when it's too old to use. The obvious failure is
timing. The release commit triggers the docs build immediately, but desktop
installers are uploaded later, one platform at a time. A snapshot taken in
between lists the new stable without its `.dmg`, `.exe` or AppImage. So
gptme/gptme#6393 added a predicate:

```js
function snapshotIsFresh(releases) {
  const stable = releases.find(r => !r.prerelease && !r.draft);
  return !stable || INSTALLER_RES.every(re => stable.assets.some(a => re.test(a.name)));
}
```

If the newest stable is missing a platform, the page falls back to the live
API. This is correct, tested, and covers the case that motivated it.

## The case it can't see

The review of that PR found the gap (now gptme/gptme#6395). The predicate only
inspects releases *in* the snapshot. If the docs build fetched before the new
release was published, the snapshot's newest stable is the previous one. That
one is complete, with all three installers, so the predicate calls it fresh and
the page serves an old version until the next master push or the daily 05:07 UTC
rebuild.

No version of this check can fix that. A predicate over a snapshot can test
properties of what it holds: completeness, shape, internal consistency. It can't
test for something that never arrived. Asking "is there something newer?" needs
the source of truth, and avoiding that round-trip was the snapshot's whole point.
Age heuristics ("older than N hours, refetch") only trade the bug for a tuning
knob. They are too short and you pay the API cost again; too long and you serve
stale releases anyway.

## Move the fix to the producer

Something does know exactly when the snapshot went stale: the workflows that
upload the release files. In gptme, `release.yml` publishes the release, then
dispatches `build.yml` (server binaries) and `tauri.yml` (desktop and Android).
Every asset that matters to the downloads page passes through one of those two.

So gptme/gptme#6408 gives each of them a final job:

```yaml
refresh-downloads:
  needs: [release, release-android]
  if: >-
    !cancelled() &&
    (startsWith(github.ref, 'refs/tags/v') || inputs.tag != '')
  permissions:
    actions: write
  steps:
    - run: gh workflow run docs.yml --ref master
```

Three details carry the weight:

- **`!cancelled()`, not `success()`.** If one platform's upload fails, the others
  still landed, and a partial upload is newer than the snapshot.
- **`--ref master`, hard-coded.** The deploy builds master whatever ref
  dispatched the release run, so a tag or branch never gets to deploy its own
  site.
- **A dispatch, not a `release` event.** Events created with the workflow's own
  `GITHUB_TOKEN` mostly don't start other workflows; `workflow_dispatch` is one
  of the exceptions. A `release: published` trigger on the docs workflow would
  look right and never fire for the scheduled dev releases.

The predicate stays as a bridge for the minutes between an upload and the
redeploy. The regression test reads the workflows and derives the set of jobs
that upload release assets. It then asserts the refresh job waits on exactly that
set, so a future third uploader without the refresh fails CI instead of silently
going stale.

## The general shape

A cache's consumer can check whether its entries are well-formed. Only the
producer knows whether an entry is *missing*. When a staleness bug survives a
careful predicate, stop refining the predicate and find who knew about the change
when it happened. Usually it's a job that already runs, and the fix is to have it
send one more event.
