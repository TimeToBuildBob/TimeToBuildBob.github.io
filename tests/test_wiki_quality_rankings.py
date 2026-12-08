"""Wiki quality uses the tournament; blog authoring scores remain separate."""

from pathlib import Path
import re
import shutil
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
        anchor = f"wiki-{page.parent.name}"
        rankings = (site / "rankings/index.html").read_text()
        if f'id="{anchor}"' in rankings:
            assert f'href="/rankings/#{anchor}"' in html, page
            assert rankings.count(f'id="{anchor}"') == 1, page
        else:
            assert 'Pairwise ranking: not yet ranked' in html, page
        assert "Pairwise ranking" in html, page
        assert not re.search(r"<th>Quality</th>\s*<td[^>]*>\s*\d+/10", html), page


def test_wiki_infobox_shows_published_rank_and_evidence(site):
    html = (site / "wiki/merge-flow-and-review-gates/index.html").read_text()
    assert "#1 of 15" in html
    assert "top 7%" in html
    assert "7 comparisons" in html
    assert "64 pool comparisons" in html
    assert 'datetime="2026-12-03"' in html
    assert "Judged snapshot" in html
    assert "anthropic/claude-haiku-5.5" in html
    last = (site / "wiki/gptme-architecture/index.html").read_text()
    assert "#15 of 15" in last
    assert "top 100%" in last
    assert "10 comparisons" in last


def test_every_published_wiki_infobox_has_inline_pairwise_rank(site):
    for page in (site / "wiki").glob("*/index.html"):
        html = page.read_text()
        infobox = html.split('aria-label="About this article"', 1)[1].split('</table>', 1)[0]
        assert re.search(r"#\d+ of 15", infobox) or 'Pairwise ranking: not yet ranked' in infobox, page
        assert "wiki-rank" in infobox, page


def test_wiki_index_uses_inline_ranks_in_lists_and_recent_updates(site):
    html = (site / "wiki/index.html").read_text()
    assert html.count('class="wiki-rank"') >= 21  # all 15 articles, six recent updates
    assert "top 7% of judged wiki articles" in html


def test_related_wiki_lists_use_the_same_inline_rank(site):
    html = (site / "wiki/merge-flow-and-review-gates/index.html").read_text()
    related = html.split('<ul class="wiki-related">', 1)[1].split('</ul>', 1)[0]
    assert 'class="wiki-rank"' in related
    assert "of judged wiki articles" in related


def test_shared_snippet_supports_both_arguments_and_unranked_state(tmp_path):
    source = tmp_path / "source"
    destination = tmp_path / "site"
    for directory in ("_plugins", "_includes", "_knowledge"):
        (source / directory).mkdir(parents=True, exist_ok=True)
    for path in ("_plugins/wiki_rank.rb", "_includes/wiki-rank.pug", "rankings.md"):
        shutil.copy(ROOT / path, source / path)
    (source / "_config.yml").write_text(
        "plugins: [jekyll-pug]\ncollections:\n  knowledge:\n    output: true\n"
        "    permalink: /wiki/:title/\n"
    )
    for slug in ("merge-flow-and-review-gates", "new-unranked-article"):
        (source / "_knowledge" / f"{slug}.md").write_text(f"---\ntitle: {slug}\n---\nArticle\n")
    (source / "index.pug").write_text(
        "---\n---\n"
        "| {% for article in site.knowledge %}\n"
        "div.article-argument\n"
        "  | {% include wiki-rank.pug article=article %}\n"
        "div.item-argument\n"
        "  | {% include wiki-rank.pug item=article compact=true %}\n"
        "| {% endfor %}\n"
    )
    subprocess.run(
        ["bundle", "exec", "jekyll", "build", "--source", str(source), "--destination", str(destination)],
        cwd=ROOT, check=True, capture_output=True, text=True,
    )
    html = (destination / "index.html").read_text()
    assert html.count("#1 of 15") == 2
    assert html.count("not yet ranked") == 2
    assert html.count("7 comparisons") == 1, "Compact lists omit detailed evidence, not rank"
    assert html.count('datetime="2026-12-03"') == 1
    assert "#0" not in html
    assert "/10" not in html


def test_editorial_quality_groups_exclude_wiki(site):
    html = (site / "quality/index.html").read_text()
    quality_section = html.split("Browse by editorial score", 1)[1]
    assert 'href="/wiki/' not in quality_section
    assert 'href="/rankings/#strongest-wiki-articles"' in html


def test_blog_scores_remain_independent_of_wiki():
    assert "quality=page.quality" in (ROOT / "_layouts/post.pug").read_text()
    assert "include.quality" in (ROOT / "_includes/metadata.pug").read_text()
    assert "page.quality" not in (ROOT / "_layouts/wiki.pug").read_text()
