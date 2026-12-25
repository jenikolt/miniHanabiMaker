# b_tw_plants.py — деревья и трава: ствол и ветви трубами, листва карточками с нормалями от центра кроны.
# Материалы leaf, leafDark, pine, susuki двусторонние; трава и мох — нет, поэтому стебли идут материалами leaf/leafDark/susuki.
def limb(p, pts, r0, r1, seg=7, n=3, seed=1, rough=.12):
    """Живая ветвь: сплайн с неровной толщиной."""
    P = spline(pts, n)
    k = len(P)
    R = [lerp(r0, r1, (i / (k - 1)) ** .8) * (1 + rough * noise.noise(Vector((i * .9, seed * 3.1, 0)))) for i in range(k)]
    p.loft('bark', _ringpath(P, R, seg), False, True)
    return P
def puff(p, c, r, n, size, kind='spray', mat='leaf', seed=1, sy=.75, core=True, o=None, low=-.55, tilt=.5, mix=.8):
    """Облако листвы: n веточек по эллипсоиду вокруг c и тёмное ядро, чтобы крона не просвечивала."""
    R = random.Random(seed)
    c = np.array(c, float)
    r = np.array(r if np.ndim(r) else (r, r * sy, r), float)
    I = []
    o = c - (0, r[1] * .6, 0) if o is None else np.array(o, float)
    if core: p.ball('leafDark' if mat != 'pine' else 'pine', 1, *c, sx=r[0] * .7, sy=r[1] * .7, sz=r[2] * .7, seg=6, n=3)
    for i in range(n):
        t = lerp(1, low, (i + .5) / n)
        a = i * 2.39996 + R.uniform(-.3, .3)
        s = math.sqrt(max(0, 1 - t * t))
        d = np.array((s * math.cos(a), t, s * math.sin(a)))
        q = c + d * r * R.uniform(.8, 1.06)
        I.append((q, d + np.array((R.uniform(-tilt, tilt), R.uniform(-.1, tilt), R.uniform(-tilt, tilt))), size * R.uniform(.75, 1.25),
            R.uniform(0, 360), o))
    return cards(p, mat, I, kind, mix)

@model('town', 5.4, 6, 5)
def tree_pine(p):
    # куромацу: изогнутый ствол, ветви ярусами, на концах плоские «облака»
    T = limb(p, [(0, 0, 0), (.12, .7, .05), (.42, 1.6, .1), (.3, 2.6, -.08), (-.12, 3.5, -.1), (-.05, 4.5, .06), (.18, 5.35, .05)],
        .26, .06, 8, 3, 3)
    for a in range(5):
        t = a * 2 * PI / 5 + .3
        p.tube('bark', spline([(.12 * math.cos(t), .35, .12 * math.sin(t)), (.27 * math.cos(t), .08, .27 * math.sin(t)),
            (.45 * math.cos(t), -.01, .45 * math.sin(t))], 2), [.12, .09, .0], 4, cap=False)
    B = [(6, (2.25, 2.15, .6), .85), (7, (-1.35, 2.2, 1.05), .7), (8, (.6, 2.75, -1.9), .8), (9, (-1.95, 3.1, -.45), .85),
        (10, (1.75, 3.35, .85), .72), (11, (-.75, 3.75, 1.6), .7), (12, (1.35, 4.15, -.95), .72), (13, (-1.45, 4.4, -.55), .68), (14,
        (.75, 4.75, .95), .62), (16, (-.65, 5.05, .5), .55), (18, (.2, 5.55, .0), .72)]
    for i, (k, c, r) in enumerate(B):
        a = T[k]
        c = np.array(c)
        m = lerp(a, c, .5) + (0, -.18 if i % 2 else .14, .12 * (-1) ** i)
        limb(p, [a, m, c - (0, r * .12, 0)], .085 - .003 * i, .025, 5, 2, i)
        needle_pad(p, *c, r, seed=i + 3, n=20, leaf=.46, sy=.36)
        for j in range(1 + (i % 3 == 0)):
            t = i * 2.1 + j * 2.6
            q = c + (r * .95 * math.cos(t), -.16 - .06 * j, r * .95 * math.sin(t))
            needle_pad(p, *q, r * .62, seed=i * 7 + j, n=10, leaf=.38, sy=.38)

@model('town', 7.4, 7, 7)
def tree_sakura(p):
    # сакура летом: тёмный наклонный ствол, раскидистые сучья, плотная зелёная крона
    limb(p, [(0, 0, 0), (.06, .8, .02), (-.08, 1.6, .06), (.0, 2.1, .0)], .3, .22, 10, 3, 2)
    C = [((2.3, 4.3, .5), 1.35), ((1.0, 4.9, -2.0), 1.35), ((-1.6, 4.7, -1.5), 1.4), ((-2.4, 4.2, .7), 1.3), ((-.6, 4.6, 2.2), 1.35),
        ((1.5, 5.4, 1.6), 1.15), ((0, 6.0, -.1), 1.3), ((-1.2, 5.7, .4), 1.1), ((1.3, 5.7, -.5), 1.15)]
    for i, (c, r) in enumerate(C[:5]):
        c = np.array(c)
        limb(p, [(0, 1.9, 0), c * (.35, 0, .35) + (0, 2.9, 0), c - (0, .5, 0)], .15, .05, 7, 3, i + 5)
        [limb(p, [c * (.35, 0, .35) + (0, 2.9, 0), lerp(c, np.array(C[j][0]), .4) - (0, .9, 0), np.array(C[j][0]) - (0, .5, 0)], .08,
            .03, 5, 2, i + j) for j in ((5 + i % 4),)]
    for i, (c, r) in enumerate(C):
        puff(p, c, r, 27, .88, 'spray', 'leaf' if i % 3 else 'leafDark', i + 1, .72, True, np.array(c) * (.6, 0, .6) + (0, 3.6, 0))
    for a in range(5):
        t = a * 2 * PI / 5
        p.tube('bark', spline([(.16 * math.cos(t), .4, .16 * math.sin(t)), (.34 * math.cos(t), .08, .34 * math.sin(t)),
            (.62 * math.cos(t), -.01, .62 * math.sin(t))], 2), [.13, .09, .0], 4, cap=False)

@model('town', 5.4, 5, 5.2)
def tree_maple(p):
    # клён: несколько стволов, листва горизонтальными слоями, лист — пятипалый
    B = [((0, 0, 0), (.25, 1.0, .1), (1.0, 2.2, .5)), ((-.05, 0, .05), (-.3, 1.1, -.05), (-.9, 2.4, .3)),
        ((0, 0, -.05), (.0, 1.3, -.3), (.2, 2.8, -.8))]
    for i, b in enumerate(B): limb(p, [b[0], *b[1:]], .13, .06, 7, 3, i)
    L = [(0, (1.7, 2.6, 1.2), 1.0), (0, (2.0, 3.1, -.1), .9), (0, (.9, 3.5, 1.1), .95), (1, (-1.8, 2.7, .9), 1.0),
        (1, (-1.7, 3.3, -.5), .95), (1, (-.6, 3.8, .4), .9), (2, (.9, 3.7, -1.4), .95), (2, (-.6, 3.4, -1.7), .95), (2, (.25, 4.4, -.4),
        .95), (1, (-.5, 2.75, 1.8), .8)]
    for i, (k, c, r) in enumerate(L):
        e = np.array(B[k][2])
        c = np.array(c)
        limb(p, [e, lerp(e, c, .55) + (0, .14, 0), c - (0, .1, 0)], .055, .018, 5, 2, i + 9)
        puff(p, c, (r, r * .3, r), 20, .68, 'maple', 'leaf' if i % 4 else 'leafDark', i + 21, 1, True, c - (0, r * .9, 0), -.35, .35)

@model('town', 1.25, .95, 1.15)
def bush(p):
    for i, (c, r) in enumerate((((-.18, .36, .05), .42), ((.27, .3, .08), .36), ((.02, .42, -.18), .4))):
        puff(p, c, r, 17, .27, 'spray', ('leaf', 'leafDark', 'leaf')[i], i + 4, .85, True, (0, .1, 0), -.6)
def blade(p, mat, x, z, a, h, w, lean, seg=3, tip=0.0, up=.35):
    """Изогнутый лист травы; нормаль ближе к вертикали, чтобы куст светился ровно."""
    c, s = math.cos(a), math.sin(a)
    V, N, U = [], [], []
    P = [(x + c * lean * t ** 1.8, h * (t - tip * t ** 3), z + s * lean * t ** 1.8, w * (1 - t) ** .7)
        for t in np.linspace(0, 1, seg + 1)]
    for A, B in zip(P, P[1:]):
        q = [(A[0] - s * A[3], A[1], A[2] + c * A[3]), (A[0] + s * A[3], A[1], A[2] - c * A[3]),
            (B[0] + s * B[3], B[1], B[2] - c * B[3]), (B[0] - s * B[3], B[1], B[2] + c * B[3])]
        for t in ((0, 1, 2), (0, 2, 3)):
            if t == (0, 2, 3) and B[3] < 1e-6: continue
            g = np.cross(np.subtract(q[t[1]], q[t[0]]), np.subtract(q[t[2]], q[t[0]]))
            t = t if g @ (c * (1 - up), up, s * (1 - up)) > 0 else t[::-1]
            V += [q[i] for i in t]; N += [(c * (1 - up), up, s * (1 - up))] * 3; U += [((i in (1, 2)) * w * 2, q[i][1]) for i in t]
    return raw(p, mat, V, N, U)
@model('town', 1.7, 1.9, 1.7)
def susuki_clump(p):
    # мискант: длинные дуги листьев и метёлки
    R = random.Random(2)
    for i in range(26):
        a = i * 2.4
        r = R.uniform(.02, .16)
        blade(p, ('leaf', 'susuki', 'leafDark')[i % 3], r * math.cos(a), r * math.sin(a), a + R.uniform(-.4, .4), R.uniform(.9, 1.35),
            .011, R.uniform(.35, .5), 4, .28)
    for i in range(9):
        a = i * 2.4 + .7
        h = R.uniform(1.35, 1.7)
        L = R.uniform(.12, .4)
        c, s = math.cos(a), math.sin(a)
        f = lambda t: np.array((c * (.05 + L * t ** 2), h * t, s * (.05 + L * t ** 2)))
        p.tube('susuki', [f(t) for t in (0, .55, 1)], [.006, .004], 3, cap=False)
        for k in range(8):      # метёлка клонится по ветру
            with p.at(*f(.9 + .1 * k / 7)):
                blade(p, 'susuki', 0, 0, a + (k % 4 - 1.5) * .5, .3 - .012 * k, .014, .1 + .025 * k, 2, .35, .5)
@model('town', .55, .42, .55)
def grass_clump(p):
    R = random.Random(9)
    for i in range(40):
        a = i * 2.4
        r = R.uniform(.0, .16)
        blade(p, ('leaf', 'leafDark', 'leaf', 'susuki')[i % 4], r * math.cos(a), r * math.sin(a), a, R.uniform(.22, .42), .0075,
            R.uniform(.05, .22), 2, .1)
