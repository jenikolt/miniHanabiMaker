<!-- текстуры: начало -->
# Текстуры
Все файлы — `assets/textures/*.webp`. Исходники: `python tools/textures/fetch.py <папка>`, сборка: `python tools/textures/gen.py <папка> [имена функций]`, шрифт: `python tools/textures/font.py`.

## Снимки, Poly Haven
Лицензия [CC0](https://polyhaven.com/license). Уменьшены, выровнены по яркости, перекрашены.

| Файлы | Источник | Лицензия |
|---|---|---|
| `planks`, `planks_n` | https://polyhaven.com/a/hinoki_planks | CC0 |
| `bark`, `bark_n` | https://polyhaven.com/a/japanese_cedar_bark | CC0 |
| `tatami`, `tatami_n` | https://polyhaven.com/a/tatami_mat_borderless | CC0 |
| `stonewall`, `stonewall_n` | https://polyhaven.com/a/japanese_stone_wall | CC0 |
| `paving`, `paving_n` | https://polyhaven.com/a/stone_pavers | CC0 |
| `ground`, `ground_n` | https://polyhaven.com/a/brown_mud_dry | CC0 |
| `gravel` | https://polyhaven.com/a/gravel_floor_02 | CC0 |
| `grass` | https://polyhaven.com/a/leafy_grass | CC0 |
| `plaster` | https://polyhaven.com/a/clay_plaster | CC0 |
| `thatch` | https://polyhaven.com/a/reed_roof_03 | CC0 |
| `cloth`, `cloth_n` | https://polyhaven.com/a/rough_linen | CC0 |

## Созданы скриптом
`wood`, `fur`, `kawara`, `paper`, `news`, `rope`, `yukata_a…d`, `noise`, `water_n`, `hammer_n`, нормали к ним и к `plaster`.

## Шрифт
| Файл | Источник | Автор | Лицензия |
|---|---|---|---|
| `fonts/brush.woff2` | [Yuji Syuku](https://github.com/Kinutafontfactory/Yuji), все знаки из `glyphs.txt` и кода; проверка — `tools/textures/check_glyphs.py` | The Yuji Project Authors | [SIL OFL 1.1](https://openfontlicense.org) |

## Сгенерированы моделью
Агент `omp`, модель `openai-codex/gpt-6.3-astra`, встроенная генерация изображений. **Счёт: 2 из 6 разрешённых**, неудачных нет.

| Файл | Что | Где повесить |
|---|---|---|
| `poster` | афиша праздника на реке в духе укиё-э; заголовок «川の花火大会» дописан шрифтом игры | мастерская, улица |
| `scroll` | свиток тушью: мост, лодки, один залп | стена мастерской |

Упаковка: `python tools/textures/prints.py <папка с PNG>`. Реальных художников, людей и брендов нет. Пропорция обеих 2:3.

## Соглашения о развёртке
1 единица UV = 1 метр. У дерева (`cedar`, `cypress`, `beam`, `plank`, `hullWood`) волокно идёт вдоль U; у черепицы скат идёт вдоль V, низ ската — меньшие V; соломенная обвязка `rope` — шнур вдоль V.
<!-- текстуры: конец -->

<!-- звук: начало -->
# Звук
Все файлы — `assets/audio/*.mp3`, моно. Записи, а не синтез. Лицензия каждой записи Freesound проверена на её странице при скачивании: все CC0, подпись не обязательна, но авторы названы.

## Музыка, ноты и голоса
| Файлы | Что | Источник | Автор | Лицензия |
|---|---|---|---|---|
| `day`, `show`, `craft` (мотивы) | ноты цитры даньчань, барабанов, колокольчиков, агого | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios и участники | CC0 1.0 |
| `place` (выкрики «тама-я», «каги-я») | синтез речи, голоса придуманы по описанию | [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | Qwen | Apache 2.0 |

Партии `day` и `show` собраны для игры скриптом `music.mjs`: день — живая импровизация сякухати, фразы переставлены, ответы цитры сочинены в ладу мияко-буси; финал сочинён по сетке `src/audio/show-map.ts`. Флейта финала — та же сякухати, прочитанная быстрее. `evening` — кусок записи праздничного оркестра по кругу.

Чистый синтез: звон тишины на барже (`ring`), отзвук комнаты (считается в игре).

## Записи Freesound
Изменения у всех: вырезаны куски, частотная правка, выровнена громкость, часть сложена слоями. Точные места — `tools/audio/{sets,fire,loops,music,notes}.mjs`.

| Файлы | Название | Freesound | Автор | Лицензия |
|---|---|---|---|---|
| `place` | Crowd.Yay.Applause.25ppl.Long.wav | [139973](https://freesound.org/s/139973/) | jessepash | CC0 1.0 |
| `place` | applause cheer medium crowd ext close outdoor festival performance.flac | [629852](https://freesound.org/s/629852/) | kyles | CC0 1.0 |
| `place` | applause cheer ext medium crowd enthusiastic whistling for outdoor show nice if take out close claps.flac | [455659](https://freesound.org/s/455659/) | kyles | CC0 1.0 |
| `craft` | Dry Beans In Glass Bowl | [269347](https://freesound.org/s/269347/) | PhilllChabbb | CC0 1.0 |
| `panFast` | Dry Beans In Plastic Bowl | [269348](https://freesound.org/s/269348/) | PhilllChabbb | CC0 1.0 |
| `lap` | water lake waves light gentle lap at boats on beach.flac | [637945](https://freesound.org/s/637945/) | kyles | CC0 1.0 |
| `craft`, `show` | Montbell (Bonshō) von Japan | [397352](https://freesound.org/s/397352/) | Vurca | CC0 1.0 |
| `pan` | Bowl & Marble_1.wav | [585114](https://freesound.org/s/585114/) | nome_diva | CC0 1.0 |
| `craft` | cardboard box drop, hit, handling | [327992](https://freesound.org/s/327992/) | MadMaxSFX | CC0 1.0 |
| `craft` | foley_Cardboard Box Hit.wav | [465450](https://freesound.org/s/465450/) | ittou | CC0 1.0 |
| `craft` | hit-tap-strike-cardboard-box-13-times.wav | [364932](https://freesound.org/s/364932/) | newagesoup | CC0 1.0 |
| `place` | Footsteps over Wooden Bridge (WAV) | [253090](https://freesound.org/s/253090/) | OBXJohn | CC0 1.0 |
| `craft` | light bulb string pull switch.flac | [637662](https://freesound.org/s/637662/) | kyles | CC0 1.0 |
| `craft` | catwhirr.wav | [415107](https://freesound.org/s/415107/) | steffcaffrey | CC0 1.0 |
| `clock` | TicTac of a wall clock  | [170445](https://freesound.org/s/170445/) | felix.blume | CC0 1.0 |
| `craft` | Clogs.m4a | [649131](https://freesound.org/s/649131/) | Linik53 | CC0 1.0 |
| `craft` | Copper teapot lid | [382978](https://freesound.org/s/382978/) | idabrandao | CC0 1.0 |
| `place` | Creaking Floorboards 10 | [802582](https://freesound.org/s/802582/) | qubodup | CC0 1.0 |
| `crickets` | crickets.wav | [210540](https://freesound.org/s/210540/) | Sclolex | CC0 1.0 |
| `place` | Crowd aah.wav | [324896](https://freesound.org/s/324896/) | deleted_user_2104797 | CC0 1.0 |
| `place` | S11-28 Outdoor crowd reactions; cheering; very happy.wav | [675102](https://freesound.org/s/675102/) | craigsmith | CC0 1.0 |
| `place` | Tea Cup Clank.wav | [389432](https://freesound.org/s/389432/) | RossBell | CC0 1.0 |
| `place` | Tea cup set down 2.mp3 | [460241](https://freesound.org/s/460241/) | TheHiraHira | CC0 1.0 |
| `place` | distant_dog.wav | [54545](https://freesound.org/s/54545/) | Heigh-hoo | CC0 1.0 |
| `show`, `evening` | Tokyo - Festival Drums and Flute. | [315888](https://freesound.org/s/315888/) | manuke | CC0 1.0 |
| `crowd` | outdoor community festival crowd ext medium meal time active walla german and english voices eating spoons hit metal bowls3 calm murmur.wav | [405308](https://freesound.org/s/405308/) | kyles | CC0 1.0 |
| `craft`, `place`, `pan` | Squeaky Wooden Floor | [541322](https://freesound.org/s/541322/) | DBlover | CC0 1.0 |
| `frogs` | FrogsAndCrickets_ExcerptB_JMA_24Bit_48k.wav | [32655](https://freesound.org/s/32655/) | greysound | CC0 1.0 |
| `craft` | Furin japanese wind chime.wav | [501168](https://freesound.org/s/501168/) | ayustat2001 | CC0 1.0 |
| `craft`, `fire` | sparkler_fuse_nm.wav | [316682](https://freesound.org/s/316682/) | Alex_hears_things | CC0 1.0 |
| `craft`, `fuseLoop` | 11_Fuze.wav | [499031](https://freesound.org/s/499031/) | 16FThumaF | CC0 1.0 |
| `fire` | Fireworks (Distance Ambience) | [789562](https://freesound.org/s/789562/) | Eightmate | CC0 1.0 |
| `fire` | it_has_just_begun.aif | [21412](https://freesound.org/s/21412/) | Heigh-hoo | CC0 1.0 |
| `fire` | blow.aif | [21410](https://freesound.org/s/21410/) | Heigh-hoo | CC0 1.0 |
| `fire` | Firework Candle | [174493](https://freesound.org/s/174493/) | unfa | CC0 1.0 |
| `fire` | Fireworks with a huge echo | [457775](https://freesound.org/s/457775/) | mRGeaR123 | CC0 1.0 |
| `fire` | Japanese fireworks (Hanabi) ( Festival Circle of Light 2018, Moscow) | [556083](https://freesound.org/s/556083/) | Walking.With.Microphones | CC0 1.0 |
| `fire` | Fireworks overhead | [209320](https://freesound.org/s/209320/) | jm | CC0 1.0 |
| `fire` | Shells1.mp3 | [14742](https://freesound.org/s/14742/) | Mr Sensible | CC0 1.0 |
| `fire` | Firework Water Tower Echo | [169014](https://freesound.org/s/169014/) | timsc | CC0 1.0 |
| `fire` | fireworks whistle.WAV | [456316](https://freesound.org/s/456316/) | cupido-1 | CC0 1.0 |
| `fire` | Whistling Firework | [555998](https://freesound.org/s/555998/) | magnuswaker | CC0 1.0 |
| `fire` | Firework Whistlers | [588199](https://freesound.org/s/588199/) | el_boss | CC0 1.0 |
| `place`, `crowd` | 1_walking_for_the_gate.wav | [25522](https://freesound.org/s/25522/) | Heigh-hoo | CC0 1.0 |
| `fire` | Glass Windows Shaking.aif | [104347](https://freesound.org/s/104347/) | RutgerMuller | CC0 1.0 |
| `cicada` | AkasakaHieJinjaCicadas_4mics.wav | [79086](https://freesound.org/s/79086/) | markystar | CC0 1.0 |
| `place`, `crickets` | Japan_Kashiwa_Insects_Far_and_Upclose.wav | [365257](https://freesound.org/s/365257/) | RutgerMuller | CC0 1.0 |
| `craft` | kettle boiling.wav | [239005](https://freesound.org/s/239005/) | squashy555 | CC0 1.0 |
| `place`, `crowd` | kiyomizu.aif | [13650](https://freesound.org/s/13650/) | Heigh-hoo | CC0 1.0 |
| `craft` | Light pull string.wav | [271467](https://freesound.org/s/271467/) | bdunis4 | CC0 1.0 |
| `craft` | Marbles_Bouncing on wooden floor 1.wav | [628994](https://freesound.org/s/628994/) | KaleidacousticsAudio | CC0 1.0 |
| `fire` | Maroon.wav | [172983](https://freesound.org/s/172983/) | dwareing | CC0 1.0 |
| `craft` | Match - Strike and Light 02.wav | [248236](https://freesound.org/s/248236/) | JarredGibb | CC0 1.0 |
| `craft` | Match strike | [524306](https://freesound.org/s/524306/) | Bertsz | CC0 1.0 |
| `craft` | Match strike 03 | [423811](https://freesound.org/s/423811/) | scalywhale | CC0 1.0 |
| `craft` | cat meow short | [412017](https://freesound.org/s/412017/) | skymary | CC0 1.0 |
| `craft` | Cat meow | [362652](https://freesound.org/s/362652/) | TRNGLE | CC0 1.0 |
| `place` | Group Ooh Aah | [870652](https://freesound.org/s/870652/) | CHallSmith | CC0 1.0 |
| `place` | Group Ooh 1 | [870650](https://freesound.org/s/870650/) | CHallSmith | CC0 1.0 |
| `place` | Crowd Ooohs and Ahhhs in Excitement | [264499](https://freesound.org/s/264499/) | noah0189 | CC0 1.0 |
| `craft` | Paint brush.wav | [332572](https://freesound.org/s/332572/) | The_Sound_Side | CC0 1.0 |
| `craft` | Paint Brush 2 | [487809](https://freesound.org/s/487809/) | BenDrain | CC0 1.0 |
| `craft` | normal paint strokes_1-2.aif | [86113](https://freesound.org/s/86113/) | acrober | CC0 1.0 |
| `craft` | Packaging Paper Rub Sliding Between Hands.wav | [140463](https://freesound.org/s/140463/) | afleetingspeck | CC0 1.0 |
| `craft` | Paper Tear.wav | [366909](https://freesound.org/s/366909/) | Marissrar | CC0 1.0 |
| `craft` | Parchment - Draw & paint | [753281](https://freesound.org/s/753281/) | Vrymaa | CC0 1.0 |
| `craft` | Scooping Powder | [447995](https://freesound.org/s/447995/) | jamieorpen | CC0 1.0 |
| `craft`, `purrLoop` | Cat purring | [130968](https://freesound.org/s/130968/) | cubilon | CC0 1.0 |
| `craft` | Rice Pour | [199930](https://freesound.org/s/199930/) | thedapperdan | CC0 1.0 |
| `fire` | tiny_rocket.wav | [140726](https://freesound.org/s/140726/) | j1987 | CC0 1.0 |
| `fire` | rocket-whistle.wav | [186933](https://freesound.org/s/186933/) | ReadeOnly | CC0 1.0 |
| `fire` | whistlingrocket_3.wav | [140725](https://freesound.org/s/140725/) | j1987 | CC0 1.0 |
| `craft` | Rope - Quick snatch | [802697](https://freesound.org/s/802697/) | Vrymaa | CC0 1.0 |
| `craft` | Rope under tension.WAV | [547862](https://freesound.org/s/547862/) | gear_clinkz | CC0 1.0 |
| `craft` | Rope Tightening.wav | [596513](https://freesound.org/s/596513/) | EugeneEverett | CC0 1.0 |
| `place` | rowing boat from inside.wav | [588307](https://freesound.org/s/588307/) | Fenodyrie | CC0 1.0 |
| `craft` | Salt pour.wav | [137259](https://freesound.org/s/137259/) | xenognosis | CC0 1.0 |
| `craft` | sand pour on metal FF666.aif | [199362](https://freesound.org/s/199362/) | martinimeniscus | CC0 1.0 |
| `craft` | sandfall5.wav | [326304](https://freesound.org/s/326304/) | Wagna | CC0 1.0 |
| `show` | Skakuhachi -12 Samples.wav | [159550](https://freesound.org/s/159550/) | --DeletedUser-- | CC0 1.0 |
| `show`, `day` | Shakuhachi flute play | [486487](https://freesound.org/s/486487/) | gonzooka | CC0 1.0 |
| `craft` | Sheet Rub | [446609](https://freesound.org/s/446609/) | Nicolas4677 | CC0 1.0 |
| `craft` | Japanese Fan or Sliding door - Open Close | [785128](https://freesound.org/s/785128/) | Vrymaa | CC0 1.0 |
| `craft` | Japanese Wooden Sliding Door with Frosted Glass - Opening and Closing | [874658](https://freesound.org/s/874658/) | KoimeMatsuchiya | CC0 1.0 |
| `craft` | mixing.mp3 | [671469](https://freesound.org/s/671469/) | artur_mb | CC0 1.0 |
| `birds` | silence.aif | [22098](https://freesound.org/s/22098/) | Heigh-hoo | CC0 1.0 |
| `sizzle` | Frying Pan Sizzle | [353124](https://freesound.org/s/353124/) | BenjaminNelan | CC0 1.0 |
| `craft` | Sliding door opening and closing.wav | [452755](https://freesound.org/s/452755/) | musicandsoundyay | CC0 1.0 |
| `place` | smallcrowd.wav | [32260](https://freesound.org/s/32260/) | moxobna | CC0 1.0 |
| `river` | small river | [510829](https://freesound.org/s/510829/) | cbmontes | CC0 1.0 |
| `craft` | Impact and friction on a soft sheet | [196985](https://freesound.org/s/196985/) | LPA134 | CC0 1.0 |
| `place`, `birds` | House sparrow.wav | [404663](https://freesound.org/s/404663/) | straget | CC0 1.0 |
| `place` | Small Water Spill | [319418](https://freesound.org/s/319418/) | Braleven | CC0 1.0 |
| `place` | water splash- small | [390005](https://freesound.org/s/390005/) | morganveilleux | CC0 1.0 |
| `craft` | traditional stamp.wav | [470710](https://freesound.org/s/470710/) | I.fekry | CC0 1.0 |
| `craft` | es-stamp.wav | [448474](https://freesound.org/s/448474/) | eddies2000 | CC0 1.0 |
| `place` | Swallows.mp3 | [435054](https://freesound.org/s/435054/) | JazzyBay | CC0 1.0 |
| `place`, `birds` | City hirondelles | [859737](https://freesound.org/s/859737/) | pauliepaulpaul | CC0 1.0 |
| `place` | Old tea cups and spoon | [608918](https://freesound.org/s/608918/) | innostunuts | CC0 1.0 |
| `fire` | tinymortar.wav | [140727](https://freesound.org/s/140727/) | j1987 | CC0 1.0 |
| `craft` | Tissue Pull | [320153](https://freesound.org/s/320153/) | OwlStorm | CC0 1.0 |
| `craft` | Ruffling Tissue Paper | [151730](https://freesound.org/s/151730/) | Eakoontz | CC0 1.0 |
| `grass` | GRASS IN THE WIND.wav | [135870](https://freesound.org/s/135870/) | ciccarelli | CC0 1.0 |
| `fire` | 120807 Wind, window rattles, little gusts, distant siren, Aarhus.wav | [616614](https://freesound.org/s/616614/) | TRP | CC0 1.0 |
| `craft` | Small wood Block.wav | [530437](https://freesound.org/s/530437/) | Noted451 | CC0 1.0 |
| `place` | R23-36-Water Against Wooden Boat.wav | [480838](https://freesound.org/s/480838/) | craigsmith | CC0 1.0 |
| `craft`, `pan` | Wooden Impacts.aiff | [676730](https://freesound.org/s/676730/) | obbus | CC0 1.0 |
| `craft` | Wooden mallet | [535629](https://freesound.org/s/535629/) | leo153 | CC0 1.0 |
| `fire` | FX SaSc Wood Window Door Rattle Small Impact Hit Wind Close 01.wav | [583057](https://freesound.org/s/583057/) | Profispiesser | CC0 1.0 |

## Сборка звука
`node tools/audio/fetch.mjs` — скачать исходники в `qa/tmp/audio`; `shout.py` — выкрики (нужны модель и окружение Python с `qwen-tts`); `music.mjs --stings` → `sfx.mjs` → `music.mjs`. Проверка сведения без колонок: `node tools/audio/rig.mjs views`. Нужен ffmpeg.
<!-- звук: конец -->
