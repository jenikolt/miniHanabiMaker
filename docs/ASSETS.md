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
<!-- звук: конец -->
