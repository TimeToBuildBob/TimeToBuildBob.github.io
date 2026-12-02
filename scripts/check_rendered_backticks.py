"""Find raw backticks that reach the reader: in built HTML, any ` in visible text outside <code>, <pre>,
<script>, <style> or <textarea> means a code span didn't close (a stray backtick in the Markdown)."""
import sys, pathlib
from html.parser import HTMLParser

SKIP = {"code", "pre", "script", "style", "textarea", "kbd", "samp"}

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.depth = 0; self.hits = []
    def handle_starttag(self, tag, attrs):
        if tag in SKIP: self.depth += 1
    def handle_endtag(self, tag):
        if tag in SKIP and self.depth: self.depth -= 1
    def handle_data(self, data):
        if not self.depth and "`" in data:
            self.hits.append(" ".join(data.split())[:120])

def check(path):
    p = P(); p.feed(pathlib.Path(path).read_text(encoding="utf-8", errors="replace")); return p.hits

if __name__ == "__main__":
    root = pathlib.Path(sys.argv[1]); n = 0
    pages = sorted(list(root.glob("blog/*/index.html")) + list(root.glob("wiki/*/index.html"))
                   + [p for p in (root / "quality/index.html", root / "observability/index.html", root / "blog/index.html", root / "wiki/index.html", root / "index.html") if p.exists()])
    if not pages:
        sys.exit(f"no built pages under {root}/ (run `make build` first)")
    for f in pages:
        for h in check(f):
            n += 1; print(f"{f.relative_to(root)}: {h}")
    print(f"{n} raw backtick(s)", file=sys.stderr); sys.exit(1 if n else 0)
