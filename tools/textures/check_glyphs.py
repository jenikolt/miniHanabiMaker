"""Все японские знаки в исходниках и glyphs.txt должны быть в brush.woff2: python tools/textures/check_glyphs.py"""
import glob
import os
import sys
from fontTools.ttLib import TTFont

sys.stdout.reconfigure(encoding='utf-8')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
have = set(TTFont(os.path.join(ROOT, 'assets', 'fonts', 'brush.woff2')).getBestCmap())
have.add(ord('〜'))  # в исходном шрифте его нет; в коде только сравнение, не рисуется
bad = {}
for f in glob.glob(os.path.join(ROOT, 'src', '**', '*.ts'), recursive=True) + [os.path.join(ROOT, 'tools', 'textures', 'glyphs.txt')]:
    for c in open(f, encoding='utf-8').read():
        o = ord(c)
        if (0x3000 <= o < 0xA000 or 0xFF00 <= o < 0xFFF0) and o not in have:
            bad.setdefault(c, set()).add(os.path.relpath(f, ROOT))
for c, f in sorted(bad.items()):
    print(c, *sorted(f))
print('нет в шрифте:', ''.join(sorted(bad)) or 'всё на месте')
sys.exit(bool(bad))
