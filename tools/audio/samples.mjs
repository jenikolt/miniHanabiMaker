// Ноты инструментов для собственных партий (music.mjs). VCSL — Versilian Community Sample Library, CC0: https://github.com/sgossner/VCSL
const DT = 'Chordophones/Zithers/Dan Tranh/',
  T = 'Idiophones/Struck Idiophones/',
  M = 'Membranophones/Struck Membranophones/';
/** Цитра с подвижными кобылками, ближайшая родственница кото. MIDI → имя ноты (в библиотеке C4 = 60). */
export const ZITHER = {
  47: 'B2',
  49: 'C#3',
  51: 'D#3',
  54: 'F#3',
  56: 'G#3',
  59: 'B3',
  61: 'C#4',
  63: 'D#4',
  66: 'F#4',
  68: 'G#4',
  71: 'B4',
};
export const LAYERS = ['mf', 'f', 'ff'];
export const NOTES = [
  ...Object.values(ZITHER)
    .concat(['B1', 'C#2', 'D#2', 'F#2', 'G#2'])
    .flatMap(n => [
      `${DT}Normal/${n}_mf_1.wav`,
      `${DT}Normal/${n}_f_1.wav`,
      `${DT}Vibrato/${n}_vib_mf_1.wav`,
      `${DT}Tremolo/${n}_Trem_1.wav`,
    ])
    .map(p => p.replace('Normal/B2_mf_1', 'Normal/b2_mf_1')),
  ...['Gliss_Dwn_Slw_mf_2', 'Gliss_Up_Slw_mf_1', 'Gliss_Dwn_Med_mf_1'].map(n => `${DT}Gliss/${n}.wav`),
  ...['hit_f', 'hit_ff', 'hit_mf1', 'hit_mf2', 'hit_mp1', 'hit_mp2', 'hit_pp1', 'roll_fast_mf', 'roll_ff', 'cresc_med'].map(
    n => `${M}Bass Drum 2/bassdrum_${n}.wav`,
  ),
  ...['v2_rr1', 'v3_rr1', 'v5_rr1', 'v5_rr2', 'v7_rr1', 'v7_rr2'].map(n => `${M}Bass Drum 1/BDrumNew_hit_${n}_Sum.wav`),
  ...['v2_rr1', 'v2_rr2', 'v3_rr1', 'v3_rr2', 'v4_rr1', 'v4_rr2'].map(n => `${M}Tom 1/Stick/TomH_HitS_${n}_Mid.wav`),
  ...['HB_1', 'HB_2', 'HB_3'].map(n => `${T}Hand Bells, Nepalese/${n}.wav`),
  ...['agogoBell3_f_1', 'agogoBell3_f_2', 'agogoBell2_mf_1', 'agogoBell2_mp_1', 'agogoBell2_mp_2'].map(
    n => `${T}Agogo Bells/Legacy/${n}.wav`,
  ),
  ...['wood_click_f_rr1', 'wood_click_ff', 'wood_click_mp'].map(n => `${T}Woodblock/${n}.wav`),
  ...['claves_ff', 'claves_mf'].map(n => `${T}Claves/Legacy/${n}.wav`),
  `${T}Finger Cymbals/Fing_Cymb.wav`,
];
