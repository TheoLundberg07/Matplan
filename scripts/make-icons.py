"""Skapar ikonerna i public/. Körs vid behov: python3 scripts/make-icons.py"""
from PIL import Image, ImageDraw
import os

BG = (13, 14, 16)
GOLD = (198, 163, 106)
OUT = os.path.join(os.path.dirname(__file__), '..', 'public')


def icon(size, maskable=False, rounded=True):
    s = size * 4  # ritar stort och skalar ner för mjuka kanter
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable or not rounded:
        d.rectangle([0, 0, s, s], fill=BG)
    else:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=BG)
    c = s / 2
    scale = 0.27 if maskable else 0.30  # maskable behöver säker yta i mitten
    r = s * scale
    w = max(2, int(s * 0.06))
    d.ellipse([c - r, c - r, c + r, c + r], outline=GOLD, width=w)
    r3 = r * 0.37
    d.ellipse([c - r3, c - r3, c + r3, c + r3], fill=GOLD)
    return img.resize((size, size), Image.LANCZOS)


icon(192).save(os.path.join(OUT, 'icon-192.png'))
icon(512).save(os.path.join(OUT, 'icon-512.png'))
icon(512, maskable=True).save(os.path.join(OUT, 'icon-maskable-512.png'))
# iOS lägger själv till rundade hörn, så den ska vara fyrkantig
icon(180, rounded=False).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'))
print('Ikoner skapade i public/')
