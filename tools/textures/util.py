"""Общие средства генератора текстур: периодический шум, нормали, сохранение. Все плитки бесшовные, нормали OpenGL."""
import os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'textures')
rng = np.random.default_rng(1955)


def field(n, lx, ly, beta=0.0):
    """Периодический шум: масштабы lx, ly в долях плитки; beta > 0 — степенной хвост (облака)."""
    f = np.fft.fft2(rng.standard_normal((n, n)))
    fx, fy = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)
    k = np.hypot(fx * lx, fy * ly)
    flt = (1 + k * k) ** (-beta / 2) if beta else np.exp(-k * k * 2)
    flt[0, 0] = 0
    h = np.real(np.fft.ifft2(f * flt))
    return (h - h.mean()) / h.std()


def blur(a, r):
    f = np.fft.fft2(a, axes=(0, 1))
    fx, fy = np.meshgrid(np.fft.fftfreq(a.shape[1]), np.fft.fftfreq(a.shape[0]))
    g = np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(f * (g[..., None] if a.ndim == 3 else g), axes=(0, 1)))


def grid(n):
    x, y = np.meshgrid(np.arange(n) + .5, np.arange(n) + .5)
    return x, y


def pick(img, x, y):
    """Периодическая билинейная выборка."""
    h, w = img.shape[:2]
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - xi, y - yi
    if img.ndim == 3:
        u, v = u[..., None], v[..., None]
    a, b = img[yi % h, xi % w], img[yi % h, (xi + 1) % w]
    c, d = img[(yi + 1) % h, xi % w], img[(yi + 1) % h, (xi + 1) % w]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def norm(h, tile):
    p = tile / h.shape[1]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * p)
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) / (2 * p)
    v = np.stack([-dx, -dy, np.ones_like(h)], -1)
    return v / np.linalg.norm(v, axis=-1, keepdims=True) * .5 + .5


def u01(h, lo=.5, hi=99.5):
    a, b = np.percentile(h, [lo, hi])
    return np.clip((h - a) / (b - a), 0, 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(h):
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.


def mix(a, b, k):
    return a * (1 - k[..., None]) + b * k[..., None]


def save(name, a, q=84, size=None):
    if a.ndim == 2:
        a = np.repeat(a[..., None], 3, -1)
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'))
    if size:
        im = im.resize((size, size), Image.LANCZOS)
    p = os.path.join(OUT, name + '.webp')
    os.makedirs(OUT, exist_ok=True)
    im.save(p, quality=q, method=6, exact=True)
    print(f'{name:14} {im.size[0]}×{im.size[1]} {os.path.getsize(p) // 1024} КБ')
    return a


def level(a, r=6, k=.8):
    """Убрать крупные пятна, выдающие повтор."""
    f = np.fft.fft2(a, axes=(0, 1))
    n = a.shape[0]
    fx, fy = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)
    w = 1 - k * np.exp(-(np.hypot(fx, fy) / r) ** 2)
    w[0, 0] = 1
    return np.clip(np.real(np.fft.ifft2(f * w[..., None], axes=(0, 1))), 0, 1)
