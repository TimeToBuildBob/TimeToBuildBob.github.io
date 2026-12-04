from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest
from PIL import Image, ImageFont


MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "generate_og_images.py"
spec = importlib.util.spec_from_file_location("generate_og_images", MODULE_PATH)
assert spec and spec.loader
og = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = og  # dataclasses look their module up
spec.loader.exec_module(og)


@pytest.fixture(autouse=True)
def portable_render_font(monkeypatch: pytest.MonkeyPatch) -> None:
    # Exercise real text measurement and PNG drawing without Debian font packages.
    # Production keeps Lato/DejaVu so content-addressed cards retain their design.
    monkeypatch.setattr(
        og, "load_font", lambda path, size: ImageFont.load_default(size=size * og.SS)
    )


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


def test_render_tests_do_not_require_system_fonts(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("FONT_BLACK", "FONT_REGULAR", "FONT_MONO", "FONT_MONO_BOLD"):
        monkeypatch.setattr(og, name, "/missing-fonts/not-installed.ttf")

    image = og.render_sheet("Portable title", [("Wiki", "article")], subtitle="Subtitle")

    assert image.size == (1200, 630)
    assert image.getpixel((4, 4)) == og.PAPER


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


def test_wiki_card_comes_from_frontmatter(tmp_path: Path) -> None:
    article = tmp_path / "_knowledge" / "some-article.md"
    article.parent.mkdir()
    article.write_text("---\ntitle: Some `code` article\ntags: [a, b]\n---\nBody\n")

    card = og.card_for(article)

    assert card == og.Card("wiki-some-article", "Some code article", "Wiki", "article", "a")
    assert card.render().startswith(b"\x89PNG")


def test_sync_uploads_only_new_or_changed_cards() -> None:
    sent: list[str] = []
    old = og.Card("a", "Title", "Field note", "2026-12-03")
    manifest: dict[str, str] = {}

    assert og.sync_cards([old], manifest, lambda key, data: sent.append(key)) == (["a"], [])
    assert og.sync_cards([old], manifest, lambda key, data: sent.append(key)) == ([], [])

    new = og.Card("a", "New title", "Field note", "2026-12-03")
    og.sync_cards([new], manifest, lambda key, data: sent.append(key))

    assert sent == [old.object_key, new.object_key]
    assert old.object_key != new.object_key
    assert manifest == {"a": new.fingerprint}


def test_sync_does_not_record_a_failed_upload() -> None:
    def broken(key: str, data: bytes) -> None:
        raise OSError("offline")

    manifest: dict[str, str] = {}
    uploaded, failed = og.sync_cards(
        [og.Card("a", "Title", "Field note", "2026-12-03")], manifest, broken)

    assert uploaded == [] and "offline" in failed[0]
    assert manifest == {}


def test_manifest_round_trips(tmp_path: Path) -> None:
    path = tmp_path / "og_fallback.yml"
    og.write_manifest(path, {"b": "f1e1000000", "a": "f0000000000"})

    assert og.load_manifest(path) == {"a": "f0000000000", "b": "f1e1000000"}
