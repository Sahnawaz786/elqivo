from pathlib import Path
import json
import re

FILES = [
    (
        r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\f37011d6-8e3f-4d52-8a26-222e1232c7d1.txt",
        "Catalog",
    ),
    (
        r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d6abbac8-d5ad-4117-80b2-74196035e550.txt",
        "Catalog Prototype",
    ),
    (
        r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\7107e419-a489-4505-884b-7cb5d5cd7e3c.txt",
        "Catalog List View",
    ),
    (
        r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\9dd9e8cc-fe62-4855-89c8-9cb2d783adc6.txt",
        "Project thumbnail",
    ),
]


def summarize(path: str, label: str) -> None:
    raw = Path(path).read_text(encoding="utf-8", errors="replace")
    print("===", label, "===")
    print("chars", len(raw))
    html = raw
    try:
        data = json.loads(raw)
        print("json keys", list(data.keys())[:30])
        if isinstance(data, dict):
            if "html" in data:
                html = data["html"]
            elif "content" in data:
                html = data["content"]
            else:
                print("types", {k: type(v).__name__ for k, v in list(data.items())[:15]})
                # maybe image
                if "image" in data or "image_metadata" in data:
                    print("image_metadata", data.get("image_metadata"))
                    return
    except Exception as exc:
        print("not json / parse note:", type(exc).__name__)

    if not isinstance(html, str):
        print("html not string", type(html))
        return

    text = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    print("text sample:", text[:1500])

    titles = re.findall(r"<h[1-6][^>]*>(.*?)</h[1-6]>", html, flags=re.I | re.S)
    titles = [re.sub(r"<[^>]+>", "", t).strip() for t in titles]
    print("headings:", titles[:25])

    buttons = re.findall(r"<button[^>]*>(.*?)</button>", html, flags=re.I | re.S)
    buttons = [re.sub(r"<[^>]+>|\s+", " ", b).strip() for b in buttons]
    print("buttons:", [b for b in buttons if b][:30])

    # Common UI labels
    for needle in [
        "Download PDF",
        "Select",
        "Search",
        "Grid",
        "List",
        "Add",
        "Filter",
        "All",
        "Silk",
        "Cotton",
        "Catalog",
        "Rahul",
    ]:
        print(f"contains[{needle}]=", needle.lower() in text.lower())
    print()


for path, label in FILES:
    summarize(path, label)
