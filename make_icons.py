#!/usr/bin/env python3
"""Draws the launcher icons (a gold pharaoh crest on dark stone).

Run from the repo root:  python3 scripts/make_icons.py
"""
import os
from PIL import Image, ImageDraw

SIZES = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
}
GOLD = (217, 169, 40, 255)
IVORY = (247, 239, 217, 255)
STONE = (18, 15, 11, 255)
INK = (42, 33, 24, 255)


def draw(size: int) -> Image.Image:
    scale = size * 4
    img = Image.new('RGBA', (scale, scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, scale - 1, scale - 1], radius=int(scale * 0.22), fill=STONE)
    d.ellipse([scale * 0.08, scale * 0.08, scale * 0.92, scale * 0.92], outline=GOLD, width=int(scale * 0.035))
    d.polygon([(scale * 0.5, scale * 0.2), (scale * 0.40, scale * 0.44), (scale * 0.60, scale * 0.44)], fill=GOLD)
    d.rounded_rectangle([scale * 0.40, scale * 0.45, scale * 0.60, scale * 0.66], radius=int(scale * 0.04), fill=IVORY)
    d.ellipse([scale * 0.44, scale * 0.50, scale * 0.48, scale * 0.54], fill=INK)
    d.ellipse([scale * 0.52, scale * 0.50, scale * 0.56, scale * 0.54], fill=INK)
    d.rounded_rectangle([scale * 0.33, scale * 0.68, scale * 0.67, scale * 0.78], radius=int(scale * 0.03), fill=GOLD)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    root = os.path.join('android', 'app', 'src', 'main', 'res')
    for folder, size in SIZES.items():
        target = os.path.join(root, folder)
        os.makedirs(target, exist_ok=True)
        icon = draw(size)
        icon.save(os.path.join(target, 'ic_launcher.png'))
        icon.save(os.path.join(target, 'ic_launcher_round.png'))
        print('wrote', target)


if __name__ == '__main__':
    main()
