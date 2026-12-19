#!/usr/bin/env python3
"""Download remote images used by the landing page, convert them to responsive
WebP files in /images and rewrite index.html and script.js to use them.

Usage (from the project root):
    pip install requests pillow
    python tools/optimize_images.py
"""
import hashlib
import io
import re
import sys
from pathlib import Path

import requests
from PIL import Image, ImageOps

WIDTHS = (480, 800, 1200)
BASE_WIDTH = 800
QUALITY = 78
SIZES = "(max-width: 400px) 100vw, 400px"
HEADERS = {"User-Agent": "Mozilla/5.0 (image-optimizer)"}

IMG_TAG = re.compile(r'<img\s+src="(https?://[^"]+)"\s+alt="([^"]*)"\s*>')
JS_URL = re.compile(r"'(https?://[^']+)'")


def process(url, images_dir, originals_dir):
    name = "img-" + hashlib.sha1(url.encode()).hexdigest()[:10]
    raw_path = originals_dir / (name + ".src")
    if raw_path.exists():
        raw = raw_path.read_bytes()
    else:
        response = requests.get(url, headers=HEADERS, timeout=30)
        response.raise_for_status()
        raw = response.content
        raw_path.write_bytes(raw)

    image = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    src_w, src_h = image.size
    widths = [w for w in WIDTHS if w <= src_w] or [src_w]
    sizes = {}
    for w in widths:
        h = round(src_h * w / src_w)
        out = images_dir / f"{name}-{w}.webp"
        if not out.exists():
            image.resize((w, h), Image.LANCZOS).save(out, "WEBP", quality=QUALITY, method=6)
        sizes[w] = h
    base = BASE_WIDTH if BASE_WIDTH in sizes else max(sizes)
    return {"name": name, "sizes": sizes, "base": base}


def main(root):
    root = Path(root)
    images_dir = root / "images"
    originals_dir = images_dir / "originals"
    originals_dir.mkdir(parents=True, exist_ok=True)

    html_path = root / "index.html"
    js_path = root / "script.js"
    html = html_path.read_text(encoding="utf-8")
    js = js_path.read_text(encoding="utf-8")

    urls = [m.group(1) for m in IMG_TAG.finditer(html)] + [m.group(1) for m in JS_URL.finditer(js)]
    results = {}
    for url in dict.fromkeys(urls):
        try:
            results[url] = process(url, images_dir, originals_dir)
            print("ok  ", url)
        except Exception as error:
            print("FAIL", url, error)

    def local(url, width=None):
        info = results[url]
        return f"images/{info['name']}-{width or info['base']}.webp"

    def replace_tag(match):
        url, alt = match.group(1), match.group(2)
        if url not in results:
            return match.group(0)
        info = results[url]
        srcset = ", ".join(f"{local(url, w)} {w}w" for w in info["sizes"])
        base = info["base"]
        return (
            f'<img src="{local(url)}" srcset="{srcset}" sizes="{SIZES}" alt="{alt}" '
            f'width="{base}" height="{info["sizes"][base]}" loading="lazy" decoding="async">'
        )

    def replace_js(match):
        url = match.group(1)
        return f"'{local(url)}'" if url in results else match.group(0)

    (root / "index.html.bak").write_text(html, encoding="utf-8")
    (root / "script.js.bak").write_text(js, encoding="utf-8")
    html_path.write_text(IMG_TAG.sub(replace_tag, html), encoding="utf-8")
    js_path.write_text(JS_URL.sub(replace_js, js), encoding="utf-8")
    print(f"Done: {len(results)}/{len(set(urls))} images optimized. Backups: *.bak")


if __name__ == "__main__":
    main(Path(__file__).resolve().parent.parent if len(sys.argv) < 2 else sys.argv[1])
