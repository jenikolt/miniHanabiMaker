# shapes.py — общие формы: листы, рифление, подушки, плиты, витой шнур, пластины с отверстиями. Исполняется из common.py.

def surf(p, mat, rings, c=(0, 0, 0), out=True, closed=False):
    """Открытая поверхность по кольцам, лицом от точки c (out) или к ней."""
    R = np.asarray(rings, float)
    a = np.cross(R[1:, 1:] - R[:-1, :-1], R[1:, :-1] - R[:-1, 1:])
    m = (R[1:, 1:] + R[:-1, :-1]) / 2 - np.array(c, float)
    if (np.einsum('ijk,ijk->ij', a, m).sum() < 0) == out: R = R[::-1]
    return p.loft(mat, R, False, False, closed=closed)

def disc(p, mat, r, x=0, y=0, z=0, seg=32, rx=0, ry=0, rz=0, r0=0, sy=1):
    """Круглый лист лицом к +Z, UV 0..1 на весь круг (циферблаты, шкалы); r0 — отверстие."""
    a = np.arange(seg) * 2 * PI / seg
    V = [(r * math.cos(t), r * sy * math.sin(t), 0) for t in a]
    q = lambda v: (.5 + v[0] / 2 / r, .5 + v[1] / 2 / r / sy)
    F = [list(range(seg))]
    if r0:
        V += [(r0 * math.cos(t), r0 * sy * math.sin(t), 0) for t in a]
        F = [[i, (i + 1) % seg, seg + (i + 1) % seg, seg + i] for i in range(seg)]
    return p.add(V, F, mat, [[q(V[i]) for i in f] for f in F], move(x, y, z) @ rot(rx, ry, rz))

def flutes(p, mat, prof, n, k=.08, x=0, y=0, z=0, axis='y', w=.5):
    """Рифлёный столб: профиль [(r, y)], n каннелюр глубиной k·r; w — доля гребня."""
    a = [(i + q) * 2 * PI / n for i in range(n) for q in (0, w, w + (1 - w) / 2)]; d = [1, 1, 1 - k] * n
    R = [[(r * e * math.cos(-t), h, r * e * math.sin(-t)) for t, e in zip(a, d)] for r, h in prof]
    Q = {'y': Matrix(), 'z': rot(rx=90), 'x': rot(rz=-90)}[axis]
    return p.loft(mat, R, M=move(x, y, z) @ Q)

def rays(p, mat, x, y, z, r0, r1, n=9, a0=0, a1=180, t=.003, w=.012, step=0.0):
    """Веер лучей в плоскости XY лицом к +Z; step — чередование длины."""
    for i in range(n):
        a = lerp(a0, a1, i / (n - 1)) * D2R
        q = r1 * (1 - step * (i % 2))
        c, s = math.cos(a), math.sin(a)
        k = w * r0 / r1 / 2 + .0006
        h = w / 2
        p.prism(mat, [(r0 * c + k * s, r0 * s - k * c), (q * c + h * s, q * s - h * c), (q * c - h * s, q * s + h * c),
            (r0 * c - k * s, r0 * s + k * c)], t, x, y, z, axis='z', b=0)
    return p

def cushion(p, mat, w, h, d, x, y, z, ry=0, rx=0, rz=0, n=16):
    """Мягкая подушка: суперэллипсы, пухлая в середине; y — низ."""
    with p.at(x, y + h / 2, z, rx=rx, ry=ry, rz=rz):
        S = ((-.5, .8, .2, 3), (-.47, .93, .5, 3), (-.36, .99, .82, 3), (-.15, 1, .98, 2.7), (.15, 1, .98, 2.7), (.36, .99, .82, 3),
            (.47, .93, .5, 3), (.5, .8, .2, 3))
        p.hull(mat, [(w * a, 0, 0, d * b, h * c, e) for a, b, c, e in S], 'x', n)
    return p

def slab(p, mat, w, d, y0, y1, r=.03, x=0, z=0, b=.004, seg=5):
    """Плита со скруглёнными в плане углами от y0 до y1."""
    return p.prism(mat, rrect(w, d, r, seg), y1 - y0, x, (y0 + y1) / 2, z, axis='y', b=b)

def ring(p, mat, w, d, r, t, x=0, y=0, z=0, seg=4, k=5):
    """Проволочная рамка (жилка) по скруглённому прямоугольнику в плоскости XZ."""
    return p.tube(mat, [(a + x, y, b + z) for a, b in rrect(w, d, r, seg)], t, k, wrap=True)

def coil(p, mat, a, b, r, t, turns, seg=8, k=4):
    """Витой шнур между точками a и b."""
    a, b = np.array(a, float), np.array(b, float)
    u = unit(b - a)
    n = unit(np.cross(u, (0, 0, 1) if abs(u[2]) < .9 else (1, 0, 0)))
    m = np.cross(u, n)
    T = np.linspace(0, 1, turns * seg + 1)
    P = np.array([a + (b - a) * q + r * (math.cos(q * turns * 2 * PI) * n + math.sin(q * turns * 2 * PI) * m) for q in T])
    return p.tube(mat, P, [t, t], k)

def plate(p, mat, outer, holes, t, x=0, y=0, z=0, rx=0, ry=0, rz=0, back=True):
    """Пластина с отверстиями: контуры (x, y), лицо к +Z на z+t/2; стенки и отверстия с гранями."""
    from mathutils.geometry import tessellate_polygon
    area = lambda P: sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
    L = [list(q) if area(q) > 0 else list(q)[::-1] for q in [outer, *holes]]
    F2 = [v for q in L for v in q]
    n = len(F2)
    T = tessellate_polygon([[Vector((a, b, 0)) for a, b in q] for q in L])
    V = [(a, b, t / 2) for a, b in F2]
    F = []
    for q in T:
        a, b, c = (F2[i] for i in q)
        F.append(tuple(q) if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 else tuple(q)[::-1])
    if back: F += [tuple(n + i for i in f[::-1]) for f in F]
    V += [(a, b, -t / 2) for a, b in F2]; k = 0
    for j, q in enumerate(L):
        for i in range(len(q)): a, b = k + i, k + (i + 1) % len(q); F.append((a, a + n, b + n, b) if j == 0 else (a, b, b + n, a + n))
        k += len(q)
    return p.add(V, F, mat, None, move(x, y, z) @ rot(rx, ry, rz))

def circle(r, x=0, y=0, n=20, a0=0):
    return [(x + r * math.cos(a0 * D2R + i * 2 * PI / n), y + r * math.sin(a0 * D2R + i * 2 * PI / n)) for i in range(n)]

def sector(r0, r1, a0, a1, n=6):
    """Контур кольцевого сектора (вырез катушки, спицы)."""
    A = np.linspace(a0, a1, n) * D2R
    return [(r1 * math.cos(a), r1 * math.sin(a)) for a in A] + [(r0 * math.cos(a), r0 * math.sin(a)) for a in A[::-1]]

def rrings(p, mat, S, seg=3, M=None, caps=(True, True)):
    """Тело из скруглённых прямоугольников в плане: (y, ш, г, r[, dx, dz])."""
    R = []
    for q in S:
        dx, dz = (q[4], q[5]) if len(q) > 5 else (0, 0); R.append([(a + dx, q[0], dz - b) for a, b in rrect(q[1], q[2], q[3], seg)])
    return p.loft(mat, R, *caps, M=M)
