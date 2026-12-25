# output.py — из накопителей граней в сетки Blender, запись GLB, контактные листы. Исполняется из common.py.
SMOOTH = 62  # градусов: фаски (45°) и их углы (55–60°) сглаживаются с плоскостями (вес — площадь), прямые углы острые
COL = dict(
    cedar=(.5, .31, .17), cedarDark=(.2, .11, .06), cypress=(.68, .5, .31), plank=(.42, .29, .18), beam=(.15, .09, .055),
    bamboo=(.68, .55, .3), bambooGreen=(.3, .4, .15), plasterWall=(.66, .58, .45), earthFloor=(.36, .29, .22),
    tatami=(.6, .58, .36), tatamiEdge=(.09, .13, .1), shoji=(.87, .83, .73), thatch=(.45, .36, .22), roofTile=(.2, .22, .25),
    roofRidge=(.27, .29, .31), stoneWall=(.38, .37, .35), pavingStone=(.42, .41, .39), gravel=(.45, .43, .4),
    ground=(.28, .22, .15), grass=(.2, .32, .1), moss=(.2, .29, .09), bark=(.24, .17, .12), leaf=(.17, .34, .1),
    leafDark=(.08, .19, .07), susuki=(.74, .66, .47), pine=(.08, .2, .1), copper=(.72, .37, .2), iron=(.1, .1, .105),
    steel=(.55, .57, .6), brass=(.76, .57, .25), ceramicWhite=(.84, .83, .78), ceramicBlue=(.13, .22, .42),
    ceramicBrown=(.27, .14, .07), lacquerRed=(.5, .05, .035), lacquerBlack=(.03, .025, .025), tin=(.6, .61, .6),
    paperKraft=(.6, .43, .25), paperWashi=(.86, .81, .7), paperNews=(.69, .65, .55), paperShell=(.58, .43, .27),
    paste=(.8, .76, .62), rope=(.6, .48, .29), straw=(.72, .58, .31), clothIndigo=(.08, .13, .27), clothRed=(.58, .08, .06),
    clothWhite=(.85, .82, .76), clothGrey=(.4, .39, .37), zabuton=(.23, .1, .2), skin=(.76, .54, .4), hair=(.035, .028, .026),
    yukataA=(.12, .18, .34), yukataB=(.82, .77, .74), yukataC=(.5, .17, .2), yukataD=(.33, .37, .36), catWhite=(.86, .83, .77),
    catBlack=(.055, .05, .05), catGinger=(.74, .38, .13), catEye=(.7, .63, .15), charge=(.13, .12, .11), glass=(.75, .85, .88, .3),
    glassFrost=(.8, .84, .82, .8), mortar=(.17, .18, .19), sandbag=(.52, .45, .32), rubber=(.05, .05, .055),
    hullWood=(.33, .22, .13), foodA=(.78, .2, .08), foodB=(.8, .6, .25), glowLamp=(1, .87, .58), glowLantern=(1, .72, .36),
    glowLanternRed=(1, .24, .1), glowWindow=(1, .76, .42), ember=(1, .3, .05),
)
METAL = ('copper', 'iron', 'steel', 'brass', 'tin')

def to_bl(a): return np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)
def scene(): return bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
def material(n):
    if n not in COL: raise ValueError('нет такого MatName: ' + n)
    m = bpy.data.materials.get(PRE + n)
    if not m:
        m = bpy.data.materials.new(PRE + n)
        m.diffuse_color = ((*COL[n], 1)[:4])
        m.metallic = .55 if n in METAL else 0
        m.roughness = .45
    return m
def clean():
    """Удалить только своё: префикс hnb_."""
    for o in [o for o in bpy.data.objects if o.name.startswith(PRE)]: bpy.data.objects.remove(o)
    for kind in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.cameras):
        for m in [m for m in kind if m.name.startswith(PRE)]: kind.remove(m)
    s = bpy.data.scenes.get(SCENE)
    if s and len(bpy.data.scenes) > 1: bpy.data.scenes.remove(s)

def smooth_normals(V, T):
    """Нормаль каждого угла: сумма нормалей соседних граней в пределах SMOOTH, вес — площадь."""
    _, vid = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); vid = vid.ravel()
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    un = unit(fn)
    c = vid[T].ravel()
    order = np.argsort(c, kind='stable')
    cs = c[order]
    start = np.flatnonzero(np.r_[True, cs[1:] != cs[:-1]])
    cnt = np.diff(np.r_[start, len(cs)])
    N = np.zeros((len(c), 3))
    lim = math.cos(SMOOTH * D2R)
    for k in np.unique(cnt):  # группы вершин с одинаковым числом углов — векторно
        idx = order[start[cnt == k][:, None] + np.arange(k)]
        f = idx // 3
        U = un[f]
        W = np.einsum('aij,akj->aik', U, U) >= lim
        N[idx] = np.einsum('aik,akj->aij', W, fn[f])
    return unit(N)

def tessellate(P):
    n = len(P)
    if n == 3: return [(0, 1, 2)]
    if n == 4 and np.linalg.norm(P[0] - P[2]) <= np.linalg.norm(P[1] - P[3]) + 1e-6: q = [(0, 1, 2), (0, 2, 3)]
    elif n == 4: q = [(0, 1, 3), (1, 2, 3)]
    else: q = None
    nr = np.zeros(3)
    for i in range(1, n - 1): nr += np.cross(P[i] - P[0], P[i + 1] - P[0])
    if q and all(np.cross(P[b] - P[a], P[c] - P[a]).dot(nr) >= 0 for a, b, c in q): return q
    if n > 4 and np.linalg.norm(nr) > 0:  # выпуклый контур — веер без тесселятора
        u = unit(nr); E = np.roll(P, -1, 0) - P
        if (np.cross(E, np.roll(E, -1, 0)) @ u >= -1e-12).all(): return [(0, i, i + 1) for i in range(1, n - 1)]
    from mathutils.geometry import tessellate_polygon
    return [tuple(t) if np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]).dot(nr) >= 0 else tuple(t)[::-1]
        for t in tessellate_polygon([[Vector(p) for p in P]])]

def bake_part(p):
    """Грани → треугольники: координаты относительно оси узла, нормали, UV, материалы."""
    if not p.v: p.tri = None; return 0
    V = np.vstack(p.v); T, UV, M = [], [], []
    for f, u, m in zip(p.f, p.uv, p.m):
        for t in tessellate(V[f]): T.append([f[a] for a in t]); UV.append([u[a] for a in t]); M.append(m)
    T = np.array(T); ar = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1); ok = ar > 1e-9
    T, UV, M = T[ok], np.array(UV)[ok], np.array(M)[ok]; N = smooth_normals(V, T)
    if p.nr:  # лепка приносит нормали поля: мелкие складки видны и на редкой сетке
        for i, v in enumerate(T.ravel().tolist()):
            if v in p.nr: N[i] = p.nr[v]
    p.tri = (V[T].reshape(-1, 3), N, UV.reshape(-1, 2), M); return len(T)

def to_object(p, name, parent=None, origin=(0, 0, 0)):
    """Узел → объект Blender с собственными нормалями (для рендера и осмотра)."""
    me = None
    if p.tri:
        P, N, UV, M = p.tri
        me = bpy.data.meshes.new(PRE + name)
        n = len(P)
        me.from_pydata([tuple(v) for v in to_bl(P - p.pivot)], [], [(i, i + 1, i + 2) for i in range(0, n, 3)])
        names = list(dict.fromkeys(M))
        [me.materials.append(material(m)) for m in names]
        me.polygons.foreach_set('material_index', [names.index(m) for m in M])
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', UV.ravel())
        me.polygons.foreach_set('use_smooth', [True] * (n // 3)); me.normals_split_custom_set([tuple(v) for v in to_bl(N)]); me.update()
    o = bpy.data.objects.new(PRE + name, me)
    scene().collection.objects.link(o)
    o.parent = parent
    o.location = to_bl(p.pivot - np.array(origin, float))
    for k in p.kids: to_object(k, name + '.' + k.name, o, p.pivot)
    return o

BUILT = {}
def walk(p): return [p] + [q for k in p.kids for q in walk(k)]
def build(name):
    f, size = REG[name]
    p = Part(name)
    f(p)
    n = sum(bake_part(q) for q in walk(p))
    A = np.vstack([q.tri[0] for q in walk(p) if q.tri])
    lo, hi = A.min(0), A.max(0)
    BUILT[name] = p
    bad = [a for a, s, q in zip('ШВГ', size, (hi[0] - lo[0], hi[1], hi[2] - lo[2])) if s and abs(q - s) > max(.03, s * .06)]
    box = f"{hi[0]-lo[0]:.2f}×{hi[1]:.2f}×{hi[2]-lo[2]:.2f}  низ {lo[1]:+.2f}  x[{lo[0]:.2f} {hi[0]:.2f}] z[{lo[2]:.2f} {hi[2]:.2f}]"
    print(f'{name:15s} {n:5d} тр  {box}' + (f'  НЕ ТОТ РАЗМЕР {bad} {size}' if bad else ''))
    for o in [o for o in bpy.data.objects if o.name == PRE + name or o.name.startswith(PRE + name + '.')]: bpy.data.objects.remove(o)
    return to_object(p, name)

# ---------- GLB ----------
def trim(a, bits):
    """Округление до 2^-bits: нулевые младшие биты float32 втрое лучше сжимает gzip сборки."""
    return np.round(a * 2.0 ** bits) / 2.0 ** bits + 0.0
def write_glb(path, names):
    """glTF 2.0; UV в соглашении three (v вверх, flipY=true у CanvasTexture), не glTF.
    Свой писатель сохраняет повторяющиеся имена дочерних узлов (lid, body, head)."""
    J = dict(asset=dict(version='2.0', generator='miniHanabiMaker tools/blender'), scene=0, scenes=[dict(nodes=[])], nodes=[],
        meshes=[], materials=[], accessors=[], bufferViews=[])
    B = bytearray()
    mats = []
    count = 0
    pools = {}  # отдельный буфер на вид данных: меньше служебного JSON
    def acc(a, typ, kind, mm=False):
        a = np.ascontiguousarray(a)
        v = pools.setdefault(kind, (len(pools), bytearray()))
        off = len(v[1])
        v[1].extend(a.tobytes())
        v[1].extend(b'\0' * (-len(v[1]) % 4))
        e = dict(bufferView=v[0], componentType={'uint16': 5123, 'uint32': 5125}.get(a.dtype.name, 5126), count=a.shape[0], type=typ)
        if off: e['byteOffset'] = off
        if mm: e.update(min=[round(float(x), 5) for x in a.min(0)], max=[round(float(x), 5) for x in a.max(0)])
        J['accessors'].append(e); return len(J['accessors']) - 1
    def node(p, up):
        nonlocal count
        i = len(J['nodes']); nd = dict(name=p.name); J['nodes'].append(nd); t = up.R.T @ (p.pivot - up.pivot); Q = up.R.T @ p.R
        if np.abs(t).max() > 1e-6: nd['translation'] = [round(float(x), 5) for x in t]
        if np.abs(Q - np.eye(3)).max() > 1e-6:
            k = Matrix(Q.tolist()).to_quaternion(); nd['rotation'] = [round(v, 6) for v in (k.x, k.y, k.z, k.w)]
        if p.tri:
            P, N, UV, M = p.tri
            count += len(M)
            full = np.hstack([trim((P - p.pivot) @ p.R, 15), trim(N @ p.R, 9), trim(UV, 12)]).astype(np.float32)
            prims = []
            for m in dict.fromkeys(M):
                W = full[np.repeat(M == m, 3)]
                _, first, inv = np.unique(np.round(W * ((18137.,) * 3 + (41.37,) * 3 + (1131.7,) * 2)) + 0.0, axis=0,
                    return_index=True, return_inverse=True)
                W = W[first]
                if m not in mats: mats.append(m); J['materials'].append(dict(name=str(m)))
                prims.append(dict(attributes=dict(POSITION=acc(W[:, :3], 'VEC3', 'pos', True), NORMAL=acc(W[:, 3:6], 'VEC3', 'nor'),
                    TEXCOORD_0=acc(W[:, 6:8], 'VEC2', 'uv')),
                    indices=acc(inv.ravel().astype(np.uint16 if len(W) < 65000 else np.uint32), 'SCALAR', 'idx'),
                    material=mats.index(m)))
            J['meshes'].append(dict(primitives=prims)); nd['mesh'] = len(J['meshes']) - 1
        if p.kids: nd['children'] = [node(k, p) for k in p.kids]
        return i
    for n in names: J['scenes'][0]['nodes'].append(node(BUILT[n], Part('root')))
    for k, (_, d) in pools.items():
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), target=34963 if k == 'idx' else 34962))
        B.extend(d)
    nv = len(pools['nor'][1]) // 12
    J['buffers'] = [dict(byteLength=len(B))]
    js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode()
    js += b' ' * (-len(js) % 4)
    size = 28 + len(js) + len(B)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, size) + struct.pack('<I4s', len(js), b'JSON') + js
        + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
    print(path, f'{size / 1e6:.2f} МБ, {len(names)} моделей, {count} треугольников, JSON {len(js) // 1000} КБ, вершин {nv}')

# ---------- контактный лист ----------
def sheet(path, names, cols=4, px=420, yaw=32, pitch=20):
    """Модели в ячейках с приведённым масштабом, Workbench, ортокамера. yaw — откуда смотрим (0 — в лицо)."""
    s = scene()
    s.render.engine = 'BLENDER_WORKBENCH'
    sh = s.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_specular_highlight = True
    sh.show_backface_culling = True
    sh.show_cavity = True
    sh.cavity_type = 'BOTH'
    sh.show_shadows = True
    sh.shadow_intensity = .35
    s.display.render_aa = '8'
    s.view_settings.view_transform = 'Standard'
    w = s.world or bpy.data.worlds.get(PRE + 'w') or bpy.data.worlds.new(PRE + 'w')
    w.color = (.32, .36, .42)
    s.world = w
    rows = -(-len(names) // cols)
    keep = {o: o.hide_render for o in s.objects}
    q = rot(rx=pitch) @ rot(ry=-yaw); B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    for o in s.objects: o.hide_render = True
    for i, n in enumerate(names):
        o = bpy.data.objects[PRE + n]
        A = np.vstack([p.tri[0] for p in walk(BUILT[n]) if p.tri]) @ np.array(q.to_3x3()).T
        lo, hi = A.min(0), A.max(0)
        k = .9 / max(hi[0] - lo[0], hi[1] - lo[1])
        c = (lo + hi) / 2
        o.matrix_world = B @ move(i % cols, -(i // cols), 0) @ Matrix.Scale(k, 4) @ move(*(-c)) @ q @ B.inverted()
        for x in [o, *o.children_recursive]: x.hide_render = False
    cam = bpy.data.objects.get(PRE + 'cam') or bpy.data.objects.new(PRE + 'cam', bpy.data.cameras.new(PRE + 'cam'))
    if cam.name not in s.collection.objects: s.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = max(cols, rows)
    cam.matrix_world = B @ move((cols - 1) / 2, -(rows - 1) / 2, 20)
    s.camera = cam
    s.render.resolution_x = cols * px
    s.render.resolution_y = rows * px
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'PNG'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=s.name)
    [setattr(o, 'hide_render', h) for o, h in keep.items()]
    print('лист', path)

def stat(names):
    """Расход вершин и байтов по моделям — чтобы видеть, что урезать."""
    for n in names:
        t = v = 0
        for p in walk(BUILT[n]):
            if p.tri:
                P, N, UV, M = p.tri
                t += len(M)
                v += len(np.unique(np.round(np.hstack([P * 18137., N * 41.37, UV * 1131.7,
                    np.repeat(np.unique(M, return_inverse=True)[1], 3)[:, None]])) + 0.0, axis=0))
        print(f'  {n:14s} тр {t:5d}  верш {v:5d}  {(v * 32 + t * 6) / 1000:.0f} КБ')
