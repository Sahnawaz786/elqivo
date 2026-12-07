"""Build PDF template from the upright Silk Mark SVG (QR left, serial right)."""
from __future__ import annotations

import base64
import json
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

svg_path = Path(r"C:\Users\asus\Downloads\silk_mark_label_cropped_upright.svg")
png_fallback = Path(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\assets\silk_mark_label_cropped_upright-00793ee7-d998-4a2e-9d64-0e644aeb55bb.png"
)
out_dir = Path(r"c:\dev\ELQIVO\assets\images\silk-mark")
public = Path(r"c:\dev\ELQIVO\public")
out_dir.mkdir(parents=True, exist_ok=True)
public.mkdir(parents=True, exist_ok=True)

if svg_path.exists():
    text = svg_path.read_text(encoding="utf-8", errors="replace")
    marker = "data:image/png;base64,"
    start = text.find(marker)
    if start < 0:
        raise SystemExit("No embedded PNG in upright SVG")
    start += len(marker)
    end = text.find('"', start)
    im = Image.open(BytesIO(base64.b64decode(text[start:end]))).convert("RGBA")
    print("source svg", im.size)
else:
    im = Image.open(png_fallback).convert("RGBA")
    print("source png fallback", im.size)

# Copy upright SVG into project for reference.
if svg_path.exists():
    (out_dir / "silk_mark_label_cropped_upright.svg").write_bytes(svg_path.read_bytes())

w, h = im.size
gray = np.array(im.convert("L"))

# Detect QR as the high-contrast square in the lower half (QR is on the LEFT).
best = None
band_top = int(h * 0.66)
band = gray[band_top:, :]
for win_frac in (0.40, 0.44, 0.48, 0.52):
    win = int(w * win_frac)
    for x in range(0, max(1, w - win), 3):
        patch = band[:, x : x + win]
        # Prefer roughly square patches with high std near left-center.
        score = float(patch.std()) - abs(x / w - 0.18) * 8
        if best is None or score > best[0]:
            best = (score, x, x + win, win_frac)

qr_left, qr_right = best[1], best[2]
qr_width = qr_right - qr_left
# Estimate QR vertical span from contrast in that column range.
col = gray[band_top:, qr_left:qr_right]
row_std = col.std(axis=1)
active = np.where(row_std > row_std.max() * 0.35)[0]
qr_top = band_top + int(active[0])
qr_bottom = band_top + int(active[-1])
print(
    "detected QR box",
    {
        "left%": round(qr_left / w, 4),
        "right%": round(qr_right / w, 4),
        "top%": round(qr_top / h, 4),
        "bottom%": round(qr_bottom / h, 4),
        "width%": round(qr_width / w, 4),
    },
)

# Paper fill from quiet zone above verification.
samples = [
    im.getpixel((w // 2, int(h * 0.02))),
    im.getpixel((int(w * 0.12), int(h * 0.62))),
    im.getpixel((int(w * 0.88), int(h * 0.62))),
]
paper = max(samples, key=lambda p: p[0] + p[1] + p[2])
paper = (paper[0], paper[1], paper[2], 255)

# Cover QR + serial band (serial sits to the right of QR).
cover = (
    max(0, int(w * 0.08)),
    max(0, int(h * 0.67)),
    min(w, int(w * 0.96)),
    min(h, int(h * 0.99)),
)
template = im.copy()
ImageDraw.Draw(template).rectangle(cover, fill=paper)

im.save(out_dir / "silk-mark-label-full.png", "PNG", optimize=True)
template.save(out_dir / "silk-mark-label-template.png", "PNG", optimize=True)
im.save(public / "silk-mark-label-full.png", "PNG", optimize=True)
template.save(public / "silk-mark-label-template.png", "PNG", optimize=True)

pdf = template.convert("RGB").resize((700, int(700 * h / w)), Image.Resampling.LANCZOS)
pdf_path = out_dir / "silk-mark-label-template-pdf.jpg"
pdf.save(pdf_path, "JPEG", quality=92, optimize=True)
pdf.save(public / "silk-mark-label-template-pdf.jpg", "JPEG", quality=92, optimize=True)

# Overlay slots matching upright SVG: QR left, serial right.
qr_left_pct = max(0.10, qr_left / w - 0.01)
qr_width_pct = min(0.55, qr_width / w + 0.02)
qr_top_pct = max(0.68, qr_top / h - 0.01)
serial_left_pct = qr_left_pct + qr_width_pct + 0.01

meta = {
    "width": w,
    "height": h,
    "aspect": f"{w}/{h}",
    "pagePoints": {
        "width": round(1250 * w / h, 2),
        "height": 1250,
    },
    "qr": {
        "top": f"{qr_top_pct * 100:.2f}%",
        "left": f"{qr_left_pct * 100:.2f}%",
        "width": f"{qr_width_pct * 100:.2f}%",
    },
    "serial": {
        "top": f"{qr_top_pct * 100:.2f}%",
        "left": f"{serial_left_pct * 100:.2f}%",
        "width": "18%",
        "height": f"{(qr_bottom - qr_top) / h * 100 + 2:.2f}%",
    },
}
(out_dir / "layout-meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
print("meta", json.dumps(meta, indent=2))
print("pdf bytes", pdf_path.stat().st_size)
