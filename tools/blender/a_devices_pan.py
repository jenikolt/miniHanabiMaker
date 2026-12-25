# a_devices_pan.py — медный таз для накатки звёзд: кованая чаша на наклонной оси, станок с ручным приводом, миски, кисти и совки.

def hammer(R, n, size, depth, seed=1):
    """Следы молотка: высота в точках R (…,3) от ближайшего удара; n — направления ударов по чаше."""
    G = np.random.default_rng(seed)
    a = np.arange(n) * 2.399963
    r = np.sqrt((np.arange(n) + .5) / n)
    C = np.stack([r * np.cos(a), r * np.sin(a)], 1) + G.normal(0, .012, (n, 2))
    q = np.asarray(R).reshape(-1, 2)
    w = np.zeros(len(q))  # мягкий минимум: гребни между вмятинами скруглены
    for i in range(0, n, 64): w += np.exp(-70 * np.sqrt(((q[:, None] - C[None, i:i + 64]) ** 2).sum(2))).sum(1)
    d = np.maximum(-np.log(w + 1e-30) / 70 + .008, 0)
    k = np.clip(d / size, 0, 1)
    return (-depth * (1 - k * k)).reshape(np.shape(R)[:-1])

def forged(p, mat, prof, seg, dents, size, depth, inside, M=None, seed=1):
    """Кованая поверхность вращения: профиль [(r, y)] гладко, вмятины сдвигают точки и наклоняют нормали."""
    P = np.array(prof, float)
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    L /= L[-1]
    T = unit(np.gradient(P, L, axis=0))
    def pt(i, a):  # i — доля длины профиля, a — угол
        r, y = np.interp(i, L, P[:, 0]), np.interp(i, L, P[:, 1])
        tr, ty = np.interp(i, L, T[:, 0]), np.interp(i, L, T[:, 1])
        nr, ny = (-ty, tr) if inside else (ty, -tr)
        h = hammer(np.stack([i * np.cos(a), i * np.sin(a)], -1), dents, size, depth, seed)
        return np.stack([(r + nr * h) * np.cos(a), y + ny * h, -(r + nr * h) * np.sin(a)], -1)
    a = np.arange(seg) * 2 * PI / seg
    I, A = np.meshgrid(L, a, indexing='ij')
    e = 2e-3
    V = pt(I, A)
    N = unit(np.cross(pt(I, A + e) - pt(I, A - e), pt(np.minimum(I + e, 1), A) - pt(np.maximum(I - e, .001), A)))
    if inside: N = -N
    k = len(L)
    F, UV = [], []
    u = lambda i, j: (V[i, j, 0], V[i, j, 2])
    for i in range(k - 1):
        for j in range(seg):
            q = (j + 1) % seg
            f = [(i, j), (i + 1, j), (i + 1, q), (i, q)]
            if inside: f = f[::-1]
            F.append([x * seg + y for x, y in f])
            UV.append([u(*x) for x in f])
    W = V.reshape(-1, 3)
    f0 = W[F[seg]]
    want = N.reshape(-1, 3)[F[seg][0]]
    if np.cross(f0[1] - f0[0], f0[2] - f0[0]) @ want < 0: F, UV = [f[::-1] for f in F], [q[::-1] for q in UV]
    return p.add(W, F, mat, UV, M, N.reshape(-1, 3))

@model('devices')
def pan(p):
    # станок: пол y=0, ось таза выходит в точке (0, .42, 0), наклон 28° к мастеру (+Z)
    Y, TILT = .42, 28
    for s in (-1, 1):
        p.box('cedarDark', .075, .06, .74, s * .29, 0, -.06, r=.008)
        p.box('cedar', .062, .47, .07, s * .29, .055, -.24, r=.008)
        p.box('cedar', .06, .25, .066, s * .29, .055, .14, r=.008)
        p.rod('cedar', (s * .29, .1, .2), (s * .29, .44, -.24), .021, seg=8, bev=.004)
        for y, z in ((.09, -.24), (.09, .14), (.46, -.24)): p.cyl('iron', .011, .01, s * .29 + s * .032, y, z, seg=6, axis='x')
    p.box('cedar', .56, .06, .055, 0, .12, .14, r=.007)
    p.box('cedar', .56, .07, .06, 0, .1, -.24, r=.007)
    p.box('cedar', .56, .075, .06, 0, .4, -.24, r=.007)
    with p.at(0, Y, 0, rx=TILT):
        p.box('cedarDark', .56, .06, .12, 0, -.235, .02, r=.01)
        p.lathe('iron', [(.05, -.18), (.056, -.17), (.056, -.15), (.032, -.14), (.03, -.1)], seg=20)
        for a in range(4): p.cyl('iron', .008, .012, .04 * math.cos(a * PI / 2 + .78), -.172, .04 * math.sin(a * PI / 2 + .78), seg=6)
    # большое ведущее колесо с ручкой: справа за тазом, ремень идёт на шкив под тазом
    U = np.array(rot(rx=TILT).to_3x3())
    c = U @ np.array((.52, -.115, -.03)) + (0, Y, 0)
    p.box('cedar', .05, c[1] + .03, .05, .52, 0, c[2] - .07, r=.006)
    p.box('cedarDark', .24, .05, .09, .46, 0, c[2] - .07, r=.006)
    p.rod('iron', c - U @ np.array((0, .07, 0)), c + U @ np.array((0, .05, 0)), .012, seg=10)
    w = p.node('wheel', *c, rx=TILT)
    with w.at(*c, rx=TILT):
        w.lathe('cedar', [(.128, -.018), (.15, -.016), (.144, -.004), (.144, .004), (.15, .016), (.128, .018), (.125, 0),
            (.128, -.018)], seg=24, cap=False)
        for i in range(3):
            with w.at(ry=i * 60): w.box('cedar', .26, .016, .03, 0, -.008, 0, r=.004)
        w.cyl('cedarDark', .032, .05, 0, -.025, 0, seg=16)
        w.rod('iron', (.09, 0, 0), (.09, .03, 0), .006, seg=8)
        w.lathe('cypress', [(.012, .03), (.016, .036), (.013, .07), (.017, .105), (.013, .115), (.002, .118)], .09, 0, 0, 12)
    r1, r2, belt = .144, .07, []
    with p.at(0, Y, 0, rx=TILT):
        for a in np.linspace(-98, 98, 14) * D2R: belt.append((.52 + r1 * math.cos(a), -.115, -.03 - r1 * math.sin(a)))
        for a in np.linspace(98, 262, 11) * D2R: belt.append((r2 * math.cos(a), -.115, -r2 * math.sin(a)))
        p.tube('rope', belt, [.005, .005], 5, wrap=True)
    # чаша
    d = p.node('drum', 0, Y, 0, rx=TILT)
    B = np.array([(.0, 0), (.1, .003), (.19, .014), (.265, .038), (.325, .078), (.366, .135), (.389, .2), (.397, .262)])
    S = spline(B, 4)
    with d.at(0, Y, 0, rx=TILT):
        forged(d, 'copper', S[2:], 64, 210, .085, .0046, True)
        forged(d, 'copper', [(r + .0095 * min(1, r / .3), y - .0105 * (1 - .75 * min(1, y / .26))) for r, y in spline(B, 2)[1:]], 40,
            170, .1, .004, False, seed=4)
        r0, y0 = S[2]
        d.lathe('copper', [(r0 + .002, y0 + .0006), (r0 * .5, y0 + .0002), (.0003, 0)], seg=24, cap=False)
        d.lathe('copper', [(.0001, -.0104), (.1, -.0098)], seg=40, cap=False)
        a = np.arange(64) * 2 * PI / 64  # закатанный край с лёгкой волной
        rim = [(.4045 * math.cos(t), .264 + .0016 * math.sin(3 * t + 1) + .0009 * math.sin(11 * t), -.4045 * math.sin(t)) for t in a]
        d.tube('copper', rim, [.0085, .0085], 7, wrap=True)
        # дно: накладка на заклёпках, шкив, ступица
        d.lathe('iron', [(.035, -.13), (.066, -.128), (.066, -.122), (.058, -.115), (.066, -.108), (.066, -.102), (.04, -.1),
            (.036, -.03), (.06, -.022), (.12, -.012), (.122, -.006)], seg=28)
        for i in range(8): d.ball('copper', .008, .1 * math.cos(i * PI / 4), -.0135, .1 * math.sin(i * PI / 4), sy=.6, seg=6, n=3)
        for i in range(8):
            d.ball('copper', .0075, .075 * math.cos(i * PI / 4), .0035, .075 * math.sin(i * PI / 4), sy=.55, seg=10, n=4, a0=0)
        # шов клёпки по стенке и две скобы на краю
        for i in range(7):
            r, y = np.interp(i / 6, np.linspace(0, 1, len(S)), S[:, 0]), np.interp(i / 6, np.linspace(0, 1, len(S)), S[:, 1])
            i > 3 and d.ball('copper', .006, r - .001, y + .002, 0, sy=.8, seg=8, n=5)
        for s in (0, 180):
            with d.at(ry=s + 40):
                d.pipe('iron', [(.4, .2, -.05), (.44, .2, -.05), (.44, .2, .05), (.4, .2, .05)], .006, .02, 7)
                for z in (-.05, .05): d.box('copper', .006, .034, .03, .3985, .183, z, r=.002, rz=-8)

def straw_ring(p, R, r, seg=44, turns=4, mat='straw', seed=1, lobes=3, stray=10):
    """Свитое из соломы кольцо: жгуты по винту (turns оборотов целиком), перевязки, торчащие стебли."""
    G = random.Random(seed)
    a = np.arange(seg) * 2 * PI / seg
    for q in range(lobes):
        W = []
        for t in a:
            b = t * turns + q * 2 * PI / lobes
            k, f = r * .47 * (1 + .05 * math.sin(t * 7 + q)), r * (.55 + .03 * math.sin(t * 5 + q * 2))
            o = np.array((R + k * math.cos(b), r + k * math.sin(b)))
            ring_ = [o + f * np.array((math.cos(b + e), math.sin(b + e))) for e in np.arange(7) * PI / 3.5]
            W.append([(x * math.cos(t), y, -x * math.sin(t)) for x, y in ring_])
        p.loft(mat, W, wrap=True)
        for e in (-.45, .5):  # отдельные стебли бороздят жгут
            P = []
            for t in a:
                b = t * turns + q * 2 * PI / lobes
                x, y = R + r * .47 * math.cos(b) + r * .575 * math.cos(b + e), r + r * .47 * math.sin(b) + r * .575 * math.sin(b + e)
                P.append((x * math.cos(t), y, -x * math.sin(t)))
            p.tube(mat, P, [.0011, .0011], 3, wrap=True)
    for i in range(stray):
        t = G.uniform(0, 2 * PI)
        c, s = math.cos(t), -math.sin(t)
        A = np.array(((R + r * .5) * c, r * G.uniform(1.0, 1.6), (R + r * .5) * s))
        D = np.array((-s, G.uniform(.1, .5), c)) * G.choice((-1, 1)) + np.array((c, 0, s)) * G.uniform(.2, .8)
        D[1] = abs(D[1])
        p.rod(mat, A, A + D * r * 1.6, .0011, .0006, 3)
    for i in range(3):
        t = 2 * PI * i / 3 + .4
        with p.at(R * math.cos(t), r, -R * math.sin(t), ry=t / D2R):
            for z in (-.0035, 0, .0035):
                p.tube('rope', [(r * 1.06 * math.cos(e), r * 1.0 * math.sin(e), z) for e in np.arange(12) * PI / 6], [.0017, .0017], 4,
                    wrap=True)
    return p

@model('devices')
def ball_ring(p): straw_ring(p, .083, .0185, seed=2, stray=12)

@model('devices')
def bowl_ring(p): straw_ring(p, .108, .022, seg=48, turns=5, seed=5, stray=14)

@model('devices')
def powder_bowl(p):
    R = [(.032, 0), (.034, .002), (.033, .008), (.045, .012), (.066, .026), (.079, .045), (.084, .058), (.0852, .0605), (.0835, .062),
        (.0805, .06)]
    p.lathe('ceramicBrown', R + [(.075, .046), (.062, .03), (.04, .018), (.0001, .015)], seg=36)
    h = p.node('heap', 0, .046, 0)
    n, k = 32, 9
    rings = []
    for i in range(k):
        t = 1 - i / (k - 1)
        ring_ = []
        for j in range(n):
            a = -2 * PI * j / n
            r = .0775 * t
            x, z = r * math.cos(a), r * math.sin(a)
            y = .0475 + .021 * (1 - t ** 1.6) + .0035 * noise.noise((x * 45, z * 45, 1)) * min(1, 3 * (1 - t))
            d = math.hypot(x - .026, z - .024)  # след совка
            ring_.append((x, y - .012 * max(0, 1 - (d / .034) ** 2), z))
        rings.append(ring_)
    h.loft('charge', rings, False, False)

@model('devices')
def brush(p):
    # кисть-метёлка: стоит щетиной вниз, концы щетины y=0, рукоять вверх
    p.lathe('cypress', [(.0085, .105), (.0115, .112), (.0105, .15), (.0085, .2), (.0105, .245), (.012, .262), (.008, .272),
        (.001, .274)], seg=12)
    G = random.Random(3)
    p.lathe('straw', [(.024, .004), (.027, .02), (.02, .062), (.013, .1), (.012, .112)], seg=14, cap=0.5)
    for i in range(46):
        a, r = i * 2.4, .026 * math.sqrt((i + .5) / 46)
        c, s = math.cos(a), math.sin(a)
        p.rod('straw', (c * (.008 + r * .25), .1, s * (.008 + r * .25)), (c * r * 1.25, G.uniform(0, .007), s * r * 1.25), .0016, .001,
            4)
    for y in (.09, .0935, .097, .1005, .104): p.lathe('rope', [(.0135, y - .002), (.0155, y), (.0135, y + .002)], seg=12, cap=False)
    p.pipe('rope', [(0, .262, 0), (.014, .285, 0), (0, .31, 0), (-.014, .285, 0)], .0012, .012, 4, 3, True)

def scoop_body(p, mat, L=.1, w=.075, h=.032, handle=.13):
    """Совок: открытый жёлоб к +Z, рукоять назад."""
    t, k = .004, 9
    for side, q in ((1, 1), (-1, 1)):
        R = []
        for i in range(k):
            u = i / (k - 1)
            z = lerp(-L * .5, L * .5, u)
            f = min(1, .55 + u * 1.2)
            lip = h * (1 - .72 * u ** 2.2)
            A = np.linspace(-1, 1, 15)
            o = 0 if side > 0 else t
            R.append([(a * (w / 2 * f - o), o + (lip - o * .4) * abs(a) ** 3.2, z + (o if i == 0 else 0)) for a in A])
        surf(p, mat, R, (0, h * 3, 0), side > 0)
    # кромка между внутренней и наружной сторонами
    for u0, seq in ((0, None),):
        E = []
        for i in range(k):
            u = i / (k - 1)
            E.append((lerp(-L * .5, L * .5, u), w / 2 * min(1, .55 + u * 1.2), h * (1 - .72 * u ** 2.2)))
        for s in (-1, 1): p.tube(mat, [(s * (x - t * .45), y, z) for z, x, y in E], [t * .62, t * .62], 6)
        z, x, y = E[-1]
        p.tube(mat, [(a * (x - t * .4), .0018 + y * abs(a) ** 3.2, z) for a in np.linspace(-1, 1, 13)], [.0022, .0022], 5)
    p.prism(mat, [(a * w * .275, .001 + (h - .001) * abs(a) ** 3.2) for a in np.linspace(-1, 1, 13)]
        + [(w * .24, h * 1.06), (-w * .24, h * 1.06)], .007, 0, 0, -L * .5, axis='z', b=.002)
    p.lathe(mat, [(.0095, 0), (.008, .02), (.0085, handle * .7), (.0105, handle * .92), (.007, handle), (.001, handle + .001)],
        M=move(0, h * .55, -L * .5) @ rot(rx=-90 + 12), seg=10)
    return p

@model('devices')
def scoop(p): scoop_body(p, 'cypress')

@model('devices')
def scoop_charge(p):
    scoop_body(p, 'cedar', .11, .085, .036, .12)
    G = random.Random(8)
    R = []
    for i in range(7):
        t = 1 - i / 6
        R.append([(.033 * t * math.cos(a), .012 + .021 * (1 - t * t)
            + .003 * noise.noise((math.cos(a) * t * 3, math.sin(a) * t * 3, 2)), -.008 - .042 * t * math.sin(a))
            for a in np.arange(18) * PI / 9])
    p.loft('charge', R, False, False)
    for i in range(44):
        a, r = i * 2.4, math.sqrt((i + .5) / 44)
        x, z = .034 * r * math.cos(a), -.008 + .044 * r * math.sin(a)
        p.ball('charge', G.uniform(.0035, .0052), x, .013 + .021 * (1 - r * r) + G.uniform(0, .002), z, seg=6, n=4)

@model('devices')
def mallet(p):
    # лежит: боёк поперёк (ось X), рукоять вдоль −Z
    r = .024
    p.lathe('cedarDark', [(r * .82, -.048), (r * .97, -.044), (r, -.03), (r * .96, 0), (r, .03), (r * .97, .044), (r * .82, .048)],
        M=move(0, r, 0) @ rot(rz=-90), seg=20)
    p.lathe('cypress', [(.0078, 0), (.0072, .05), (.0085, .13), (.011, .19), (.0095, .206), (.004, .211), (.001, .2115)],
        M=move(0, r, .012) @ rot(rx=-93), seg=12)
    p.lathe('cypress', [(.009, 0), (.009, .003), (.001, .005)], M=move(0, r, r - .002) @ rot(rx=90), seg=10)
    for s in (-1, 1):
        p.lathe('rope', [(r * .99, -.003), (r * 1.08, 0), (r * .99, .003)], M=move(s * .034, r, 0) @ rot(rz=-90), seg=20, cap=False)
