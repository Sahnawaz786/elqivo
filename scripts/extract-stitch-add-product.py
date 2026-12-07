import json
import re
from pathlib import Path

PATH = Path(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d86f99bb-dfd4-4037-bc3c-d08e22b3a7a7.txt"
)
OUT = Path(r"c:\dev\ELQIVO\.tmp\stitch-add-product-clean.html")


def load_html(path: Path) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    data = json.loads(raw)
    return data["html"]


html = load_html(PATH)
clean = re.sub(r'(src|href)="data:[^"]+"', r'\1="data:omitted"', html)
clean = re.sub(r"url\(data:[^)]+\)", "url(data:omitted)", clean)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(clean, encoding="utf-8")
print("wrote", OUT, "chars", len(clean), "raw", len(html))

print("\n== CSS vars ==")
vars_found = re.findall(r"--[\w-]+:\s*[^;]+;", html)
seen = []
for v in vars_found:
    if v not in seen:
        seen.append(v)
for v in seen[:80]:
    print(" ", v[:180])

print("\n== visible text-ish ==")
for needle in [
    "Add product",
    "Add Product",
    "Product name",
    "Photos",
    "Camera",
    "Gallery",
    "Publish",
    "Cover",
    "Category",
    "Description",
    "Availability",
    "Take photo",
    "Upload",
    "Remove",
    "Back",
    "Rahul Textile",
    "Silk",
    "Cotton",
    "color",
    "Color",
]:
    print(needle, html.find(needle))

# Dump main body structure without style/script blobs
body = re.search(r"<body[\s\S]*</body>", clean, re.I)
if body:
    body_html = body.group(0)
    body_html = re.sub(r"<style[\s\S]*?</style>", "<style>...</style>", body_html, flags=re.I)
    body_html = re.sub(r"<script[\s\S]*?</script>", "", body_html, flags=re.I)
    print("\n== body outline ==")
    print(body_html[:12000])
