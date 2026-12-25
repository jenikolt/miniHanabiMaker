"""Скачать исходники Poly Haven (CC0): python tools/textures/fetch.py <папка> [имена]. Кладёт <имя>.{Diffuse,nor_gl,Rough}.jpg 1K."""
import json
import os
import sys
import urllib.request

NAMES = ['japanese_cedar_planks', 'hinoki_planks', 'japanese_wooden_wall', 'dark_wooden_planks', 'tatami_mat_borderless', 'japanese_stone_wall',
         'japanese_cedar_bark', 'reed_roof_03', 'stone_pavers', 'gravel_floor_02', 'brown_mud_dry', 'leafy_grass', 'forest_leaves_03',
         'clay_plaster', 'rough_linen', 'grey_roof_tiles_02', 'bamboo_wall', 'mossy_rock']


def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'asset-fetch'}), timeout=60).read()


out = sys.argv[1]
os.makedirs(out, exist_ok=True)
for n in sys.argv[2:] or NAMES:
    try:
        f = json.loads(get(f'https://api.polyhaven.com/files/{n}'))
        for k in ('Diffuse', 'nor_gl', 'Rough'):
            p = os.path.join(out, f'{n}.{k}.jpg')
            if k in f and not os.path.exists(p):
                open(p, 'wb').write(get(f[k]['1k']['jpg']['url']))
        print(n, 'ok', flush=True)
    except Exception as e:
        print(n, e, flush=True)
