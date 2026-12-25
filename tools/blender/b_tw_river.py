# b_tw_river.py — лодки и баржа с мортирами. Нос лодок к +X, борт к +Z.
def hull(p, L, B, H, draft=0.0, bow=.35, t=.05, mat='hullWood', inner=True, stern=.72, n=12, full=.55):
    """Дощатый корпус плоскодонки: низ y=0, борта с развалом, нос поднят, корма-транец."""
    S = []
    for i in range(n + 1):
        u = i / n
        x = (u - .5) * L
        w = B / 2 * (stern + (1 - stern) * min(1, u / .3)) if u < .3 else B / 2 * (1 - max(0, (u - full) / (1 - full)) ** 2.4 * .93)
        y0 = max(0, (u - .7) / .3) ** 2 * bow * .9 + max(0, (.12 - u) / .12) ** 2 * .08
        y1 = H + max(0, (u - .5) / .5) ** 2 * bow + max(0, (.2 - u) / .2) ** 2 * .1
        S.append((x, w, y0, y1))
    q = lambda k, o=0: [[(x, lerp(y0, y1, v) + (o if v == 0 else 0), s * (w * f - o)) for v, f in ((0, .72), (.45, .93), (1, 1))]
        for x, w, y0, y1 in S for s in (k,)]
    for s in (1, -1): surf(p, mat, q(s), (0, H * .6, 0)); surf(p, 'cedarDark', q(s, t), (0, H * .6, 0), out=False) if inner else None
    surf(p, mat, [[(x, y0, s * w * .72) for s in (-1, 1)] for x, w, y0, y1 in S], (0, 5, 0))
    x, w, y0, y1 = S[0]
    p.add([(x, y0, -w * .72), (x, y0, w * .72), (x, lerp(y0, y1, .45), w * .93), (x, y1, w), (x, y1, -w),
        (x, lerp(y0, y1, .45), -w * .93)], [list(range(6))], mat)
    if inner:
        surf(p, 'plank', [[(x, y0 + t, s * (w * .72 - t)) for s in (-1, 1)] for x, w, y0, y1 in S], (0, -5, 0))
        p.add([(x + t, y0, w * .72), (x + t, y0, -w * .72), (x + t, y1, -w), (x + t, y1, w)], [[0, 1, 2, 3]], 'cedarDark')
    for s in (1, -1):
        p.loft('cedarDark', [[(x, y1 + a, s * (w + b)) for a, b in ((-.05, -t * 1.2), (-.05, .03), (.025, .03), (.025, -t * 1.2))]
            for x, w, y0, y1 in S])
    return S
@model('town', 5.2, 1.1, 1.25)
def skiff(p):
    # лодка сэндо: скамьи, весло-ро на корме, шест
    S = hull(p, 5.0, 1.15, .42, bow=.38)
    [board(p, 'plank', .98, .2, .03, x, .3, 0, 'z', seg=2, seed=i) for i, x in enumerate((-1.5, -.2, 1.0))]
    p.box('cedarDark', .14, .16, .5, 2.32, .62, 0, r=.02)
    p.tube('cypress', [(-2.95, .26, .1), (-2.3, .62, .06), (-1.2, 1.05, -.1)], [.02, .026, .022], 6)
    p.box('cypress', .8, .02, .13, -2.95, .22, .1, r=.006, rz=33)
    bam(p, (-1.9, .46, -.42), (1.9, .5, -.36), .02, step=.8, seg=5)
    rope_ring(p, 1.75, .36, .1, .13)
def rope_ring(p, x, y, z, r, turns=3, t=.013):
    p.tube('rope', [((r - .012 * (i // 12)) * math.cos(i * PI / 6) + x, y + .014 * (i // 12),
        (r - .012 * (i // 12)) * math.sin(i * PI / 6) + z) for i in range(0, turns * 12 + 1, 1)], t, 3)
@model('town', 7.0, 1.95, 1.5)
def boat_far(p):
    # дальняя лодка с навесом и фонарями — силуэт
    hull(p, 6.6, 1.5, .55, bow=.35, inner=False, n=6)
    p.add([(-3.2, .5, .55), (2.9, .55, .5), (2.9, .55, -.5), (-3.2, .5, -.55)], [[0, 1, 2, 3]], 'plank')
    [p.box('beam', .06, 1.05, .06, x, .5, z * .6, r=0, open='ud') for x in (-1.7, 1.3) for z in (-1, 1)]
    P = lambda s: [[(x, 1.55 + .22 * (1 - v), s * v * .85) for v in (0, 1)] for x in (-2.1, 1.7)]
    [surf(p, 'thatch', P(s), (0, 0, 0)) for s in (-1, 1)]
    surf(p, 'beam', [[(x, 1.53, z) for z in (-.85, .85)] for x in (-2.1, 1.7)], (0, 5, 0))
    for i in range(5):
        for s in (-1, 1): p.lathe('glowLanternRed', [(.05, 0), (.095, .09), (.05, .18)], -1.75 + i * .8, 1.3, s * .82, 6)
    for x, k in ((-.9, 0), (-.1, 1), (.7, 0)):
        p.hull('catBlack', [(.5, x, .15, .3, .24), (.85, x, .15, .32, .2), (1.02, x, .15, .12, .1), (1.08, x, .15, .16, .17),
            (1.24, x, .15, .1, .1)], 'y', 6, 2)

@model('town', 11, 3, 2.7)
def yakatabune(p):
    # прогулочная лодка: палуба y=0.55, открытые борта, пологая крыша, красные фонари по краю, столики и подушки
    S = hull(p, 11, 2.5, .72, bow=.55, n=16, inner=False, stern=.88, t=.06, full=.7); D = .55
    G = [(x, w * lerp(.93, 1, .6) - .05) for x, w, y0, y1 in S if y0 < D - .05]
    for j in range(8):
        surf(p, 'plank', [[(x, D + (.0 if j % 2 else .003), lerp(-w, w, (j + a) / 8)) for a in (.006, .994)] for x, w in G[::4]
            + [G[-1]]], (0, -9, 0))
    for s in (1, -1):
        surf(p, 'hullWood', [[(x, D if v == 0 else y1, s * (w * lerp(.93, 1, .6 if v == 0 else 1) - .055)) for v in (0, 1)] for x, w,
            y0, y1 in S if y0 < D - .05], (0, .6, 0), out=False)
    for s in (1, -1):
        surf(p, 'cedarDark', [[(x, lerp(y0, y1, .45) + a, s * (w * .93 + b)) for a, b in ((-.05, -.01), (0, .035), (.05, .012))] for x,
            w, y0, y1 in S[::2]], (0, .3, 0))
    x0, x1, hw = -3.7, 3.05, 1.07; X = np.linspace(x0, x1, 6)
    for x in X:
        [p.box('cedar', .065, 1.95, .065, x, D, s * hw, r=.006) for s in (-1, 1)]
        [p.rod('cedar', (x + a * .2, 2.43, s * hw), (x, 2.2, s * hw), .016, seg=4) for s in (-1, 1) for a in (-1, 1)]
        p.box('cedarDark', .06, .08, 2.2, x, 2.43, 0, r=0)
    for s in (-1, 1):
        p.box('cedarDark', x1 - x0 + .3, .09, .07, (x0 + x1) / 2, 2.43, s * hw, r=.006)
        p.box('cedar', x1 - x0, .035, .05, (x0 + x1) / 2, .93, s * hw, r=.005)
        p.box('cedar', x1 - x0, .03, .03, (x0 + x1) / 2, .73, s * hw, r=0)
        p.box('cedar', x1 - x0, .06, .02, (x0 + x1) / 2, 2.26, s * hw, r=0)
        bars(p, 'cedar', [(x0 + .15 + i * .3, 2.36, s * hw - .01, .02, .15) for i in range(23)], .02) if s > 0 else None
    # крыша: тонкие доски, прогиб к краям, гребень
    f = lambda v: 2.85 - .16 * v - .14 * v * v
    ov = 1.34
    RX = np.linspace(x0 - .45, x1 + .55, 6)
    up = lambda x: .06 * abs((x + .2) / 4) ** 3
    for s in (-1, 1):
        surf(p, 'hullWood', [[(x, f(v) + up(x), s * ov * v) for v in (0, .35, .7, 1)] for x in RX], (0, 0, 0))
        surf(p, 'cedar', [[(x, f(v) + up(x) - .05, s * ov * v) for v in (0, .5, 1)] for x in RX], (0, 9, 0))
        p.loft('cedarDark', [[(x, f(1) + up(x) + a, s * (ov + b)) for a, b in ((-.07, -.02), (-.07, .02), (.02, .02), (.02, -.02))]
            for x in RX])
        for x in np.linspace(x0 - .3, x1 + .4, 8):
            p.loft('cedarDark', [[(x + a, f(v) + up(x) + h, s * ov * v) for a,
                h in ((-.018, -.01), (.018, -.01), (.018, .025), (-.018, .025))] for v in (.02, .5, 1)], False, True)
    p.loft('cedarDark', [[(x, f(0) + up(x) + a, b) for a, b in ((-.02, -.07), (-.02, .07), (.07, .05), (.07, -.05))] for x in RX])
    for x in (RX[0], RX[-1]):
        p.loft('cedarDark', [[(x + a, f(abs(v)) + up(x) + h, v * ov) for a, h in ((-.02, -.12), (.02, -.12), (.02, .03), (-.02, .03))]
            for v in (-1, -.5, 0, .5, 1)])
    n = 8      # фонари
    for s in (-1, 1):
        p.tube('rope', [(x, 2.42 + up(x) - .015 * (i % 2), s * (ov - .07)) for i,
            x in enumerate(np.linspace(x0 - .4, x1 + .5, n + 1))], .005, 3, cap=False)
        for i in range(n):
            x = x0 - .4 + (x1 - x0 + .9) * (i + .5) / n
            lantern(p, 'glowLanternRed', .092, .22, x, 2.17 + up(x), s * (ov - .07), 3, 7, ring=False, lite=True)
    for x in (x0 - .35, x1 + .45): lantern(p, 'glowLantern', .14, .42, x, 2.05, 0, 6, 9, kind='long')
    for i, x in enumerate((-2.75, -.95, .85, 2.5)):     # столики и подушки
        p.box('lacquerBlack', .95, .03, .55, x, D + .27, 0, r=.006)
        [p.box('lacquerBlack', .045, .27, .045, x + a * .4, D, b * .2, r=0, open='ud') for a in (-1, 1) for b in (-1, 1)]
        p.box('lacquerRed', .5, .012, .3, x, D + .3, 0, r=.003)
        for k in range(3):
            a = x - .24 + (k % 2) * .48
            b = -.14 + (k // 2) * .28
            q = D + .312
            p.lathe(('ceramicWhite', 'ceramicBlue')[k % 2], [(.03, 0), (.055, .03), (.001, .012)], a, q, b, 7)
            p.ball(('foodB', 'foodA', 'bambooGreen')[(i + k) % 3], .03, a, q + .018, b, seg=5, n=2, sy=.7, a0=0)
        p.lathe('ceramicWhite', [(.03, 0), (.036, .05), (.013, .1), (.018, .125)], x + .03, D + .312, .02, 7)
        [p.lathe('ceramicBlue', [(.016, 0), (.022, .035), (.001, .012)], x + c, D + .312, d, 6) for c, d in ((-.08, .06), (.12, -.07))]
        for s in (-1, 1):
            [p.box(('zabuton', 'clothIndigo')[(i + (c > 0)) % 2], .44, .055, .44, x + c, D + .003, s * .6, r=.02, ry=3 * s)
                for c in (-.25, .25)]
    p.box('cedarDark', .5, .3, 1.0, 4.05, .62, 0, r=.02)
    p.lathe('copper', [(.05, 0), (.05, .08), (.03, .1)], 4.95, 1.1, 0, 8)
    rope_ring(p, 4.4, .93, .1, .16, 3, .016)
    p.tube('cypress', [(-6.0, .3, .25), (-5.2, .95, .15), (-4.0, 1.5, 0)], [.03, .036, .028], 6)
    p.box('cypress', .8, .025, .17, -5.95, .33, .25, r=.008, rz=39)
    board(p, 'cedarDark', 1.7, .28, .05, -4.9, .82, 0, 'z', seg=2, seed=4)

# ---------- баржа ----------
@model('town', 16, 1.15, 7)
def barge_hull(p):
    # настил y=1.1; чёрный просмолённый борт, кнехты, покрышки, канат
    L, B, H = 16, 7, 1.1
    E = [(-L / 2, .35), (-L / 2 + 1.0, 0), (L / 2 - 1.0, 0), (L / 2, .35)]
    V = lambda z: [(x, y, z) for x, y in E] + [(L / 2, H - .05, z), (-L / 2, H - .05, z)]
    for s in (1, -1):
        Q = np.array(V(s * B / 2))
        F = [[0, 1, 2, 3, 4, 5] if s > 0 else [5, 4, 3, 2, 1, 0]]
        p.add(Q, F, 'hullWood', grain_uv(Q, F, 0))
    for s in (1, -1):
        a, b = (3, 4) if s > 0 else (5, 0)
        F = V(B / 2), V(-B / 2)
        Q = np.array([F[0][a], F[1][a], F[1][b], F[0][b]])
        p.add(Q, [[0, 1, 2, 3]], 'hullWood', grain_uv(Q, [[0, 1, 2, 3]], 2))
    for i in range(18):
        board(p, 'plank', B - .06, L / 18 - .014, .05, -L / 2 + L / 18 * (i + .5), H - .05, 0, 'z', seg=1, seed=i, wav=.004)
    for s in (-1, 1):
        for y in (.35, .7): p.box('beam', L - .5, .12, .08, 0, y, s * (B / 2 + .02), r=.01)
        [p.box('beam', .1, .8, .06, x, .25, s * (B / 2 + .03), r=0, open='ud') for x in np.linspace(-7, 7, 6)]
        for x in (-5.2, 0, 5.2):
            p.tube('rubber', [(x + .26 * math.cos(a), .72 + .26 * math.sin(a), s * (B / 2 + .14)) for a in np.arange(10) * PI / 5],
                .085, 5, wrap=True)
            p.tube('rope', [(x, .97, s * (B / 2 + .14)), (x, 1.12, s * (B / 2 - .05))], .014, 4)
        board(p, 'cedarDark', L - .1, .16, .055, 0, H, s * (B / 2 - .1), seg=6, seed=s, wav=.004)
        for x in (-7.2, 7.2):
            p.lathe('iron', [(.07, 0), (.07, .11), (.1, .13), (.03, .16)], x, H, s * 3.0, 7)
            p.box('iron', .3, .02, .3, x, H, s * 3.0, r=0, open='d')
    rope_ring(p, 7.0, H + .02, 2.2, .3, 4, .024)
    p.box('beam', .3, .1, B - .1, -L / 2 + .12, H - .02, 0, r=.01)
    p.box('beam', .3, .1, B - .1, L / 2 - .12, H - .02, 0, r=.01)
@model('town', .8, 1.3, .8)
def mortar_tube(p):
    # мортира: железная труба с кольцами в деревянной раме, мешки с песком, свежая верёвочная обвязка
    r = .175
    p.lathe('mortar', [(r, .03), (r, 1.18), (r + .012, 1.185), (r + .012, 1.22), (r, 1.23), (r - .014, 1.225), (r - .016, .5)], seg=20,
        cap=.5)
    p.lathe('charge', [(r - .016, .55), (.001, .551)], seg=16)
    for y in (.22, 1.0):
        p.lathe('iron', [(r, y), (r + .012, y + .006), (r + .012, y + .044), (r, y + .05)], seg=16, cap=False)
        p.box('iron', .05, .036, .03, 0, y + .007, r + .02, r=.004)
        p.cyl('steel', .009, .07, -.035, y + .025, r + .024, seg=6, axis='x', b=.002)
    for a in (-1, 1):
        for b in (-1, 1): board(p, 'cedarDark', .86, .075, .07, a * .26, 0, b * .26, 'y', seg=3, seed=a + b * 2, wav=.004, bev=.008)
        for y in (.1, .7):
            board(p, 'cedar', .7, .1, .034, 0, y + .033, a * .315, seg=2, seed=a + y * 7, wav=.004, rx=90)
            board(p, 'cedar', .7, .1, .034, a * .315, y + .05, 0, 'z', seg=2, seed=a + y * 9, wav=.004, rz=90)
    for y in (.45, .5):
        p.tube('rope', bend([(.3, y, .3), (-.3, y + .01, .3), (-.3, y, -.3), (.3, y + .01, -.3)], .04, 2, True), .012, 5, wrap=True)
    bow(p, 'rope', .12, .49, .315, .07, .009)
    [cushion(p, 'sandbag', .56, .18, .27, x, 0, z, ry=ry, n=10) for x, z,
        ry in ((.03, .4, 5), (-.04, -.4, -6), (.41, .02, 86), (-.41, -.03, 96))]
    p.box('paperWashi', .1, .14, .002, 0, .74, .3345, r=0, rz=2)
@model('town', 1.4, .8, .45)
def mortar_rack(p):
    for i in range(5):
        x = (i - 2) * .25
        r = .062
        p.lathe('mortar', [(r, .04), (r, .74), (r + .006, .75), (r - .008, .768), (r - .01, .4)], x, 0, 0, 12, cap=.5)
        p.lathe('charge', [(r - .01, .42), (.001, .421)], x, 0, 0, 10)
        p.lathe('iron', [(r, .56), (r + .006, .575), (r, .59)], x, 0, 0, 12, cap=False)
        p.lathe('paperKraft', [(r - .01, .69), (.03, .73), (.001, .735)], x, 0, 0, 10) if i in (1, 3) else None
    for y in (.14, .5):
        [board(p, 'cedar', 1.34, .09, .028, 0, y + .03, s * .085, seg=2, seed=s + y * 5, wav=.003, rx=90) for s in (-1, 1)]
    for s in (-1, 1):
        p.box('cedarDark', .05, .62, .16, s * .645, 0, 0, r=.006)
        p.box('cedarDark', .07, .05, .44, s * .645, 0, 0, r=.008)
        p.rod('cedarDark', (s * .645, .42, .06), (s * .645, .04, .2), .014, seg=5)
    p.tube('rope', [(-.6, .755, .05), (-.4, .785, .075), (-.12, .77, .08), (.12, .785, .08), (.38, .77, .075), (.62, .62, .1),
        (.68, .3, .16)], .007, 4)
