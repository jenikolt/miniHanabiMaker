# a_people_body.py — общие приёмы для людей: руки в рукавах, голова с причёской, складки, гэта, веер. Лицо к +Z, левая рука — +X.

def folds(amp, f=26, seed=1, stretch=.35):
    """Мягкие заломы ткани, вытянутые по вертикали."""
    return lambda X, Y, Z: amp * (wave((X, Y * stretch, Z), f, seed) + .55 * wave((X, Y * stretch * 1.4, Z), f * 2.1, seed + 5))

def pleats(c, y, amp, n, up, lo, hi, seed=0.0, z0=0.0):
    """Лучи складок от пояса на высоте y: вверх (up=1) или вниз (−1), затухают на длине lo…hi."""
    def f(X, Y, Z):
        a = np.arctan2(X, Z - z0)
        t = (Y - y) * up
        k = np.clip(t / lo, 0, 1) * np.clip(1 - (t - lo) / hi, 0, 1)
        return amp * k * (np.sin(a * n + seed + 5 * t) * .6 + np.sin(a * n * 1.7 + seed * 2.3 - 4 * t) * .4)
    return c.push(f)

def sleeve(c, sh, el, wr, r=(.062, .058, .05), drop=.17, w=.05, k=.02, sag=(0, -1, 0), fold=True):
    """Рукав юката: труба до запястья и свисающий карман. Возвращает функцию-маску ладони."""
    sh, el, wr = (np.array(q, float) for q in (sh, el, wr))
    d = unit(wr - el)
    c.chain([sh, el, wr - d * .035], r, k, 4)
    if drop:
        side = unit(np.cross(d, (0, 1, 0.001)))
        a, b = lerp(el, wr, .1), wr - d * .05
        g = np.array(sag, float)
        for t, q in ((0, .86), (.33, 1.0), (.66, 1.0), (1, .9)):
            m = lerp(a, b, t)
            c.cap(m, m + g * drop * q, w * .8, w * .62, .03, flat=(side, 2.1))
    c.cap(wr - d * .06, wr + d * .012, .027, .022, .006)
    return wr + d * .045, d

def hand(c, p, d, up=(0, 1, 0), s=1, k=.012, r=1.0):
    """Кисть: ладонь, сложенные пальцы, большой палец."""
    d, u = unit(np.array(d, float)), np.array(up, float)
    n = unit(np.cross(d, u))
    p = np.array(p, float)
    c.cap(p - d * .035, p + d * .012, .021 * r, .025 * r, k, flat=(u, 1.7))
    c.cap(p + d * .012, p + d * .062, .023 * r, .0165 * r, k, flat=(u, 1.9))
    c.cap(p - d * .01 + n * s * .016, p + d * .03 + n * s * .034, .0105 * r, .0085 * r, k)
    return c

def near(q, r): return lambda V: r - np.sqrt(((V - np.array(q, float)) ** 2).sum(1))

def band(y0, y1, f=None):
    """Полоса пояса между высотами; f — добавочное условие."""
    g = lambda V: np.minimum(V[:, 1] - y0, y1 - V[:, 1])
    return g if f is None else lambda V: np.minimum(g(V), f(V))

def head_clay(h, tris, hair='short', k=1.0, female=False, old=False):
    """Голова: начало координат — середина черепа, k — масштаб. Лицо намечено: лоб, нос, губы, подбородок, уши."""
    c = Clay((-.13 * k, -.17 * k, -.16 * k), (.13 * k, .2 * k, .14 * k), .0056 * k)
    e = lambda q, r, b=.02, **o: c.ell(np.array(q) * k, np.array(r) * k, b * k, **o)
    s_ = lambda a, b, r, q, m=.02, **o: c.cap(np.array(a) * k, np.array(b) * k, r * k, q * k, m * k, **o)
    e((0, .02, -.008), (.074, .083, .092))
    e((0, -.045, .032), (.05 if female else .054, .058, .05), .04)
    s_((0, -.05, -.02), (0, -.17, -.045), .042 if female else .05, .043 if female else .053, .03)
    s_((0, .005, .082), (0, -.022, .096), .008, .0115, .014)
    e((0, -.052, .076), (.02, .012, .012), .012)
    e((0, -.092, .062), (.021, .015, .018), .016)
    for s in (-1, 1):
        e((s * .03, .004, .076), (.018, .009, .012), .012, op='-')
        e((s * .034, -.03, .055), (.022, .02, .018), .02)
        e((s * .073, -.012, -.008), (.009, .03, .018), .008, rx=-12)
    line = lambda V: V / k
    def cap_hair(V):  # граница волос: лоб — виски — за ухом — затылок
        X, Y, Z = line(V).T
        z = np.clip((Z + .02) / .1, 0, 1)
        y = np.where(Z > -.02, -.005 + .078 * z ** .7, -.005 - (.05 if female else .043) * np.clip((-.02 - Z) / .05, 0, 1))
        tuft = .012 * np.exp(-(X / .014) ** 2) * (Z < 0) - .007 * np.exp(-((np.abs(X) - .03) / .012) ** 2) * (Z < 0)
        return (Y - y + tuft + .003 * wave(V, 90 / k, 2)) * k
    paint = [(cap_hair, 'hair')]
    vol = {'short': .008, 'updo': .017, 'bob': .02, 'bald': 0.0, 'boy': .012}[hair]
    def puff(X, Y, Z):
        V = np.stack([q.ravel() for q in np.broadcast_arrays(X, Y, Z)], 1)
        g = np.clip(cap_hair(V) / k / .02 + .25, 0, 1).reshape(np.broadcast_shapes(X.shape, Y.shape, Z.shape))
        return k * g * (vol + .0022 * np.sin(wave((X, Y, Z), 40 / k, 4) * 9))
    if vol: c.push(puff)
    if hair == 'updo':
        e((0, .035, -.075), (.066, .06, .045), .03)
        e((0, .098, -.052), (.05, .042, .046), .012)                 # пучок
        e((0, .072, .02), (.062, .036, .05), .03)                    # валик надо лбом
        c.push(lambda X, Y, Z: k * .002 * np.sin(np.arctan2(Y / k - .09, X / k) * 9 + Z / k * 60) * (Y > .055 * k))
        paint.append((lambda V: (np.maximum(line(V)[:, 1] - .064, np.minimum(-.03 - line(V)[:, 2], line(V)[:, 1] + .028))) * k, 'hair'))
    if hair == 'bob':
        for s in (-1, 1): s_((s * .06, .02, -.02), (s * .064, -.075, -.015), .034, .028, .02)
        e((0, -.02, -.07), (.066, .075, .036), .02)
        paint.append((lambda V: np.minimum(line(V)[:, 1] + .1, .024 - line(V)[:, 2] - .55 * np.maximum(line(V)[:, 1] - .02, 0)
            + 9 * np.maximum(line(V)[:, 1] - .062, 0)) * k, 'hair'))
    if old: paint = [(lambda V: np.minimum(cap_hair(V), (.045 - line(V)[:, 1]) * k), 'clothGrey')]
    c.build(h, 'skin', tris, paint)
    return c

def kanzashi(h, k=1.0, flower='clothRed'):
    """Шпилька в пучке: лаковый стержень, шарик, гроздь цветов с подвесками."""
    a, b = np.array((-.075, .125, -.075)) * k, np.array((.085, .082, -.05)) * k
    h.rod('lacquerRed', a, b, .0032 * k, .002 * k, 6)
    h.ball('lacquerRed', .0125 * k, *a, seg=10, n=7)
    c = np.array((.05, .108, -.066)) * k
    for i in range(5):
        t = i * 2 * PI / 5
        h.ball(flower, .0125 * k, c[0] + .014 * k * math.cos(t), c[1] + .014 * k * math.sin(t), c[2], sz=.55, seg=7, n=5)
    h.ball('brass', .007 * k, c[0], c[1], c[2] - .006 * k, seg=7, n=5)
    for i in range(3):
        x = c[0] + (.012 * i - .002) * k
        h.tube(flower, [(x, c[1] - .008 * k, c[2] - .004 * k), (x + .002 * k, c[1] - (.045 + .008 * i) * k, c[2] - .006 * k)],
            [.003 * k, .0042 * k], 4)

def uchiwa(p, mat='paperWashi', r=.12, spot='clothRed'):
    """Круглый веер: центр полотна (0,0,0), плоскость XY, ручка вниз."""
    P = [(q[0], q[1] * .93) for q in circle(r, 0, 0, 22)]
    p.prism(mat, P, .003, axis='z', b=0)
    p.tube('bamboo', [(a, b, 0) for a, b in P], [.0028, .0028], 4, wrap=True)
    p.rod('bamboo', (0, -r * .9, 0), (0, -r * 1.95, 0), .0075, .0065, 7, .002)
    for s in (-1, 1): p.prism(spot, circle(r * .42, r * .2, r * .12, 14), .0006, 0, 0, s * .0021, axis='z', b=0)

def geta(p, x, z, ry=0, y=0, k=1.0, mat='cedar', thong='clothRed', foot='skin', tilt=0):
    """Гэта со ступнёй в ней; низ зубьев y."""
    with p.at(x, y, z, ry=ry, rx=tilt, k=k):
        p.box(mat, .088, .02, .235, 0, .032, 0, r=.007)
        for q in (-.05, .055): p.box(mat, .082, .034, .022, 0, 0, q, r=.003)
        if foot:
            p.hull(foot, [(-.105, 0, .075, .045, .045), (-.085, 0, .083, .058, .062), (-.02, 0, .08, .062, .056),
                (.045, 0, .07, .08, .036), (.09, 0, .063, .07, .023), (.105, 0, .06, .045, .012)], 'z', 8)
        for s in (-1, 1): p.tube(thong, [(0, .056, .075), (s * .022, .09, .045), (s * .042, .054, -.02)], [.006, .006], 4)

def collar(c, neck, tilt=20, r=.062, t=.013, w=.042, back=.02, k=.008):
    """Ворот: широкая полоса вокруг шеи, спереди сходится клином."""
    x, y, z = neck
    P = []
    for a in np.linspace(-150, 150, 13) * D2R:  # 0 — затылок
        f = (1 - math.cos(a)) / 2
        P.append((x + math.sin(a) * r * (1 - .25 * f), y - .085 * f ** 1.5 + .008, z - math.cos(a) * r - back * (1 - f) + .02 * f))
    for q in (-.3, .3): c.chain(np.array(P) + (0, q * w, 0), t, k, 1)
    return np.array(P)

def by_line(P, r):
    """Маска вдоль ломаной (ворот, лента)."""
    Q = spline(P, 3)
    return lambda V: r - np.sqrt(((V[:, None] - Q[None]) ** 2).sum(2).min(1))
