"""Generate the project-card backgrounds: painted scenes + real directional blurs, and one ordered dither.
Usage: python make_backgrounds.py <out_dir>
"""
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1600, 1100
PAD = 320  # scenes are painted larger, blurred, then centre-cropped (no black edges)
SW, SH = W + 2 * PAD, H + 2 * PAD
rng = random.Random()


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def grad(stops, w=SW, h=SH):
    """Vertical gradient through (position, colour) stops."""
    ys = np.linspace(0, 1, h)
    pos = [p for p, _ in stops]
    cols = np.array([hexc(c) for _, c in stops], float)
    arr = np.stack([np.interp(ys, pos, cols[:, k]) for k in range(3)], axis=1)
    return Image.fromarray(np.repeat(arr[:, None, :], w, axis=1).astype('uint8'))


def to_arr(img):
    return np.asarray(img).astype(np.float32)


def to_img(a):
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def crop_centre(img, w=W, h=H):
    bw, bh = img.size
    l, t = (bw - w) // 2, (bh - h) // 2
    return img.crop((l, t, l + w, t + h))


def grain(img, sigma=7, seed=0):
    a = to_arr(img)
    n = np.random.default_rng(seed).normal(0, sigma, a.shape[:2])[..., None]
    return to_img(a + n)


def flower(d, x, y, r, col, ctr):
    petals = rng.randint(8, 13)
    off = rng.random() * math.pi
    for i in range(petals):
        a = off + i / petals * 2 * math.pi
        px, py = x + math.cos(a) * r * 0.55, y + math.sin(a) * r * 0.55
        pr = r * rng.uniform(0.36, 0.46)
        d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=col)
    cr = r * 0.3
    d.ellipse([x - cr, y - cr, x + cr, y + cr], fill=ctr)


def meadow(seed, sky, grass_cols, flower_cols, centres, n, rmin, rmax, grass_n=1100):
    rng.seed(seed)
    img = grad(sky)
    d = ImageDraw.Draw(img)
    for _ in range(grass_n):
        x, y = rng.uniform(0, SW), rng.uniform(SH * 0.05, SH)
        length = rng.uniform(50, 220)
        a = math.radians(rng.uniform(-115, -65))
        d.line([x, y, x + math.cos(a) * length, y + math.sin(a) * length],
               fill=rng.choice(grass_cols), width=rng.randint(4, 12))
    for _ in range(n):
        y = rng.uniform(0, SH)
        depth = 0.45 + 0.8 * (y / SH)  # bigger towards the bottom
        flower(d, rng.uniform(-40, SW + 40), y, rng.uniform(rmin, rmax) * depth,
               rng.choice(flower_cols), rng.choice(centres))
    return img


# ---- blurs ----
def soften(img, r=2.5):
    return img.filter(ImageFilter.GaussianBlur(r))


def motion_blur(img, length, angle):
    img = soften(img)
    big = img.rotate(angle, resample=Image.BICUBIC, expand=True)
    a = ndimage.uniform_filter1d(to_arr(big), size=length, axis=1, mode='nearest')
    back = to_img(a).rotate(-angle, resample=Image.BICUBIC, expand=True)
    return crop_centre(back)


def zoom_blur(img, strength, steps=28, centre=(0.5, 0.48)):
    img = soften(img, 4)
    w, h = img.size
    acc = np.zeros((h, w, 3), np.float32)
    for i in range(steps):
        s = 1 + strength * i / (steps - 1)
        nw, nh = int(w * s), int(h * s)
        z = img.resize((nw, nh), Image.BILINEAR)
        l, t = int((nw - w) * centre[0]), int((nh - h) * centre[1])
        acc += to_arr(z.crop((l, t, l + w, t + h)))
    return crop_centre(to_img(acc / steps))


def spin_blur(img, degrees, steps=30):
    img = soften(img)
    acc = None
    for i in range(steps):
        ang = -degrees / 2 + degrees * i / (steps - 1)
        r = to_arr(img.rotate(ang, resample=Image.BILINEAR, center=(SW * 0.52, SH * 0.5)))
        acc = r if acc is None else acc + r
    return crop_centre(to_img(acc / steps))


# ---- 1. IntegratED: airy blue meadow, zoom burst ----
img = meadow(11, [(0, '#eef3fa'), (0.35, '#d7e6f3'), (1, '#93bd7f')],
             ['#7fae6a', '#9cc47f', '#5e8f55', '#b9d6a0', '#cfe3b8'],
             ['#5b86e5', '#7fa6ef', '#ffffff', '#f7f2df', '#f5c84c', '#3f6fd6', '#a9c4f5'],
             ['#f2c14e', '#e6a92e', '#ffffff'], n=420, rmin=18, rmax=52)
grain(zoom_blur(img, 0.42), 6, 1).save(OUT / 'bg-integrated.jpg', quality=84, optimize=True, progressive=True)

# ---- 2. Gorillas: dusk skyline, horizontal pan ----
rng.seed(22)
img = grad([(0, '#141a45'), (0.35, '#3a2f74'), (0.58, '#8a4a86'), (0.72, '#f0844a'), (0.8, '#ffc25e'), (1, '#2a1c3a')])
d = ImageDraw.Draw(img)
sun_y = SH * 0.74
for rad, col in [(260, '#ff9d4d'), (170, '#ffc36b'), (90, '#fff0b8')]:
    d.ellipse([SW * 0.62 - rad, sun_y - rad, SW * 0.62 + rad, sun_y + rad], fill=col)
x = -60
while x < SW + 60:
    bw = rng.randint(70, 190)
    top = rng.uniform(SH * 0.38, SH * 0.78)
    body = rng.choice(['#121633', '#1a1f45', '#231f4f', '#0f1230', '#2a2050'])
    d.rectangle([x, top, x + bw, SH], fill=body)
    for wy in np.arange(top + 18 + rng.randint(0, 12), SH - 10, rng.randint(22, 34)):
        for wx in np.arange(x + 12, x + bw - 12, 22):
            if rng.random() < 0.42:
                d.rectangle([wx, wy, wx + 10, wy + 13], fill=rng.choice(['#ffcf6b', '#ff9a3c', '#ffe6a3', '#ff7a45']))
    x += bw + rng.randint(-10, 14)
for _ in range(70):  # traffic streak lights near the bottom
    yy = rng.uniform(SH * 0.86, SH * 0.95)
    xx = rng.uniform(0, SW)
    d.ellipse([xx - 7, yy - 7, xx + 7, yy + 7], fill=rng.choice(['#ff4d3a', '#ffd56b', '#ffffff']))
grain(to_img(ndimage.gaussian_filter(to_arr(motion_blur(img, 300, 0)), sigma=(3.5, 0, 0))), 7, 2).save(OUT / 'bg-gorillas.jpg', quality=84, optimize=True, progressive=True)

# ---- 3. alisongoldstein.com: dark dahlias, spin blur ----
img = meadow(33, [(0, '#0b100c'), (0.5, '#132017'), (1, '#1d2c1b')],
             ['#1f3a22', '#2c4a2b', '#16261a', '#35573a'],
             ['#b3123c', '#d6246e', '#8e0f2e', '#e0542b', '#c2185b', '#f06b8f'],
             ['#2a0a12', '#4a0f1f', '#f5c84c'], n=170, rmin=34, rmax=86, grass_n=800)
grain(spin_blur(img, 18), 8, 3).save(OUT / 'bg-alison.jpg', quality=84, optimize=True, progressive=True)

# ---- 4. agent-monitor: zinnia field, diagonal pan ----
img = meadow(44, [(0, '#b7db9c'), (0.5, '#7dbb68'), (1, '#4f9a4c')],
             ['#5aa04f', '#7fbf66', '#3d7d3a', '#a6d48a', '#2f6b31'],
             ['#ff8fb1', '#ff6f91', '#ff9a5a', '#ff7a3d', '#ffc04d', '#f5d36b', '#ffb3c7', '#ffffff'],
             ['#c0392b', '#7a2a0a', '#f5c84c'], n=760, rmin=22, rmax=58, grass_n=650)
grain(motion_blur(img, 190, 32), 6, 4).save(OUT / 'bg-agent.jpg', quality=84, optimize=True, progressive=True)

# ---- 5. Phone app: sharp sunflowers, then an ordered (Bayer) dither ----
rng.seed(55)
img = grad([(0, '#a9c8f0'), (0.6, '#dbe8f7'), (1, '#f7f3e6')], W, H)
d = ImageDraw.Draw(img)
for _ in range(26):  # leaves
    x, y = rng.uniform(0, W), rng.uniform(H * 0.45, H * 1.05)
    lw, lh = rng.uniform(90, 200), rng.uniform(40, 80)
    d.ellipse([x - lw, y - lh, x + lw, y + lh], fill=rng.choice(['#2e6b2a', '#3f8a37', '#25521f']))
for _ in range(14):  # stems + heads
    x, y = rng.uniform(60, W - 60), rng.uniform(H * 0.12, H * 0.8)
    r = rng.uniform(70, 150)
    d.line([x, y, x + rng.uniform(-30, 30), H + 40], fill='#2e6b2a', width=int(r * 0.16))
    for i in range(20):
        a = i / 20 * 2 * math.pi
        px, py = x + math.cos(a) * r * 0.78, y + math.sin(a) * r * 0.78
        pr = r * 0.32
        d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=rng.choice(['#f5c84c', '#ffd23f', '#f0a92a']))
    d.ellipse([x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5], fill='#3b2412')
    d.ellipse([x - r * 0.25, y - r * 0.25, x + r * 0.25, y + r * 0.25], fill='#5a3a1c')

img = img.filter(ImageFilter.GaussianBlur(7))
shade = np.linspace(1.08, 0.72, H)[:, None, None]  # light from the top
img = to_img(to_arr(img) * shade)
PX = 5  # each dither dot = 5x5 screen pixels
small = to_arr(img.resize((W // PX, H // PX), Image.LANCZOS))
bayer = np.array([[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
                  [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
                  [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
                  [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]], np.float32) / 64 - 0.5
h, w = small.shape[:2]
thr = np.tile(bayer, (h // 8 + 1, w // 8 + 1))[:h, :w, None]
palette = np.array([hexc(c) for c in ['#131312', '#2e5e2a', '#f5c84c', '#ff5a1f', '#f2efe7', '#a9c8f0']], np.float32)
noisy = small + thr * 96
dist = ((noisy[:, :, None, :] - palette[None, None, :, :]) ** 2).sum(-1)
out = palette[dist.argmin(-1)]
to_img(out).resize((W, H), Image.NEAREST).save(OUT / 'bg-phone-dither.png', optimize=True)

for f in sorted(OUT.glob('bg-*')):
    print(f.name, f.stat().st_size // 1024, 'KB')
