// Что из каких записей вырезано. Набор → имя звука → варианты. Время — секунды исходника (qa/tmp/audio/src/<имя>.mp3).
const hp = f => `highpass=f=${f}`,
  lp = f => `lowpass=f=${f}`,
  /** Кусок: файл, начало, конец, правки: af — фильтры, k — скорость, db — громкость (−20 по самому громкому окну), fi/fo — края. */
  c = (f, a, b, o = {}) => ({ f, a, b, ...o }),
  /** Слои с отступом at и громкостью g. */
  mix = (...layers) => ({ layers }),
  soft = `${hp(120)},${lp(6000)}`;
/** Звезда ложится в чашу: бумага принимает вес + сухой стук прессованного зерна. */
const TAPS = [2.13, 2.95, 3.81, 4.85, 5.71, 7.69, 6.87],
  GRAINS = [
    ['beansGlass', 1.35, 1.42],
    ['beansGlass', 6.66, 6.74],
    ['beansGlass', 13.82, 13.88],
    ['beansGlass', 1.55, 1.66],
    ['marbleFloor', 0.43, 0.55],
  ];
const starPut = Array.from({ length: 12 }, (_, i) => {
  const t = TAPS[i % TAPS.length],
    [f, a, b] = GRAINS[(i * 2 + (i >> 2)) % GRAINS.length];
  return mix(
    c('softSheet', t, t + 0.14, { af: `${hp(90)},${lp(4200)}`, k: 0.9 + ((i * 7) % 5) * 0.07, g: -1, fo: 0.08 }),
    c(f, a, b, { af: `${hp(500)},${lp(5200)}`, k: 0.62 + ((i * 3) % 7) * 0.05, g: -5 - (i % 3), at: 0.004, fo: 0.04 }),
  );
});
export const CRAFT = {
  kbps: 56,
  cells: {
    starPut,
    starTake: [
      mix(c('tissuePull', 3.66, 3.98, { af: soft, g: -4 }), c('beansGlass', 6.66, 6.74, { af: lp(5000), k: 0.8, g: -8, at: 0.05 })),
      mix(c('sheetRub', 0.14, 0.5, { af: soft, g: -4 }), c('beansGlass', 13.82, 13.88, { af: lp(5000), k: 0.75, g: -8, at: 0.08 })),
      mix(c('tissuePull', 3.66, 3.9, { af: soft, k: 1.15, g: -4 }), c('beansGlass', 1.35, 1.42, { af: lp(5000), k: 0.7, g: -8, at: 0.04 })),
    ],
    // щепоть порошка: сухой шорох о медь
    powder: [
      mix(c('saltPour', 2.08, 2.8, { af: `${hp(300)},${lp(7000)}`, k: 0.8 }), c('powderScoop', 3.5, 4.3, { g: -9, af: lp(3000) })),
      mix(c('saltPour', 3.0, 3.86, { af: `${hp(300)},${lp(7000)}`, k: 0.82 }), c('powderScoop', 4.4, 5.2, { g: -9, af: lp(3000) })),
      mix(
        c('sandfall', 0.75, 1.75, { af: `${hp(300)},${lp(7500)}`, k: 0.85, fo: 0.4 }),
        c('powderScoop', 10.4, 11.2, { g: -9, af: lp(3000) }),
      ),
      mix(c('saltPour', 11.82, 12.46, { af: `${hp(300)},${lp(7000)}`, k: 0.78 }), c('sandMetal', 0.58, 0.78, { g: -10, at: 0.02 })),
      c('sandfall', 1.9, 2.9, { af: `${hp(300)},${lp(6500)}`, k: 0.8, fi: 0.05, fo: 0.45 }),
    ],
    // мокрая кисть с клейстером встряхивается над тазом
    brush: [
      c('paintBrush2', 1.06, 1.78, { af: hp(180) }),
      c('paintBrush2', 2.0, 2.72, { af: hp(180) }),
      c('paintBrush2', 5.06, 5.62, { af: hp(180) }),
      c('paintNormal', 0.9, 1.6, { af: hp(150) }),
      c('paintBrush', 13.9, 14.54, { af: hp(180) }),
    ],
    starsPour: [
      mix(
        c('beansGlass', 29.14, 30.26, { af: `${hp(200)},${lp(5200)}`, k: 0.66, fo: 0.3 }),
        c('woodImpacts', 19.02, 19.14, { g: -8, af: lp(1800), at: 0.02 }),
      ),
      mix(
        c('beansGlass', 19.58, 21.08, { af: `${hp(200)},${lp(5200)}`, k: 0.7, fo: 0.3 }),
        c('woodImpacts', 20.49, 20.58, { g: -8, af: lp(1800), at: 0.06 }),
      ),
    ],
    traySelect: [
      mix(c('woodImpacts', 24.0, 24.1, { af: lp(3500), g: -2 }), c('shojiFan', 12.1, 12.34, { g: -10, af: lp(3000) })),
      mix(c('woodImpacts', 25.0, 25.1, { af: lp(3500), g: -2 }), c('shojiFan', 26.0, 26.22, { g: -10, af: lp(3000) })),
      mix(c('woodImpacts', 19.02, 19.14, { af: lp(3500), g: -2 }), c('shojiFan', 4.1, 4.3, { g: -10, af: lp(3000) })),
    ],
    // заряд на рисовой шелухе: сухой, лёгкий, шуршащий
    charge: [
      c('ricePour', 1.3, 2.9, { af: `${hp(500)},${lp(5000)}`, k: 0.86, fi: 0.08, fo: 0.4 }),
      c('ricePour', 14.0, 15.6, { af: `${hp(500)},${lp(5000)}`, k: 0.86, fi: 0.08, fo: 0.4 }),
      c('ricePour', 19.6, 21.2, { af: `${hp(500)},${lp(5000)}`, k: 0.9, fi: 0.08, fo: 0.4 }),
    ],
    // деревянная колотушка по бумажному шару: глухо, полно, звёзды чуть вздрагивают
    tap: [
      ['boxHit', 1.59, 1.74, 7.53, 7.6],
      ['boxHit', 1.13, 1.28, 6.11, 6.2],
      ['boxHit', 9.43, 9.58, 6.81, 6.9],
      ['boxHit', 9.81, 9.96, 5.77, 5.86],
      ['boxHit', 8.97, 9.1, 7.15, 7.24],
      ['boxHit', 7.19, 7.34, 6.45, 6.54],
    ].map(([f, a, b, m, n], i) =>
      mix(
        c(f, a, b, { k: 0.86 + (i % 3) * 0.05, af: lp(3000) }),
        c('woodMallet', m, n, { g: -9, af: lp(3500) }),
        c('beansGlass', 1.55, 1.66, { g: -17, k: 0.7, at: 0.03, af: lp(4000) }),
      ),
    ),
    close: [
      mix(
        c('tissuePull', 1.9, 2.72, { g: -6, af: soft }),
        c('boxHandle', 0.83, 1.08, { at: 0.62, k: 0.85, af: lp(2500) }),
        c('paperRub', 3.96, 4.36, { at: 0.8, g: -8, af: soft }),
      ),
      mix(
        c('tissuePull', 6.2, 7.0, { g: -6, af: soft }),
        c('boxHandle', 1.25, 1.6, { at: 0.6, k: 0.85, af: lp(2500) }),
        c('paperRub', 5.06, 5.36, { at: 0.8, g: -8, af: soft }),
      ),
    ],
    paste: [
      mix(c('sieveMix', 4.97, 5.34, { k: 0.85, af: lp(3000) }), c('paintNormal', 1.4, 1.62, { g: -6, at: 0.06 })),
      mix(c('sieveMix', 5.5, 6.1, { k: 0.85, af: lp(3000), fo: 0.2 }), c('paintNormal', 2.44, 2.66, { g: -6, at: 0.1 })),
      mix(c('sieveMix', 11.5, 12.1, { k: 0.85, af: lp(3000), fo: 0.2 }), c('paintNormal', 3.48, 3.74, { g: -6, at: 0.08 })),
    ],
    strip: [
      c('tissueRuffle', 0.42, 1.1, { af: soft }),
      c('tissuePull', 1.88, 2.6, { af: soft }),
      c('paperRub', 3.94, 4.38, { af: soft }),
      c('tissueRuffle', 4.3, 5.0, { af: soft }),
      c('tissuePull', 6.6, 7.2, { af: soft }),
    ],
    // ладонь разглаживает мокрую бумагу
    press: [
      c('paperRub', 0.02, 0.86, { af: `${hp(150)},${lp(3600)}`, fi: 0.06, fo: 0.25 }),
      c('paperRub', 6.2, 6.98, { af: `${hp(150)},${lp(3600)}`, fi: 0.06, fo: 0.25 }),
      c('paperRub', 5.64, 5.98, { af: `${hp(150)},${lp(3600)}`, fi: 0.04, fo: 0.15, k: 0.8 }),
      c('paperRub', 7.2, 8.08, { af: `${hp(150)},${lp(3600)}`, fi: 0.06, fo: 0.25, k: 0.9 }),
      c('shojiFan', 26.4, 27.2, { af: `${hp(150)},${lp(3000)}`, fi: 0.08, fo: 0.3 }),
    ],
    cord: [
      mix(c('ropeTight', 5.72, 6.8, { af: hp(150) }), c('ropeSnatch', 0.32, 0.62, { at: 0.8, g: -7, af: lp(4000) })),
      mix(c('ropeTight', 8.4, 9.5, { af: hp(150) }), c('ropeSnatch', 2.48, 2.8, { at: 0.85, g: -7, af: lp(4000) })),
      c('ropeTension', 3.82, 5.1, { af: `${hp(200)},${lp(5000)}` }),
    ],
    // мягкая кисть по бумаге васи
    brushWrite: [
      c('parchment', 1.84, 3.3, { af: `${hp(250)},${lp(5000)}`, fi: 0.05, fo: 0.3 }),
      c('parchment', 4.8, 6.5, { af: `${hp(250)},${lp(5000)}`, fi: 0.05, fo: 0.3 }),
      c('parchment', 8.7, 10.2, { af: `${hp(250)},${lp(5000)}`, fi: 0.05, fo: 0.3 }),
      c('paintBrush2', 3.48, 4.5, { af: `${hp(200)},${lp(5000)}`, fi: 0.04, fo: 0.2 }),
    ],
    shelfPut: [
      mix(c('boxTaps', 1.7, 1.95, { af: lp(900) }), c('tissueRuffle', 2.7, 3.2, { g: -9, af: soft })),
      mix(c('boxTaps', 0.88, 1.2, { af: lp(900) }), c('paperRub', 2.56, 2.8, { g: -9, af: soft, at: 0.03 })),
    ],
    letter: [
      mix(c('tissueRuffle', 4.3, 6.2, { af: soft }), c('paperTear2', 0.34, 0.6, { g: -16, af: lp(5000) })),
      mix(c('tissueRuffle', 0.42, 1.8, { af: soft }), c('paperRub', 4.62, 4.92, { at: 1.0, g: -6, af: soft })),
    ],
    // босиком по доскам и циновкам
    step: [
      [0.02, 0.18, 0],
      [4.3, 4.44, 0],
      [4.64, 4.8, 1],
      [4.96, 5.1, 0],
      [3.1, 3.24, 1],
    ].map(([a, b, w], i) =>
      mix(
        c('boxTaps', a, b, { k: 0.9 + i * 0.04, af: lp(420), g: 0 }),
        c('paperRub', 1.54 + i * 0.5, 1.72 + i * 0.5, { g: -13, af: lp(3000) }),
        ...(w ? [c('floorSqueak', 3 + i * 7, 3.5 + i * 7, { g: -14, af: soft, at: 0.05 })] : []),
      ),
    ),
    shoji: [
      c('shojiGlass', 0.1, 1.64, { af: hp(70) }),
      c('shojiGlass', 2.98, 4.44, { af: hp(70) }),
      c('slideDoorJ', 0.3, 1.72, { af: hp(70) }),
    ],
    lampOff: [mix(c('lampString', 1.0, 1.4, { af: hp(150) })), c('bulbSwitch', 0.0, 0.9, { af: hp(150) })],
    // крышка чугунка и вода, которая вот-вот закипит
    kettle: [mix(c('copperLid', 0.08, 1.0, { af: lp(3500), k: 0.8, g: -9, fo: 0.4 }), c('kettleBoil', 40, 42.6, { fi: 0.2, fo: 0.9 }))],
    match: [
      mix(c('match1', 0.62, 0.74), c('match1', 2.19, 3.5, { at: 0.24, fo: 0.6 })),
      c('match3', 0.0, 1.05, { fo: 0.4 }),
      c('match2', 0.05, 1.4, { fo: 0.5 }),
    ],
    fuse: [c('fuse3', 3.6, 5.8, { af: hp(300), fi: 0.03, fo: 0.8 }), c('fuse2', 1.0, 3.2, { af: hp(300), fi: 0.03, fo: 0.8 })],
    cat: [
      c('meow', 0.06, 1.42, { af: `${hp(200)},${lp(7000)}` }),
      c('meow2', 0.06, 1.1, { af: hp(200) }),
      c('catWhirr', 0.1, 0.8, { af: hp(150) }),
    ],
    purr: [c('purr2', 8.0, 10.6, { af: 'afftdn=nr=14:nf=-52,lowpass=f=2200', fi: 0.2, fo: 0.5 })],
    windChime: [
      c('furin', 0.12, 3.4, { fo: 1.2, k: 0.97 }),
      c('furin', 0.12, 3.4, { fo: 1.2, k: 1.06, g: -3 }),
      c('furin', 0.42, 3.4, { fo: 1.2, fi: 0.004, g: -5 }),
    ],
    bell: [c('bonsho', 0.3, 7.6, { fo: 3.4, af: hp(45) })],
    // интерфейс: деревянные косточки счётов, бумага
    click: [c('woodBlock', 1.23, 1.3, { af: lp(3200), k: 0.8, fo: 0.04 }), c('woodBlock', 1.91, 1.98, { af: lp(3200), k: 0.8, fo: 0.04 })],
    open: [c('shojiFan', 3.9, 4.5, { af: soft, k: 1.2, fi: 0.02, fo: 0.2 })],
    back: [c('shojiFan', 22.6, 23.1, { af: soft, k: 1.1, fi: 0.02, fo: 0.2 })],
    stamp: [
      mix(c('stampA', 0.5, 0.9, { af: lp(3500) }), c('softSheet', 3.81, 3.95, { g: -6 })),
      mix(c('stampB', 1.0, 1.44, { af: lp(4500) }), c('boxTaps', 4.3, 4.44, { g: -6, af: lp(500), at: 0.12 })),
    ],
    // ноты цитры и колокольчик собирает music.mjs --stings
    layerDone: [{ ready: 'layerDone', d: 2.2 }],
    good: [{ ready: 'good', d: 2.6 }],
    done: [{ ready: 'done', d: 5 }],
  },
};
/** Живые звуки мест и публика. Всё это на улице: лёгкий отзвук и мягкий верх. */
const out = `${hp(110)},${lp(6500)}`,
  crowd = (f, a, b, o = {}) => c(f, a, b, { af: `${hp(160)},${lp(5200)}`, fi: 0.05, fo: 0.45, win: 0.4, rev: [1.4, 0.35, 2200], ...o }),
  /** Два стука гэта: «каран-корон». */
  geta = (a, b, gap, k) =>
    mix(
      c('clogs', a[0], a[1], { af: `${hp(200)},${lp(6000)}`, k: 1.12 * k, fo: 0.1 }),
      c('clogs', b[0], b[1], { af: `${hp(200)},${lp(6000)}`, k: 0.94 * k, fo: 0.1, at: gap, g: -2 }),
    ),
  shout = (n, a, b) => ({
    f: `voice/${n}.wav`,
    a,
    b,
    af: `${hp(220)},${lp(5000)}`,
    trim: true,
    fi: 0.01,
    fo: 0.35,
    win: 0.3,
    rev: [2.2, 0.5, 1800],
  });
export const PLACE = {
  kbps: 56,
  cells: {
    crowdOoh: [
      crowd('oohs', 0.1, 1.7),
      crowd('oohs', 6.0, 7.7),
      crowd('oohs', 14.1, 16.8),
      crowd('crowdAah', 1.1, 4.0),
      crowd('oohSmall', 0.2, 2.4),
      crowd('oohAah', 0.14, 2.3),
    ],
    crowdCheer: [
      crowd('smallCrowd', 0.26, 3.9, { fo: 1 }),
      crowd('applFest', 10, 13.6, { fi: 0.3, fo: 1.2 }),
      crowd('crowdHappy', 14.3, 18.2, { fi: 0.2, fo: 1.2 }),
    ],
    applause: [crowd('appl25', 1, 6.4, { fi: 0.4, fo: 2 }), crowd('applOut', 3, 8, { fi: 0.4, fo: 2 })],
    tamaya: [
      shout('tamaya_old_0', 0.1, 2.45),
      shout('kagiya_old_1', 0, 3),
      shout('tamaya_man_0', 0.05, 2.25),
      shout('kagiya_man_0', 0, 2.35),
      shout('tamaya_woman_0', 0, 2.3),
      shout('tamaya_boy_1', 0, 2.9),
    ],
    geta: [
      geta([5.86, 6.06], [6.92, 7.12], 0.44, 1),
      geta([10.0, 10.2], [6.26, 6.46], 0.5, 0.95),
      geta([10.7, 10.9], [5.86, 6.06], 0.4, 1.06),
      geta([6.92, 7.12], [10.0, 10.2], 0.56, 0.9),
      geta([19.2, 19.4], [10.7, 10.9], 0.47, 1),
    ],
    plank: [
      [1.62, 2.1],
      [2.6, 2.8],
      [3.3, 3.58],
      [6.66, 6.9],
      [8.0, 8.24],
      [9.14, 9.32],
    ].map(([a, b]) => c('bridgeOne', a, b, { af: `${hp(80)},${lp(4500)}`, fo: 0.1 })),
    chatter: [
      crowd('kiyomizu', 19.1, 20.5, { fi: 0.1 }),
      crowd('kiyomizu', 10.4, 12.0, { fi: 0.1 }),
      crowd('gateWalk', 15.9, 17.4, { fi: 0.15 }),
      crowd('kiyomizu', 25.6, 27.0, { fi: 0.15 }),
      crowd('oohs', 18.18, 19.9, { g: -2 }),
    ],
    cup: [
      c('cupDown', 1.93, 2.3, { af: `${hp(200)},${lp(6500)}`, fo: 0.15 }),
      c('teaCups', 6.85, 7.1, { af: `${hp(200)},${lp(6500)}`, fo: 0.12 }),
      c('teaCups', 3.93, 4.3, { af: `${hp(200)},${lp(6500)}`, fo: 0.15 }),
      c('teaCups', 11.87, 12.2, { af: `${hp(200)},${lp(6500)}`, fo: 0.15 }),
      c('cupClank', 0.28, 0.74, { af: `${hp(200)},${lp(6500)}`, fo: 0.2, g: -3 }),
    ],
    hull: [
      c('rowInside', 2.55, 3.4, { af: `${hp(60)},${lp(2500)}`, fo: 0.4 }),
      c('rowInside', 4.58, 5.3, { af: `${hp(60)},${lp(2500)}`, fo: 0.4 }),
      c('rowInside', 9.4, 10.7, { af: `${hp(60)},${lp(2500)}`, fo: 0.5 }),
      c('woodBoat', 8.44, 9.1, { af: `${hp(60)},${lp(2500)}`, fo: 0.4 }),
    ],
    creak: [
      c('floorSqueak', 3.0, 4.0, { af: `${hp(150)},${lp(3500)}`, fi: 0.05, fo: 0.4 }),
      c('floorSqueak', 24.4, 25.4, { af: `${hp(150)},${lp(3500)}`, fi: 0.05, fo: 0.4 }),
      c('creak1', 0.3, 1.6, { af: `${hp(150)},${lp(3500)}`, fi: 0.05, fo: 0.4 }),
    ],
    plop: [
      c('splash', 0.03, 0.9, { af: `${hp(150)},${lp(2600)}`, k: 0.8, fo: 0.5, rev: [1.6, 0.3, 1600] }),
      c('spill', 0.1, 0.86, { af: `${hp(150)},${lp(2600)}`, k: 0.75, fo: 0.4, rev: [1.6, 0.3, 1600] }),
    ],
    dog: [
      c('distantDog', 0.86, 3.5, { af: out, fo: 0.3, rev: [2, 0.5, 1500] }),
      c('distantDog', 4.8, 7.1, { af: out, fo: 0.3, rev: [2, 0.5, 1500] }),
    ],
    swallow: [
      c('swallows', 0.6, 1.8, { af: hp(1700), fi: 0.1, fo: 0.4 }),
      c('swallows', 4.0, 5.4, { af: hp(1700), fi: 0.1, fo: 0.4 }),
      c('swifts', 10.1, 12.2, { af: hp(2200), fi: 0.2, fo: 0.5 }),
      c('sparrow', 6.2, 7.6, { af: hp(1700), fi: 0.05, fo: 0.4 }),
    ],
    // сверчок-колокольчик судзумуси у самой тропинки
    suzumushi: [
      c('kashiwa', 121, 124.2, { af: `${hp(2300)},${lp(8000)}`, fi: 0.5, fo: 1.2 }),
      c('kashiwa', 143, 146, { af: `${hp(2300)},${lp(8000)}`, fi: 0.5, fo: 1.2 }),
    ],
  },
};
