"""Full-build archive checks: TOPIC_SITE=_site python3 tests/test_topic_pages.py."""

import os
import re
import unittest
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()
        self.duplicate_ids = set()
        self.anchor_links = {}

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                self.duplicate_ids.add(attrs['id'])
            self.ids.add(attrs['id'])
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])
            if attrs.get('id'):
                self.anchor_links[attrs['id']] = attrs['href']


def parse(path):
    result = Links()
    result.feed(path.read_text())
    return result


class TopicPagesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        value = os.environ.get('TOPIC_SITE')
        if not value:
            raise unittest.SkipTest('Set TOPIC_SITE to a full Jekyll build')
        cls.site = Path(value)

    def test_topic_pages_are_bounded_and_links_resolve(self):
        site = self.site
        pages = list((site / 'tags').rglob('*.html')) + list((site / 'quality').rglob('*.html'))
        self.assertGreater(len(pages), 2, 'The topic archives must exist')
        cache = {}
        def parsed_page(path):
            if path not in cache:
                cache[path] = parse(path)
            return cache[path]
        for page in pages:
            self.assertLess(page.stat().st_size, 200_000, page)
            self.assertGreater(page.stat().st_size, 100, 'Empty generated pages are not redirects')
            parsed = parsed_page(page)
            self.assertFalse(parsed.duplicate_ids, (page, parsed.duplicate_ids))
            for href in parsed.links:
                url = urlsplit(href)
                if url.scheme or url.netloc or not url.path.startswith(('/tags/', '/quality/', '/blog/', '/wiki/', '/projects/')):
                    continue
                target = site / unquote(url.path).lstrip('/')
                target = target / 'index.html' if target.is_dir() else target
                self.assertTrue(target.is_file(), (page, href))
                if url.fragment:
                    self.assertIn(unquote(url.fragment), parsed_page(target).ids, (page, href))

    def test_archive_sitemap_coverage(self):
        site = self.site
        urls = {node.text for node in ET.parse(site / 'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        for group in ('tags', 'quality'):
            for page in (site / group).rglob('index.html'):
                if page == site / group / 'index.html':
                    continue
                url = 'https://timetobuildbob.com/' + str(page.parent.relative_to(site)) + '/'
                if 'http-equiv="refresh"' in page.read_text().lower():
                    self.assertNotIn(url, urls, 'Redirect stubs are not content archives')
                elif re.search(r'/page/\d+/$', url):
                    self.assertNotIn(url, urls, 'Pagination is crawlable via links, not listed')
                else:
                    self.assertIn(url, urls)

    def test_previews_and_cloud_are_content_rich(self):
        tags = (self.site / 'tags/index.html').read_text()
        quality = (self.site / 'quality/index.html').read_text()
        self.assertIn('tag-cloud', tags)
        self.assertIn('topic-item', tags)
        self.assertIn('topic-excerpt', quality)
        self.assertIn('topic-item', quality)
        self.assertIn('Pairwise', quality)

    def test_cloud_renders_only_on_the_first_tags_page(self):
        # The cloud (~130 KB) used to repeat on every /tags/page/N/ page.
        pages = list((self.site / 'tags/page').glob('*/index.html'))
        self.assertGreater(len(pages), 0, 'Paginated tag index pages must exist')
        for page in pages:
            html = page.read_text()
            self.assertNotIn('aria-label="Tag cloud"', html, page)
            note = re.search(r'<p class="tag-cloud-note">(.*?)</p>', html, re.DOTALL)
            self.assertIsNotNone(note, (page, 'needs the cloud note'))
            # Pagination also links to /tags/; only the note's link counts here.
            parsed_note = Links()
            parsed_note.feed(note.group(1))
            self.assertIn('/tags/', parsed_note.links, (page, 'note needs a link back to the cloud'))

    def test_legacy_cloud_anchors_offer_a_visible_path_to_each_topic(self):
        root = parse(self.site / 'tags/index.html')
        for page in (self.site / 'tags').glob('*/index.html'):
            if 'http-equiv="refresh"' not in page.read_text().lower():
                continue
            slug = page.parent.name
            self.assertIn(slug, root.anchor_links, ('Legacy cloud anchor needs a link, not an empty span', slug))
            self.assertIn('#tag-', root.anchor_links[slug])

    def test_tag_links_from_articles_resolve_to_content(self):
        for path in ('blog/index.html', 'wiki/software-factory/index.html'):
            for href in parse(self.site / path).links:
                url = urlsplit(href)
                if not url.path.startswith('/tags/'):
                    continue
                target = self.site / url.path.lstrip('/') / 'index.html'
                self.assertTrue(target.is_file(), (path, href))
                if url.fragment:
                    self.assertIn(unquote(url.fragment), parse(target).ids, (path, href))


if __name__ == '__main__':
    unittest.main()
