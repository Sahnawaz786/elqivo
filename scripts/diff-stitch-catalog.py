from pathlib import Path
import json
import re


def load_html(path: str) -> str:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    return data["html"]


def visible_text(html: str) -> str:
    text = re.sub(r"<script[\s\S]*?</script>", " ", html, flags=re.I)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


catalog = load_html(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\f37011d6-8e3f-4d52-8a26-222e1232c7d1.txt"
)
proto = load_html(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d6abbac8-d5ad-4117-80b2-74196035e550.txt"
)
listing = load_html(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\7107e419-a489-4505-884b-7cb5d5cd7e3c.txt"
)

print("Catalog == List View?", catalog == listing)
print("Catalog len", len(catalog), "Prototype len", len(proto), "List len", len(listing))

# Extract likely UI chrome phrases unique to each
cat_text = visible_text(catalog)
proto_text = visible_text(proto)

cat_tokens = set(re.findall(r"[A-Za-z][A-Za-z0-9 &/\-]{2,40}", cat_text))
proto_tokens = set(re.findall(r"[A-Za-z][A-Za-z0-9 &/\-]{2,40}", proto_text))
only_proto = sorted(proto_tokens - cat_tokens)
only_cat = sorted(cat_tokens - proto_tokens)
print("only in prototype (sample):", only_proto[:80])
print("only in catalog (sample):", only_cat[:80])

# Color tokens
for name, html in [("Catalog", catalog), ("Prototype", proto)]:
    colors = sorted(set(re.findall(r"#[0-9a-fA-F]{3,8}", html)))
    print(name, "color count", len(colors), "sample", colors[:25])
