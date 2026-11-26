"""Bobotov Kuk, Montenegro, in the cozy pixel style (480x1500, the trail climbs from the bottom to the top).

Parking lot at the bottom, switchbacks through an alpine meadow with dwarf pines, scree and limestone,
a steep rock band with fixed ropes (the technical part), then the rocky summit with red paint marks and a
sea of clouds around it. PATH must match src/scenes/MontenegroScene.ts.
Writes public/assets/montenegro/: ground.png, summit-box.png, goat.png.
"""
import os, sys, random, math

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'yard_world.py')).read()
ns = {}
exec(compile(src.split('# ===================== ground =====================')[0], 'yard_helpers', 'exec'), ns)
Pix, tree, hx = ns['Pix'], ns['tree'], ns['hx']

W, H = 480, 1500
PATH = [(240, 1440), (240, 1360), (150, 1290), (330, 1210), (140, 1130), (320, 1050), (180, 980), (300, 900),
        (200, 820), (290, 740), (210, 660), (260, 590), (240, 520), (240, 400), (230, 330), (250, 250), (240, 172)]
ROPE_Y0, ROPE_Y1 = 400, 520
r = random.Random(31)
g = Pix(W, H)


def lerp(a, b, t):
    return a + (b - a) * t


def mix(c1, c2, t):
    a, b = hx(c1), hx(c2)
    return tuple(int(lerp(a[i], b[i], t)) for i in range(3)) + (255,)


# ground bands: limestone at the top, scree in the middle, meadow lower down
for y in range(H):
    for x in range(W):
        n = (x * 7 + y * 13) % 17
        if y < 700:
            c = '#c9c4b8' if n % 5 else '#bdb7aa'
        elif y < 1000:
            t = (y - 700) / 300 + math.sin(x / 23 + y / 41) * 0.25
            c = ('#c9c4b8' if n % 5 else '#b4ae9f') if t < 0.5 else ('#7a9a4e' if n % 4 else '#6c8c44')
        elif y < 1400:
            c = '#76a04c' if n % 4 else '#6a9442'
        else:
            c = '#a9a293' if n % 3 else '#9c9586'
        g.px(x, y, c)
# limestone cracks and boulders
for _ in range(260):
    x, y = r.randint(0, W - 1), r.randint(0, 980)
    for k in range(r.randint(4, 12)):
        g.px(x + k, y + int(math.sin(k / 2) * 2), '#a49e91')
for _ in range(120):
    x, y = r.randint(0, W - 1), r.randint(120, 1000)
    rad = r.randint(4, 10)
    g.disc(x, y + 2, rad, '#9a9488', 0.6)
    g.disc(x, y, rad, '#d6d1c6', 0.6)
    g.disc(x - rad * 0.3, y - rad * 0.2, rad * 0.45, '#e6e2d8', 0.6)
# meadow flowers
for _ in range(500):
    x, y = r.randint(0, W - 1), r.randint(1000, 1395)
    g.px(x, y, r.choice(['#f2e6a6', '#e8a8c8', '#ffffff', '#b8a8f0']))

# the steep rock band with ledges (the technical section)
for y in range(ROPE_Y0 - 10, ROPE_Y1 + 10):
    for x in range(W):
        if (y // 9) % 2 == 0:
            g.px(x, y, '#8f8a80' if (x // 5 + y) % 7 else '#7d786e')
        else:
            g.px(x, y, '#a39e92' if (x // 6) % 5 else '#8f8a80')
for y in range(ROPE_Y0 - 10, ROPE_Y1 + 10, 18):
    g.rect(0, y, W - 1, y + 1, '#6e695f')

# the trail
def path_px(x, y, wide):
    for dy in range(-wide, wide + 1):
        for dx in range(-wide, wide + 1):
            if dx * dx + dy * dy <= wide * wide:
                yy = y + dy
                col = '#b89a6e' if yy > 1000 else '#ddd6c8' if yy > ROPE_Y1 or yy < ROPE_Y0 else '#b5afa2'
                if (int(x) + dx + yy) % 9 == 0:
                    col = '#a88a5e' if yy > 1000 else '#cfc8b8'
                g.px(x + dx, yy, col)


for (x0, y0), (x1, y1) in zip(PATH, PATH[1:]):
    n = int(math.hypot(x1 - x0, y1 - y0))
    for i in range(n):
        t = i / max(1, n)
        path_px(lerp(x0, x1, t), lerp(y0, y1, t), 7)

# red paint trail marks on stones next to the path, from the scree up
marks = 0
for (x0, y0), (x1, y1) in zip(PATH, PATH[1:]):
    if y0 > 980:
        continue
    mx, my = (x0 + x1) / 2 + 12, (y0 + y1) / 2
    g.disc(mx, my, 4, '#d6d1c6', 0.8)
    g.disc(mx, my, 2.4, '#c8302a')
    g.px(mx, my, '#ffffff')
    marks += 1

# fixed ropes and anchors up the rock band
RX = 252
for y in range(ROPE_Y0, ROPE_Y1 + 1):
    g.px(RX + math.sin(y / 9) * 1.2, y, '#e0b040')
    g.px(RX + 1 + math.sin(y / 9) * 1.2, y, '#b88a28')
for y in range(ROPE_Y0, ROPE_Y1 + 1, 40):
    g.disc(RX, y, 2.2, '#5a5a5a'); g.px(RX, y, '#c8c8c8')

# parking lot: gravel, two parked cars, a trailhead sign
for x in range(20, W - 20, 46):
    g.rect(x, 1418, x, 1470, '#d8d2c4')
for (cx, col) in ((96, '#5a7aa8'), (380, '#a85a4a')):
    g.shade(cx + 3, 1452, 22, 8, 0.75)
    g.rect(cx - 20, 1436, cx + 20, 1462, '#2b2118')
    g.rect(cx - 19, 1437, cx + 19, 1461, col)
    g.rect(cx - 12, 1440, cx + 12, 1458, '#cfe6f2')
    g.rect(cx - 8, 1443, cx + 8, 1455, col)
g.rect(268, 1388, 270, 1410, '#6e5434'); g.rect(256, 1380, 284, 1392, '#8a6440'); g.rect(258, 1382, 282, 1390, '#a8804f')
g.disc(270, 1386, 2.4, '#c8302a'); g.px(270, 1386, '#ffffff')

# dwarf pines in the meadow and scree, keeping off the trail
def near_path(x, y, d):
    for (x0, y0), (x1, y1) in zip(PATH, PATH[1:]):
        vx, vy = x1 - x0, y1 - y0
        L = vx * vx + vy * vy or 1
        t = max(0, min(1, ((x - x0) * vx + (y - y0) * vy) / L))
        if math.hypot(x - (x0 + vx * t), y - (y0 + vy * t)) < d:
            return True
    return False


for _ in range(140):
    x, y = r.randint(10, W - 10), r.randint(760, 1390)
    if near_path(x, y, 22) or (y > 1400):
        continue
    if y > 1000 or r.random() < 0.4:
        # dwarf mountain pines: low, round, dark
        tree(g, x, y, r.randint(7, 12), dark='#22492a', mid='#2d6236', light='#3c7a44', hi='#5a9656', trunk=False, seed=x * 7 + y)

# sea of clouds around the summit (hidden by fog until the top)
for _ in range(90):
    side = r.choice([0, 1])
    x = r.randint(0, 130) if side == 0 else r.randint(350, W - 1)
    y = r.randint(0, 360)
    rad = r.randint(14, 30)
    g.disc(x, y + 4, rad, '#d8e2ee', 0.55)
    g.disc(x, y, rad, '#f4f7fb', 0.55)
for y in range(0, 60):
    for x in range(W):
        if (x + y) % 3 == 0:
            g.px(x, y, '#eef3f9')
g.save('ground')

# the summit box: a metal box on a post, covered in stickers
b = Pix(16, 28)
b.rect(7, 12, 8, 27, '#5a5a5a')
b.rect(1, 1, 14, 13, '#8a9098'); b.rect(1, 1, 14, 2, '#aab0b8'); b.rect(1, 12, 14, 13, '#6a7078')
for (x, y, c) in ((3, 4, '#c8302a'), (8, 3, '#3a7ab8'), (11, 6, '#f2c84a'), (4, 8, '#5aa66b'), (9, 9, '#e8e8e8'), (12, 10, '#c86ab8'), (6, 5, '#f08a3a')):
    b.rect(x, y, x + 1, y + 1, c)
b.outline()
b.save('summit-box')

# a mountain goat, side view (facing right)
t = Pix(18, 15)
t.rect(3, 6, 13, 10, '#e8e2d6'); t.rect(4, 5, 12, 5, '#f4f0e8'); t.rect(3, 10, 13, 10, '#cfc8b8')
for lx in (4, 6, 11, 13):
    t.rect(lx, 11, lx, 14, '#6e665a')
t.rect(12, 2, 16, 7, '#e8e2d6'); t.rect(16, 5, 16, 6, '#2b2118'); t.px(14, 3, '#2b2118')
t.rect(13, 0, 13, 2, '#5a5248'); t.rect(15, 0, 15, 2, '#5a5248')
t.px(16, 8, '#e8e2d6'); t.px(16, 9, '#e8e2d6')
t.rect(2, 6, 2, 7, '#e8e2d6')
t.outline()
t.save('goat')
print('ok', marks)
