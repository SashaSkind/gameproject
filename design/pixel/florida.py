"""The Everglades at closing time, in the cozy pixel style (400x1400, the path runs north from the gate).

An asphalt path straight up the middle with swamp and sawgrass on the left and river water on the right,
the entrance booth and gate at the bottom. Layout numbers match src/scenes/FloridaScene.ts.
Writes public/assets/florida/: ground.png, eyes.png, tail.png, gator.png, heron.png, turtle.png.
"""
import os, sys, random, math

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'yard_world.py')).read()
ns = {}
exec(compile(src.split('# ===================== ground =====================')[0], 'yard_helpers', 'exec'), ns)
Pix, tree = ns['Pix'], ns['tree']

W, H = 400, 1400
PATH_X0, PATH_X1 = 182, 218
PATH_TOP, GATE_Y = 90, 1290
r = random.Random(17)
g = Pix(W, H)

# swamp water on the left, river water on the right, darker toward the edges
for y in range(H):
    for x in range(W):
        n = (x // 3 + y // 2) % 13
        if x < PATH_X0:
            c = '#3f5a44' if n else '#4f6c50'
        else:
            c = '#355f66' if n else '#47747a'
        g.px(x, y, c)
# sawgrass clumps on the swamp side, a few on the river side
for _ in range(900):
    left = r.random() < 0.8
    x = r.randint(0, PATH_X0 - 14) if left else r.randint(PATH_X1 + 30, W - 1)
    y = r.randint(0, GATE_Y - 20)
    h = r.randint(3, 7)
    for k in range(h):
        g.px(x + (k % 2), y - k, '#8a9a4a' if k < h - 2 else '#b0b060')
        g.px(x - 1, y - k + 1, '#6f7e3a')
# lily pads and glints on the river side
for _ in range(140):
    x, y = r.randint(PATH_X1 + 12, W - 6), r.randint(0, GATE_Y - 20)
    g.disc(x, y, r.randint(2, 4), '#5a8a4a', 0.7)
for _ in range(220):
    x, y = r.randint(0, W - 8), r.randint(0, GATE_Y - 10)
    if PATH_X0 - 4 < x < PATH_X1 + 4:
        continue
    g.rect(x, y, x + r.randint(3, 8), y, '#ffc070' if r.random() < 0.4 else '#7fa8a8')
# cypress and mangrove clumps along the edges
for _ in range(34):
    x = r.choice([r.randint(-10, 60), r.randint(340, 410)])
    y = r.randint(20, GATE_Y - 60)
    tree(g, x, y, r.randint(14, 22), dark='#24452a', mid='#2f5a34', light='#40743f', hi='#5a8a4e', trunk=False, seed=x + y)

# the asphalt path with grassy shoulders
g.rect(PATH_X0 - 6, PATH_TOP, PATH_X1 + 6, GATE_Y + 40, '#6a7a44')
g.rect(PATH_X0, PATH_TOP, PATH_X1, H - 1, '#4b4d52')
for _ in range(1500):
    x, y = r.randint(PATH_X0, PATH_X1), r.randint(PATH_TOP, H - 1)
    g.px(x, y, r.choice(['#56585e', '#44464b']))
g.rect(PATH_X0, PATH_TOP, PATH_X1, PATH_TOP + 3, '#5a5c62')
# the end of the path: a small turnaround
g.disc(200, PATH_TOP + 4, 26, '#4b4d52', 0.6)

# entrance: parking, the booth, the gate arm
g.rect(0, GATE_Y + 40, W - 1, H - 1, '#55575c')
for x in range(16, W, 40):
    g.rect(x, GATE_Y + 60, x, H - 20, '#d8d2c4')
g.rect(110, GATE_Y - 6, 160, GATE_Y + 30, '#2b2118')
g.rect(111, GATE_Y - 5, 159, GATE_Y + 29, '#c9b48e')
g.rect(108, GATE_Y - 12, 162, GATE_Y - 4, '#5a4a3a'); g.rect(110, GATE_Y - 11, 160, GATE_Y - 6, '#7a5a40')
g.rect(118, GATE_Y + 4, 152, GATE_Y + 14, '#8fb3c9')
g.rect(166, GATE_Y + 12, 172, GATE_Y + 20, '#c8c8c0')
for x in range(172, 232, 2):
    g.rect(x, GATE_Y + 14, x + 1, GATE_Y + 16, '#e8e8e0' if (x // 8) % 2 else '#c8302a')
g.save('ground')

# eyes just above the water
e = Pix(14, 7)
for ex in (3, 10):
    e.disc(ex, 3.5, 2.6, '#3a4a2e'); e.px(ex, 3, '#e8c84a'); e.px(ex, 4, '#1a1a1a')
e.rect(1, 5, 12, 6, '#5a8a8a')
e.save('eyes')

# a tail curling out of the water
t = Pix(26, 10)
for i in range(22):
    y = 5 + math.sin(i / 4) * 2
    w = max(1, 3 - i // 8)
    t.rect(2 + i, y - w, 2 + i, y + w, '#3a4a2e')
    if i % 3 == 0:
        t.px(2 + i, y - w - 1, '#2a361f')
t.outline()
t.save('tail')

# a whole alligator, top-down, in the water
a = Pix(56, 18)
a.disc(28, 9, 9, '#3a4a2e', 0.6)
a.rect(12, 5, 40, 13, '#3a4a2e')
a.rect(40, 6, 52, 12, '#3f5232'); a.rect(48, 7, 55, 11, '#3f5232')
for i in range(12):
    w = max(1, 4 - i // 3)
    a.rect(i, 9 - w, i, 9 + w, '#3a4a2e')
for x in range(10, 44, 3):
    a.px(x, 7, '#2a361f'); a.px(x, 11, '#2a361f')
a.px(45, 7, '#e8c84a'); a.px(45, 11, '#e8c84a')
for (lx, ly) in ((16, 3), (16, 15), (34, 3), (34, 15)):
    a.rect(lx, ly - 1, lx + 3, ly + 1, '#3a4a2e')
a.outline()
a.save('gator')

# a heron standing in the shallows
hn = Pix(14, 22)
hn.rect(6, 15, 6, 21, '#c8a040'); hn.rect(8, 15, 8, 21, '#c8a040')
hn.disc(7, 11, 4, '#d8dde2', 0.9); hn.rect(4, 9, 10, 13, '#c8ced6')
hn.rect(8, 3, 9, 9, '#e8ecf0'); hn.rect(8, 1, 11, 3, '#e8ecf0'); hn.rect(12, 2, 13, 2, '#e8c84a'); hn.px(10, 2, '#1a1a1a')
hn.outline()
hn.save('heron')

# a turtle on a log
tu = Pix(20, 10)
tu.rect(0, 6, 19, 9, '#6e5434'); tu.rect(0, 6, 19, 6, '#8a6a44')
tu.disc(9, 4, 4, '#4f6a3a', 0.8); tu.rect(13, 3, 15, 5, '#6a8a4a'); tu.px(15, 3, '#1a1a1a')
for x in (7, 10):
    tu.px(x, 3, '#3a5a2a')
tu.outline()
tu.save('turtle')
print('ok')
