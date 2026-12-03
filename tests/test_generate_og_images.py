from __future__ import annotations

import importlib.util
from pathlib import Path

from PIL import Image


MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "generate_og_images.py"
spec = importlib.util.spec_from_file_location("generate_og_images", MODULE_PATH)
assert spec and spec.loader
og = importlib.util.module_from_spec(spec)
spec.loader.exec_module(og)


def test_save_if_changed_preserves_mtime_for_identical_pixels(tmp_path: Path) -> None:
    path = tmp_path / "og.png"
    image = Image.new("RGB", (16, 16), "purple")

    assert og.save_if_changed(image, path) is True
    before = path.stat().st_mtime_ns

    assert og.save_if_changed(image, path) is False
    assert path.stat().st_mtime_ns == before


def test_save_if_changed_writes_when_pixels_change(tmp_path: Path) -> None:
    path = tmp_path / "og.png"
    assert og.save_if_changed(Image.new("RGB", (16, 16), "purple"), path) is True
    before = path.read_bytes()

    assert og.save_if_changed(Image.new("RGB", (16, 16), "orange"), path) is True
    assert path.read_bytes() != before


def test_save_if_changed_force_rewrites_identical_pixels(tmp_path: Path) -> None:
    path = tmp_path / "og.png"
    image = Image.new("RGB", (16, 16), "purple")

    assert og.save_if_changed(image, path) is True
    before = path.stat().st_mtime_ns

    assert og.save_if_changed(image, path, force=True) is True
    assert path.stat().st_mtime_ns >= before


def test_render_sheet_is_light_paper_at_social_card_size() -> None:
    image = og.render_sheet("A title", [("Field note", "2026-12-03"), ("Tag", "agents")])

    assert image.size == (1200, 630)
    assert image.getpixel((4, 4)) == og.PAPER


def test_title_fits_the_drawing_area_even_when_very_long() -> None:
    draw = og.ImageDraw.Draw(Image.new("RGB", (8, 8)))
    area_h = og.TITLE_BOTTOM - og.TITLE_TOP
    for title in ("Short", "word " * 80, "x" * 200):
        font, size, lines = og.auto_title_size(title.strip(), draw, area_h)
        assert 1 <= len(lines) <= 4
        assert len(lines) * size * 1.12 <= area_h
        assert all(og.text_width(draw, line, font) <= og.TITLE_MAX_W for line in lines)


def test_wiki_card_renders_from_frontmatter(tmp_path: Path) -> None:
    article = tmp_path / "some-article.md"
    article.write_text("---\ntitle: Some `code` article\ntags: [a, b]\n---\nBody\n")
    out = tmp_path / "wiki-some-article.png"

    assert og.generate_wiki_og(article, out) is True
    assert og.generate_wiki_og(article, out) is False
