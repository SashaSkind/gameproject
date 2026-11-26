"""The garage on the east end of the house, next to the driveway.

Two layers, so the roof can fade away when Elsie walks in (like walking under a tree):
  garage-floor.png  84x128: concrete floor, thin walls with door gaps, washing machine, shelves, workbench, bikes
  garage-roof.png   90x131: hip roof matching the house, front wall with the side door
Placed at GARAGE in src/scenes/BackyardScene.ts (x 640..724, y 166..294). The sink sprite is placed by the scene.
"""
import os, sys, random

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'yard_world.py')).read()
ns = {}
exec(compile(src.split('# ===================== ground =====================')[0], 'yard_helpers', 'exec'), ns)
Pix = ns['Pix']

W, H = 84, 128
r = random.Random(4)

# ---------- floor ----------
f = Pix(W, H)
f.rect(0, 0, W - 1, H - 1, '#a9a49a')
for _ in range(500):
    f.px(r.randint(0, W - 1), r.randint(0, H - 1), r.choice(['#b3aea4', '#9f9a90', '#a4a095']))
for y in (42, 86):
    f.rect(0, y, W - 1, y, '#96918a')
f.disc(46, 76, 7, '#8f8a82', 0.6); f.disc(48, 77, 4, '#86817a', 0.6)  # old oil stain
# walls (top-down): north, west, south with the side door gap (x 54..76), east with the big door gap (y 20..88)
WALL, WALL_HI = '#e6d9bf', '#f4ead6'
f.rect(0, 0, W - 1, 5, WALL); f.rect(0, 0, W - 1, 1, WALL_HI)
f.rect(0, 0, 4, H - 1, WALL); f.rect(0, 0, 1, H - 1, WALL_HI)
f.rect(0, H - 6, 53, H - 1, WALL); f.rect(77, H - 6, W - 1, H - 1, WALL)
f.rect(W - 5, 0, W - 1, 19, WALL); f.rect(W - 5, 89, W - 1, H - 1, WALL)
f.rect(54, H - 6, 76, H - 1, '#8a6a4a')  # threshold
f.rect(W - 5, 20, W - 1, 88, '#8c877e')  # rolled-up garage door track
for y in range(22, 88, 6):
    f.rect(W - 4, y, W - 2, y, '#77726a')

# shelves along the west wall with boxes, paint cans, a dog-food bin
f.rect(5, 30, 16, 120, '#7a5a3c'); f.rect(5, 30, 16, 31, '#9a7450')
for y in range(36, 118, 13):
    f.rect(5, y, 16, y, '#5e4430')
    c = r.choice(['#c9a46a', '#b88f58', '#d8b87e'])
    f.rect(6, y - 9, 15, y - 2, c); f.rect(6, y - 9, 15, y - 8, '#e8cf9c')
    if r.random() < 0.5:
        f.disc(11, y - 5, 2.5, r.choice(['#4f7ab8', '#c8503a', '#e8e0c8']))
f.rect(7, 106, 15, 118, '#2f5a8a'); f.rect(7, 106, 15, 108, '#4f7ab8'); f.rect(9, 110, 13, 113, '#e8d8a8')  # dog food bin

# workbench along the north wall with a pegboard and tools
f.rect(32, 6, 76, 18, '#8a6440'); f.rect(32, 6, 76, 8, '#a8804f'); f.rect(32, 18, 76, 19, '#5e4430')
f.rect(34, 2, 74, 5, '#c9b48e')
for x in range(37, 74, 5):
    f.px(x, 3, '#6e5a40')
f.rect(38, 9, 46, 11, '#c8503a'); f.rect(44, 8, 46, 12, '#5a5a5a')  # hammer
f.rect(52, 10, 62, 12, '#ffd34d'); f.rect(66, 9, 72, 14, '#3a6ea8')  # tape measure, toolbox

# washing machine in the far (north-west) corner; the sink stands by the side door (placed by the scene)
f.rect(6, 6, 28, 28, '#f2f2ee'); f.rect(6, 6, 28, 8, '#ffffff'); f.rect(6, 27, 28, 28, '#c8c8c0')
f.rect(8, 9, 26, 11, '#d8dde2'); f.px(10, 10, '#5aa66b'); f.px(13, 10, '#e8b84a'); f.rect(21, 9, 24, 11, '#9aa0a8')
f.disc(17, 19, 6.5, '#9aa0a8'); f.disc(17, 19, 5, '#cfe3ee'); f.disc(15, 17, 1.6, '#ffffff')

# two bikes leaning by the big door
for (x, y) in ((60, 36), (62, 62)):
    f.disc(x, y, 5, '#2b2b2b'); f.disc(x, y, 3.4, '#a9a49a')
    f.disc(x, y + 16, 5, '#2b2b2b'); f.disc(x, y + 16, 3.4, '#a9a49a')
    f.rect(x - 1, y, x + 1, y + 16, '#c8503a' if y < 50 else '#5aa66b'); f.rect(x - 4, y + 2, x + 4, y + 3, '#444444')
f.save('garage-floor')

# ---------- roof (with a 3px eave all round) and the front wall face ----------
RW, RH = W + 6, H + 3
g = Pix(RW, RH)
ROOF_B = 106  # roof bottom edge (in roof image coordinates); the front wall face sits below it
g.rect(0, 0, RW - 1, ROOF_B, '#2f3646')
g.rect(2, 2, RW - 3, ROOF_B - 2, '#6b7a90')
mx = RW // 2
for y in range(2, ROOF_B - 1):
    for x in range(2, RW - 2):
        # hip roof: left and right planes darker, a ridge down the middle
        if x < mx - 6:
            g.px(x, y, '#5c6a80')
        elif x > mx + 6:
            g.px(x, y, '#55637a')
for y in range(2, ROOF_B - 1):
    t = min(y - 2, ROOF_B - 3 - y)
    for x in range(mx - 6, mx + 7):
        if t < 18:
            g.px(x, y, '#7d8ca3' if y < 20 else '#6b7a90')
g.rect(mx - 1, 18, mx + 1, ROOF_B - 18, '#8e9db4')
for y in range(4, ROOF_B - 2, 5):
    for x in range(2, RW - 2):
        cr, cg, cb, ca = g.P[x, y]
        g.P[x, y] = (max(0, cr - 12), max(0, cg - 12), max(0, cb - 10), 255)
    for x in range(2 + ((y // 5) % 2) * 4, RW - 2, 8):
        g.px(x, y + 1, '#56647a')
# front wall face with the side door (door at x 57..79 in roof coords = 54..76 + 3)
FACE0 = ROOF_B + 1
g.rect(3, FACE0, RW - 4, RH - 1, '#efe3cc')
for y in range(FACE0 + 4, RH, 4):
    g.rect(3, y, RW - 4, y, '#dccdb2')
g.rect(3, FACE0, RW - 4, FACE0 + 1, '#8b8070')
g.rect(56, FACE0 + 2, 80, RH - 1, '#5a3f2c'); g.rect(57, FACE0 + 3, 79, RH - 1, '#a0704a')
g.rect(58, FACE0 + 5, 78, FACE0 + 9, '#b8d4e4'); g.px(75, FACE0 + 14, '#ffd34d')
# a small "garage" window on the face
g.rect(14, FACE0 + 5, 34, FACE0 + 13, '#5a4a3a'); g.rect(15, FACE0 + 6, 33, FACE0 + 12, '#6fa8cc'); g.rect(15, FACE0 + 6, 33, FACE0 + 7, '#a8d4ec')
g.save('garage-roof')
print('ok')

# ---------- the blue Kia Seltos, parked on the street in front of the house (top-down, facing east) ----------
k = Pix(66, 32)
k.shade(34, 27, 30, 4, 0.7)
for (wx, wy) in ((12, 3), (12, 26), (50, 3), (50, 26)):
    k.rect(wx, wy, wx + 8, wy + 2, '#1f1f22')
k.rect(4, 5, 61, 26, '#2f5fb8')
k.rect(6, 5, 59, 6, '#4a7ad8'); k.rect(4, 24, 61, 26, '#244a90')
k.rect(58, 7, 63, 24, '#2f5fb8'); k.rect(62, 8, 63, 11, '#f2f2d8'); k.rect(62, 20, 63, 23, '#f2f2d8')   # hood and headlights
k.rect(2, 7, 4, 24, '#2f5fb8'); k.rect(2, 8, 3, 10, '#d83a3a'); k.rect(2, 21, 3, 23, '#d83a3a')       # tailgate and lights
k.rect(16, 8, 46, 23, '#244a90')                                                                       # roof
k.rect(17, 9, 45, 10, '#3a6ac8')
k.rect(20, 12, 42, 12, '#2a2a30'); k.rect(20, 19, 42, 19, '#2a2a30')                                   # roof rails
k.rect(46, 8, 54, 23, '#9ec4e0'); k.rect(47, 9, 53, 11, '#cfe6f6')                                     # windshield
k.rect(9, 8, 15, 23, '#7aa4c8')                                                                        # rear window
k.rect(42, 3, 45, 4, '#244a90'); k.rect(42, 27, 45, 28, '#244a90')                                     # mirrors
k.outline()
k.save('kia')
