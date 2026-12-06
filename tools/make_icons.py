"""Ilova ikonkalarini yaratadi (faqat standart kutubxona, Pillow kerak emas).

Ishga tushirish (loyiha papkasidan):  py tools/make_icons.py

Yaratiladi:
  icons/icon-192.png, icons/icon-512.png      - yumaloq burchakli oddiy ikonka (atrofi shaffof)
  icons/icon-maskable-512.png                 - Android "maskable" (to'liq to'ldirilgan kvadrat)
  icons/apple-touch-icon.png                  - iPhone uchun 180x180 (to'liq to'ldirilgan kvadrat)
icons/icon.svg qo'lda yozilgan va shu rasm bilan bir xil chizilgan.
"""
import math
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'icons')

C1 = (0x2A, 0x78, 0xD6)  # ko'k
C2 = (0x62, 0x50, 0xD6)  # binafsha

# 512x512 koordinatalarda chiziq (ilovaning logotipi bilan bir xil, x16)
LINES = [
    [(104, 344), (200, 240), (272, 312), (408, 160)],
    [(320, 160), (408, 160), (408, 248)],
]
STROKE = 42.0
RADIUS = 112.0
GLOW = (410.0, 92.0, 190.0)  # bezak doira: markaz x, y, radius


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    t = 0.0 if L2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    cx, cy = ax + t * dx, ay + t * dy
    return math.hypot(px - cx, py - cy)


def clamp01(v):
    return 0.0 if v < 0 else 1.0 if v > 1 else v


def render(size, rounded, glyph_scale=1.0):
    k = 512.0 / size            # bir piksel = k birlik
    half = 256.0
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            u = (x + 0.5) * k
            v = (y + 0.5) * k
            # fon: diagonal gradient
            t = clamp01((u + v) / 1024.0)
            r = C1[0] + (C2[0] - C1[0]) * t
            g = C1[1] + (C2[1] - C1[1]) * t
            b = C1[2] + (C2[2] - C1[2]) * t
            # bezak yorug' doira
            gd = (math.hypot(u - GLOW[0], v - GLOW[1]) - GLOW[2]) / k
            ga = clamp01(0.5 - gd) * 0.13
            r += (255 - r) * ga
            g += (255 - g) * ga
            b += (255 - b) * ga
            # chiziq (oq)
            gu = half + (u - half) / glyph_scale
            gv = half + (v - half) / glyph_scale
            d = min(seg_dist(gu, gv, *a, *b2) for line in LINES for a, b2 in zip(line, line[1:]))
            cov = clamp01(0.5 - (d - STROKE / 2) * glyph_scale / k)
            r += (255 - r) * cov
            g += (255 - g) * cov
            b += (255 - b) * cov
            # yumaloq kvadrat shakli
            if rounded:
                qx = abs(u - half) - (half - RADIUS)
                qy = abs(v - half) - (half - RADIUS)
                sd = math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - RADIUS
                a = clamp01(0.5 - sd / k)
            else:
                a = 1.0
            row += bytes((int(round(r)), int(round(g)), int(round(b)), int(round(a * 255))))
        rows.append(bytes(row))
    return rows


def write_png(path, size, rows):
    raw = b''.join(b'\x00' + r for r in rows)

    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)) \
        + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(png)
    print('yozildi:', os.path.relpath(path, os.path.dirname(HERE)), len(png), 'bayt')


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ('icon-192.png', 192, True, 1.0),
        ('icon-512.png', 512, True, 1.0),
        ('icon-maskable-512.png', 512, False, 0.92),
        ('apple-touch-icon.png', 180, False, 0.92),
    ]
    for name, size, rounded, gs in jobs:
        write_png(os.path.join(OUT, name), size, render(size, rounded, gs))


if __name__ == '__main__':
    main()
