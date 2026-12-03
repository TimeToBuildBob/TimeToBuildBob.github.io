"""Tests for scripts/precommit/check_markdown_backticks.rb.

The hook runs on the Ruby bundle used by the site build. Skip if the bundle is
not installed (CI builds the site but does not run these tests).
"""

import os
import shutil
import subprocess
from pathlib import Path

import pytest

REPO = Path(__file__).parent.parent
SCRIPT = REPO / "scripts" / "precommit" / "check_markdown_backticks.rb"


def _ruby_env() -> dict:
    env = os.environ.copy()
    vendor = REPO / "vendor" / "bundle"
    if vendor.is_dir():
        env.setdefault("BUNDLE_PATH", str(vendor))
    return env


def _run(*paths: Path) -> subprocess.CompletedProcess:
    if shutil.which("bundle") is None:
        pytest.skip("bundler not installed")
    # The baseline stores repo-relative paths; pre-commit passes them the same way.
    rel = [str(Path(os.path.relpath(p, REPO))) for p in paths]
    proc = subprocess.run(
        ["bundle", "exec", "ruby", str(SCRIPT), *rel],
        cwd=REPO,
        env=_ruby_env(),
        capture_output=True,
        text=True,
    )
    if "Could not find" in proc.stderr and "locally installed gems" in proc.stderr:
        pytest.skip("Ruby gems for the site build are not installed")
    return proc


def _post(tmp_path: Path, body: str, title: str = "Test") -> Path:
    path = tmp_path / "2026-01-02-test.md"
    path.write_text(f"---\ntitle: {title}\n---\n{body}")
    return path


def test_liquid_in_fence_fails(tmp_path):
    path = _post(
        tmp_path,
        "\n```yaml\n# .github/workflows/x.yml\ntoken: ${{ secrets.PAT }}\n```\n",
    )
    proc = _run(path)
    assert proc.returncode == 1, proc.stderr
    assert "would be rendered by Liquid" in proc.stderr
    assert "line 7" in proc.stderr


def test_liquid_in_fence_wrapped_in_raw_passes(tmp_path):
    path = _post(
        tmp_path,
        "\n{% raw %}\n```yaml\ntoken: ${{ secrets.PAT }}\n```\n{% endraw %}\n",
    )
    proc = _run(path)
    assert proc.returncode == 0, proc.stderr


def test_liquid_in_inline_span_fails(tmp_path):
    path = _post(tmp_path, "\nUse `{{ site.title }}` in a template.\n")
    proc = _run(path)
    assert proc.returncode == 1, proc.stderr
    assert "would be rendered by Liquid" in proc.stderr


def test_liquid_in_highlight_block_fails(tmp_path):
    # {% highlight %} is a Liquid block: its body is rendered, not protected.
    path = _post(
        tmp_path,
        "\n{% highlight yaml %}\nx: {{ site.title }}\n{% endhighlight %}\n",
    )
    proc = _run(path)
    assert proc.returncode == 1, proc.stderr


def test_short_closing_fence_ends_block_like_kramdown(tmp_path):
    # kramdown closes a fence on any run of >=3 backticks, even when the opening
    # run was longer, so prose after the short close is not code.
    path = _post(
        tmp_path,
        "\n````\ncode\n```\n\nprose {{ site.title }} here\n",
    )
    proc = _run(path)
    assert proc.returncode == 0, proc.stderr


def test_liquid_in_long_fence_still_fails(tmp_path):
    path = _post(
        tmp_path,
        "\n````\ntoken: ${{ secrets.PAT }}\n````\n",
    )
    proc = _run(path)
    assert proc.returncode == 1, proc.stderr
    assert "would be rendered by Liquid" in proc.stderr


def test_post_url_tag_in_prose_is_allowed(tmp_path):
    path = _post(
        tmp_path,
        "\nSee {% post_url 2026-01-01-another-post %} for context.\n",
    )
    proc = _run(path)
    assert proc.returncode == 0, proc.stderr


def test_existing_content_passes():
    paths = sorted((REPO / "_posts").glob("*.md")) + sorted(
        (REPO / "_knowledge").rglob("*.md")
    )
    assert paths
    proc = _run(*paths)
    assert proc.returncode == 0, proc.stderr
