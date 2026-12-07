import json
import re
from pathlib import Path

FILES = [
    (
        Path(r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d6df63c7-2ef0-451e-8796-bcead3d17a0c.txt"),
        "Catalog",
    ),
    (
        Path(r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\e309e234-7db3-447a-b78f-5c76abe971a9.txt"),
        "List View",
    ),
    (
        Path(r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\3b5334fa-75b2-4625-8933-91f1e7d2ba17.txt"),
        "Prototype",
    ),
]


def load_html(path: Path) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    try:
        data = json.loads(raw)
        html = data.get("html") or data.get("content")
        if isinstance(html, str):
            return html
    except Exception:
        pass
    return raw


def visible_text(html: str) -> str:
    text = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_structure(html: str) -> None:
    # Pull a lighter DOM outline: tags with id/class + short text
    chunks = []
    for m in re.finditer(
        r"<(header|main|footer|nav|section|button|h[1-6]|input|img|div|span|p|label|a)\b([^>]*)>(.*?)</\1>",
        html,
        flags=re.I | re.S,
    ):
        tag = m.group(1).lower()
        attrs = m.group(2)
        inner = re.sub(r"<[^>]+>", " ", m.group(3))
        inner = re.sub(r"\s+", " ", inner).strip()
        if len(inner) > 120:
            inner = inner[:117] + "..."
        cls = re.search(r'class="([^"]*)"', attrs)
        role = re.search(r'role="([^"]*)"', attrs)
        aria = re.search(r'aria-label="([^"]*)"', attrs)
        placeholder = re.search(r'placeholder="([^"]*)"', attrs)
        bits = [tag]
        if cls:
            bits.append("." + ".".join(cls.group(1).split()[:4]))
        if role:
            bits.append(f'role={role.group(1)}')
        if aria:
            bits.append(f'aria={aria.group(1)}')
        if placeholder:
            bits.append(f'ph={placeholder.group(1)}')
        if inner:
            bits.append(f'"{inner}"')
        line = " ".join(bits)
        if any(
            k in line.lower()
            for k in [
                "rahul",
                "catalog",
                "search",
                "select",
                "download",
                "pdf",
                "listed",
                "add",
                "silk",
                "cotton",
                "linen",
                "georgette",
                "product",
                "view",
                "grid",
                "list",
                "all",
                "done",
                "empty",
                "matching",
                "filter",
                "check",
            ]
        ):
            chunks.append(line)
        if len(chunks) >= 80:
            break
    for line in chunks:
        print(line)


for path, label in FILES:
    print("=" * 20, label, "=" * 20)
    html = load_html(path)
    print("html_len", len(html))
    text = visible_text(html)
    print("TEXT:", text[:2200])
    print("--- structure ---")
    extract_structure(html)
    print()
