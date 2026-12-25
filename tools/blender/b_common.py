# b_common.py — дополнение модельера Б к common.py: дерево с волокном вдоль V, доски, бамбук, обвязки, листва.
# Исполняется в пространстве имён common.py только при сборке наборов Б (workshop, town).
WOOD = {'cedar', 'cedarDark', 'cypress', 'plank', 'beam', 'bamboo', 'bambooGreen', 'hullWood', 'bark', 'thatch', 'straw'}
LIB = random.Random(7)   # сдвиги развёртки досок: соседние доски не повторяют рисунок
_build0 = build
def build(name): LIB.seed(name); return _build0(name)   # модель не зависит от порядка сборки

def grain_uv(V, F, g, off=(0, 0), nrm=None):
    """Развёртка дерева: V — вдоль волокон (ось g: 0, 1, 2), U — поперёк; торец — как придётся."""
    out = []
    for k, f in enumerate(F):
        P = V[list(f)]
        if nrm is None:
            n = np.zeros(3)
            for i in range(1, len(P) - 1): n += np.cross(P[i] - P[0], P[i + 1] - P[0])
            i = int(np.abs(n).argmax())
        else: i = nrm[k]
        if i == g: a, b = [(1, 2), (0, 2), (0, 1)][g]
        else: a, b = 3 - i - g, g
        out.append([(q[a] + off[0], q[b] + off[1]) for q in P])
    return out

_box0, _prism0 = Part.box, Part.prism
def _box(s, mat, w, h, d, x=0, y=0, z=0, r=.008, rx=0, ry=0, rz=0, seg=1, top=None, grain=None, open=''):
    """Брус с фаской r (44 тр., без фаски 12): (x, z) — центр, y — НИЗ; top=(kx,kz[,dz]) — верх уже низа и сдвинут.
    grain — ось волокон 'x|y|z' (по умолчанию длинная); open — снять грани: 'b' задняя (−Z), 'd' нижняя, 'u' верхняя."""
    if seg > 1: return _box0(s, mat, w, h, d, x, y, z, r, rx, ry, rz, seg, top)
    H = np.array([w, h, d]) / 2; r = min(r, H.min() * .84); V, F, main, own = [], [], [], {}
    if r <= 0 and np.sort(H)[1] < .05 and H.max() > .06 and not top:    # тонкая рейка: 8 общих вершин, кромки сглажены нормалями
        g = int(np.argmax(H))
        a, b = (g + 1) % 3, (g + 2) % 3
        C = [(e, *q) for e in (-1, 1) for q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        N, U = [], []
        ou, ov = LIB.random() * 3, LIB.random() * 3
        for e, sa, sb in C:
            v = np.zeros(3)
            n = np.zeros(3)
            v[g], v[a], v[b] = e * H[g], sa * H[a], sb * H[b]
            n[a], n[b] = sa * H[b], sb * H[a]
            V.append(v)
            N.append(n)
            U.append((v[a] + v[b] + ou, v[g] + ov))
        F = [[0, 3, 2, 1], [4, 5, 6, 7]] + [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)]
        return s.add(V, F, mat, [[U[i] for i in f] for f in F], move(x, y + h / 2, z) @ rot(rx, ry, rz), N)
    for i in range(3):          # шесть граней, у каждой свои 4 вершины
        for g in (-1, 1):
            a, b = [(1, 2), (2, 0), (0, 1)][i]; q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; idx = []
            for sa, sb in q if g > 0 else q[::-1]:
                v = np.zeros(3); v[i] = g * H[i]; v[a] = sa * (H[a] - r); v[b] = sb * (H[b] - r)
                own[(i, *(int(t) for t in np.sign(v)))] = len(V); idx.append(len(V)); V.append(v)
            if not (i == 2 and g < 0 and 'b' in open or i == 1 and (g < 0 and 'd' in open or g > 0 and 'u' in open)):
                F.append(idx); main.append(i)
    V = np.array(V)
    if r > 1e-5:
        for i in range(3):      # 12 фасок и 8 углов
            a, b = [(1, 2), (2, 0), (0, 1)][i]
            for sa in (-1, 1):
                for sb in (-1, 1):
                    k = lambda ax, si: own[(ax, *(int(t)
                        for t in np.insert(np.array([sa, sb]) if a < b else np.array([sb, sa]), i, si)))]
                    f = [k(a, -1), k(b, -1), k(b, 1), k(a, 1)]; f = f if sa * sb < 0 else f[::-1]
                    F.append(f if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) @ V[f].mean(0) > 0 else f[::-1]); main.append(None)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    f = [own[(i, sx, sy, sz)] for i in range(3)]
                    F.append(f if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) @ V[f].mean(0) > 0 else f[::-1]); main.append(None)
    # координата развёртки — от главной грани вершины: фаска продолжает её рисунок
    ax = np.repeat([0, 0, 1, 1, 2, 2], 4)
    gi = 'xyz'.index(grain) if grain else int(np.argmax(H))
    off = (LIB.random() * 3, LIB.random() * 3) if mat in WOOD else (0, 0)
    uv = []
    for v, i in zip(V, ax):
        if mat in WOOD: a, b = ([(1, 2), (0, 2), (0, 1)][i]) if i == gi else (3 - i - gi, gi)
        else: a, b = [(2, 1), (0, 2), (0, 1)][i]
        uv.append((v[a] + off[0], v[b] + off[1]))
    if top:
        kx, kz, dz = (*top, 0)[:3]
        t = V[:, 1:2] / h + .5
        V = V * np.hstack([1 + (kx - 1) * t, t * 0 + 1, 1 + (kz - 1) * t]) + np.hstack([t * 0, t * 0, dz * t])
    return s.add(V, F, mat, [[uv[j] for j in f] for f in F], move(x, y + h / 2, z) @ rot(rx, ry, rz))
Part.box = _box

def _prism(s, mat, pts, t, x=0, y=0, z=0, axis='x', b=.006, M=None, grain=None):
    k = len(s.f); _prism0(s, mat, pts, t, x, y, z, axis, b, M)
    if mat in WOOD:             # волокна вдоль длинной стороны контура
        P = np.array(pts, float); e = np.ptp(P, axis=0); ex = {'x': (t, e[1], e[0]), 'z': (e[0], e[1], t), 'y': (e[0], t, e[1])}[axis]
        T = np.array(s.stack[-1] @ (M or Matrix())); iR = np.linalg.inv(T[:3, :3]); V = (np.vstack(s.v) - T[:3, 3]) @ iR.T
        s.uv[k:] = grain_uv(V, s.f[k:], 'xyz'.index(grain) if grain else int(np.argmax(ex)), (LIB.random() * 3, LIB.random() * 3))
    return s
Part.prism = _prism

# ---------- листья: готовые нормали и развёртка, минуя сглаживание ----------
def raw(p, mat, V, N, UV):
    """Треугольники с готовыми нормалями: V, N — (n·3, 3), UV — (n·3, 2)."""
    if not hasattr(p, 'xt'): p.xt = []
    T = p.stack[-1]
    R = np.array(T.to_3x3())
    p.xt.append((np.asarray(V, float) @ R.T + np.array(T.translation), unit(np.asarray(N, float) @ R.T), np.asarray(UV, float), mat))
    return p
_bake0 = bake_part
ALONG_U = WOOD - {'bark', 'thatch', 'straw'}   # в текстурах волокна дерева идут вдоль U; примитивы ведут их вдоль V — меняем оси
NOMAP = ['roofRidge', 'lacquerRed', 'lacquerBlack', 'steel', 'brass', 'tin', 'ceramicWhite', 'ceramicBlue', 'ceramicBrown',
    'paste', 'charge', 'glass', 'glassFrost',
    # у этих материалов нет рисунка: без развёртки швы не дробят вершины
    'mortar', 'rubber', 'foodA', 'foodB', 'glowLamp', 'glowWindow', 'hair', 'skin', 'bambooGreen']
def bake_part(p):
    _bake0(p)
    if p.tri: p.tri[2][np.repeat(np.isin(p.tri[3], NOMAP), 3)] = 0
    if p.tri: w = np.repeat(np.isin(p.tri[3], list(ALONG_U)), 3); p.tri[2][w] = p.tri[2][w][:, ::-1]
    if p.tri and getattr(p, 'solid', 0):    # цельный камень: развёртка складывается гармошкой внутри одного гранитного блока кладки
        w = np.repeat(p.tri[3] == 'stoneWall', 3)
        q = p.tri[2][w] * p.solid / (.34, .22)
        p.tri[2][w] = (np.abs((q + .5) % 2 - 1) - .5) * (.34, .22) + (1.98, 1.735)
    if hasattr(p, 'xt'):
        A = [([] if q is None else [q])[0] for q in ([p.tri] if p.tri else [])]
        A += [(v, n, u, np.array([m] * (len(v) // 3))) for v, n, u, m in p.xt]
        p.tri = tuple(np.concatenate([a[i] for a in A]) for i in range(4))
    return len(p.tri[3]) if p.tri else 0

LEAF = {  # силуэты веточек в единичном квадрате: веер треугольников вокруг стебля
    'spray': [(.02, -.5), (.5, -.24), (.26, .0), (.44, .26), (.02, .5), (-.12, .2), (-.46, .24), (-.24, -.04), (-.44, -.3)],
    'maple': [(0, -.3), (.5, -.32), (.2, 0), (.42, .3), (.1, .16), (0, .52), (-.1, .16), (-.42, .3), (-.2, 0), (-.5, -.32)],
    'tuft': [(0, -.5), (.5, .22), (.14, .04), (.16, .5), (-.06, .08), (-.4, .38)],
    'leaf4': [(0, -.5), (.34, -.12), (.4, .24), (.05, .5), (-.36, .2), (-.38, -.16)],
}
def star_tris(L):
    n = len(L); return [((0, 0), L[i], L[(i + 1) % n]) for i in range(n)]
def fan_tris(L):
    from mathutils.geometry import tessellate_polygon
    A = [Vector((a, b, 0)) for a, b in L]; out = []
    for t in tessellate_polygon([A]):
        a, b, c = (L[i] for i in t)
        out.append((a, b, c) if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 else (a, c, b))
    return out
LEAF_T = {k: fan_tris(v) for k, v in LEAF.items()}
def cards(p, mat, items, kind='spray', mix=.75):
    """Карточки листвы. items: (центр, нормаль карточки, размер, поворот°, центр кроны).
    Лицом наружу; mix — доля нормали от центра кроны."""
    T = LEAF_T[kind]; V, N, U = [], [], []
    for c, n, k, a, o in items:
        c, n = np.array(c, float), unit(np.array(n, float))
        u = np.cross((0, 1, 0), n)
        u = unit(u) if np.linalg.norm(u) > .05 else np.array((1., 0, 0))
        v = np.cross(n, u)
        ca, sa = math.cos(a * D2R), math.sin(a * D2R); u, v = u * ca + v * sa, v * ca - u * sa; du, dv = LIB.random(), LIB.random()
        for t in T:
            for q in t:
                w = c + (u * q[0] + v * q[1]) * k - n * k * .22 * (q[0] ** 2 + q[1] ** 2) * 2
                V.append(w)
                U.append((q[0] * k + du, q[1] * k + dv))
                N.append(unit(unit(w - np.array(o)) * mix + n * (1 - mix)))
    return raw(p, mat, V, N, U)

# ---------- поверхности ----------
def surf(p, mat, rings, c=(0, 0, 0), out=True, closed=False):
    """Открытая поверхность по кольцам, лицом от точки c (out) или к ней."""
    R = np.asarray(rings, float)
    a = np.cross(R[1:, 1:] - R[:-1, :-1], R[1:, :-1] - R[:-1, 1:])
    m = (R[1:, 1:] + R[:-1, :-1]) / 2 - np.array(c, float)
    if (np.einsum('ijk,ijk->ij', a, m).sum() < 0) == out: R = R[::-1]
    return p.loft(mat, R, False, False, closed=closed)
def cloth(p, mat, rings, t=0):
    """Полотнище. У бумаги и ткани материал двусторонний — хватает одного слоя; у прочих добавляется изнанка на расстоянии t."""
    R = np.asarray(rings, float)
    if mat.startswith(('cloth', 'paper', 'yukata', 'sandbag')): return p.loft(mat, R[::-1], False, False, closed=False)
    p.loft(mat, R, False, False, closed=False)
    n = np.cross(R[1:, 1:] - R[:-1, :-1], R[1:, :-1] - R[:-1, 1:]).sum((0, 1))
    return p.loft(mat, (R + unit(n) * (t or .0012))[::-1], False, False, closed=False)
def disc(p, mat, r, x=0, y=0, z=0, seg=24, rx=0, ry=0, rz=0, sy=1):
    """Круглый лист лицом к +Z, UV в метрах."""
    V = [(r * math.cos(t), r * sy * math.sin(t), 0) for t in np.arange(seg) * 2 * PI / seg]
    return p.add(V, [list(range(seg))], mat, [[(a, b) for a, b, _ in V]], move(x, y, z) @ rot(rx, ry, rz))
def cushion(p, mat, w, h, d, x, y, z, ry=0, rx=0, rz=0, n=14):
    """Пухлая подушка; y — низ."""
    with p.at(x, y + h / 2, z, rx=rx, ry=ry, rz=rz):
        S = ((-.5, .88, .14, 4), (-.46, .96, .4, 4), (-.3, 1, .84, 3.6), (0, 1, 1, 3.4), (.3, 1, .84, 3.6), (.46, .96, .4, 4),
            (.5, .88, .14, 4))
        p.hull(mat, [(w * a, 0, 0, d * b, h * c, e) for a, b, c, e in S], 'x', n)
    return p
def slab(p, mat, w, d, y0, y1, r=.03, x=0, z=0, b=.004, seg=5):
    return p.prism(mat, rrect(w, d, r, seg), y1 - y0, x, (y0 + y1) / 2, z, axis='y', b=b)

# ---------- дерево и связки ----------
def board(p, mat, L, w, t, x=0, y=0, z=0, axis='x', wav=.004, seg=6, seed=1, bev=.004, warp=0.0, rx=0, ry=0, rz=0, live=0.0):
    """Тёсаная доска: длина L вдоль axis (x|z|y), ширина w, толщина t, y — НИЗ (для 'y' — нижний торец).
    wav — неровность кромок, warp — прогиб, live — необрезной край."""
    R = []; T = np.linspace(-.5, .5, seg + 1); q = lambda k, s: noise.noise(Vector((s * 3.1 + seed * 5.7, k * 1.7, seed * 1.3)))
    for s in T:
        a, b, c, e = (wav * q(k, s * L * 2.2) * 2 for k in range(4))
        a += live * (q(7, s * L * 4) - .3)
        b += live * (q(9, s * L * 4) - .3)
        g = warp * (1 - 4 * s * s)
        h, k = t / 2, w / 2
        v = min(bev, t * .3)
        lv = live * .35
        R.append([(-k - a - lv, -h + v), (-k - a - lv + v, -h + c * .3), (k + b + lv - v, -h + c * .3), (k + b + lv, -h + v),
            (k + b, h - v), (k + b - v, h + e * .3), (-k - a + v, h + e * .3), (-k - a, h - v)])
        R[-1] = [(u, o + g) for u, o in R[-1]]
    m = {'x': lambda s, u, o: (s * L, o, u), 'z': lambda s, u, o: (u, o, s * L), 'y': lambda s, u, o: (u, s * L, o)}[axis]
    off = (LIB.random() * 3, LIB.random() * 3)
    k = len(p.uv)
    p.loft(mat, [[m(s, u, o) for u, o in r] for s, r in zip(T, R)],
        M=move(x, y + (L / 2 if axis == 'y' else t / 2), z) @ rot(rx, ry, rz))
    p.uv[k:] = [[(a + off[0], b + off[1]) for a, b in f] for f in p.uv[k:]]
    return p
def knot(p, x, y, z, r=.014, mat='cedarDark', seed=0, ry=0, sy=.6):
    """Сучок на верхней пласти доски."""
    R = random.Random(seed + x * 91 + z * 57)
    P = [(x + r * (1 + R.uniform(-.2, .2)) * math.cos(t), z + r * sy * (1 + R.uniform(-.2, .2)) * math.sin(t))
        for t in np.arange(8) * PI / 4]
    return p.add([(a, y + .0007, b) for a, b in P[::-1]], [list(range(8))], mat)
def bam(p, a, b, r, mat='bamboo', step=.24, seg=8, r2=None, seed=1):
    """Бамбуковая жердь с узлами."""
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    R = random.Random(seed)
    P = [(r, 0)]
    y = step * R.uniform(.3, .9)
    r2 = r2 or r
    while y < L - .02:
        k = lerp(r, r2, y / L); P += [(k * .97, y - .006), (k * 1.13, y), (k * .98, y + .007)]; y += step * R.uniform(.85, 1.15)
    P.append((r2, L))
    u = Vector(unit(b - a))
    q = Vector((0, 1, 0)).rotation_difference(u)
    return p.lathe(mat, P, seg=seg, M=Matrix.Translation(Vector(a)) @ q.to_matrix().to_4x4())
def rings(p, mat, c, r, n=4, t=.005, ax=(0, 1, 0), seg=8, k=4, sx=1.0, sz=1.0):
    """Обвязка: n витков шнура толщиной t вокруг стержня радиуса r в точке c, ось ax."""
    u = Vector(unit(np.array(ax, float)))
    M = Matrix.Translation(Vector(c)) @ Vector((0, 1, 0)).rotation_difference(u).to_matrix().to_4x4()
    m = n * seg
    P = [Vector(((r + t * .7) * math.cos(-i * 2 * PI / seg) * sx, (i / seg - n / 2) * t * 1.9,
        (r + t * .7) * math.sin(-i * 2 * PI / seg) * sz)) for i in range(m + 1)]
    Q = [(M @ v)[:] for v in P]; return p.loft(mat, _ringpath(Q, t, k), False, False)
def _ringpath(P, r, seg):
    """Кольца трубы без прореживания точек (витки не спрямляются)."""
    P = np.asarray(P, float)
    T = unit(np.gradient(P, axis=0))
    n = np.cross(T[0], (0, 1, 0))
    n = unit(n if np.linalg.norm(n) > .1 else np.cross(T[0], (1, 0, .01)))
    a = np.arange(seg) * 2 * PI / seg + PI / seg
    out = []
    for i, (p, t) in enumerate(zip(P, T)):
        n = unit(n - t * n.dot(t))
        b = np.cross(t, n)
        q = r if np.ndim(r) == 0 else r[i]
        out.append(p + q * (np.cos(a)[:, None] * n + np.sin(a)[:, None] * b))
    return out
def wire(p, mat, P, r, seg=4, cap=False): return p.loft(mat, _ringpath(P, r, seg), cap, cap)
def bow(p, mat, x, y, z, k=.05, t=.004, rx=0, ry=0, rz=0):
    """Узел-бантик: две петли и два хвоста, лицом к +Z."""
    with p.at(x, y, z, rx=rx, ry=ry, rz=rz):
        for s in (-1, 1):
            p.tube(mat, spline([(0, 0, 0), (s * k * .6, k * .35, t), (s * k, 0, t * 1.5), (s * k * .5, -k * .18, t), (0, 0, 0)], 3), t,
                4)
            p.tube(mat, spline([(0, 0, 0), (s * k * .3, -k * .6, t), (s * k * .4, -k * 1.3, 0)], 3), t, 4)
        p.ball(mat, t * 2.2, 0, 0, t, seg=6, n=4)
    return p
FAR = [False]   # режим далёких моделей: рейки — одна лицевая грань
def far(f):
    def g(p):
        FAR[0] = True
        try: f(p)
        finally: FAR[0] = False
    g.__name__ = f.__name__; return g
def bars(p, mat, items, d=.02):
    """Лёгкие рейки без задней грани: (x, y, z, ш, в), z — задняя плоскость; лицо к +Z. 6 тр. на рейку."""
    for x, y, z, w, h in items:
        a, b = w / 2, h / 2
        V = np.array([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, d), (a, -b, d), (a, b, d), (-a, b, d)]) + (x, y, z)
        F = [[4, 5, 6, 7]] + ([[0, 4, 7, 3], [5, 1, 2, 6]] if h > w else [[7, 6, 2, 3], [0, 1, 5, 4]])
        g = 1 if h > w else 0
        if FAR[0]:
            p.add(V[4:], [[0, 1, 2, 3]], mat, grain_uv(V[4:], [[0, 1, 2, 3]], g, (LIB.random(), LIB.random())) if mat in WOOD else None)
            continue
        N = [((-.8, 0, .6) if (h > w) == (i in (0, 3, 4, 7)) else (.8, 0, .6)) if h > w else (0, -.8 if i in (0, 1, 4, 5) else .8, .6)
            for i in range(8)]
        o = LIB.random(), LIB.random()
        U = [(q[1 - g] + (q[2] if (i in (1, 2, 5, 6) if g else i in (2, 3, 6, 7)) else -q[2]) + o[0], q[g] + o[1]) for i,
            q in enumerate(V)]
        p.add(V, F, mat, [[U[i] for i in f] for f in F], None, N)
    return p
def lattice(p, mat, w, h, nx, ny, x=0, y=0, z=0, bar=.018, d=.02, frame=.04, fd=.03):
    """Решётка в раме: (x, y) — центр низа, z — задняя плоскость, nx вертикальных и ny горизонтальных реек внутри."""
    I = [(x + s * (w - frame) / 2, y + h / 2, z, frame, h) for s in (-1, 1)] + [(x, y + q, z, w - frame * 2, frame)
        for q in (frame / 2, h - frame / 2)]
    bars(p, mat, I, fd)
    W, H = w - 2 * frame, h - 2 * frame
    return bars(p, mat, [(x - W / 2 + W * (i + 1) / (nx + 1), y + h / 2, z, bar, H) for i in range(nx)]
        + [(x, y + frame + H * (i + 1) / (ny + 1), z, W, bar) for i in range(ny)], d)
def lantern(p, glow, r, h, x=0, y=0, z=0, ribs=7, seg=12, cap='lacquerBlack', kind='round', ring=True, lite=False):
    """Бумажный фонарь на бамбуковых обручах: y — низ. kind: round | long."""
    P = []; n = ribs * 2; rc = r * (.5 if kind == 'round' else .74); c = r * .09
    for i in range(n + 1):
        t = i / n
        e = math.sin(PI * t) ** (.62 if kind == 'round' else .34)
        P.append(((rc + (r - rc) * e) * (1 if i % 2 == 0 else 1.035), h * (.05 + .9 * t)))
    p.lathe(glow, P, x, y, z, seg, cap=False)
    if lite:
        p.lathe(cap, [(rc * .95, 0), (rc * 1.05, h * .07)], x, y, z, seg, cap=False)
        p.lathe(cap, [(rc * 1.05, h * .93), (rc * .8, h)], x, y, z, seg, cap=False)
        return p
    p.lathe(cap, [(rc * 1.06, 0), (rc * 1.04, h * .065)], x, y, z, seg, cap=.5)
    p.lathe(cap, [(rc * 1.04, h * .935), (rc * 1.06, h)], x, y, z, seg, cap=True)
    if ring: p.tube('iron', [(x + rc * .8 * math.cos(a), y + h + rc * .8 * math.sin(a), z) for a in np.linspace(0, PI, 5)], .004, 3)
    return p
def shell_ball(p, r, x=0, y=0, z=0, mat='paperKraft', seg=16, n=10, loop=True, label=True, ry=0, rx=0, band='paperWashi'):
    """Оклеенный шар ханаби: полосы внахлёст, пояс, петля-верёвка сверху и бирка."""
    with p.at(x, y + r, z, rx=rx, ry=ry):
        p.ball(mat, r, seg=seg, n=n)
        for i in range(3):
            p.tube(band if i == 0 else mat,
                [(r * 1.004 * math.cos(a), r * 1.004 * math.sin(a) * math.sin(i * 1.05), r * 1.004 * math.sin(a) * math.cos(i * 1.05))
                for a in np.arange(seg) * 2 * PI / seg], r * .05, 4, flat=.18, wrap=True)
        if loop:
            p.cyl('paperWashi', r * .2, r * .06, 0, r * .97, 0, seg=8, b=0)
            p.tube('rope', [(r * .24 * math.cos(a), r * 1.12 + r * .24 * math.sin(a), 0) for a in np.linspace(-.7, PI + .7, 9)],
                r * .045, 5)
        if label:
            R = [[(r * 1.015 * math.sin(a), r * b, r * 1.015 * math.cos(a) * math.sqrt(max(0, 1 - b * b * .9)))
                for a in (-.26, 0, .26)] for b in (-.42, 0, .42)]
            surf(p, 'paperWashi', R)
    return p
def folds(w, h, n, amp, seed=1, k=3.0, rows=4, x=0, y=0, z=0, flare=0.0):
    """Кольца висящего полотна: ширина w, высота h, (x, y) — середина верхней кромки; складки растут книзу."""
    out = []
    for j in range(rows + 1):
        t = j / rows
        out.append([(x + (i / n - .5) * w * (1 + flare * t), y - h * t, z
            + amp * (.25 + .75 * t) * (math.sin(i / n * PI * 2 * k + seed) 
                + .5 * math.sin(i / n * PI * 2 * k * 2.3 + seed * 2 + t * 2))) for i in range(n + 1)])
    return out
def hewn(p, mat, L, w, t, x=0, y=0, z=0, nu=24, nv=6, amp=.0012, seed=1, live=(0, 0), wav=.002, bev=.005, cup=0.0):
    """Широкая доска вдоль X со следами рубанка на верхней пласти: y — низ, верх не выше y+t.
    live=(зад, перёд) — размах необрезного края."""
    R = []; N = lambda a, b, c=0: noise.noise(Vector((a + seed * 9.1, b + seed * 3.7, c)))
    for i in range(nu + 1):
        s = (i / nu - .5) * L
        a = -w / 2 + wav * N(s * 6, 1) - live[0] * (N(s * 3.2, 5) * .6 + N(s * 11, 6) * .25 - .1)
        b = w / 2 + wav * N(s * 6, 2) + live[1] * (N(s * 3.2, 8) * .6 + N(s * 11, 9) * .25 - .1)
        r = [(b - bev * .6 - live[1] * .5, 0), (a + bev * .6 + live[0] * .5, 0), (a, t * .35), (a + live[0] * .2, t - bev)]
        for j in range(nv + 1):
            v = lerp(a + bev + live[0] * .3, b - bev - live[1] * .3, j / nv)
            e = .5 + .5 * math.sin(s * 58 + 5 * N(s * 2, v * 9) + (j % 2) * PI)
            r.append((v, t - amp * (e + .8 * abs(N(s * 5, v * 5))) - cup * (1 - (2 * j / nv - 1) ** 2)))
        r += [(b - live[1] * .2, t - bev), (b, t * .35)]; R.append([(s, h, v) for v, h in r])
    off = (LIB.random() * 3, LIB.random() * 3)
    k = len(p.uv)
    p.loft(mat, R, M=move(x, y, z))
    p.uv[k:] = [[(q[0] + off[0], q[1] + off[1]) for q in f] for f in p.uv[k:]]
    return p
def slit(p, x, y, z, L, a=0, w=.0014, mat='cedarDark'):
    """Царапина или трещина на верхней пласти: тонкий клин, a — угол к X."""
    c, s = math.cos(a * D2R), math.sin(a * D2R)
    V = [(x + c * u - s * v, y + .0006, z - s * u - c * v) for u, v in ((-L / 2, 0), (-L * .1, -w), (L / 2, 0), (L * .15, w))]
    return p.add(V, [[0, 1, 2, 3]], mat)
