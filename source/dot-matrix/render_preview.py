"""Renders the face with sample data from layout.json (same numbers as watchface/metrics.js)."""
import os, sys, json
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(ROOT, "assets", "bip6")
im = lambda p: Image.open(os.path.join(A, p)).convert("RGBA")
L = json.load(open(os.path.join(ROOT, "layout.json")))

def num(c, folder, s, box, space, align="L", unit=None):
    ims = [im(f"{folder}/{'minus' if ch == '-' else ch}.png") for ch in s]
    tw = sum(i.width for i in ims) + space * (len(ims) - 1) + (im(unit).width if unit else 0)
    x, y, w = box
    if align == "C": x += (w - tw) // 2
    if align == "R": x += w - tw
    for i in ims:
        c.alpha_composite(i, (int(x), y)); x += i.width + space
    if unit: c.alpha_composite(im(unit), (int(x - space), y))

def render(h, m, hr="96", steps="4243", pct="60", temp="7", wx=3, level=14, bars=3):
    c = Image.new("RGBA", (390, 450), (0, 0, 0, 255))
    num(c, "hour", h, (L["TIME_X"], L["HOUR_Y"], 0), L["BIG_SPACE"])
    num(c, "min", m, (L["TIME_X"], L["MIN_Y"], 0), L["BIG_SPACE"])
    c.alpha_composite(im("pill/top.png"), tuple(L["TOP_PILL"])); c.alpha_composite(im(f"batt/{bars}.png"), tuple(L["BATT"]))
    num(c, "pl", pct, L["BATT_VAL"], L["PL_SPACE"], unit="pl/pct.png")
    c.alpha_composite(im("ring/hr.png"), tuple(L["HR_RING"])); c.alpha_composite(im("icon/heart.png"), tuple(L["HEART"]))
    num(c, "hr", hr, L["HR_VAL"], L["HR_SPACE"], "C"); c.alpha_composite(im("label/bpm.png"), tuple(L["BPM"]))
    c.alpha_composite(im(f"ring/st{level}.png"), tuple(L["ST_RING"])); c.alpha_composite(im("icon/walk.png"), tuple(L["WALK"]))
    num(c, "st", steps, L["ST_VAL"], L["ST_SPACE"], "C"); c.alpha_composite(im("label/steps.png"), tuple(L["STEPS"]))
    c.alpha_composite(im("pill/bottom.png"), tuple(L["BOT_PILL"]))
    num(c, "pl", temp, L["TEMP"], L["PL_SPACE"], "R", unit="pl/degc.png")
    c.alpha_composite(im(f"weather/{wx}.png"), tuple(L["WX"]))
    mask = Image.new("L", (1560, 1800), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 1559, 1799), 344, fill=255)
    out = Image.new("RGBA", (390, 450), (0, 0, 0, 0)); out.paste(c, (0, 0), mask.resize((390, 450), Image.LANCZOS))
    return out

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/out"
    face = render("10", "09")
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "preview.png"))
    face.resize((266, 307), Image.LANCZOS).save(os.path.join(A, "icon.png"))
    render("12", "51").save(os.path.join(out, "dot-matrix-preview.png"))
    faces = [render("12", "51", wx=3), render("08", "24", temp="-3", wx=2, hr="72", steps="1290", level=4, pct="18", bars=1),
             render("17", "03", temp="14", wx=15, hr="118", steps="9871", level=29, pct="100", bars=4), render("23", "40", temp="9", wx=28, hr="61", steps="11204", level=30, bars=2, pct="45")]
    c = Image.new("RGB", (4 * 410 - 20, 450), "white")
    for i, f in enumerate(faces): c.paste(f.convert("RGB"), (i * 410, 0), f)
    c.save(os.path.join(out, "dot-matrix-weather.png"))
