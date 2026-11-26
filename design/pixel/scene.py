"""Cozy 16-bit style pixel scenes: the backyard hub and the Pogonip night walk (480x288, 16px tiles)."""
from PIL import Image
import random, math, sys, os
D = sys.argv[1]
W, H = 480, 288
def hx(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)
im = Image.new('RGBA', (W, H), hx('#5fa043'))
P = im.load()
R = random.Random(7)
def px(x, y, c):
    if 0 <= x < W and 0 <= y < H: P[x, y] = c
def rect(x0, y0, x1, y1, c):
    for y in range(max(0, y0), min(H, y1 + 1)):
        for x in range(max(0, x0), min(W, x1 + 1)): P[x, y] = c
def disc(cx, cy, r, c, sy=1.0):
    for y in range(int(cy - r * sy) - 1, int(cy + r * sy) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            if ((x - cx) / r) ** 2 + ((y - cy) / (r * sy)) ** 2 <= 1: px(x, y, c)
def darken(x0, y0, x1, y1, k, sy=None):
    for y in range(max(0, y0), min(H, y1 + 1)):
        for x in range(max(0, x0), min(W, x1 + 1)):
            r, g, b, a = P[x, y]; P[x, y] = (int(r * k), int(g * k), int(b * k), a)
def shadow_ellipse(cx, cy, rx, ry, k=0.72):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if 0 <= x < W and 0 <= y < H and ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                r, g, b, a = P[x, y]; P[x, y] = (int(r * k), int(g * k), int(b * k * 1.05), a)

G = [hx('#5fa043'), hx('#67a948'), hx('#579a3d')]
GL, GD, GDD = hx('#86c45a'), hx('#47862f'), hx('#3a7128')
def grass(x0, y0, x1, y1, seed=1):
    r = random.Random(seed)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(x, y, G[(x // 3 + y // 5 + r.randint(0, 2)) % 3] if r.random() < 0.9 else G[0])
    for _ in range((x1 - x0) * (y1 - y0) // 40):
        x, y = r.randint(x0, x1), r.randint(y0, y1)
        px(x, y, GD); px(x + 1, y - 1, GD); px(x + 2, y, GD); px(x + 1, y - 2, GL)
    # soft darker patches so the lawn isn't flat
    for _ in range((x1 - x0) * (y1 - y0) // 5000):
        cx, cy, rr_ = r.randint(x0, x1), r.randint(y0, y1), r.randint(10, 22)
        for yy in range(cy - rr_, cy + rr_):
            for xx in range(cx - rr_ * 2, cx + rr_ * 2):
                if 0 <= xx < W and 0 <= yy < H and ((xx - cx) / (rr_ * 2)) ** 2 + ((yy - cy) / rr_) ** 2 < 1 and (xx + yy) % 2 == 0:
                    px(xx, yy, G[2])
    for _ in range((x1 - x0) * (y1 - y0) // 2400):
        x, y = r.randint(x0, x1), r.randint(y0, y1)
        c = r.choice([hx('#ffffff'), hx('#ffd35a'), hx('#f6a6c1')])
        px(x, y, c); px(x + 1, y, c); px(x, y + 1, c); px(x + 1, y + 1, c); px(x, y - 1, GL)

def tree(cx, cy, r, dark='#2c6a2e', mid='#3f8f3a', light='#5fae45', hi='#8fd060', trunk=True, seed=3):
    rr = random.Random(seed)
    if trunk:
        shadow_ellipse(cx + 4, cy + r + 2, r * 0.9, r * 0.35)
        rect(cx - 3, cy + r - 8, cx + 2, cy + r + 2, hx('#6e4a2a')); rect(cx - 3, cy + r - 8, cx - 2, cy + r + 2, hx('#8a603a'))
        rect(cx + 1, cy + r - 8, cx + 2, cy + r + 2, hx('#52361e'))
    # outline blob
    for (ox, oy, s) in [(0, 0, 1.0), (-0.55, 0.15, 0.62), (0.55, 0.15, 0.62), (0, -0.45, 0.62), (-0.3, 0.45, 0.6), (0.35, 0.45, 0.6)]:
        disc(cx + ox * r, cy + oy * r, r * s + 1, hx('#1f4d24'))
    for (ox, oy, s) in [(0, 0, 1.0), (-0.55, 0.15, 0.62), (0.55, 0.15, 0.62), (0, -0.45, 0.62), (-0.3, 0.45, 0.6), (0.35, 0.45, 0.6)]:
        disc(cx + ox * r, cy + oy * r, r * s, hx(dark))
    for (ox, oy, s) in [(-0.15, -0.1, 0.78), (-0.55, 0.05, 0.5), (0.4, 0.0, 0.5), (-0.05, -0.5, 0.5)]:
        disc(cx + ox * r, cy + oy * r, r * s, hx(mid))
    for (ox, oy, s) in [(-0.3, -0.3, 0.45), (-0.6, -0.05, 0.28), (0.15, -0.55, 0.3)]:
        disc(cx + ox * r, cy + oy * r, r * s, hx(light))
    for _ in range(int(r * 1.6)):
        a = rr.random() * math.pi * 2; d = rr.random() * r * 0.8
        x, y = int(cx + math.cos(a) * d - r * 0.2), int(cy + math.sin(a) * d * 0.8 - r * 0.25)
        px(x, y, hx(hi)); px(x + 1, y, hx(light))
    for _ in range(int(r * 1.2)):
        a = rr.random() * math.pi * 2; d = rr.random() * r * 0.9
        x, y = int(cx + math.cos(a) * d + r * 0.1), int(cy + math.sin(a) * d * 0.8 + r * 0.3)
        px(x, y, hx('#1f4d24'))

def bush(cx, cy, r, seed=5):
    tree(cx, cy, r, dark='#2f6e30', mid='#45923e', light='#68b552', hi='#9ad86a', trunk=False, seed=seed)

def stone_tiles(x0, y0, x1, y1, size=16, base='#c9bfae', seed=9):
    r = random.Random(seed)
    rect(x0, y0, x1, y1, hx('#9c907c'))
    for ty in range(y0, y1, size):
        off = (size // 2) if ((ty - y0) // size) % 2 else 0
        for tx in range(x0 - off, x1, size):
            v = r.randint(-12, 12); b = hx(base); c = (b[0] + v, b[1] + v, b[2] + v, 255)
            ax0, ax1 = max(tx + 1, x0), min(tx + size - 1, x1); ay0, ay1 = ty + 1, min(ty + size - 1, y1)
            if ax0 > ax1: continue
            rect(ax0, ay0, ax1, ay1, c)
            rect(ax0, ay0, ax1, ay0, (min(255, c[0] + 20), min(255, c[1] + 20), min(255, c[2] + 18), 255))
            rect(ax0, ay1, ax1, ay1, (c[0] - 22, c[1] - 22, c[2] - 22, 255))
            if r.random() < 0.3:
                cx, cy = r.randint(ax0, ax1), r.randint(ay0, ay1); px(cx, cy, (c[0] - 30, c[1] - 30, c[2] - 30, 255)); px(cx + 1, cy + 1, (c[0] - 30, c[1] - 30, c[2] - 30, 255))

def path_stone(cx, cy):
    disc(cx, cy, 6, hx('#7d7468'), 0.6); disc(cx, cy - 0.5, 5, hx('#cfc4b2'), 0.6); disc(cx - 1, cy - 1.5, 2.5, hx('#e6ddcd'), 0.6)

# ---------- the backyard ----------
grass(0, 0, W - 1, H - 1, 1)
# west hedge and east fence
for y in range(8, 260, 14): bush(6, y, 9, seed=y)
for y in range(0, 256, 4):
    rect(468, y, 471, y + 2, hx('#8f6a48')) if y % 16 < 12 else None
for y in range(0, 256, 16):
    rect(466, y, 473, y + 10, hx('#6e4a2a')); rect(467, y, 472, y + 9, hx('#a07450')); rect(467, y, 468, y + 9, hx('#b8875c'))
rect(466, 4, 473, 5, hx('#6e4a2a')); 
for y in range(4, 256, 16): rect(466, y + 4, 479, y + 5, hx('#8f6a48'))

# house: hip roof with solar panels, south wall with windows and doors
HX0, HY0, HX1, HY1 = 20, 14, 226, 122
rect(HX0 - 2, HY0 - 2, HX1 + 2, HY1 + 2, hx('#2f3646'))
rect(HX0, HY0, HX1, HY1, hx('#6b7a90'))
for y in range(HY0, HY1 + 1):
    t = (y - HY0) / (HY1 - HY0)
    inset = int(48 * (1 - abs(t - 0.38) / 0.62)) if True else 0
    for x in range(HX0, HX0 + max(0, 40 - int(abs(y - 46) * 0.5))):
        px(x, y, hx('#5c6a80'))
    for x in range(HX1 - max(0, 40 - int(abs(y - 46) * 0.5)), HX1 + 1):
        px(x, y, hx('#55637a'))
rect(HX0 + 40, HY0, HX1 - 40, 44, hx('#7d8ca3'))
rect(HX0 + 40, 45, HX1 - 40, 46, hx('#8e9db4'))
for y in range(HY0 + 3, HY1, 5):
    for x in range(HX0, HX1 + 1):
        r_, g_, b_, a_ = P[x, y]; P[x, y] = (r_ - 12, g_ - 12, b_ - 10, 255)
    for x in range(HX0 + ((y // 5) % 2) * 4, HX1, 8): px(x, y + 1, hx('#56647a')); px(x, y + 2, hx('#56647a'))
# solar panels
for row in range(2):
    for col in range(7):
        x0 = 54 + col * 20; y0 = 62 + row * 26
        rect(x0 - 1, y0 - 1, x0 + 17, y0 + 22, hx('#1b2440'))
        rect(x0, y0, x0 + 16, y0 + 21, hx('#26345a'))
        for gx in range(x0 + 4, x0 + 16, 4): rect(gx, y0, gx, y0 + 21, hx('#34487a'))
        for gy in range(y0 + 5, y0 + 21, 5): rect(x0, gy, x0 + 16, gy, hx('#34487a'))
        for k in range(6): px(x0 + 2 + k, y0 + 1 + k, hx('#6f8fd0')); px(x0 + 3 + k, y0 + 1 + k, hx('#4f6fb0'))
# chimney
rect(34, 22, 47, 38, hx('#3a2a22')); rect(35, 23, 46, 37, hx('#a0503a')); rect(35, 23, 46, 25, hx('#c06848'))
for y in range(27, 37, 3): rect(35, y, 46, y, hx('#7a3a28'))
# wall
WY0, WY1 = 123, 156
rect(HX0, WY0, HX1, WY1, hx('#efe3cc'))
for y in range(WY0 + 3, WY1, 4): rect(HX0, y, HX1, y, hx('#dccdb2'))
rect(HX0, WY0, HX1, WY0 + 2, hx('#8b8070'))
rect(HX0, WY1 - 1, HX1, WY1, hx('#bfae92'))
def window(x, y, w=18, h=14):
    rect(x - 1, y - 1, x + w, y + h, hx('#5a4a3a')); rect(x, y, x + w - 1, y + h - 1, hx('#ffffff'))
    rect(x + 2, y + 2, x + w - 3, y + h - 3, hx('#6fa8cc')); rect(x + 2, y + 2, x + w - 3, y + 3, hx('#a8d4ec'))
    rect(x + w // 2, y, x + w // 2, y + h - 1, hx('#ffffff')); px(x + 4, y + 5, hx('#dff2ff')); px(x + 5, y + 4, hx('#dff2ff'))
for x in (34, 70, 120, 160): window(x, 131)
# back door and sliding door
rect(190, 128, 207, 156, hx('#4a3424')); rect(191, 129, 206, 156, hx('#9a6a44')); rect(193, 131, 204, 142, hx('#b07c50')); rect(193, 145, 204, 154, hx('#b07c50')); px(203, 143, hx('#ffd35a'))
# flower bed along the wall
rect(HX0, 157, HX1, 162, hx('#6e4a2a')); rect(HX0, 157, HX1, 157, hx('#8a603a'))
rr = random.Random(4)
for x in range(HX0 + 2, HX1 - 2, 4):
    if 186 < x < 212: continue
    disc(x, 157, 2.6, hx('#3f8f3a')); px(x, 155, rr.choice([hx('#f26b8a'), hx('#ffd35a'), hx('#ffffff'), hx('#b58cf0')]))

# patio east of the house
stone_tiles(232, 40, 390, 160, 16, '#d6c9b0', 11)
rect(232, 40, 390, 40, hx('#8a7e6a')); rect(232, 40, 232, 160, hx('#8a7e6a'))
# patio table and chairs
def chair(x, y): rect(x - 4, y - 4, x + 4, y + 4, hx('#4a3a2c')); rect(x - 3, y - 3, x + 3, y + 3, hx('#e8dcc6')); rect(x - 3, y - 3, x + 3, y - 2, hx('#ffffff'))
for (x, y) in ((330, 66), (330, 96), (314, 81), (346, 81)): chair(x, y)
shadow_ellipse(333, 85, 13, 6, 0.8); disc(330, 81, 10, hx('#4a3424')); disc(330, 80, 9, hx('#9a6a44')); disc(328, 78, 4, hx('#b07c50')); disc(330, 80, 2, hx('#6aa84f'))
for (x, y) in ((238, 48), (384, 48), (238, 150)):
    shadow_ellipse(x + 2, y + 6, 6, 2.5, 0.75); rect(x - 4, y, x + 4, y + 6, hx('#7a3a22')); rect(x - 3, y + 1, x + 3, y + 5, hx('#c2643f')); rect(x - 3, y + 1, x + 3, y + 1, hx('#d9774f'))
    bush(x, y - 3, 5, seed=x + y)
for y in (40, 120, 200): bush(452, y, 10, seed=y + 5)
# pool
PX0, PY0, PX1, PY1 = 248, 176, 400, 244
rect(PX0 - 8, PY0 - 8, PX1 + 8, PY1 + 8, hx('#7d7468'))
stone_tiles(PX0 - 7, PY0 - 7, PX1 + 7, PY1 + 7, 8, '#e3d9c6', 13)
rect(PX0 - 1, PY0 - 1, PX1 + 1, PY1 + 1, hx('#3a6a8a'))
rect(PX0, PY0, PX1, PY1, hx('#3d97d6'))
rect(PX0, PY0, PX1, PY0 + 4, hx('#2a72b0'))
rect(PX0, PY0, PX0 + 2, PY1, hx('#2f82c0'))
rr = random.Random(21)
for _ in range(26):
    x, y = rr.randint(PX0 + 6, PX1 - 14), rr.randint(PY0 + 8, PY1 - 6)
    rect(x, y, x + rr.randint(4, 9), y, hx('#8fd0f2')); px(x + 2, y - 1, hx('#cdeefc'))
rect(PX1 - 22, PY0 + 2, PX1 - 4, PY0 + 4, hx('#9fdcf6')); rect(PX1 - 22, PY0 + 8, PX1 - 4, PY0 + 10, hx('#9fdcf6'))
# loungers by the pool's north edge
for x in (300, 324, 348):
    rect(x - 1, 140, x + 14, 167, hx('#7d7468')); rect(x, 141, x + 13, 166, hx('#fbf8f0')); rect(x, 141, x + 13, 148, hx('#ffffff')); rect(x, 149, x + 13, 149, hx('#d8d2c4'))
# two white umbrellas at the pool's NW corner
def umbrella(cx, cy):
    shadow_ellipse(cx + 6, cy + 10, 14, 6, 0.75)
    pts = []
    for y in range(cy - 11, cy + 12):
        for x in range(cx - 12, cx + 13):
            if abs(x - cx) + abs(y - cy) * 1.15 <= 13 and abs(x - cx) <= 10 and abs(y - cy) <= 9: px(x, y, hx('#ffffff'))
    for y in range(cy - 11, cy + 12):
        for x in range(cx - 12, cx + 13):
            inside = abs(x - cx) + abs(y - cy) * 1.15 <= 13 and abs(x - cx) <= 10 and abs(y - cy) <= 9
            edge = inside and not (abs(x - cx) + abs(y - cy) * 1.15 <= 11.8 and abs(x - cx) <= 9 and abs(y - cy) <= 8)
            if edge: px(x, y, hx('#9a9a94'))
            elif inside and (x > cx and y > cy): px(x, y, hx('#e6e8ec'))
    for k in range(-8, 9): px(cx + k, cy, hx('#d4d6dc')); px(cx, cy + int(k * 0.9), hx('#d4d6dc'))
    disc(cx, cy, 1.5, hx('#8a8a84'))
umbrella(244, 168); umbrella(268, 160)

# the big tree between the house and the pool
tree(214, 196, 30, seed=31)
# stepping stones from the back door to the gate
for (x, y) in ((198, 170), (206, 230), (230, 250), (262, 256), (300, 258)):
    path_stone(x, y)
# portals: stone shrine arches
def shrine(x, y, open_=False, seed=1):
    r = random.Random(seed)
    shadow_ellipse(x + 18, y + 40, 20, 5, 0.7)
    rect(x - 1, y + 6, x + 33, y + 41, hx('#3a3a40'))
    rect(x, y + 8, x + 32, y + 40, hx('#9aa0a6'))
    for by in range(y + 8, y + 40, 5):
        for bx in range(x + (4 if (by // 5) % 2 else 0), x + 32, 8):
            rect(bx, by, bx, by + 4, hx('#6e747a'))
        rect(x, by, x + 32, by, hx('#6e747a'))
    rect(x + 8, y + 16, x + 24, y + 40, hx('#20242c'))
    disc(x + 16, y + 16, 8, hx('#20242c'))
    rect(x - 3, y + 2, x + 35, y + 8, hx('#3a3a40')); rect(x - 2, y + 3, x + 34, y + 7, hx('#b8bec4')); rect(x - 2, y + 3, x + 34, y + 3, hx('#d4d8dc'))
    rect(x + 13, y - 3, x + 19, y + 2, hx('#3a3a40')); rect(x + 14, y - 2, x + 18, y + 2, hx('#b8bec4'))
    if open_:
        for yy in range(y + 9, y + 41):
            for xx in range(x + 8, x + 25):
                if P[xx, yy][:3] == hx('#20242c')[:3]:
                    d = math.hypot(xx - (x + 16), (yy - (y + 26)) * 0.7)
                    t = max(0, 1 - d / 13)
                    P[xx, yy] = (int(40 + 120 * t), int(90 + 150 * t), int(170 + 85 * t), 255)
        for k in range(14):
            a = k * 0.9; d = 2 + k * 0.55
            px(int(x + 16 + math.cos(a) * d), int(y + 26 + math.sin(a) * d * 1.3), hx('#ffffff'))
        for (sx, sy) in ((x - 4, y + 12), (x + 36, y + 20), (x + 30, y - 2), (x + 2, y + 30)):
            px(sx, sy, hx('#e6fbff')); px(sx + 1, sy, hx('#8fe0ff')); px(sx - 1, sy, hx('#8fe0ff')); px(sx, sy + 1, hx('#8fe0ff')); px(sx, sy - 1, hx('#8fe0ff'))
    else:
        for _ in range(26):
            xx, yy = r.randint(x, x + 32), r.randint(y + 2, y + 40)
            if xx < x + 8 or xx > x + 24 or yy < y + 10:
                px(xx, yy, hx('#4f8a3a')); px(xx, yy + 1, hx('#6aa84f'))
shrine(40, 172, False, 1); shrine(104, 206, False, 2); shrine(272, 44, True, 3)
# low stone wall with the gate, then the trees going down to the creek
for x in range(0, 466, 8):
    rect(x, 262, x + 7, 271, hx('#6e747a')); rect(x + 1, 263, x + 6, 270, hx('#a8a39a')); rect(x + 1, 263, x + 6, 264, hx('#c6c0b4'))
rect(0, 260, 465, 261, hx('#5a9a40'))
for x in range(0, 466, 6): disc(x + 3, 260, 2.5, hx('#4f8a3a'))
rect(316, 256, 349, 273, hx('#4a3424'))
for x in range(318, 348, 5): rect(x, 258, x + 3, 272, hx('#a07450')); rect(x, 258, x, 272, hx('#b8875c'))
rect(317, 262, 348, 263, hx('#6e4a2a')); px(343, 266, hx('#ffd35a'))
rect(0, 274, W - 1, H - 1, hx('#2c5a2e'))
for x in range(-10, W + 10, 26): tree(x, 292, 18, dark='#24502a', mid='#2f6a34', light='#3f8a3e', hi='#6fb855', trunk=False, seed=x + 99)

# characters
sheets = {n: Image.open(os.path.join(D, f'sheet_{n}.png')) for n in ('elsie', 'him', 'dogs')}
def frame(name, col, row, fw, fh):
    return sheets[name].crop((col * fw, row * fh, col * fw + fw, row * fh + fh))
def put(img, x, y, flip=False):
    if flip: img = img.transpose(Image.FLIP_LEFT_RIGHT)
    im.alpha_composite(img, (x, y))
put(frame('elsie', 1, 0, 16, 24), 282, 96)
DOGROW = {'Marchello': 0, 'Sonny': 1, 'Nola': 2, 'June': 3}
put(frame('dogs', 0, DOGROW['Marchello'], 24, 18), 248, 112, flip=True)
put(frame('dogs', 2, DOGROW['Sonny'], 24, 18), 120, 180)
put(frame('dogs', 1, DOGROW['Nola'], 24, 18), 70, 232)
put(frame('dogs', 3, DOGROW['June'], 24, 18), 360, 120, flip=True)
# envelope on Marchello's collar, with a sparkle
rect(256, 119, 260, 122, hx('#fff3d6')); px(258, 120, hx('#d9534f')); rect(256, 119, 260, 119, hx('#c9a35d'))
for (sx, sy) in ((262, 114),):
    px(sx, sy, hx('#ffffff')); px(sx + 1, sy, hx('#fff1a8')); px(sx - 1, sy, hx('#fff1a8')); px(sx, sy - 1, hx('#fff1a8')); px(sx, sy + 1, hx('#fff1a8'))
im.save(os.path.join(D, 'yard.png'))

# ---------- the Pogonip night walk ----------
im = Image.new('RGBA', (W, H), hx('#24402a')); P = im.load()
grass(0, 0, W - 1, H - 1, 5)
# winding dirt trail
pts = [(-10, 210), (60, 196), (120, 178), (180, 172), (240, 176), (300, 160), (360, 132), (420, 118), (500, 108)]
for i in range(len(pts) - 1):
    (ax, ay), (bx, by) = pts[i], pts[i + 1]
    n = int(math.hypot(bx - ax, by - ay))
    for k in range(n):
        x = ax + (bx - ax) * k / n; y = ay + (by - ay) * k / n
        disc(x, y, 13, hx('#8a6a44'), 0.75)
for i in range(len(pts) - 1):
    (ax, ay), (bx, by) = pts[i], pts[i + 1]
    n = int(math.hypot(bx - ax, by - ay))
    for k in range(n):
        x = ax + (bx - ax) * k / n; y = ay + (by - ay) * k / n
        disc(x, y, 10, hx('#b08a5a'), 0.7)
rr = random.Random(12)
for _ in range(120):
    i = rr.randint(0, len(pts) - 2); t = rr.random()
    x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + rr.randint(-8, 8); y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + rr.randint(-5, 5)
    px(int(x), int(y), hx('#c9a470')); px(int(x) + 1, int(y) + 1, hx('#7a5a38'))
# dense forest both sides: redwoods and oaks
def redwood(cx, cy, s, seed):
    rect(cx - 2, cy - 4, cx + 2, cy + 8, hx('#5a3424'))
    for k, (half, top) in enumerate(((s * 0.9, s * 1.6), (s * 0.75, s * 2.4), (s * 0.55, s * 3.1))):
        for y in range(int(cy - top), int(cy - top + s * 1.3)):
            w = half * (y - (cy - top)) / (s * 1.3)
            for x in range(int(cx - w), int(cx + w) + 1): px(x, y, hx('#1f4d2c') if x < cx else hx('#173d22'))
        px(int(cx - half * 0.3), int(cy - top + s * 0.8), hx('#3f7a48'))
forest = random.Random(77)
spots = []
for _ in range(230):
    x, y = forest.randint(-10, W + 10), forest.randint(-10, H + 20)
    near = min(math.hypot(x - px_, (y - py_) * 1.4) for px_, py_ in [(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t) for i in range(len(pts) - 1) for t in (0, 0.25, 0.5, 0.75)])
    if near < 30: continue
    spots.append((y, x))
for y, x in sorted(spots):
    if forest.random() < 0.5: redwood(x, y, forest.randint(9, 13), y)
    else: tree(x, y, forest.randint(12, 18), dark='#1e4524', mid='#2a5c30', light='#3a7a3e', hi='#5aa050', trunk=True, seed=x * 7 + y)
# the two of them, arm in arm on the trail
put(frame('him', 1, 2, 16, 24), 226, 146)
put(frame('elsie', 3, 2, 16, 24), 240, 148)
rect(240, 162, 243, 163, hx('#c4523e'))
# light: everything dark except a soft lantern circle around them
LX, LY, LR = 242, 160, 74
night = (14, 20, 40)
for y in range(H):
    for x in range(W):
        d = math.hypot(x - LX, (y - LY) * 1.1)
        t = 1 - min(1, max(0, (d - LR * 0.55) / (LR * 0.45)))
        # quantize the falloff into bands, like a 16-bit lighting ramp
        t = round(t * 4) / 4
        r, g, b, a = P[x, y]
        k = 0.12 + 0.88 * t
        warm = 1 + 0.12 * t
        P[x, y] = (int(min(255, (r * k * warm) + night[0] * (1 - t))), int(min(255, g * k * (1 + 0.04 * t) + night[1] * (1 - t))), int(b * k + night[2] * (1 - t)), 255)
# glowing eyes in the dark trees
for (ex, ey) in ((70, 120), (110, 250), (400, 70), (420, 200), (150, 60), (340, 240), (30, 170)):
    for dx in (0, 5):
        px(ex + dx, ey, hx('#fff6a0')); px(ex + dx + 1, ey, hx('#ffe24a')); px(ex + dx, ey + 1, hx('#d9b830'))
# a few stars through the canopy gaps
for (sx, sy) in ((200, 12), (260, 30), (320, 8), (160, 40)):
    px(sx, sy, hx('#ffffff'))
im.save(os.path.join(D, 'night.png'))
print('ok')
