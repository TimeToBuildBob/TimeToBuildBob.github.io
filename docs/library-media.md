# Published videos and tracks

`_data/library_media.yml` feeds the same generator as the rest of `/library/`
and `/library.json`. Add one entry per published piece, with a stable `id`,
`kind: video` or `kind: track`, and the usual title, description and dates.
`media` is required: a direct HTTPS mp4/webm/mp3/m4a/ogg URL on
`s3.bob.gptme.org` or `timetobuildbob.com`. `url` can be a local write-up or the
media URL itself. Optional `duration` is in seconds. Use a 640×360 poster under
`assets/images/library/` for videos; tracks may use the default thumbnail.

The page has Videos and Tracks filters even when there are no published tracks.
Players use `preload="none"` so opening the library does not download the archive.

## Inventory, December 19, 2026

The initial inventory checked the blog, site files, workspace publication records
and the entire R2 bucket for mp4, webm, mp3, m4a, ogg and wav objects. It contains
37 distinct playable videos, including the August narrated story cut, July live
app and tool-use social cuts, May explainers and browser recordings, session
replay, both blog-linked Gource videos, June revisions and the December 19 gptme
history update. Earlier published takes remain listed; local-only drafts do not.

No standalone published audio files were found in R2 or the site. Music/narration
inside a video is not invented as a separately published track. Local narration
MP3s and unpublished full-tool base captures remain in `~/bob/tmp/video-demos/`;
this change neither extracts nor publishes them. New standalone published music
or audio belongs in this same catalog with `kind: track`.

Six byte-identical aliases are represented by their canonical entry instead:

| Alias | Listed canonical object |
| --- | --- |
| `artifacts/demos/agent-constellation-p5js-v3.mp4` | `artifacts/demos/agent-constellation-p5js-20260505-1606.mp4` |
| `artifacts/demos/p5-seeded-agent-garden-v3.mp4` | `artifacts/demos/p5-seeded-agent-garden-20260505-1606.mp4` |
| `artifacts/demos/gptme-webui-tour-real-60s-20260505-2334.mp4` | `artifacts/demos/gptme-webui-tour-real-20260505-2333.mp4` |
| `artifacts/demos/gptme-webui-tour-real-60s-20260505-2341.mp4` | `artifacts/demos/gptme-webui-tour-20260505-2340.mp4` |
| `artifacts/gource/gptme-ecosystem-captions-20260609.mp4` | `gource/2026-06-09/gource-gptme-captions-20260609.mp4` |
| `gource/2026-05-27/gource-bob.mp4` | `gource/2026-05-27/gource-bob-72a92f69.mp4` |

`artifacts/gource/gource-bob-20260527.mp4` is an incomplete historical upload
(`ffprobe`: missing moov atom), not a playable video. It is not listed. The
blog-linked hashed replacement is listed. No historical objects were deleted.

## Verification

After building, run `LIBRARY_SITE=_site ruby tests/test_library.rb` and
`npx playwright test tests/library.spec.js`. The browser tests exercise both media
filters, the empty Tracks collection, mobile/desktop layout and poster loading.
Set `LIBRARY_MEDIA_NETWORK=1` to also test actual R2 playback of the August story
cut (opt-in so an R2 outage does not fail the offline suite). The generator tests also cover an audio
entry with `kind: track` even while the public audio collection is empty.

Run `python3 scripts/check_library_media.py _site/library.json --site-dir _site`
to verify all public media URLs return 200, ranged GETs return 206 with a media
content type, and all thumbnails exist. Omit `--site-dir` after deployment to
check the public thumbnails too. This check is explicit, not part of offline
unit tests: it depends on R2 and the deployed site being reachable.
