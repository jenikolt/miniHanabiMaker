# a_people_crowd.py — мастер, прохожие праздника (до 1500 тр.) и гости лодки. Лицо к +Z.

def yukata(p, H=1.0, w=1.0, mat='yukataA', obi='clothGrey', arms=None, tris=1000, female=False, hunch=0.0, drop=.2, hem='skin',
    step=.0, seed=1, vee='clothWhite', wide=None, bowed=None):
    """Стоящий человек в юката. H — множитель роста (1 → плечи 1.36), arms — ((плечо→локоть→кисть) левая, правая) в долях роста."""
    k = H
    S = lambda *q: np.array(q, float) * k
    L = [np.array(a, float) * k for a in arms]
    A = np.vstack([*L, S(-.3, 0, -.2), S(.3, 1.52, .22)])
    c = Clay(A.min(0) - .11 * k - (0, drop * k * .3, 0), A.max(0) + .11 * k, .0125 * k)
    z = lambda y: -hunch * max(0, y - .9) ** 1.3 * -1.0
    f = .9 if female else 1.0
    c.chain([S(0, .13, .0), S(0, .5, .0), S(0, .82, -.01), S(0, .95, -.01)], [.135 * k * w, .14 * k * w, .15 * k * w, .14 * k * w],
        .02, 3, flat=((0, 0, 1), 1.22))
    c.ell(S(0, .86, -.02), S(.16 * w, .16, .125 * w), .05 * k)
    c.ell(S(0, 1.16, z(1.16) - .01), S(.158 * w * f, .24, .108 * w), .06 * k, rx=hunch * 30)
    y = 1.36 if not hunch else 1.33
    c.chain([S(-.17 * w * f, y - .035, z(y) - .01), S(-.05, y + .005, z(y) - .015), S(.05, y + .005, z(y) - .015),
        S(.17 * w * f, y - .035, z(y) - .01)], np.array((.056, .056, .056, .056)) * k * f, .04 * k)
    n0, n1 = S(0, y + .01, z(y) - .005), S(0, y + .12, z(y + .1) + .012 + hunch * .06)
    c.cap(n0, n1, (.043 if female else .053) * k, (.04 if female else .05) * k, .015)
    marks = []
    for a, s in zip(L, (1, -1)):
        q, d = sleeve(c, a[0], a[1], a[2], np.array((.06, .06, .052)) * k * f, drop * k, .055 * k, .02 * k)
        hand(c, q, d, (0, 1, 0) if abs(d[1]) < .8 else (1, 0, 0), -s, r=1.1 * k)
        marks.append(by_line([q - d * .02 * k, q + d * .06 * k], .046 * k))
    N = collar(c, tuple(S(0, y + .02, z(y) - .005)), .06 * k, .0135 * k, .034 * k, (.026 if female else .004) * k, .02 * k, .006)
    vee_, edge = wrap((y + .045) * k, 0, k, .032, z=z(y) * k)
    y0, y1 = wide or ((.98, 1.14) if female else (.9, .985))
    y0, y1 = y0 * k, y1 * k
    c.push(folds(.0055 * k, 15 / k, seed, .22))
    c.push(lambda X, Y, Z: .007 * k * np.sin(X / k * 34 + 1.5 * np.sin(Y / k * 5 + seed)) * np.clip(1 - Y / k / .85, 0, 1))
    core = lambda X: np.abs(X) < .172 * w * k
    c.push(lambda X, Y, Z: .009 * k * ((Y > y0) & (Y < y1)) * core(X))
    c.floor(.085 * k, .01)
    belt = band(y0, y1, .178 * w * k * f + .004)
    neck = lambda V: np.minimum(V[:, 1] - (y + .035) * k, .07 * k - np.hypot(V[:, 0], V[:, 2] - z(y + .06) * k - .01 * k))
    c.build(p, mat, int(tris * .8), [(lambda V: np.maximum(np.maximum(vee_(V), neck(V)), np.maximum(marks[0](V), marks[1](V))), 'skin'),
        (lambda V: np.maximum(edge(V), by_line(N, .02 * k)(V)), vee), (belt, obi)])
    for s in (-1, 1):
        geta(p, s * .075 * k * w, (.02 + s * step) * k, s * 9, 0, k * 1.02, 'cedarDark' if not female else 'cedar', 'clothRed'
            if female else 'hair', lite=True)
    p.rod(hem, S(-.07, .06, -.02), S(-.065, .16, -.02), .035 * k, .045 * k, 6)
    p.rod(hem, S(.07, .06, -.02), S(.065, .16, -.02), .035 * k, .045 * k, 6)
    if bowed: bow(p, 0, (y0 + y1) / 2 + .02 * k, -.142 * k, bowed, 'foodB', k * .92, True)
    elif not female:
        with p.at(-.04 * k, (y0 + y1) / 2, -.15 * k, rz=-12, k=k):
            p.box(obi, .11, .045, .022, 0, -.022, 0, r=0); p.box(obi, .045, .1, .018, -.034, -.02, -.012, r=0, rz=26)
    return n1

def add_head(p, at, hair, k=1.0, female=False, tris=175, rx=0, ry=0, old=False):
    h = p.node('head', at[0], at[1] - .02 * k, at[2])
    with h.at(at[0], at[1] + .068 * k, at[2] + .02 * k, rx=rx, ry=ry): head_clay(h, tris, hair, k, female, old)
    return h

HANG = ((.19, 1.31, -.01), (.235, 1.07, .0), (.225, .85, .06))
def flip(a): return tuple((-x, y, z) for x, y, z in a)

@model('people')
def person_a(p):  # мужчина, рука за поясом
    n = yukata(p, 1.06, 1.05, 'yukataA', 'clothGrey', (HANG, ((-.19, 1.31, -.01), (-.27, 1.1, .02), (-.13, 1.0, .15))), 520, seed=1,
        step=.03)
    add_head(p, n, 'short', 1.06, rx=-14, ry=12)

@model('people')
def person_b(p):  # женщина с веером
    n = yukata(p, .97, .95, 'yukataC', 'foodB', (((.165, 1.3, -.01), (.25, 1.12, .06), (.2, 1.27, .2)), flip(HANG)), 440, True, seed=2,
        bowed='foodB')
    h = add_head(p, n, 'updo', .95, True, 175, -12, -14)
    with h.at(n[0], n[1] + .068, n[2] + .02): h.ball('lacquerRed', .016, .045, .1, -.075, seg=6, n=4)
    with p.at(.215, 1.43, .235, ry=20, rz=-12):
        p.prism('paperWashi', circle(.115, 0, 0, 12), .004, axis='z', b=0); p.rod('bamboo', (0, -.1, 0), (0, -.24, 0), .008, seg=4)

@model('people')
def person_c(p):  # отец с ребёнком на плечах
    up = ((.19, 1.31, -.01), (.27, 1.13, .13), (.13, 1.3, .2))
    n = yukata(p, 1.04, 1.08, 'yukataD', 'clothIndigo', (up, flip(up)), 400, seed=3, drop=.1)
    add_head(p, n, 'short', 1.04, tris=150, rx=-4)
    c = Clay((-.24, 1.18, -.2), (.24, 2.02, .32), .013)
    c.ell((0, 1.52, -.1), (.115, .1, .1)).ell((0, 1.67, -.09), (.095, .15, .08), .04)
    c.chain([(-.09, 1.76, -.09), (0, 1.79, -.09), (.09, 1.76, -.09)], .042, .03)
    c.cap((0, 1.78, -.09), (0, 1.86, -.08), .034, .034, .01)
    for s in (-1, 1):
        c.chain([(s * .07, 1.53, -.06), (s * .115, 1.5, .09), (s * .105, 1.29, .13)], [.055, .05, .032], .02)
        c.ell((s * .1, 1.255, .155), (.028, .022, .048), .01)
    c.chain([(.1, 1.75, -.08), (.17, 1.83, .0), (.15, 1.97, .07)], [.042, .04, .028], .02)
    c.chain([(-.1, 1.75, -.08), (-.15, 1.63, .0), (-.06, 1.6, .08)], [.042, .04, .028], .02)
    c.ell((0, 1.9, -.07), (.08, .085, .085), .01)
    c.push(folds(.005, 18, 4))
    hairy = lambda V: np.minimum(V[:, 1] - 1.865 - .5 * np.maximum(V[:, 2] + .06, 0), .1 - np.hypot(V[:, 0], V[:, 2] + .07))
    bare = lambda V: np.maximum(np.maximum(V[:, 1] - 1.815, near((.15, 1.98, .075), .055)(V)),
        np.maximum(1.36 - V[:, 1], near((-.05, 1.6, .09), .05)(V)))
    c.build(p, 'yukataB', 290, [(bare, 'skin'), (hairy, 'hair')])

@model('people')
def person_d(p):  # старик с тростью, спина согнута
    n = yukata(p, .93, .95, 'clothGrey', 'clothIndigo',
        (((.165, 1.265, .1), (.235, 1.05, .09), (.2, .92, .26)),
            ((-.165, 1.265, .1), (-.235, 1.06, -.02), (-.07, .98, -.16))), 520, hunch=.42, seed=4)
    add_head(p, n, 'bald', .97, rx=-10, old=True)
    p.tube('bamboo', [(.2, 0, .3), (.2, .5, .29), (.2, .87, .285), (.2, .9, .27), (.2, .905, .21)], [.012, .012], 6)

@model('people')
def person_e(p):  # девушка, показывает на небо
    n = yukata(p, .95, .9, 'yukataB', 'clothRed',
        (((.16, 1.3, -.01), (.27, 1.33, .1), (.31, 1.53, .22)),
            ((-.16, 1.3, -.01), (-.21, 1.08, .06), (-.08, 1.13, .17))), 440, True, seed=5, drop=.24, bowed='clothRed')
    h = add_head(p, n, 'updo', .94, True, 175, -20, 8)
    with h.at(n[0], n[1] + .068, n[2] + .02, rx=-20): h.ball('clothRed', .022, .05, .085, -.065, seg=7, n=4)

@model('people')
def person_f(p):  # мальчик с ветряной вертушкой (узел wheel крутится вокруг местной Z)
    n = yukata(p, .7, 1.05, 'yukataA', 'clothRed', (((.18, 1.3, -.01), (.27, 1.12, .08), (.21, 1.25, .23)), flip(HANG)), 470, seed=6,
        drop=.1, wide=(.93, 1.02))
    add_head(p, n, 'boy', .86, tris=175, rx=-12)
    p.rod('bamboo', (.152, .8, .205), (.165, 1.17, .225), .005, seg=5)
    w = p.node('wheel', .165, 1.165, .24)
    for i in range(4):
        with w.at(.165, 1.165, .24, rz=i * 90):
            V = [(0, 0, .002), (.085, 0, .0), (.075, .05, .004), (.03, .045, .022)]
            w.add(V, [[0, 1, 2], [0, 2, 3], [2, 1, 0], [3, 2, 0]], 'clothRed' if i % 2 else 'paperWashi')
    w.ball('brass', .008, .165, 1.165, .245, seg=6, n=4)

def seated(p, mat, obi, female, arms, k, seed, hair, tris=520):
    """Гость лодки: сидит на пятках, подушка под ним — дело декоратора."""
    c = Clay((-.34, -.02, -.25), (.34, .86, .42), .0125)
    c.ell((0, .15, -.04), (.17, .13, .16))
    for s in (-1, 1): c.chain([(s * .08, .16, -.02), (s * .11, .125, .16), (s * .11, .1, .31)], [.1, .092, .07], .04)
    c.ell((0, .08, .1), (.2, .08, .24), .05)
    c.ell((0, .33, -.02), (.135 * k, .2, .105), .06)
    c.ell((0, .47, -.02), (.15 * k, .13, .1), .05)
    c.chain([(-.16 * k, .565, -.025), (-.05, .605, -.03), (.05, .605, -.03), (.16 * k, .565, -.025)], .053 * k, .04)
    c.cap((0, .61, -.02), (0, .72, .005), .046 * k, .043 * k, .015)
    m = []
    for a, s in zip(arms, (1, -1)):
        q, d = sleeve(c, a[0], a[1], a[2], np.array((.058, .058, .05)) * k, .15, .05)
        hand(c, q, d, (0, 1, 0), -s)
        m.append(by_line([q - d * .02, q + d * .06], .046))
    N = collar(c, (0, .622, -.018), r=.06 * k, back=.024 if female else .004)
    vee, edge = wrap(.648, .3, k, .03)
    lo, hi = (.29, .43) if female else (.25, .32)
    c.push(folds(.005, 16, seed, .4)).push(lambda X, Y, Z: .008 * ((Y > lo) & (Y < hi) & (np.abs(X) < .15 * k) & (Z < .12))).floor(0,
        .012)
    belt = band(lo, hi, (.155 if female else .185) * k, .14)
    neck = lambda V: np.minimum(V[:, 1] - .638, .066 - np.hypot(V[:, 0], V[:, 2] + .005))
    c.build(p, mat, tris, [(lambda V: np.maximum(np.maximum(vee(V), neck(V)), np.maximum(m[0](V), m[1](V))), 'skin'),
        (lambda V: np.maximum(edge(V), by_line(N, .02)(V)), 'clothWhite'), (belt, obi)])
    if female: bow(p, 0, .375, -.135, obi, 'clothRed', .9, True)
    add_head(p, (0, .72, .005), hair, .96 if female else 1.0, female, 200, -8)

@model('people')
def sit_a(p):  # мужчина с чашкой
    seated(p, 'yukataD', 'clothIndigo', False,
        (((.17, .56, -.02), (.25, .36, .08), (.17, .27, .27)), ((-.17, .56, -.02), (-.25, .4, .1), (-.1, .46, .26))), 1.05, 3, 'short')
    p.lathe('ceramicWhite', [(.017, .5), (.019, .502), (.027, .53), (.024, .53), (.0165, .506)], -.045, 0, .335, 10)

@model('people')
def sit_b(p):
    seated(p, 'yukataC', 'foodB', True,
        (((.15, .56, -.02), (.215, .36, .06), (.06, .27, .23)), ((-.15, .56, -.02), (-.215, .36, .06), (-.06, .28, .23))), .92, 5,
        'updo')

@model('people')
def master(p):
    """Мастер: синяя хаппи с белой полосой по подолу, штаны-момохики, платок-тэнугуи узлом на голове. armR — правая (−X), в ней hand."""
    for s in (-1, 1):
        c = Clay((s * .1 - .13, -.01, -.16), (s * .1 + .13, .95, .22), .0095)
        c.chain([(s * .078, .86, -.01), (s * .1, .5, .015), (s * .11, .1, -.02)], [.08, .066, .044], .02)
        c.ell((s * .115, .045, .035), (.045, .045, .115), .03, ry=s * 10)
        c.push(folds(.005, 24, 2 + s, .8)).floor(0, .008)
        c.build(p, 'clothGrey', 380, [(lambda V: .125 - V[:, 1], 'hair')])
    b = p.node('body', 0, .92, 0)
    c = Clay((-.34, .58, -.24), (.42, 1.56, .4), .0095)
    c.chain([(0, .7, 0), (0, .97, -.005), (0, 1.1, -.01)], [.196, .162, .155], .03, 3, flat=((0, 0, 1), 1.24))
    c.ell((0, 1.22, -.015), (.168, .2, .112), .06)
    c.chain([(-.18, 1.345, -.02), (-.05, 1.39, -.025), (.05, 1.39, -.025), (.18, 1.345, -.02)], .06, .04)
    c.cap((0, 1.39, -.01), (0, 1.47, .01), .062, .058, .015)
    q, d = sleeve(c, (.2, 1.335, -.015), (.285, 1.12, .0), (.235, .95, .13), (.066, .074, .078), .06, .07)
    c.chain([(.262, 1.05, .055), (.235, .95, .13)], [.036, .028], .01, 1)
    hand(c, q, d, (1, 0, 0), -1)
    N = collar(c, (0, 1.41, -.008), r=.066, back=.004, t=.014, w=.046)
    front = [(.05, 1.36, .068), (.034, 1.2, .1), (.032, 1.0, .118), (.04, .66, .17)]
    for s in (-1, 1): c.chain([(s * x, y, z) for x, y, z in front], .017, .008, 2)
    pleats(c, .985, .007, 9, 1, .03, .22, 1)
    c.push(folds(.0045, 18, 7)).push(lambda X, Y, Z: .006 * np.sin(X * 36 + 1) * np.clip((.93 - Y) / .2, 0, 1))
    c.push(lambda X, Y, Z: (.01 * ((Y > .94) & (Y < 1.0)) - .004 * ((Y > .9) & (Y < 1.04))) * (np.abs(X) < .175))
    c.floor(.655, .006)
    strip = lambda s: [lambda V: s * V[:, 0] - .012, lambda V: .062 - s * V[:, 0], lambda V: V[:, 2] - .03, lambda V: 1.4 - V[:, 1]]
    disk = lambda r: lambda V: np.where(V[:, 2] < .05, r - np.hypot(V[:, 0], V[:, 1] - 1.2), -1)
    bare = lambda V: np.maximum(near(q + d * .025, .072)(V), np.minimum(V[:, 1] - 1.425, .075 - np.hypot(V[:, 0], V[:, 2])))
    paint = [(strip(1), 'clothRed'), (strip(-1), 'clothRed'), (by_line(N, .022), 'clothRed'), (band(.69, .735), 'clothWhite'),
        (band(.942, .998, .205), 'clothWhite')]
    paint += [(disk(.08), 'clothWhite'), (disk(.058), 'clothIndigo'),
        (disk(.026), 'clothWhite'), (bare, 'skin')]
    c.build(b, 'clothIndigo', 1250, paint, dense=(lambda V: np.where(V[:, 2] < 0, .1 - np.hypot(V[:, 0], V[:, 1] - 1.2), -1), 2))
    with b.at(.05, .97, .17, rz=12):
        b.box('clothWhite', .06, .04, .025, 0, -.02, 0, r=.01)
        b.box('clothWhite', .03, .11, .012, .02, -.12, .004, r=.005, rz=-9)
        b.box('clothWhite', .03, .1, .012, -.018, -.11, .004, r=.005, rz=10)
    a = b.node('armR', -.19, 1.335, -.015)
    c = Clay((-.42, .92, -.16), (-.06, 1.46, .5), .0085)
    c.ell((-.185, 1.33, -.015), (.064, .066, .066))
    sleeve(c, (-.19, 1.335, -.015), (-.27, 1.13, .06), (-.256, 1.108, .2), (.066, .072, .072), .05, .062)
    q, d = np.array((-.236, 1.088, .335)), unit(np.array((.02, -.02, .13)))
    c.chain([(-.258, 1.112, .13), (-.24, 1.092, .31)], [.041, .029], .004, 1)
    hand(c, q, d, (1, 0, 0), 1)
    c.push(folds(.0045, 20, 3))
    c.build(a, 'clothIndigo', 650, [([lambda V: V[:, 2] - .165, lambda V: .19 - V[:, 2]], 'clothWhite'),
        (lambda V: V[:, 2] - .212, 'skin')])
    a.node('hand', *(q + d * .02))
    h = b.node('head', 0, 1.45, .0)
    with h.at(0, 1.568, .024):
        c = head_clay(h, 850, 'short', 1.02, old=True)
        # платок: белая ткань облегает голову, узел сзади с двумя концами
        k = Clay((-.13, -.02, -.18), (.13, .15, .14), .006)
        k.ell((0, .034, -.008), (.091, .083, .109)).push(folds(.0032, 45, 3, .8))
        k.push(lambda X, Y, Z: .0025 * np.sin(Y * 150 + X * 25 + Z * 30))
        k.d = -smin(-k.d, k.ax[1][None, :, None] - (.018 + .22 * k.ax[2][None, None, :]), .006)
        k.build(h, 'clothWhite', 460, [(lambda V: .008 - np.abs(V[:, 1] - .22 * V[:, 2] - .052), 'clothIndigo')])
        h.ball('clothWhite', .019, 0, .004, -.118, sz=.8, seg=8, n=6)
        for s in (-1, 1):
            h.tube('clothWhite', [(s * .008, .002, -.12), (s * .035, -.018, -.135), (s * .05, -.06, -.128)], [.012, .016, .013], 6,
                flat=.35)
