# b_ws_house.py — быт мастерской и веранды: одежда на крючках, метла, веер, колокольчик, норэн, свинка-курильница, бонсай, арбуз, радио.
@model('workshop', 1.0, 1.02, .12)
def apron_hook(p):
    # рейка с крючками: хаппи с белым воротом, фартук, платок; спинка на z=0, низ одежды y=0
    with p.at(0, -.235, 0): clothes(p)
def clothes(p):
    board(p, 'cedarDark', 1.0, .09, .022, 0, 1.17, .011, seg=5, seed=2, rx=90)
    for x in (-.4, -.1, .2, .42): p.tube('iron', [(x, 1.23, .02), (x, 1.225, .06), (x, 1.2, .075), (x, 1.215, .09)], .005, 5)
    def coat(x, y1):
        # хаппи: стан, рукава, ворот
        rows = [(0, .1, .03), (.05, .36, .05), (.12, .5, .055), (.3, .5, .06), (.62, .52, .07), (.86, .55, .075)]; n = 18
        for f, z0 in ((1, .068), (-1, .022)):
            G = [[(x + (i / n - .5) * w, y1 - t - .012 * math.sin(i * 1.1) * (t > .5), z0 + f * d * .35 * (1 - (2 * i / n - 1) ** 2)
                + .009 * math.sin(i * 1.9 + t * 3) * min(1, t * 2)) for i in range(n + 1)] for t, w, d in rows]
            surf(p, 'clothIndigo', G, (x, y1 - .4, .045))
        for s in (-1, 1):
            G = lambda z, k: [[(x + s * (.2 + u * .15), y1 - .08 - u * .06 - v * (.3 - .02 * u), z
                + k * .012 * math.sin(v * 3 + u * 5)) for u in (0, .33, .66, 1)] for v in (0, .5, 1)]
            surf(p, 'clothIndigo', G(.075, 1), (x, 1, .045))
            surf(p, 'clothIndigo', G(.02, 1), (x, 1, .045))
            p.tube('clothWhite', [(x + s * .352, y1 - .15 - v * .27, .048) for v in (0, .5, 1)], .008, 4, flat=2)
            p.tube('clothWhite', spline([(x + s * .055, y1 + .005, .045), (x + s * .05, y1 - .12, .1), (x + s * .036, y1 - .4, .108),
                (x + s * .036, y1 - .862, .108)], 3), .03, 4, flat=.3)
        p.lathe('clothRed', [(.085, 0), (.085, .002), (.001, .0025)], x, y1 - .32, -.004, 20, 'z', M=move(0, 0, .002))
        p.tube('clothWhite', [(x + .06 * math.cos(a), y1 - .32 + .06 * math.sin(a), .0) for a in np.arange(16) * PI / 8], .004, 3,
            wrap=True)
    coat(-.25, 1.2)
    G = folds(.42, .78, 14, .016, 3, 2.2, 5, .3, 1.02, .05, .12)
    cloth(p, 'clothGrey', G, .004)
    cloth(p, 'clothGrey', folds(.2, .16, 6, .006, 3, 1, 2, .3, 1.17, .05, .9), .004)
    for s in (-1, 1):
        p.tube('rope', spline([(.3 + s * .1, 1.16, .05), (.2, 1.23, .062)] if s < 0 else [(.4, 1.16, .05), (.42, 1.22, .062)], 2),
            .004, 4)
        p.tube('rope', spline([(.3 + s * .21, 1.0, .052), (.3 + s * .235, .8, .06), (.3 + s * .22, .6, .055)], 3), .004, 4)
    p.box('clothGrey', .15, .13, .006, .3, .72, .072, r=.002, rx=-3)
    cloth(p, 'clothWhite', folds(.09, .42, 8, .01, 8, 2, 4, -.1 + .0, 1.21, .078, .6), .003)

@model('workshop', .34, 1.3, .12)
def broom(p):
    # хоки: прутья, обвязанные верёвкой; стоит прутьями вниз
    bam(p, (0, .34, 0), (.01, 1.3, 0), .012, step=.2, seg=8); R = random.Random(4)
    p.lathe('straw', [(.105, .12), (.075, .26), (.034, .42), (.02, .48)], seg=12, sz=.42)
    for i in range(42):
        a = R.uniform(0, 2 * PI)
        r = R.uniform(.5, 1)
        x, z = math.cos(a) * r, math.sin(a) * r * .42
        p.tube('straw', [(x * .03, .44, z * .03), (x * .09, .2, z * .09),
            (x * .15 + R.uniform(-.015, .015), R.uniform(0, .05), z * .14)], [.0035, .0035, .0018], 3, cap=False)
    for y, r in ((.445, .032), (.4, .042), (.34, .057)): rings(p, 'rope', (0, y, 0), r, 4, .003, seg=12, k=3, sz=.5)
@model('workshop', .25, .38, .02)
def fan_uchiwa(p):
    # круглый веер, стоит вертикально лицом к +Z, рукоять вниз
    p.box('bamboo', .022, .17, .008, 0, 0, 0, r=.003); P = [(q[0], .255 + q[1]) for q in oval(.25, .235, 28, 2.3)]
    p.prism('paperWashi', P, .0024, axis='z', b=.0005); p.tube('clothIndigo', [(a, b, 0) for a, b in P], .003, 4, wrap=True)
    for i in range(-8, 9):
        a = i * 9.5 * D2R
        c, q = math.cos(a), math.sin(a)
        L = (.11 * c + math.sqrt(max(0, (.11 * c) ** 2 + (c * c + (q * .94) ** 2) * (.112 ** 2 - .11 ** 2)))) / (c * c
            + (q * .94) ** 2) if abs(i) < 8 else .06
        L = min(L, .215)
        p.box('bamboo', .0022, L, .0036, q * L / 2, .148 + c * L / 2 - L / 2, 0, r=0, rz=-i * 9.5)
    P2 = [(.05 * math.cos(t), .285 + .05 * math.sin(t)) for t in np.arange(20) * PI / 10]
    p.prism('clothRed', P2, .0044, axis='z', b=0)
    p.tube('bamboo', [(-.06, .19, 0), (0, .165, 0), (.06, .19, 0)], .003, 4)
@model('workshop', .1, .42, .1)
def wind_chime(p):
    # фурин: точка подвеса — верх y=0.42; узел tail — язычок и бумажная полоска, ось там же, где нить
    p.lathe('glass', [(.036, .285), (.042, .29), (.05, .32), (.044, .352), (.02, .372), (.004, .375)], seg=20, cap=False)
    p.lathe('clothRed', [(.0462, .306), (.0505, .32), (.0492, .331)], seg=20, cap=False)
    p.tube('rope', [(0, .37, 0), (0, .42, 0)], .0014, 4)
    p.ball('clothRed', .005, 0, .379, 0, seg=6, n=4)
    q = p.node('tail', 0, .37, 0)
    q.tube('rope', [(0, .37, 0), (0, .19, 0)], .001, 3)
    q.cyl('ceramicWhite', .005, .024, 0, .285, 0, seg=6, b=.001)
    cloth(q, 'paperWashi', [[(x, y, .004 * math.sin(y * 30)) for x in (-.026, .026)] for y in (.19, .14, .09, .045, 0)], .0006)
    cloth(q, 'clothIndigo', [[(x, y, .004 * math.sin(y * 30) + .0009) for x in (-.026, .026)] for y in (.05, .02)], .0024)
@model('workshop', 1.5, 1.1, .06)
def noren(p):
    # штора: четыре полотна n1..n4, оси на шесте (y=1.07); узор — светлая полоса и круг
    bam(p, (-.75, 1.07, 0), (.75, 1.07, 0), .013, step=.3, seg=8)
    for i in range(4):
        x = -.5475 + i * .365
        q = p.node(f'n{i + 1}', x, 1.07, 0)
        cloth(q, 'clothIndigo', folds(.355, 1.02, 12, .012, i * 1.7, 1.6, 7, x, 1.03, 0, .02), .003)
        for k in (-1, 0, 1):
            q.lathe('clothIndigo', [(.0165, -.022), (.0165, .022)], x + k * .13, 1.07, 0, 8, 'x', cap=False)
            q.box('clothIndigo', .044, .035, .004, x + k * .13, 1.02, .0, r=0)
        cloth(q, 'clothWhite', [[(a, b, c + .0016) for a, b, c in r]
            for r in folds(.355, 1.02, 12, .012, i * 1.7, 1.6, 7, x, 1.03, 0, .02)[5:7]], .0062)
@model('workshop', .2, .2, .27)
def mosquito_coil(p):
    # кая-яри-бута: керамическая свинка, внутри спираль; дырой к +Z
    S = [(.12, .062), (.118, .068), (.1, .078), (.03, .088), (-.05, .083), (-.1, .06), (-.125, .036), (-.135, .034)]
    ring = lambda r, z: [(r * math.cos(a), .098 + r * math.sin(a), z) for a in np.arange(22) * PI / 11]
    p.loft('ceramicWhite', [ring(r, z) for z, r in S[::-1]], True, False)
    surf(p, 'ceramicWhite', [ring(r - .006, z) for z, r in S[:6]], (0, .098, 0), out=False, closed=True)
    surf(p, 'ceramicWhite', [ring(.062, .12), ring(.056, .12)], (0, .098, -1))
    for s in (-1, 1):
        [p.lathe('ceramicWhite', [(.018, 0), (.02, .03), (.02, .045)], s * .045, 0, z, 9) for z in (-.055, .065)]
        p.prism('ceramicWhite', [(s * .03, .15), (s * .062, .135), (s * .066, .182)], .012, 0, 0, -.095, axis='z', b=.004)
        p.ball('lacquerBlack', .006, s * .03, .118, -.121, seg=7, n=5)
        p.ball('lacquerBlack', .006, s * .012, .098, -.134, seg=6, n=4)
    P = [((.008 + .0055 * a / PI) * math.cos(a), .1 + (.008 + .0055 * a / PI) * math.sin(a), .03) for a in np.linspace(0, 7 * PI, 60)]
    p.tube('leafDark', P, .0036, 4)
    p.tube('iron', [(0, .1, .03), (0, .04, .03), (0, .02, .06)], .002, 3)
    p.tube('iron', spline([(0, .185, .05), (0, .215, .02), (0, .185, -.02)], 4), .0025, 4)
    p.tube('clothRed', [(.0905 * math.cos(a), .098 + .0905 * math.sin(a), .0) for a in np.arange(20) * PI / 10], .003, 4, wrap=True)
@model('workshop', .42, .4, .3)
def bonsai(p):
    # сосна в плоском горшке
    p.loft('ceramicBlue', [[(a, y, -b) for a, b in rrect(w, d, .02, 2)] for y, w,
        d in ((.008, .23, .15), (.012, .24, .16), (.06, .27, .19), (.068, .285, .2), (.075, .285, .2), (.076, .262, .178), (.062, .26,
        .175))], True, False)
    [p.box('ceramicBlue', .03, .01, .025, s * .09, 0, t * .055, r=.002) for s in (-1, 1) for t in (-1, 1)]
    p.ball('moss', .13, 0, .062, 0, sy=.16, sz=.66, seg=14, n=6, a0=0)
    T = spline([(-.03, .06, 0), (-.05, .11, .01), (.0, .165, .015), (.06, .2, 0), (.035, .26, -.015), (.0, .3, 0)], 5)
    p.tube('bark', T, [.021, .017, .014, .011, .008, .005], 8)
    for a, b, r in (((-.02, .145, .01), (-.13, .175, .03), .075), ((.055, .2, 0), (.15, .215, -.01), .07),
        ((.04, .25, -.01), (-.06, .275, -.05), .06), ((.0, .3, 0), (.005, .325, .0), .075), ((.03, .19, .01), (.06, .18, .09), .055)):
        p.tube('bark', spline([a, lerp(np.array(a), np.array(b), .5) + (0, .012, 0), b], 3), [.007, .004], 5)
        needle_pad(p, *b, r, seed=int(r * 999 + b[0] * 99), n=34, leaf=.034)
def needle_pad(p, x, y, z, r, seed=1, n=40, leaf=.1, mat='pine', sy=.42, body=True):
    """Подушка сосновой хвои: тёмное тело и пучки игл по верху."""
    R = random.Random(seed); o = (x, y - r * .5, z)
    if body: p.ball(mat, r * .86, x, y, z, sy=sy, sz=.92, seg=8, n=3, a0=-35)
    I = []
    for i in range(n):
        t = i / n
        e = math.acos(1 - t * 1.12)
        a = i * 2.39996 + R.uniform(-.2, .2)
        d = np.array((math.sin(e) * math.cos(a), max(-.1, math.cos(e)), math.sin(e) * math.sin(a)))
        c = np.array((x, y, z)) + d * (r * .92, r * sy, r * .88)
        I.append((c, d + np.array((R.uniform(-.4, .4), R.uniform(.0, .5), R.uniform(-.4, .4))), leaf * R.uniform(.8, 1.25),
            R.uniform(0, 360), o))
    return cards(p, mat, I, 'tuft', .8)
@model('workshop', .36, .1, .3)
def watermelon(p):
    p.lathe('ceramicBlue', [(.07, 0), (.075, .008), (.15, .022), (.165, .032), (.16, .034), (.07, .014), (.001, .013)], seg=28,
        sx=1.08, sz=.9)
    for i, (x, z, ry, rx) in enumerate(((-.07, .03, 20, 0), (.0, .045, -8, 0), (.075, .02, -35, 0), (-.03, -.05, 80, 0),
        (.05, -.06, 130, 0))):
        with p.at(x, .02, z, ry=ry):  # ломоть: дуга корки, белая кайма, красный клин
            A = np.linspace(-58, 58, 9) * D2R; r = .062; c = .066; f = lambda q: [(q * math.sin(a), c - q * math.cos(a)) for a in A]
            p.prism('foodA', [*f(r * .9), (0, .078)], .026, axis='z', b=.001)
            p.prism('paperWashi', [*f(r * .96), *f(r * .9)[::-1]], .0262, axis='z', b=0)
            p.prism('leafDark', [*f(r), *f(r * .96)[::-1]], .0264, axis='z', b=0)
            for k in range(5):
                [p.ball('charge', .0024, (-.022 + k * .011), .034 + .012 * (k % 2), s * .0132, seg=4, n=2, sy=1.6) for s in (-1, 1)]
@model('workshop', .42, .28, .19)
def radio_old(p):
    # ламповый приёмник: деревянный корпус, ткань динамика, шкала (glowLamp)
    P = rrect(.42, .27, .05, 5, 0, .145)
    p.prism('cedar', P, .18, 0, 0, 0, axis='z', b=.008)
    [p.box('cedarDark', .05, .012, .15, s * .15, 0, 0, r=.003) for s in (-1, 1)]
    p.prism('straw', rrect(.2, .17, .02, 4, -.085, .16), .003, 0, 0, .0905, axis='z', b=0)
    [p.box('cedarDark', .008, .17, .006, x, .075, .092, r=.002) for x in (-.135, -.085, -.035)]
    p.prism('cedarDark', rrect(.15, .09, .012, 3, .11, .2), .008, 0, 0, .09, axis='z', b=.002)
    p.box('glowLamp', .13, .062, .002, .11, .169, .0945, r=0)
    p.box('clothRed', .0015, .06, .001, .125, .17, .0958, r=0)
    [p.box('lacquerBlack', .0012, .014, .0008, .055 + i * .012, .21, .0958, r=0) for i in range(10)]
    for x, r in ((.06, .016), (.11, .016), (.16, .016)):
        p.lathe('lacquerBlack', [(r, 0), (r, .012), (r * .85, .017), (.001, .018)], x, .105, .09, 14, 'z')
        p.box('ceramicWhite', .0016, .01, .0006, x, .108, .1075, r=0)
    p.box('brass', .05, .008, .002, -.085, .06, .0905, r=0)
