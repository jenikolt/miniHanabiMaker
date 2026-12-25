# common.py — примитивы и сборка моделей ВНУТРИ Blender (фон или MCP).
# Координаты моделей сразу игровые: +X вправо, +Y вверх, +Z — лицо; метры. В Blender (Z вверх) переводит to_bl().
# В чужом файле работаем только в сцене hnb_scene и с датаблоками hnb_*; bpy.ops не используются.
import bpy, bmesh, json, math, struct, random
import numpy as np
from mathutils import Vector, Matrix, noise
SCENE, PRE = 'hnb_scene', 'hnb_'
REG, PACK = {}, {}   # имя модели → функция; набор → имена по порядку
FLIPS = []
PI, D2R = math.pi, math.pi / 180

def model(pack, w=None, h=None, d=None):
    """Декоратор: функция строит модель, w×h×d — габарит из контракта (для проверки)."""
    def deco(f):
        REG[f.__name__] = (f, (w, h, d))
        PACK.setdefault(pack, [])
        PACK[pack].append(f.__name__) if f.__name__ not in PACK[pack] else None
        return f
    return deco

# ---------- математика ----------
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def rot(rx=0, ry=0, rz=0):
    """Поворот градусами: сначала X, затем Z, затем Y."""
    return Matrix.Rotation(ry * D2R, 4, 'Y') @ Matrix.Rotation(rz * D2R, 4, 'Z') @ Matrix.Rotation(rx * D2R, 4, 'X')
def move(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def lerp(a, b, t): return a + (b - a) * t
def spline(pts, n):
    """Catmull-Rom через точки, n отсчётов на участок."""
    P = np.array(pts, float); k = len(P)
    if k < 3: return P
    E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(k - 1):
        p0, p1, p2, p3 = E[i:i + 4]
        for f in np.arange(n) / n:
            out.append(.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3))
    return np.array(out + [P[-1]])
def bend(pts, r, seg=3, closed=False):
    """Ломаная со скруглёнными углами (гнутая труба)."""
    P = [np.array(p, float) for p in pts]; n = len(P); out = []
    for i in range(n):
        if not closed and i in (0, n - 1): out.append(P[i]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        u, v = unit(a - b), unit(c - b)
        L = min(r, np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48)
        for t in np.linspace(0, 1, seg + 1): out.append((1 - t) ** 2 * (b + u * L) + 2 * t * (1 - t) * b + t * t * (b + v * L))
    return np.array(out)
def thin(P, tol):
    """Убрать точки пути, которые отклоняются от хорды меньше tol (Дуглас — Пекер)."""
    if len(P) < 3: return P
    a, b = P[0], P[-1]
    u = b - a
    L = np.linalg.norm(u)
    d = np.linalg.norm(np.cross(P - a, u / L), axis=1) if L > 1e-9 else np.linalg.norm(P - a, axis=1)
    i = int(d.argmax())
    return np.vstack([P[0], P[-1]]) if d[i] <= tol else np.vstack([thin(P[:i + 1], tol)[:-1], thin(P[i:], tol)])
def rrect(w, h, r, seg=2, cx=0, cy=0):
    """Контур скруглённого прямоугольника против часовой."""
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); out = []
    for sx, sy, a in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(seg + 1):
            t = (a + 90 * i / seg) * D2R; out.append((cx + sx * (w / 2 - r) + r * math.cos(t), cy + sy * (h / 2 - r) + r * math.sin(t)))
    return out
def oval(w, h, n=16, p=2.0, cx=0, cy=0):
    """Суперэллипс: p=2 — эллипс, 4 — почти прямоугольник."""
    out = []
    for i in range(n):
        t = 2 * PI * i / n; c, s = math.cos(t), math.sin(t)
        out.append((cx + w / 2 * math.copysign(abs(c) ** (2 / p), c), cy + h / 2 * math.copysign(abs(s) ** (2 / p), s)))
    return out
def box_uv(P):
    """Box-проекция грани, метры: v — вертикаль."""
    P = np.asarray(P); n = np.zeros(3)
    for i in range(1, len(P) - 1): n += np.cross(P[i] - P[0], P[i + 1] - P[0])
    a = np.abs(n) * (1, 1.08, 1.04)  # 45° фаски — всегда к одной и той же соседней грани
    if a[1] >= a[0] and a[1] >= a[2]: return [(p[0], -p[2]) for p in P]
    return [(-p[2] * math.copysign(1, n[0]), p[1]) for p in P] if a[0] >= a[2] else [(p[0] * math.copysign(1, n[2]), p[1]) for p in P]

# ---------- часть модели (узел glTF) ----------
class Part:
    """Накопитель граней узла. Все координаты — в системе модели; при записи вычитается ось узла pivot."""
    def __init__(s, name, pivot=(0, 0, 0), R=None):
        s.name, s.pivot, s.kids, s.stack, s.R = name, np.array(pivot, float), [], [Matrix()], np.eye(3) if R is None else R
        s.v, s.f, s.m, s.uv, s.n, s.nr = [], [], [], [], 0, {}
    def node(s, name, x=0, y=0, z=0, rx=0, ry=0, rz=0):
        """Дочерний узел с осью в (x,y,z) модели; rx,ry,rz — наклон его осей (геометрию всё равно задаём в координатах модели)."""
        p = Part(name, (x, y, z), np.array(rot(rx, ry, rz).to_3x3())); s.kids.append(p); return p
    # локальная система: with p.at(x,y,z,ry=30): …
    def at(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1): return _At(s, move(x, y, z) @ rot(rx, ry, rz) @ Matrix.Scale(k, 4))
    def add(s, V, F, mat, UV=None, M=None, N=None):
        """Грани с материалом (один или список по граням). N — готовые нормали вершин (лепка), иначе посчитает сборка."""
        V = np.asarray(V, float)
        if M is not None: V = V @ np.array(M.to_3x3()).T + np.array(M.translation)
        # мелочь: развёртка без швов, меньше вершин
        if UV is None and np.ptp(V, axis=0).max() < .1: UV = [[(p[0] + p[2] * .37, p[1] - p[2] * .61) for p in V[list(f)]] for f in F]
        elif UV is None: UV = [box_uv(V[list(f)]) for f in F]
        T = s.stack[-1]; V = V @ np.array(T.to_3x3()).T + np.array(T.translation)
        if N is not None:
            Q = np.array((T if M is None else T @ M).to_3x3().inverted())
            s.nr.update(zip(range(s.n, s.n + len(V)), unit(np.asarray(N, float) @ Q)))
        s.v.append(V)
        s.f += [[i + s.n for i in f] for f in F]
        s.m += [mat] * len(F) if isinstance(mat, str) else list(mat)
        s.uv += UV
        s.n += len(V)
        return s
    # --- тела ---
    def box(s, mat, w, h, d, x=0, y=0, z=0, r=.008, rx=0, ry=0, rz=0, seg=1, top=None):
        """Скруглённая коробка: (x, z) — центр, y — НИЗ; top=(kx,kz[,dz]) — масштаб верхней грани и её сдвиг."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            kx, kz, dz = (*top, 0)[:3] if top and v.co.y > 0 else (1, 1, 0)
            v.co = Vector((v.co.x * w * kx, v.co.y * h, v.co.z * d * kz + dz))
        r = min(r, min(w, h, d) * .42)
        if r > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, affect='EDGES', profile=.5)
        bm.normal_update(); V = [v.co[:] for v in bm.verts]; F = [[v.index for v in f.verts] for f in bm.faces]
        # UV у вершины одна — от своей большой грани: фаска получает стык, зато вершин вдвое меньше
        q = []
        for v in bm.verts:
            a = [abs(c) for c in v.normal]
            i = a.index(max(a))
            g = math.copysign(1, v.normal[i])
            q.append((-v.co.z * g, v.co.y) if i == 0 else (v.co.x, -v.co.z) if i == 1 else (v.co.x * g, v.co.y))
        bm.free(); UV = [[q[i] for i in f] for f in F] if r > 0 else None
        return s.add(V, F, mat, UV, move(x, y + h / 2, z) @ rot(rx, ry, rz))
    def loft(s, mat, rings, cap0=True, cap1=True, wrap=False, M=None, closed=True, boxuv=False):
        """Поверхность по кольцам. Кольцо против часовой, если смотреть навстречу росту колец."""
        R = np.asarray(rings, float); k, n = R.shape[:2]; V = R.reshape(-1, 3); F, UV = [], []
        seg = np.linalg.norm(np.roll(R, -1, 1) - R, axis=2); per = seg.sum(1); U = np.concatenate([[0], np.cumsum(seg[per.argmax()])])
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2).max(1))])
        if wrap: L = np.append(L, L[-1] + np.linalg.norm(R[0] - R[-1], axis=1).max())
        for i in range(k if wrap else k - 1):
            j = (i + 1) % k
            for a in range(n if closed else n - 1):
                b = (a + 1) % n
                F.append([i * n + a, i * n + b, j * n + b, j * n + a])
                UV.append([(U[a], L[i]), (U[a + 1], L[i]), (U[a + 1], L[i + 1]), (U[a], L[i + 1])])
        if cap0 and closed and not wrap: F.append(list(range(n))[::-1]); UV.append(box_uv(V[F[-1]]))
        if cap1 and closed and not wrap: F.append([(k - 1) * n + a for a in range(n)]); UV.append(box_uv(V[F[-1]]))
        if closed and (wrap or cap0 and cap1):  # замкнутое тело вывернуто — перевернуть грани
            c = V.mean(0)
            vol = sum(np.dot(V[f[0]] - c, np.cross(V[f[i]] - c, V[f[i + 1]] - c)) for f in F for i in range(1, len(f) - 1))
            if vol < -1e-10: F = [f[::-1] for f in F]; UV = [u[::-1] for u in UV]; FLIPS.append(s.name)
        return s.add(V, F, mat, None if boxuv else UV, M)
    def lathe(s, mat, prof, x=0, y=0, z=0, seg=16, axis='y', M=None, sx=1, sz=1, cap=True):
        """Тело вращения: профиль [(r, y)…] снизу вверх по наружной стороне, далее можно внутрь вниз.
        cap: True — донья с обеих сторон, 0.5 — только нижнее, False — открыто."""
        a = -np.arange(seg) * 2 * PI / seg
        R = [[(max(r, 1e-4) * math.cos(t) * sx, h, max(r, 1e-4) * math.sin(t) * sz) for t in a] for r, h in prof]
        Q = {'y': Matrix(), 'z': rot(rx=90), 'x': rot(rz=-90)}[axis]
        return s.loft(mat, R, cap0=cap and prof[0][0] > 1e-3, cap1=cap is True and prof[-1][0] > 1e-3,
            M=(M or Matrix()) @ move(x, y, z) @ Q)
    def cyl(s, mat, r, h, x=0, y=0, z=0, r2=None, seg=16, b=.004, axis='y'):
        """Цилиндр/конус от точки (x,y,z) вдоль оси, фаска b."""
        r2 = r if r2 is None else r2; b = min(b, abs(h) * .4, max(r, r2) * .4)
        P = [(r, 0), (r2, h)] if b <= 0 else [(max(r - b, 0), 0), (r, b), (r2, h - b), (max(r2 - b, 0), h)]
        return s.lathe(mat, P, x, y, z, seg, axis)
    def rod(s, mat, a, b, r, r2=None, seg=8, bev=0):
        """Стержень между точками."""
        a, b = Vector(a), Vector(b)
        L = (b - a).length
        r2 = r if r2 is None else r2
        q = Vector((0, 1, 0)).rotation_difference((b - a).normalized())
        P = [(r, 0), (r2, L)] if bev <= 0 else [(r - bev, 0), (r, bev), (r2, L - bev), (r2 - bev, L)]
        return s.lathe(mat, P, seg=seg, cap=bev > 0 or max(r, r2) > .013, M=Matrix.Translation(a) @ q.to_matrix().to_4x4())
    def tube(s, mat, P, r, seg=6, flat=1.0, cap=True, wrap=False, up=(0, 1, 0)):
        """Труба по точкам; r — число или список радиусов; flat — сплющивание по второй оси."""
        P = np.asarray(P, float)
        if not wrap and np.ndim(r) == 0: P = thin(P, .0006 + r * .14)
        cap = cap and np.max(r) > .0075
        T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if wrap else unit(np.gradient(P, axis=0))
        R = np.broadcast_to(r, (len(P),)) if np.ndim(r) == 0 else np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
        n = np.cross(T[0], up)
        n = n if np.linalg.norm(n) > .1 else np.cross(T[0], (1, 0, .01))
        n = unit(n)
        a = np.arange(seg) * 2 * PI / seg + PI / seg
        rings = []
        for p, t, q in zip(P, T, R):
            n = unit(n - t * n.dot(t))
            b = np.cross(t, n)
            rings.append(p + q * (np.cos(a)[:, None] * n + np.sin(a)[:, None] * b * flat))
        return s.loft(mat, rings, cap, cap, wrap)
    def hose(s, mat, pts, r, seg=6, n=5): return s.tube(mat, spline(pts, n), r, seg)
    def pipe(s, mat, pts, r, rad=.05, seg=8, n=3, closed=False): return s.tube(mat, bend(pts, rad, n, closed), r, seg, wrap=closed)
    def prism(s, mat, pts, t, x=0, y=0, z=0, axis='x', b=.006, M=None):
        """Выдавливание контура толщиной t по центру. axis='x': точки (z,y); 'z': (x,y); 'y': (x,z)."""
        P = [np.array(p, float) for p in pts]
        area = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
        if area < 0: P = P[::-1]
        if axis == 'y': P = P[::-1]
        bm = bmesh.new(); f = lambda p, q: {'x': (q, p[1], p[0]), 'z': (p[0], p[1], q), 'y': (p[0], q, p[1])}[axis]
        if axis == 'x': P = P[::-1]
        A = [bm.verts.new(f(p, -t / 2)) for p in P]
        B = [bm.verts.new(f(p, t / 2)) for p in P]
        n = len(P)
        caps = [bm.faces.new(A[::-1]), bm.faces.new(B)]
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
        bm.normal_update()
        if b > 0:
            bmesh.ops.bevel(bm, geom=list({e for c in caps for e in c.edges}), offset=min(b, t * .4), segments=1, affect='EDGES',
                clamp_overlap=True)
        bm.verts.index_update(); V = [v.co[:] for v in bm.verts]; F = [[v.index for v in q.verts] for q in bm.faces]; bm.free()
        return s.add(V, F, mat, None, (M or Matrix()) @ move(x, y, z))
    def hull(s, mat, secs, axis='z', n=16, p=2.6, cap=True):
        """Обтекаемый корпус: сечения (позиция по оси, cx, cy, ширина, высота[, степень]).
        Для axis='y' это (y, x, z, по X, по Z), для 'x' — (x, z, y, по Z, по Y)."""
        rings = []
        for q in secs:
            o = oval(q[3], q[4], n, q[5] if len(q) > 5 else p, -q[1] if axis == 'x' else q[1], -q[2] if axis == 'y' else q[2])
            rings.append([(a, b, q[0]) for a, b in o] if axis == 'z' else [(a, q[0], -b) for a, b in o] if axis == 'y'
                else [(q[0], b, -a) for a, b in o])
        if secs[-1][0] < secs[0][0]: rings = rings[::-1]
        return s.loft(mat, rings, cap, cap)
    def ball(s, mat, r, x=0, y=0, z=0, sx=1, sy=1, sz=1, seg=12, n=8, a0=-90, a1=90, rx=0, ry=0, rz=0):
        P = [(r * math.cos(t), r * math.sin(t) * sy) for t in np.linspace(a0, a1, n + 1) * D2R]
        return s.lathe(mat, P, seg=seg, M=move(x, y, z) @ rot(rx, ry, rz), sx=sx, sz=sz)
    def rock(s, mat, w, h, d, x=0, y=0, z=0, seed=1, sub=3, rough=.35, facet=0.0, freq=1.4, sink=.12, cap=0.0):
        """Глыба: икосфера с шумом и срезами; широкое плоское основание утоплено;
        cap — доля высоты, выше которой пологие грани под снегом."""
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        R = random.Random(seed)
        o = Vector((seed * 7.1, seed * 3.3, seed * 5.7))
        cuts = [(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(), R.uniform(.55, .85))
            for _ in range(9)] if facet else []
        for v in bm.verts:
            c = v.co * (1 + rough * noise.fractal(v.co * freq + o, 1, 2, 4))
            for q, e in cuts: k = c.dot(q) - e; c = c - q * k * facet if k > 0 else c
            v.co = Vector((c.x, c.y if c.y > 0 else c.y * .3, c.z))
        bm.verts.index_update()
        V = np.array([v.co[:] for v in bm.verts])
        F = [[v.index for v in f.verts] for f in bm.faces]
        bm.free()
        V -= V.min(0); V /= V.max(0); V = (V - (.5, sink, .5)) * (w, h / (1 - sink), d); V[:, 1] = np.maximum(V[:, 1], -.05 * h)
        if cap:  # заснеженные пологие грани
            for f in F:
                A = V[f]
                n = unit(np.cross(A[1] - A[0], A[2] - A[0]))
                top = n[1] > .72 and A[:, 1].mean() > h * cap
                s.add(A, [[0, 1, 2]], 'moss' if top else mat, None, move(x, y, z))
            return s
        return s.add(V, F, mat, None, move(x, y, z))
    def helix(s, mat, r0, r1, y0, y1, pitch, t=.006, x=0, z=0, seg=12):
        """Винтовая лента вокруг вертикали (шнек, пружина)."""
        n = max(3, int((y1 - y0) / pitch * seg)); R = []
        for i in range(n + 1):
            a = 2 * PI * i / seg
            y = y0 + (y1 - y0) * i / n
            c, q = math.cos(a), -math.sin(a)
            R.append([(x + r1 * c, y - t / 2, z + r1 * q), (x + r0 * c, y - t / 2, z + r0 * q), (x + r0 * c, y + t / 2, z + r0 * q),
                (x + r1 * c, y + t / 2, z + r1 * q)])
        return s.loft(mat, R)
    # --- мелочи ---
    def panel(s, mat, w, h, x=0, y=0, z=0, rx=0, ry=0, rz=0, full=False):
        """Плоский лист лицом к +Z, (x,y,z) — центр; full — UV 0..1 (экраны)."""
        V = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
        return s.add(V, [[0, 1, 2, 3]], mat, [[(0, 0), (1, 0), (1, 1), (0, 1)]] if full else None, move(x, y, z) @ rot(rx, ry, rz))
    def bolts(s, mat, pts, r=.008, h=.005, axis='z', seg=6):
        for p in pts: s.cyl(mat, r, h, *p, seg=seg, b=0, axis=axis)
        return s
    def handle(s, mat, w, x, y, z, out=.035, r=.006, vert=False, seg=6):
        """Скоба лицом к +Z."""
        P = [(-w / 2, 0, 0), (-w / 2, 0, out), (w / 2, 0, out), (w / 2, 0, 0)]; P = [(q[1], q[0], q[2]) for q in P] if vert else P
        with s.at(x, y, z): s.pipe(mat, P, r, out * .5, seg, 2)
        return s
    def text(s, mat, txt, size, x=0, y=0, z=0, rx=0, ry=0, rz=0, res=1):
        """Плоская надпись лицом к +Z, центр в (x,y,z). Тяжёлая — только короткие слова."""
        cu = bpy.data.curves.new(PRE + 'txt', 'FONT')
        cu.body = txt
        cu.size = size
        cu.align_x = 'CENTER'
        cu.align_y = 'CENTER'
        cu.resolution_u = res
        o = bpy.data.objects.new(PRE + 'txt', cu)
        sc = scene()
        sc.collection.objects.link(o)
        vl = sc.view_layers[0]
        vl.update()
        me = o.evaluated_get(vl.depsgraph).to_mesh()
        V = [v.co[:] for v in me.vertices]
        F = [list(p.vertices) for p in me.polygons]
        o.evaluated_get(vl.depsgraph).to_mesh_clear()
        bpy.data.objects.remove(o)
        bpy.data.curves.remove(cu)
        return s.add(V, F, mat, None, move(x, y, z) @ rot(rx, ry, rz)) if F else s
    def legs(s, mat, w, d, h, r=.02, y=0, seg=8, foot=None):
        for a in (-1, 1):
            for b in (-1, 1):
                s.cyl(mat, r, h, a * w / 2, y, b * d / 2, seg=seg)
                if foot: s.cyl(foot, r * 1.5, .015, a * w / 2, y, b * d / 2, seg=seg)
        return s

class _At:
    def __init__(s, p, M): s.p, s.M = p, M
    def __enter__(s): s.p.stack.append(s.p.stack[-1] @ s.M); return s.p
    def __exit__(s, *e): s.p.stack.pop()

for _f in ('output', 'shapes', 'sculpt'): exec(compile(open(f'{HERE}/{_f}.py', encoding='utf-8').read(), _f + '.py', 'exec'), globals())
