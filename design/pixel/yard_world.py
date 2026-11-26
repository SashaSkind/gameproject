"""Pixel-art backyard drawn to the game's world layout (960x820), plus the props that need depth.

Writes public/assets/yard/: ground.png and one PNG per prop.
Layout numbers match src/scenes/BackyardScene.ts (house, patio, pool, wall, gate...).
"""
from PIL import Image
import random, math, sys, os

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def hx(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


OUTLINE = hx('#2b2118')


class Pix:
    def __init__(self, w, h, fill=(0, 0, 0, 0)):
        self.im = Image.new('RGBA', (w, h), fill)
        self.P = self.im.load()
        self.w, self.h = w, h
        self.shadowed = set()

    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.P[x, y] = c if isinstance(c, tuple) else hx(c)

    def rect(self, x0, y0, x1, y1, c):
        c = c if isinstance(c, tuple) else hx(c)
        for y in range(max(0, int(y0)), min(self.h, int(y1) + 1)):
            for x in range(max(0, int(x0)), min(self.w, int(x1) + 1)):
                self.P[x, y] = c

    def disc(self, cx, cy, r, c, sy=1.0):
        c = c if isinstance(c, tuple) else hx(c)
        for y in range(int(cy - r * sy) - 1, int(cy + r * sy) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                if 0 <= x < self.w and 0 <= y < self.h and ((x - cx) / r) ** 2 + ((y - cy) / (r * sy)) ** 2 <= 1:
                    self.P[x, y] = c

    def shade(self, cx, cy, rx, ry, k=0.72):
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                if 0 <= x < self.w and 0 <= y < self.h and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    r, g, b, a = self.P[x, y]
                    if a == 0:
                        self.P[x, y] = (0, 0, 0, 60)
                        self.shadowed.add((x, y))
                    else:
                        self.P[x, y] = (int(r * k), int(g * k), int(b * k * 1.05), a)

    def outline(self):
        src = self.im.copy()
        S = src.load()

        def solid(x, y):
            return 0 <= x < self.w and 0 <= y < self.h and (x, y) not in self.shadowed and S[x, y][3] > 200

        for y in range(self.h):
            for x in range(self.w):
                if solid(x, y):
                    continue
                if solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1):
                    self.P[x, y] = OUTLINE

    def save(self, name):
        self.im.save(os.path.join(OUT, name + '.png'))


G = [hx('#5fa043'), hx('#67a948'), hx('#579a3d')]
GL, GD = hx('#86c45a'), hx('#47862f')


def grass(p, x0, y0, x1, y1, seed=1, flowers=True):
    r = random.Random(seed)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            p.px(x, y, G[(x // 3 + y // 5 + r.randint(0, 2)) % 3] if r.random() < 0.9 else G[0])
    for _ in range((x1 - x0) * (y1 - y0) // 5000):
        cx, cy, rr = r.randint(x0, x1), r.randint(y0, y1), r.randint(10, 22)
        for yy in range(cy - rr, cy + rr):
            for xx in range(cx - rr * 2, cx + rr * 2):
                if x0 <= xx <= x1 and y0 <= yy <= y1 and ((xx - cx) / (rr * 2)) ** 2 + ((yy - cy) / rr) ** 2 < 1 and (xx + yy) % 2 == 0:
                    p.px(xx, yy, G[2])
    for _ in range((x1 - x0) * (y1 - y0) // 40):
        x, y = r.randint(x0, x1), r.randint(y0, y1)
        p.px(x, y, GD); p.px(x + 1, y - 1, GD); p.px(x + 2, y, GD); p.px(x + 1, y - 2, GL)
    if flowers:
        for _ in range((x1 - x0) * (y1 - y0) // 2600):
            x, y = r.randint(x0, x1), r.randint(y0, y1)
            c = r.choice([hx('#ffffff'), hx('#ffd35a'), hx('#f6a6c1')])
            p.px(x, y, c); p.px(x + 1, y, c); p.px(x, y + 1, c); p.px(x + 1, y + 1, c); p.px(x, y - 1, GL)


def tree(p, cx, cy, r, dark='#2c6a2e', mid='#3f8f3a', light='#5fae45', hi='#8fd060', trunk=True, seed=3):
    rr = random.Random(seed)
    if trunk:
        p.shade(cx + 4, cy + r + 2, r * 0.9, r * 0.35)
        p.rect(cx - 3, cy + r - 8, cx + 2, cy + r + 2, '#6e4a2a'); p.rect(cx - 3, cy + r - 8, cx - 2, cy + r + 2, '#8a603a')
        p.rect(cx + 1, cy + r - 8, cx + 2, cy + r + 2, '#52361e')
    blobs = [(0, 0, 1.0), (-0.55, 0.15, 0.62), (0.55, 0.15, 0.62), (0, -0.45, 0.62), (-0.3, 0.45, 0.6), (0.35, 0.45, 0.6)]
    for (ox, oy, s) in blobs:
        p.disc(cx + ox * r, cy + oy * r, r * s + 1, '#1f4d24')
    for (ox, oy, s) in blobs:
        p.disc(cx + ox * r, cy + oy * r, r * s, dark)
    for (ox, oy, s) in [(-0.15, -0.1, 0.78), (-0.55, 0.05, 0.5), (0.4, 0.0, 0.5), (-0.05, -0.5, 0.5)]:
        p.disc(cx + ox * r, cy + oy * r, r * s, mid)
    for (ox, oy, s) in [(-0.3, -0.3, 0.45), (-0.6, -0.05, 0.28), (0.15, -0.55, 0.3)]:
        p.disc(cx + ox * r, cy + oy * r, r * s, light)
    for _ in range(int(r * 1.6)):
        a = rr.random() * math.pi * 2; d = rr.random() * r * 0.8
        x, y = int(cx + math.cos(a) * d - r * 0.2), int(cy + math.sin(a) * d * 0.8 - r * 0.25)
        p.px(x, y, hi); p.px(x + 1, y, light)
    for _ in range(int(r * 1.2)):
        a = rr.random() * math.pi * 2; d = rr.random() * r * 0.9
        p.px(int(cx + math.cos(a) * d + r * 0.1), int(cy + math.sin(a) * d * 0.8 + r * 0.3), '#1f4d24')


def bush(p, cx, cy, r, seed=5):
    tree(p, cx, cy, r, dark='#2f6e30', mid='#45923e', light='#68b552', hi='#9ad86a', trunk=False, seed=seed)


def pine(p, cx, cy, s, seed=1):
    p.rect(cx - 2, cy - 4, cx + 2, cy + 6, '#5a3424')
    for (half, top) in ((s * 0.9, s * 1.6), (s * 0.75, s * 2.4), (s * 0.55, s * 3.1)):
        for y in range(int(cy - top), int(cy - top + s * 1.3)):
            w = half * (y - (cy - top)) / (s * 1.3)
            for x in range(int(cx - w), int(cx + w) + 1):
                p.px(x, y, '#2f6a3a' if x < cx else '#24583a')
        p.px(int(cx - half * 0.3), int(cy - top + s * 0.8), '#4f9a5a')


def stone_tiles(p, x0, y0, x1, y1, size=16, base='#d6c9b0', seed=9):
    r = random.Random(seed)
    p.rect(x0, y0, x1, y1, '#9c907c')
    b = hx(base)
    for ty in range(y0, y1, size):
        off = (size // 2) if ((ty - y0) // size) % 2 else 0
        for tx in range(x0 - off, x1, size):
            v = r.randint(-12, 12)
            c = (b[0] + v, b[1] + v, b[2] + v, 255)
            ax0, ax1 = max(tx + 1, x0), min(tx + size - 1, x1)
            ay0, ay1 = ty + 1, min(ty + size - 1, y1)
            if ax0 > ax1:
                continue
            p.rect(ax0, ay0, ax1, ay1, c)
            p.rect(ax0, ay0, ax1, ay0, (min(255, c[0] + 20), min(255, c[1] + 20), min(255, c[2] + 18), 255))
            p.rect(ax0, ay1, ax1, ay1, (c[0] - 22, c[1] - 22, c[2] - 22, 255))
            if r.random() < 0.3:
                cx, cy = r.randint(ax0, ax1), r.randint(ay0, ay1)
                p.px(cx, cy, (c[0] - 30, c[1] - 30, c[2] - 30, 255)); p.px(cx + 1, cy + 1, (c[0] - 30, c[1] - 30, c[2] - 30, 255))


def timber_wall(p, x0, x1, y, gaps=()):
    """A landscape-timber retaining wall (two stacked beams) with openings for steps."""
    for x in range(x0, x1 + 1):
        if any(a <= x <= b for a, b in gaps):
            continue
        p.px(x, y, '#c9a874'); p.px(x, y + 1, '#b8945e'); p.px(x, y + 2, '#a8844e'); p.px(x, y + 3, '#8a6a3e')
        p.px(x, y + 4, '#b8945e'); p.px(x, y + 5, '#a8844e'); p.px(x, y + 6, '#8a6a3e'); p.px(x, y + 7, '#5a4228')
        p.px(x, y + 8, '#3a2a1a')
    for x in range(x0 + 20, x1, 48):
        if any(a - 6 <= x <= b + 6 for a, b in gaps):
            continue
        p.rect(x, y, x + 1, y + 7, '#6e5434')


def path_stone(p, cx, cy, r=7):
    p.disc(cx, cy, r, '#7d7468', 0.6); p.disc(cx, cy - 0.5, r - 1, '#cfc4b2', 0.6); p.disc(cx - 1, cy - 1.5, r * 0.4, '#e6ddcd', 0.6)


# ===================== ground =====================
W, H = 960, 820
g = Pix(W, H)
grass(g, 0, 0, W - 1, H - 1, 1)

# streets and sidewalks (north and east)
g.rect(0, 0, W - 1, 45, '#4b4d52')
g.rect(914, 0, W - 1, H - 1, '#4b4d52')
rr = random.Random(2)
for _ in range(900):
    x, y = rr.randint(0, W - 1), rr.randint(0, 45)
    g.px(x, y, '#55575c')
for _ in range(500):
    x, y = rr.randint(914, W - 1), rr.randint(0, H - 1)
    g.px(x, y, '#55575c')
for x in range(10, 900, 40):
    g.rect(x, 21, x + 19, 23, '#f2e6a6')
for y in range(60, H, 40):
    g.rect(935, y, 937, y + 19, '#f2e6a6')
g.rect(0, 46, 913, 57, '#d8d4c8'); g.rect(902, 46, 913, H - 1, '#d8d4c8')
for x in range(0, 914, 12):
    g.rect(x, 46, x, 57, '#c4c0b4')
for y in range(58, H, 12):
    g.rect(902, y, 913, y, '#c4c0b4')
g.rect(0, 57, 901, 58, '#a8a498'); g.rect(901, 58, 902, H - 1, '#a8a498')

# curved garden bed at the front corner
bed = [(660, 64), (780, 70), (880, 110), (894, 166)]
for t in [i / 80 for i in range(81)]:
    x = (1 - t) ** 3 * bed[0][0] + 3 * (1 - t) ** 2 * t * bed[1][0] + 3 * (1 - t) * t ** 2 * bed[2][0] + t ** 3 * bed[3][0]
    y = (1 - t) ** 3 * bed[0][1] + 3 * (1 - t) ** 2 * t * bed[1][1] + 3 * (1 - t) * t ** 2 * bed[2][1] + t ** 3 * bed[3][1]
    g.disc(x, y, 8, '#6e4a2a'); g.disc(x, y - 1, 6, '#8a603a')
    if int(t * 80) % 3 == 0:
        g.px(x, y - 3, random.Random(int(t * 999)).choice(['#f26b8a', '#ffd35a', '#ffffff', '#b58cf0']))

# winding stone path from the sidewalk to the front door
path = [(470, 58), (520, 100), (330, 120), (352, 170)]
for i in range(26):
    t = i / 25
    x = (1 - t) ** 3 * path[0][0] + 3 * (1 - t) ** 2 * t * path[1][0] + 3 * (1 - t) * t ** 2 * path[2][0] + t ** 3 * path[3][0]
    y = (1 - t) ** 3 * path[0][1] + 3 * (1 - t) ** 2 * t * path[1][1] + 3 * (1 - t) * t ** 2 * path[2][1] + t ** 3 * path[3][1]
    path_stone(g, x, y, 8)

# driveway
g.rect(700, 170, 913, 261, '#b8b2a6')
for x in range(730, 914, 40):
    g.rect(x, 170, x, 261, '#a29c90')
for _ in range(300):
    g.px(rr.randint(700, 913), rr.randint(170, 261), '#aca698')
g.rect(700, 170, 700, 261, '#8f897e')

# house: hip roof with solar panels, south wall with windows and doors
HX0, HY0, HX1, HY1 = 60, 170, 640, 430
g.rect(HX0 - 3, HY0 - 3, HX1 + 3, HY1 + 2, '#2f3646')
g.rect(HX0, HY0, HX1, HY1, '#6b7a90')
mid = (HY0 + HY1) // 2
for y in range(HY0, HY1 + 1):
    inset = int(120 * (1 - abs(y - mid) / ((HY1 - HY0) / 2)))
    for x in range(HX0, HX0 + max(0, inset)):
        g.px(x, y, '#5c6a80')
    for x in range(HX1 - max(0, inset), HX1 + 1):
        g.px(x, y, '#55637a')
g.rect(HX0 + 120, HY0, HX1 - 120, mid - 2, '#7d8ca3')
g.rect(HX0 + 120, mid - 2, HX1 - 120, mid, '#8e9db4')
for y in range(HY0 + 3, HY1, 5):
    for x in range(HX0, HX1 + 1):
        r, gg, b, a = g.P[x, y]
        g.P[x, y] = (r - 12, gg - 12, b - 10, 255)
    for x in range(HX0 + ((y // 5) % 2) * 4, HX1, 8):
        g.px(x, y + 1, '#56647a'); g.px(x, y + 2, '#56647a')
for row in range(3):
    for col in range(9):
        x0 = 200 + col * 26
        y0 = mid + 14 + row * 30
        g.rect(x0 - 1, y0 - 1, x0 + 23, y0 + 26, '#1b2440')
        g.rect(x0, y0, x0 + 22, y0 + 25, '#26345a')
        for gx in range(x0 + 5, x0 + 22, 5):
            g.rect(gx, y0, gx, y0 + 25, '#34487a')
        for gy in range(y0 + 6, y0 + 25, 6):
            g.rect(x0, gy, x0 + 22, gy, '#34487a')
        for k in range(8):
            g.px(x0 + 2 + k, y0 + 1 + k, '#6f8fd0'); g.px(x0 + 3 + k, y0 + 1 + k, '#4f6fb0')
g.rect(150, 210, 172, 236, '#3a2a22'); g.rect(151, 211, 171, 235, '#a0503a'); g.rect(151, 211, 171, 214, '#c06848')
for y in range(217, 235, 4):
    g.rect(151, y, 171, y, '#7a3a28')
# the wing that runs south along the west side, next to the pool
WX0, WX1, WYB = 60, 190, 596
g.rect(WX0 - 3, HY1 - 2, WX1 + 3, WYB + 2, '#2f3646')
g.rect(WX0, HY1 - 2, WX1, WYB, '#6b7a90')
for y in range(HY1, WYB, 5):
    g.rect(WX0, y, WX1, y, '#5f6d82')
    for x in range(WX0 + ((y // 5) % 2) * 4, WX1, 8):
        g.px(x, y + 1, '#56647a'); g.px(x, y + 2, '#56647a')
g.rect(WX0, HY1 - 2, WX0 + 50, WYB, '#5c6a80')
g.rect((WX0 + WX1) // 2 - 1, HY1 + 10, (WX0 + WX1) // 2 + 1, WYB - 30, '#8e9db4')
for row in range(2):
    for col in range(2):
        x0 = 120 + col * 30
        y0 = 470 + row * 34
        g.rect(x0 - 1, y0 - 1, x0 + 25, y0 + 29, '#1b2440'); g.rect(x0, y0, x0 + 24, y0 + 28, '#26345a')
        for gy in range(y0 + 7, y0 + 28, 7):
            g.rect(x0, gy, x0 + 24, gy, '#34487a')
        for k in range(8):
            g.px(x0 + 2 + k, y0 + 1 + k, '#6f8fd0')
g.rect(WX0, WYB + 1, WX1, WYB + 30, '#efe3cc')
for y in range(WYB + 5, WYB + 30, 4):
    g.rect(WX0, y, WX1, y, '#dccdb2')
g.rect(WX0, WYB + 1, WX1, WYB + 3, '#8b8070')
g.rect(WX1 + 1, HY1 + 30, WX1 + 3, WYB + 30, '#d6c7aa')
WY0, WY1 = 431, 462
g.rect(WX1 + 1, WY0, HX1, WY1, '#efe3cc')
for y in range(WY0 + 4, WY1, 4):
    g.rect(WX1 + 1, y, HX1, y, '#dccdb2')
g.rect(WX1 + 1, WY0, HX1, WY0 + 2, '#8b8070')
g.rect(WX1 + 1, WY1 - 1, HX1, WY1, '#bfae92')


def window(x, y, w=30, h=16):
    g.rect(x - 1, y - 1, x + w, y + h, '#5a4a3a'); g.rect(x, y, x + w - 1, y + h - 1, '#ffffff')
    g.rect(x + 2, y + 2, x + w - 3, y + h - 3, '#6fa8cc'); g.rect(x + 2, y + 2, x + w - 3, y + 4, '#a8d4ec')
    g.rect(x + w // 2, y, x + w // 2, y + h - 1, '#ffffff'); g.px(x + 5, y + 6, '#dff2ff'); g.px(x + 6, y + 5, '#dff2ff')


for x in (240, 360, 440, 500):
    window(x, 439)
for x in (80, 140):
    window(x, 604, 26, 14)
g.rect(545, 436, 569, 462, '#4a3424'); g.rect(546, 437, 568, 462, '#9a6a44'); g.rect(549, 440, 565, 449, '#b07c50'); g.rect(549, 452, 565, 460, '#b07c50'); g.px(564, 450, '#ffd35a')
g.rect(583, 435, 627, 461, '#5a4a3a'); g.rect(584, 436, 626, 461, '#8fb3c9'); g.rect(605, 436, 605, 461, '#ffffff'); g.rect(584, 436, 626, 438, '#cfe6f2')
# flower beds along the front of the house
for (bx0, bx1) in ((70, 300), (390, 620)):
    g.rect(bx0, 152, bx1, 166, '#6e4a2a'); g.rect(bx0, 152, bx1, 153, '#8a603a')
    rf = random.Random(bx0)
    for x in range(bx0 + 4, bx1 - 2, 6):
        g.disc(x, 156, 3.2, '#3f8f3a'); g.disc(x - 1, 155, 1.6, '#5fae45')
        g.px(x, 153, rf.choice(['#f26b8a', '#ffd35a', '#ffffff', '#b58cf0'])); g.px(x + 1, 153, rf.choice(['#f26b8a', '#ffd35a']))

# patio, the pool deck, and the pool
stone_tiles(g, 640, 300, 880, 470, 16, '#d6c9b0', 11)
g.rect(640, 300, 880, 300, '#8a7e6a'); g.rect(880, 300, 880, 470, '#8a7e6a')
stone_tiles(g, 636, 486, 844, 624, 12, '#e0d6c2', 13)
stone_tiles(g, 680, 468, 840, 488, 12, '#e0d6c2', 14)
PX0, PY0, PX1, PY1 = 650, 500, 830, 610
g.rect(PX0 - 3, PY0 - 3, PX1 + 3, PY1 + 3, '#3a6a8a')
g.rect(PX0 - 2, PY0 - 2, PX1 + 2, PY1 + 2, '#f0ece4')
g.rect(PX0, PY0, PX1, PY1, '#3d97d6')
g.rect(PX0, PY0, PX1, PY0 + 5, '#2a72b0')
g.rect(PX0, PY0, PX0 + 3, PY1, '#2f82c0')
rw = random.Random(21)
for _ in range(60):
    x, y = rw.randint(PX0 + 8, PX1 - 16), rw.randint(PY0 + 10, PY1 - 6)
    g.rect(x, y, x + rw.randint(4, 10), y, '#8fd0f2'); g.px(x + 2, y - 1, '#cdeefc')
g.rect(PX1 - 28, PY0 + 3, PX1 - 4, PY0 + 6, '#9fdcf6'); g.rect(PX1 - 28, PY0 + 10, PX1 - 4, PY0 + 13, '#9fdcf6')
# stepping stones from the pool deck down to the gate
for (x, y) in ((758, 632), (766, 642)):
    path_stone(g, x, y, 6)

# west hedge
g.rect(0, 58, 27, H - 1, '#2f6e30')
for y in range(64, H, 18):
    bush(g, 13, y, 12, seed=y)
# east fence (gap for the driveway)
for y in list(range(60, 168, 16)) + list(range(264, 800, 16)):
    g.rect(894, y, 900, y + 12, '#6e4a2a'); g.rect(895, y, 899, y + 11, '#a07450'); g.rect(895, y, 896, y + 11, '#b8875c')
for (y0, y1) in ((62, 168), (264, 800)):
    g.rect(894, y0 + 4, 900, y0 + 5, '#8f6a48')
    for y in range(y0 + 4, y1, 16):
        g.rect(892, y + 3, 902, y + 4, '#8f6a48')

# the low planter wall south of the pool, with the gate gap
for x in range(28, 896, 8):
    if 742 <= x < 782:
        continue
    g.rect(x, 650, x + 7, 663, '#6e747a'); g.rect(x + 1, 651, x + 6, 662, '#a8a39a'); g.rect(x + 1, 651, x + 6, 652, '#c6c0b4')
g.rect(28, 647, 895, 649, '#5a9a40')
for x in range(28, 896, 6):
    if 740 <= x < 784:
        continue
    g.disc(x + 3, 648, 2.5, '#4f8a3a')
g.rect(742, 650, 781, 663, '#7a5a38')
# the slope down to the creek: dark soil, steps through the gate, dense trees, the creek fence and water
g.rect(0, 664, 913, H - 1, '#3d5a34')
for y in range(668, H, 8):
    for x in range(0, 914, 2):
        if (x + y) % 6 == 0:
            g.px(x, y, '#34502e')
for i in range(9):
    sy = 668 + i * 12
    g.rect(748 + (i % 3) * 2, sy, 776 + (i % 3) * 2, sy + 6, '#8a7a62'); g.rect(748 + (i % 3) * 2, sy, 776 + (i % 3) * 2, sy, '#a8987c')
rs = random.Random(31)
# mulch beds and the first timber terrace walls going down toward the creek
g.rect(0, 664, 913, H - 1, '#5a3e2a')
for _ in range(2600):
    g.px(rs.randint(0, 913), rs.randint(664, H - 1), rs.choice(['#6e4a32', '#4a3222', '#7a5438']))
for wy in (700, 748):
    timber_wall(g, 0, 913, wy, gaps=[(746, 778)])
for i in range(4):
    sy = 664 + i * 12
    g.rect(748, sy, 776, sy + 6, '#a8875a'); g.rect(748, sy, 776, sy, '#c9a874')
for (sx, sy) in ((748, 712), (748, 724), (748, 736), (748, 760), (748, 772), (748, 784)):
    g.rect(sx, sy, sx + 28, sy + 6, '#a8875a'); g.rect(sx, sy, sx + 28, sy, '#c9a874')
for _ in range(40):
    x, y = rs.randint(10, 900), rs.choice([680, 690, 724, 734, 772, 782])
    if abs(x - 762) < 34:
        continue
    bush(g, x, y, rs.randint(5, 8), seed=x + y)
    if rs.random() < 0.25:
        g.disc(x + 6, y - 2, 4, '#c8503a'); g.disc(x + 5, y - 3, 2, '#e8704a')
for x in range(10, 912, 70):
    if abs(x - 762) < 60:
        continue
    tree(g, x + rs.randint(-10, 10), 800, rs.randint(14, 18), dark='#2a5a2e', mid='#367a3a', light='#4f9a4a', hi='#78c060', trunk=False, seed=x)
g.rect(0, 806, 913, H - 1, '#3d7fa6')
for x in range(0, 914, 10):
    g.rect(x, 790, x + 3, 806, '#7a5a40')
g.rect(0, 794, 913, 796, '#8f6a48')
g.save('ground')

# ===================== props with depth =====================
p = Pix(96, 104); tree(p, 48, 44, 40, seed=31); p.save('tree-big')
p = Pix(64, 72); tree(p, 32, 30, 26, seed=7); p.save('tree-mid')
p = Pix(32, 26); bush(p, 16, 13, 12, seed=9); p.save('bush')


def umbrella(name):
    p = Pix(48, 48)
    cx, cy = 24, 20
    p.shade(cx + 7, cy + 18, 16, 6, 0.75)
    p.rect(cx - 1, cy, cx, cy + 22, '#8a8a84')
    for y in range(cy - 14, cy + 15):
        for x in range(cx - 18, cx + 19):
            d = abs(x - cx) + abs(y - cy) * 1.25
            if d <= 20 and abs(x - cx) <= 16 and abs(y - cy) <= 13:
                p.px(x, y, '#e6e8ec' if (x > cx and y > cy) else '#ffffff')
    for k in range(-15, 16):
        p.px(cx + k, cy, '#d4d6dc')
    for k in range(-12, 13):
        p.px(cx, cy + k, '#d4d6dc')
    p.disc(cx, cy, 1.6, '#8a8a84')
    p.outline()
    p.save(name)


umbrella('umbrella')
p = Pix(20, 44)
p.rect(1, 1, 18, 42, '#b9b2a6'); p.rect(2, 2, 17, 41, '#fbf8f0'); p.rect(2, 2, 17, 12, '#ffffff'); p.rect(2, 13, 17, 13, '#d8d2c4')
for y in range(18, 40, 6):
    p.rect(3, y, 16, y, '#ece6da')
p.outline(); p.save('lounger')
p = Pix(56, 48)
p.shade(29, 30, 20, 11, 0.8)
for (x, y) in ((28, 7), (28, 41), (7, 24), (49, 24)):
    p.rect(x - 6, y - 6, x + 6, y + 6, '#4a3a2c'); p.rect(x - 5, y - 5, x + 5, y + 5, '#e8dcc6'); p.rect(x - 5, y - 5, x + 5, y - 3, '#ffffff')
p.disc(28, 24, 13, '#4a3424'); p.disc(28, 23, 12, '#9a6a44'); p.disc(25, 20, 5, '#b07c50'); p.disc(28, 23, 3, '#6aa84f')
p.outline(); p.save('patio-set')
p = Pix(70, 40)
p.shade(37, 33, 32, 6, 0.75)
p.rect(3, 4, 66, 33, '#9aa3ad'); p.rect(4, 5, 65, 10, '#b7c0c9')
p.rect(14, 7, 24, 30, '#2f3a46'); p.rect(46, 7, 54, 30, '#2f3a46'); p.rect(25, 7, 45, 30, '#b7c0c9'); p.rect(26, 8, 44, 10, '#d0d7de')
p.rect(64, 7, 66, 12, '#fff4c2'); p.rect(64, 25, 66, 30, '#fff4c2'); p.rect(3, 7, 4, 12, '#d65a4a'); p.rect(3, 25, 4, 30, '#d65a4a')
p.rect(10, 2, 18, 3, '#222222'); p.rect(50, 2, 58, 3, '#222222'); p.rect(10, 34, 18, 35, '#222222'); p.rect(50, 34, 58, 35, '#222222')
p.outline(); p.save('car')
p = Pix(48, 48)
p.shade(26, 44, 22, 4, 0.75)
p.rect(4, 18, 43, 44, '#8b6a4c')
for x in range(6, 43, 5):
    p.rect(x, 18, x, 44, '#7a5a3e')
p.rect(18, 26, 29, 44, '#5a3a24'); p.rect(19, 27, 28, 44, '#6e4a2a'); p.px(27, 36, '#ffd35a')
p.rect(1, 6, 46, 20, '#5f6b74'); p.rect(1, 6, 46, 10, '#76838d')
for x in range(3, 46, 6):
    p.rect(x, 11, x, 20, '#56616a')
p.outline(); p.save('shed')
p = Pix(44, 18)
for x in range(4, 40, 6):
    p.rect(x, 2, x + 3, 16, '#a07450'); p.rect(x, 2, x, 16, '#b8875c')
p.rect(2, 6, 41, 7, '#6e4a2a'); p.rect(2, 12, 41, 13, '#6e4a2a'); p.px(36, 9, '#ffd35a')
p.outline(); p.save('gate')
p = Pix(44, 18)
p.rect(2, 2, 6, 16, '#a07450'); p.rect(37, 2, 41, 16, '#a07450')
p.outline(); p.save('gate-open')
p = Pix(14, 10)
p.disc(7, 6, 6, '#3d6fb0', 0.55); p.disc(7, 5.5, 4.5, '#8fd3ff', 0.5)
p.outline(); p.save('bowl')
p = Pix(8, 8)
p.disc(4, 4, 3, '#d4e84a'); p.px(3, 3, '#ffffff')
p.outline(); p.save('ball')


def shrine(name, state):
    p = Pix(40, 52)
    x, y = 4, 6
    p.shade(x + 16, y + 42, 18, 4, 0.7)
    p.rect(x, y + 8, x + 32, y + 40, '#9aa0a6')
    for by in range(y + 8, y + 40, 5):
        for bx in range(x + (4 if (by // 5) % 2 else 0), x + 32, 8):
            p.rect(bx, by, bx, by + 4, '#6e747a')
        p.rect(x, by, x + 32, by, '#6e747a')
    p.rect(x + 8, y + 16, x + 24, y + 40, '#20242c')
    p.disc(x + 16, y + 16, 8, '#20242c')
    p.rect(x - 3, y + 2, x + 35, y + 8, '#b8bec4'); p.rect(x - 3, y + 2, x + 35, y + 3, '#d4d8dc')
    p.rect(x + 13, y - 3, x + 19, y + 2, '#b8bec4')
    if state == 'open':
        for yy in range(y + 9, y + 41):
            for xx in range(x + 8, x + 25):
                if p.P[xx, yy][:3] == hx('#20242c')[:3]:
                    d = math.hypot(xx - (x + 16), (yy - (y + 26)) * 0.7)
                    t = max(0, 1 - d / 13)
                    p.P[xx, yy] = (int(40 + 120 * t), int(90 + 150 * t), int(170 + 85 * t), 255)
        for k in range(14):
            a = k * 0.9; d = 2 + k * 0.55
            p.px(x + 16 + math.cos(a) * d, y + 26 + math.sin(a) * d * 1.3, '#ffffff')
    elif state == 'locked':
        for yy in range(y + 9, y + 41):
            for xx in range(x + 8, x + 25):
                if p.P[xx, yy][:3] == hx('#20242c')[:3]:
                    d = math.hypot(xx - (x + 16), (yy - (y + 26)) * 0.7)
                    t = max(0, 1 - d / 13) * 0.6
                    p.P[xx, yy] = (int(40 + 120 * t), int(30 + 60 * t), int(60 + 130 * t), 255)
        p.rect(x + 13, y + 22, x + 19, y + 28, '#d8b04a'); p.rect(x + 14, y + 19, x + 18, y + 22, '#c0c6cc'); p.px(x + 16, y + 25, '#5a4a2a')
    else:
        rv = random.Random(len(name))
        for _ in range(40):
            xx, yy = rv.randint(x, x + 32), rv.randint(y + 2, y + 40)
            if xx < x + 8 or xx > x + 24 or yy < y + 10:
                p.px(xx, yy, '#4f8a3a'); p.px(xx, yy + 1, '#6aa84f')
    p.outline()
    p.save(name)


shrine('shrine-open', 'open')
shrine('shrine-locked', 'locked')
shrine('shrine-soon', 'soon')
print('ok')
