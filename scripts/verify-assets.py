#!/usr/bin/env python3
"""QA + preview pipeline for the pharmacy record assets.

Reads the canonical URL from src/data.mjs (no Node needed at check time).
Run: npm run verify:assets
  1. Converts the poster page screenshots into WebP previews.
  2. Decodes the QR from every place it ships: QR PNG + SVG, both poster pages
     (via their rendered screenshots), both WebP previews, and the 150-dpi
     raster of both prebuilt PDFs.
  3. Checks each PDF is exactly one A4 page.
Exits non-zero on any mismatch.
"""
from __future__ import annotations

import io
import re
import sys
from pathlib import Path

import pymupdf
import zxingcpp
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
# Read the canonical URL from the single source of truth so this check can
# never drift from the generated pages, QR and posters.
_match = re.search(r"export const SITE_URL = '([^']+)'", (ROOT / "src" / "data.mjs").read_text(encoding="utf-8"))
if not _match:
    raise SystemExit("SITE_URL not found in src/data.mjs")
SITE_URL = _match.group(1)
IMG = ROOT / "assets" / "img"
DOWNLOADS = ROOT / "assets" / "downloads"
A4_PT = (595.28, 841.89)


def decode_image(image: Image.Image) -> list[str]:
    results = zxingcpp.read_barcodes(image.convert("RGB"))
    return [r.text for r in results if r.format == zxingcpp.BarcodeFormat.QRCode]


def check_qr(label: str, found: list[str]) -> None:
    if SITE_URL not in found:
        raise SystemExit(f"FAIL {label}: QR did not decode to {SITE_URL!r}; got {found!r}")
    print(f"  ok  {label}: {SITE_URL}")


def render_pdf(path: Path, dpi: int = 150) -> tuple[pymupdf.Document, list[Image.Image]]:
    doc = pymupdf.open(path)
    images = []
    for page in doc:
        pix = page.get_pixmap(dpi=dpi, alpha=False)
        images.append(Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB"))
    return doc, images


def main() -> int:
    # 1. Previews: poster page screenshot -> WebP at 840 × 1188.
    for lang in ("en", "hi"):
        png = IMG / f"poster-preview-{lang}.png"
        webp = IMG / f"poster-preview-{lang}.webp"
        if not png.exists():
            raise SystemExit(f"FAIL missing {png}; run `npm run build:posters` first")
        with Image.open(png) as source:
            page_img = source.convert("RGB")
            preview = page_img.resize((840, 1188), Image.LANCZOS)
            preview.save(webp, "WEBP", quality=86, method=6)
        print(f"  ok  wrote {webp.relative_to(ROOT)} ({webp.stat().st_size // 1024} KB)")

    # 2. QR asset: PNG and rasterised SVG.
    with Image.open(IMG / "qr-pharmacy.png") as qr_png:
        check_qr("QR asset PNG", decode_image(qr_png))

    svg_doc = pymupdf.open(IMG / "qr-pharmacy.svg")
    svg_page = svg_doc[0]
    svg_pix = svg_page.get_pixmap(dpi=300, alpha=False)
    svg_img = Image.open(io.BytesIO(svg_pix.tobytes("png"))).convert("RGB")
    check_qr("QR asset SVG (rasterised)", decode_image(svg_img))

    # 3. Poster pages, rendered page screenshots and WebP previews.
    #    The PNG screenshots exist until this script removes them.
    for lang in ("en", "hi"):
        with Image.open(IMG / f"poster-preview-{lang}.png") as page_img:
            check_qr(f"poster page ({lang}) render", decode_image(page_img))
        with Image.open(IMG / f"poster-preview-{lang}.webp") as webp_img:
            check_qr(f"poster preview WebP ({lang})", decode_image(webp_img))

    # 4. PDFs: one A4 page and a decodable QR at 150 dpi.
    pdfs = {
        "en": DOWNLOADS / "awadh-counter-poster-a4.pdf",
        "hi": DOWNLOADS / "awadh-counter-poster-hi-a4.pdf",
    }
    for lang, path in pdfs.items():
        doc, images = render_pdf(path, dpi=150)
        if len(doc) != 1:
            raise SystemExit(f"FAIL {path.name}: expected 1 page, got {len(doc)}")
        rect = doc[0].rect
        if abs(rect.width - A4_PT[0]) > 2 or abs(rect.height - A4_PT[1]) > 2:
            raise SystemExit(
                f"FAIL {path.name}: page is {rect.width:.2f}×{rect.height:.2f} pt, expected A4 {A4_PT}"
            )
        print(f"  ok  {path.name}: 1 page, {rect.width:.1f}×{rect.height:.1f} pt")
        check_qr(f"PDF ({lang}) 150-dpi render", decode_image(images[0]))
        doc.close()

    # 5. Remove the intermediate PNG screenshots so only WebP ships.
    for lang in ("en", "hi"):
        (IMG / f"poster-preview-{lang}.png").unlink(missing_ok=True)

    print("All asset checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
