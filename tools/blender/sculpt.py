# sculpt.py — лепка полем расстояний: мягко слитые тела (кот, люди, ткань) → сетка OpenVDB → прореживание → нормали поля.
# Clay(низ, верх, шаг): ell/cap/chain/box добавляют объём (op='-' вычитает), push — складки, build — в узел Part. Исполняется из
# common.py.

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25

def grid_uv(V, T):
    """Box-развёртка треугольников в метрах; ось выбирается по нормали, вертикаль — v."""
    A = V[T]
    n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0])
    a = np.abs(n) * (1, 1, 1.35)
    ax = a.argmax(1)
    sg = np.sign(np.take_along_axis(n, ax[:, None], 1))
    U = np.empty((len(T), 3, 2))
    for i, (u, v, k) in enumerate(((2, 1, -1), (0, 2, 0), (0, 1, 1))):
        m = ax == i
        q = A[m]
        U[m, :, 0] = q[:, :, u] * (sg[m] * k if k else 1)
        U[m, :, 1] = q[:, :, v] * (1 if k else -1)
    return U

def cut_mesh(V, N, T, g):
    """Разрезать треугольники по линии g=0 (границы окраса, каймы ткани). Возвращает V, N, T и знак g и номер исходной грани."""
    g = np.array(g, float)
    A = V[T]
    span = np.zeros(len(V)) + 1e-9
    e = np.maximum(np.abs(g[T] - np.roll(g[T], 1, 1)).max(1), 1e-9)
    np.maximum.at(span, T.ravel(), np.repeat(e, 3))
    g[np.abs(g) < span * .05] = 0  # почти на линии — не плодить иголки
    V, N, G = list(V), list(N), g.tolist()
    mid, out, side, src = {}, [], [], []
    def m(a, b):
        q = (min(a, b), max(a, b))
        if q not in mid:
            t = G[a] / (G[a] - G[b])
            mid[q] = len(V)
            V.append(V[a] + (V[b] - V[a]) * t)
            N.append(unit(N[a] + (N[b] - N[a]) * t))
            G.append(0.0)
        return mid[q]
    for i, t in enumerate(T.tolist()):
        s = [(G[j] > 0) - (G[j] < 0) for j in t]
        if min(s) >= 0 or max(s) <= 0:
            out.append(t)
            side.append(1 if max(s) > 0 else -1)
            src.append(i)
            continue
        while not (s[0] * s[1] < 0 and s[2] != s[0]): t, s = t[1:] + t[:1], s[1:] + s[:1]
        a, b, c = t
        p = m(a, b)
        if s[2] == 0: tr = [((a, p, c), s[0]), ((p, b, c), s[1])]
        elif s[2] == s[1]: q = m(a, c); tr = [((a, p, q), s[0]), ((p, b, c), s[1]), ((p, c, q), s[1])]
        for f, z in tr:
            out.append(f)
            side.append(z)
            src.append(i)
    return np.array(V), np.array(N), np.array(out), np.array(side), np.array(src)

def refine(V, T, g, snap, times=1, whole=False):
    """Поделить рёбра, которые пересекает линия g=0: граница окраса получается вдвое мельче сетки. Щелей нет.
    whole — делить все рёбра внутри области g>0 (место под мелкий рисунок)."""
    src = np.arange(len(T))
    for _ in range(times):
        G = np.asarray(g(V), float)
        V, mid, out, back = list(V), {}, [], []
        n0 = len(V)
        for i, t in enumerate(T.tolist()):
            for a, b in ((0, 1), (1, 2), (2, 0)):
                q = (min(t[a], t[b]), max(t[a], t[b]))
                if (max(G[q[0]], G[q[1]]) > 0 if whole else G[q[0]] * G[q[1]] < 0) and q not in mid:
                    mid[q] = len(V); V.append((V[q[0]] + V[q[1]]) / 2)
        for i, t in enumerate(T.tolist()):
            m = [mid.get((min(t[a], t[b]), max(t[a], t[b]))) for a, b in ((0, 1), (1, 2), (2, 0))]
            k = sum(q is not None for q in m)
            if k == 0: new = [t]
            elif k == 1:
                r = next(j for j in range(3) if m[j] is not None)
                a, b, c = t[r:] + t[:r]
                new = [[a, m[r], c], [m[r], b, c]]
            elif k == 2:
                r = next(j for j in range(3) if m[j] is None)
                a, b, c = t[r:] + t[:r]
                p, q = m[(r + 1) % 3], m[(r + 2) % 3]
                new = [[a, b, p], [a, p, q], [q, p, c]]
            else: new = [[t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m]
            out += new
            back += [src[i]] * len(new)
        V = np.array(V)
        if len(V) > n0: V[n0:] = snap(V[n0:])
        T, src = np.array(out), np.array(back)
    return V, T, src

def wave(V, f, seed=0.0):
    """Плавный векторный шум −1..1 (для пятен и складок): V — (…,3) или тройка сеток, f — частота на метр."""
    X, Y, Z = (V[..., 0], V[..., 1], V[..., 2]) if isinstance(V, np.ndarray) else V
    q = 0
    for i, (a, b, c) in enumerate(((1, .37, -.61), (-.45, 1.1, .32), (.53, -.28, .97), (-.82, .71, .66), (.3, .9, -1.05))):
        q = q + np.sin(f * (a * X + b * Y + c * Z) + seed * (i + 1) * 1.7 + i * 2.1
            + 1.3 * np.sin(f * .53 * (c * X - a * Y + b * Z) + seed + i))
    return q / 5

def blob(c, r, rough=.0, f=60, seed=1.0):
    """Пятно окраса: > 0 внутри эллипсоида с неровной границей."""
    c, r = np.array(c, float), np.array(r if np.ndim(r) else (r,) * 3, float)
    return lambda V: 1 - np.sqrt((((V - c) / r) ** 2).sum(1)) + rough * (wave(V, f, seed) + .55 * wave(V, f * 2.7, seed + 3)
        + .4 * wave(V * (1, .4, 1), f * 7, seed + 5))

def fur(part, out, n, size, flow, seed=1, where=None):
    """Прядки шерсти: плоские язычки с нормалью поверхности — видны на силуэте и на границах окраса."""
    V, N, F, mats = out
    G = np.random.default_rng(seed)
    A = V[F]
    ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1)
    if where is not None: ar = ar * np.maximum(where(A.mean(1)), 0)
    pick = G.choice(len(F), n, p=ar / ar.sum())
    w = G.dirichlet((1.5, 1.5, 1.5), n)[..., None]
    P, M = (A[pick] * w).sum(1), unit((N[F[pick]] * w).sum(1))
    D = unit(flow(P) + G.normal(0, .22, (n, 3)))
    T = unit(D - M * (D * M).sum(1)[:, None])
    B = np.cross(M, T)
    L = size * G.uniform(.6, 1.35, n)[:, None]
    tip = P + T * L + M * L * G.uniform(.06, .2, n)[:, None]
    W = np.stack([P - B * L * .17 - M * .0012, P + B * L * .17 - M * .0012, tip], 1).reshape(-1, 3)
    f = np.arange(n * 3).reshape(-1, 3)
    m = [mats[i] for i in pick]
    U = grid_uv(W, f)
    return part.add(W, f.tolist() + f[:, ::-1].tolist(), m + m, U.tolist() + U[:, ::-1].tolist(), None, np.repeat(M, 3, 0))

class Clay:
    def __init__(s, lo, hi, h):
        s.lo, s.h = np.array(lo, float), h
        s.n = np.ceil((np.array(hi, float) - s.lo) / h).astype(int) + 1
        s.ax = [(s.lo[i] + np.arange(s.n[i]) * h).astype(np.float32) for i in range(3)]
        s.d = np.full(s.n, .5, np.float32)
    def zone(s, lo, hi, pad=0):
        a = np.clip(np.floor((np.array(lo) - pad - s.lo) / s.h).astype(int), 0, s.n - 1)
        b = np.clip(np.ceil((np.array(hi) + pad - s.lo) / s.h).astype(int) + 1, 1, s.n)
        z = tuple(slice(i, j) for i, j in zip(a, b))
        return z, np.meshgrid(*[s.ax[i][z[i]] for i in range(3)], indexing='ij', sparse=True)
    def put(s, f, lo, hi, k=.01, op='+'):
        z, P = s.zone(lo, hi, k + s.h * 3)
        if min(q.stop - q.start for q in z) < 1: return s
        e = np.broadcast_to(f(*P), s.d[z].shape)
        s.d[z] = smin(s.d[z], e, k) if op == '+' else -smin(-s.d[z], e, k)
        return s
    def ell(s, c, r, k=.01, rx=0, ry=0, rz=0, op='+'):
        """Эллипсоид: центр, полуоси, поворот градусами."""
        c, r = np.array(c, float), np.array(r if np.ndim(r) else (r,) * 3, float)
        Q = np.array(rot(rx, ry, rz).to_3x3())
        e = np.sqrt(((Q * r) ** 2).sum(1))
        def f(X, Y, Z):
            D = (X - c[0], Y - c[1], Z - c[2])
            L = [D[0] * Q[0, i] + D[1] * Q[1, i] + D[2] * Q[2, i] for i in range(3)]
            a = np.sqrt(sum((L[i] / r[i]) ** 2 for i in range(3)))
            b = np.sqrt(sum((L[i] / r[i] ** 2) ** 2 for i in range(3)))
            return a * (a - 1) / np.maximum(b, 1e-6)
        return s.put(f, c - e, c + e, k, op)
    def chain(s, pts, r, k=.01, n=4, op='+', flat=None):
        """Сужающаяся «колбаса» по сплайну; r — радиусы в опорных точках; flat=(ось, во сколько раз тоньше по ней)."""
        P = np.array(pts, float)
        R = np.array(r if np.ndim(r) else [r] * len(P), float)
        if n > 1 and len(P) > 2: Q = spline(np.c_[P, R], n); P, R = Q[:, :3], np.maximum(Q[:, 3], .0004)
        u, q = (unit(np.array(flat[0], float)), flat[1]) if flat else (None, 1)
        m = R.max()
        def f(X, Y, Z):
            best = None
            for a, b, ra, rb in zip(P[:-1], P[1:], R[:-1], R[1:]):
                w = b - a
                D = [X - a[0], Y - a[1], Z - a[2]]
                t = np.clip((D[0] * w[0] + D[1] * w[1] + D[2] * w[2]) / max(w @ w, 1e-12), 0, 1)
                E = [D[i] - t * w[i] for i in range(3)]
                l2 = E[0] ** 2 + E[1] ** 2 + E[2] ** 2
                if flat: l2 = l2 + (E[0] * u[0] + E[1] * u[1] + E[2] * u[2]) ** 2 * (q * q - 1)
                e = np.sqrt(l2) - (ra + (rb - ra) * t)
                best = e if best is None else np.minimum(best, e)
            return best
        return s.put(f, P.min(0) - m, P.max(0) + m, k, op)
    def cap(s, a, b, ra, rb=None, k=.01, op='+', flat=None): return s.chain([a, b], [ra, ra if rb is None else rb], k, 1, op, flat)
    def box(s, c, size, r=.005, k=.005, rx=0, ry=0, rz=0, op='+'):
        """Скруглённая коробка: центр, полные размеры."""
        c, h = np.array(c, float), np.array(size, float) / 2 - r
        Q = np.array(rot(rx, ry, rz).to_3x3())
        e = np.abs(Q) @ (h + r)
        def f(X, Y, Z):
            D = (X - c[0], Y - c[1], Z - c[2])
            L = [np.abs(D[0] * Q[0, i] + D[1] * Q[1, i] + D[2] * Q[2, i]) - h[i] for i in range(3)]
            return np.sqrt(sum(np.maximum(q, 0) ** 2 for q in L)) + np.minimum(np.maximum(np.maximum(L[0], L[1]), L[2]), 0) - r
        return s.put(f, c - e, c + e, k, op)
    def floor(s, y=0.0, k=.004):
        """Срезать всё ниже y (сидит на полу)."""
        s.d = -smin(-s.d, s.ax[1][None, :, None] - y, k)
        return s
    def push(s, f, lo=None, hi=None):
        """Сдвиг поверхности: f(X, Y, Z) > 0 — наружу, метры (складки, шерсть)."""
        z, P = s.zone(s.lo if lo is None else lo, s.lo + s.n * s.h if hi is None else hi)
        s.d[z] -= np.asarray(f(*P), np.float32)
        return s
    def smooth(s, times=1):
        for _ in range(times):
            for a in range(3):
                q = np.pad(s.d, [(1, 1) if i == a else (0, 0) for i in range(3)], mode='edge')
                i, j, l = ([slice(None)] * 3 for _ in range(3))
                i[a], j[a], l[a] = slice(0, -2), slice(1, -1), slice(2, None)
                s.d = q[tuple(i)] * .25 + q[tuple(j)] * .5 + q[tuple(l)] * .25
        return s
    def at(s, V, F=None):
        """Значение поля (или другого массива той же сетки) в точках, трилинейно."""
        F = s.d if F is None else F
        q = np.clip((V - s.lo) / s.h, 0, s.n - 1.001)
        i = q.astype(int)
        t = q - i
        out = 0
        for a in range(8):
            o = np.array((a & 1, a >> 1 & 1, a >> 2 & 1))
            j = i + o
            out = out + F[j[:, 0], j[:, 1], j[:, 2]] * np.prod(np.where(o, t, 1 - t), axis=1)
        return out
    def mesh(s, tris):
        import openvdb
        s.d[[0, -1]] = s.d[:, [0, -1]] = s.d[:, :, [0, -1]] = np.maximum(.01, s.h)
        g = openvdb.FloatGrid(.5)
        g.copyFromArray(s.d)
        P, Q = g.convertToQuads(0.0)
        V = P.astype(float) * s.h + s.lo
        F = np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]).astype(int)
        s.G = [s.grad(a) for a in range(3)]
        V = s.snap(V)
        if len(F) > tris:
            me = bpy.data.meshes.new(PRE + 'clay')
            me.from_pydata(V.tolist(), [], F.tolist())
            o = bpy.data.objects.new(PRE + 'clay', me)
            sc = scene()
            sc.collection.objects.link(o)
            m = o.modifiers.new('d', 'DECIMATE')
            m.ratio = tris / len(F)
            vl = sc.view_layers[0]
            vl.update()
            e = o.evaluated_get(vl.depsgraph)
            r = e.to_mesh()
            r.calc_loop_triangles()
            V = np.array([v.co[:] for v in r.vertices])
            F = np.array([t.vertices[:] for t in r.loop_triangles])
            e.to_mesh_clear()
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
            V = s.snap(V, 1)
        N = s.normals(V)
        A = V[F]  # грани — наружу, вдоль градиента
        flip = np.einsum('ij,ij->i', np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), N[F].sum(1))
        if flip.sum() < 0: F = F[:, ::-1]
        return V, N, F
    def snap(s, V, times=2):
        """Притянуть точки к поверхности поля."""
        for _ in range(times):
            n = np.stack([s.at(V, q) for q in s.G], 1)
            V = V - n * np.clip(s.at(V) / np.maximum((n * n).sum(1), .09), -s.h, s.h)[:, None]
        return V
    def normals(s, V): return unit(np.stack([s.at(V, q) for q in s.G], 1))
    def grad(s, a): return np.gradient(s.d, s.h, axis=a).astype(np.float32)
    def build(s, part, mat, tris, paint=(), smooth=1, uv=None, fine=0, dense=None):
        """Сетка в узел. paint — [(функция(V)→число, материал)…]: где число > 0, там материал; позднее важнее;
        список функций — пересечение условий, каждое режется отдельно (узкие полосы, пояса).
        fine — сколько раз измельчить сетку вдоль границ,
        dense=(функция, раз) — измельчить всю область, где она > 0."""
        if smooth: s.smooth(smooth)
        V, N, F = s.mesh(tris)
        if dense:
            V, F, _ = refine(V, F, dense[0], s.snap, dense[1], True)
            N = s.normals(V)
        tag = np.zeros(len(F), int)
        for i, (f, _) in enumerate(paint, 1):
            hit = np.ones(len(F), bool)
            for q in f if isinstance(f, (list, tuple)) else [f]:
                if fine and not isinstance(f, (list, tuple)):
                    V, F, src = refine(V, F, q, s.snap, fine)
                    N, tag, hit = s.normals(V), tag[src], hit[src]
                V, N, F, side, src = cut_mesh(V, N, F, np.asarray(q(V), float))
                tag, hit = tag[src], hit[src] & (side > 0)
            tag[hit] = i
        names = [mat, *[m for _, m in paint]]
        s.out = V, N, F, [names[i] for i in tag]
        U = grid_uv(V, F) if uv is None else uv(V, F)
        part.add(V, F.tolist(), [names[i] for i in tag], U.tolist(), None, N)
        return s
