import json
import re
from pathlib import Path

PATH = Path(
    r"C:\Users\asus\.cursor\projects\c-dev-ELQIVO\agent-tools\d6df63c7-2ef0-451e-8796-bcead3d17a0c.txt"
)
html = json.loads(PATH.read_text(encoding="utf-8"))["html"]
html = re.sub(r"data:[^\"]{40,}", "data:omitted", html)

# Header block
idx = html.find("storefront")
print("==== HEADER ====")
print(html[idx - 200 : idx + 900])

# First product card fully until product 2
idx = html.find('class="product-card')
print("\n==== PRODUCT CARD START ====")
print(html[idx : idx + 2500])

# Script for select/download behavior
idx = html.find("<script>")
print("\n==== SCRIPT ====")
print(html[idx : idx + 6000])

# Design tokens from tailwind config if present
for needle in ["page-margin", "gutter-xl", "title-md", "headline-md", "light-primary", "tailwind"]:
    print(needle, html.find(needle))

# Extract style / config block near top
print("\n==== HEAD SNIPPET ====")
print(html[:3500])
