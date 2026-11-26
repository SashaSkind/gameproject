"""Pixel-art sprites for interactable objects (keys, chests, rocks, notes...). Writes PNGs to public/assets/obj."""
from PIL import Image
import sys, os
OUT = sys.argv[1]
O = (43, 33, 24, 255)
def hx(h):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)
class C:
    def __init__(s, w, h): s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.w, s.h = w, h; s.sh = set()
    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.im.putpixel((x, y), hx(c) if isinstance(c, str) else c)
    def r(s, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, c)
    def e(s, cx, cy, rx, ry, c):
        for y in range(s.h):
            for x in range(s.w):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1: s.px(x, y, c)
    def shadow(s, cx, cy, rx, ry):
        for y in range(s.h):
            for x in range(s.w):
                if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1 and s.im.getpixel((x, y))[3] == 0:
                    s.im.putpixel((x, y), (0, 0, 0, 60)); s.sh.add((x, y))
    def outline(s):
        src = s.im.copy()
        sol = lambda x, y: 0 <= x < s.w and 0 <= y < s.h and (x, y) not in s.sh and src.getpixel((x, y))[3] > 200
        for y in range(s.h):
            for x in range(s.w):
                if not sol(x, y) and (sol(x - 1, y) or sol(x + 1, y) or sol(x, y - 1) or sol(x, y + 1)): s.im.putpixel((x, y), O)
    def save(s, name, outline=True):
        if outline: s.outline()
        s.im.save(os.path.join(OUT, name + '.png'))

def rock():
    c = C(18, 14); c.shadow(9, 11.5, 8, 2.4)
    c.e(9, 7.5, 7.5, 5, '#8a8f96'); c.e(8, 6.5, 6, 3.8, '#a4a9b0'); c.e(6.5, 5, 3, 1.8, '#c2c6cc'); c.px(12, 9, '#6e737a'); c.px(13, 8, '#6e737a'); c.px(5, 9, '#6e737a')
    c.save('rock')
def pot():
    c = C(14, 16); c.shadow(7, 14.5, 6, 1.6)
    c.r(3, 8, 10, 14, '#c2643f'); c.r(2, 7, 11, 8, '#d9774f'); c.r(9, 9, 10, 14, '#9a4a2c'); c.r(3, 9, 3, 13, '#e08a60')
    c.e(7, 5, 5, 3.5, '#3f8f3a'); c.e(6, 4, 3, 2, '#5fae45'); c.px(5, 3, '#f26b8a'); c.px(9, 4, '#ffd35a')
    c.save('pot')
def mat():
    c = C(24, 12); c.r(1, 2, 22, 10, '#a0643a'); c.r(2, 3, 21, 9, '#c4844e')
    for x in range(3, 21, 3): c.r(x, 3, x, 9, '#a0643a')
    c.save('mat')
def chest(open_):
    c = C(18, 16); c.shadow(9, 14.5, 8, 1.6)
    c.r(2, 7, 15, 14, '#9a6a44'); c.r(2, 7, 15, 8, '#b07c50'); c.r(2, 13, 15, 14, '#7a5034')
    c.r(2, 10, 15, 10, '#d8b04a'); c.r(8, 9, 9, 12, '#ffd35a')
    if open_:
        c.r(2, 2, 15, 6, '#5a3a24'); c.r(3, 4, 14, 6, '#2b1d14'); c.r(4, 5, 13, 6, '#ffd35a')
        c.px(6, 5, '#fff3a0'); c.px(11, 5, '#ffffff')
    else:
        c.r(2, 3, 15, 6, '#b07c50'); c.r(3, 3, 14, 3, '#c89462'); c.r(2, 6, 15, 6, '#d8b04a')
    c.save('chest-open' if open_ else 'chest')
def key(col, name):
    c = C(14, 8)
    c.e(3.5, 4, 3, 3, col); c.e(3.5, 4, 1.2, 1.2, (0, 0, 0, 0)); c.r(6, 3, 12, 4, col); c.r(10, 5, 10, 6, col); c.r(12, 5, 12, 6, col)
    c.px(2, 2, '#ffffff'); c.save(name)
def note():
    c = C(14, 12); c.r(1, 1, 12, 10, '#fbf4e2'); c.r(1, 1, 12, 2, '#ffffff'); c.r(12, 1, 12, 10, '#e6dcc6')
    for y in (4, 6, 8): c.r(3, y, 10, y, '#9a8a72')
    c.save('note')
def envelope():
    c = C(14, 10); c.r(1, 1, 12, 8, '#fff3d6'); c.r(1, 1, 12, 1, '#c9a35d')
    for i in range(6): c.px(1 + i, 1 + i // 1 if i < 5 else 5, '#c9a35d'); c.px(12 - i, 1 + i if i < 5 else 5, '#c9a35d')
    c.r(6, 5, 7, 6, '#d9534f'); c.save('envelope')
def bottle():
    c = C(16, 10); c.shadow(8, 8.5, 7, 1.4)
    c.r(2, 3, 11, 7, '#7fd0c0'); c.r(12, 4, 14, 6, '#7fd0c0'); c.r(14, 4, 14, 6, '#a0643a'); c.r(3, 3, 10, 3, '#c8f4ec')
    c.r(4, 4, 9, 6, '#fbf4e2'); c.save('bottle')
def mailbox(open_):
    c = C(16, 24); c.shadow(8, 22.5, 6, 1.6)
    c.r(7, 11, 8, 22, '#6e4a2a')
    c.r(2, 3, 13, 11, '#3d6fb0'); c.e(7.5, 4, 6, 3, '#3d6fb0'); c.r(3, 3, 12, 4, '#6a9ad8')
    c.r(13, 2, 13, 7, '#d9534f'); c.r(13, 2, 14, 3, '#d9534f')
    if open_: c.r(1, 5, 2, 10, '#2b3d5a'); c.r(3, 5, 12, 10, '#1c2840'); c.r(4, 8, 10, 10, '#fbf4e2')
    else: c.r(2, 9, 13, 11, '#2e5a92')
    c.save('mailbox-open' if open_ else 'mailbox')
def lockbox(open_):
    c = C(16, 14); c.shadow(8, 12.5, 7, 1.6)
    c.r(1, 5, 14, 12, '#5f6870'); c.r(1, 5, 14, 6, '#7a848c'); c.r(1, 11, 14, 12, '#474e55')
    c.r(5, 7, 10, 10, '#2b2f33');
    for i, col in enumerate(('#ffd35a', '#ffd35a', '#ffd35a')): c.r(6 + i * 1, 8, 6 + i * 1, 9, col)
    if open_: c.r(1, 1, 14, 4, '#474e55'); c.r(2, 2, 13, 4, '#2b2f33'); c.r(4, 3, 11, 4, '#fbf4e2')
    else: c.r(1, 3, 14, 4, '#7a848c'); c.r(7, 1, 8, 3, '#c0c6cc')
    c.save('lockbox-open' if open_ else 'lockbox')
def lever(on):
    c = C(14, 16); c.shadow(7, 14.5, 6, 1.4)
    c.r(2, 10, 11, 14, '#6e747a'); c.r(2, 10, 11, 11, '#9aa0a6')
    if on: 
        for i in range(7): c.r(7 + i // 2, 9 - i, 7 + i // 2, 9 - i, '#8a603a')
        c.e(11, 2.5, 2, 2, '#5aa66b')
    else:
        for i in range(7): c.r(6 - i // 2, 9 - i, 6 - i // 2, 9 - i, '#8a603a')
        c.e(3, 2.5, 2, 2, '#d9534f')
    c.save('lever-on' if on else 'lever-off')
def plate(down):
    c = C(18, 12); c.r(1, 2, 16, 10, '#6e747a'); c.r(2, 3, 15, 9, '#9aa0a6' if not down else '#7a8088'); c.r(2, 3, 15, 3, '#c0c6cc' if not down else '#8a9098')
    c.e(9, 6, 3, 2, '#d8b04a' if down else '#b8bec4'); c.save('plate-down' if down else 'plate', outline=False)
def crate():
    c = C(16, 18); c.shadow(8, 16, 7.5, 1.6)
    c.r(1, 2, 14, 15, '#b07c50'); c.r(1, 2, 14, 3, '#c89462'); c.r(1, 14, 14, 15, '#7a5034')
    c.r(1, 2, 2, 15, '#8a5a36'); c.r(13, 2, 14, 15, '#8a5a36')
    for i in range(10): c.px(3 + i, 4 + i, '#8a5a36'); c.px(4 + i, 4 + i, '#8a5a36')
    c.save('crate')
def dig():
    c = C(16, 10); c.e(8, 5.5, 7, 3.5, '#7a5a38'); c.e(8, 5, 5, 2.4, '#9a7448')
    for (x, y) in ((4, 4), (11, 6), (8, 3)): c.px(x, y, '#c9a470')
    c.save('dig', outline=False)
def hole():
    c = C(16, 10); c.e(8, 5.5, 7, 3.5, '#7a5a38'); c.e(8, 5.5, 5, 2.5, '#2b1d14'); c.save('hole', outline=False)
def shovel():
    c = C(16, 16)
    for i in range(10): c.px(2 + i, 13 - i, '#8a603a'); c.px(3 + i, 13 - i, '#a0743a')
    c.r(1, 12, 3, 14, '#6e4a2a'); c.e(12.5, 3.5, 3, 3, '#a8b0b8'); c.e(13, 3, 1.5, 1.5, '#d4d8dc')
    c.save('shovel')
def treat():
    c = C(14, 8); c.r(3, 3, 10, 4, '#f1dcb6'); c.e(2.5, 2.5, 2, 2, '#f1dcb6'); c.e(2.5, 5.5, 2, 2, '#f1dcb6'); c.e(11.5, 2.5, 2, 2, '#f1dcb6'); c.e(11.5, 5.5, 2, 2, '#f1dcb6')
    c.r(3, 3, 10, 3, '#ffffff'); c.save('treat')
def photo():
    c = C(14, 16); c.r(1, 1, 12, 14, '#ffffff'); c.r(2, 2, 11, 10, '#8fb3c9'); c.r(2, 7, 11, 10, '#6fa860'); c.e(9, 4, 1.5, 1.5, '#ffd35a'); c.r(1, 14, 12, 14, '#e6e0d4')
    c.save('photo')
def star():
    c = C(12, 12)
    pts = [(5, 0), (6, 0), (5, 1), (6, 1), (4, 2), (7, 2), (0, 4), (1, 4), (2, 4), (3, 4), (8, 4), (9, 4), (10, 4), (11, 4)]
    c.r(4, 2, 7, 8, '#ffd35a'); c.r(1, 4, 10, 6, '#ffd35a'); c.r(5, 0, 6, 2, '#ffd35a'); c.r(2, 7, 4, 9, '#ffd35a'); c.r(7, 7, 9, 9, '#ffd35a'); c.r(1, 9, 3, 10, '#ffd35a'); c.r(8, 9, 10, 10, '#ffd35a')
    c.r(5, 3, 6, 5, '#fff3a0'); c.save('star')
def leaves():
    c = C(20, 12)
    import random; r = random.Random(3)
    c.e(10, 7, 9, 4.5, '#b8742a'); c.e(8, 6, 6, 3, '#d8963a')
    for _ in range(18): c.px(r.randint(3, 16), r.randint(4, 9), r.choice(['#e8b040', '#a85a20', '#f0c860']))
    c.save('leaves')
def sign():
    c = C(18, 18); c.shadow(9, 16.5, 5, 1.4); c.r(8, 9, 9, 16, '#6e4a2a'); c.r(1, 2, 16, 10, '#a0743a'); c.r(1, 2, 16, 3, '#c49060'); c.r(1, 10, 16, 10, '#7a5034')
    c.r(4, 5, 13, 5, '#5a3a24'); c.r(4, 7, 10, 7, '#5a3a24'); c.save('sign')
def door(open_):
    c = C(16, 22)
    c.r(1, 1, 14, 21, '#5a3a24')
    if open_: c.r(2, 2, 13, 21, '#1c140e'); c.r(2, 2, 4, 21, '#8a603a')
    else: c.r(2, 2, 13, 21, '#9a6a44'); c.r(4, 4, 11, 10, '#b07c50'); c.r(4, 13, 11, 19, '#b07c50'); c.px(11, 12, '#ffd35a'); c.r(6, 11, 7, 12, '#2b2b2b')
    c.save('door-open' if open_ else 'door')
def sparkle():
    c = C(9, 9); c.r(4, 0, 4, 8, '#fff3a0'); c.r(0, 4, 8, 4, '#fff3a0'); c.r(3, 3, 5, 5, '#ffffff'); c.save('sparkle', outline=False)

def toy_rope():
    c = C(16, 8)
    c.r(3, 3, 12, 4, '#e8705a'); c.r(5, 3, 6, 4, '#ffffff'); c.r(9, 3, 10, 4, '#3d6fb0')
    c.e(2, 3.5, 2, 2.5, '#f1dcb6'); c.e(13.5, 3.5, 2, 2.5, '#f1dcb6'); c.save('toy-rope')
def toy_duck():
    c = C(12, 11); c.shadow(6, 9.5, 5, 1.2)
    c.e(6, 6.5, 5, 3.5, '#ffd35a'); c.e(8, 3.5, 2.5, 2.5, '#ffd35a'); c.r(10, 3, 11, 4, '#f08a3a'); c.px(8, 3, '#2b2118'); c.px(4, 5, '#fff3a0')
    c.save('toy-duck')
def ball():
    c = C(10, 10); c.shadow(5, 8.6, 4, 1.2)
    c.e(5, 4.5, 4, 4, '#c8e83a'); c.e(4, 3.5, 2, 1.6, '#e4f88a')
    for x in range(2, 8): c.px(x, 4 + (1 if x in (3, 6) else 0), '#ffffff')
    c.save('ball')
def poop():
    c = C(10, 9); c.e(5, 6.5, 4.5, 2.4, '#6b4226'); c.e(5, 4.5, 3.2, 2, '#7d5030'); c.e(5, 2.8, 1.8, 1.5, '#8a5a36'); c.px(4, 4, '#a8784e')
    c.save('poop')
def stink():
    c = C(14, 12)
    for k, x0 in enumerate((2, 6, 10)):
        for y in range(0, 11):
            c.px(x0 + (1 if (y // 2 + k) % 2 else 0), y, '#9ab04a')
    c.save('stink', outline=False)
def sink():
    c = C(22, 22); c.shadow(11, 20.5, 9, 1.6)
    c.r(3, 9, 18, 19, '#c0c6cc'); c.r(3, 9, 18, 10, '#e2e6ea'); c.r(5, 11, 16, 14, '#6fa8cc'); c.r(5, 11, 16, 11, '#a8d4ec')
    c.r(10, 3, 11, 9, '#8a9098'); c.r(10, 3, 14, 4, '#8a9098'); c.r(5, 16, 6, 19, '#8a9098'); c.r(15, 16, 16, 19, '#8a9098')
    c.save('sink')
def treatbox():
    c = C(16, 14); c.shadow(8, 12.5, 7, 1.4)
    c.r(1, 3, 14, 11, '#d9534f'); c.r(1, 3, 14, 4, '#e8807c'); c.r(1, 1, 14, 3, '#b8403c')
    c.r(4, 6, 11, 9, '#fbf4e2'); c.r(5, 7, 10, 7, '#d9534f'); c.r(5, 8, 7, 8, '#d9534f')
    c.save('treatbox')
def treats():
    c = C(12, 8)
    c.e(3, 4, 2.5, 2, '#c89462'); c.e(8, 3.5, 2.5, 2, '#b07c50'); c.e(6, 5.5, 2.4, 1.8, '#d8a874'); c.save('treats')
def bridge():
    c = C(28, 124)
    c.r(3, 0, 24, 123, '#8a603a')
    for y in range(0, 124, 6): c.r(3, y, 24, y + 4, '#b07c50'); c.r(3, y, 24, y, '#c89462')
    c.r(1, 0, 2, 123, '#6e4a2a'); c.r(25, 0, 26, 123, '#6e4a2a')
    for y in range(0, 124, 20): c.r(0, y, 3, y + 3, '#5a3a24'); c.r(24, y, 27, y + 3, '#5a3a24')
    c.save('bridge')
def dogbed():
    c = C(36, 24); c.shadow(18, 21, 17, 3)
    c.e(18, 12, 17, 10, '#7a5a8a'); c.e(18, 12, 13, 7, '#9a7aaa'); c.e(18, 13, 11, 5.5, '#efe4f4'); c.e(15, 11, 4, 2, '#ffffff')
    c.save('dogbed')
def bubble():
    c = C(10, 10); c.e(5, 5, 4, 4, '#dff4ff'); c.e(4, 4, 1.5, 1.5, '#ffffff'); c.save('suds', outline=False)

for f in (toy_rope, toy_duck, ball, poop, stink, sink, treatbox, treats, bridge, dogbed, bubble): f()
for f in (rock, pot, mat, note, envelope, bottle, crate, dig, hole, shovel, treat, photo, star, leaves, sign, sparkle): f()
for b in (False, True): chest(b); mailbox(b); lockbox(b); lever(b); plate(b); door(b)
key('#ffd35a', 'key'); key('#c0c6cc', 'key-silver')
print(len(os.listdir(OUT)))
