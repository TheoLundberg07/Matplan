"""Skapar ikonerna i public/. Körs vid behov: python3 scripts/make-icons.py"""
from PIL import Image, ImageDraw
import os

GREEN = (29, 92, 73)
PLATE = (250, 252, 249)
BUTTER = (243, 205, 83)
OUT = os.path.join(os.path.dirname(__file__), '..', 'public')


def icon(size, maskable=False, rounded=True):
    s = size * 4  # ritar stort och skalar ner för mjuka kanter
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable or not rounded:
        d.rectangle([0, 0, s, s], fill=GREEN)
    else:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=GREEN)
    c = s / 2
    scale = 0.30 if maskable else 0.36  # maskable behöver säker yta i mitten
    r = s * scale
    d.ellipse([c - r, c - r, c + r, c + r], fill=PLATE)
    r2 = r * 0.62
    w = max(2, int(s * 0.03))
    d.ellipse([c - r2, c - r2, c + r2, c + r2], outline=GREEN, width=w)
    r3 = r * 0.2
    d.ellipse([c - r3, c - r3, c + r3, c + r3], fill=BUTTER)
    return img.resize((size, size), Image.LANCZOS)


icon(192).save(os.path.join(OUT, 'icon-192.png'))
icon(512).save(os.path.join(OUT, 'icon-512.png'))
icon(512, maskable=True).save(os.path.join(OUT, 'icon-maskable-512.png'))
# iOS lägger själv till rundade hörn, så den ska vara fyrkantig
icon(180, rounded=False).convert('RGB').save(os.path.join(OUT, 'apple-touch-icon.png'))
print('Ikoner skapade i public/')
