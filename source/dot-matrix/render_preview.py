"""Renders the face with sample data, using the same positions as watchface/index.js."""
import os, sys
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(ROOT, "assets", "bip6")
im = lambda p: Image.open(os.path.join(A, p)).convert("RGBA")
M = {}
for line in open(os.path.join(ROOT, "watchface", "metrics.js")):
    if line.startswith("export const"):
        k, v = line[13:].split(" = "); M[k] = eval(v)

TIME_X, HOUR_Y, MIN_Y = 200, 104, 244
HR_C, ST_C = (82, 152), (82, 292)
TP, BP = (133, 22), (77, 396)

def row(c, folder, s, x, y, space, align="L", w=0, unit=None):
    ims = [im(f"{folder}/{'minus' if ch == '-' else ch}.png") for ch in s] + ([im(unit)] if unit else [])
    tw = sum(i.width for i in ims) + space * (len(ims) - 1 if not unit else len(ims) - 2)
    if align == "C": x = x + (w - tw) // 2
    if align == "R": x = x + w - tw
    for k, i in enumerate(ims):
        c.alpha_composite(i, (int(x), y)); x += i.width + (space if not (unit and k == len(ims) - 2) else 0)

def render(h, m, hr="96", steps="4243", pct="60", temp="7", wx=3, level=14):
    c = Image.new("RGBA", (390, 450), (0, 0, 0, 255))
    row(c, "hour", h, TIME_X, HOUR_Y, M["BIG_SPACE"]); row(c, "min", m, TIME_X, MIN_Y, M["BIG_SPACE"])
    c.alpha_composite(im("pill/top.png"), TP); c.alpha_composite(im("icon/batt.png"), (TP[0] + 17, TP[1] + 10))
    row(c, "pl", pct, TP[0] + 51, TP[1] + 7, M["PL_SPACE"], unit="pl/pct.png")
    R = M["RING"]
    c.alpha_composite(im("ring/hr.png"), (HR_C[0] - R // 2, HR_C[1] - R // 2)); c.alpha_composite(im("icon/heart.png"), (HR_C[0] - 11, HR_C[1] - 48))
    row(c, "hr", hr, HR_C[0] - 50, HR_C[1] - 18, M["HR_SPACE"], "C", 100); c.alpha_composite(im("label/bpm.png"), (HR_C[0] - 21, HR_C[1] + 20))
    c.alpha_composite(im(f"ring/st{level}.png"), (HR_C[0] - R // 2, ST_C[1] - R // 2)); c.alpha_composite(im("icon/walk.png"), (ST_C[0] - 9, ST_C[1] - 46))
    row(c, "st", steps, ST_C[0] - 55, ST_C[1] - 12, M["ST_SPACE"], "C", 110); c.alpha_composite(im("label/steps.png"), (ST_C[0] - 36, ST_C[1] + 14))
    c.alpha_composite(im("pill/bottom.png"), BP)
    row(c, "pl", temp, BP[0] + 8, BP[1] + 9, M["PL_SPACE"], "R", 70, unit="pl/degc.png")
    c.alpha_composite(im(f"weather/{wx}.png"), (BP[0] + 90, BP[1] + 9))
    mask = Image.new("L", (1560, 1800), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 1559, 1799), 344, fill=255)
    out = Image.new("RGBA", (390, 450), (0, 0, 0, 0)); out.paste(c, (0, 0), mask.resize((390, 450), Image.LANCZOS))
    return out

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/out"
    face = render("10", "09")
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "preview.png"))
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "icon.png"))
    render("12", "51").save(os.path.join(out, "dot-matrix-preview.png"))
