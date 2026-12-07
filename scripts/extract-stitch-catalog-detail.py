import json
import re
from pathlib import Path

PATH = Path(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d6df63c7-2ef0-451e-8796-bcead3d17a0c.txt"
)


def load_html(path: Path) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    data = json.loads(raw)
    return data["html"]


html = load_html(PATH)

# Save a cleaned HTML without huge base64 for local inspection
clean = re.sub(
    r"(src|href)=\"data:[^\"]+\"",
    r'\1="data:omitted"',
    html,
)
# Also shorten style blocks that include @font-face base64
clean = re.sub(
    r"url\(data:[^)]+\)",
    "url(data:omitted)",
    clean,
)
out = Path(r"c:\dev\ELQIVO\.tmp\stitch-catalog-clean.html")
out.write_text(clean, encoding="utf-8")
print("wrote", out, "chars", len(clean))

# Extract CSS variables / tokens
for pat in [
    r"--[\w-]+:\s*[^;]+;",
    r"font-family:[^;]+;",
]:
    found = re.findall(pat, html)[:40]
    print("pattern", pat, "count", len(re.findall(pat, html)))
    for f in found[:25]:
        print(" ", f[:160])

# Find sections around key labels
needles = [
    "Select all",
    "Listed items",
    "Search products",
    "Download PDF",
    "Catalog PDF ready",
    "No matching products",
    "PDF downloaded",
    "view_list",
    "done_all",
    "SILK MARK INDIA",
]
for needle in needles:
    idx = html.find(needle)
    print("\n====", needle, "idx", idx, "====")
    if idx < 0:
        continue
    start = max(0, idx - 500)
    end = min(len(html), idx + 700)
    snippet = html[start:end]
    snippet = re.sub(r"data:[^\"]{40,}", "data:omitted", snippet)
    print(snippet)
