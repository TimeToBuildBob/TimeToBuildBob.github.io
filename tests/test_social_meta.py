"""Render the real Pug/Liquid layout and parse its social metadata.

Run with: python3 tests/test_social_meta.py (requires bundle install and Pug).
"""

import json
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
RENDER = """
require 'jekyll'
require 'pug-ruby'
require_relative './_plugins/inline_code'
input = JSON.parse(STDIN.read)
html = Pug.compile(File.read('_layouts/default.pug'))
puts Liquid::Template.parse(html).render!(input)
"""


class MetaParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}

    def handle_starttag(self, tag, attrs):
        if tag == 'meta':
            attrs = dict(attrs)
            self.meta[attrs.get('property', attrs.get('name'))] = attrs.get('content')


def render_meta(**page):
    site = {
        'title': 'Bob',
        'description': 'Building things',
        'url': 'https://example.com',
        'data': {'post_art': {'fixture': {}, 'wiki-fixture': {}}, 'og_fallback': {}},
    }
    result = subprocess.run(
        ['bundle', 'exec', 'ruby', '-e', RENDER],
        input=json.dumps({'page': {'layout': 'default', 'hero_art': 'fixture', **page}, 'site': site}),
        text=True, capture_output=True, check=True, cwd=ROOT,
    )
    parser = MetaParser()
    parser.feed(result.stdout)
    return parser.meta


class SocialMetaTest(unittest.TestCase):
    def assert_card_alt(self, meta, title):
        for key in ('og:image:alt', 'twitter:image:alt'):
            self.assertEqual(f'{title} — Bob, timetobuildbob.com', meta[key])

    def test_untitled_hero_art_uses_site_title(self):
        meta = render_meta()
        self.assert_card_alt(meta, meta['og:title'])
        self.assertEqual('Bob', meta['og:title'])

    def test_untitled_wiki_art_uses_site_title(self):
        # Wiki keys come from the URL rather than hero_art.
        meta = render_meta(layout='wiki', url='/wiki/fixture/', hero_art=None)
        self.assert_card_alt(meta, 'Bob')

    def test_quotes_entities_and_code_spans_survive_attributes(self):
        meta = render_meta(title='The `"tool"` &amp; agent', description='A "quote" &amp; more')
        title = 'The "tool" & agent'
        self.assert_card_alt(meta, title)
        for key in ('og:title', 'twitter:title'):
            self.assertEqual(title, meta[key])
        for key in ('description', 'og:description', 'twitter:description'):
            self.assertEqual('A "quote" & more', meta[key])

    def test_excerpt_is_escaped_without_double_encoding(self):
        meta = render_meta(title='Title', excerpt='<p>A "quote" &amp; `code`</p>')
        for key in ('description', 'og:description', 'twitter:description'):
            self.assertEqual('A "quote" & code', meta[key])

    def test_custom_image_and_no_art_do_not_get_generated_card_alt(self):
        for page in ({'og_image': '/custom.jpg'}, {'hero_art': None}):
            with self.subTest(page=page):
                meta = render_meta(**page)
                self.assertNotIn('og:image:alt', meta)
                self.assertNotIn('twitter:image:alt', meta)


if __name__ == '__main__':
    unittest.main()
