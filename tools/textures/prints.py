"""Сгенерированные картины → webp: python tools/textures/prints.py <папка с scroll.png, poster.png>. На афишу дописывается заголовок кистью."""
import os
import sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, ASSETS = sys.argv[1], os.path.join(HERE, '..', '..', 'assets')
t = TTFont(os.path.join(ASSETS, 'fonts', 'brush.woff2'))
t.flavor = None
t.save(os.path.join(SRC, 'brush.ttf'))
for name in ('scroll', 'poster'):
    im = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
    if name == 'poster':
        layer = Image.new('L', im.size, 0)
        d, f = ImageDraw.Draw(layer), ImageFont.truetype(os.path.join(SRC, 'brush.ttf'), 66)
        for i, c in enumerate('川の花火大会'):
            d.text((947, 98 + i * 67), c, fill=225, font=f, anchor='mm')
        im.paste((40, 30, 34), mask=layer)
    im = im.resize((512, 768), Image.LANCZOS)
    p = os.path.join(ASSETS, 'textures', name + '.webp')
    im.save(p, quality=82, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB')
