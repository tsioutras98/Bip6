"""Draws the widgets a page created (from the mock run) so the layout can be checked."""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
A = "/home/claude/tall-log/assets/bip6/"
def col(c): return ((c >> 16) & 255, (c >> 8) & 255, c & 255, 255)
def render(path, out, tall=False):
    ws = json.load(open(path))
    hmax = 450
    for w in ws:
        o = w["o"]; hmax = max(hmax, o.get("y", 0) + o.get("h", 0))
    H = hmax if tall else 450
    img = Image.new("RGBA", (390, H), (0, 0, 0, 255)); d = ImageDraw.Draw(img)
    for w in ws:
        o = w["o"]; t = w["type"]
        if t == "FILL_RECT":
            d.rounded_rectangle((o["x"], o["y"], o["x"] + o["w"] - 1, o["y"] + o["h"] - 1), o.get("radius", 0) or 0, fill=col(o["color"]))
        elif t == "TEXT":
            f = ImageFont.truetype(A + o["font"], o["text_size"])
            tw = f.getlength(o["text"]); x = o["x"]
            if o.get("align_h") == "R": x = o["x"] + o["w"] - tw
            elif o.get("align_h") == "C": x = o["x"] + (o["w"] - tw) / 2
            d.text((x, o["y"]), o["text"], font=f, fill=col(o["color"]))
    if not tall:
        m = Image.new("L", (1560, 1800), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 1559, 1799), 344, fill=255)
        bg = Image.new("RGBA", img.size, (20, 20, 20, 255)); bg.paste(img, (0, 0), m.resize((390, 450), Image.LANCZOS)); img = bg
    img.save(out)
if __name__ == "__main__":
    os.makedirs("/home/claude/out/app", exist_ok=True)
    for p in ["page_index", "page_steps", "page_workouts"]:
        render(f"/tmp/lt/{p}.json", f"/home/claude/out/app/{p}.png")
        render(f"/tmp/lt/{p}.json", f"/home/claude/out/app/{p}_full.png", tall=True)
    # side by side overview
    ims = [Image.open(f"/home/claude/out/app/{p}.png") for p in ["page_index", "page_steps", "page_workouts"]]
    c = Image.new("RGB", (390 * 3 + 40, 450), (255, 255, 255))
    for i, im in enumerate(ims): c.paste(im.convert("RGB"), (i * 410, 0))
    c.save("/home/claude/out/app/overview.png")
