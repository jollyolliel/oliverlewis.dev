"""Turn a generated image (e.g. from ElevenLabs) into a project-card background.

Usage:
    python tools/prep_background.py <in.png> <out.jpg>               crop to 16:11, 1280x880 JPEG
    python tools/prep_background.py <in.png> <out.jpg> --streak 32,70 same, plus diagonal motion blur (angle, length px)
    python tools/prep_background.py <in.png> <out.png> --dither      same crop, then a black-and-white
                                                                      Atkinson dither for the phone card
Needs Pillow and NumPy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

W, H = 1280, 880          # card backgrounds (16:11)
DW, DH = 1600, 1100       # the dithered one stays a bit bigger so its dots stay sharp
PX = 4                    # each dither dot = 4x4 image pixels
INK, PAPER = (0x13, 0x13, 0x12), (0xf2, 0xef, 0xe7)  # the site's --ink and --paper


def crop_to(img, w, h):
    """Centre-crop to the w:h ratio, then resize to exactly w x h."""
    iw, ih = img.size
    target = w / h
    if iw / ih > target:
        cw = round(ih * target)
        img = img.crop(((iw - cw) // 2, 0, (iw - cw) // 2 + cw, ih))
    else:
        ch = round(iw / target)
        img = img.crop((0, (ih - ch) // 2, iw, (ih - ch) // 2 + ch))
    return img.resize((w, h), Image.LANCZOS)


def streak(img, angle, length):
    """Directional motion blur: `length` px streaks at `angle` degrees (0 = horizontal, counter-clockwise)."""
    a = np.pad(np.asarray(img).astype(np.float32), ((length, length), (length, length), (0, 0)), mode='reflect')
    big = Image.fromarray(a.astype('uint8')).rotate(-angle, resample=Image.BICUBIC, expand=True)
    b = np.asarray(big).astype(np.float32)
    c = np.cumsum(np.pad(b, ((0, 0), (1, 0), (0, 0))), axis=1)
    half = length // 2
    lo = np.clip(np.arange(b.shape[1]) - half, 0, b.shape[1])
    hi = np.clip(np.arange(b.shape[1]) + half + 1, 0, b.shape[1])
    b = (c[:, hi] - c[:, lo]) / (hi - lo)[None, :, None]
    back = Image.fromarray(np.clip(b, 0, 255).astype('uint8')).rotate(angle, resample=Image.BICUBIC, expand=True)
    bw, bh = back.size
    w, h = img.size
    return back.crop(((bw - w) // 2, (bh - h) // 2, (bw - w) // 2 + w, (bh - h) // 2 + h))


def dither(img, mono=False):
    """Atkinson dither (classic 1-bit Mac look). The dots are ink only; every other pixel shows the
    image's own colour (brightened), so the picture keeps its colour but the shading is done in black dots.
    mono=True gives plain ink-on-paper instead.
    Atkinson passes on only 3/4 of each pixel's error, so highlights stay clean and shadows stay crisp."""
    # greyscale from red + green only: yellow petals come out near-white, a blue sky drops to grey,
    # so flowers separate from the sky (plain luminance makes them nearly the same tone)
    rgb = np.asarray(img.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    g = Image.fromarray(np.clip(rgb[..., 0] * 0.55 + rgb[..., 1] * 0.45, 0, 255).astype('uint8'))
    g = ImageOps.autocontrast(g, cutoff=1)
    small = np.asarray(g.resize((DW // PX, DH // PX), Image.LANCZOS)).astype(np.float32) / 255
    h, w = small.shape
    a = np.pad(small, ((0, 2), (1, 2)))  # room for the error spread at the edges
    for y in range(h):
        row, nxt, nxt2 = a[y], a[y + 1], a[y + 2]
        for x in range(1, w + 1):
            old = row[x]
            new = 1.0 if old >= 0.5 else 0.0
            row[x] = new
            e = (old - new) / 8
            row[x + 1] += e; row[x + 2] += e
            nxt[x - 1] += e; nxt[x] += e; nxt[x + 1] += e
            nxt2[x] += e
    on = a[:h, 1:w + 1] >= 0.5
    ink = np.array(INK, np.uint8)
    if mono:
        light = np.broadcast_to(np.array(PAPER, np.uint8), (h, w, 3))
    else:
        # the colour each light dot shows: the photo at dot size, lifted and a little more saturated,
        # because the black dots already carry all the darkness
        col = img.resize((w, h), Image.LANCZOS).convert('HSV')
        hh, ss, vv = [np.asarray(c).astype(np.float32) for c in col.split()]
        ss = np.clip(ss * 1.15, 0, 255)
        vv = np.clip(150 + vv * 0.42, 0, 255)
        light = np.asarray(Image.merge('HSV', [Image.fromarray(c.astype('uint8')) for c in (hh, ss, vv)]).convert('RGB'))
    out = np.where(on[..., None], light, ink)
    return Image.fromarray(out.astype('uint8')).resize((DW, DH), Image.NEAREST)


def main():
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    img = Image.open(src).convert('RGB')
    if '--dither' in sys.argv:
        dither(crop_to(img, DW, DH), mono='--mono' in sys.argv).save(dst, optimize=True)
    else:
        out = crop_to(img, W, H)
        if '--streak' in sys.argv:  # --streak ANGLE,LENGTH  e.g. 32,70 adds diagonal motion blur
            ang, ln = sys.argv[sys.argv.index('--streak') + 1].split(',')
            out = streak(out, float(ang), int(ln))
        out.save(dst, quality=84, optimize=True, progressive=True)
    print(dst, dst.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
