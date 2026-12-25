"""Подмножество Yuji Syuku (OFL 1.1) для надписей: python tools/textures/font.py
Пакет @fontsource нарезан на сотню кусков по диапазонам; берём нужные знаки из каждого и сливаем в один woff2.
Знаки: glyphs.txt + всё японское, что встречается в src/**/*.ts, + вся кана, цифры, латиница и запас частых иероглифов (вывески, даты, ремесло)."""
import glob
import io
import os
import sys
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

sys.stdout.reconfigure(encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
SRC = os.path.join(ROOT, 'node_modules', '@fontsource', 'yuji-syuku', 'files')
OUT = os.path.join(ROOT, 'assets', 'fonts', 'brush.woff2')
EXTRA = (
    '上下左右東西南北前後内外大小高低長短新古本末天地山川海空雨風雪雷波泉池森林竹松桜梅桃柳葉草米豆麦茶酒塩味噌醤油魚金魚貝鳥猫犬馬牛虎鶴亀'
    '春秋冬朝昼夕今明年時分秒週百千万円銭半第号番丁目町村市区県橋駅道寺神社堂館店舗商売買品物入出口開閉営業休止立禁注意危険安全'
    '人男女子父母兄弟姉妹友主客様殿先生師匠職工場仕事作造製手足目耳心力気元魂命縁福禄吉祥宝玉石土木水火光影音声歌舞踊太鼓三味線'
    '赤白黒色焼飴綿菓子面氷苺団扇浴衣帯下駄傘提灯行列縁日花見月見納涼涼風流祝賀御礼感謝献灯協賛実行委員会打揚筒薬玉貼紙糊和半紙'
    '注文書状拝啓敬具様江戸両国隅田川開夢恋愛笑楽喜和平静寂永遠幸多好美青空銀紅蓮星雲霞露虹蛍蝉鈴虫金具鉄銅米屋酒屋湯銭湯質蔵丸印')
KANA = ''.join(chr(c) for c in [*range(0x3041, 0x3097), *range(0x30A1, 0x30FB)]) + 'ー々〇、。・「」『』〜！？（）　'
CODE = ''.join(open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(ROOT, 'src', '**', '*.ts'), recursive=True))
CODE = ''.join(c for c in CODE if 0x3000 <= ord(c) < 0xA000 or 0xFF00 <= ord(c) < 0xFFF0)
want = set(CODE + open(os.path.join(HERE, 'glyphs.txt'), encoding='utf-8').read() + EXTRA + KANA) | {chr(c) for c in range(32, 127)}
want = {ord(c) for c in want if c >= ' '}
parts, left = [], set(want)
for f in sorted(glob.glob(os.path.join(SRC, '*.woff2'))):
    t = TTFont(f)
    hit = left & set(t.getBestCmap())
    if not hit:
        continue
    left -= hit
    o = subset.Options()
    o.layout_features = []
    o.hinting = False
    o.name_IDs = [0, 1, 2, 13, 14]
    o.notdef_outline = True
    o.drop_tables += ['vhea', 'vmtx', 'VORG', 'BASE', 'GSUB', 'GPOS', 'GDEF', 'gasp', 'STAT', 'meta']
    s = subset.Subsetter(o)
    s.populate(unicodes=hit)
    s.subset(t)
    t.flavor = None
    b = io.BytesIO()
    t.save(b)
    b.seek(0)
    parts.append(b)
print(len(parts), 'кусков; нет в шрифте:', ''.join(map(chr, sorted(left))) or '—')
font = Merger().merge(parts)
for t in font['cmap'].tables:  # волна U+301C есть в шрифте только под двойником U+FF5E
    if t.isUnicode() and 0xFF5E in t.cmap:
        t.cmap[0x301C] = t.cmap[0xFF5E]
font.flavor = 'woff2'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
font.save(OUT)
print(len(font.getBestCmap()), 'знаков', os.path.getsize(OUT) // 1024, 'КБ')
