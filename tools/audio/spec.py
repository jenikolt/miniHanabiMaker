# Спектрограммы с логарифмической шкалой: python spec.py <итог.png> <файл[@от-до]> …   Метки слева — 100 Гц, 1 кГц, 10 кГц.
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

W, H, SR = 1300, 210, 32000


def load(a):
    f, _, r = a.partition("@")
    t = ['-ss', r.split('-')[0], '-to', r.split('-')[1]] if r else []
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', *t, '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(b, np.float32)


rows = []
for a in sys.argv[2:]:
    x = load(a)
    n, hop = 4096, max(1, (len(x) - 4096) // W)
    w = np.hanning(n)
    fr = np.geomspace(30, 15000, H)
    im = np.zeros((H, W))
    for i in range(W):
        s = x[i * hop : i * hop + n]
        if len(s) < n:
            break
        m = np.abs(np.fft.rfft(s * w)) / (n / 4)
        k = np.clip((fr / SR * n).astype(int), 0, n // 2 - 1)
        im[:, i] = 20 * np.log10(np.maximum(m[k], m[k + 1]) + 1e-6)
    v = np.clip((im + 95) / 80, 0, 1)[::-1]
    rgb = np.stack([np.clip(v * 2.2, 0, 1), np.clip(v * 2 - 0.7, 0, 1), np.clip(0.35 * np.sin(v * 3.1) + np.clip(v * 4 - 3, 0, 1), 0, 1)], -1)
    p = Image.fromarray((rgb * 255).astype(np.uint8))
    d = ImageDraw.Draw(p)
    for f in (100, 1000, 10000):
        y = H - 1 - int(np.log(f / 30) / np.log(500) * (H - 1))
        d.line([(0, y), (12, y)], fill='white')
    d.text((16, 4), f'{a.replace(chr(92), "/").split("/")[-1]}  {len(x) / SR:.1f}s', fill='white')
    rows.append(p)
o = Image.new('RGB', (W, (H + 4) * len(rows)))
for i, p in enumerate(rows):
    o.paste(p, (0, i * (H + 4)))
o.save(sys.argv[1])
