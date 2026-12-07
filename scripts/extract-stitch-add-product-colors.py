import json
import re
from pathlib import Path

PATH = Path(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d86f99bb-dfd4-4037-bc3c-d08e22b3a7a7.txt"
)
html = json.loads(PATH.read_text(encoding="utf-8", errors="replace"))["html"]

# Extract script sections mentioning color
scripts = re.findall(r"<script[\s\S]*?</script>", html, flags=re.I)
print("scripts", len(scripts))
for i, s in enumerate(scripts):
    clean = re.sub(r"data:[^\"')\s]{40,}", "data:omitted", s)
    if "color" in clean.lower() or "QUICK" in clean or "swatch" in clean.lower():
        print(f"\n==== script {i} len {len(clean)} ====")
        print(clean[:15000])

# Also grab rest of color sheet HTML
idx = html.find("color-sheet-modal")
if idx >= 0:
    chunk = html[idx : idx + 8000]
    chunk = re.sub(r"data:[^\"]{40,}", "data:omitted", chunk)
    print("\n==== color sheet ====")
    print(chunk)
