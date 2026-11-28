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
BIG_P, BIG_D = 14, 12.6
for d in "0123456789":
    save(glyph_img(G[d], BIG_P, BIG_D, ORANGE), f"hour/{d}.png")
    save(glyph_img(G[d], BIG_P, BIG_D, WHITE), f"min/{d}.png")
metrics["BIG_W"] = Image.open(os.path.join(A, "hour/0.png")).width
metrics["BIG_H"] = Image.open(os.path.join(A, "hour/0.png")).height
metrics["BIG_SPACE"] = 2 * BIG_P - BIG_D

# ---------------- small digit sets ----------------
PL_P, PL_D = 2.3, 2.05
def gap(px):
    return Image.new("RGBA", (max(1, round(px)), 1), (0, 0, 0, 0))
def digit_set(name, pitch, dot, color, extra=()):
    for d in "0123456789":
        save(glyph_img(G[d], pitch, dot, color), f"{name}/{d}.png")
    for key, ch in extra:
        save(glyph_img(G[ch], pitch, dot, color), f"{name}/{key}.png")
    save(glyph_img(text_rows("--"), pitch, dot, color), f"{name}/none.png")
    metrics[name.upper() + "_SPACE"] = round(2 * pitch - dot)
    metrics[name.upper() + "_H"] = Image.open(os.path.join(A, f"{name}/0.png")).height

digit_set("hr", 3.7, 3.3, WHITE)
digit_set("st", 2.1, 1.9, WHITE)
digit_set("pl", PL_P, PL_D, WHITE, extra=[("minus", "-")])
# units: a clear gap (2 dot columns) is baked in front so they never touch the number
save(combine([gap(2 * PL_P), glyph_img(G["%"], PL_P, PL_D, WHITE)], 0), "pl/pct.png")
save(combine([gap(1.5 * PL_P), glyph_img(G["°"], PL_P, PL_D, WHITE), glyph_img(G["C"], PL_P, PL_D, WHITE)], round(2 * PL_P - PL_D)), "pl/degc.png")

# ---------------- labels & icons ----------------
LBL_P, LBL_D = 1.8, 1.6
save(glyph_img(text_rows("bpm"), LBL_P, LBL_D, GREY), "label/bpm.png")
save(glyph_img(text_rows("steps"), LBL_P, LBL_D, GREY), "label/steps.png")
HEART = [".##...##.", "#..#.#..#", "#...#...#", "#.......#", ".#.....#.", "..#...#..", "...#.#...", "....#...."]
WALK = ["....##...", "....##...", "...##....", "..####...", ".#.##.#..", "#..##..#.", "...##....", "..#..#...", ".#....#..", "#......#."]
save(glyph_img(HEART, 2.0, 1.7, WHITE), "icon/heart.png")
save(glyph_img(WALK, 1.7, 1.4, WHITE), "icon/walk.png")
# battery: outline + 4 bars filled by level (1 bar = low, orange)
def battery(bars):
    rows = []
    for r in range(7):
        line = ""
        for c in range(16):
            if c == 15: ch = "#" if 2 <= r <= 4 else "."
            elif r in (0, 6): ch = "#" if c <= 14 else "."
            elif c in (0, 14): ch = "#"
            elif 2 <= r <= 4 and c >= 2 and (c - 2) % 3 != 2 and (c - 2) // 3 < bars: ch = "B"
            else: ch = "."
            line += ch
        rows.append(line)
    out = glyph_img([l.replace("B", ".") for l in rows], 1.6, 1.35, WHITE)
    fill = glyph_img([l.replace("#", ".").replace("B", "#") for l in rows], 1.6, 1.35, ORANGE if bars <= 1 else WHITE)
    out.alpha_composite(fill); return out
for k in range(5):
    save(battery(k), f"batt/{k}.png")

# ---------------- weather: dedicated icon + word, 29 conditions (watch's own order) ----------------
from icons_wx import WX, WEATHER
for i, (icon, word) in enumerate(WEATHER):
    ic = glyph_img(WX[icon], 1.9, 1.55, WHITE)
    tx = glyph_img(text_rows(word), PL_P, PL_D, WHITE)
    save(combine([ic, tx], 7), f"weather/{i}.png")
# contact sheet for checking
sheet = Image.new("RGBA", (6 * 130, 3 * 60), (0, 0, 0, 255))
for k, name in enumerate(WX):
    ic = glyph_img(WX[name], 2.6 * 2, 2.1 * 2, WHITE)
    sheet.alpha_composite(ic, ((k % 6) * 130 + 40, (k // 6) * 60 + 6))
sheet.save("/tmp/wx_sheet.png")
metrics["WEATHER_H"] = Image.open(os.path.join(A, "weather/3.png")).height

# ---------------- rings ----------------
R_SIZE = 104
def ring_base():
    im = Image.new("RGBA", (R_SIZE * SS, R_SIZE * SS), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)

# heart-rate ring: thin grey circle + orange accent dots at 7 o'clock (like the design)
im, d = ring_base(); c = R_SIZE * SS / 2; r = (R_SIZE / 2 - 3) * SS
d.ellipse((c - r, c - r, c + r, c + r), outline=RING, width=int(1.5 * SS))
for k, ang in enumerate([215, 222]):
    a = math.radians(ang - 90); x = c + r * math.cos(a); y = c + r * math.sin(a); rr = 2.1 * SS
    d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=ORANGE)
save(im.resize((R_SIZE, R_SIZE), Image.LANCZOS), "ring/hr.png")

# step ring: 30 ticks, orange ticks show progress to the goal (31 images, 0..30 lit)
TICKS = 30
for lit in range(TICKS + 1):
    im, d = ring_base(); c = R_SIZE * SS / 2
    for t in range(TICKS):
        a = math.radians(t * 360 / TICKS - 90)
        r1, r2 = (R_SIZE / 2 - 10) * SS, (R_SIZE / 2 - 3) * SS
        col = ORANGE if t < lit else TICK
        d.line((c + r1 * math.cos(a), c + r1 * math.sin(a), c + r2 * math.cos(a), c + r2 * math.sin(a)), fill=col, width=int(2.6 * SS))
    save(im.resize((R_SIZE, R_SIZE), Image.LANCZOS), f"ring/st{lit}.png")
metrics["RING"] = R_SIZE

# ---------------- pills (dotted outline) ----------------
def pill(w, h):
    im = Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = h / 2; step = 4.2; rr = 0.75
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
save(pill(108, 30), "pill/top.png")
save(pill(190, 32), "pill/bottom.png")

save(Image.new("RGBA", (4, 4), (0, 0, 0, 0)), "empty.png")

def size(rel):
    return Image.open(os.path.join(A, rel)).size
R = R_SIZE
HR_C, ST_C = (82, 160), (82, 292)
TP = (141, 26, 108, 30)
BP = (100, 400, 190, 32)
bw, bh = size("batt/0.png"); hw, hh = size("icon/heart.png"); ww, wh = size("icon/walk.png")
lb, ls = size("label/bpm.png"), size("label/steps.png")
L = {
    "TIME_X": 205, "HOUR_Y": 112, "MIN_Y": 245,
    "HR_RING": [HR_C[0] - R // 2, HR_C[1] - R // 2], "ST_RING": [ST_C[0] - R // 2, ST_C[1] - R // 2],
    "HEART": [HR_C[0] - hw // 2, HR_C[1] - 38], "HR_VAL": [HR_C[0] - 45, HR_C[1] - 14, 90],
    "BPM": [HR_C[0] - lb[0] // 2, HR_C[1] + 16],
    "WALK": [ST_C[0] - ww // 2, ST_C[1] - 38], "ST_VAL": [ST_C[0] - 45, ST_C[1] - 8, 90],
    "STEPS": [ST_C[0] - ls[0] // 2, ST_C[1] + 12],
    "TOP_PILL": [TP[0], TP[1]], "BATT": [TP[0] + 16, TP[1] + (TP[3] - bh) // 2], "BATT_VAL": [TP[0] + 16 + bw + 7, TP[1] + (TP[3] - metrics["PL_H"]) // 2, 60],
    "BOT_PILL": [BP[0], BP[1]], "TEMP": [BP[0] + 4, BP[1] + (BP[3] - metrics["PL_H"]) // 2, 64],
    "WX": [BP[0] + 75, BP[1] + (BP[3] - metrics["PL_H"]) // 2],
    "HR_TAP": [HR_C[0] - R // 2, HR_C[1] - R // 2, R, R], "ST_TAP": [ST_C[0] - R // 2, ST_C[1] - R // 2, R, R],
    "WX_TAP": [BP[0], BP[1] - 6, BP[2], BP[3] + 12],
}
metrics.update(L)
json.dump(metrics, open(os.path.join(ROOT, "layout.json"), "w"), indent=1)

with open(os.path.join(ROOT, "watchface", "metrics.js"), "w") as f:
    f.write("// generated by gen_assets.py\n")
    for k, v in metrics.items():
        f.write(f"export const {k} = {json.dumps(v)}\n")
print(metrics)
