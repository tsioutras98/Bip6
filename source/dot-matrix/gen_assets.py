"""Dot Matrix watchface assets: a hand-made 5x7 dot font, icons, rings and pills.
Writes PNGs to assets/bip6 and layout metrics to watchface/metrics.js."""
import os, json, math
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, "assets", "bip6")
SS = 4  # supersampling for smooth dots

ORANGE = (240, 88, 47, 255)
WHITE = (242, 242, 242, 255)
GREY = (150, 150, 150, 255)
RING = (58, 58, 58, 255)
TICK = (70, 70, 70, 255)
PILL = (60, 60, 60, 255)

# ---------------- 5x7 dot font ----------------
G = {
    "0": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "1": ["..#..", ".##..", "#.#..", "..#..", "..#..", "..#..", "#####"],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
    "%": ["##...", "##..#", "...#.", "..#..", ".#...", "#..##", "...##"],
    "°": [".#.", "#.#", ".#.", "...", "...", "...", "..."],
    "-": ["....", "....", "....", "####", "....", "....", "...."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
    "C": [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "D": ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
    "a": [".....", ".....", ".###.", "....#", ".####", "#...#", ".####"],
    "b": ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "####."],
    "c": [".....", ".....", ".###.", "#....", "#....", "#...#", ".###."],
    "d": ["....#", "....#", ".##.#", "#..##", "#...#", "#...#", ".####"],
    "e": [".....", ".....", ".###.", "#...#", "#####", "#....", ".###."],
    "g": [".....", ".....", ".####", "#...#", ".####", "....#", ".###."],
    "h": ["#....", "#....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
    "i": ["..#..", ".....", ".##..", "..#..", "..#..", "..#..", ".###."],
    "k": ["#....", "#....", "#..#.", "#.#..", "##...", "#.#..", "#..#."],
    "l": [".##..", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "m": [".....", ".....", "##.#.", "#.#.#", "#.#.#", "#...#", "#...#"],
    "n": [".....", ".....", "#.##.", "##..#", "#...#", "#...#", "#...#"],
    "o": [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
    "p": [".....", ".....", "####.", "#...#", "####.", "#....", "#...."],
    "r": [".....", ".....", "#.##.", "##..#", "#....", "#....", "#...."],
    "s": [".....", ".....", ".###.", "#....", ".###.", "....#", "####."],
    "t": [".#...", ".#...", "###..", ".#...", ".#...", ".#..#", "..##."],
    "u": [".....", ".....", "#...#", "#...#", "#...#", "#..##", ".##.#"],
    "w": [".....", ".....", "#...#", "#...#", "#.#.#", "#.#.#", ".#.#."],
    "y": [".....", ".....", "#...#", "#...#", ".####", "....#", ".###."],
    "z": [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
}

ICONS = {
    "heart": [".##.##.", "#..#..#", "#.....#", ".#...#.", "..#.#..", "...#..."],
    "walk": ["..##...", "..##...", ".####..", "#.##.#.", "..##...", ".#..#..", "#....#."],
    "batt": ["########.", "#......##", "#......##", "#......##", "########."],
    "sun": ["...#...", ".#...#.", "..###..", "#.###.#", "..###..", ".#...#.", "...#..."],
    "cloud": [".......", "..###..", ".#...#.", "#.....#", "#######", ".......", "......."],
    "rain": ["..###..", ".#...#.", "#######", ".......", "#.#.#..", ".#.#.#.", "......."],
    "snow": ["#..#..#", ".#.#.#.", "..###..", "#######", "..###..", ".#.#.#.", "#..#..#"],
    "storm": ["..###..", ".#...#.", "#######", "...#...", "..#....", "...#...", "..#...."],
    "fog": ["######.", ".......", ".######", ".......", "######.", ".......", ".######"],
    "dust": ["#.#.#.#", ".......", ".#.#.#.", ".......", "#.#.#.#", ".......", ".#.#.#."],
    "moon": ["..###..", ".##....", "##.....", "##.....", "##.....", ".##....", "..###.."],
}

def glyph_img(rows, pitch, dot, color):
    cols, nrows = len(rows[0]), len(rows)
    w = round((cols - 1) * pitch + dot); h = round((nrows - 1) * pitch + dot)
    im = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for r, line in enumerate(rows):
        for c, ch in enumerate(line):
            if ch == "#":
                x, y = c * pitch * SS, r * pitch * SS
                d.ellipse((x, y, x + dot * SS - 1, y + dot * SS - 1), fill=color)
    return im.resize((w, h), Image.LANCZOS)

def text_rows(s):
    """join glyphs with one empty column"""
    rows = [""] * 7
    for i, ch in enumerate(s):
        g = G[ch]
        for r in range(7):
            rows[r] += ("." if i else "") + g[r]
    return rows

def combine(parts, gap):
    """lay images side by side, vertically centred"""
    h = max(p.height for p in parts); w = sum(p.width for p in parts) + gap * (len(parts) - 1)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); x = 0
    for p in parts:
        im.alpha_composite(p, (x, (h - p.height) // 2)); x += p.width + gap
    return im

def save(im, rel):
    p = os.path.join(A, rel); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p)

metrics = {}

# ---------------- big time digits ----------------
BIG_P, BIG_D = 15, 12
for d in "0123456789":
    save(glyph_img(G[d], BIG_P, BIG_D, ORANGE), f"hour/{d}.png")
    save(glyph_img(G[d], BIG_P, BIG_D, WHITE), f"min/{d}.png")
metrics["BIG_W"] = Image.open(os.path.join(A, "hour/0.png")).width
metrics["BIG_H"] = Image.open(os.path.join(A, "hour/0.png")).height
metrics["BIG_SPACE"] = 2 * BIG_P - BIG_D

# ---------------- small digit sets ----------------
def digit_set(name, pitch, dot, color, extra=()):
    for d in "0123456789":
        save(glyph_img(G[d], pitch, dot, color), f"{name}/{d}.png")
    for key, ch in extra:
        save(glyph_img(G[ch], pitch, dot, color), f"{name}/{key}.png")
    save(glyph_img(text_rows("--"), pitch, dot, color), f"{name}/none.png")
    metrics[name.upper() + "_SPACE"] = round(2 * pitch - dot)
    metrics[name.upper() + "_H"] = Image.open(os.path.join(A, f"{name}/0.png")).height

digit_set("hr", 4.4, 3.6, WHITE)
digit_set("st", 2.8, 2.3, WHITE)
digit_set("pl", 3.0, 2.4, WHITE, extra=[("pct", "%"), ("minus", "-")])
# temperature unit "°C" as one image (with the leading gap baked in)
unit = combine([Image.new("RGBA", (round(3.0 - 2.4), 1)), glyph_img(G["°"], 3.0, 2.4, WHITE), glyph_img(G["C"], 3.0, 2.4, WHITE)], round(2 * 3.0 - 2.4))
save(unit, "pl/degc.png")

# ---------------- labels & icons ----------------
save(glyph_img(text_rows("bpm"), 2.4, 2.0, GREY), "label/bpm.png")
save(glyph_img(text_rows("steps"), 2.4, 2.0, GREY), "label/steps.png")
save(glyph_img(ICONS["heart"], 3.2, 2.6, WHITE), "icon/heart.png")
save(glyph_img(ICONS["walk"], 2.8, 2.3, WHITE), "icon/walk.png")
save(glyph_img(ICONS["batt"], 3.0, 2.4, WHITE), "icon/batt.png")

# ---------------- weather: icon + word, 29 conditions (watch's own order) ----------------
WEATHER = [("cloud", "Cloudy"), ("rain", "Shower"), ("snow", "Snow"), ("sun", "Sunny"), ("cloud", "Cloudy"),
           ("rain", "Rain"), ("snow", "Snow"), ("rain", "Rain"), ("snow", "Snow"), ("snow", "Snow"),
           ("rain", "Rain"), ("dust", "Sand"), ("snow", "Sleet"), ("fog", "Fog"), ("fog", "Haze"),
           ("storm", "Storm"), ("snow", "Snow"), ("dust", "Dust"), ("rain", "Rain"), ("rain", "Hail"),
           ("storm", "Storm"), ("rain", "Rain"), ("dust", "Sand"), ("dust", "Sand"), ("rain", "Rain"),
           ("cloud", "--"), ("cloud", "Cloudy"), ("rain", "Shower"), ("moon", "Clear")]
for i, (icon, word) in enumerate(WEATHER):
    ic = glyph_img(ICONS[icon], 3.0, 2.4, WHITE)
    tx = glyph_img(text_rows(word), 3.0, 2.4, WHITE)
    save(combine([ic, tx], 9), f"weather/{i}.png")
metrics["WEATHER_H"] = Image.open(os.path.join(A, "weather/3.png")).height

# ---------------- rings ----------------
R_SIZE = 124
def ring_base():
    im = Image.new("RGBA", (R_SIZE * SS, R_SIZE * SS), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

# heart-rate ring: thin grey circle + orange accent dots at 7 o'clock (like the design)
im, d = ring_base(); c = R_SIZE * SS / 2; r = (R_SIZE / 2 - 3) * SS
d.ellipse((c - r, c - r, c + r, c + r), outline=RING, width=2 * SS)
for k, ang in enumerate([215, 222]):
    a = math.radians(ang - 90); x = c + r * math.cos(a); y = c + r * math.sin(a); rr = 2.6 * SS
    d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=ORANGE)
save(im.resize((R_SIZE, R_SIZE), Image.LANCZOS), "ring/hr.png")

# step ring: 30 ticks, orange ticks show progress to the goal (31 images, 0..30 lit)
TICKS = 30
for lit in range(TICKS + 1):
    im, d = ring_base(); c = R_SIZE * SS / 2
    for t in range(TICKS):
        a = math.radians(t * 360 / TICKS - 90)
        r1, r2 = (R_SIZE / 2 - 12) * SS, (R_SIZE / 2 - 3) * SS
        col = ORANGE if t < lit else TICK
        d.line((c + r1 * math.cos(a), c + r1 * math.sin(a), c + r2 * math.cos(a), c + r2 * math.sin(a)), fill=col, width=int(3.2 * SS))
    save(im.resize((R_SIZE, R_SIZE), Image.LANCZOS), f"ring/st{lit}.png")
metrics["RING"] = R_SIZE

# ---------------- pills (dotted outline) ----------------
def pill(w, h):
    im = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = h / 2; step = 5.0; rr = 0.9
    pts = []
    straight = w - h
    per = 2 * straight + math.pi * h
    n = int(per / step)
    for i in range(n):
        s = i * per / n
        if s < straight: x, y = r + s, 1.5
        elif s < straight + math.pi * r:
            a = (s - straight) / r - math.pi / 2; x, y = w - r + (r - 1.5) * math.cos(a), r + (r - 1.5) * math.sin(a)
        elif s < 2 * straight + math.pi * r: x, y = w - r - (s - straight - math.pi * r), h - 1.5
        else:
            a = (s - 2 * straight - math.pi * r) / r + math.pi / 2; x, y = r + (r - 1.5) * math.cos(a), r + (r - 1.5) * math.sin(a)
        d.ellipse(((x - rr) * SS, (y - rr) * SS, (x + rr) * SS, (y + rr) * SS), fill=PILL)
    return im.resize((w, h), Image.LANCZOS)
save(pill(124, 34), "pill/top.png")
save(pill(236, 38), "pill/bottom.png")

save(Image.new("RGBA", (4, 4), (0, 0, 0, 0)), "empty.png")

with open(os.path.join(ROOT, "watchface", "metrics.js"), "w") as f:
    f.write("// generated by gen_assets.py\n")
    for k, v in metrics.items():
        f.write(f"export const {k} = {json.dumps(v)}\n")
print(metrics)
