#!/usr/bin/env python3
"""Audit whether a deterministic sample of external blog source links resolve.

Extracts external http(s) URLs from published posts in _posts/, picks a
deterministic sample, requests each one, and writes a Markdown report.

Extraction rules:
- Only posts whose front matter has ``public: true``.
- Front matter, fenced code blocks, inline code and HTML comments are dropped
  first (comments hold private provenance links that readers never see).
- URLs come from Markdown links ``[text](url)`` and autolinks ``<url>``.
  Balanced parentheses inside a URL (Wikipedia, MSDN) are kept.
- External means the host is not timetobuildbob.com or
  timetobuildbob.github.io (or a subdomain of either). The github.io host
  301s to the canonical domain; those are self-links, not third-party sources.
- Trailing punctuation is stripped; URLs are deduplicated exactly.

Sampling: sort unique URLs by sha256(url) and take the first N. The sample
depends only on the URL set, so the same corpus gives the same sample.

Outcome classes:
- ok: final status 2xx. urlopen follows redirects itself, so a 3xx only
  surfaces when a redirect loop or a non-http(s) target stopped it; that is
  inconclusive, not ok.
- broken: final status 404 or 410, or the host does not exist (NXDOMAIN /
  no address).
- inconclusive: anything else (401/403/429/5xx, timeouts, TLS, connection
  errors, or a transient DNS resolver failure such as EAI_AGAIN). Many
  sites block scripted clients, so these are not broken links.

A link that resolves says nothing about whether the page supports the claim
it is cited for.

Usage:
    python3 scripts/blog_source_link_health.py --sample 30 --out reports/x.md
"""

from __future__ import annotations

import argparse
import hashlib
import re
import socket
import sys
import urllib.error
import urllib.request
from collections.abc import Iterable
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit

OWN_HOSTS = ("timetobuildbob.com", "timetobuildbob.github.io")
USER_AGENT = "Mozilla/5.0 (compatible; blog-source-link-health/1.0)"
TIMEOUT = 15
OWN_GITHUB_OWNERS = {
    "gptme",
    "activitywatch",
    "timetobuildbob",
    "erikbjare",
    "superuserlabs",
}
# NXDOMAIN / no-address: the host is gone. Transient resolver failures
# (EAI_AGAIN) are inconclusive, not broken.
_PERMANENT_GAI = {
    code
    for name in ("EAI_NONAME", "EAI_NODATA")
    if (code := getattr(socket, name, None)) is not None
}

FRONT_MATTER = re.compile(r"\A---\n(.*?)\n---\n", re.S)
# CommonMark allows up to three spaces of indent before a fence.
# The closing fence is at least as long as the opening one (four backticks wrap three).
FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,}).*?^ {0,3}\1[`~]*[ \t]*$", re.S | re.M)
COMMENT = re.compile(r"<!--.*?-->", re.S)
INLINE_CODE = re.compile(r"`[^`\n]*`")
# One level of parentheses inside the URL so Wikipedia/MSDN citations extract.
MD_LINK = re.compile(
    r"\]\((https?://(?:[^\s()]|\([^\s()]*\))+)(?:\s+\"[^\"]*\")?\)"
)
AUTOLINK = re.compile(r"<(https?://[^\s>]+)>")


def is_own_site(host: str) -> bool:
    host = host.lower()
    return any(host == h or host.endswith("." + h) for h in OWN_HOSTS)


def is_public(text: str) -> tuple[bool, str]:
    m = FRONT_MATTER.match(text)
    if not m:
        return False, text
    public = re.search(r"^public:\s*true\s*$", m.group(1), re.M) is not None
    return public, text[m.end() :]


def extract_urls(body: str) -> set[str]:
    body = COMMENT.sub("", body)
    body = FENCE.sub("", body)
    body = INLINE_CODE.sub("", body)
    urls = set()
    for url in MD_LINK.findall(body) + AUTOLINK.findall(body):
        url = url.rstrip(".,;:")
        host = (urlsplit(url).hostname or "").lower()
        if not host or is_own_site(host):
            continue
        urls.add(url)
    return urls


def collect(posts_dir: Path) -> tuple[int, int, dict[str, list[str]]]:
    total = public = 0
    found: dict[str, list[str]] = {}
    for path in sorted(posts_dir.glob("*.md")):
        total += 1
        ok, body = is_public(path.read_text(encoding="utf-8"))
        if not ok:
            continue
        public += 1
        for url in extract_urls(body):
            found.setdefault(url, []).append(path.name)
    return total, public, found


def sample(urls: list[str], n: int) -> list[str]:
    return sorted(urls, key=lambda u: hashlib.sha256(u.encode()).hexdigest())[:n]


def check(url: str) -> dict:
    result = {"url": url, "final": "", "status": None, "error": "", "method": ""}
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(
            url, method=method, headers={"User-Agent": USER_AGENT}
        )
        result["method"] = method
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                result.update(status=resp.status, final=resp.geturl(), error="")
                return result
        except urllib.error.HTTPError as e:
            result.update(status=e.code, final=e.geturl() or url, error="")
            # Some servers reject HEAD; retry those with GET.
            if method == "HEAD" and e.code in (400, 403, 404, 405, 429, 500, 501, 503):
                continue
            return result
        except urllib.error.URLError as e:
            reason = e.reason
            result.update(
                status=None, final="", error=f"{type(reason).__name__}: {reason}"
            )
            if isinstance(reason, socket.gaierror):
                result["dns_permanent"] = reason.errno in _PERMANENT_GAI
                return result
        except Exception as e:  # timeouts, TLS, connection resets
            result.update(status=None, final="", error=f"{type(e).__name__}: {e}")
    return result


def classify(r: dict) -> str:
    status = r["status"]
    if status is not None and 200 <= status < 300:
        return "ok"
    if status in (404, 410) or r.get("dns_permanent"):
        return "broken"
    return "inconclusive"


def own_project(url: str) -> bool:
    """Links into Bob's own project repos (gptme, ActivityWatch, TimeToBuildBob)."""
    parts = urlsplit(url)
    owner = parts.path.strip("/").split("/")[0].lower()
    return (parts.hostname or "") == "github.com" and owner in OWN_GITHUB_OWNERS


def host_mix(urls: Iterable[str]) -> str:
    urls = list(urls)
    own = sum(own_project(u) for u in urls)
    return f"{own} own-project GitHub links, {len(urls) - own} other"


def render(
    posts_total: int,
    posts_public: int,
    all_urls: list[str],
    rows: list[dict],
    checked_at: str,
    n: int,
    pool_desc: str,
) -> str:
    n_unique = len(all_urls)
    counts = {"ok": 0, "broken": 0, "inconclusive": 0}
    for r in rows:
        counts[r["class"]] += 1
    sample_own = sum(own_project(r["url"]) for r in rows)
    all_own = sum(own_project(u) for u in all_urls)
    if sample_own == 0:
        mix_note = (
            "This sample contains no own-project GitHub links, so it measures "
            "third-party and other-host sources only."
        )
    else:
        mix_note = (
            f"Own-project GitHub links (PRs and issues cited as evidence) are "
            f"{all_own} of {n_unique} extracted URLs and {sample_own} of "
            f"{len(rows)} sampled, so this sample mostly measures those."
            if sample_own * 2 > len(rows)
            else f"Own-project GitHub links are {all_own} of {n_unique} extracted "
            f"URLs and {sample_own} of {len(rows)} sampled."
        )
    lines = [
        f"# Blog source-link health, {checked_at[:10]}",
        "",
        f"Checked at: {checked_at}",
        "",
        "Generated by `scripts/blog_source_link_health.py`. Extraction, sampling "
        "and classification rules are in its docstring.",
        "",
        "## Corpus and sample",
        "",
        f"- Posts in `_posts/`: {posts_total}; with `public: true`: {posts_public}",
        f"- Unique external URLs extracted: {n_unique}",
        f"- Sample pool: {pool_desc}",
        f"- Sample: first {n} of the pool by sha256(url); checked: {len(rows)}",
        f"- Host mix, all extracted URLs: {host_mix(all_urls)}",
        f"- Host mix, sample: {host_mix(r['url'] for r in rows)}",
        "",
        mix_note,
        "",
        "## Results",
        "",
        "| Outcome | Count |",
        "|---|---|",
        f"| ok (2xx) | {counts['ok']} |",
        f"| broken (404/410, unresolvable host) | {counts['broken']} |",
        f"| inconclusive (blocked, rate-limited, 5xx, timeout, TLS) | {counts['inconclusive']} |",
        f"| **total** | **{sum(counts.values())}** |",
        "",
        "Inconclusive is not broken: many sites refuse scripted requests. "
        "A link that resolves does not mean the page supports the claim it is cited for; "
        "this audit checks reachability only.",
        "",
        "## Per-URL outcomes",
        "",
        "| # | Outcome | Status | Original URL | Final URL / error | Cited in |",
        "|---|---|---|---|---|---|",
    ]
    for i, r in enumerate(rows, 1):
        final = (
            r["final"]
            if r["final"] and r["final"] != r["url"]
            else ("(same)" if r["final"] else "")
        )
        detail = final or r["error"].replace("|", "\\|")[:120]
        cited = ", ".join(r["posts"][:2]) + (
            f" (+{len(r['posts']) - 2})" if len(r["posts"]) > 2 else ""
        )
        status = r["status"] if r["status"] is not None else "-"
        lines.append(
            f"| {i} | {r['class']} | {status} | {r['url']} | {detail} | {cited} |"
        )
    return "\n".join(lines) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--posts-dir", default="_posts", type=Path)
    ap.add_argument("--sample", default=30, type=int)
    ap.add_argument("--out", type=Path)
    ap.add_argument(
        "--exclude-own",
        action="store_true",
        help="sample only URLs that are not own-project GitHub links",
    )
    args = ap.parse_args()

    total, public, found = collect(args.posts_dir)
    pool = [u for u in found if not (args.exclude_own and own_project(u))]
    picked = sample(pool, args.sample)
    checked_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    rows = []
    for url in picked:
        r = check(url)
        r["class"] = classify(r)
        r["posts"] = sorted(found[url])
        rows.append(r)
        print(f"{r['class']:12} {r['status'] or '-':>4} {url}", file=sys.stderr)
    pool_desc = (
        f"{len(pool)} URLs excluding own-project GitHub links (--exclude-own)"
        if args.exclude_own
        else f"all {len(pool)} extracted URLs"
    )
    report = render(total, public, list(found), rows, checked_at, args.sample, pool_desc)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(report, encoding="utf-8")
    else:
        sys.stdout.write(report)
    return 0


if __name__ == "__main__":
    sys.exit(main())
