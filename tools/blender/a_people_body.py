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
            c.cap(m, m + g * drop * q, w * .8, w * .62, .03, flat=(side, 1.75))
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

def band(y0, y1, half=None, zmax=None, tilt=0.0):
    """Полоса пояса или каймы между высотами: список условий для build. half, zmax — границы корпуса, чтобы не задеть рукава."""
    q = [lambda V: V[:, 1] - tilt * V[:, 2] - y0, lambda V: y1 + tilt * V[:, 2] - V[:, 1]]
    if half: q.append(lambda V: half - np.abs(V[:, 0]))
    if zmax: q.append(lambda V: zmax - V[:, 2])
    return q

def head_clay(h, tris, hair='short', k=1.0, female=False, old=False):
    """Голова: начало координат — середина черепа, k — масштаб. Лицо намечено: лоб, нос, губы, подбородок, уши."""
    c = Clay((-.13 * k, -.17 * k, -.16 * k), (.13 * k, .2 * k, .14 * k), .0056 * k)
    e = lambda q, r, b=.02, **o: c.ell(np.array(q) * k, np.array(r) * k, b * k, **o)
    s_ = lambda a, b, r, q, m=.02, **o: c.cap(np.array(a) * k, np.array(b) * k, r * k, q * k, m * k, **o)
    e((0, .02, -.008), (.074, .083, .092))
    e((0, -.045, .032), (.05 if female else .054, .058, .05), .04)
    s_((0, -.05, -.02), (0, -.15, -.04), .044 if female else .055, .046 if female else .061, .03)
    s_((0, .005, .082), (0, -.022, .096), .008, .0115, .014)
    e((0, -.052, .076), (.02, .012, .012), .012)
    e((0, -.092, .062), (.021, .015, .018), .016)
    for s in (-1, 1):
        e((s * .031, .005, .082), (.017, .008, .009), .014, op='-')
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
        e((0, .125, -.058), (.052, .04, .046), .007)                 # пучок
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
    face(h, c, k, female, tris > 600)
    return c

def face(h, c, k, female, full):
    """Прикрытые глаза, брови, рот — тонкие валики, прижатые к поверхности лица."""
    def line(P, r, mat):
        Q = c.snap(np.array(P, float) * k, 6)
        h.tube(mat, Q + c.normals(Q) * r * .3, [r * .5, r, r * .5], 3)
    for s in (-1, 1):
        line([(s * .016, .001, .09), (s * .03, -.003, .086), (s * .045, .002, .075)], .0021 * k, 'hair')
        line([(s * .015, .021, .09), (s * .031, .0265, .086), (s * .049, .02, .073)], (.0018 if female else .0028) * k, 'hair')
    if full or female:
        line([(-.0135, -.054, .09), (0, -.0525, .096), (.0135, -.054, .09)], (.0034 if female else .0022) * k, 'clothRed' if female
            else 'cedar')

def kanzashi(h, k=1.0, flower='clothRed'):
    """Шпилька в пучке: лаковый стержень, шарик, гроздь цветов с подвесками."""
    a, b = np.array((-.105, .152, -.075)) * k, np.array((.1, .108, -.05)) * k
    h.rod('lacquerRed', a, b, .0032 * k, .002 * k, 6)
    h.ball('lacquerRed', .0125 * k, *a, seg=10, n=7)
    c = np.array((.052, .1, -.078)) * k
    for i in range(5):
        t = i * 2 * PI / 5
        h.ball(flower, .0125 * k, c[0] + .014 * k * math.cos(t), c[1] + .014 * k * math.sin(t), c[2], sz=.55, seg=6, n=3)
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

def geta(p, x, z, ry=0, y=0, k=1.0, mat='cedar', thong='clothRed', foot='skin', tilt=0, lite=False):
    """Гэта со ступнёй в ней; низ зубьев y."""
    with p.at(x, y, z, ry=ry, rx=tilt, k=k):
        if lite:
            p.prism(mat, oval(.09, .235, 8, 3.5), .02, 0, .042, 0, axis='y', b=0)
            for q in (-.05, .055): p.box(mat, .082, .034, .022, 0, 0, q, r=0)
            if foot: p.hull(foot, [(-.1, 0, .08, .05, .06), (.0, 0, .076, .064, .05), (.1, 0, .06, .06, .02)], 'z', 6)
            for s in (-1, 1): p.tube(thong, [(0, .064, .07), (s * .036, .068, .0)], [.006, .006], 3)
            return
        p.box(mat, .088, .02, .235, 0, .032, 0, r=.007)
        for q in (-.05, .055): p.box(mat, .082, .034, .022, 0, 0, q, r=.003)
        if foot:
            p.hull(foot, [(-.105, 0, .075, .045, .045), (-.085, 0, .083, .058, .062), (-.02, 0, .08, .062, .056),
                (.045, 0, .07, .08, .036), (.09, 0, .063, .07, .023), (.105, 0, .06, .045, .012)], 'z', 8)
        for s in (-1, 1): p.tube(thong, [(0, .056, .075), (s * .022, .09, .045), (s * .042, .054, -.02)], [.006, .006], 4)

def collar(c, neck, r=.062, t=.0115, w=.04, back=.02, lift=.02, k=.006):
    """Ворот сзади и по бокам шеи: стоячая полоса; back — насколько отстаёт от затылка (у женщин открыт нуке-эри)."""
    x, y, z = neck
    P = []
    for a in np.linspace(-112, 112, 11) * D2R:  # 0 — затылок
        f = (1 - math.cos(a)) / 2
        P.append((x + math.sin(a) * r, y + lift * (1 - f) - .03 * f * f, z - math.cos(a) * r * .95 - back * (1 - f)))
    for q in (-.35, .3): c.chain(np.array(P) + (0, q * w, 0), t, k, 1)
    return np.array(P)

def eri(p, mat, neck, r=.062, back=.02, lift=.0, w=.036, t=.011, out=.35, down=.1):
    """Ворот отдельной лентой: стоит вокруг шеи, концы уходят вперёд-вниз под запах. out — наклон наружу у затылка."""
    x, y, z = neck
    R = []
    for i in np.linspace(-1, 1, 17):
        a = i * 172 * D2R
        f = (1 - math.cos(a)) / 2
        c = np.array((x + math.sin(a) * r * (1 - .3 * f * f), y + lift * (1 - f) - down * f ** 2.2,
            z - math.cos(a) * r - back * (1 - f)))
        n = np.array((math.sin(a), 0, -math.cos(a)))
        u = unit(np.array((0, 1, 0)) + n * out * (1 - f) - n * .5 * f)
        m = unit(n - u * (n @ u))
        o = [(-.5, -.5), (.5, -.5), (.62, .3), (.3, .5), (-.3, .5), (-.5, .3)]
        R.append([c + m * q * t + u * h * w for q, h in o])
    return p.loft(mat, R)

def wrap(yn, y0, k=1.0, w=.026, half=.056, s=.36, z=.0):
    """Запах спереди: левая пола (+X) поверх правой. yn — высота у шеи, y0 — верх пояса.
    Возвращает маски: кожа в вырезе и полоса ворота вдоль обеих кромок."""
    def lines(V):
        t = yn - V[:, 1]
        return half * k - s * t, -half * k + s * t, np.minimum(V[:, 2] - z, np.minimum(t + .02, V[:, 1] - y0))
    def skin(V):
        A, B, on = lines(V)
        return np.minimum(np.minimum(A - V[:, 0], V[:, 0] - B), on)
    def edge(V):
        A, B, on = lines(V)
        g = w * k / 2 - np.abs(V[:, 0] - A)
        return np.minimum(np.maximum(g, np.minimum(w * k / 2 - np.abs(V[:, 0] - B), A - V[:, 0])), on)
    return skin, edge

def by_line(P, r):
    """Маска вдоль ломаной (ворот, лента)."""
    Q = spline(P, 3)
    return lambda V: r - np.sqrt(((V[:, None] - Q[None]) ** 2).sum(2).min(1))
