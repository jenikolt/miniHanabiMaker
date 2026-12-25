# b_tw_houses.py — дома улицы и города: четыре типа, дальний дом, склад-кура. Лицо +Z, ширина вдоль X.
@model('town', 7.0, 6.8, 7.2)
@far
def house_a(p):
    # матия: лавка с решёткой коси, навес между этажами, наверху окно-мусико
    W, D = 6.4, 5.8
    p.box('stoneWall', W + .3, .2, D + .3, r=.02)
    walls(p, W, D, .2, 2.75, posts=2.1, base=.0)
    walls(p, W, D - .5, 2.75, 4.7, z=-.25, posts=0)
    f = D / 2
    window(p, -1.75, .55, f, 2.5, 1.75, True, 15, 1, 'cedarDark', True, .035)
    shoji_row(p, .95, .2, f, 2.1, 2.1, 2, {0, 1}, kick=.5)
    window(p, 2.6, .9, f, .8, 1.3, False, 5, 0)
    eave_roof(p, W + .7, 1.15, 3.1, .42, z=f - .25); q = f - .5
    pane(p, 'glowWindow', -1.4, 3.35, q + .006, 2.4, .8)
    bars(p, 'plasterWall', [(-1.4 + (i - 5) * .22, 3.75, q, .09, .8) for i in range(11)], .06)
    window(p, 1.6, 3.3, q, 1.6, .9, True, 7)
    with p.at(ry=180): window(p, 1.4, 3.4, D / 2, 1.2, .8, True, 4); window(p, -1.5, 1.0, D / 2, 1.4, .9, False, 5)
    gable_roof(p, W, D - .5, 4.7, 1.55, .45, .7, z=-.25)
    cloth(p, 'clothIndigo', folds(2.0, .5, 8, .02, 1, 2, 2, .95, 2.42, f + .1), .006)
    p.rod('bamboo', (-.12, 2.42, f + .1), (2.02, 2.42, f + .1), .018, seg=5)

@model('town', 8.6, 7.2, 7.8)
@far
def house_b(p):
    # двухэтажный дом с иримоя и балконом: наверху ряд светлых сёдзи
    W, D = 7.0, 6.2
    p.box('stoneWall', W + .3, .25, D + .3, r=.02)
    walls(p, W, D, .25, 2.85, posts=1.75, base=.7)
    walls(p, W - 1, D - 1.2, 3.1, 5.0, posts=2)
    f = D / 2
    shoji_row(p, -1.4, .3, f + .01, 3.4, 2.05, 4, {0, 1, 3}, kick=.4)
    window(p, 2.1, 1.0, f, 1.7, 1.2, True, 8, 1)
    eave_roof(p, W + 1.3, 1.25, 3.3, .5, z=f - .6)
    eave_roof(p, W + 1.3, 1.25, 3.3, .5, z=.6 - f, ry=180, wave=False)
    for s in (-1, 1): eave_roof(p, D + .2, 1.05, 3.3, .45, x=s * (W / 2 - .5), z=-.15, ry=s * 90, wave=False)
    g = (D - 1.2) / 2; shoji_row(p, 0, 3.35, g + .01, 4.8, 1.5, 6, {1, 2, 4}, kick=.3)
    p.box('cedarDark', 5.6, .06, .5, 0, 3.2, g + .3, r=0)
    bars(p, 'cedarDark', [(x, 3.55, g + .5, .06, .66) for x in np.linspace(-2.75, 2.75, 8)]
        + [(0, y, g + .505, 5.6, .05) for y in (3.45, 3.62, 3.86)], .05)
    for s in (90, 270):
        with p.at(ry=s): window(p, .6, 3.6, (W - 1) / 2, 1.1, .9, s == 90, 5); window(p, -.8, 1.1, W / 2, 1.3, 1.0, s == 270, 5)
    with p.at(ry=180): window(p, 1.2, 1.1, D / 2, 1.6, 1.0, True, 6); window(p, -.6, 3.6, g, 1.5, .8, False, 5)
    hip_roof(p, W - 1, D - 1.2, 5.0, 1.55, .85, .85, vk=.5, side_wave=False)

@model('town', 9.6, 4.6, 7.0)
@far
def house_c(p):
    # одноэтажный длинный дом с верандой
    W, D = 8.6, 5.4
    walls(p, W, D, .45, 2.8, posts=2.15, base=.0)
    [p.box('stoneWall', .26, .45, .26, x, 0, z, r=.02) for x in np.linspace(-4.1, 4.1, 5) for z in (2.5,)]
    p.box('beam', W - .3, .4, D - .5, 0, .03, 0, r=0)
    f = D / 2; shoji_row(p, -.9, .47, f + .01, 5.4, 1.95, 6, {1, 2, 3, 5}, kick=.35); window(p, 3.1, 1.2, f, 1.4, .95, True, 7)
    for i in range(4): p.box('plank', 6.4, .035, .2, -.9, .42, f + .12 + i * .215, r=0, open='bd')
    for x in (-4.0, -1.9, .2, 2.2):
        p.box('cedarDark', .1, 2.1, .1, x, .455, f + .82, r=0); p.box('stoneWall', .22, .42, .22, x, 0, f + .82, r=.02)
    p.box('stoneWall', 1.1, .22, .45, -.9, 0, f + 1.25, r=.04)
    with p.at(ry=180): window(p, 2.2, 1.2, f, 1.5, .9, True, 6); window(p, -1.6, 1.2, f, 1.5, .9, False, 6)
    with p.at(ry=90): window(p, 0, 1.2, W / 2, 1.3, .9, True, 6)
    eave_roof(p, 7.2, .75, 2.75, .2, x=-.9, z=f + .42, wave=False); gable_roof(p, W, D, 2.8, 1.45, .5, .75)

@model('town', 6.6, 7.4, 7.0)
@far
def house_d(p):
    # угловая лавка: конёк поперёк улицы, вывеска, раскрытый освещённый первый этаж
    W, D = 5.6, 6.0
    p.box('stoneWall', W + .3, .15, D + .3, r=.02)
    walls(p, W, D, .15, 3.0, posts=2.8)
    walls(p, W, D, 3.0, 5.1, 'cedarDark', posts=1.4)
    f = D / 2
    pane(p, 'glowWindow', 0, .35, f + .01, W - .5, 2.2)
    bars(p, 'beam', [(x, 1.4, f, .1, 2.5) for x in (-2.55, -.9, .9, 2.55)] + [(0, 2.6, f, W - .4, .12)], .07)
    for i in range(3):
        p.box('cedar', 1.4, .5 + .12 * i, .3, -1.7, .15, f + .75 - i * .28, r=0)
        p.box('cedar', 1.4, .5 + .12 * i, .3, 1.7, .15, f + .75 - i * .28, r=0)
    R = random.Random(2)
    for s in (-1, 1):
        [p.box(R.choice(('foodA', 'foodB', 'paperKraft')), .41, .13, .2, s * 1.7 + (k - 1) * .45, .65 + .12 * j, f + .75 - j * .28,
            r=0, open='bd') for j in range(3) for k in range(3)]
    eave_roof(p, W + .6, 1.3, 3.25, .4, z=f - .02)
    p.box('cypress', 2.6, .75, .07, 0, 3.42, f + .35, r=.012, rx=8)
    [p.rod('iron', (s * 1.1, 4.1, f + .4), (s * 1.1, 4.45, f), .012, seg=4) for s in (-1, 1)]
    for x in (-1.75, 1.75): window(p, x, 3.75, f, 1.2, 1.0, x < 0, 5)
    window(p, 0, 4.3, f, 1.4, .5, True, 6); cloth(p, 'clothRed', folds(1.7, .55, 8, .02, 4, 2, 2, 0, 2.55, f + .14), .006)
    for s in (90, 270):
        with p.at(ry=s): window(p, .9, 3.8, W / 2, 1.2, .9, s == 90, 5); window(p, -1.2, 1.2, W / 2, 1.2, .9, s == 270, 5)
    with p.at(ry=90): gable_roof(p, D, W, 5.1, 1.75, .55, .5, sag=.15, full=True)

@model('town', 7.6, 5.6, 6.4)
@far
def house_far(p):
    W, D, h = 6.6, 5.0, 3.9; walls(p, W, D, 0, h - .12); f = slope_y(h + 1.55, 1.9, .06); half, run = W / 2 + .5, D / 2 + .7
    for s in (1, -1):
        P = lambda a, v, s=s: (a * s, f(a, v), run * v * s)
        tiles(p, half, lambda a: 0, P, 3.7, 2, False, cols=1)
        soffit(p, half, lambda a: 0, P, n=1)
    for s in (-1, 1):
        p.add([(s * W / 2, h - .13, -D / 2), (s * W / 2, h - .13, D / 2), (s * W / 2, h + 1.45, 0)],
            [[0, 2, 1] if s > 0 else [0, 1, 2]], 'plasterWall')
    p.box('roofRidge', half * 2, .22, .2, 0, h + 1.5, 0, r=0)
    P = lambda a, v: (a, 2.75 - .4 * v, D / 2 + 1.0 * v)
    tiles(p, half, lambda a: 0, P, 1.1, 1, False, cols=1)
    for ry, z in ((0, D / 2), (180, D / 2)):
        with p.at(ry=ry):
            for x, y, w, q, g in ((-1.6, .7, 1.9, 1.5, 1), (1.5, .3, 2.0, 1.9, ry == 0), (-1.7, 2.85, 1.5, .75, 1),
                (1.4, 2.85, 1.7, .75, ry > 0)):
                pane(p, 'glowWindow' if g else 'glassFrost', x, y, z + .01, w, q)
                bars(p, 'beam', [(x + (i - 1) * w / 3, y + q / 2, z + .01, .06, q) for i in (0, 1, 2)], .03)

@model('town', 5.6, 6.0, 6.4)
@far
def storehouse(p):
    # кура: толстые белёные стены, низ «намако», тяжёлые ставни
    W, D = 4.6, 5.4; p.box('stoneWall', W + .5, .35, D + .5, r=.05); walls(p, W, D, .35, 4.3, 'plasterWall'); f = D / 2
    for ry, w, d in ((0, W, D), (180, W, D), (90, D, W), (270, D, W)):
        with p.at(ry=ry):
            pane(p, 'roofRidge', 0, .35, d / 2 + .02, w + .04, 1.3); n = round(w / .6)
            for i in range(n + 1):
                p.add([(-w / 2 + w * i / n - .02, .35, d / 2 + .02), (-w / 2 + w * i / n + .02, .35, d / 2 + .02),
                    (-w / 2 + w * i / n + .02, 1.65, d / 2 + .02), (-w / 2 + w * i / n - .02, 1.65, d / 2 + .02), (-w / 2 + w * i / n,
                    .35, d / 2 + .05), (-w / 2 + w * i / n, 1.65, d / 2 + .05)], [[0, 4, 5, 3], [4, 1, 2, 5]], 'plasterWall')
            for y in (.38, .79, 1.22, 1.65): p.box('plasterWall', w + .06, .045, .05, 0, y, d / 2 + .02, r=0, open='b')
            p.box('plasterWall', w + .12, .14, .1, 0, 3.98, d / 2 + .02, r=0, open='b')
    p.box('plasterWall', 1.7, 2.3, .14, 0, .35, f, r=.03)
    pane(p, 'beam', 0, .4, f + .075, 1.2, 2.0)
    lattice(p, 'cedarDark', 1.2, 2.0, 3, 6, 0, .4, f + .075, .03, .03)
    for s in (-1, 1):
        with p.at(s * .85, .4, f + .08, ry=-s * 35):
            [p.box('plasterWall', .62 - .08 * k, 2.05 - .1 * k, .05, s * .31, .05 * k, .05 * k, r=0) for k in range(3)]
    p.box('plasterWall', 1.0, .95, .16, 0, 3.0, f, r=.03)
    pane(p, 'glowWindow', 0, 3.12, f + .085, .6, .7)
    bars(p, 'iron', [(x, 3.47, f + .085, .03, .7) for x in (-.18, 0, .18)], .03)
    for s in (-1, 1): p.box('plasterWall', .34, .78, .09, s * .62, 3.08, f + .14, r=.01, ry=-s * 25)
    eave_roof(p, 2.4, .9, 2.95, .25, z=f, wave=False); gable_roof(p, W, D, 4.3, 1.3, .35, .45, r=.11)
