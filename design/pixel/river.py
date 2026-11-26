"""The river house on Georgiana Slough, in the cozy pixel style (640x600, north up).

Water to the north with a covered boat slip on the floating dock, a ramp up to the deck with its cable railing,
the long narrow house, neighbors on both sides, and the street with palms to the south.
Writes public/assets/river/ground.png and boat.png. Layout numbers match src/scenes/RiverScene.ts.
"""
import os, sys, random, math

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'yard_world.py')).read()
ns = {}
exec(compile(src.split('# ===================== ground =====================')[0], 'yard_helpers', 'exec'), ns)
Pix, tree, bush, grass, stone_tiles, hx = ns['Pix'], ns['tree'], ns['bush'], ns['grass'], ns['stone_tiles'], ns['hx']

W, H = 640, 600
SHORE = 196
r = random.Random(5)
g = Pix(W, H)

# Georgiana Slough, with reeds and trees on the far bank
for y in range(0, SHORE):
    for x in range(W):
        g.px(x, y, '#2f6a7a' if (x // 4 + y // 3) % 11 else '#3d7f8f')
g.rect(0, 0, W - 1, 30, '#4f7a3a')
for x in range(0, W, 9):
    g.rect(x, 26, x + 1, 38, '#7a9a4a'); g.px(x, 25, '#a8784a')
for x in range(10, W, 46):
    tree(g, x + r.randint(-8, 8), 8, r.randint(12, 16), trunk=False, seed=x)
for _ in range(140):
    x, y = r.randint(0, W - 12), r.randint(44, SHORE - 6)
    g.rect(x, y, x + r.randint(5, 14), y, '#6aa8b8')
for _ in range(30):
    x, y = r.randint(0, W - 10), r.randint(44, SHORE - 6)
    g.rect(x, y, x + r.randint(5, 10), y, '#ffc070')

# rock shoreline
g.rect(0, SHORE, W - 1, SHORE + 10, '#7a7268')
for x in range(0, W, 6):
    g.disc(x + 3, SHORE + 4, 3.2, r.choice(['#8f877c', '#a39a8c', '#6e675e']))

# neighbors' houses and boathouses
for (x0, x1) in ((0, 150), (490, 639)):
    g.rect(x0, SHORE + 12, x1, 520, '#c9bfae')
    g.rect(x0 + 8, 240, x1 - 8, 500, '#7d7a76'); g.rect(x0 + 8, 240, x1 - 8, 246, '#94918c')
    for y in range(250, 500, 6):
        g.rect(x0 + 8, y, x1 - 8, y, '#706d69')
    bx = x0 + 34 if x0 == 0 else x0 + 40
    g.rect(bx, 60, bx + 76, 128, '#f0eee8'); g.rect(bx, 60, bx + 76, 66, '#ffffff'); g.rect(bx, 124, bx + 76, 128, '#c8c4bc')
    g.rect(bx + 10, 128, bx + 66, SHORE, '#9a7a56')

# floating dock along the shore, and the covered boat slip with its white roof
DOCK = (236, 150, 416, 180)
g.rect(DOCK[0], DOCK[1], DOCK[2], DOCK[3], '#a5825a')
for x in range(DOCK[0], DOCK[2], 8):
    g.rect(x, DOCK[1], x, DOCK[3], '#82603e')
g.rect(DOCK[0], DOCK[3] + 1, DOCK[2], DOCK[3] + 3, '#1e4a58')
for (x, y) in ((DOCK[0] + 3, DOCK[1] + 3), (DOCK[2] - 3, DOCK[1] + 3), (DOCK[0] + 3, DOCK[3] - 3), (DOCK[2] - 3, DOCK[3] - 3)):
    g.disc(x, y, 2.4, '#e8e8e8')
g.rect(258, 64, 336, 149, '#1e4a58')
g.rect(254, 58, 340, 132, '#f4f2ec'); g.rect(254, 58, 340, 64, '#ffffff'); g.rect(254, 128, 340, 132, '#cfcac0')
g.rect(296, 58, 298, 132, '#e2ded4')
for (x, y) in ((256, 134), (338, 134)):
    g.rect(x - 1, y, x + 1, 149, '#5a4a3a')

# ramp up from the dock to the deck
g.rect(306, 181, 336, 214, '#8a6440')
for y in range(183, 214, 4):
    g.rect(306, y, 336, y, '#6d4c30')

# the deck on the water side of the house, rounded toward the water, with a cable railing
g.rect(186, 206, 454, 292, '#8a6440')
for y in range(206, 292):
    for x in range(186, 455):
        cx, cy = 320, 292
        if ((x - cx) / 134) ** 2 + ((y - cy) / 92) ** 2 <= 1 or y > 236:
            g.px(x, y, '#a07448' if (y // 6) % 2 else '#946a40')
        else:
            g.px(x, y, '#c9bfae')
for a in range(0, 181, 2):
    t = math.radians(180 + a)
    x = 320 + math.cos(t) * 132
    y = 292 + math.sin(t) * 90
    if 300 < x < 342:
        continue
    g.px(x, y, '#d8dde2'); g.px(x, y + 3, '#d8dde2')
    if a % 12 == 0:
        g.rect(x - 1, y - 2, x + 1, y + 4, '#5a3f2c')

# the long narrow house: gray roof running north-south
g.rect(200, 292, 440, 506, '#2f3646')
g.rect(203, 295, 437, 503, '#6b7178')
g.rect(203, 295, 320, 503, '#737980')
for y in range(298, 503, 5):
    g.rect(203, y, 437, y, '#62686e')
g.rect(318, 295, 322, 503, '#868c93')
g.rect(206, 292, 434, 296, '#dcd6cc')
for x in (226, 270, 370, 414):
    g.rect(x, 286, x + 18, 292, '#8fb3c9')
g.rect(300, 286, 340, 292, '#b8d4e4')

# side paths between the houses
g.rect(152, SHORE + 12, 199, 520, '#c9bfae')
g.rect(441, SHORE + 12, 488, 520, '#c9bfae')
for y in range(SHORE + 16, 520, 14):
    g.rect(152, y, 199, y, '#b8ae9c'); g.rect(441, y, 488, y, '#b8ae9c')

# driveway, street and palms to the south
g.rect(0, 506, W - 1, 548, '#bdb6a8')
for x in range(0, W, 40):
    g.rect(x, 506, x, 548, '#aaa396')
g.rect(0, 548, W - 1, H - 1, '#4b4d52')
for x in range(10, W, 40):
    g.rect(x, 574, x + 19, 576, '#f2e6a6')
for x in (110, 300, 520):
    g.shade(x + 14, 560, 22, 6, 0.75)
    for k in range(7):
        a = k * math.pi / 3.5
        for d in range(4, 18):
            g.px(x + math.cos(a) * d, 528 + math.sin(a) * d * 0.6, '#3f8f3a' if d % 3 else '#5fae45')
    g.disc(x, 528, 4, '#6e5a3a')
g.save('ground')

# the Malibu, seen from above: white with sparkly blue sides and a black tower
b = Pix(112, 44)
b.rect(4, 6, 104, 37, '#2f6fd8')
for _ in range(160):
    b.px(r.randint(4, 104), r.choice([r.randint(6, 9), r.randint(34, 37)]), r.choice(['#ffffff', '#bfe0ff', '#8fc0ff']))
b.rect(8, 10, 100, 33, '#ffffff')
for x in range(100, 110):
    w = (110 - x) * 1.6
    b.rect(x, 21 - w, x, 22 + w, '#ffffff')
b.rect(20, 13, 70, 30, '#e8ecf0'); b.rect(72, 12, 78, 31, '#3a4f66')
b.rect(40, 10, 41, 33, '#1a1a1a'); b.rect(54, 10, 55, 33, '#1a1a1a'); b.rect(40, 20, 55, 21, '#1a1a1a'); b.rect(46, 18, 49, 23, '#2a2a2a')
for (x, y) in ((30, 16), (30, 26), (62, 16), (62, 26), (86, 21)):
    b.rect(x, y, x + 5, y + 2, '#cfd6dc')
b.rect(2, 12, 8, 31, '#bfa57e')
b.outline()
b.save('boat')
print('ok')
