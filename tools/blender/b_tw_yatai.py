# b_tw_yatai.py — четыре лотка-ятай 2×2.4×1.4: маски, сладости, золотые рыбки, лапша. Прилавок и товар к +Z.
def stall(p, a, b, sign='cypress', skirt='clothIndigo', top=.84, lamps='glowLantern', back=True, counter=(.12, .66)):
    """Каркас, полосатый навес с фестонами, прилавок, юбка, вывеска, ряд фонарей."""
    for s in (-1, 1):
        p.box('cedar', .05, 2.05, .05, s * .94, 0, .58, r=.006)
        p.box('cedar', .05, 2.28, .05, s * .94, 0, -.6, r=.006)
        p.box('cedar', .035, .05, 1.2, s * .94, top - .1, 0, r=0)
        p.rod('bamboo', (s * .97, 2.3, -.68), (s * .97, 2.02, .66), .016, seg=5)
    [p.rod('bamboo', (-1.0, y, z), (1.0, y, z), .017, seg=5) for y, z in ((2.3, -.66), (2.0, .66), (2.17, .0))]; n = 7; w = 2.06 / n
    prof = [(2.34, -.7), (2.24, -.2), (2.12, .28), (2.05, .7)]
    for i in range(n):
        x = -1.03 + w * (i + .5)
        m = (a, b)[i % 2]
        cloth(p, m, [[(x + q * w / 2, y + .014 * math.sin((x + q * w / 2) * 5 + z * 6), z) for q in (-1, 1)] for y, z in prof], .004)
        V = [(x - w / 2, 2.05, .702), (x - w / 2, 1.93, .71), (x - w * .3, 1.885, .714), (x, 1.865, .716), (x + w * .3, 1.885, .714),
            (x + w / 2, 1.93, .71), (x + w / 2, 2.05, .702)]
        p.add(V, [list(range(7))], m)
    z0, z1 = counter
    [board(p, 'cypress', 1.94, (z1 - z0) / 3 - .004, .026, 0, top - .026, z0 + (z1 - z0) * (i + .5) / 3, seg=2, seed=i, wav=.002)
        for i in range(3)]
    cloth(p, skirt, folds(1.86, top - .12, 12, .016, 2, 2.8, 2, 0, top - .04, z1 - .03), .004)
    for s in (-1, 1):
        cloth(p, skirt, [[(s * .955 + .006 * math.sin(z * 14 + v), top - .04 - v * (top - .12), z) for z in np.linspace(-.55, .6, 5)]
            for v in (0, 1)], .004)
    if back: cloth(p, b if 'White' not in b else a, folds(1.86, 1.35, 10, .02, 5, 2.5, 1, 0, 2.2, -.6), .004)
    board(p, 'cedar', 1.7, .3, .022, 0, .4, -.42, seg=1, seed=4)
    if sign: p.box(sign, 1.1, .24, .025, 0, 1.6, .675, r=.004)
    if lamps: [lantern(p, lamps, .085, .2, x, 1.6, .72, 3, 8, lite=True) for x in (-.8, .8)]

@model('town', 2.1, 2.4, 1.5)
def yatai_a(p):
    # маски
    stall(p, 'clothIndigo', 'clothWhite', skirt='clothRed'); kinds = ('fox', 'okame', 'hyottoko', 'oni', 'tengu')
    for y in (1.28, 1.72): p.rod('bamboo', (-.92, y, -.5), (.92, y, -.5), .012, seg=5)
    for j in range(2): [mask(p, kinds[(i * 2 + j) % 5], -.68 + .34 * i, 1.17 + .44 * j, -.47, .15) for i in range(5)]
    for i in range(4): mask(p, kinds[(i * 3 + 1) % 5], -.62 + .26 * i, .935, .5, .1)
    for i in range(4):      # вертушки в связке соломы
        a = -.5 + .25 * i
        x = .68 + .22 * math.sin(a)
        y = 1.28 + .08 * (i % 2)
        z = .3 + .04 * (i % 2)
        p.rod('bamboo', (.68, .9, .3), (x, y, z), .005, seg=3)
        for k in range(4):
            t = k * PI / 2 + i
            c, s = math.cos(t), math.sin(t)
            V = [(x, y, z + .012), (x + .085 * c, y + .085 * s, z + .012), (x + .05 * c - .05 * s, y + .05 * s + .05 * c, z + .03)]
            p.add(V, [[0, 1, 2]], ('clothRed', 'paperWashi', 'yukataC')[(i + k) % 3])
    p.lathe('straw', [(.07, .84), (.08, .9), (.07, .98), (.001, .99)], .68, 0, .3, 10)
@model('town', 2.1, 2.4, 1.5)
def yatai_b(p):
    # яблоки в карамели и сладкая вата
    stall(p, 'clothRed', 'clothWhite', skirt='clothWhite')
    p.box('cypress', 1.0, .03, .42, -.38, .9, .36, r=.004, rx=12)
    R = random.Random(3)
    for j in range(3):
        for i in range(5):
            x = -.77 + i * .19
            z = .22 + j * .135
            y = .985 - j * .028
            r = R.uniform(.036, .042)
            p.ball('lacquerRed', r, x, y, z, seg=7, n=3, sy=.92)
            p.rod('bamboo', (x, y + r * .6, z), (x + R.uniform(-.01, .01), y + .13, z - .01), .0035, seg=3)
    # медная чаша аппарата с ватой
    p.lathe('copper', [(.12, .84), (.14, .86), (.24, .92), (.25, 1.0), (.2, .93), (.06, .9), (.05, .95), (.001, .96)], .55, 0, .34, 14)
    p.lathe('clothWhite', [(.17, .93), (.215, .96), (.2, .99), (.16, .96)], .55, 0, .34, 14, cap=False)
    def puff(x, y, z, k, m, s):
        Q = random.Random(s)
        p.rock(m, .2 * k, .26 * k, .2 * k, x, y, z, seed=s, sub=2, rough=.25, sink=.0)
        p.rod('bamboo', (x, y - .16, z), (x, y + .03, z), .004, seg=3)
    for i in range(6): puff(-.75 + i * .3, 1.55 + .04 * (i % 2), -.3, 1.05, ('clothWhite', 'yukataC', 'clothWhite')[i % 3], i + 2)
    p.rod('bamboo', (-.92, 1.42, -.3), (.92, 1.42, -.3), .012, seg=5)
    [p.lathe('glass', [(.05, .84), (.055, .86), (.055, .98), (.035, 1.0), (.04, 1.02)], x, 0, .55, 10, cap=False) for x in (.82,)]
    p.lathe('foodA', [(.05, .85), (.05, .95), (.001, .955)], .82, 0, .55, 10)
@model('town', 2.1, 2.4, 1.5)
def yatai_c(p):
    # ловля золотых рыбок: на прилавке длинная ванна, пакеты с рыбками на жерди
    stall(p, 'ceramicBlue', 'clothWhite', skirt='clothIndigo', top=.56, counter=(-.32, .66))
    for e in (-1, 1):
        p.box('ceramicBlue', 1.7, .2, .03, 0, .56, .17 + e * .42, r=.005); p.box('ceramicBlue', .03, .2, .82, e * .84, .56, .17, r=.005)
    pane_up(p, 'ceramicWhite', 0, .575, .17, 1.68, .8); pane_up(p, 'glass', 0, .71, .17, 1.68, .82); R = random.Random(5)
    def fish(x, y, z, a, m, k=1.0):
        with p.at(x, y, z, ry=a, k=k):
            p.hull(m, [(-.03, 0, 0, .004, .01), (0, 0, 0, .018, .021), (.028, 0, 0, .006, .008)], 'x', 5, 2, cap=False)
            V = [(-.028, 0, 0), (-.06, .012, .008), (-.05, 0, 0), (-.06, -.012, -.008)]
            p.add(V, [[0, 1, 2], [0, 2, 3]], m)
            p.add(V, [[2, 1, 0], [3, 2, 0]], m)
    for i in range(9):
        fish(R.uniform(-.72, .72), .695, R.uniform(-.12, .48), R.uniform(0, 360), 'foodA' if i % 5
            else ('catBlack', 'ceramicWhite')[i % 2], 1.25)
    for i in range(5):
        x = -.6 + i * .3
        p.lathe('glass', [(.001, 1.38), (.05, 1.4), (.065, 1.45), (.05, 1.52), (.012, 1.58)], x, 0, .3, 9, cap=False)
        p.lathe('clothRed', [(.013, 1.57), (.01, 1.585), (.03, 1.61)], x, 0, .3, 7, cap=False)
        p.rod('rope', (x, 1.6, .3), (x, 1.72, .3), .002, seg=3)
        fish(x, 1.44, .3, 40 * i, 'foodA', 1.0)
    p.rod('bamboo', (-.95, 1.72, .3), (.95, 1.72, .3), .012, seg=5)
    for i in range(4):
        x, z = -.55 + i * .12, -.42 + .015 * (i % 2)
        p.tube('clothRed', [(x + .045 * math.cos(a), .735 + i * .006, z + .045 * math.sin(a)) for a in np.arange(8) * PI / 4], .004, 3,
            wrap=True)
        p.rod('clothRed', (x, .735 + i * .006, z - .045), (x + .02, .74 + i * .006, z - .13), .005, seg=4)
    p.box('cedar', 1.2, .02, .28, .0, .71, -.42, r=.003)
    [p.lathe('ceramicWhite', [(.045, 0), (.075, .045), (.068, .043), (.001, .01)], .15, .73 + .02 * i, -.42, 10) for i in range(4)]
@model('town', 2.1, 2.4, 1.5)
def yatai_d(p):
    # жареная лапша: железный лист, горка лапши, бутылки, тарелки-лодочки
    stall(p, 'foodB', 'clothRed', skirt='clothIndigo')
    p.box('iron', .95, .07, .5, -.35, .84, .38, r=.008)
    p.box('iron', .99, .025, .02, -.35, .9, .13, r=0)
    p.box('steel', .86, .004, .42, -.35, .911, .38, r=0)
    R = random.Random(7)
    for cx, cz, q, n in ((-.52, .37, .15, 12), (-.12, .4, .1, 7)):
        p.ball('foodB', q * .85, cx, .905, cz, sy=.36, seg=10, n=4, a0=0)
        for i in range(n):
            a, r = R.uniform(0, 6.28), q * R.uniform(0, .85)
            h = .35 * math.sqrt(max(0, q * q - r * r))
            c = np.array((cx + r * math.cos(a), .915 + h, cz + r * math.sin(a)))
            t = R.uniform(0, 6.28)
            L = R.uniform(.03, .06)
            p.tube('foodB', spline([c + (-L * math.cos(t), -.012, -L * math.sin(t)), c + (.02 * math.sin(t), .012, -.02 * math.cos(t)),
                c + (L * math.cos(t), -.012, L * math.sin(t))], 1), .006, 3, cap=False)
        for i in range(6):
            a, r = R.uniform(0, 6.28), q * R.uniform(.1, .7)
            p.box(('leaf', 'foodA')[i % 2], .04, .005, .012, cx + r * math.cos(a), .925 + .33 * math.sqrt(q * q - r * r), cz
                + r * math.sin(a), r=0, ry=i * 50, rz=i * 23 % 40 - 20)
    for s in (0, 1):
        p.box('steel', .09, .003, .1, -.33 + s * .06, .93, .52 + .02 * s, r=0, rx=-18, ry=-20 + 40 * s)
        p.rod('cypress', (-.33 + s * .06, .94, .56), (-.36 + s * .13, 1.0, .72), .009, seg=5)
    for i, m in enumerate(('ceramicBrown', 'ceramicBrown', 'foodA', 'foodB')):
        x = .3 + i * .075; p.lathe(m, [(.026, .84), (.028, .85), (.028, .98), (.012, 1.02), (.011, 1.06), (.001, 1.062)], x, 0, .22, 9)
    for i in range(2):
        p.prism('cypress', [(-.075, .0), (-.055, -.045), (.055, -.045), (.075, 0), (.055, .045), (-.055, .045)], .026, .42, .865
            + i * .03, .5, axis='y', b=0)
    for i in range(2):
        x = .72
        p.prism('cypress', [(-.075, .0), (-.055, -.045), (.055, -.045), (.075, 0), (.055, .045), (-.055, .045)], .02, x, .852, .38
            + i * .17, axis='y', b=.002)
        p.ball('foodB', .05, x, .865, .38 + i * .17, sy=.5, sz=.75, seg=8, n=3, a0=0)
        [p.rod('cypress', (x - .06, .885, .37 + i * .17 + k * .012), (x + .09, .9, .39 + i * .17 + k * .012), .0025, seg=3)
            for k in (0, 1)]
    p.lathe('steel', [(.11, .84), (.12, .85), (.12, 1.05), (.125, 1.06), (.1, 1.06), (.09, .87)], .72, 0, -.05, 11)
    staves(p, 'cypress', 9, .13, .15, .2, .012, .02, .3, .42, -.4)
