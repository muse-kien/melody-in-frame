"""Render screenshots/ for the melody-in-frame entry from entry.png.

cover.png  = the entry image itself (1024x1024, first = cover).
detail.png = 1280x720 desktop hero mock: obsidian page, slim header bar,
             the framed plate centred.
mobile.png = 800x1100 mobile mock: slim header, plate full-bleed-minus-16px.
All drawn offline with PIL; no network.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "screenshots")
os.makedirs(OUT, exist_ok=True)

OBSIDIAN = (13, 16, 22)
SLATE = (21, 26, 35)
IVORY = (245, 241, 230)
PARCHMENT = (184, 176, 160)
PEWTER = (110, 116, 130)
GOLD = (212, 175, 99)
LINE = (42, 48, 60)

ENTRY = os.path.join("/tmp", "melody-out", "entry.png")
plate = Image.open(ENTRY).convert("RGB")
assert plate.size == (1024, 1024), plate.size

# cover: the entry image itself, copied byte-for-byte (the judged artifact).
import shutil
shutil.copyfile(ENTRY, os.path.join(OUT, "cover.png"))

# detail: 1280x720 desktop hero.
detail = Image.new("RGB", (1280, 720), OBSIDIAN)
d = ImageDraw.Draw(detail)
d.rectangle([0, 0, 1279, 55], fill=SLATE)
d.line([0, 56, 1279, 56], fill=LINE)
d.text((20, 20), "SYMPHONY  ·  PRELUDE ENTRY", fill=IVORY)
d.text((880, 20), "PRELUDE PASS — NOT REGISTERED", fill=PARCHMENT)
hero = plate.resize((608, 608), Image.LANCZOS)
detail.paste(hero, (336, 64))
d.text((430, 684), "Eight-note personal melody  ·  BNB Chain", fill=PEWTER)
detail.save(os.path.join(OUT, "detail.png"))

# mobile: 800x1100, plate full-bleed minus 16px under a slim header.
mobile = Image.new("RGB", (800, 1100), OBSIDIAN)
m = ImageDraw.Draw(mobile)
m.rectangle([0, 0, 799, 55], fill=SLATE)
m.line([0, 56, 799, 56], fill=LINE)
m.text((16, 20), "SYMPHONY  ·  PRELUDE ENTRY", fill=IVORY)
hero_m = plate.resize((768, 768), Image.LANCZOS)
mobile.paste(hero_m, (16, 72))
m.text((16, 860), "Eight-note personal melody", fill=PARCHMENT)
m.text((16, 884), "BNB Chain  ·  symphony-opus.pages.dev", fill=PEWTER)
mobile.save(os.path.join(OUT, "mobile.png"))

for name in ("cover.png", "detail.png", "mobile.png"):
    p = os.path.join(OUT, name)
    im = Image.open(p)
    print(name, im.size, os.path.getsize(p), "bytes")
