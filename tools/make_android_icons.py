"""Android ilova ikonkalarini yaratadi (faqat standart kutubxona).

Ishga tushirish (loyiha papkasidan):  py tools/make_android_icons.py

Yaratiladi (android/res/ ichida):
  mipmap-mdpi ... mipmap-xxxhdpi/ic_launcher.png   - eski telefonlar uchun yumaloq kvadrat ikonka (48..192 px)
  drawable-nodpi/ic_launcher_background.png        - moslashuvchan ikonka (Android 8+): gradient fon
  drawable-nodpi/ic_launcher_foreground.png        - moslashuvchan ikonka: oq chiziq, atrofi shaffof
                                                     (Android 13+ da bir rangli "mavzuli" ikonka ham shundan olinadi)
Rasm veb-ilova ikonkasi (tools/make_icons.py) bilan bir xil chizilgan.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)  # py -I rejimida skript papkasi o'zi qo'shilmaydi
import make_icons as mi  # noqa: E402

RES = os.path.join(os.path.dirname(HERE), 'android', 'res')
LAYER = 432      # 108 dp x 4 (xxxhdpi): moslashuvchan ikonka qatlami
FG_SCALE = 0.78  # chiziq ikonkaning xavfsiz doirasi (66 dp / 108 dp) ichida qolishi uchun kichraytiriladi


def layer_rows(size, kind, glyph_scale):
    k = 512.0 / size
    half = 256.0
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            u = (x + 0.5) * k
            v = (y + 0.5) * k
            if kind == 'bg':
                t = mi.clamp01((u + v) / 1024.0)
                r = mi.C1[0] + (mi.C2[0] - mi.C1[0]) * t
                g = mi.C1[1] + (mi.C2[1] - mi.C1[1]) * t
                b = mi.C1[2] + (mi.C2[2] - mi.C1[2]) * t
                gd = (math.hypot(u - mi.GLOW[0], v - mi.GLOW[1]) - mi.GLOW[2]) / k
                ga = mi.clamp01(0.5 - gd) * 0.13
                r += (255 - r) * ga
                g += (255 - g) * ga
                b += (255 - b) * ga
                row += bytes((int(round(r)), int(round(g)), int(round(b)), 255))
            else:
                gu = half + (u - half) / glyph_scale
                gv = half + (v - half) / glyph_scale
                d = min(mi.seg_dist(gu, gv, *a, *b2) for line in mi.LINES for a, b2 in zip(line, line[1:]))
                cov = mi.clamp01(0.5 - (d - mi.STROKE / 2) * glyph_scale / k)
                row += bytes((255, 255, 255, int(round(cov * 255))))
        rows.append(bytes(row))
    return rows


def main():
    for folder, px in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
        d = os.path.join(RES, 'mipmap-' + folder)
        os.makedirs(d, exist_ok=True)
        mi.write_png(os.path.join(d, 'ic_launcher.png'), px, mi.render(px, True, 1.0))
    d = os.path.join(RES, 'drawable-nodpi')
    os.makedirs(d, exist_ok=True)
    mi.write_png(os.path.join(d, 'ic_launcher_background.png'), LAYER, layer_rows(LAYER, 'bg', 1.0))
    mi.write_png(os.path.join(d, 'ic_launcher_foreground.png'), LAYER, layer_rows(LAYER, 'fg', FG_SCALE))


if __name__ == '__main__':
    main()
