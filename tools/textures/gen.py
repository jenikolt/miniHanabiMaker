"""Текстуры мастерской и города: python tools/textures/gen.py <папка из fetch.py> [имена функций]
CC0-снимки Poly Haven выравниваются и перекрашиваются, остальное рисуется (numpy, Pillow)."""
import os
import sys
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from util import blur, field, grid, level, mix, norm, pick, rgb, rng, save, smooth, u01

SRC = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))


def src(name, kind='Diffuse', s=1024):
    return np.asarray(Image.open(os.path.join(SRC, f'{name}.{kind}.jpg')).convert('RGB').resize((s, s), Image.LANCZOS)) / 255.


def lum(a):
    return a @ np.array([.3, .59, .11])


def tint(a, col, sat=.35, con=1.0, r=6, k=.8):
    """Снимок → заданный средний цвет (sRGB), доля собственной окраски sat, контраст con."""
    a = level(a, r, k)
    l = lum(a)
    l = l / l.mean()
    own = a / np.maximum(lum(a)[..., None], .02)
    own = own / own.mean((0, 1))
    return np.clip(rgb(col) * (np.maximum(l, .02) ** con)[..., None] * (1 + (own - 1) * sat), 0, 1)


def turn(n):
    """Повернуть карту нормалей вместе с картинкой на 90° (np.rot90 против часовой)."""
    m = np.rot90(n).copy()
    x, y = m[..., 0].copy(), m[..., 1].copy()
    m[..., 0], m[..., 1] = 1 - y, x
    return m


# ── дерево ───────────────────────────────────────────────────────────
def wood(n=1024, tile=1.):
    """Кедровая доска без стыков: годовые линии вдоль u, «пламя» посередине. Мягкие слои светлее и чуть выбраны."""
    x, y = grid(n)
    v = y / n
    warp = field(n, 2.2, .22, 2.6) * .016 + field(n, 1.1, .05, 2.2) * .0022
    p = v + warp
    ph = p * 38 + .9 * np.sin(p * 2 * np.pi * 2) + .4 * np.sin(p * 2 * np.pi * 5 + 1)
    fr = ph - np.floor(ph)
    late = smooth(.45, .95, fr) * smooth(1., .955, fr)          # поздняя древесина: плавно темнеет, резко обрывается
    fib = field(n, .06, .0016); pores = u01(field(n, .02, .0011))
    tone = u01(field(n, 1.4, .05, 1.8))
    c = mix(np.ones((n, n, 1)) * rgb(0xc9a47a), rgb(0x8e5f3c), late * (.40 + .45 * tone))
    c = c * (1 + .045 * fib - .05 * (pores > .9))[..., None] * (.90 + .2 * tone)[..., None]
    q = np.random.default_rng(4)
    for _ in range(3):                                           # сучки
        kx, ky, r = q.random(), q.random(), .010 + q.random() * .008
        dx = (x / n - kx + .5) % 1 - .5; dy = (v - ky + .5) % 1 - .5
        d = np.hypot(dx * .7, dy) / r
        c = mix(c, rgb(0x5b3420) * (1 + .15 * np.sin(d * 14))[..., None], np.clip(1.25 - d, 0, 1) ** .7 * .85)
    save('wood', c, 82)
    save('wood_n', norm(-late * .00035 + fib * .00005 - (pores > .9) * .0001, tile), 80, 512)


def planks():
    """Половые доски и обшивка: кипарис, стыки каждые ~14 см, доски вдоль u."""
    a = src('hinoki_planks')
    save('planks', tint(a, 0xa8835c, .5, 1.15), 82)
    save('planks_n', src('hinoki_planks', 'nor_gl', 768), 82)


def bark():
    save('bark', tint(src('japanese_cedar_bark', s=512), 0x6a5344, .4, 1.1), 80)
    save('bark_n', src('japanese_cedar_bark', 'nor_gl', 512), 80)


# ── пол, стены, камень ───────────────────────────────────────────────
def tatami():
    save('tatami', tint(src('tatami_mat_borderless', s=768), 0xb3a885, .4, 1.3), 82)
    save('tatami_n', src('tatami_mat_borderless', 'nor_gl', 768), 82)


def stone():
    save('stonewall', tint(src('japanese_stone_wall', s=768), 0x85837c, .6, 1.1), 80)
    save('stonewall_n', src('japanese_stone_wall', 'nor_gl', 768), 80)
    save('paving', tint(src('stone_pavers'), 0x77716a, .4, 1.25), 80)
    save('paving_n', src('stone_pavers', 'nor_gl'), 80)


def soil():
    save('ground', tint(src('brown_mud_dry', s=768), 0x7c6a52, .5, 1.), 76)
    save('ground_n', src('brown_mud_dry', 'nor_gl', 512), 78)
    save('gravel', tint(src('gravel_floor_02', s=512), 0x9a958a, .5, 1.3), 76)
    save('grass', tint(src('leafy_grass', s=768), 0x68743c, .55, 1.2), 76)


def plaster(n=768):
    """Глиняная штукатурка с рубленой соломой; она же земляной пол."""
    a = tint(src('clay_plaster', s=n), 0xb9ad98, .3, 1.6)
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); q = np.random.default_rng(6)
    for _ in range(900):
        x, y = q.random(2) * n; t = q.random() * np.pi; l = 4 + q.random() ** 2 * 16
        for sx in (-n, 0, n):
            for sy in (-n, 0, n):
                d.line([x + sx, y + sy, x + sx + np.cos(t) * l, y + sy + np.sin(t) * l], fill=int(60 + q.random() * 190))
    s = blur(np.asarray(im) / 255., .5); cloud = u01(field(n, .3, .3, 2.3)); f = u01(field(n, .004, .004))
    c = mix(a, rgb(0xd8cba8), s * .6) * (.86 + .2 * cloud + .08 * f)[..., None]
    save('plaster', c, 78)
    save('plaster_n', norm(cloud * .004 + f * .0007 + s * .0006 + u01(field(n, .05, .05, 1.6)) * .0022, 2.), 78, 512)


def kawara(n=512, tile=1.08, cols=4, rows=5):
    """Черепица сан-гавара: волна поперёк ската, уступ ряда. Скат вдоль v (низ ската — низ картинки)."""
    x, y = grid(n)
    u = x / n * cols; w = (1 - y / n) * rows
    r = np.floor(w); fv = w - r                                   # 0 — нижняя кромка ряда
    fu = u % 1
    wave = np.where(fu < .68, -.5 * (1 - np.cos(fu / .68 * 2 * np.pi)) * .5, np.sin((fu - .68) / .32 * np.pi) * .75)
    h = wave * .030 + (1 - fv) * .016 + field(n, .02, .02) * .0004
    ids = (np.floor(u) % cols) * 7 + (r % rows) * 31
    t = np.random.default_rng(8).random(400)[ids.astype(int)]
    edge = smooth(.0, .06, fv); side = smooth(0, .05, fu) * smooth(1, .95, fu)
    c = rgb(0x6d7278) * (.72 + .36 * t)[..., None] * (.25 + .75 * edge * (.5 + .5 * side))[..., None]
    c = c * (.9 + .25 * u01(field(n, .1, .1, 2.)))[..., None] * (.75 + .5 * smooth(-.5, .7, wave))[..., None]
    save('kawara', c, 82)
    save('kawara_n', norm(blur(h, .8), tile), 84)


def thatch():
    a = src('reed_roof_03')[420:932, 100:612]
    n = 512; x, _ = grid(n); _, y = grid(n)
    wx, wy = smooth(0, 90, x) , smooth(0, 90, y)
    a = a * wx[..., None] + np.roll(a, n // 2, 1) * (1 - wx)[..., None]
    a = a * wy[..., None] + np.roll(a, n // 2, 0) * (1 - wy)[..., None]
    save('thatch', tint(a, 0x9a8258, .4, 1.3), 76)


# ── бумага, ткань, шнур ──────────────────────────────────────────────
def fibres(n, count, seed, lmax):
    im = Image.new('L', (n * 2, n * 2), 0); d = ImageDraw.Draw(im); q = np.random.default_rng(seed)
    for _ in range(count):
        p = q.random(2) * n * 2; t = q.random() * 6.28; k = q.normal(0, .12); s = int(50 + q.random() * 205)
        pts = [tuple(p)]
        for _ in range(int(4 + q.random() * lmax)):
            t += k + q.normal(0, .08); p = p + np.array([np.cos(t), np.sin(t)]) * 9; pts.append(tuple(p))
        for sx in (-2 * n, 0, 2 * n):
            for sy in (-2 * n, 0, 2 * n):
                d.line([(a + sx, b + sy) for a, b in pts], fill=s, width=1 + (q.random() < .2))
    return np.asarray(im.resize((n, n), Image.LANCZOS)) / 255.


def paper(n=512):
    """Васи: длинные волокна тутового дерева на просвет. Крафт — тот же рисунок, другой тон."""
    f = fibres(n, 420, 3, 22); g = u01(field(n, .008, .008, .8)); cl = u01(field(n, .12, .12, 1.8))
    c = .90 + .05 * cl + .04 * g
    c = np.stack([c, c * .985, c * .955], -1) * (1 - .16 * f)[..., None]
    save('paper', c, 80)
    save('paper_n', norm(f * .00022 + g * .00018 + cl * .0009, .4), 80)


def news(n=768):
    """Газета: столбцы вертикального набора. Знаки случайные, текста нет."""
    t = TTFont(os.path.join(HERE, '..', '..', 'assets', 'fonts', 'brush.woff2')); t.flavor = None; ttf = os.path.join(SRC, 'brush.ttf'); t.save(ttf)
    font, big = ImageFont.truetype(ttf, 11), ImageFont.truetype(ttf, 34)
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); q = np.random.default_rng(12)
    ch = 'のにをはがとでしたるいなもれさこ日月火水木金土人大中年上下川山花見物会社東西町村夏秋雨天気商店市場学校新聞記事祭'
    have = TTFont(os.path.join(HERE, '..', '..', 'assets', 'fonts', 'brush.woff2')).getBestCmap(); ch = ''.join(c for c in ch if ord(c) in have)
    top = 0
    while top < n:
        h = 152
        d.line([(8, top + h + 4), (n - 8, top + h + 4)], fill=170)
        x = n - 18; skip = q.integers(2, 9)
        while x > 6:
            if skip == 0:
                for i in range(4):
                    d.text((x - 26, top + 6 + i * 36), ch[q.integers(20, len(ch))], fill=235, font=big)
                x -= 42
            else:
                m = 12 if q.random() > .15 else q.integers(4, 12)
                for i in range(m):
                    d.text((x, top + 6 + i * 12), ch[q.integers(0, len(ch))], fill=200, font=font)
                x -= 14
            skip -= 1
        top += h + 8
    t = blur(np.asarray(im) / 255., .35); f = u01(field(n, .004, .004)); cl = u01(field(n, .2, .2, 2.))
    c = rgb(0xcfc4a4) * (.86 + .12 * cl + .06 * f)[..., None]
    save('news', mix(c, rgb(0x2c2822), t * .85), 76)


def cloth():
    a = lum(src('rough_linen', s=512)); a = level(np.repeat(a[..., None], 3, -1), 8, .9)
    a = np.clip(.80 + (a - a.mean()) * 2.4, 0, 1)
    save('cloth', a, 78)
    save('cloth_n', src('rough_linen', 'nor_gl', 512), 80)


def fur(n=512, tile=.075):
    """Короткая шерсть: пряди вдоль −v, сбиты клочками; светлые кончики, тёмные промежутки."""
    s = 2; N = n * s; im = Image.new('L', (N, N), 90); d = ImageDraw.Draw(im); q = np.random.default_rng(33)
    bend = field(N // 8, .16, .16, 1.6) * .45
    for i in range(15000):
        x, y = q.random(2) * N; a = bend[int(y) // 8, int(x) // 8] + q.normal(0, .16); l = 34 + q.random() * 46; g = 40 + 200 * min(1, i / 15000 * .7 + q.random() * .45)
        for k in range(4):
            x2, y2 = x + np.sin(a) * l / 4, y + np.cos(a) * l / 4; a += q.normal(0, .10)
            for sx in (-N, 0, N):
                for sy in (-N, 0, N):
                    if -60 < x + sx < N + 60 and -60 < y + sy < N + 60:
                        d.line([x + sx, y + sy, x2 + sx, y2 + sy], fill=int(g * (.72 + .09 * k)), width=3 - (k > 2))
            x, y = x2, y2
    h = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255.
    clump = u01(field(n, .10, .16, 1.8))
    save('fur', np.clip(.62 + (h - h.mean()) * .85 + (clump - .5) * .16, 0, 1), 78)
    save('fur_n', norm(h * .0011 + clump * .0016, tile), 80)


def rope(n=128, tile=.04):
    x, y = grid(n); p = (x / n * 2 + y / n * 1) % 1            # витые пряди
    h = np.sin(p * np.pi) ** .6; f = field(n, .05, .01)
    save('rope', np.clip(rgb(0xb79f74) * (.35 + .72 * h + .06 * f)[..., None], 0, 1), 80)
    save('rope_n', norm(h * .0035 + f * .0002, tile), 80)


# ── ткани юката: рисунок, а не оттенок (в материале цвет белый) ──────
def sheet(n):
    im = Image.new('RGB', (n * 2, n * 2)); return im, ImageDraw.Draw(im)


def wrap(n, x, y):
    return [(x + a, y + b) for a in (-n, 0, n) for b in (-n, 0, n)]


def yukata():
    n = 384; N = n * 2; fib = 1 + .05 * field(n, .05, .003) + .05 * field(n, .003, .05)
    out = lambda name, im: save(name, np.asarray(im.resize((n, n), Image.LANCZOS)) / 255. * fib[..., None], 82)
    # A — мужская: синяя, парные белые полосы и мелкая клетка между ними
    im, d = sheet(n); d.rectangle([0, 0, N, N], fill='#20304f')
    for i in range(8):
        x = i * N // 8
        d.rectangle([x + 10, 0, x + 15, N], fill='#b9c0c4'); d.rectangle([x + 24, 0, x + 27, N], fill='#8d9aa8')
        for j in range(64):
            if j % 2: d.rectangle([x + 58, j * 12, x + 62, j * 12 + 5], fill='#4a5d80')
    out('yukata_a', im)
    # B — вьюнки асагао по светлому полю: синие, фиолетовые, розовые
    im, d = sheet(n); d.rectangle([0, 0, N, N], fill='#e9e4d6'); q = np.random.default_rng(21)
    spots = [(110, 130, 82, '#33508f'), (470, 90, 66, '#b8507c'), (300, 330, 88, '#5a4a94'), (640, 340, 76, '#33508f'), (120, 560, 72, '#c45f86'),
             (480, 600, 84, '#2f4a86'), (700, 690, 52, '#6f5aa6')]
    for i in range(26):
        x, y = q.random(2) * N; r = 26 + q.random() * 20; t = q.random() * 6.28
        for px, py in wrap(N, x, y):
            pts = [(px + np.cos(t + a) * r * k, py + np.sin(t + a) * r * k) for a, k in ((0, 1.2), (.7, .55), (1.5, .9), (2.6, .5), (3.14, .4), (3.7, .5), (4.8, .9), (5.6, .55))]
            d.polygon(pts, fill='#5d8068')
    for x, y, r, c in spots:
        for px, py in wrap(N, x, y):
            a = np.linspace(0, 2 * np.pi, 60); rr = r * (1 + .06 * np.cos(a * 5))
            d.polygon(list(zip(px + np.cos(a) * rr, py + np.sin(a) * rr)), fill=c)
            for i in range(5):
                b = i * 2 * np.pi / 5 + .3
                d.polygon([(px + np.cos(b + s) * r * k, py + np.sin(b + s) * r * k) for s, k in ((0, .92), (.16, .3), (2.5, .12), (-2.5, .12), (-.16, .3))], fill='#f3eddf')
            d.ellipse([px - r * .22, py - r * .22, px + r * .22, py + r * .22], fill='#f6e9b0')
    out('yukata_b', im)
    # C — сэйгайха: волны, белым по кирпично-красному
    im, d = sheet(n); d.rectangle([0, 0, N, N], fill='#8f2f2b'); R = N // 8
    for row in range(-1, 18):
        for c in range(-1, 9):
            cx = c * 2 * R / 2 * 1 + (row % 2) * R / 2; cy = row * R / 2
            for k, f in ((1, '#e6d6c2'), (.88, '#8f2f2b'), (.66, '#e6d6c2'), (.55, '#8f2f2b'), (.33, '#e6d6c2'), (.2, '#8f2f2b')):
                r = R / 2 * k * 1.0
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=f)
    out('yukata_c', im)
    # D — асаноха: белые звёзды конопли по бирюзовой синеве
    im, d = sheet(n); d.rectangle([0, 0, N, N], fill='#1e5560'); s = N / 6; H = N / 4
    for i in range(-1, 8):
        for j in range(-1, 6):
            for ox, oy in ((0, 0), (.5, .5)):
                cx, cy = (i + ox) * s * 1, (j + oy) * H * 1
                hexa = [(cx + s * .5 * np.cos(a) * 1.0, cy + H * .5 * np.sin(a)) for a in np.arange(6) * np.pi / 3 + np.pi / 6]
                for a in range(6):
                    p, q2 = hexa[a], hexa[(a + 1) % 6]; m = ((cx + p[0] + q2[0]) / 3, (cy + p[1] + q2[1]) / 3)
                    for e in ((cx, cy), p, q2):
                        d.line([m, e], fill='#dfe7e2', width=4)
                    d.line([(cx, cy), p], fill='#dfe7e2', width=4); d.line([p, q2], fill='#dfe7e2', width=4)
    out('yukata_d', im)


# ── служебные ────────────────────────────────────────────────────────
def noise(n=512):
    """R — облака, G — мелкие пятна, B — волокна/потёки. Качество высокое: идёт в небо и туман."""
    save('noise', np.stack([u01(field(n, .16, .16, 2.1), .1, 99.9), u01(field(n, .04, .04, 1.7), .1, 99.9), u01(field(n, .10, .012, 1.8), .1, 99.9)], -1), 90)


def water(n=512):
    """Рябь: сумма волн близких направлений и мелкий шум; карта наклонов."""
    x, y = grid(n); q = np.random.default_rng(17); h = np.zeros((n, n))
    for _ in range(90):
        k = int(3 + q.random() ** 1.6 * 34); a = q.normal(0, .75); kx, ky = round(k * np.sin(a)), round(k * np.cos(a)) or 1
        p = (x * kx + y * ky) / n * 2 * np.pi + q.random() * 6.28
        h += (1 - np.abs(np.sin(p / 2 * 1)) ** 1.0 if False else np.sin(p)) / (np.hypot(kx, ky) ** 1.15)
    h = h / h.std() + .25 * field(n, .02, .012, 1.)
    save('water_n', norm(h * .018, 4.), 90)


def hammer(n=256, tile=.24):
    """Следы молотка на меди: ямки Вороного."""
    q = np.random.default_rng(5); p = (np.stack(np.meshgrid(np.arange(11), np.arange(11)), -1).reshape(-1, 2) + .5 + q.random((121, 2)) * .7 - .35) * n / 11
    x, y = grid(n); best = np.full((n, n), 1e9)
    for a, b in p:
        dx = np.abs(x - a); dy = np.abs(y - b); dx = np.minimum(dx, n - dx); dy = np.minimum(dy, n - dy)
        best = np.minimum(best, dx * dx + dy * dy)
    save('hammer_n', norm(blur(best / best.max(), 1.2) * .0016, tile), 86)


ALL = [wood, planks, bark, tatami, stone, soil, plaster, kawara, thatch, paper, news, cloth, fur, rope, yukata, noise, water, hammer]
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    want = sys.argv[2:]
    for f in ALL:
        if not want or f.__name__ in want:
            f()
