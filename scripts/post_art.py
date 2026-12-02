#!/usr/bin/env -S uv run --script
# /// script
# dependencies = ["pillow", "numpy", "pyyaml"]
# ///
"""Turn one generated blueprint illustration into a post's site assets.

    scripts/post_art.py add <slug> <art.png> [--zoom 1.25]   # store the source, build everything
    scripts/post_art.py add wiki/<slug> <art.png>            # same for a wiki article (_knowledge/<slug>.md)
    scripts/post_art.py add page/<name> <art.png>            # a first-level page hero (<name>.pug, front matter hero_art)
    scripts/post_art.py rebuild [<slug>...]                  # rebuild derivatives from stored sources

The source is the record: _post_art/<slug>.webp (1920px, kept in git for history and backup, not published;
Jekyll skips underscore folders). Everything below is derived from it and can be rebuilt at any time.
Writes, for posts/<slug>:
  assets/images/art/<slug>-side.webp       2160x780 hero band: subject placed right, paper fill on the left
  assets/images/art/<slug>-side-dark.webp  the same, dark twin (navy paper, pale lines, accents kept)
  assets/images/art/<slug>-thumb.webp      1200x630 art-only crop centred on the subject (homepage, narrow hero)
  assets/images/art/<slug>-thumb-dark.webp
  assets/images/art/<slug>-og.jpg          1200x630 social card (frosted title panel), rendered with headless Chrome
and upserts _data/post_art.yml[<slug>] = {paper, zoom}. An entry may also carry `base:`, an absolute URL prefix
(e.g. the public R2 bucket): templates then load <base><slug>-*.webp/-og.jpg from there instead of the repo. Use
immutable, content-addressed paths on R2 (the CDN is not purged on overwrite). Templates key off that data file, not post front
matter, because Bob's content sync owns post front matter.

The art is expected to be ink on plain paper (the blueprint style): the subject is found as the bounding box
of everything that differs from the paper colour, which is what lets us place it clear of the text.
Chrome: $CHROME, else the usual macOS/Linux locations.
"""

from __future__ import annotations

import argparse
import datetime
import html
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import yaml
from PIL import Image, ImageChops, ImageFilter, ImageStat

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "assets" / "images" / "art"
DATA = ROOT / "_data" / "post_art.yml"
SRC_DIR = ROOT / "_post_art"  # source art, one webp per post
AVATAR = ROOT / "assets" / "images" / "bob-128.jpg"
NAVY = np.array([22, 34, 54], float)  # dark-mode paper, keep in sync with assets/css/post-art.css
LINE = np.array([214, 228, 246], float)


# --- subject detection -------------------------------------------------------------------------
def paper_color(im: Image.Image) -> tuple[int, int, int]:
    """Median colour of the four 12px edge strips (second-lowest per channel: robust to one inked edge)."""
    g = im.convert("RGB")
    w, h = g.size
    b = 12
    strips = [g.crop((0, 0, w, b)), g.crop((0, h - b, w, h)), g.crop((0, 0, b, h)), g.crop((w - b, 0, w, h))]
    meds = [ImageStat.Stat(s).median for s in strips]
    return tuple(int(sorted(m[i] for m in meds)[1]) for i in range(3))  # type: ignore[return-value]


def ink_bbox(im: Image.Image, paper: tuple[int, int, int]) -> tuple[int, int, int, int]:
    """Bounding box of the dense core of the ink (2nd..98.5th percentile of ink mass per axis)."""
    diff = ImageChops.difference(im.convert("RGB"), Image.new("RGB", im.size, paper)).convert("L")
    mask = diff.point(lambda v: 255 if v > 60 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(9))
    m = np.asarray(mask)[::4, ::4] > 0
    w, h = im.size

    def span(v: np.ndarray, n: int) -> tuple[int, int]:
        tot = v.sum()
        if tot == 0:
            return 0, n
        c = np.cumsum(v)
        lo = int(np.argmax(c > tot * 0.02))
        hi = int(np.argmax(c >= tot * 0.985))
        return lo * 4, min(n, (hi + 1) * 4)

    x0, x1 = span(m.sum(0), w)
    y0, y1 = span(m.sum(1), h)
    return x0, y0, x1, y1


# --- derivatives -------------------------------------------------------------------------------
def placed(im: Image.Image, paper: tuple[int, int, int], W: int, H: int, box: tuple[int, int, int, int], zoom: float) -> Image.Image:
    """Fit the subject into box (x zoom), left edge pinned when it overflows; paper fill, feathered edges."""
    bx0, by0, bx1, by1 = ink_bbox(im, paper)
    tx0, ty0, tx1, ty1 = box
    bw, bh, fw, fh = bx1 - bx0, by1 - by0, tx1 - tx0, ty1 - ty0
    s = min(fw / bw, fh / bh) * zoom
    cx = tx0 - bx0 * s if bw * s > fw else (tx0 + tx1) / 2 - (bx0 + bx1) / 2 * s
    cy = (ty0 + ty1) / 2 - (by0 + by1) / 2 * s
    art = im.resize((round(im.width * s), round(im.height * s)), Image.Resampling.LANCZOS)
    out = Image.new("RGB", (W, H), paper)
    f = max(20, round(80 * W / 2160))
    m = Image.new("L", art.size, 0)
    m.paste(Image.new("L", (max(1, art.width - 2 * f), max(1, art.height - 2 * f)), 255), (f, f))
    out.paste(art, (round(cx), round(cy)), m.filter(ImageFilter.GaussianBlur(f / 2)))
    return out


def crop(im: Image.Image, paper: tuple[int, int, int], W: int, H: int) -> Image.Image:
    """Largest window of the target aspect, centred on the subject, clamped to the image (no paper fill)."""
    bx0, by0, bx1, by1 = ink_bbox(im, paper)
    a = W / H
    cw = min(im.width, im.height * a)
    ch = cw / a
    cx = min(max((bx0 + bx1) / 2, cw / 2), im.width - cw / 2)
    cy = min(max((by0 + by1) / 2, ch / 2), im.height - ch / 2)
    box = (round(cx - cw / 2), round(cy - ch / 2), round(cx + cw / 2), round(cy + ch / 2))
    return im.crop(box).resize((W, H), Image.Resampling.LANCZOS)


def dark(im: Image.Image, paper: tuple[int, int, int]) -> Image.Image:
    """Dark twin: paper -> navy, ink -> pale blue lines; clearly coloured non-ink pixels (orange hat, green lamp) kept."""
    a = np.asarray(im.convert("RGB"), float)
    p = np.array(paper, float)
    lum = np.array([0.299, 0.587, 0.114])
    y, py = a @ lum, p @ lum
    t = np.clip((py - y) / (py * 0.85), 0, 1)[..., None]
    mono = NAVY + (LINE - NAVY) * t**0.8
    mx, mn = a.max(-1), a.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    psat = (p.max() - p.min()) / max(p.max(), 1)
    s = np.clip((sat - psat - 0.18) / 0.25, 0, 1)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = (np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) + 360) % 360
    s = (s * ~((hue > 195) & (hue < 285)))[..., None]  # the blueprint ink itself is blue/violet: treat as ink
    return Image.fromarray(np.clip(mono * (1 - s) + a * 0.92 * s, 0, 255).astype("uint8"))


# --- social card -------------------------------------------------------------------------------
def _keep(s: str) -> str:
    return re.sub(r"(\([^)]{1,28}\)\S*)", r'<span style="white-space:nowrap">\1</span>', html.escape(s))


def smart_title(t: str) -> str:
    """Break after ':' or ',' when both halves are reasonable (kept only if it doesn't add a line, see JS)."""
    for sep in (": ", ", "):
        i = t.find(sep)
        if i != -1 and 8 <= i + 1 <= 48 and len(t) - (i + 2) >= 8:
            return _keep(t[: i + 1]) + "<br>" + _keep(t[i + 2 :])
    return _keep(t)


def card_html(title: str, eyebrow: str, art: Path, im: Image.Image, paper: tuple[int, int, int], zoom: float) -> str:
    bb = ink_bbox(im, paper)
    n = len(title)
    fs = 56 if n <= 34 else 48 if n <= 62 else 42
    cfg = json.dumps({"w": im.width, "h": im.height, "bb": bb, "zoom": zoom})
    return f"""<!doctype html><meta charset=utf-8>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;650;750&family=JetBrains+Mono:wght@500;600&display=block" rel="stylesheet">
<style>*{{box-sizing:border-box;margin:0}}html,body{{width:1200px;height:630px;overflow:hidden}}
body{{font-family:Inter,system-ui,sans-serif;color:#17172b;background:rgb{tuple(paper)}}}
.eyebrow{{font:600 17px/1.4 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#5151f5}}
h1{{font-weight:750;letter-spacing:-.035em;line-height:1.08;margin:18px 0 0;font-size:{fs}px;text-wrap:balance}}
.by{{display:flex;align-items:center;gap:12px;font:500 19px Inter;color:#55566a;margin-top:22px;padding-top:16px;border-top:1px solid rgb(23 23 43/.12)}}
.by img{{width:40px;height:40px;border-radius:50%}}.by b{{color:#17172b;font-weight:650}}
#art{{position:absolute;left:0;top:0;
 -webkit-mask-image:linear-gradient(to right,transparent,#000 70px,#000 calc(100% - 70px),transparent),linear-gradient(to bottom,transparent,#000 70px,#000 calc(100% - 70px),transparent);
 -webkit-mask-composite:source-in;mask-composite:intersect}}
.panel{{position:absolute;left:44px;bottom:44px;width:620px;background:rgb(255 255 255/.66);
 -webkit-backdrop-filter:blur(14px) saturate(1.1);backdrop-filter:blur(14px) saturate(1.1);border:1px solid rgb(255 255 255/.75);
 border-radius:16px;padding:30px 36px 24px;box-shadow:0 10px 40px rgb(10 10 40/.16)}}</style>
<img id=art src="{art.as_uri()}">
<div class=panel><div class=eyebrow>{html.escape(eyebrow)}</div><h1 data-plain="{html.escape(title)}">{smart_title(title)}</h1>
<div class=by><img src="{AVATAR.as_uri()}"><span><b>Bob</b> · timetobuildbob.com</span></div></div>
<script>const C={cfg};
document.fonts.ready.then(()=>{{
 const panel=document.querySelector('.panel'),h=panel.querySelector('h1');
 const lines=()=>{{const r=document.createRange();r.selectNodeContents(h);return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size}};
 const broken=h.innerHTML,withBreak=lines();h.textContent=h.dataset.plain;const without=lines();
 if(withBreak<=without)h.innerHTML=broken;
 let fs=parseFloat(getComputedStyle(h).fontSize);while(lines()>3&&fs>36){{fs-=2;h.style.fontSize=fs+'px'}}
 const pr=panel.getBoundingClientRect();
 const tx0=pr.right+28,ty0=20,tx1=1180,ty1=610,fw=tx1-tx0,fh=ty1-ty0;
 const [bx0,by0,bx1,by1]=C.bb,bw=bx1-bx0,bh=by1-by0;
 const s=Math.min(fw/bw,fh/bh)*C.zoom;
 const cx=bw*s>fw?tx0-bx0*s:(tx0+tx1)/2-(bx0+bx1)/2*s;
 const cy=(ty0+ty1)/2-(by0+by1)/2*s;
 const a=document.getElementById('art');a.style.width=C.w*s+'px';a.style.height=C.h*s+'px';a.style.left=cx+'px';a.style.top=cy+'px';
}})</script>"""


def chrome() -> str:
    for c in (os.environ.get("CHROME"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              shutil.which("google-chrome"), shutil.which("chromium"), shutil.which("chromium-browser")):
        if c and Path(c).exists():
            return c
    raise SystemExit("no Chrome found: set $CHROME")


def render_card(title: str, eyebrow: str, src: Path, im: Image.Image, paper: tuple[int, int, int], zoom: float, out: Path) -> None:
    with tempfile.TemporaryDirectory() as td:
        hp = Path(td) / "card.html"
        hp.write_text(card_html(title, eyebrow, src.resolve(), im, paper, zoom))
        png = Path(td) / "card.png"
        err = ""
        for _ in range(3):
            try:
                r = subprocess.run([chrome(), "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={td}/prof",
                                "--allow-file-access-from-files", "--virtual-time-budget=5000", "--window-size=1200,630",
                                f"--screenshot={png}", hp.as_uri()], capture_output=True, text=True, timeout=60)
                err = f"exit {r.returncode}: {r.stderr.strip()[-800:]}"
            except subprocess.TimeoutExpired:
                err = "timed out after 60 s"
                continue
            if png.exists():
                break
        else:
            raise RuntimeError(f"Chrome did not render the card after 3 attempts ({err})")
        Image.open(png).convert("RGB").save(out, "JPEG", quality=85, optimize=True, progressive=True)


# --- post lookup and data file -----------------------------------------------------------------
def key_for(name: str) -> str:
    """CLI name -> data/file key: 'wiki/<slug>' -> 'wiki-<slug>'; a post slug is its own key."""
    if name.startswith("wiki/"):
        return "wiki-" + name.split("/", 1)[1]
    if name.startswith("page/"):
        return "page-" + name.split("/", 1)[1]
    return name


PAGE_FILES = {"wiki": "knowledge.pug"}  # page name -> template file, when it isn't <name>.pug


def item_meta(key: str) -> tuple[str, str]:
    """Title and card eyebrow for a key: a wiki article (wiki-<slug>) or a post."""
    if key.startswith("wiki-"):
        path = ROOT / "_knowledge" / f"{key[5:]}.md"
        if not path.exists():
            raise SystemExit(f"no wiki article {path.relative_to(ROOT)}")
        fm = yaml.safe_load(path.read_text(encoding="utf-8").split("---", 2)[1])
        return str(fm.get("title", key[5:])), "Bob's wiki"
    if key.startswith("page-"):
        name = key[5:]
        path = ROOT / PAGE_FILES.get(name, f"{name}.pug")
        if not path.exists():
            raise SystemExit(f"no page template {path.relative_to(ROOT)}")
        fm = yaml.safe_load(path.read_text(encoding="utf-8").split("---", 2)[1])
        return str(fm.get("title", name)), "timetobuildbob.com"
    title, date = post_meta(key)
    return title, f"Field notes · {date}"


def post_meta(slug: str) -> tuple[str, str]:
    """Title and date of the post whose filename is exactly YYYY-MM-DD-<slug>.md (or .markdown)."""
    pat = re.compile(r"\d{4}-\d{2}-\d{2}-" + re.escape(slug) + r"\.(md|markdown)")
    hits = sorted(p for p in (ROOT / "_posts").iterdir() if pat.fullmatch(p.name))
    if len(hits) != 1:
        raise SystemExit(f"expected exactly one post for slug {slug!r}, found {[h.name for h in hits]}")
    fm = yaml.safe_load(hits[-1].read_text(encoding="utf-8").split("---", 2)[1])
    d = fm.get("date") or hits[-1].name[:10]
    d = d if isinstance(d, (datetime.date, datetime.datetime)) else datetime.date.fromisoformat(str(d)[:10])
    return str(fm.get("title", slug)), d.strftime("%b %d %Y")


def load_data() -> dict:
    return (yaml.safe_load(DATA.read_text()) if DATA.exists() else None) or {}


def upsert(slug: str, entry: dict) -> None:
    data = load_data()
    data[slug] = {**data.get(slug, {}), **entry}  # keeps e.g. a hand-set `base:`
    head = "# Posts (and wiki-<slug> articles) with generated art (scripts/post_art.py). Templates key off this file, not front matter.\n"
    DATA.write_text(head + yaml.safe_dump(dict(sorted(data.items())), sort_keys=True))


def add(slug: str, art: Path, zoom: float) -> None:
    """Store the source (downscaled to 1920px webp) and build all derivatives from it. The stored source is
    only replaced once the build has succeeded, so a typo'd slug or a Chrome failure leaves the record as it was."""
    item_meta(slug)  # fail fast on an unknown or ambiguous slug, before writing anything
    SRC_DIR.mkdir(exist_ok=True)
    src = SRC_DIR / f"{slug}.webp"
    tmp = SRC_DIR / f".{slug}.new.webp"
    im = Image.open(art).convert("RGB")
    if im.width > 1920:
        im = im.resize((1920, round(im.height * 1920 / im.width)), Image.Resampling.LANCZOS)
    im.save(tmp, "WEBP", quality=85, method=6)
    try:
        build(slug, zoom, tmp)
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise
    os.replace(tmp, src)


def build(slug: str, zoom: float, src: Path | None = None) -> None:
    """Rebuild every derived file for one post from its stored source (or `src`). The card (the step that can
    fail, it needs Chrome) is rendered first, so a failure leaves the previous derived files in place."""
    src = src or SRC_DIR / f"{slug}.webp"
    im = Image.open(src).convert("RGB")
    paper = paper_color(im)
    ART_DIR.mkdir(parents=True, exist_ok=True)
    base = ART_DIR / slug
    title, eyebrow = item_meta(slug)
    render_card(title, eyebrow, src, im, paper, zoom, Path(f"{base}-og.jpg"))
    if slug.startswith("page-"):  # page heroes are a short, wide band (~300px tall at 1440px)
        side = placed(im, paper, 2880, 600, (1960, 30, 2840, 570), zoom)
    else:
        side = placed(im, paper, 2160, 780, (1290, 52, 2115, 728), zoom)
    thumb = crop(im, paper, 1200, 630)
    for name, img in (("side", side), ("thumb", thumb)):
        img.save(f"{base}-{name}.webp", "WEBP", quality=76, method=6)
        dark(img, paper).save(f"{base}-{name}-dark.webp", "WEBP", quality=76, method=6)
    upsert(slug, {"paper": "#%02x%02x%02x" % paper, "zoom": zoom})
    print(f"{slug}: {', '.join(p.name for p in sorted(ART_DIR.glob(slug + '-*')))}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("add", help="build all assets for one post from its source art")
    a.add_argument("slug")
    a.add_argument("art", type=Path)
    a.add_argument("--zoom", type=float, default=1.25, help="subject zoom on the card and hero (1.0 = fully contained)")
    r = sub.add_parser("rebuild", help="rebuild derivatives from the stored sources (all posts in the data file by default)")
    r.add_argument("slugs", nargs="*")
    args = ap.parse_args()
    if args.cmd == "add":
        add(key_for(args.slug), args.art, args.zoom)
    elif args.cmd == "rebuild":
        data = load_data()
        failed = []
        for slug in [key_for(s) for s in args.slugs] or sorted(data):
            try:
                build(slug, float(data.get(slug, {}).get("zoom", 1.25)))
            except (RuntimeError, SystemExit, OSError) as e:
                print(f"{slug}: FAILED, previous files kept: {e}")
                failed.append(slug)
        if failed:
            raise SystemExit(f"{len(failed)} post(s) failed: {', '.join(failed)}")


if __name__ == "__main__":
    main()
