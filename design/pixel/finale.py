"""The slope below the pool: tiers of landscape-timber retaining walls with steps, down to the fence by Moraga Creek.

Writes public/assets/finale/ground.png (640x1300). Stair openings and the path match src/scenes/CreekFinaleScene.ts.
"""
import importlib.util, os, sys, random, math

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))

# reuse the drawing helpers from the yard script without running it
src = open(os.path.join(here, 'yard_world.py')).read()
helpers = src.split('# ===================== ground =====================')[0]
ns = {}
exec(compile(helpers, 'yard_helpers', 'exec'), ns)
Pix, tree, bush, timber_wall, grass, stone_tiles = ns['Pix'], ns['tree'], ns['bush'], ns['timber_wall'], ns['grass'], ns['stone_tiles']

W, H = 640, 1300
WALLS = [150, 260, 370, 480, 590, 700, 810, 920, 1030]
STAIR_X = [200, 440, 200, 440, 200, 440, 200, 440, 200]
FENCE_Y = 1150

g = Pix(W, H)
r = random.Random(11)

# top: pool deck, the low wall and the open gate
stone_tiles(g, 0, 0, W - 1, 48, 12, '#e0d6c2', 3)
g.rect(250, 0, 430, 26, '#3d97d6'); g.rect(250, 0, 430, 4, '#2a72b0')
for x in range(0, W, 8):
    if 300 <= x < 340:
        continue
    g.rect(x, 50, x + 7, 63, '#6e747a'); g.rect(x + 1, 51, x + 6, 62, '#a8a39a'); g.rect(x + 1, 51, x + 6, 52, '#c6c0b4')

# the slope: mulch beds between the timber walls, a little grass on some tiers
g.rect(0, 64, W - 1, FENCE_Y + 10, '#5a3e2a')
for _ in range(9000):
    g.px(r.randint(0, W - 1), r.randint(64, FENCE_Y), r.choice(['#6e4a32', '#4a3222', '#7a5438', '#634430']))
grass(g, 0, 64, W - 1, 140, 4, flowers=False)
grass(g, 0, 1040, W - 1, FENCE_Y, 5, flowers=False)

# steps from the gate down to the first wall
for i in range(5):
    y = 66 + i * 14
    g.rect(300 - i * 20, y, 340 - i * 20, y + 7, '#a8875a'); g.rect(300 - i * 20, y, 340 - i * 20, y, '#c9a874')

for wy, sx in zip(WALLS, STAIR_X):
    timber_wall(g, 0, W - 1, wy, gaps=[(sx - 20, sx + 20)])
    # steps through the opening: wide timber treads stepping down
    for i in range(4):
        y = wy - 14 + i * 9
        g.rect(sx - 19, y, sx + 19, y + 6, '#a8875a'); g.rect(sx - 19, y, sx + 19, y, '#c9a874'); g.rect(sx - 19, y + 6, sx + 19, y + 6, '#5a4228')
        g.rect(sx - 20, y, sx - 19, y + 6, '#6e5434'); g.rect(sx + 19, y, sx + 20, y + 6, '#6e5434')

# plantings on each tier: shrubs and a few red-leafed ones
for t in range(len(WALLS) + 1):
    y0 = WALLS[t - 1] + 14 if t else 90
    y1 = WALLS[t] - 18 if t < len(WALLS) else 1030
    for _ in range(7):
        x = r.randint(16, W - 16)
        y = r.randint(y0, max(y0, y1))
        bush(g, x, y, r.randint(5, 9), seed=x * 3 + y)
        if r.random() < 0.3:
            g.disc(x + 7, y - 2, 4, '#c8503a'); g.disc(x + 6, y - 3, 2, '#e8704a')

# big trees along both sides of the slope
for y in range(120, 1060, 70):
    for side in (0, 1):
        x = r.randint(8, 70) if side == 0 else r.randint(570, 632)
        tree(g, x, y, r.randint(20, 28), dark='#2a5a2e', mid='#367a3a', light='#4f9a4a', hi='#78c060', trunk=True, seed=x + y)

# the fence by the creek, and Moraga Creek running across below it
for x in range(0, W, 12):
    g.rect(x, FENCE_Y - 12, x + 5, FENCE_Y + 10, '#7a5a40'); g.rect(x + 1, FENCE_Y - 12, x + 2, FENCE_Y + 10, '#9a7450')
g.rect(0, FENCE_Y - 6, W - 1, FENCE_Y - 4, '#8f6a48'); g.rect(0, FENCE_Y + 3, W - 1, FENCE_Y + 5, '#8f6a48')
for y in range(FENCE_Y + 12, H):
    for x in range(W):
        bank = FENCE_Y + 40 + (W - x) * 0.12 + math.sin(x / 40) * 6
        if y > bank:
            g.px(x, y, '#3d7fa6' if (x // 3 + y // 2) % 9 else '#5aa3c9')
        elif y > bank - 10:
            g.px(x, y, '#6a5a40')
        else:
            g.px(x, y, '#4f7a3a')
for _ in range(60):
    x = r.randint(0, W - 8)
    y = int(FENCE_Y + 60 + (W - x) * 0.12 + r.randint(0, 80))
    if y < H:
        g.rect(x, y, x + r.randint(6, 16), y, '#8fcbe8')
g.save('ground')
print('ok')
