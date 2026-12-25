# b_ws_furniture.py — мебель мастерской: столы, полки, стеллаж порошков, тансу, бумага, половинки, корзина шаров.
def stains(p, y, w, d, seed, n=7, slits=10):
    """Следы работы на столешнице: сучки, царапины."""
    R = random.Random(seed)
    for i in range(n): knot(p, R.uniform(-.44, .44) * w, y, R.uniform(-.4, .4) * d, R.uniform(.006, .015), seed=i)
    for i in range(slits):
        slit(p, R.uniform(-.4, .4) * w, y, R.uniform(-.38, .38) * d, R.uniform(.03, .11), R.gauss(0, 24), R.uniform(.0005, .0011))

@model('workshop', 1.1, .36, .75)
def bench_low(p):
    # три широкие доски: передняя с необрезным краем, стыки на «бабочках», ноги-щиты со сквозными шипами
    for i, (z, w, lv) in enumerate(((-.255, .238, (.006, 0)), (-.012, .246, (0, 0)), (.236, .246, (0, .022)))):
        hewn(p, 'cedar', 1.1 - .008 * (i % 2), w - .003, .05, (i - 1) * .003, .31, z, 30, 7, .0014, 3 + i, lv)
    p.box('cedarDark', 1.02, .02, .68, 0, .312, -.01, r=0)
    for x, z in ((-.28, -.134), (.33, -.134), (-.05, .112), (.42, .112)):   # чигири — вставки «бабочка»
        p.prism('beam', [(x - .032, z - .013), (x, z - .0055), (x + .032, z - .013), (x + .032, z + .013), (x, z + .0055),
            (x - .032, z + .013)], .02, 0, .3503, 0, axis='y', b=.0008)
    for s in (-1, 1):
        x = s * .4
        p.prism('cedarDark', [(-.3, 0), (-.16, 0), (-.13, .035), (.13, .035), (.16, 0), (.3, 0), (.315, .12), (.3, .312), (-.3, .312),
            (-.315, .12)], .046, x, 0, 0, axis='x', b=.005)
        for z in (-.2, .05, .21):       # торцы шипов с клином
            p.box('cedarDark', .036, .052, .075, x, .3085, z, r=.0012); p.box('cypress', .006, .053, .066, x, .3083, z, r=0)
    board(p, 'cedarDark', .86, .085, .032, 0, .13, 0, seg=5, seed=8, wav=.003)
    for s in (-1, 1):
        p.box('cedarDark', .03, .05, .05, s * .444, .12, 0, r=.004)
        p.box('beam', .014, .085, .02, s * .447, .102, 0, r=.003, top=(1.2, 1))
    stains(p, .3597, 1.1, .72, 5, 8, 14)
    p.box('cedar', .3, .012, .03, 0, .3, .352, r=.002)

@model('workshop', .8, .36, .6)
def paste_table(p):
    # стол клейщика: доска с бортиком сзади, подтёки высохшего клейстера, полочка снизу
    for i, (z, w) in enumerate(((-.2, .196), (0, .2), (.2, .196))):
        hewn(p, 'cypress', .8, w - .002, .034, 0, .326, z, 20, 6, .001, 12 + i, (0, .008 if i == 2 else 0))
    for sx in (-1, 1):
        for sz in (-1, 1):
            board(p, 'cedarDark', .328, .052, .046, sx * .34, 0, sz * .235, 'y', seg=3, seed=sx + sz * 2 + 9, wav=.003, bev=.007)
        board(p, 'cedarDark', .44, .055, .024, sx * .34, .265, 0, 'z', seg=3, seed=sx + 20)
        board(p, 'cedarDark', .44, .04, .024, sx * .34, .075, 0, 'z', seg=3, seed=sx + 22)
    for sz in (-1, 1): board(p, 'cedarDark', .64, .055, .022, 0, .265, sz * .235, seg=4, seed=sz + 30)
    for i in range(5): board(p, 'plank', .71, .074, .012, 0, .113, -.17 + i * .085, seg=4, seed=40 + i, wav=.003)
    R = random.Random(4)
    # засохший клейстер
    for x, z, r in ((.27, .17, .034), (.3, .1, .018), (-.29, .2, .022), (.12, .24, .014), (-.24, -.22, .026), (.33, -.05, .012)):
        P = [(x + r * R.uniform(.75, 1.2) * math.cos(t), z + r * R.uniform(.6, .95) * math.sin(t)) for t in np.arange(10) * PI / 5]
        p.loft('paste', [[(x + (a - x) * k, .3594 + h, z + (b - z) * k) for a, b in P[::-1]] for k,
            h in ((1, 0), (.82, .0014), (.4, .002))], cap0=False)
    for i, (z, L) in enumerate(((.302, .05), (.303, .028), (.301, .036))):
        p.box('paste', .011, L, .003, .22 + i * .035, .352 - L, z + .004, r=.0014, top=(1.6, 1))
    stains(p, .3597, .8, .56, 9, 5, 12)

@model('workshop', .8, .36, .45)
def desk_low(p):
    # бундзукуэ: столешница с загнутыми концами, два ящичка, вырез-«кабаний глаз» в щеках
    hewn(p, 'cedarDark', .8, .45, .024, 0, .336, 0, 16, 7, .0007, 21, (0, 0), .001)
    for s in (-1, 1):
        p.box('cedarDark', .026, .018, .45, s * .387, .3425, 0, r=.006)
        p.prism('cedarDark', [(-.2, 0), (-.12, 0), (-.1, .03), (.1, .03), (.12, 0), (.2, 0), (.19, .336), (-.19, .336)], .022, s * .35,
            0, 0, axis='x', b=.003)
        for q in (-1, 1): p.ball('beam', .016, s * .3615, .16, q * .011, sx=.2, seg=8, n=4)
    p.box('cedarDark', .69, .014, .38, 0, .245, -.01, r=.002)
    p.box('cedarDark', .014, .085, .38, 0, .256, -.01, r=.002)
    p.box('cedarDark', .69, .085, .012, 0, .256, -.19, r=0)
    for s in (-1, 1):
        x = s * .17; p.box('cedar', .32, .074, .016, x, .261, .176, r=.003); p.box('cedar', .3, .05, .3, x, .264, .01, r=0)
        p.lathe('iron', [(.013, 0), (.012, .003), (.004, .004)], x, .3, .184, 10, 'z')
        p.tube('iron', [(x + .017 * math.cos(a), .294 + .017 * math.sin(a) - .006, .19) for a in np.linspace(PI, 2 * PI, 7)], .0024, 4)
    for x, z in ((-.26, .06), (.19, -.12), (.31, .13)): knot(p, x, .3597, z, .009, 'beam')

@model('workshop', .55, .09, .55)
def zabuton(p):
    n = 14; T = np.linspace(-1, 1, n + 1); R = random.Random(2)
    def h(u, v, s):
        e = max(0, (1 - abs(u) ** 5) * (1 - abs(v) ** 5)) ** .5
        d = math.hypot(u, v)
        q = (.52 - .24 * math.exp(-(d / .13) ** 2)) * e + .05 * noise.noise(Vector((u * 3, v * 3, s))) * e
        return .043 + s * .043 * q * 1.75 if s > 0 else .043 - .043 * min(1, e * 1.1)
    for s in (1, -1):
        G = [[(.268 * u * (1 - .045 * (1 - abs(v)) ** 1), h(u, v, s), .268 * v * (1 - .045 * (1 - abs(u)))) for u in T] for v in T]
        surf(p, 'zabuton', G, (0, .043, 0))
    E = [(u, -1) for u in T[:-1]] + [(1, v) for v in T[:-1]] + [(-u, 1) for u in T[:-1]] + [(-1, -v) for v in T[:-1]]
    p.tube('clothIndigo', [(.268 * u * (1 - .045 * (1 - abs(v))), .043, .268 * v * (1 - .045 * (1 - abs(u)))) for u, v in E], .0045, 5,
        wrap=True)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):   # кисти по углам и стяжка в середине
        for k in range(4):
            p.rod('clothWhite', (a * .264, .043, b * .264),
                (a * (.268 + .012 * (k % 3)), .012 + .006 * k, b * (.29 - .012 * (k // 2))), .0022, .0012, 3)
    for k in range(4):
        a = k * PI / 2 + .6; p.rod('clothWhite', (0, .066, 0), (.026 * math.cos(a), .071, .026 * math.sin(a)), .0022, .0014, 3)

SHELF_Y, SHELF_N, SHELF_STEP = 1.2, 7, .25
@model('workshop', .35, 1.7, 1.8)
def shelf_shells(p):
    # вдоль z; стена с +X, смотрим со стороны −X. Верхняя полка с гнёздами для семи шаров (низ шара 1.2), ниже — бумага и коробки
    for z in (-.87, .87):
        for x in (-.145, .145):
            board(p, 'cedarDark', 1.7 if x > 0 else 1.32, .055, .05, x, 0, z, 'y', seg=5, seed=z * 7 + x * 9, wav=.003, bev=.006)
        for y in (.09, .56, 1.1):
            p.box('cedarDark', .3, .055, .03, 0, y, z, r=.004); p.box('beam', .018, .024, .036, -.183, y + .015, z, r=.003)
    for y, w in ((.145, .33), (.615, .33), (1.155, .34)):
        for i in range(2): hewn_z(p, 'cedar', 1.8, w / 2 - .003, .026, (i - .5) * w / 2, y, 0, 12, 3, seed=y * 9 + i)
    board(p, 'cedarDark', 1.74, .06, .022, .158, 1.5, 0, 'z', seg=6, seed=4, rz=90)
    board(p, 'cedarDark', 1.74, .07, .022, .158, 1.28, 0, 'z', seg=6, seed=5, rz=90)
    board(p, 'cedarDark', 1.8, .035, .018, -.166, 1.184, 0, 'z', seg=6, seed=6, wav=.002)   # бортик, чтобы шары не скатились
    for i in range(SHELF_N):
        z = (i - 3) * SHELF_STEP; q = -.05   # q — ось шаров игры (shelfAt), кольцо под шар r=0.11
        p.tube('straw', [(q + .068 * math.cos(a), 1.2045 + .003 * math.sin(a * 5 + i), z + .068 * math.sin(a))
            for a in np.arange(14) * 2 * PI / 14], .0155, 6, wrap=True)
        for k in range(3):
            a = k * 2 * PI / 3 + i
            rings(p, 'rope', (q + .068 * math.cos(a), 1.2045, z + .068 * math.sin(a)), .0155, 1, .003, (-math.sin(a), 0, math.cos(a)), 5, 3)
        p.box('paperWashi', .0015, .05, .034, -.1765, 1.147, z, r=0, rz=2 * (-1) ** i)
    # нижние полки: коробки, стопки бумаги, половинки, верёвка
    for i, (z, w, h, m) in enumerate(((-.68, .26, .19, 'paperKraft'), (-.37, .3, .14, 'cypress'), (-.37, .22, .1, 'paperKraft'))):
        y = .641 + (.142 if i == 2 else 0)
        p.box(m, .24, h, w, .0, y, z, r=.004, ry=3 * (i - 1))
        p.box('paperWashi', .002, h * .5, w * .4, -.1225, y + h * .25, z, r=0, ry=3 * (i - 1))
    for i in range(5): R = .155; half(p, .16 - .004 * i, 0, .645 + i * .028, .02, down=False, seg=16, n=4, rim=i == 4)
    for i in range(9):
        p.box('paperKraft' if i % 3 else 'paperNews', .25 + .006 * (i % 2), .013, .34, .004 * (i % 3), .641 + i * .0133, .5, r=.002,
            ry=(i * 7 % 5 - 2) * 1.3)
    p.tube('rope', [((.075 + .006 * math.sin(i)) * math.cos(i * .5), .645 + i * .0011, .78 + .068 * math.sin(i * .5))
        for i in range(50)], .0075, 4)
    for i, z in enumerate((-.6, -.2)):
        p.box('cedar', .28, .2 + .04 * i, .34, 0, .171, z, r=.004)
        p.box('cedarDark', .284, .02, .345, 0, .3 + .03 * i, z, r=.003)
        p.box('beam', .008, .022, .09, -.143, .235, z, r=.003)
    roll(p, 'paperKraft', .055, .62, -.05, .171, .45, 'z')
    roll(p, 'paperWashi', .045, .56, .07, .171, .43, 'z')
    roll(p, 'paperKraft', .05, .58, .005, .262, .45, 'z')

def hewn_z(p, mat, L, w, t, x, y, z, nu=12, nv=3, seed=1):
    with p.at(x, y, z, ry=90): hewn(p, mat, L, w, t, 0, 0, 0, nu, nv, .001, seed)
def roll(p, mat, r, L, x, y, z, axis='x', seg=14, core=.45):
    """Рулон бумаги лёжа (y — низ), торцы со спиралью."""
    A = {'x': (x - L / 2, y + r, z), 'z': (x, y + r, z - L / 2), 'y': (x, y, z)}[axis]
    p.lathe(mat, [(r * core, .004), (r * .72, 0), (r * .74, .003), (r * .97, .001), (r, .003), (r, L - .003), (r * .97, L - .001),
        (r * .74, L - .003), (r * .72, L), (r * core, L - .004)], *A, seg, axis, cap=False)
    p.lathe('beam', [(r * core, .003), (r * core, L - .003)], *A, 8, axis)
def half(p, r, x, y, z, down=True, t=.008, seg=20, n=6, rim=True, mat='paperShell'):
    """Половинка бумажного шара: down — куполом вверх, иначе чашей. y — низ."""
    A = np.linspace(0, 90, n + 1) * D2R
    O = [((r + t) * math.sin(a), r + t - (r + t) * math.cos(a)) for a in A]
    I = [(r * math.sin(a), r + t - r * math.cos(a)) for a in A[::-1]]
    P = O + I
    p.lathe(mat, P, 0, 0, 0, seg, M=move(x, y, z) if not down else move(x, y + r + t, z) @ rot(rx=180), cap=False)
    if rim:
        p.lathe('paperWashi', [(r + t + .001, r + t - .014), (r + t + .001, r + t + .001), (r - .001, r + t + .001)], 0, 0, 0, seg,
            M=move(x, y, z) if not down else move(x, y + r + t, z) @ rot(rx=180), cap=False)

@model('workshop', 1.0, 1.6, .4)
def shelf_boxes(p):
    # аптечный стеллаж порошков: 5×6 выдвижных коробов с бумажными ярлыками, наверху банки
    W, D = 1.0, .38; X = np.linspace(-.4825, .4825, 6); Yb = [.1, .29, .47, .65, .83, 1.01, 1.17]
    for s in (-1, 1): board(p, 'cedarDark', 1.3, D, .026, s * .487, 0, 0, 'y', seg=4, seed=s + 3, wav=.002, ry=90)
    for i, y in enumerate(Yb): board(p, 'cedarDark', .96, D - .01, .018, 0, y - .018, 0, seg=2, seed=i, wav=.0015)
    board(p, 'cedarDark', 1.0, .4, .026, 0, 1.274, 0, seg=6, seed=9, wav=.003)
    p.box('cedarDark', .96, .085, .02, 0, 0, .17, r=.004)
    p.box('beam', .955, 1.2, .01, 0, .08, -.18, r=0)
    for x in X[1:-1]: p.box('cedarDark', .014, 1.08, D - .02, x, .1, 0, r=0)
    R = random.Random(6); lab = ['paperWashi', 'paperWashi', 'paperNews', 'paperKraft']
    for j in range(6):
        for i in range(5):
            x, y, h, w = (X[i] + X[i + 1]) / 2, Yb[j] + .003, Yb[j + 1] - Yb[j] - .024, X[i + 1] - X[i] - .019
            o = R.choice((0, 0, 0, .004, .008, .03 if j > 2 else 0)) + (.09 if (i, j) == (3, 4) else 0)
            q = R.random()
            p.box('cedar' if q > .25 else 'cypress', w, h, .016, x, y, .165 + o, r=.003); z = .173 + o
            if o > .02:
                [p.box('cypress', .009, h * .85, .26, x + s * (w / 2 - .009), y, .03 + o, r=0) for s in (-1, 1)]
                p.box('charge' if j == 4 else 'paste', w - .024, h * .55, .25, x, y, .03 + o, r=0)
            p.box(R.choice(lab), w * .46, h * .4, .0012, x + R.uniform(-.004, .004), y + h * .5, z, r=0, rz=R.uniform(-3, 3))
            p.lathe('iron', [(.0055, 0), (.0035, .007), (.009, .013), (.007, .021), (.001, .023)], x, y + h * .27, z, 6, 'z', cap=False)
    for i, (x, r, h, m) in enumerate(((-.38, .06, .15, 'ceramicBrown'), (-.22, .048, .12, 'ceramicBrown'), (-.08, .055, .18, 'tin'),
        (.27, .075, .2, 'ceramicBrown'), (.42, .05, .13, 'ceramicBlue'))):
        p.lathe(m, [(r * .75, 0), (r, h * .25), (r, h * .6), (r * .7, h * .85), (r * .74, h * .92)], x, 1.3, -.02 + .05 * (i % 2), 14)
        y = 1.3 + h * .9
        z = -.02 + .05 * (i % 2)
        p.lathe('paperKraft', [(r * .84, -h * .1), (r * .8, 0), (r * .7, .008)], x, y, z, 12)
        rings(p, 'rope', (x, y - h * .06, z), r * .78, 1, .003, seg=10, k=3)
        p.box('paperWashi', r * .8, h * .3, .002, x, 1.3 + h * .28, z + r * .985, r=0)
    for i in range(4): p.box('paperNews', .15, .02, .2, .1, 1.3 + i * .0205, -.03, r=.002, ry=i * 5 - 8)

@model('workshop', .85, .85, .42)
def drawer_chest(p):
    # тансу: железные угольники, круглые накладки, дверца
    p.box('cedarDark', .83, .04, .4, 0, 0, 0, r=.004)
    p.box('cedarDark', .85, .024, .42, 0, .826, 0, r=.005)
    p.box('beam', .82, .79, .38, 0, .038, -.008, r=.003)
    def front(x, y, w, h, k=1, lock=True):
        p.box('cedarDark', w - .006, h - .006, .02, x, y + .003, .183, r=.003)
        for s in (-1, 1):
            for t in (-1, 1):
                p.prism('iron', [(0, 0), (s * .045, 0), (s * .04, t * .008), (s * .01, t * .012), (s * .008, t * .04), (0, t * .045)],
                    .003, x - s * (w / 2 - .005), y + h / 2 - t * (h / 2 - .005), .194, axis='z', b=0)
        if lock:
            p.lathe('iron', [(.034, 0), (.034, .002), (.02, .003), (.02, .006)], x, y + h * .5, .193, 14, 'z')
            p.box('brass', .006, .016, .002, x, y + h * .5 - .008, .1995, r=0)
        for i in range(k):
            a = x + ((i - (k - 1) / 2) * w * .55 if k > 1 else 0); yy = y + h * .5 + (.0 if k > 1 else -.0)
            if k > 1 or not lock:
                [p.ball('iron', .008, a + s * .045, yy, .195, seg=6, n=4) for s in (-1, 1)]
                p.tube('iron', [(a - .045, yy, .202), (a - .046, yy - .028, .206), (a + .046, yy - .028, .206), (a + .045, yy, .202)],
                    .0042, 5)
    front(0, .045, .81, .22, 2); front(0, .27, .81, .2, 2)
    front(-.2, .475, .41, .165, 1, False); front(-.2, .645, .41, .175, 1, False); front(.205, .475, .4, .345, 1)
    for y in (.5, .64, .78): p.box('iron', .05, .018, .003, .38, y, .193, r=0)
    for s in (-1, 1):
        p.tube('iron', [(s * .414, .6, -.07), (s * .43, .6, -.07), (s * .43, .6, .07), (s * .414, .6, .07)], .006, 5)
        for y in (.05, .78): p.box('iron', .003, .04, .1, s * .4115, y, .13, r=0)
    for i in range(6):
        p.box(('paperKraft', 'clothIndigo', 'paperWashi')[i % 3], .3, .014, .22, -.2, .85 + i * .0145, 0, r=.004, ry=(i % 3 - 1) * 2)

@model('workshop', 1.1, .9, .5)
def kraft_roll(p):
    # рулоны крафта на козлах, конец полосы свисает; снизу обрезки
    for s in (-1, 1):
        for z in (-1, 1): p.rod('cedarDark', (s * .47, 0, z * .22), (s * .47, .74, z * -.06), .018, .016, 6, .003)
        p.box('cedarDark', .03, .05, .36, s * .47, .2, 0, r=.004); rings(p, 'rope', (s * .47, .57, 0), .032, 4, .0045, (1, .0, 0), 8, 4)
    p.cyl('bamboo', .02, 1.1, -.55, .66, 0, seg=8, axis='x'); roll(p, 'paperKraft', .115, .76, 0, .565, 0, 'x', 20, .22)
    P = [(.565 + .115 + .115 * math.cos(a), .116 * math.sin(a)) for a in np.linspace(0, PI / 2, 6)] + [(.6, .121), (.48, .127),
        (.36, .15), (.3, .19), (.285, .235)]
    cloth(p, 'paperKraft', [[(x, y, z) for x in (-.37, .37)] for y, z in P], .0015)
    p.cyl('cedarDark', .015, .97, -.485, .225, .13, seg=6, axis='x')
    roll(p, 'paperWashi', .06, .6, -.08, .0, -.1, 'x', 14)
    roll(p, 'paperKraft', .05, .7, .05, .0, .02, 'x', 14)
    roll(p, 'paperNews', .045, .5, .1, .0, .13, 'x', 12)

@model('workshop', .4, .2, .3)
def paper_bundle(p):
    R = random.Random(3); y = 0
    for i in range(11):
        h = R.uniform(.012, .02)
        p.box(R.choice(('paperKraft', 'paperKraft', 'paperWashi', 'paperNews')), .385 + R.uniform(-.01, .01), h, .28
            + R.uniform(-.01, .01), R.uniform(-.004, .004), y, R.uniform(-.004, .004), r=.0025, ry=R.uniform(-2, 2))
        y += h + .0006
    for x in (-.1, .1):
        p.pipe('rope', [(x, .002, -.15), (x, y + .004, -.15), (x, y + .004, .15), (x, .002, .15)], .004, .015, 5, 2, True)
    p.pipe('rope', [(-.2, .002, 0), (-.2, y + .004, 0), (.2, y + .004, 0), (.2, .002, 0)], .004, .015, 5, 2, True)
    bow(p, 'rope', -.1, y + .012, 0, .045, .0035, rx=-90)

@model('workshop', .34, .5, .34)
def half_stack(p):
    # половинки вложены друг в друга куполом вверх
    for i in range(9):
        e = random.Random(i)
        half(p, .158, e.uniform(-.004, .004), .038 * i, e.uniform(-.004, .004), True, .008, 18, 6 if i == 8 else 3, mat='paperShell'
            if i % 4 else 'paperKraft')
    p.box('paperWashi', .07, .002, .05, .02, .471, .01, r=0, ry=20)
@model('workshop', .2, .1, .2)
def half_small(p):
    half(p, .088, 0, 0, 0, False, .007, 20, 6)
    p.tube('straw', [(.05 * math.cos(a), .006, .05 * math.sin(a)) for a in np.arange(14) * PI / 7], .006, 4, wrap=True)

@model('workshop', .62, .55, .62)
def kago_shells(p):
    # плетёная корзина с готовыми шарами на соломе
    weave(p, [(.2, 0), (.25, .06), (.285, .16), (.29, .26), (.285, .3)], 22, 'bamboo', 7)
    p.tube('bamboo', [(.29 * math.cos(a), .305, .29 * math.sin(a)) for a in np.arange(24) * PI / 12], .013, 6, wrap=True)
    p.lathe('straw', [(.27, .17), (.2, .2), (.0001, .21)], seg=16); R = random.Random(8)
    for i in range(46):
        a, r = R.uniform(0, 2 * PI), R.uniform(.05, .27)
        p.rod('straw', (r * math.cos(a), .2, r * math.sin(a)),
            (r * math.cos(a) + R.uniform(-.09, .09), R.uniform(.24, .34), r * math.sin(a) + R.uniform(-.09, .09)), .002, .001, 3)
    for x, z, r, ry in ((-.12, .07, .125, 20), (.13, .06, .125, -30), (.0, -.14, .12, 150)):
        shell_ball(p, r, x, .2, z, seg=16, n=10, ry=ry, rx=14 if z > 0 else -12, mat='paperKraft')
    shell_ball(p, .075, .02, .37, .0, seg=12, n=8, ry=40, mat='paperShell')
def weave(p, prof, n, mat, rows, inner=True, sq=0.0):
    """Плетёная корзина: полосы то снаружи, то внутри стоек."""
    P = np.array(prof, float)
    D = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    at = lambda t: (np.interp(t * D[-1], D, P[:, 0]), np.interp(t * D[-1], D, P[:, 1]))
    p.lathe('beam', [at(t) for t in np.linspace(0, 1, 6)], seg=n // 2, cap=.5)
    p.lathe('beam', [(at(t)[0] - .004, at(t)[1]) for t in np.linspace(1, 0, 6)], seg=n // 2, cap=False)
    for j in range(rows):
        A, B = at((j + .08) / rows), at((j + .92) / rows)
        for q in ((A, B),):
            ring = lambda c, o: [((c[0] + o * (.0065 if (i + j) % 2 else .001)) * math.cos(-i * 2 * PI / n), c[1],
                (c[0] + o * (.0065 if (i + j) % 2 else .001)) * math.sin(-i * 2 * PI / n)) for i in range(n)]
        p.loft(mat, [ring(A, 1), ring(B, 1)], False, False)
    for i in range(0, n, 2):
        a = -(i + .5) * 2 * PI / n
        p.tube(mat, [((q[0] + .0045) * math.cos(a), q[1], (q[0] + .0045) * math.sin(a)) for q in map(at, np.linspace(.02, 1, 4))],
            .0045, 4, cap=False)
@model('workshop', .46, .3, .46)
def basket_bamboo(p):
    weave(p, [(.14, 0), (.17, .05), (.2, .15), (.215, .23)], 20, 'bamboo', 7)
    p.tube('bamboo', [(.217 * math.cos(a), .235, .217 * math.sin(a)) for a in np.arange(20) * PI / 10], .01, 6, wrap=True)
    for s in (-1, 1):
        p.tube('bamboo', [(s * (.215 + .012 * math.sin(a)), .235 + .06 * math.sin(a), .05 * math.cos(a))
            for a in np.linspace(0, PI, 7)], .006, 5)
        rings(p, 'rope', (s * .217, .236, .05), .011, 3, .003, (0, 0, 1), 6, 3)
        rings(p, 'rope', (s * .217, .236, -.05), .011, 3, .003, (0, 0, 1), 6, 3)
    for i in range(5):
        roll(p, ('paperKraft', 'paperWashi')[i % 2], .022, .3, -.08 + .04 * i, .02 + .012 * (i % 2), .02 * (-1) ** i, 'y', 8)
