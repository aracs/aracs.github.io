#!/usr/bin/env python3
"""Bake an absolute GitHub Pages URL into the social sharing meta tags.

Usage:
    python set-share-url.py https://YOUR_USERNAME.github.io/YOUR_REPO
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, "index.html")

if len(sys.argv) != 2:
    print(__doc__)
    sys.exit(1)

base = sys.argv[1].strip().rstrip("/") + "/"
if not base.startswith(("http://", "https://")):
    sys.exit("Please pass a full URL starting with https://")

image_url = base + "assets/social-share.png"
s = open(INDEX, encoding="utf-8").read()

# Update or add og:url
if re.search(r'<meta property="og:url"', s):
    s = re.sub(r'<meta property="og:url" content="[^"]*">',
               f'<meta property="og:url" content="{base}">', s, count=1)
else:
    s = s.replace('<meta property="og:type" content="website">',
                  f'<meta property="og:url" content="{base}">\n<meta property="og:type" content="website">', 1)

# Absolute share image URLs in static meta tags (crawlers don't run JS)
for attr in ('property="og:image"', 'property="og:image:secure_url"', 'name="twitter:image"'):
    pattern = r'(<meta ' + attr + r' content=")[^"]*(">)'
    if re.search(pattern, s):
        s = re.sub(pattern, lambda m: m.group(1) + image_url + m.group(2), s, count=1)

# Keep runtime resolver consistent
s = re.sub(r"var img = new URL\('assets/social-share\.png', base\)\.href;",
           f"var img = '{image_url}';", s, count=1)

open(INDEX, "w", encoding="utf-8", newline="\n").write(s)
print("Updated social share tags:")
print("  og:url       =", base)
print("  og:image     =", image_url)
