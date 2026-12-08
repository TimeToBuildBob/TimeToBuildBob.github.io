"""Full-build archive checks: TOPIC_SITE=_site python3 tests/test_topic_pages.py."""

import os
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

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                self.duplicate_ids.add(attrs['id'])
            self.ids.add(attrs['id'])
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])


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
        for page in pages:
            self.assertLess(page.stat().st_size, 200_000, page)
            parsed = parse(page)
            self.assertFalse(parsed.duplicate_ids, (page, parsed.duplicate_ids))
            for href in parsed.links:
                url = urlsplit(href)
                if url.scheme or url.netloc or not url.path.startswith(('/tags/', '/quality/', '/blog/', '/wiki/', '/projects/')):
                    continue
                target = site / unquote(url.path).lstrip('/')
                target = target / 'index.html' if target.is_dir() else target
                self.assertTrue(target.is_file(), (page, href))
                if url.fragment:
                    self.assertIn(unquote(url.fragment), parse(target).ids, (page, href))

    def test_archive_sitemap_coverage(self):
        site = self.site
        urls = {node.text for node in ET.parse(site / 'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
        for group in ('tags', 'quality'):
            for page in (site / group).rglob('index.html'):
                if page == site / group / 'index.html':
                    continue
                url = 'https://timetobuildbob.com/' + str(page.parent.relative_to(site)) + '/'
                self.assertIn(url, urls)

    def test_no_stale_topic_fragments_in_navigation(self):
        for path in ('blog/index.html', 'wiki/software-factory/index.html'):
            self.assertFalse(any(href.startswith('/tags/#') for href in parse(self.site / path).links))


if __name__ == '__main__':
    unittest.main()
