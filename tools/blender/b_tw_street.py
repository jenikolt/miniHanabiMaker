# b_tw_street.py — улица праздника: фонари, скамья, перила, забор, велосипед, тележка, каменные вещи, бочки.
@model('town', .31, .44, .31)
def lantern_paper(p): lantern(p, 'glowLantern', .15, .32, 0, .06, 0, 6, 12); tassel(p, 0, .06, 0)
@model('town', .25, .62, .25)
def lantern_long(p): lantern(p, 'glowLantern', .115, .48, 0, .06, 0, 8, 10, kind='long'); tassel(p, 0, .06, 0)
@model('town', .31, .44, .31)
def lantern_red(p): lantern(p, 'glowLanternRed', .15, .32, 0, .06, 0, 6, 12); tassel(p, 0, .06, 0, 'brass')
def tassel(p, x, y, z, mat='clothRed'): p.lathe(mat, [(.012, -.06), (.007, -.02), (.009, -.014), (.001, 0)], x, y, z, 5, cap=.5)
@model('town', .5, 2.3, .4)
def pole_lantern(p):
    # фонарь на столбике с крышей-домиком
    p.box('cedarDark', .3, .1, .3, 0, 0, 0, r=.01, top=(.8, .8))
    p.box('cedarDark', .075, 2.22, .075, 0, 0, 0, r=.008)
    p.box('cedarDark', .05, .05, .36, 0, 2.02, .1, r=.004)
    p.rod('cedarDark', (0, 1.78, .03), (0, 2.03, .2), .014, seg=4)
    for s in (-1, 1): p.box('cedarDark', .3, .014, .46, s * .115, 2.2, .06, r=0, rz=-s * 24)
    p.box('beam', .05, .03, .48, 0, 2.27, .06, r=0)
    lantern(p, 'glowLantern', .115, .44, 0, 1.52, .22, 7, 10, kind='long')
    tassel(p, 0, 1.52, .22)
@model('town', .62, 1.6, .62)
def lantern_stone(p):
    # исидоро: основание, ножка, площадка, световая камера, крыша с завитками, бутон
    p.solid = .5
    h = lambda r, y, n=6: [(r * math.cos(-i * 2 * PI / n + PI / 6), y, r * math.sin(-i * 2 * PI / n + PI / 6)) for i in range(n)]
    L = lambda S: p.loft('stoneWall', [h(r, y) for r, y in S])
    L([(.31, 0), (.31, .1), (.26, .16), (.16, .2)])
    p.lathe('stoneWall', [(.115, .18), (.1, .45), (.125, .52), (.1, .59), (.115, .84)], seg=10)
    L([(.14, .82), (.27, .92), (.27, .99), (.2, 1.0)])
    for i in range(6):
        a = i * PI / 3 + PI / 6
        p.box('stoneWall', .05, .24, .05, .165 * math.cos(a), .99, .165 * math.sin(a), r=0, ry=-math.degrees(a))
    p.loft('glowLantern', [h(.135, .99), h(.135, 1.23)], False, False)
    [p.box('stoneWall', .16, .24, .02, .142 * math.sin(a), .99, .142 * math.cos(a), r=0, ry=math.degrees(a))
        for a in (PI / 3, PI, 5 * PI / 3)]
    L([(.34, 1.22), (.345, 1.27), (.2, 1.35), (.09, 1.41), (.08, 1.43)])
    p.lathe('stoneWall', [(.06, 1.42), (.1, 1.45), (.07, 1.49), (.085, 1.53), (.05, 1.58), (.001, 1.61)], seg=10)
    [p.ball('stoneWall', .05, .32 * math.cos(i * PI / 3 + PI / 6), 1.285, .32 * math.sin(i * PI / 3 + PI / 6), seg=6, n=4)
        for i in range(6)]
    for x, y, z, r in ((.12, 1.35, .1, .09), (-.18, .13, .2, .08), (.1, .95, -.22, .06)):
        p.ball('moss', r, x, y, z, sy=.35, seg=6, n=2, a0=0)

@model('town', 1.56, .36, .9)
def goldfish_tub(p):
    # мелкая ванна для ловли рыбок: вода на y=0.31 (рыбок пускает декоратор)
    for e in (-1, 1):
        p.box('ceramicBlue', 1.5, .25, .035, 0, .1, e * .42, r=.006)
        p.box('ceramicBlue', .035, .25, .82, e * .735, .1, 0, r=.006)
        p.box('cedar', .08, .1, .84, e * .5, 0, 0, r=.006)
        p.box('ceramicWhite', 1.54, .018, .055, 0, .345, e * .42, r=.004)
        p.box('ceramicWhite', .055, .018, .8, e * .735, .345, 0, r=.004)
        p.box('ceramicWhite', 1.44, .03, .004, 0, .2, e * .4395, r=0)
    p.box('ceramicBlue', 1.46, .02, .82, 0, .1, 0, r=0); pane_up(p, 'glass', 0, .31, 0, 1.44, .8)
def pane_up(p, mat, x, y, z, w, d):
    return p.add([(x - w / 2, y, z + d / 2), (x + w / 2, y, z + d / 2), (x + w / 2, y, z - d / 2), (x - w / 2, y, z - d / 2)],
        [[0, 1, 2, 3]], mat)
@model('town', 1.3, 1.75, .45)
def mask_rack(p):
    for s in (-1, 1):
        board(p, 'cedarDark', 1.75, .05, .04, s * .6, 0, .03, 'y', seg=2, seed=s, rx=-5)
        p.rod('cedarDark', (s * .6, 1.4, -.05), (s * .6, 0, -.28), .018, seg=5)
    with p.at(0, 0, .03, rx=-5):
        for y in (.5, .87, 1.24, 1.61): p.rod('bamboo', (-.66, y, .03), (.66, y, .03), .013, seg=5)
        k = ('fox', 'okame', 'tengu', 'hyottoko', 'oni')
        [mask(p, k[(i + j * 2) % 5], -.4 + .4 * i, .36 + .37 * j, .05, .135) for j in range(3) for i in range(3)]
def mask(p, kind, x, y, z, k=.12):
    """Бумажная маска лицом к +Z: лиса, окамэ, хёттоко, тэнгу, они. k — полувысота."""
    m = dict(fox='ceramicWhite', okame='paperWashi', hyottoko='skin', tengu='lacquerRed', oni='clothRed')[kind]
    w = dict(fox=.74, okame=.92, hyottoko=.84, tengu=.8, oni=.92)[kind]
    R = lambda c, q: p.ball(q, k * c[2], c[0] * k, c[1] * k, c[4] * k, sx=1, sy=c[3], sz=c[5], seg=5, n=3)
    with p.at(x, y, z):
        rows = [(-1, .34 if kind != 'fox' else .12), (-.62, .74 if kind != 'fox' else .34), (0, 1), (.55, .9), (.95, .5)]
        G = [[(w * k * r * math.sin(a), k * v, k * (.42 * math.cos(a) * r - .05 * v * v)) for a in np.linspace(-1.4, 1.4, 6)] for v,
            r in rows]
        surf(p, m, G, (0, 0, -k))
        for s in (-1, 1):
            p.add([(s * k * .18, k * .1, k * .47), (s * k * .5, k * .22, k * .4), (s * k * .42, k * .06, k * .42)],
                [[0, 2, 1] if s > 0 else [0, 1, 2]], 'lacquerBlack')
        if kind == 'fox':
            for s in (-1, 1):
                p.add([(s * k * .2, k * .8, k * .1), (s * k * .72, k * .62, k * .05), (s * k * .62, k * 1.45, 0),
                    (s * k * .45, k * .8, k * .22)], [[0, 3, 2], [3, 1, 2]] if s > 0 else [[0, 2, 3], [3, 2, 1]], m)
                p.add([(s * k * .3, k * .85, k * .22), (s * k * .58, k * .8, k * .2), (s * k * .58, k * 1.2, k * .06)],
                    [[0, 1, 2] if s > 0 else [0, 2, 1]], 'clothRed')
            p.lathe(m, [(k * .3, 0), (k * .1, k * .5), (k * .02, k * .52)], 0, -k * .32, k * .3, 7, 'z', cap=False)
            R((0, -.26, .08, .8, .82, .8), 'lacquerBlack')
        elif kind == 'tengu':
            p.lathe(m, [(k * .17, 0), (k * .13, k * .7), (k * .02, k * .85)], 0, 0, k * .36, 7, 'z', cap=False)
            [p.box('hair', k * .4, k * .1, .004, s * k * .34, k * .3, k * .42, r=0, rz=s * 18) for s in (-1, 1)]
        elif kind == 'oni':
            [p.lathe('brass', [(k * .12, 0), (k * .02, k * .5)], s * k * .4, k * .75, k * .12, 5, cap=False) for s in (-1, 1)]
            p.box('ceramicWhite', k * .7, k * .14, .004, 0, -k * .55, k * .4, r=0)
            p.ball('hair', k * .55, 0, k * .85, 0, seg=8, n=3, sy=.5, a0=0)
        elif kind == 'okame':
            p.ball('hair', k * .9, 0, k * .45, -k * .15, seg=7, n=3, sy=.75, a0=10)
            R((0, -.5, .13, .6, .4, .5), 'clothRed')
            [R((s * .52, -.25, .16, .8, .28, .5), 'yukataC') for s in (-1, 1)]
        else:
            p.ball('clothWhite', k * .92, 0, k * .4, -k * .1, seg=7, n=3, sy=.7, a0=10)
            p.lathe(m, [(k * .2, 0), (k * .16, k * .25), (k * .06, k * .27)], k * .12, -k * .5, k * .34, 6, 'z', cap=False)
@model('town', 1.5, .43, .42)
def bench_street(p):
    for i in range(3): board(p, 'cypress', 1.5, .135, .034, 0, .391, -.141 + i * .141, seg=5, seed=i + 2, wav=.003)
    for s in (-1, 1):
        p.prism('cedar', [(-.19, 0), (-.13, 0), (-.1, .04), (.1, .04), (.13, 0), (.19, 0), (.175, .39), (-.175, .39)], .045, s * .6, 0,
            0, axis='x', b=.005)
        for z in (-.1, .1): p.box('beam', .028, .003, .05, s * .6, .4245, z, r=0)
    board(p, 'cedar', 1.26, .07, .028, 0, .15, 0, seg=3, seed=9)
    [p.box('beam', .018, .05, .03, s * .645, .15, 0, r=.003) for s in (-1, 1)]
@model('town', .2, 1.05, .2)
def railing_post(p):
    p.box('cedarDark', .15, .92, .15, 0, 0, 0, r=.012)
    p.lathe('copper', [(.1, .9), (.1, .95), (.06, .965), (.075, .99), (.03, 1.04), (.008, 1.06)], seg=9)
@model('town', 2.0, .95, .1)
def railing_seg(p):
    p.box('cedarDark', 2.0, .07, .1, 0, .84, 0, r=.012)
    [p.box('cedarDark', 2.0, .055, .05, 0, y, 0, r=0) for y in (.52, .14)]
    [p.box('cedarDark', .055, .85, .04, x, 0, 0, r=0) for x in (-.67, 0, .67)]
@model('town', 1.8, 1.5, .1)
def fence_bamboo(p):
    # ёцумэ-гаки: стойки, жерди, чёрные вязки
    [p.box('cedarDark', .07, 1.5, .07, s * .87, 0, 0, r=0) for s in (-1, 1)]; R = random.Random(4)
    for y in (.3, .78, 1.24): p.rod('bamboo', (-.87, y, .012), (.87, y, .012), .014, seg=5)
    for i in range(13):
        x = -.76 + i * .1267
        t = R.uniform(1.36, 1.44)
        p.rod('bamboo', (x, 0, -.012), (x + R.uniform(-.01, .01), t, -.012), .015, .013, 5)
    for i in range(0, 13, 3): p.box('rope', .035, .035, .066, -.76 + i * .1267, .77, 0, r=0)

@model('town', 1.85, 1.1, .6)
def bike_old(p):
    # велосипед развозчика: руль слева направо, багажник с ящиком; ось X, переднее колесо +X
    r = .33
    for x in (-.54, .54):
        p.tube('rubber', [(x + r * math.cos(a), r + .018 + r * math.sin(a), 0) for a in np.arange(22) * PI / 11], .019, 5, wrap=True)
        p.tube('steel', [(x + (r - .024) * math.cos(a), r + .018 + (r - .024) * math.sin(a), 0) for a in np.arange(16) * PI / 8], .008,
            3, wrap=True)
        p.cyl('steel', .022, .09, x, r + .018, -.045, seg=8, axis='z')
        for i in range(10):
            a = i * 2 * PI / 10
            s = (-1) ** i
            p.rod('steel', (x, r + .018, s * .03), (x + (r - .02) * math.cos(a), r + .018 + (r - .02) * math.sin(a), 0), .0022, seg=3)
        p.tube('iron', [(x + (r + .045) * math.cos(a), r + .018 + (r + .045) * math.sin(a), 0)
            for a in np.linspace(.3 if x < 0 else .1, 3.0 if x < 0 else 2.2, 10)], .026, 4, flat=.25)
    y0 = r + .018
    J = dict(s=(-.2, .85, 0), h=(.36, .9, 0), h2=(.39, .76, 0), b=(-.08, .3, 0), r=(-.54, y0, 0))
    [p.rod('iron', J[a], J[b], q, seg=7) for a, b, q in (('s', 'h', .016), ('b', 's', .016), ('b', 'h2', .018))]
    for z in (-.05, .05):
        p.rod('iron', (-.54, y0, z), (-.2, .82, z * .4), .009, seg=4)
        p.rod('iron', (-.54, y0, z), (-.08, .3, z * .6), .011, seg=5)
        p.rod('steel', (.54, y0, z), (.41, .72, z * .8), .012, seg=6)
    p.rod('iron', (.4, .72, 0), (.35, .98, 0), .02, seg=8)
    p.tube('steel', spline([(.1, 1.0, -.27), (.24, 1.03, -.26), (.35, 1.02, -.1), (.35, 1.0, 0), (.35, 1.02, .1), (.24, 1.03, .26),
        (.1, 1.0, .27)], 2), .011, 5)
    [p.rod('rubber', (.1, 1.0, s * .27), (.0, .99, s * .27), .016, seg=7) for s in (-1, 1)]
    p.hull('ceramicBrown', [(-.36, 0, .92, .2, .05), (-.28, 0, .93, .19, .07), (-.16, 0, .92, .09, .05), (-.08, 0, .91, .04, .03)],
        'x', 10, 2.4)
    p.rod('steel', (-.2, .84, 0), (-.225, .91, 0), .013, seg=6)
    [p.lathe('steel', [(.03, 0), (.022, .02), (.03, .045)], -.3, .87, s * .05, 6) for s in (-1, 1)]
    p.lathe('steel', [(.09, 0), (.09, .006)], -.08, .3, .05, 18, 'z')
    p.rod('steel', (-.08, .3, .07), (.06, .22, .07), .009, seg=5)
    p.rod('steel', (-.08, .3, -.05), (-.22, .38, -.05), .009, seg=5)
    p.box('rubber', .09, .02, .08, .06, .205, .12, r=.004)
    p.box('rubber', .09, .02, .08, -.22, .37, -.1, r=.004)
    p.box('iron', .42, .09, .012, -.3, .29, .055, r=.006, rz=-4)
    for z in (-.08, .08):
        p.rod('iron', (-.86, .74, z), (-.26, .74, z), .008, seg=4); p.rod('iron', (-.54, y0, z * .7), (-.72, .74, z), .007, seg=4)
    p.box('cypress', .4, .22, .3, -.62, .75, 0, r=.006)
    [p.box('cedarDark', .41, .025, .31, -.62, .79 + .12 * i, 0, r=0) for i in range(2)]
    p.pipe('rope', [(-.62, .745, -.155), (-.62, .975, -.155), (-.62, .975, .155), (-.62, .745, .155)], .007, .02, 5, 2, True)
    p.lathe('brass', [(.02, 0), (.05, .05), (.055, .09)], .4, .83, 0, 12, 'x', cap=.5)
    disc(p, 'glowLantern', .05, .488, .83, 0, 12, ry=90)
    p.lathe('steel', [(.03, 0), (.028, .015), (.001, .025)], .31, 1.03, .12, 8)
    p.rod('iron', (-.5, .3, .08), (-.62, .02, .22), .009, seg=4)
@model('town', 1.05, .95, 2.6)
def handcart(p):
    # дайхатигурума: два больших колеса, оглобли к +Z
    for s in (-1, 1):
        x = s * .46
        r = .42
        p.lathe('cedarDark', [(r - .065, -.03), (r, -.03), (r, .03), (r - .065, .03), (r - .065, -.03)], x, r + .012, .25, 18, 'x',
            cap=False)
        p.lathe('iron', [(r, -.026), (r + .012, -.024), (r + .012, .024), (r, .026)], x, r + .012, .25, 18, 'x', cap=False)
        p.lathe('cedarDark', [(.05, -.08), (.075, -.03), (.075, .03), (.05, .08)], x, r + .012, .25, 10, 'x')
        for i in range(8):
            a = i * PI / 4
            p.rod('cedar', (x, r + .012 + .06 * math.sin(a), .25 + .06 * math.cos(a)),
                (x, r + .012 + .37 * math.sin(a), .25 + .37 * math.cos(a)), .015, seg=4)
        board(p, 'cedarDark', 2.55, .055, .06, s * .33, .5, 0, 'z', seg=4, seed=s, wav=.004)
        p.box('cedarDark', .03, .5, .04, s * .33, 0, -.95, r=.004)
    p.rod('iron', (-.52, .432, .25), (.52, .432, .25), .018, seg=6); p.rod('cedarDark', (-.4, .53, 1.22), (.4, .53, 1.22), .02, seg=7)
    for i in range(12): board(p, 'plank', .78, .135, .018, 0, .56, -1.18 + i * .145, seg=1, seed=i, wav=.004)
    for s in (-1, 1): p.box('cedar', .02, .11, 1.75, s * .385, .578, -.38, r=.003)
    [cushion(p, 'sandbag', .54, .19, .38, x, y, z, ry=ry, n=10) for x, y, z,
        ry in ((-.05, .575, -.92, 8), (.05, .575, -.48, -6), (0, .735, -.7, 14))]
@model('town', .62, .82, .62)
def rain_barrel(p):
    staves(p, 'cedarDark', 15, .27, .3, .74, .022, .66)
    [hoop(p, 'iron', r, y, .005, 18, h=.035) for y, r in ((.08, .2725), (.36, .284), (.66, .2965))]
    p.lathe('glass', [(.272, .68), (.001, .681)], seg=18)
    [board(p, 'cedar', .56, .12, .016, .0, .742, -.2 + i * .125, seg=1, seed=i, wav=.002) for i in range(2)]
    p.rod('bamboo', (.05, .79, .2), (-.12, .76, -.25), .008, seg=5)
    p.lathe('bamboo', [(.036, 0), (.038, .06), (.034, .058), (.033, .008), (.001, .008)], .06, .755, .22, 12)
@model('town', .95, .5, .6)
def sand_box(p):
    # ящик с песком, лопата
    for s in (-1, 1):
        for i in range(2):
            board(p, 'cedar', .92, .195, .024, 0, .02 + i * .2 + .0975 - .012, s * .27, seg=3, seed=s + i * 3, wav=.003, rx=90)
        p.box('cedar', .024, .4, .52, s * .44, .02, 0, r=.004)
        [p.box('cedarDark', .05, .43, .04, s * .4, 0, t * .295, r=.004) for t in (-1, 1)]
    G = [[(x, .3 + .09 * math.exp(-((x + .1) ** 2 * 7 + z * z * 12)) + .012 * noise.noise(Vector((x * 8, z * 8, 0))), z)
        for x in np.linspace(-.43, .43, 10)] for z in np.linspace(-.255, .255, 7)]
    surf(p, 'sandbag', G, (0, -3, 0))
    with p.at(.18, .34, .03, rx=-38, rz=-18):
        p.rod('cypress', (0, .16, 0), (0, .78, 0), .014, seg=7)
        p.prism('iron', [(-.1, .22), (.1, .22), (.1, .02), (.05, -.07), (0, -.09), (-.05, -.07), (-.1, .02)], .008, axis='z', b=.002)
        p.box('cypress', .13, .028, .028, 0, .77, 0, r=.006)

@model('town', .95, 1.75, .75)
def komainu(p):
    # лев-пёс на постаменте: сидит, лицо к +Z, грива завитками
    p.solid = .5
    p.box('stoneWall', .95, .22, .75, 0, 0, 0, r=.02)
    p.box('stoneWall', .78, .5, .6, 0, .22, 0, r=.015)
    p.box('stoneWall', .88, .1, .7, 0, .72, 0, r=.02)
    y = .82
    c = Clay((-.36, y - .01, -.4), (.36, 1.78, .4), .0145)
    c.cap((0, y + .2, -.14), (0, y + .48, .06), .17, .135, .08)
    c.ell((0, y + .32, .1), (.13, .16, .11), .06)
    c.ell((0, y + .68, .13), (.155, .145, .15), .05)
    c.ell((0, y + .63, .25), (.1, .07, .08), .03)
    c.cap((0, y + .585, .32), (0, y + .575, .2), .06, .05, .004, op='-', flat=((0, 1, 0), 2.6))
    c.ell((0, y + .69, .325), (.045, .026, .025), .015)
    for s in (-1, 1):
        c.cap((s * .1, y + .4, .12), (s * .115, y + .04, .2), .065, .048, .03)
        c.ell((s * .115, y + .035, .235), (.065, .04, .08), .02)
        c.ell((s * .15, y + .14, -.1), (.085, .14, .17), .05)
        c.ell((s * .16, y + .03, .05), (.055, .04, .11), .02)
        c.ell((s * .065, y + .735, .245), (.032, .028, .025), .012)
        c.cap((s * .055, y + .78, .22), (s * .11, y + .765, .2), .022, .018, .012)
        c.cap((s * .13, y + .78, .1), (s * .19, y + .7, .1), .035, .02, .02)
        for i, (a, b, q) in enumerate(((.62, .06, .06), (.5, .1, .06), (.7, -.03, .062), (.55, -.03, .062), (.42, .04, .055),
            (.8, .02, .05))):
            c.ell((s * (.15 + .01 * (i % 2)), y + a, b), (q, q, q), .014)
    for a, b in ((.82, -.02), (.7, -.08), (.56, -.1)): c.ell((0, y + a, b), (.075, .07, .06), .014)
    for a, x in ((.3, 0), (.42, .06), (.42, -.06), (.54, 0)): c.ell((x, y + a, -.3 + .04 * (a > .4)), (.06, .09, .05), .03)
    c.push(lambda X, Y, Z: .003 * wave((X, Y, Z), 40, 3))
    c.floor(y - .002)
    c.build(p, 'stoneWall', 1100)
    p.ball('moss', .09, .3, .82, -.2, sy=.3, seg=7, n=4)
