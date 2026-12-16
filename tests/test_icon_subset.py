#!/usr/bin/env python3
"""Fail when the built site uses a Font Awesome class that the self-hosted subset does not define.

    python3 tests/test_icon_subset.py [_site]

Fix a failure by re-running scripts/build_icon_subset.py (it rescans the templates) and committing its output.
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path


class ClassAttrs(HTMLParser):
    """Collect class attribute values from real tags; text and code samples are ignored.

    <script> bodies are CDATA to HTMLParser, so markup that JS builds as a string
    (`btn.innerHTML = '<i class="fa-solid fa-copy"></i>'`) is scanned with a regex instead.
    """

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.classes: list[str] = []
        self._in_script = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self._in_script = tag == "script"
        self.classes += [v for k, v in attrs if k == "class" and v]

    handle_startendtag = handle_starttag

    def handle_endtag(self, tag: str) -> None:
        self._in_script = False

    def handle_data(self, data: str) -> None:
        if self._in_script:
            self.classes += re.findall(r"""class=\\?["']([^"'\\]*)\\?["']""", data)


def class_values(html: str) -> list[str]:
    parser = ClassAttrs()
    parser.feed(html)
    parser.close()
    return parser.classes


assert class_values("<script>b.innerHTML = '<i class=\"fa-solid fa-copy\"></i>'</script>") == ["fa-solid fa-copy"]
assert class_values('<script>b.innerHTML = "<i class=\\"fa-solid fa-copy\\"></i>";</script>') == ["fa-solid fa-copy"]
assert class_values('<p>&lt;i class="fa-solid fa-nope"&gt;</p><pre>class="fa-solid fa-nope"</pre>') == []

ROOT = Path(__file__).resolve().parent.parent
site = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "_site")
css = (ROOT / "assets" / "css" / "fa-subset.css").read_text()
defined = set(re.findall(r"\.(fa-[a-z0-9-]+)", css))
used: dict[str, str] = {}
for page in site.rglob("*.html"):
    for cls in class_values(page.read_text(errors="replace")):
        if re.search(r"(?:^|\s)fa[bsr]?(?:\s|$)|(?:^|\s)fa-(?:solid|brands|regular)(?:\s|$)", cls):
            for tok in re.findall(r"(?:^|(?<=\s))fa-[a-z0-9-]+", cls):
                used.setdefault(tok, str(page.relative_to(site)))
missing = {t: p for t, p in used.items() if t not in defined}
for font in ("fa-solid-900", "fa-brands-400", "fa-regular-400"):
    assert f"/assets/fonts/{font}-subset.woff2" in css, f"{font} @font-face missing from fa-subset.css"
    assert (ROOT / "assets" / "fonts" / f"{font}-subset.woff2").is_file(), f"{font}-subset.woff2 missing"
if missing:
    for t, p in sorted(missing.items()):
        print(f"icon class .{t} (first seen in {p}) is not in assets/css/fa-subset.css")
    sys.exit("run scripts/build_icon_subset.py and commit its output")
print(f"ok: {len(used)} icon classes used, all defined in the subset")
