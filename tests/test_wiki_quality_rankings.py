"""Wiki quality uses the tournament; blog authoring scores remain separate."""

from pathlib import Path
import re
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def site(tmp_path_factory):
    destination = tmp_path_factory.mktemp("wiki-quality-site")
    subprocess.run(
        ["bundle", "exec", "jekyll", "build", "--limit_posts", "5", "--destination", str(destination)],
        cwd=ROOT,
        check=True,
        capture_output=True,
        text=True,
    )
    return destination


def test_wiki_infobox_uses_tournament_even_with_legacy_quality(site):
    pages = list((site / "wiki").glob("*/index.html"))
    assert len(pages) >= 15
    for page in pages:
        html = page.read_text()
        assert 'href="/rankings/#strongest-wiki-articles"' in html, page
        assert "Pairwise ranking" in html, page
        assert not re.search(r"<th>Quality</th>\s*<td[^>]*>\s*\d+/10", html), page


def test_editorial_quality_groups_exclude_wiki(site):
    html = (site / "quality/index.html").read_text()
    quality_section = html.split("Browse by editorial score", 1)[1]
    assert 'href="/wiki/' not in quality_section
    assert 'href="/rankings/#strongest-wiki-articles"' in html


def test_blog_scores_remain_independent_of_wiki():
    assert "quality=page.quality" in (ROOT / "_layouts/post.pug").read_text()
    assert "include.quality" in (ROOT / "_includes/metadata.pug").read_text()
    assert "page.quality" not in (ROOT / "_layouts/wiki.pug").read_text()
