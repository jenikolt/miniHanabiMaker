# b_tw_big.py — высотные вещи города: труба бани, водонапорная башня, пагода, тории, столб; мелочи крыш.
@model('town', 1.7, 14, 1.7)
def bathhouse_chimney(p):
    p.box('stoneWall', 1.6, .9, 1.6, r=.04)
    p.lathe('plasterWall', [(.56, .85), (.52, 1.1), (.36, 13.4), (.42, 13.45), (.42, 13.75), (.37, 13.78), (.37, 14), (.28, 14),
        (.28, 13.2), (.001, 13.2)], seg=16)
    for y in (3.2, 5.8, 8.4, 11):
        r = lerp(.52, .36, (y - 1.1) / 12.3); p.lathe('iron', [(r, y), (r + .025, y + .05), (r, y + .1)], seg=16, cap=False)
    for i in range(20): y = 1.3 + i * .61; r = lerp(.52, .36, (y - 1.1) / 12.3); p.box('iron', .34, .025, .025, 0, y, r + .1, r=0)
    for s in (-1, 1): p.rod('iron', (s * .17, 1.2, .62), (s * .17, 13.4, .46), .016, seg=4)
    for i in range(3):
        a = i * 2 * PI / 3 + .5
        p.rod('iron', (.4 * math.cos(a), 11.05, .4 * math.sin(a)), (.62 * math.cos(a), .9, .62 * math.sin(a)), .012, seg=3)
@model('town', 3.2, 9, 3.2)
def water_tower(p):
    # деревянный бак на стойках
    for a in (-1, 1):
        for b in (-1, 1): p.rod('cedarDark', (a * 1.45, 0, b * 1.45), (a * 1.05, 5.6, b * 1.05), .11, .1, 6)
    for y, w in ((1.9, 1.32), (3.8, 1.18)):
        for r in (0, 90):
            with p.at(ry=r): [p.box('cedarDark', w * 2 + .3, .14, .08, 0, y, s * w, r=0) for s in (-1, 1)]
    for r in range(4):
        with p.at(ry=r * 90):
            for y0, y1, w0, w1 in ((.1, 1.95, 1.44, 1.32), (1.95, 3.85, 1.32, 1.18), (3.85, 5.5, 1.18, 1.06)):
                p.rod('iron', (-w0, y0, w0), (w1, y1, w1), .02, seg=3); p.rod('iron', (w0, y0, w0), (-w1, y1, w1), .02, seg=3)
    for i in range(6): p.box('cedarDark', 2.7, .1, .3, 0, 5.6, -1.15 + i * .46, r=0)
    n = 18
    p.lathe('cedar', [(1.3, 5.7), (1.24, 8.0)], seg=n, cap=False)
    [p.lathe('iron', [(r, y), (r + .02, y + .035), (r, y + .07)], seg=n, cap=False) for y,
        r in ((5.9, 1.296), (6.35, 1.284), (6.9, 1.27), (7.6, 1.252))]
    p.lathe('tin', [(1.42, 7.95), (1.42, 8.02), (.12, 8.85), (.1, 9.0), (.001, 9.02)], seg=n, cap=.5)
    p.rod('iron', (0, 5.6, 0), (0, 0, 0), .07, seg=6)
    [p.rod('iron', (s * .2 + .9, 0, 1.75), (s * .2 + .55, 8, 1.36), .018, seg=3) for s in (-1, 1)]
    [p.box('iron', .4, .02, .02, .9 - .35 * i / 13, .4 + i * .6, 1.74 - .39 * i / 13, r=0) for i in range(13)]

@model('town', 7.6, 22, 7.6)
@far
def pagoda(p):
    # пять ярусов: стены уже кверху, крыши с поднятыми углами, шпиль сорин с девятью кольцами
    p.box('stoneWall', 5.6, .7, 5.6, r=0); p.box('stoneWall', 1.6, .35, .6, 0, 0, 3.0, r=0); y = .7
    for k in range(5):
        w = 3.5 - .32 * k; H = 2.0 - .1 * k if k else 2.5; ov = 1.95 - .13 * k; half = w / 2 + ov; rise = 1.05 - .04 * k
        V = [(a * w / 2, yy, b * w / 2) for yy in (y, y + H) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        p.add(V, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], 'plasterWall')
        for s in range(4):
            with p.at(ry=s * 90):
                bars(p, 'lacquerRed', [(-w / 2 + w * i / 3, y + H / 2, w / 2, .2, H) for i in range(4)]
                    + [(0, y + H * .72, w / 2, w, .16)], .07)
                q = w / 3
                pane(p, 'cedarDark', 0, y + .18, w / 2 + .01, q - .2, H * .66)
                for t in (-1, 1):
                    pane(p, 'glowWindow' if k in (0, 2) and s % 2 == 0 else 'bambooGreen', t * q, y + H * .3, w / 2 + .01, q - .26,
                        H * .34)
                    if k < 2: bars(p, 'lacquerRed', [(t * q + (j - .5) * .26, y + H * .47, w / 2, .06, H * .34) for j in range(2)], .04)
                # кронштейны
                [p.box('lacquerRed', .3, .24, .95, -w / 2 + w * i / 2, y + H * .84, w / 2 + .42, r=0, open='bu') for i in range(2)]
                bars(p, 'lacquerRed', [(0, y + H * .97, w / 2 + .7, w + 1.3, .14)], .1)
                if k:
                    bars(p, 'lacquerRed', [(0, y - .02, w / 2 + .42, w + .9, .1)], .05)
                    pane_up(p, 'cedarDark', 0, y + .02, w / 2 + .23, w + .9, .46)
                    bars(p, 'lacquerRed', [(0, y + .4, w / 2 + .42, w + 1.0, .06)]
                        + [(x, y + .2, w / 2 + .42, .07, .4) for x in np.linspace(-w / 2 - .42, w / 2 + .42, 4)], .05)
        top = y + H + rise * .72
        f = slope_y(top, rise, .5, .42, half)
        g = .5 if k == 4 else w / 2 - .05
        g = .12 if k == 4 else g
        run = half - g
        f4 = (lambda a, v: f(a, v)) if k < 4 else slope_y(top + .75, rise + .75, .5, .42, half)
        for s in range(4):
            with p.at(ry=s * 90):
                P = lambda a, v: (a, f4(a, v), g + run * v)
                vz = lambda a: max(0, (abs(a) - g) / run)
                tiles(p, half, vz, P, 2.6, 2, False, cols=5, edge=.12)
                soffit(p, half, vz, P, 'cedarDark', .14, 2)
                hipline(p, lambda t: (lerp(g, half, t), f4(lerp(g, half, t), t), lerp(g, half, t)), 0, .085, n=2)
                if k in (0, 4):
                    p.tube('brass', [(half - .12, f4(half, 1) - .14, half - .12), (half - .12, f4(half, 1) - .4, half - .12)],
                        [.03, .09], 3, cap=False)
        y = top - .12 if k < 4 else top + .7
    p.box('copper', .7, .3, .7, 0, y - .05, 0, r=.02)
    p.ball('copper', .3, 0, y + .25, 0, seg=10, n=5, a0=0)
    p.rod('copper', (0, y, 0), (0, 21.75, 0), .06, .04, 6)
    L = 21.0 - y - .9
    for i in range(9):
        r = .42 - .025 * i; p.lathe('copper', [(r, 0), (r + .02, .06), (r - .05, .05), (r, 0)], 0, y + .75 + i * L / 9, 0, 7, cap=False)
    for a in (0, 90):
        p.prism('copper', [(0, 20.6), (.28, 20.8), (.2, 21.0), (.24, 21.2), (0, 21.5), (-.24, 21.2), (-.2, 21.0), (-.28, 20.8)], .03,
            axis='z', b=0, M=rot(ry=a))
    p.ball('copper', .12, 0, 21.78, 0, seg=8, n=6, sy=1.5)

@model('town', 5.4, 4.6, .8)
def torii(p):
    # мёдзин-тории: наклонные столбы, выгнутый двойной ригель, табличка и верёвка симэнава
    for s in (-1, 1):
        p.lathe('lacquerRed', [(.17, .3), (.145, 4.0)], seg=14, M=move(s * 2.0, 0, 0) @ rot(rz=s * 2.2), cap=False)
        p.lathe('lacquerBlack', [(.2, .0), (.2, .32), (.175, .36)], s * 2.0, 0, 0, 14, cap=False)
        p.lathe('stoneWall', [(.32, 0), (.3, .1), (.2, .12)], s * 2.0, 0, 0, 12)
        p.lathe('lacquerRed', [(.19, 3.86), (.2, 3.92), (.2, 4.0)], s * 1.855, 0, 0, 14, cap=False)
    X = np.linspace(-1, 1, 11)
    c = lambda x: .2 * abs(x) ** 2.6
    bar = lambda m, y, h, w, L, sl: p.loft(m,
        [[(x * (L + sl * k), y + c(x) + h * a, w * b) for a, b, k in ((0, -.5, 0), (0, .5, 0), (1, .5, 1), (1, -.5, 1))] for x in X])
    bar('lacquerRed', 3.98, .2, .3, 2.5, .06)
    bar('lacquerRed', 4.18, .16, .36, 2.58, .08)
    bar('lacquerBlack', 4.34, .07, .46, 2.68, .06)
    p.box('lacquerRed', 4.75, .24, .16, 0, 3.22, 0, r=.015)
    [p.box('lacquerRed', .07, .3, .24, s * x, 3.19, 0, r=.008) for s in (-1, 1) for x in (1.7, 2.15)]
    p.box('lacquerRed', .2, .54, .14, 0, 3.45, 0, r=.01)
    p.box('lacquerBlack', .5, .7, .06, 0, 3.4, .13, r=.01, rx=8); p.box('brass', .4, .58, .012, 0, 3.46, .165, r=0, rx=8)
    P = [(x * 1.8, 3.12 - .42 * (1 - x * x), .16) for x in np.linspace(-1, 1, 15)]
    p.tube('straw', P, [.035, .055, .075, .055, .035], 6)
    for x in (-.95, -.32, .32, .95):
        y = 3.12 - .42 * (1 - (x / 1.8) ** 2) - .06
        zig = [(0, 0), (.09, -.09), (.0, -.13), (.1, -.25), (.02, -.29), (.13, -.44)]
        cloth(p, 'paperWashi', [[(x + a - .05, y + b, .17), (x + a + .05, y + b, .17)] for a, b in zig], .002)
    for x in (-.63, 0, .63):
        y = 3.12 - .42 * (1 - (x / 1.8) ** 2); p.lathe('straw', [(.065, -.42), (.02, -.05), (.03, 0)], x, y, .16, 7)

@model('town', 1.9, 8.2, .5)
def pole_power(p):
    p.lathe('cedarDark', [(.15, 0), (.105, 8.2), (.001, 8.25)], seg=9, cap=False)
    [p.box('cedarDark', w, .1, .08, 0, y, .13, r=.006) for y, w in ((7.75, 1.8), (7.15, 1.5))]
    for y, w in ((7.85, 1.8), (7.25, 1.5)):
        for x in (-w / 2 + .1, -w / 4, w / 4, w / 2 - .1):
            p.lathe('ceramicWhite', [(.045, .04), (.05, .06), (.03, .085), (.042, .11), (.001, .145)], x, y, .13, 5, cap=False)
            p.rod('iron', (x, y - .02, .13), (x, y + .05, .13), .01, seg=4)
        for s in (-1, 1): p.rod('iron', (s * w * .33, y - .08, .14), (0, y - .5, .13), .012, seg=4)
    p.lathe('iron', [(.16, 0), (.17, .02), (.17, .5), (.13, .56), (.001, .57)], .33, 5.9, .0, 12)
    p.box('iron', .34, .05, .06, .17, 6.0, 0, r=0)
    p.box('iron', .34, .05, .06, .17, 6.36, 0, r=0)
    p.lathe('ceramicWhite', [(.03, .55), (.02, .66)], .33, 5.9, .05, 6)
    for i in range(7): p.rod('iron', (0, 2.0 + i * .6, 0), ((-1) ** i * .24, 2.0 + i * .6, 0), .012, seg=4)
    p.lathe('iron', [(.17, 0), (.165, .03), (.05, .09), (.03, .16)], .62, 5.2, 0, 12, cap=False)
    p.ball('glowLantern', .055, .62, 5.17, 0, seg=8, n=5)
    p.tube('iron', [(.1, 5.1, 0), (.35, 5.45, 0), (.62, 5.44, 0), (.62, 5.34, 0)], .016, 5)
    p.box('tin', .16, .4, .01, 0, 1.6, .15, r=0)

# ---------- мелочи крыш ----------
@model('town', .4, 1.5, .4)
def chimney_pipe(p):
    p.lathe('tin', [(.09, 0), (.09, 1.15)], seg=10, cap=False)
    p.lathe('tin', [(.14, 0), (.1, .1)], seg=10, cap=False)
    [p.lathe('iron', [(.092, y), (.1, y + .01), (.092, y + .03)], seg=10, cap=False) for y in (.4, .8)]
    p.lathe('tin', [(.19, 1.28), (.19, 1.3), (.001, 1.42)], seg=10, cap=.5)
    [p.rod('iron', (.08 * math.cos(a), 1.12, .08 * math.sin(a)), (.13 * math.cos(a), 1.3, .13 * math.sin(a)), .008, seg=3)
        for a in (0, 2.1, 4.2)]
    [p.rod('iron', (0, .9, 0), (.2 * s, .0, .18), .005, seg=3) for s in (-1, 1)]
@model('town', 1.1, 2.4, .9)
def tv_antenna(p):
    p.rod('steel', (0, 0, 0), (0, 2.4, 0), .018, seg=5); p.rod('steel', (0, 2.15, -.42), (0, 2.15, .42), .012, seg=4)
    for i, (z, w) in enumerate(((-.4, .55), (-.18, .5), (.05, .44), (.22, .4), (.4, .36))):
        p.rod('steel', (-w, 2.15, z), (w, 2.15, z), .008, seg=4)
    for a in (0, 120, 240): c, s = math.cos(a * D2R), math.sin(a * D2R); p.rod('iron', (0, 1.4, 0), (.45 * c, 0, .45 * s), .005, seg=3)
@model('town', 2.7, 2.1, .7)
def laundry(p):
    for s in (-1, 1):
        bam(p, (s * 1.25, 0, 0), (s * 1.2, 2.1, 0), .022, step=1.2, seg=5)
        p.rod('cedarDark', (s * 1.25, 0, -.28), (s * 1.23, 1.0, 0), .018, seg=5)
        p.rod('cedarDark', (s * 1.25, 0, .28), (s * 1.23, 1.0, 0), .018, seg=5)
        p.box('cedarDark', .05, .03, .14, s * 1.21, 1.78, 0, r=0)
    bam(p, (-1.35, 1.84, 0), (1.35, 1.84, 0), .018, step=1.4, seg=5)
    for x, w, h, m, k in ((-.85, .5, .95, 'clothWhite', 1), (-.28, .45, .55, 'clothIndigo', 4), (.22, .4, .7, 'clothWhite', 7),
        (.8, .62, 1.05, 'yukataB', 3)):
        cloth(p, m, folds(w, h, 7, .035, k, 1.6, 3, x, 1.86, .02, .05), .004)
        cloth(p, m, folds(w, h * .4, 5, .01, k, 1.2, 1, x, 1.86, -.026), .004)
    for s in (-1, 1):
        cloth(p, 'yukataB', [[(.8 + s * a, 1.84 - .06 * a - b, .03 + .02 * b) for a in (.28, .42, .56)] for b in (0, .2, .38)], .004)
@model('town', .28, .42, .5)
def cat_roof(p):
    # силуэт кота: сидит на коньке лицом к +Z, хвост свисает по скату
    c = Clay((-.12, -.17, -.36), (.12, .43, .17), .0062)
    c.cap((0, .07, -.05), (0, .24, .035), .095, .062, .05)
    c.ell((0, .325, .06), (.057, .05, .054), .035)
    c.ell((0, .308, .108), (.026, .02, .02), .02)
    for s in (-1, 1):
        c.cap((s * .038, .37, .055), (s * .044, .412, .05), .02, .004, .012)
        c.cap((s * .034, .2, .06), (s * .034, .014, .1), .03, .018, .03)
        c.ell((s * .034, .012, .118), (.018, .012, .024), .01)
        c.ell((s * .066, .06, -.01), (.04, .058, .075), .03)
    P = [(0, .035, -.13), (.03, .026, -.22), (.03, .024, -.29), (-.02, .03, -.335), (-.06, .06, -.33)]
    for a, b, r in zip(P, P[1:], (.024, .022, .02, .018)): c.cap(a, b, r, r - .002, .012)
    c.build(p, 'catBlack', 900)
