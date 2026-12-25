# b_ws_craft.py — утварь ремесла и чая: сито, весы, ступа, вёдра, посуда, часы, счёты, тушь, верёвка, большой шар.
def hoop(p, mat, r, y, t=.005, seg=24, x=0, z=0, h=None, k=1.0):
    """Обруч: круглый или лента высотой h."""
    if h:
        return p.lathe(mat, [(r, y - h / 2), (r + t, y - h / 2 + t * .4), (r + t, y + h / 2 - t * .4), (r, y + h / 2)], x, 0, z, seg,
            cap=False)
    return p.tube(mat, [(x + r * math.cos(a), y, z + r * math.sin(a)) for a in np.arange(seg) * 2 * PI / seg], t, 5, wrap=True)
def staves(p, mat, n, r0, r1, h, t=.014, base=.015, x=0, y=0, z=0):
    """Бондарная стенка: n клёпок с фасками, дно и нутро."""
    for i in range(n):
        a0, a1 = -i * 2 * PI / n, -(i + 1) * 2 * PI / n; g = .012; R = []
        for r, yy in ((r0, 0), (r1, h)):
            e = .0025
            R.append([((r - q) * math.cos(a), yy, (r - q) * math.sin(a)) for a,
                q in ((a0 - g, e), (a0 - g - .05 * 6 / n, 0), (a1 + g + .05 * 6 / n, 0), (a1 + g, e), (a1, t), (a0, t))])
        p.loft(mat, R, True, True, M=move(x, y + (.0015 * (i * 7 % 3)), z))
    rb = lerp(r0, r1, base / h) - t; p.lathe(mat, [(rb, base - .01), (rb, base), (.001, base)], x, y, z, n)

@model('workshop', .32, .1, .32)
def sieve(p):
    # фуруй: обечайка из гнутой щепы, прошита вишнёвой корой, сетка из проволоки
    p.lathe('cypress', [(.148, 0), (.152, .003), (.152, .095), (.148, .098), (.143, .095), (.143, .003), (.148, 0)], seg=32, cap=False)
    hoop(p, 'cedar', .152, .018, .004, 32, h=.028)
    for i in range(6):
        p.box('beam', .004, .009, .002, .153 * math.sin(-.1 + i * .04), .03 + (i % 2) * .022, .153 * math.cos(-.1 + i * .04), r=0,
            ry=-5 + i * 2)
    for k in range(-9, 10):
        w = math.sqrt(max(0, .143 ** 2 - (k * .0148) ** 2))
        p.box('steel', w * 2, .0009, .0011, 0, .014, k * .0148, r=0)
        p.box('steel', .0011, .0009, w * 2, k * .0148, .0146, 0, r=0)

@model('workshop', .36, .34, .16)
def scale_beam(p):
    # ручные весы саобакари: коромысло с засечками, чашка на трёх шнурах, гиря; стоят на подставке
    p.box('cedarDark', .3, .02, .14, 0, 0, 0, r=.005)
    board(p, 'cedarDark', .3, .022, .018, -.06, .02, -.03, 'y', seg=3, seed=2)
    p.tube('iron', [(-.06, .315, -.03), (-.06, .33, -.01), (-.06, .318, .01), (-.06, .305, .006)], .0025, 5)
    p.tube('rope', [(-.06, .305, .006), (-.06, .272, .006)], .0015, 3)
    p.lathe('cypress', [(.0045, 0), (.0055, .02), (.0035, .34)], -.15, .27, .006, 8, 'x')
    for i in range(16): p.box('brass', .001, .0016, .0105, -.035 + i * .013, .2745, .006, r=0)
    for i in range(3):
        a = i * 2 * PI / 3 + .5
        p.tube('rope', [(-.142, .268, .006), (-.105 + .046 * math.cos(a) - .037, .13, .006 + .046 * math.sin(a))], .0011, 3)
    p.lathe('brass', [(.02, .1), (.04, .112), (.05, .132), (.0485, .132), (.038, .115), (.001, .104)], -.142, 0, .006, 20)
    p.lathe('paste', [(.03, .11), (.02, .12), (.001, .126)], -.142, 0, .006, 10)
    p.tube('rope', [(.09, .272, .006), (.09, .2, .006)], .0013, 3)
    p.lathe('iron', [(.012, .15), (.018, .158), (.018, .18), (.008, .192), (.004, .203)], .09, 0, .006, 12)
    for i, r in enumerate((.015, .012, .009)):
        p.lathe('brass', [(r, 0), (r, r * 1.5), (r * .45, r * 1.8), (r * .55, r * 2.4)], .02 + i * .035, .02, .035, 12)

@model('workshop', .42, .3, .42)
def mortar_stone(p):
    p.solid = .5
    R = []
    F = lambda a, y, r: r * (1 + .025 * noise.noise(Vector((math.cos(a) * 2, y * 7, math.sin(a) * 2)))
        + .012 * noise.noise(Vector((math.cos(a) * 9, y * 30, math.sin(a) * 9))))
    for r, y in ((.15, 0), (.17, .012), (.165, .06), (.15, .1), (.165, .15), (.2, .2), (.208, .26), (.2, .285), (.18, .29),
        (.158, .28), (.14, .22), (.1, .165), (.05, .145), (.002, .14)):
        R.append([(F(a, y, r) * math.cos(a), y, F(a, y, r) * math.sin(a)) for a in -np.arange(28) * PI / 14])
    p.loft('stoneWall', R, True, False); p.lathe('charge', [(.098, .168), (.06, .178), (.001, .183)], seg=16)
    p.lathe('cypress', [(.018, 0), (.03, .008), (.032, .03), (.022, .06), (.014, .1), (.013, .2), (.017, .26), (.012, .275),
        (.001, .278)], seg=12, M=move(-.02, .175, 0) @ rot(rz=-28, ry=30))

@model('workshop', .3, .34, .3)
def bucket_wood(p):
    staves(p, 'cypress', 16, .118, .142, .24)
    hoop(p, 'bamboo', .125, .045, .0055, 24)
    hoop(p, 'bamboo', .1265, .056, .0055, 24)
    hoop(p, 'bamboo', .139, .19, .0055, 24)
    p.lathe('glass', [(.126, .17), (.001, .1701)], seg=20)
    for s in (-1, 1): p.box('cypress', .016, .12, .045, s * .134, .19, 0, r=.004, top=(1, .8))
    p.box('cypress', .29, .02, .03, 0, .295, 0, r=.005); [p.box('bamboo', .008, .036, .008, s * .134, .29, 0, r=.002) for s in (-1, 1)]
@model('workshop', .12, .09, .46)
def ladle(p):
    # хисяку: стаканчик из бамбука и длинная ручка
    p.lathe('bamboo', [(.036, 0), (.038, .003), (.04, .06), (.0385, .064), (.035, .062), (.033, .008), (.001, .007)], 0, 0, .17, 16)
    bam(p, (0, .04, .14), (0, .078, -.23), .0075, step=.12, seg=6, r2=.006)

@model('workshop', .24, .16, .16)
def teapot(p):
    # кюсу с боковой ручкой
    p.lathe('ceramicBrown', [(.042, 0), (.045, .004), (.066, .03), (.07, .055), (.058, .085), (.04, .096), (.036, .094)], seg=24)
    p.lathe('ceramicBrown', [(.043, .095), (.042, .101), (.02, .109), (.006, .111), (.006, .117), (.012, .124), (.009, .132),
        (.001, .133)], seg=20)
    p.tube('ceramicBrown', spline([(0, .05, .06), (0, .062, .085), (0, .088, .1), (0, .098, .108)], 3), [.017, .013, .009, .008], 8)
    p.lathe('ceramicBrown', [(.013, 0), (.0115, .03), (.0125, .075), (.0145, .08), (.01, .082)], seg=10,
        M=move(.055, .06, 0) @ rot(rz=-72))
    rings(p, 'straw', (.09, .072, 0), .0125, 4, .002, (1, .32, 0), 8, 3)
@model('workshop', .085, .08, .085)
def teacup(p): cup(p)
def cup(p, x=0, y=0, z=0, mat='ceramicBlue', k=1.0, tea=True):
    with p.at(x, y, z, k=k):
        p.lathe(mat, [(.021, 0), (.022, .006), (.034, .012), (.039, .035), (.041, .074), (.0395, .076), (.037, .073), (.034, .03),
            (.02, .014), (.001, .013)], seg=20)
        p.lathe('ceramicWhite', [(.0403, .055), (.0414, .066)], seg=20, cap=False)
        if tea: p.lathe('bambooGreen', [(.0365, .056), (.001, .0562)], seg=12)
@model('workshop', .38, .16, .28)
def tray_tea(p):
    slab(p, 'lacquerRed', .38, .28, 0, .01, .05, b=.002)
    P = rrect(.37, .27, .05, 5)
    p.tube('lacquerBlack', [(a, .016, b) for a, b in P], .0075, 5, flat=1.3, wrap=True)
    with p.at(-.08, .01, -.02, ry=-25): teapot_small(p)
    for x, z in ((.08, .06), (.12, -.05)):
        p.lathe('cedarDark', [(.045, .01), (.047, .013), (.03, .012)], x, 0, z, 16); cup(p, x, .013, z, k=.9)
def teapot_small(p): teapot(p)
@model('workshop', .24, .3, .22)
def kettle_iron(p):
    # тэцубин с «градом» арарэ
    prof = [(.055, 0), (.075, .006), (.1, .045), (.105, .08), (.092, .12), (.06, .145), (.045, .148)]
    p.lathe('iron', prof, seg=28)
    p.lathe('iron', [(.048, .148), (.046, .154), (.02, .162), (.007, .163), (.006, .17), (.012, .178), (.001, .184)], seg=18)
    p.ball('brass', .009, 0, .183, 0, seg=8, n=5)
    for j, (r, y) in enumerate(((.0985, .05), (.1035, .066), (.1045, .082), (.1, .098))):
        for i in range(22):
            a = (i + j * .5) * 2 * PI / 22
            p.add([(r * math.cos(a + u) * k, y + v, r * math.sin(a + u) * k) for u, v,
                k in ((-.05, 0, 1), (0, -.006, 1), (.05, 0, 1), (0, .006, 1), (0, 0, 1.035))], [[0, 4, 3], [3, 4, 2], [2, 4, 1], [1, 4,
                0]], 'iron')
    p.tube('iron', spline([(0, .1, .085), (0, .112, .112), (0, .142, .124)], 4), [.018, .013, .011], 8)
    p.tube('iron', spline([(-.085, .13, 0), (-.095, .2, 0), (-.05, .275, 0), (.05, .275, 0), (.095, .2, 0), (.085, .13, 0)], 4), .0062,
        6)
    rings(p, 'rope', (0, .285, 0), .008, 9, .0035, (1, 0, 0), 6, 3)

@model('workshop', .34, .56, .1)
def clock_wall(p):
    # восьмигранные часы-«дарума» с маятником, 6:10; спинка на z=0
    q = lambda r, cy, n=8: [(r * math.cos(a), cy + r * math.sin(a)) for a in (np.arange(n) + .5) * 2 * PI / n]
    p.prism('cedarDark', q(.17, .39), .06, 0, 0, .03, axis='z', b=.012)
    p.prism('cedarDark', [(-.09, .27), (-.085, .06), (-.05, .0), (.05, .0), (.085, .06), (.09, .27)], .055, 0, 0, .028, axis='z',
        b=.008)
    p.lathe('brass', [(.128, 0), (.132, .012), (.122, .018), (.118, .008)], 0, .39, .058, 32, 'z', cap=False)
    disc(p, 'paperWashi', .12, 0, .39, .064, 32)
    for i in range(12):
        a = i * PI / 6
        p.box('lacquerBlack', .007 if i % 3 == 0 else .004, .02, .001, .098 * math.sin(a), .39 + .098 * math.cos(a) - .01, .0648, r=0,
            rz=-i * 30)
    for a, L, w in ((185, .06, .009), (60, .088, .006)):    # 6:10
        with p.at(0, .39, .068, rz=-a):
            p.prism('lacquerBlack', [(-w / 2, -.014), (w / 2, -.014), (w * .3, L * .7), (0, L), (-w * .3, L * .7)], .0015, 0, 0, 0
                if L < .07 else .002, axis='z', b=0)
    p.cyl('brass', .006, .006, 0, .39, .067, seg=10, axis='z'); disc(p, 'glass', .124, 0, .39, .074, 24)
    p.prism('charge', [(-.062, .235), (-.058, .07), (-.036, .03), (.036, .03), (.058, .07), (.062, .235)], .002, 0, 0, .056, axis='z',
        b=0)
    p.box('brass', .004, .12, .002, .008, .12, .059, r=0, rz=4)
    p.lathe('brass', [(.026, 0), (.024, .004), (.001, .006)], .013, .11, .058, 18, 'z')
@model('workshop', .32, .025, .095)
def abacus(p):
    for z in (-.043, .043): p.box('cedarDark', .32, .018, .01, 0, .003, z, r=.002)
    for x in (-.155, .155): p.box('cedarDark', .01, .018, .08, x, .003, 0, r=.002)
    p.box('cedarDark', .3, .012, .004, 0, .006, -.018, r=0); R = random.Random(5)
    for i in range(17):
        x = -.137 + i * .0171; p.box('bamboo', .0016, .0016, .08, x, .011, 0, r=0); k = R.randint(0, 4); up = R.random() > .5
        for z in [-.032 if up else -.025] + [(-.0115 + j * .0068) if j < k else (.0365 - (3 - j) * .0068 - .0) for j in range(4)]:
            p.lathe('cedar', [(.0022, -.003), (.0072, 0), (.0022, .003)], x, .012, z, 5, 'z', cap=False)
@model('workshop', .26, .12, .2)
def ink_set(p):
    # судзури, брусок туши, кисть на подставке, капельница
    p.box('cedarDark', .24, .012, .18, 0, 0, 0, r=.003)
    p.box('lacquerBlack', .085, .02, .14, -.05, .012, 0, r=.003)
    p.box('charge', .066, .002, .075, -.05, .0315, .022, r=0)
    p.box('glass', .066, .0012, .03, -.05, .032, -.045, r=0)
    p.box('lacquerBlack', .02, .012, .055, -.03, .033, .02, r=.002, ry=18)
    p.lathe('ceramicWhite', [(.014, 0), (.02, .006), (.022, .02), (.012, .03), (.006, .031)], .085, .012, -.06, 14)
    p.box('ceramicBlue', .05, .012, .016, .06, .012, .035, r=.004)
    q = move(.075, .029, .06) @ rot(rx=-88, ry=8)
    p.lathe('bamboo', [(.0045, 0), (.0045, .135), (.0035, .138)], seg=8, M=q)
    p.lathe('hair', [(.0052, -.002), (.0062, -.012), (.0045, -.026), (.0008, -.04)][::-1], seg=8, M=q)
@model('workshop', .16, .24, .02)
def calendar_pad(p):
    # отрывной календарь: 31 августа; число рисует декоратор; спинка на z=0
    p.box('paperKraft', .16, .24, .004, 0, 0, .002, r=0)
    p.box('clothRed', .14, .045, .0015, 0, .178, .0045, r=0)
    p.box('paperWashi', .115, .145, .012, 0, .022, .01, r=.0015)
    p.box('tin', .12, .012, .015, 0, .162, .0105, r=.002)
    p.add([(.0575, .022, .0165), (.0575, .05, .0165), (.034, .022, .023)], [[0, 1, 2]], 'paperNews')
    p.cyl('iron', .003, .012, 0, .226, 0, seg=6, axis='z')

@model('workshop', .3, .62, .3)
def lamp_shade(p):
    # висит: низ y=0, шнур кончается на y=0.62. Герметичный плафон: лампа за стеклом и сеткой, сверху эмалевый отражатель
    p.lathe('glass', [(.001, .012), (.03, .017), (.05, .04), (.056, .08), (.054, .13), (.046, .15)], seg=20, cap=False)
    p.ball('glowLamp', .031, 0, .078, 0, seg=14, n=9, sy=1.15)
    p.lathe('brass', [(.014, .108), (.014, .15)], seg=10)
    for i in range(6):
        a = i * PI / 3
        p.tube('iron', [(q * math.cos(a), y, q * math.sin(a)) for q,
            y in ((.006, .003), (.036, .009), (.058, .036), (.063, .08), (.06, .15))], .0021, 4, cap=False)
    for r, y in ((.0615, .05), (.063, .105)): hoop(p, 'iron', r, y, .0021, 20)
    p.lathe('iron', [(.052, .143), (.066, .146), (.066, .168), (.05, .176)], seg=20)
    out = [(.148, .168), (.15, .171), (.146, .178), (.11, .2), (.066, .222), (.04, .238), (.03, .262), (.022, .27)]
    surf(p, 'ceramicWhite', [[(r * math.cos(a), y, r * math.sin(a)) for a in np.arange(28) * PI / 14] for r,
        y in ((.148, .168), (.143, .174), (.106, .193), (.05, .214))], (0, -1, 0), out=False, closed=True)
    p.lathe('iron', out, seg=28, cap=False)
    p.lathe('iron', [(.022, .268), (.022, .3), (.012, .312), (.006, .315)], seg=12)
    p.tube('rubber', spline([(0, .31, 0), (.002, .42, .001), (-.002, .52, 0), (0, .62, 0)], 3), .0042, 5)
    p.lathe('ceramicWhite', [(.013, .585), (.022, .592), (.024, .615), (.018, .62)], seg=12)
    for s in (-1, 1): p.tube('iron', [(s * .017, .295, 0), (s * .03, .305, 0), (s * .02, .33, 0), (0, .345, 0)], .002, 4)

@model('workshop', .34, .34, .34)
def fire_bucket(p):
    # красное ведро с песком и совком
    p.lathe('lacquerRed', [(.105, 0), (.108, .004), (.112, .012), (.148, .235), (.152, .24), (.15, .246), (.144, .24), (.125, .13)],
        seg=28)
    hoop(p, 'lacquerRed', .149, .243, .0045, 28)
    R = [[((.139 * k) * math.cos(a), .195 + .035 * (1 - k * k)
        + .008 * noise.noise(Vector((k * 5 * math.cos(a), k * 5 * math.sin(a), 1))), .139 * k * math.sin(a))
        for a in -np.arange(18) * PI / 9] for k in (1, .7, .4, .02)]
    p.loft('gravel', R, False, False)
    p.lathe('clothWhite', [(.1295, .115), (.136, .155)], seg=28, cap=False)
    p.tube('iron', spline([(-.15, .225, 0), (-.13, .29, .06), (0, .315, .115), (.13, .29, .06), (.15, .225, 0)], 4), .004, 5)
    [p.box('iron', .012, .035, .024, s * .148, .2, 0, r=.002, rz=-s * 9) for s in (-1, 1)]
    p.rod('cypress', (.03, .2, -.03), (.09, .335, -.075), .009, .01, 8, .002)
    p.box('tin', .06, .07, .004, .022, .17, -.026, r=.001, rx=-20, rz=-24)
@model('workshop', .9, 1.25, .75)
def extinguish_barrel(p):
    # тэнсуй-оке: бочка с дождевой водой, пирамида вёдер на крышке
    staves(p, 'cedar', 22, .3, .34, .66, .026, .6, 0, 0, -.02)
    [hoop(p, 'bamboo', r, y, .011, 24, z=-.02) for r, y in ((.306, .07), (.3085, .092), (.324, .33), (.3255, .352), (.3405, .58))]
    p.lathe('glass', [(.312, .628), (.001, .629)], 0, 0, -.02, 20)
    for i in range(4): board(p, 'cedarDark', .72, .1, .018, 0, .66, -.23 + i * .105, seg=3, seed=i, wav=.003)
    def pail(x, y, z):
        p.lathe('cedar', [(.085, 0), (.108, .17), (.1, .17), (.082, .02)], x, y, z, 12)
        hoop(p, 'bamboo', .0895, y + .035, .005, 12, x, z, h=.014)
        hoop(p, 'bamboo', .1025, y + .13, .005, 12, x, z, h=.014)
        p.tube('rope', [(x + .105 * math.cos(a), y + .165 + .05 * math.sin(a), z + .02) for a in np.linspace(0, PI, 6)], .004, 4)
    for x in (-.22, 0, .22): pail(x, .678, .02 * abs(x) * 4 - .02)
    for x in (-.11, .11): pail(x, .855, -.02)
    pail(0, 1.03, -.02)
@model('workshop', .24, .05, .24)
def geta(p):
    # пара гэта: доска, два зуба, ремешки ханао
    for s in (-1, 1):
        with p.at(s * .062, 0, .006 * s, ry=-s * 5):
            slab(p, 'cypress', .092, .23, .03, .046, .028, b=.004, seg=4)
            [p.box('cypress', .086, .031, .017, 0, 0, z, r=.002) for z in (-.055, .045)]
            for t in (-1, 1):
                p.tube('clothRed', spline([(0, .046, -.068), (t * .014, .062, -.045), (t * .036, .068, .0), (t * .042, .046, .035)],
                    4), [.005, .0075, .0075, .006], 6)
            p.ball('clothIndigo', .006, 0, .05, -.068, seg=6, n=4)
@model('workshop', .75, .2, .5)
def step_stone(p):
    # куцунуги-иси: плоский камень у веранды
    p.solid = .5
    p.rock('stoneWall', .75, .26, .5, seed=5, sub=3, rough=.12, facet=.7, freq=1.1, sink=.05)
    v = p.v[-1]
    v[:, 1] = np.where(v[:, 1] > .17, .17 + (v[:, 1] - .17) * .3, v[:, 1])
    v[:, 1] = np.maximum(v[:, 1], 0)
@model('workshop', .5, .16, .5)
def rope_coil(p):
    P = []; R = .2
    for i in range(6 * 18):
        a = i * 2 * PI / 18
        t = i // 18
        r = R - .036 * (t % 3) + .004 * math.sin(a * 3 + t)
        P.append((r * math.cos(a), .02 + .034 * (t // 3) + .003 * math.sin(a * 2), r * math.sin(a)))
    p.tube('rope', P, .0185, 6); p.tube('rope', spline([P[-1], (.05, .12, .1), (.12, .05, .22), (.2, .018, .24)], 4), .0185, 6)
    for a in (.9, 2.9, 4.9):
        for d in (-.05, .05):
            c, s = math.cos(a + d), math.sin(a + d)
            p.pipe('straw', [(r * c, y, r * s) for r, y in ((.105, .006), (.105, .1), (.222, .1), (.222, .006))], .006, .02, 4, 2, True)
@model('workshop', .62, .74, .62)
def big_shell(p):
    # сякудама Ø0.6: оклейка внахлёст, обвязка пеньковым канатом, соломенное кольцо
    r = .3; p.tube('straw', [(.17 * math.cos(a), .035, .17 * math.sin(a)) for a in np.arange(20) * PI / 10], .036, 7, wrap=True)
    with p.at(0, .35, 0, rz=6):
        p.ball('paperKraft', r, seg=30, n=16); R = random.Random(3)
        for i in range(16):     # полосы бумаги, чуть смятые
            q = rot(rx=R.uniform(0, 180), ry=R.uniform(0, 360))
            w = R.uniform(.03, .045)
            a0 = R.uniform(0, 6)
            L = R.uniform(.8, 1.5)
            T = np.linspace(a0, a0 + L, 7)
            k = r + .0012 + .0003 * i
            G = [[(q @ Vector((k * math.cos(t) * math.cos(b), k * math.sin(b), k * math.sin(t) * math.cos(b))))[:]
                for b in (-w / r, 0, w / r)] for t in T]
            surf(p, ('paperKraft', 'paperShell', 'paperKraft', 'paperWashi')[i % 4], G)
        for i in range(4):
            c, s = math.cos(i * PI / 4), math.sin(i * PI / 4)
            p.tube('rope', [((r + .007) * math.sin(t) * c, (r + .007) * math.cos(t), (r + .007) * math.sin(t) * s)
                for t in np.arange(26) * PI / 13], .0075, 4, wrap=True)
        p.tube('rope', [((r + .009) * math.cos(t), 0, (r + .009) * math.sin(t)) for t in np.arange(28) * PI / 14], .009, 5, wrap=True)
        p.lathe('paperWashi', [(.06, r - .012), (.055, r + .02), (.03, r + .025)], seg=14)
        p.tube('rope', [(.055 * math.cos(a), r + .055 + .05 * math.sin(a), 0) for a in np.linspace(-.8, PI + .8, 12)], .012, 6)
        G = [[((r + .018) * math.sin(a) * math.cos(b), (r + .018) * math.sin(b), (r + .018) * math.cos(a) * math.cos(b))
            for a in (-.24, 0, .24)] for b in (-.5, -.25, 0, .25, .5)]
        surf(p, 'paperWashi', G)
