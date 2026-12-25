# b_tw_parts.py — черепичные крыши, решётчатые окна и стены для домов, пагоды, лодки.
PITCH = .27   # шаг черепицы на текстуре: 4 волны на 1.08 м, гребень в 0.68…1 шага
def slope_y(yr, rise, sag=.18, lift=0.0, half=1.0):
    return lambda x, v: yr - rise * (v * (1 + sag) - sag * v * v) + lift * min(1, abs(x) / half) ** 3 * v * v
def tiles(p, half, vs, P, L, segs=2, wave=True, ends=True, mat='roofTile', edge=.07, cols=None, discs=True):
    """Скат: x вдоль конька в [-half, half]; vs(x) — где столбец начинается (0 — конёк); P(x, v) — точка; L — длина ската.
    Развёртка под рисунок сан-гавара.
    wave — валики настоящей формой, иначе плоский лист (рельеф даёт карта нормалей) из cols столбцов."""
    n = max(2, round(2 * half / PITCH)) if wave else cols or 4
    w = 2 * half / n
    prof = ((0, 0), (.66, 0), (.84, .042)) if wave else ((0, 0),)
    du = PITCH if wave else w
    X = [((i + a) * w - half, h, (i + a) * du) for i in range(n) for a, h in prof] + [(half, 0, n * du)]; V, UV, m = [], [], len(X)
    for j in range(segs + 1):
        for x, h, u in X:
            a = vs(x)
            v = lerp(a, 1, j / segs)
            q = P(x, v)
            V.append((q[0], q[1] + h * (1 if v > .001 else .3), q[2]))
            UV.append((u, -v * L))
    F = [[j * m + i, (j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1] for j in range(segs) for i in range(m - 1)]
    V = np.array(V)
    up = sum(np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])[1] for f in F)
    p.add(V, F if up > 0 else [f[::-1] for f in F], mat, [[UV[i] for i in (f if up > 0 else f[::-1])] for f in F])
    if not ends: return p
    # кромка: полоса под каждым столбцом и круглый щиток на гребне
    E = [np.array(P(x, 1)) + (0, h, 0) for x, h, _ in X]; o = unit((np.array(P(0, 1)) - np.array(P(0, .8))) * (1, 0, 1)); k = len(prof)
    def face(pts, m='roofRidge'):
        A = np.array(pts); s = np.cross(A[1] - A[0], A[2] - A[0]) @ o; p.add(A if s > 0 else A[::-1], [list(range(len(A)))], m)
    if not discs:
        face([np.array(P(-half, 1)) - (0, edge, 0), np.array(P(half, 1)) - (0, edge, 0), E[-1],
            E[0]]) if not wave and cols == 1 else [face([np.array(P(X[i][0], 1)) - (0, edge, 0), np.array(P(X[j][0], 1)) - (0, edge, 0),
            E[j], E[i]]) for q in range(4) for i, j in ((len(X) // 4 * q, len(X) - 1 if q == 3 else len(X) // 4 * (q + 1)),)]
    for i in range(0, len(X) - 1 if discs else 0, k):
        lo = [np.array(P(X[j][0], 1)) - (0, edge, 0) for j in (i, i + k)]; face([lo[0], lo[1], *E[i:i + k + 1][::-1]])
    if wave:
        r = np.cross((0, 1, 0), o)
        for i in range(2, len(X) if discs else 0, 3):
            c = E[i] + o * .012 - (0, .022, 0)
            face([c + (r * math.cos(t) + np.array((0, 1, 0)) * math.sin(t)) * .05 for t in np.arange(5) * PI * .4])
    return p
def soffit(p, half, vs, P, mat='beam', dy=.09, n=4, segs=1):
    """Подшивка снизу: лицом вниз."""
    X = np.linspace(-half, half, n + 1)
    surf(p, mat, [[np.array(P(x, lerp(vs(x), 1, j / segs))) - (0, dy, 0) for x in X] for j in range(segs + 1)], np.array(P(0, .5))
        + (0, 5, 0))
    return p
def ridge(p, a, b, r=.09, h=.16, oni=True, mat='roofRidge', seg=5):
    """Конёк: слои черепицы, круглый верх, щитки-онигавара по концам."""
    a, b = np.array(a, float), np.array(b, float); u = unit(b - a); s = unit(np.cross(u, (0, 1, 0))); up = np.array((0, 1., 0)); R = []
    pr = [(-r * 1.25, -.06), (r * 1.25, -.06), (r * 1.25, h * .3), (r * .85, h * .34), (r * .85, h * .7), (r * .6, h),
        (0, h + r * .35), (-r * .6, h), (-r * .85, h * .7), (-r * .85, h * .34), (-r * 1.25, h * .3)]
    p.loft(mat, [[q + s * x + up * y for x, y in pr] for q in (a, b)])
    if oni:
        for q, d in ((a, -u), (b, u)):
            M = Matrix((( *s,), (0, 1, 0), (*d,))).transposed().to_4x4()
            k = r / .09
            p.prism(mat, [(x * k, y * k) for x,
                y in ((-.2, -.12), (.2, -.12), (.2, .1), (.13, .2), (.1, .32), (.03, .27), (0, .42), (-.03, .27), (-.1, .32), (-.13,
                .2), (-.2, .1))], .07, b=.012, axis='z', M=Matrix.Translation(Vector(q + d * .03)) @ M)
    return p
def hipline(p, P, vk, r=.075, mat='roofRidge', n=3, up=.05):
    """Ребро крыши: труба по линии вальмы с приподнятым концом. P(t) — точка, t 0…1."""
    Q = [np.array(P(t)) + (0, up + (.05 if t > .95 else 0), 0) for t in np.linspace(0, 1, n + 1)]
    return p.tube(mat, [*Q, Q[-1] + unit(Q[-1] - Q[-2]) * .12 + (0, .05, 0)], [r] * len(Q) + [r * .75], 5, flat=1.2)

def gable_roof(p, W, D, y, rise, ox=.45, oz=.6, sag=.12, segs=2, x=0, z=0, wall='plasterWall', wave=True, oni=True, r=.09, full=False):
    """Двускатная крыша (киридзума): конёк вдоль X; W×D — стены, y — верх стен."""
    with p.at(x, 0, z):
        half, run = W / 2 + ox, D / 2 + oz
        rr = rise * run / (D / 2) * .97
        yr = y + rise
        f = slope_y(yr, rr, sag)
        L = math.hypot(run, rr)
        vs = lambda q: 0
        for s in (1, -1):
            P = lambda a, v, s=s: (a * s, f(a, v), run * v * s)
            tiles(p, half, vs, P, L, segs, wave and (s > 0 or full), discs=s > 0 or full, cols=4)
            soffit(p, half, vs, P, n=1, segs=2 if s > 0 else 1)
        for s in (-1, 1):   # фронтон, ветровые доски, черепица по краю
            G = [(-D / 2, y), (D / 2, y), (0, yr - .05)]
            V = [(s * W / 2, b, a) for a, b in G]
            p.add(V, [[0, 2, 1] if s > 0 else [0, 1, 2]], wall)
            for t in (-1, 1):
                Q = [(s * (half + .01), f(0, v) - .07, run * v * t) for v in (0, .5, 1)]
                p.loft('beam', [[(q[0] - s * .02, q[1] - .1, q[2]), (q[0] + s * .02, q[1] - .1, q[2]),
                    (q[0] + s * .02, q[1] + .07, q[2]), (q[0] - s * .02, q[1] + .07, q[2])] for q in Q])
                p.tube('roofRidge', [(s * (half - .03), f(0, v) + .04, run * v * t) for v in (0, .5, 1)], .065, 5)
            p.box('beam', .05, .22, .2, s * (half + .02), yr - .36, 0, r=0, top=(1, .5))
        ridge(p, (-half, yr + .02, 0), (half, yr + .02, 0), r, .2, oni)
    return yr
def hip_roof(p, W, D, y, rise, ox=.7, oz=.7, gh=None, vk=.45, sag=.2, lift=.12, segs=2, x=0, z=0, wave=True, side_wave=None, oni=True):
    """Вальмово-двускатная (иримоя) при vk>0, вальмовая при vk=0: gh — полудлина конька."""
    with p.at(x, 0, z):
        half, run = W / 2 + ox, D / 2 + oz
        rr = rise * run / (D / 2) * .95
        yr = y + rise
        gh = gh or max(.3, half - run * (1 - vk))
        L = math.hypot(run, rr)
        f = slope_y(yr, rr, sag, lift, half)
        vs = lambda a: 0 if abs(a) <= gh else vk + (abs(a) - gh) / (half - gh) * (1 - vk); g = slope_y(yr, rr, sag, lift, run)
        for s in (1, -1):
            P = lambda a, v, s=s: (a * s, f(a, v), run * v * s)
            tiles(p, half, vs, P, L, segs, wave, discs=s > 0)
            soffit(p, half, vs, P, n=4)
        out = lambda v: gh - (.14 if v <= vk + 1e-6 else 0) + (half - gh) * (v - vk) / (1 - vk); vz = lambda a: max(vk, abs(a) / run)
        for s in (1, -1):
            P = lambda a, v, s=s: (out(v) * s, g(a, v), -a * s)
            tiles(p, run, vz, P, L, segs, wave if side_wave is None else side_wave, cols=8)
            soffit(p, run, vz, P, n=4)
        for sx in (1, -1):
            for sz in (1, -1):
                hipline(p, lambda t: (sx * lerp(gh, half, t), f(lerp(gh, half, t), lerp(vk, 1, t)), sz * run * lerp(vk, 1, t)), vk)
            if vk > 0:
                b = f(0, vk) - .2
                p.add([(sx * (gh - .12), b, -run * vk), (sx * (gh - .12), b, run * vk), (sx * (gh - .12), yr - .04, 0)],
                    [[0, 2, 1] if sx > 0 else [0, 1, 2]], 'plasterWall')
                for sz in (1, -1):
                    p.loft('beam', [[(sx * (gh + .02) - e, q[0] + h, q[1]) for e,
                        h in ((-.02, -.18), (.02, -.18), (.02, .02), (-.02, .02))] for q in ((yr - .03, 0), (f(0, vk) + .02,
                        sz * run * vk))])
                    p.tube('roofRidge', [(sx * (gh - .02), f(0, v) + .05, sz * run * v) for v in (0, vk)], .065, 5)
        ridge(p, (-gh - .04, yr + .02, 0), (gh + .04, yr + .02, 0), .1, .24, oni)
    return yr
def eave_roof(p, W, d, y, drop, x=0, z=0, segs=1, ry=0, wave=True, discs=False):
    """Односкатный навес (хисаси) от стены (z) к +Z на вынос d."""
    with p.at(x, 0, z, ry=ry):
        P = lambda a, v: (a, y - drop * v, d * v)
        tiles(p, W / 2, lambda a: 0, P, math.hypot(d, drop), segs, wave, discs=discs)
        soffit(p, W / 2, lambda a: 0, P, n=1, dy=.07)
        p.box('roofRidge', W, .09, .08, 0, y - .02, .03, r=0)
        return p

# ---------- стены и окна ----------
def pane(p, mat, x, y, z, w, h):
    return p.add([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y + h, z), (x - w / 2, y + h, z)], [[0, 1, 2, 3]], mat)
def window(p, x, y, z, w, h, glow=True, nx=5, ny=0, mat='cedarDark', sill=True, bar=.028, back=None):
    """Окно: светящаяся бумага и решётка коси; z — плоскость стены."""
    pane(p, back or ('glowWindow' if glow else 'shoji'), x, y, z + .008, w, h)
    lattice(p, mat, w, h, nx, ny, x, y, z + .008, bar, .035, .05, .055)
    if sill: bars(p, 'beam', [(x, y - .035, z, w + .16, .06)], .1)
def shoji_row(p, x, y, z, w, h, n, glow, mat='cedar', kick=.28):
    """Ряд раздвижных сёдзи: n створок, glow — набор светящихся; низ — доска."""
    q = w / n
    for i in range(n):
        a = x - w / 2 + q * (i + .5)
        zz = z + .014 * (i % 2)
        pane(p, 'glowWindow' if i in glow else 'shoji', a, y + kick, zz + .004, q, h - kick)
        pane(p, 'cedar', a, y, zz + .006, q, kick)
        bars(p, mat, [(a - q / 2 + .02, y + h / 2, zz + .004, .04, h), (a + q / 2 - .02, y + h / 2, zz + .004, .04, h),
            (a, y + kick, zz + .004, q - .08, .04), (a, y + h - .02, zz + .004, q - .08, .04), (a, y + kick + (h - kick) * .35,
            zz + .004, q - .08, .014), (a, y + kick + (h - kick) * .67, zz + .004, q - .08, .014), (a, y + kick + (h - kick) / 2,
            zz + .004, .014, h - kick)], .018)
def walls(p, W, D, y0, y1, mat='plasterWall', x=0, z=0, posts=0, base=None, timber='beam', post=.12):
    """Объём этажа без крышки и дна, столбы и обвязка по фасадам, base — высота дощатого низа."""
    V = [(x + a * W / 2, y, z + b * D / 2) for y in (y0, y1) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    p.add(V, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], mat)
    for ry, w, d in ((0, W, D), (180, W, D), (90, D, W), (270, D, W)):
        with p.at(x, 0, z, ry=ry):
            n = max(1, round(w / posts)) if posts else 1
            I = [(-w / 2 + w * i / n, (y0 + y1) / 2, d / 2, post, y1 - y0) for i in range(n + 1)] if posts else []
            I += [(0, y1 - .07, d / 2, w, .14)]
            bars(p, timber, I, .035)
            if base: pane(p, 'cedarDark', 0, y0, d / 2 + .015, w, base); bars(p, timber, [(0, y0 + base, d / 2, w, .06)], .05)
