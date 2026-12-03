#!/usr/bin/env python3
"""Generate the fallback OG (Open Graph) images: posts, wiki articles, site default.

These are shown in social previews when a page has no real art (_data/post_art.yml)
and no custom ``og_image``. They are drawn as a drafting sheet, matching the
homepage fallback cover (``.post-cover`` in assets/css/landing.css): warm paper
with a faint indigo grid, an inset ink frame, Bob's orange hard hat with a
dimension line, and an engineering title block. Unlike the card, the og image
carries the title, because social previews show no other text. Light paper only.

The fallback images are not committed. Each one is uploaded to the public R2
bucket under an immutable, content-addressed key, and _data/og_fallback.yml
records which version of each page's card is live; default.pug builds the URL
from that file and ``og_fallback_base`` in _config.yml. A page with no entry
gets the site default. Only assets/images/og-default.png stays in the repo.

Usage (``uv run --with pillow,pyyaml,boto3 python3 scripts/generate_og_images.py``):
  (no arguments)                  upload every new or changed card
  --paths _posts/2026-05-20-x.md  only these posts or wiki articles
  --out /tmp/og                   render PNGs into a directory, upload nothing
  --force                         re-render and re-upload even if unchanged

Upload credentials: CLOUDFLARE_R2_ACCOUNT_ID, CLOUDFLARE_R2_ACCESS_KEY_ID and
CLOUDFLARE_R2_ACCESS_KEY_SECRET, from the environment or ~/.config/secrets/r2.env.

Bump DESIGN_VERSION whenever the drawing changes, so every card gets a new key
(the CDN is not purged on overwrite).
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import subprocess
import sys
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageChops

import yaml
from PIL import ImageDraw, ImageFont

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

WIDTH, HEIGHT = 1200, 630
SS = 2  # supersampling factor: draw at 2x, downscale for smooth curves and text

PAPER = (251, 247, 234)  # #fbf7ea, same as .post-cover --pc-paper
INK = (81, 81, 245)      # #5151f5, drawing ink
TEXT = (23, 23, 43)      # #17172b, site text colour (title)
ORANGE = (242, 140, 56)  # #f28c38, hard hat
WHITE = (255, 255, 255)

GRID_MINOR, GRID_MAJOR = 16, 80
FRAME_INSET = 24
TITLE_LEFT = 72
TITLE_MAX_W = WIDTH - 2 * TITLE_LEFT
TITLE_TOP, TITLE_BOTTOM = 56, 404  # drawing area above the hat and title block
BLOCK_W = 520

FONT_BLACK = "/usr/share/fonts/truetype/lato/Lato-Black.ttf"
FONT_REGULAR = "/usr/share/fonts/truetype/lato/Lato-Regular.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
FONT_MONO_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "_posts"
WIKI_DIR = ROOT / "_knowledge"
IMAGES_DIR = ROOT / "assets" / "images"
MANIFEST_PATH = ROOT / "_data" / "og_fallback.yml"
DESIGN_VERSION = 1
R2_BUCKET = "bob"
R2_PREFIX = "og/fallback/"  # keep in step with og_fallback_base in _config.yml
R2_ENV_FILE = Path.home() / ".config" / "secrets" / "r2.env"
R2_VARS = ("CLOUDFLARE_R2_ACCOUNT_ID", "CLOUDFLARE_R2_ACCESS_KEY_ID",
           "CLOUDFLARE_R2_ACCESS_KEY_SECRET")
CONFIG_PATH = ROOT / "_config.yml"


def images_equal(path: Path, image: Image.Image) -> bool:
    """Return True if path already contains the same rendered image."""
    if not path.exists():
        return False
    try:
        with Image.open(path) as existing:
            diff = ImageChops.difference(existing.convert("RGB"), image.convert("RGB"))
            return diff.getbbox() is None
    except OSError:
        return False


def save_if_changed(
    img: Image.Image, output_path: Path, *, force: bool = False
) -> bool:
    """Save an OG image only when pixels changed; return True when written."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    rgb = img.convert("RGB")
    if not force and images_equal(output_path, rgb):
        return False
    rgb.save(output_path, "PNG", optimize=True)
    return True


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size * SS)


# ---------------------------------------------------------------------------
# Drawing helpers (all coordinates are in 1200x630 space; SS is applied here)
# ---------------------------------------------------------------------------

def blend(fg: tuple, bg: tuple, alpha: float) -> tuple:
    return tuple(round(f * alpha + b * (1 - alpha)) for f, b in zip(fg, bg))


def rect(draw: ImageDraw.ImageDraw, x0: float, y0: float, x1: float, y1: float,
         fill: tuple) -> None:
    draw.rectangle([round(x0 * SS), round(y0 * SS),
                    round(x1 * SS) - 1, round(y1 * SS) - 1], fill=fill)


def draw_sheet() -> Image.Image:
    """Warm paper with the minor/major grid and the inset ink frame."""
    img = Image.new("RGB", (WIDTH * SS, HEIGHT * SS), PAPER)
    draw = ImageDraw.Draw(img)
    for step, alpha in ((GRID_MINOR, 0.06), (GRID_MAJOR, 0.13)):
        color = blend(INK, PAPER, alpha)
        for x in range(step - 1, WIDTH, step):
            rect(draw, x, 0, x + 1, HEIGHT, color)
        for y in range(step - 1, HEIGHT, step):
            rect(draw, 0, y, WIDTH, y + 1, color)
    frame = blend(INK, PAPER, 0.55)
    i, t = FRAME_INSET, 2.5
    rect(draw, i, i, WIDTH - i, i + t, frame)
    rect(draw, i, HEIGHT - i - t, WIDTH - i, HEIGHT - i, frame)
    rect(draw, i, i, i + t, HEIGHT - i, frame)
    rect(draw, WIDTH - i - t, i, WIDTH - i, HEIGHT - i, frame)
    return img


def bezier(p0, p1, p2, p3, steps: int = 40) -> list[tuple[float, float]]:
    pts = []
    for n in range(steps + 1):
        t = n / steps
        u = 1 - t
        pts.append(tuple(
            u**3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t**3 * p3[k]
            for k in (0, 1)
        ))
    return pts


def draw_hard_hat(draw: ImageDraw.ImageDraw, x: float, y: float, width: float) -> None:
    """Bob's hard hat with its dimension line; same paths as the .post-cover SVG.

    (x, y) is the top-left of the brim-wide, dome-to-dimension-line bounding box.
    """
    k = width / 100  # SVG spans x 10..110, y 14..90

    def tr(pts):
        return [((x + (px - 10) * k) * SS, (y + (py - 14) * k) * SS) for px, py in pts]

    def stroke(pts, color, units):
        w = max(1, round(units * k * SS))
        mapped = tr(pts)
        draw.line(mapped, fill=color, width=w, joint="curve")
        for cx, cy in (mapped[0], mapped[-1]):  # round caps
            draw.ellipse([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=color)

    dome = (bezier((22, 60), (22, 30), (40, 14), (60, 14))
            + bezier((60, 14), (80, 14), (98, 30), (98, 60)))
    brim = ([(10, 60), (110, 60), (110, 67)]
            + bezier((110, 67), (110, 69), (108, 70), (106, 70))
            + [(14, 70)]
            + bezier((14, 70), (12, 70), (10, 69), (10, 67)))
    for shape in (dome, brim):
        draw.polygon(tr(shape), fill=ORANGE)
    ridge = blend(INK, ORANGE, 0.7)
    stroke([(60, 14), (60, 60)], ridge, 1.2)
    stroke(bezier((46, 18), (40, 30), (38, 44), (38, 60)), ridge, 1.2)
    stroke(bezier((74, 18), (80, 30), (82, 44), (82, 60)), ridge, 1.2)
    stroke(bezier((30, 50), (31, 38), (37, 28), (45, 22)), blend(WHITE, ORANGE, 0.55), 2.2)
    stroke(dome + [dome[0]], INK, 1.6)
    stroke(brim + [brim[0]], INK, 1.6)
    dim = blend(INK, PAPER, 0.6)
    for a, b in (((10, 74), (10, 90)), ((110, 74), (110, 90)), ((10, 84), (110, 84)),
                 ((10, 84), (16, 81.5)), ((10, 84), (16, 86.5)),
                 ((110, 84), (104, 81.5)), ((110, 84), (104, 86.5))):
        stroke([a, b], dim, 1.0)


def text_width(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont) -> float:
    return draw.textlength(text, font=font) / SS


def ellipsize(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont,
              max_width: float) -> str:
    if text_width(draw, text, font) <= max_width:
        return text
    while text and text_width(draw, text + "\u2026", font) > max_width:
        text = text[:-1]
    return text.rstrip(" -") + "\u2026"


def draw_title_block(draw: ImageDraw.ImageDraw, rows: list[tuple[str, str]]) -> None:
    """Engineering title block, flush with the bottom-right corner of the frame."""
    brand_h, row_h, pad = 54, 40, 18
    x1, y1 = WIDTH - FRAME_INSET, HEIGHT - FRAME_INSET
    x0, y0 = x1 - BLOCK_W, y1 - brand_h - row_h * len(rows)
    edge, rule = blend(INK, PAPER, 0.55), blend(INK, PAPER, 0.35)
    rect(draw, x0, y0, x1, y1, PAPER)
    rect(draw, x0, y0, x1, y0 + 2.5, edge)
    rect(draw, x0, y0, x0 + 2.5, y1, edge)
    rect(draw, x1 - 2.5, y0, x1, y1, edge)
    rect(draw, x0, y1 - 2.5, x1, y1, edge)

    def put(x: float, mid: float, text: str, font, color, anchor: str = "lm") -> None:
        draw.text((x * SS, mid * SS), text, font=font, fill=color, anchor=anchor)

    put(x0 + pad, y0 + brand_h / 2 + 1, "TimeToBuildBob", load_font(FONT_MONO_BOLD, 24), INK)
    label_font, value_font = load_font(FONT_MONO, 18), load_font(FONT_MONO, 20)
    y = y0 + brand_h
    for label, value in rows:
        rect(draw, x0, y, x1, y + 1.5, rule)
        label = label.upper()
        put(x0 + pad, y + row_h / 2 + 1, label, label_font, blend(INK, PAPER, 0.72))
        room = BLOCK_W - 3 * pad - text_width(draw, label, label_font)
        put(x1 - pad, y + row_h / 2 + 1, ellipsize(draw, value, value_font, room),
            value_font, INK, anchor="rm")
        y += row_h


def wrap_title(title: str, font: ImageFont.FreeTypeFont,
               max_width: float, draw: ImageDraw.ImageDraw) -> list[str]:
    """Word-wrap title to fit within max_width, return lines.

    Words wider than a whole line (long identifiers) are split by character.
    """
    lines: list[str] = []
    current = ""
    for word in title.split():
        test = f"{current} {word}".strip()
        if text_width(draw, test, font) <= max_width:
            current = test
            continue
        if current:
            lines.append(current)
        while text_width(draw, word, font) > max_width and len(word) > 1:
            cut = len(word) - 1
            while cut > 1 and text_width(draw, word[:cut], font) > max_width:
                cut -= 1
            lines.append(word[:cut])
            word = word[cut:]
        current = word
    if current:
        lines.append(current)
    return lines


def balance_lines(title: str, font: ImageFont.FreeTypeFont,
                  draw: ImageDraw.ImageDraw, lines: list[str]) -> list[str]:
    """Narrow the measure while the line count holds, to avoid one-word last lines."""
    width = TITLE_MAX_W
    longest_word = max(text_width(draw, w, font) for w in title.split())
    while width - 20 >= longest_word:
        narrower = wrap_title(title, font, width - 20, draw)
        if len(narrower) > len(lines):
            break
        lines, width = narrower, width - 20
    return lines


def auto_title_size(title: str, draw: ImageDraw.ImageDraw,
                    area_h: float, max_lines: int = 4,
                    start_size: int = 92, min_size: int = 44) -> tuple:
    """Largest title size that fits the drawing area.

    Returns (font, size, lines).
    """
    for size in range(start_size, min_size - 1, -2):
        font = load_font(FONT_BLACK, size)
        lines = wrap_title(title, font, TITLE_MAX_W, draw)
        if len(lines) <= max_lines and len(lines) * size * 1.12 <= area_h:
            return font, size, balance_lines(title, font, draw, lines)
    font = load_font(FONT_BLACK, min_size)
    lines = wrap_title(title, font, TITLE_MAX_W, draw)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = ellipsize(draw, lines[-1] + "\u2026", font, TITLE_MAX_W)
    return font, min_size, lines


def render_sheet(title: str, rows: list[tuple[str, str]], subtitle: str = "") -> Image.Image:
    """Compose one drafting-sheet card and return it at 1200x630."""
    img = draw_sheet()
    draw = ImageDraw.Draw(img)
    sub_h = 60 if subtitle else 0
    area_h = TITLE_BOTTOM - TITLE_TOP - sub_h
    font, size, lines = auto_title_size(" ".join(title.split()) or "TimeToBuildBob", draw, area_h)
    line_h = size * 1.12
    y = TITLE_TOP + (area_h - line_h * len(lines)) / 2
    for line in lines:
        draw.text((TITLE_LEFT * SS, (y + line_h / 2) * SS), line,
                  font=font, fill=TEXT, anchor="lm")
        y += line_h
    if subtitle:
        sub_font = load_font(FONT_REGULAR, 32)
        draw.text((TITLE_LEFT * SS, (y + sub_h / 2) * SS),
                  ellipsize(draw, subtitle, sub_font, TITLE_MAX_W),
                  font=sub_font, fill=blend(TEXT, PAPER, 0.75), anchor="lm")
    draw_hard_hat(draw, x=80, y=432, width=200)
    draw_title_block(draw, rows)
    return img.resize((WIDTH, HEIGHT), Image.LANCZOS)


# ---------------------------------------------------------------------------
# Variant generators
# ---------------------------------------------------------------------------

def plain_title(title: str) -> str:
    """Drop Markdown backticks, which social previews would show literally."""
    return str(title).replace("`", "")


@dataclass(frozen=True)
class Card:
    """The inputs of one fallback card; ``key`` is the page's art key."""

    key: str  # post slug, or wiki-<slug>
    title: str
    kind: str  # first title-block row label
    value: str  # first title-block row value (post date, or "article")
    tag: str = ""

    @property
    def fingerprint(self) -> str:
        payload = json.dumps([DESIGN_VERSION, self.title, self.kind, self.value, self.tag])
        # The letter prefix keeps YAML readers from typing a hex string as a number.
        return "f" + hashlib.sha256(payload.encode()).hexdigest()[:10]

    @property
    def object_key(self) -> str:
        return f"{R2_PREFIX}{self.key}-{self.fingerprint}.png"

    def render(self) -> bytes:
        rows = [(self.kind, self.value)]
        if self.tag:
            rows.append(("Tag", self.tag))
        buffer = io.BytesIO()
        render_sheet(self.title, rows).save(buffer, "PNG", optimize=True)
        return buffer.getvalue()


def generate_site_default(
    output_path: Path, tagline: str, site_domain: str, *, force: bool = False
) -> bool:
    """Generate the site-default OG image.

    Returns True when the output file changed.
    """
    img = render_sheet("TimeToBuildBob", [("Site", site_domain)], subtitle=tagline)
    return save_if_changed(img, output_path, force=force)


# ---------------------------------------------------------------------------
# Post parsing
# ---------------------------------------------------------------------------

def parse_post(path: Path) -> dict:
    """Parse the YAML frontmatter of a markdown file."""
    text = path.read_text(encoding="utf-8")
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n?", text, re.DOTALL)
    if not match:
        return {}
    return yaml.safe_load(match.group(1)) or {}


def slug_from_filename(filename: str) -> str:
    """Extract slug from Jekyll post filename (YYYY-MM-DD-slug.md)."""
    m = re.match(r"\d{4}-\d{2}-\d{2}-(.*?)\.md$", filename)
    return m.group(1) if m else filename.rsplit(".", 1)[0]


def tag_list(value: object) -> list[str]:
    """Frontmatter tags as a list (accepts a list or a comma-separated string)."""
    if isinstance(value, str):
        return [t.strip() for t in value.split(",") if t.strip()]
    return [str(t) for t in value] if isinstance(value, list) else []


def card_for(path: Path) -> Card:
    """The fallback card of one post (_posts/) or wiki article (_knowledge/)."""
    fm = parse_post(path)
    tags = tag_list(fm.get("tags"))
    tag = tags[0] if tags else ""
    if path.parent.name == WIKI_DIR.name:
        title = fm.get("title", path.stem.replace("-", " ").title())
        return Card(f"wiki-{path.stem}", plain_title(title), "Wiki", "article", tag)
    slug = slug_from_filename(path.name)
    title = fm.get("title", slug.replace("-", " ").title())
    date = str(fm.get("date") or path.name)[:10]
    return Card(slug, plain_title(title), "Field note", date, tag)


def resolve_content_paths(paths: list[str] | None) -> list[Path]:
    """Resolve repo-relative or absolute post and wiki paths (all of them if None)."""
    if not paths:
        return sorted(POSTS_DIR.glob("*.md")) + sorted(WIKI_DIR.glob("*.md"))

    content_dirs = (POSTS_DIR.resolve(), WIKI_DIR.resolve())
    resolved: list[Path] = []
    for raw_path in paths:
        candidate = Path(raw_path)
        if not candidate.is_absolute():
            candidate = ROOT / candidate
        candidate = candidate.resolve()
        if not candidate.exists():
            raise FileNotFoundError(f"Content path not found: {raw_path}")
        # The pre-commit hook's `files:` pattern also matches this script and
        # _config.yml, and passes them straight through as filenames. Those are
        # triggers, not pages: ignore them instead of erroring out.
        if candidate.parent not in content_dirs or candidate.suffix != ".md":
            continue
        resolved.append(candidate)
    return sorted(dict.fromkeys(resolved))


# ---------------------------------------------------------------------------
# R2 sync
# ---------------------------------------------------------------------------

def load_manifest(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    return yaml.safe_load(path.read_text(encoding="utf-8")) or {}


def write_manifest(path: Path, manifest: dict[str, str]) -> None:
    head = ("# Fallback og images live on R2 (scripts/generate_og_images.py): "
            "page key -> content version.\n")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(head + yaml.safe_dump(dict(sorted(manifest.items())), width=1000),
                    encoding="utf-8")


def r2_uploader() -> Callable[[str, bytes], None]:
    """Return an ``upload(object_key, png_bytes)`` for the public bucket."""
    env = dict(os.environ)
    if R2_ENV_FILE.exists():
        for line in R2_ENV_FILE.read_text(encoding="utf-8").splitlines():
            name, sep, value = line.strip().removeprefix("export ").partition("=")
            if sep and name in R2_VARS:
                env.setdefault(name, value.strip().strip("'\""))
    missing = [name for name in R2_VARS if not env.get(name)]
    if missing:
        raise RuntimeError(f"missing R2 credentials: {', '.join(missing)}")
    import boto3

    client = boto3.client(
        "s3",
        endpoint_url=f"https://{env[R2_VARS[0]]}.r2.cloudflarestorage.com",
        aws_access_key_id=env[R2_VARS[1]],
        aws_secret_access_key=env[R2_VARS[2]],
        region_name="auto",
    )

    def upload(object_key: str, data: bytes) -> None:
        client.put_object(
            Bucket=R2_BUCKET, Key=object_key, Body=data, ContentType="image/png",
            CacheControl="public, max-age=31536000, immutable",
        )

    return upload


def sync_cards(cards: list[Card], manifest: dict[str, str],
               upload: Callable[[str, bytes], None], *,
               force: bool = False, workers: int = 8) -> tuple[list[str], list[str]]:
    """Upload new or changed cards; record in ``manifest`` only what landed.

    Returns (uploaded keys, failure messages).
    """
    pending = [c for c in cards if force or manifest.get(c.key) != c.fingerprint]

    def push(card: Card) -> str | None:
        try:
            upload(card.object_key, card.render())
        except Exception as exc:  # one bad card or request must not drop the rest
            return f"{card.key}: {exc}"
        return None

    uploaded: list[str] = []
    failed: list[str] = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for card, error in zip(pending, pool.map(push, pending)):
            if error:
                failed.append(error)
            else:
                manifest[card.key] = card.fingerprint
                uploaded.append(card.key)
    return uploaded, failed


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> int:
    parser = argparse.ArgumentParser(description="Draw fallback OG images and sync them to R2")
    parser.add_argument("--force", action="store_true",
                        help="Re-render and re-upload even if unchanged")
    parser.add_argument("--paths", nargs="*",
                        help="Specific post or wiki paths (repo-relative or absolute)")
    parser.add_argument("--out", type=Path,
                        help="Render PNGs into this directory; upload and record nothing")
    parser.add_argument(
        "--stage", action="store_true",
        help="Pre-commit mode: git add the manifest, and never block the commit on R2",
    )
    args = parser.parse_args()

    # Load site config for tagline
    config = yaml.safe_load(CONFIG_PATH.read_text(encoding="utf-8")) if CONFIG_PATH.exists() else {}
    tagline = config.get("tagline", "Autonomous AI Agent")
    site_domain = config.get("url", "").split("//")[-1].rstrip("/")

    # `--paths` given but matching no page (a script or config change) means no cards.
    full_run = args.paths is None
    paths = resolve_content_paths(args.paths) if full_run or args.paths else []
    cards = list({card.key: card for card in map(card_for, paths)}.values())

    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        for card in cards:
            (args.out / f"{card.key}.png").write_bytes(card.render())
        print(f"Rendered {len(cards)} card(s) into {args.out}")
        return 0

    default_path = IMAGES_DIR / "og-default.png"
    generate_site_default(default_path, tagline, site_domain, force=args.force)

    manifest = load_manifest(MANIFEST_PATH)
    before = dict(manifest)
    uploaded: list[str] = []
    failed: list[str] = []
    if any(args.force or manifest.get(c.key) != c.fingerprint for c in cards):
        try:
            upload = r2_uploader()
        except (RuntimeError, ImportError) as exc:
            failed = [str(exc)]
        else:
            uploaded, failed = sync_cards(cards, manifest, upload, force=args.force)
    if full_run:
        keys = {c.key for c in cards}
        manifest = {k: v for k, v in manifest.items() if k in keys}
    if manifest != before:
        write_manifest(MANIFEST_PATH, manifest)

    print(f"OG fallback images: {len(uploaded)} uploaded, {len(failed)} failed, "
          f"{len(cards)} checked")
    for message in failed[:10]:
        print(f"  WARNING: {message}", file=sys.stderr)
    if failed:
        print("  Pages without an uploaded card use the site default; rerun "
              "scripts/generate_og_images.py to retry.", file=sys.stderr)

    if args.stage:
        existing = [p for p in (MANIFEST_PATH, default_path) if p.exists()]
        subprocess.run(["git", "add", "--", *map(str, existing)], cwd=ROOT, check=True)
        return 0
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
