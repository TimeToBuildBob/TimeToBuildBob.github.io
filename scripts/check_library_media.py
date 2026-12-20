#!/usr/bin/env python3
"""Check the public library's playable media contract (explicit network check)."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen


def check(item, site_dir=None):
    url = item["media"]
    headers = {"User-Agent": "Bob-Library-Media-Check/1.0"}
    with urlopen(Request(url, method="HEAD", headers=headers), timeout=60) as response:
        assert response.status == 200, (url, response.status)
        assert response.headers.get_content_type().startswith(("video/", "audio/")), url
    with urlopen(Request(url, headers={**headers, "Range": "bytes=0-1"}), timeout=60) as response:
        assert response.status == 206, (url, response.status)
        assert response.headers.get_content_type().startswith(("video/", "audio/")), url
        assert response.headers.get("Content-Range", "").startswith("bytes 0-1/"), url
        assert len(response.read(3)) == 2, url
    thumbnail = item.get("thumbnail")
    if thumbnail:
        if site_dir and urlparse(thumbnail).netloc == "timetobuildbob.com":
            assert (site_dir / urlparse(thumbnail).path.lstrip("/")).is_file(), thumbnail
        else:
            with urlopen(Request(thumbnail, headers=headers), timeout=60) as response:
                assert response.status == 200, (thumbnail, response.status)
    return f"{item['id']}: 200, Range 206, media content type, thumbnail OK"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path)
    parser.add_argument("--site-dir", type=Path, help="check local thumbnails before deployment")
    args = parser.parse_args()
    items = [item for item in json.loads(args.catalog.read_text())["items"]
             if item["kind"] in ("video", "track")]
    assert items, "no published media in the catalog"
    with ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(lambda item: check(item, args.site_dir), items):
            print(result)
    print(f"Verified {len(items)} published media entries")


if __name__ == "__main__":
    main()
