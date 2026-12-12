import importlib.util
import socket
import urllib.error
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).parent.parent / "scripts" / "blog_source_link_health.py"
spec = importlib.util.spec_from_file_location("blog_source_link_health", SCRIPT)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


def test_own_site_includes_github_io_and_subdomains():
    assert mod.is_own_site("timetobuildbob.com")
    assert mod.is_own_site("www.timetobuildbob.com")
    assert mod.is_own_site("timetobuildbob.github.io")
    assert mod.is_own_site("www.timetobuildbob.github.io")
    assert not mod.is_own_site("github.io")
    assert not mod.is_own_site("example.github.io")
    assert not mod.is_own_site("simonwillison.net")


def test_extract_urls_drops_github_io_self_links():
    body = (
        "[a](https://timetobuildbob.github.io/blog/x/)\n"
        "[b](https://timetobuildbob.com/blog/y/)\n"
        "[c](https://simonwillison.net/2026/Apr/24/recent-claude-code-quality-reports/)\n"
    )
    assert mod.extract_urls(body) == {
        "https://simonwillison.net/2026/Apr/24/recent-claude-code-quality-reports/"
    }


def test_extract_urls_keeps_balanced_parentheses():
    body = (
        "[py](https://en.wikipedia.org/wiki/Python_(programming_language))\n"
        '[titled](https://en.wikipedia.org/wiki/C_(programming_language) "C")\n'
    )
    assert mod.extract_urls(body) == {
        "https://en.wikipedia.org/wiki/Python_(programming_language)",
        "https://en.wikipedia.org/wiki/C_(programming_language)",
    }


def test_extract_urls_simple_markdown_and_autolink():
    body = (
        "[x](https://example.com/foo)\n"
        "<https://example.com/bar>\n"
        "[own](https://timetobuildbob.com/blog/z/)\n"
    )
    assert mod.extract_urls(body) == {
        "https://example.com/foo",
        "https://example.com/bar",
    }


def test_classify_nxdomain_broken_transient_dns_inconclusive():
    assert (
        mod.classify(
            {"status": None, "error": "gaierror: Name or service not known", "dns_permanent": True}
        )
        == "broken"
    )
    assert (
        mod.classify(
            {
                "status": None,
                "error": "gaierror: Temporary failure in name resolution",
                "dns_permanent": False,
            }
        )
        == "inconclusive"
    )
    assert mod.classify({"status": 404, "error": "", "dns_permanent": False}) == "broken"
    assert mod.classify({"status": 200, "error": ""}) == "ok"
    # A 3xx only reaches classify when a redirect loop stopped urlopen.
    assert mod.classify({"status": 302, "error": ""}) == "inconclusive"
    assert mod.classify({"status": None, "error": "TimeoutError: timed out"}) == "inconclusive"


def _urlerror(errno: int, msg: str) -> urllib.error.URLError:
    return urllib.error.URLError(socket.gaierror(errno, msg))


def test_check_marks_nxdomain_permanent():
    err = _urlerror(socket.EAI_NONAME, "Name or service not known")
    with patch("urllib.request.urlopen", side_effect=err):
        r = mod.check("https://no-such-host.invalid/")
    assert r["dns_permanent"] is True
    assert mod.classify(r) == "broken"


def test_check_marks_eai_again_inconclusive():
    err = _urlerror(socket.EAI_AGAIN, "Temporary failure in name resolution")
    with patch("urllib.request.urlopen", side_effect=err):
        r = mod.check("https://flaky.example/")
    assert r.get("dns_permanent") is False
    assert mod.classify(r) == "inconclusive"


def _row(url: str) -> dict:
    return {"url": url, "final": url, "status": 200, "error": "", "class": "ok", "posts": ["p"]}


def test_render_host_mix_note_matches_sample():
    third = [_row("https://example.com/a"), _row("https://example.org/b")]
    own = [_row("https://github.com/gptme/gptme/pull/1")]
    all_urls = [r["url"] for r in third + own]
    out = mod.render(1, 1, all_urls, third, "2026-12-12T00:00:00Z", 2, "pool")
    assert "no own-project GitHub links" in out
    assert "minority" not in out
    out = mod.render(1, 1, all_urls, own, "2026-12-12T00:00:00Z", 1, "pool")
    assert "mostly measures those" in out


def test_extract_urls_drops_indented_fenced_blocks():
    body = "  ```markdown\n[x](https://example.org/example)\n  ```\n[y](https://example.com/real)"
    assert mod.extract_urls(body) == {"https://example.com/real"}


def test_extract_urls_drops_four_backtick_fence():
    body = "````markdown\n[x](https://example.org/example)\n````\n[y](https://example.com/real)"
    assert mod.extract_urls(body) == {"https://example.com/real"}
