"""Renders the face from the generated assets using the same layout as watchface/index.js."""
import os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, "assets", "bip6")
im = lambda p: Image.open(os.path.join(A, p)).convert("RGBA")

HOUR_RIGHT, MIN_LEFT, CUR_Y, PITCH = 182, 196, 160, 124
HOUR_Y, MASK_H = CUR_Y, 74
COL1, COL2, COL3, TOP_Y = 32, 196, 312, 30
SM_H = im("small/0.png").height
LABEL_Y, BOTTOM_Y = TOP_Y + SM_H + 4, 408

def big_str(c, s, x, y, right=False):
    imgs = [im(f"big/{ch}.png") for ch in s]
    if right:
        x -= sum(i.width for i in imgs)
    for i in imgs:
        c.alpha_composite(i, (x, y)); x += i.width

def small_str(c, s, x, y):
    for ch in s:
        i = im(f"small/{ch}.png"); c.alpha_composite(i, (x, y)); x += i.width

BIG_H = im("big/0.png").height
BOTTOM_MASK_Y = CUR_Y + PITCH + BIG_H + 2

def render(h, m, steps="8213", bpm="72", day="26", wd=4, temp="7", dist="5.3", first=None, offset=0, tens_offset=None, tens_first=None):
    c = Image.new("RGBA", (390, 450), (0, 0, 0, 255))
    big_str(c, h, HOUR_RIGHT, HOUR_Y, right=True)
    first = m - 1 if first is None else first
    tens_offset = offset if tens_offset is None else tens_offset
    for i in range(4):
        s2 = f"{(first + i) % 60:02d}"
        tf = f"{((first if tens_first is None else tens_first) + i) % 60:02d}"[0]
        t, o = im(f"big/{tf}.png"), im(f"big/{s2[1]}.png")
        c.alpha_composite(t, (MIN_LEFT, round(CUR_Y + (i - 1) * PITCH - tens_offset)))
        c.alpha_composite(o, (MIN_LEFT + t.width, round(CUR_Y + (i - 1) * PITCH - offset)))
    ImageDraw.Draw(c).rectangle((0, 0, 389, MASK_H - 1), fill=(0, 0, 0, 255))
    ImageDraw.Draw(c).rectangle((0, BOTTOM_MASK_Y, 389, 449), fill=(0, 0, 0, 255))
    small_str(c, steps, COL1, TOP_Y); c.alpha_composite(im("label/steps.png"), (COL1, LABEL_Y))
    small_str(c, bpm, COL2, TOP_Y); c.alpha_composite(im("label/bpm.png"), (COL2, LABEL_Y))
    small_str(c, day, COL3, TOP_Y); c.alpha_composite(im(f"week/{wd}.png"), (COL3, LABEL_Y))
    dx = 40
    for ch in dist:
        i = im("small/" + ("dot" if ch == "." else ch) + ".png"); c.alpha_composite(i, (dx, BOTTOM_Y)); dx += i.width
    c.alpha_composite(im("small/km_unit.png"), (dx, BOTTOM_Y))
    c.alpha_composite(im("label/m.png"), (336, BOTTOM_Y))
    t = [im("small/" + ("minus" if ch == "-" else ch) + ".png") for ch in temp] + [im("small/deg.png")]
    tx = COL2
    for i in t:
        c.alpha_composite(i, (tx, BOTTOM_Y)); tx += i.width
    # rounded screen mask (radius 86)
    mask = Image.new("L", (390 * 4, 450 * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 390 * 4 - 1, 450 * 4 - 1), 86 * 4, fill=255)
    out = Image.new("RGBA", (390, 450), (0, 0, 0, 0))
    out.paste(c, (0, 0), mask.resize((390, 450), Image.LANCZOS))
    return out

if __name__ == "__main__":
    face = render("10", 9)  # Zepp guideline: previews show 10:09
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "preview.png"))
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "icon.png"))
    out = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/out"
    os.makedirs(out, exist_ok=True)
    render("17", 44).save(os.path.join(out, "tall-type-preview-1744.png"))
    face.save(os.path.join(out, "tall-type-preview-1009.png"))
    # roll animation 17:43 -> 17:44 (same easing / timing as the watch)
    ease = lambda t: 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2
    frames, durs = [], []
    n = 650 // 25
    for h, m in [("17", 44), ("17", 49), ("17", 50), ("17", 51)]:
        frames.append(render(h, m - 1).convert("RGB")); durs.append(900)
        roll_tens = m % 10 == 0
        for k in range(1, n + 1):
            off = PITCH * ease(k / n)
            tf = m - 1 if (not roll_tens and k / n >= 0.5) else None
            frames.append(render(h, m, first=m - 2, offset=off, tens_offset=off if roll_tens else 0, tens_first=tf).convert("RGB")); durs.append(25)
        frames.append(render(h, m).convert("RGB")); durs.append(1500)
    frames[0].save(os.path.join(out, "tall-type-roll.gif"), save_all=True, append_images=frames[1:], duration=durs, loop=0)
