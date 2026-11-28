"""Segmented RGB colour wheel: 24 hues x 5 saturation rings + white centre (same maths as utils/color.js)."""
import colorsys, math
from PIL import Image, ImageDraw
SEG, RINGS, INNER = 24, 5, 0.24
R = 136; SS = 4; N = 2 * R * SS
im = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
c = N / 2
step = 360 / SEG
for ring in range(RINGS - 1, -1, -1):  # outer first
    r_out = (INNER + (1 - INNER) * (ring + 1) / RINGS) * R * SS
    for seg in range(SEG):
        h = seg * step
        rgb = tuple(round(v * 255) for v in colorsys.hsv_to_rgb(h / 360, (ring + 1) / RINGS, 1))
        # pieslice angles: PIL 0 = 3 o'clock, clockwise; ours 0 = 12 o'clock
        a0, a1 = h - step / 2 - 90, h + step / 2 - 90
        d.pieslice((c - r_out, c - r_out, c + r_out, c + r_out), a0, a1, fill=rgb + (255,))
# thin black gaps between segments and rings (dot-matrix-ish look)
for seg in range(SEG):
    a = math.radians(seg * step - step / 2 - 90)
    d.line((c + INNER * R * SS * 0.98 * math.cos(a), c + INNER * R * SS * 0.98 * math.sin(a), c + R * SS * math.cos(a), c + R * SS * math.sin(a)), fill=(0, 0, 0, 255), width=int(2.2 * SS))
for ring in range(RINGS):
    rr = (INNER + (1 - INNER) * ring / RINGS) * R * SS
    d.ellipse((c - rr, c - rr, c + rr, c + rr), outline=(0, 0, 0, 255), width=int(2.2 * SS))
# white centre
ri = INNER * R * SS - 1.5 * SS
d.ellipse((c - ri, c - ri, c + ri, c + ri), fill=(255, 255, 255, 255))
im.resize((2 * R, 2 * R), Image.LANCZOS).save("assets/bip6/wheel.png")
print("wheel", 2 * R)
