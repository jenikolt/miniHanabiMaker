# a_devices_shell.py — шар и оклейка: половинки из слоёв бумаги, горшок клея, полосы, фитиль, бирка, лоток звёзд, поддон, запальник.
RI, WALL = .16, .008  # внутренний радиус шара и стенка

def shell_half(p, up=True, seed=1, hole=0):
    """Половинка шара. up — чаша краем вверх (низ y=0, срез y=RI+WALL), иначе купол краем на y=0."""
    Ro, n = RI + WALL, 64
    G = np.random.default_rng(seed)
    W = lambda V: V * (1, 1, 1) + (0, Ro, 0) if up else V * (1, -1, -1)
    a = np.arange(n) * 2 * PI / n
    dirs = unit(G.normal(size=(34, 3)) * (1, .7, 1) - (0, .55, 0))  # листы-заплатки: каждый чуть приподнят своим краем
    turn = [unit(np.cross(d, G.normal(size=3))) for d in dirs]
    def relief(D):
        h = np.zeros(D.shape[:-1])
        for d, u in zip(dirs, turn):
            v = np.cross(d, u)
            m = np.maximum(np.abs(D @ u) / .46, np.abs(D @ v) / .3)
            on = (D @ d > .2)
            h = np.where(on, np.maximum(h, 0) + .00075 * (1 / (1 + np.exp((m - 1) * 46))) - .0002 * on, h)
        for k, w in ((7, .0011), (15, .0006)):
            h += w * np.sin(D[..., 0] * k + seed) * np.sin(D[..., 1] * k * 1.3 + 2) * np.sin(D[..., 2] * k * .9 + seed * 2)
        return h
    def side(inside, rows):
        t = np.linspace(0, 1, rows) ** .9 * (PI / 2 - .02)
        if hole: t = np.linspace(hole / Ro, 1.35, rows - 2).tolist() + [1.45, PI / 2 - .02]
        t = np.array(t)
        def pt(A, T):
            D = np.stack([np.sin(T) * np.cos(A), -np.cos(T), -np.sin(T) * np.sin(A)], -1)
            return D * ((RI - relief(D) * .8) if inside else (Ro + relief(D)))[..., None]
        T, A = np.meshgrid(t, a, indexing='ij')
        V, e = pt(A, T), 1e-2
        N = np.cross(pt(A + e, T) - pt(A - e, T), pt(A, T + e) - pt(A, T - e))
        N = unit(np.where(np.linalg.norm(N, axis=-1, keepdims=True) < 1e-9, V, N))
        if (N * V).sum() > 0 if inside else (N * V).sum() < 0: N = -N
        N[t < 1e-6] = (0, 1 if inside else -1, 0)
        F, UV = [], []
        for i in range(len(t) - 1):
            for j in range(n):
                q = (j + 1) % n
                f = [(i, j), (i, q), (i + 1, q), (i + 1, j)]
                P = [V[x] for x in f]
                if np.cross(P[2] - P[0], P[3] - P[1]) @ N[i + 1, j] < 0: f = f[::-1]
                F.append([x * n + y for x, y in f])
                UV.append([(V[x][0] * 1.2, V[x][2] * 1.2) for x in f])
        S = np.array((1, 1, 1) if up else (1, -1, -1))
        p.add(W(V.reshape(-1, 3)), F, 'paperShell', UV, None, N.reshape(-1, 3) * S)
    side(False, 11)
    side(True, 10)
    # верхние листы бумаги: отдельные лоскуты, края чуть отогнуты
    def patch(d, u, wu, wv, mat, inside):
        v, nu, nv = np.cross(d, u), 7, 5
        P, N = [], []
        for i in range(nu):
            for j in range(nv):
                a_, b_ = 2 * i / (nu - 1) - 1, 2 * j / (nv - 1) - 1
                rag = 1 + .05 * noise.noise((d[0] * 9 + a_ * 2.2, d[2] * 9 + b_ * 2.2, seed))
                D = unit(d + u * a_ * wu * rag + v * b_ * wv * rag)
                rim = i in (0, nu - 1) or j in (0, nv - 1)
                t = (.0004 if rim else .0014) + (relief(D) * (.8 if inside else 1))
                P.append(D * (RI - t if inside else Ro + t))
                e = unit(D + (u * a_ * (abs(a_) > .99) + v * b_ * (abs(b_) > .99)) * .75 * (-1 if inside else 1))
                N.append(-e if inside else e)
        P, N = np.array(P), np.array(N)
        keep = P[:, 1] < -.004
        F = [[i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1] for i in range(nu - 1) for j in range(nv - 1)]
        F = [f for f in F if keep[f].all()]
        if F and np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][2]] - P[F[0][0]]) @ N[F[0][0]] < 0: F = [f[::-1] for f in F]
        g = lambda i: ((i // nv) * wu * RI * 2 / (nu - 1), (i % nv) * wv * RI * 2 / (nv - 1))
        F and p.add(W(P), F, mat, [[g(i) for i in f] for f in F], None, N * (np.array((1, 1, 1)) if up else np.array((1, -1, -1))))
    for i in range(26 if up else 21):
        inside = up and i % 3 < 2
        a_, e_ = i * 2.399963 + seed, math.asin(.1 + .84 * ((i * .7549 + .3) % 1))
        d = np.array((math.cos(a_) * math.cos(e_), -math.sin(e_), math.sin(a_) * math.cos(e_)))
        if hole and not up and d[1] < -.93: continue
        t = unit(np.cross(d, unit(G.normal(0, .25, 3) + (0, 1, 0))))
        patch(d, t, G.uniform(.26, .36), G.uniform(.17, .24), 'paperKraft' if i % 5 == 3 else 'paperShell', inside)
    # край: семь слоёв бумаги разной высоты, местами расслоены и надорваны
    L = 7
    S = []
    for j in range(n):
        q = []
        for i in range(L):
            r0, r1 = RI + WALL * i / L, RI + WALL * (i + 1) / L
            y = .0011 * noise.noise((math.cos(a[j]) * 4 + i * 3.7, math.sin(a[j]) * 4,
                seed)) + .0007 * noise.noise((math.cos(a[j]) * 19 + i * 5.1, math.sin(a[j]) * 19, seed))
            y -= .0013 * abs(i - 3) / 3
            q += [(r0 + .0001, y - .0009), (r0 + .0002, y), (r1 - .0002, y + .0001), (r1 - .0001, y - .0009)]
        q = [(RI - .0009, -.011)] + q + [(Ro + .0009, -.011)]
        S.append([(r * math.cos(a[j]), y, -r * math.sin(a[j])) for r, y in q])
    p.loft('paperShell', W(np.array(S).reshape(-1, 3)).reshape(n, -1, 3) if up else W(np.array(S).reshape(-1, 3)).reshape(n, -1, 3),
        False, False, wrap=True, closed=False)

@model('devices', .336, .168, .336)
def bowl_half(p): shell_half(p, True, 1)

@model('devices', .336, .168, .336)
def lid_half(p):
    shell_half(p, False, 7, .02)
    p.lathe('paperKraft', [(.022, RI + WALL - .003), (.021, RI + WALL + .0012), (.009, RI + WALL + .002), (.008, RI + WALL - .004)],
        seg=18, cap=False)

@model('devices', .24, .05, .17)
def star_tray(p):
    w, h, d, t = .24, .05, .17, .009
    p.box('cypress', w - .012, .006, d - .012, 0, .004, 0, r=.001)
    for s in (-1, 1):
        p.box('cypress', w, h, t, 0, 0, s * (d - t) / 2, r=.0022)
        p.box('cypress', t, h, d - t * 2 + .001, s * (w - t) / 2, 0, 0, r=.0022)
        for x in (-1, 1):
            for y in (.012, .025, .038):
                p.cyl('bamboo', .0017, .0012, x * (w / 2 - t / 2), y, s * d / 2 - (.0012 if s < 0 else 0), seg=6, axis='z', b=0)
        p.box('cedar', .05, .006, .0025, s * 0, .036, s * (d / 2 + .0005), r=.001)

@model('devices')
def paste_pot(p):
    P = [(.05, 0), (.053, .003), (.056, .01), (.07, .03), (.0755, .055), (.071, .082), (.064, .093), (.067, .1), (.0685, .1035),
        (.066, .1055), (.061, .1), (.058, .092)]
    p.lathe('ceramicBrown', P + [(.066, .076)], seg=36, cap=0.5)
    R = []
    for i in range(6):
        t = 1 - i / 5
        R.append([(.067 * t * math.cos(a), .074 + .0035 * noise.noise((math.cos(a) * t * 2.2, math.sin(a) * t * 2.2, 5)),
            -.067 * t * math.sin(a)) for a in np.arange(24) * PI / 12])
    p.loft('paste', R, False, False)
    p.hose('paste', [(.02, .1035, .062), (.022, .106, .067), (.024, .095, .0735), (.026, .078, .0765), (.027, .066, .0762)], .0042, 6,
        3)
    b = p.node('brush', -.012, .06, 0, rx=-14, rz=24)
    with b.at(-.012, .06, 0, rx=-14, rz=24):
        b.box('cypress', .05, .034, .009, 0, .05, 0, r=.003, top=(.62, 1))
        b.prism('cypress', [(-.012, .08), (.012, .08), (.009, .1), (.008, .16), (.011, .195), (.006, .206), (-.006, .206),
            (-.011, .195), (-.008, .16), (-.009, .1)], .009, axis='z', b=.003)
        b.box('straw', .048, .05, .008, 0, .004, 0, r=.002, top=(1.0, 1))
        for y in (.053, .058, .063): b.box('rope', .0515, .0028, .0112, 0, y, 0, r=.0011)

@model('devices')
def paper_strips(p):
    G = random.Random(5)
    y = 0
    for i in range(13):
        m = 'paperKraft' if i % 4 != 2 else 'paperWashi'
        a, x, z = G.gauss(0, 3.2) + (18 if i > 10 else 0), G.gauss(0, .003), G.gauss(0, .004)
        curl = G.uniform(.0, .004) + (.012 if i > 10 else 0)
        n, L, w = 7, .155, .036
        with p.at(x, y, z, ry=a):
            S = [[(L * (k / (n - 1) - .5), curl * abs(2 * k / (n - 1) - 1) ** 3 + e, s) for s,
                e in ((-w / 2, 0), (w / 2, 0), (w / 2, .0009), (-w / 2, .0009))] for k in range(n)]
            p.loft(m, S)
        y += .0011

@model('devices')
def fuse(p):
    # стоит на верхушке шара: низ y=0, вверх — обмотанный бумагой запал, вокруг виток шнура с узлом
    p.lathe('paperKraft', [(.017, -.002), (.016, .002), (.0095, .006), (.0088, .012), (.0092, .06), (.0084, .064)], seg=16)
    for y in np.arange(.016, .058, .0075):
        p.lathe('paperWashi', [(.0091, y), (.0097, y + .001), (.0097, y + .0055), (.0091, y + .0066)], seg=14, cap=False)
    p.hose('rope', [(0, .058, 0), (.001, .075, .001), (.006, .09, .002), (.004, .105, .004), (-.004, .118, .004), (-.003, .128, .002)],
        .0032, 7, 4)
    for i in range(3): coil(p, 'rope', (0, .008 + i * .0032, 0), (0, .0112 + i * .0032, 0), .0108, .0016, 1, 14, 5)
    p.ball('rope', .0042, .0115, .013, .004, seg=8, n=6)
    for e in ((.03, .002, .022), (.034, .001, -.004)):
        p.hose('rope', [(.0115, .013, .004), (.018, .014, .008 * (1 if e[2] > 0 else -.2)), (.025, .007, e[2] * .7), e], .0016, 5, 4)

@model('devices')
def ribbon_tag(p):
    # висит: низ бирки y=0, лицо к +Z; узел face — лист для надписи, UV 0..1
    w, h = .042, .092
    out = [(-w / 2, 0), (w / 2, 0), (w / 2, h - .012), (w / 2 - .012, h), (-w / 2 + .012, h), (-w / 2, h - .012)]
    plate(p, 'cypress', out, [circle(.0032, 0, h - .0105, 10)], .003)
    f = p.node('face', 0, .038, .0017)
    f.panel('paperWashi', w - .006, .07, 0, .0385, .0017, full=True)
    p.lathe('brass', [(.0032, 0), (.0056, .0004), (.0054, .0011), (.003, .0012)], 0, h - .0105, .0014, 14, 'z', cap=False)
    for s in (-1, 1):
        p.hose('clothRed', [(0, h - .0105, -.003 * s), (s * .003, h + .004, .003 * s), (s * .008, h + .022, .001),
            (s * .005, h + .04, 0), (0, h + .05, .001)], .0014, 5, 4)
        p.hose('clothRed', [(0, h + .05, .001), (s * .009, h + .062, 0), (s * .014, h + .055, .002), (s * .006, h + .049, .003),
            (0, h + .05, .002)], .0014, 5, 4)
        p.hose('clothRed', [(0, h + .05, .002), (s * .008, h + .042, .005), (s * .016, h + .028, .004)], [.0014, .0014, .0018], 5, 3)
    p.ball('clothRed', .0036, 0, h + .05, .0015, seg=8, n=6)

@model('devices', .9, .06, .6)
def drying_tray(p):
    w, d = .9, .6
    for s in (-1, 1):
        p.box('cypress', w, .05, .022, 0, .01, s * (d / 2 - .011), r=.004)
        p.box('cypress', .022, .05, d - .042, s * (w / 2 - .011), .01, 0, r=.004)
        p.box('cedar', .05, .012, d - .02, s * .3, 0, 0, r=.003)
        for z in (-1, 1): p.box('cedar', .09, .012, .026, s * (w / 2 - .047), .0495, z * (d / 2 - .014), r=.002)
    p.box('cypress', .016, .014, d - .04, 0, .011, 0, r=.002)
    for i in range(43):
        x = -.42 + .84 * i / 42
        p.tube('steel', [(x, .0275, -d / 2 + .02), (x, .0275 - .001 * math.sin(i), 0), (x, .0275, d / 2 - .02)], [.0011, .0011], 3)
    for i in range(28):
        z = -.27 + .54 * i / 27
        p.tube('steel', [(-w / 2 + .02, .029, z), (w / 2 - .02, .029, z)], [.0011, .0011], 3)

@model('devices')
def mortar_lighter(p):
    # стоит: низ шеста y=0, тлеющий конец (узел tip) вверху
    for i in range(5):
        p.lathe('bamboo', [(.0125, .0 + i * .2), (.0145, .004 + i * .2), (.0122, .012 + i * .2), (.0118, .19 + i * .2),
            (.0138, .197 + i * .2)], seg=12)
    p.lathe('iron', [(.0135, .93), (.015, .935), (.015, .985), (.0135, .99)], seg=12, cap=False)
    coil(p, 'rope', (0, .82, 0), (0, .93, 0), .0135, .003, 12, 10, 4)
    t = p.node('tip', 0, 1.06, 0)
    for q in range(3):
        t.tube('rope', [((.0085 - .003 * (i / 12)) * math.cos(i * .7 + q * 2.09), .985 + i * .0065,
            (.0085 - .003 * (i / 12)) * math.sin(i * .7 + q * 2.09)) for i in range(13)], [.0078, .0078, .0055], 6)
    t.ball('ember', .0125, 0, 1.066, 0, sy=1.35, seg=10, n=7)
    for i in range(5): t.ball('charge', .0055, .01 * math.cos(i * 1.26), 1.054 + .002 * (i % 2), .01 * math.sin(i * 1.26), seg=6, n=4)
