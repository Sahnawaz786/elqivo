"""Extract Silk Mark logo, security strip, and reference QR from the warm reconstruction."""
from pathlib import Path

from PIL import Image

src = Path(r"C:\Users\asus\Downloads\silk-mark-reconstruction-preview-warm.png")
out = Path(r"c:\dev\ELQIVO\assets\images\silk-mark")
public = Path(r"c:\dev\ELQIVO\public")
out.mkdir(parents=True, exist_ok=True)
public.mkdir(parents=True, exist_ok=True)

im = Image.open(src).convert("RGBA")
w, h = im.size

# Emblem only — stop clearly above the burgundy plaque.
logo = im.crop((int(w * 0.165), int(h * 0.058), int(w * 0.835), int(h * 0.250)))

# Knock out warm paper background so multiply/blend is clean.
pixels = logo.load()
lw, lh = logo.size
for y in range(lh):
    for x in range(lw):
        r, g, b, a = pixels[x, y]
        # Cream/ivory paper pixels → transparent
        if r > 210 and g > 210 and b > 200 and abs(r - g) < 25 and abs(g - b) < 30:
            pixels[x, y] = (r, g, b, 0)

# Security strip band with five original symbols.
strip = im.crop((int(w * 0.065), int(h * 0.434), int(w * 0.935), int(h * 0.578)))

# Reference QR crop (square) — layout/sizing reference only.
qr_left = int(w * 0.145)
qr_top = int(h * 0.705)
qr_size = int(w * 0.58)
qr = im.crop((qr_left, qr_top, qr_left + qr_size, qr_top + qr_size))

assets = {
    "silk-mark-logo.png": logo,
    "silk-security-strip.png": strip,
    "silk-mark-qr.png": qr,
}

for name, image in assets.items():
    image.save(out / name, "PNG")
    image.save(public / name, "PNG")
    print(name, image.size)
