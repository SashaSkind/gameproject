"""Pixel-art sprite sheets: walk cycles with head bob and little legs (people 16x24, dogs 24x16)."""
from PIL import Image
import sys, os
OUT = sys.argv[1]
OUTLINE = (43, 33, 24, 255)
SHADOW = (0, 0, 0, 60)

def hexc(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

class Canvas:
    def __init__(s, w, h):
        s.im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); s.w, s.h = w, h; s.shadow = set()
    def px(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.im.putpixel((x, y), c)
    def rect(s, x0, y0, x1, y1, c):  # inclusive
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, c)
    def shadow_ellipse(s, cx, cy, rx, ry):
        for y in range(s.h):
            for x in range(s.w):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and s.im.getpixel((x, y))[3] == 0:
                    s.im.putpixel((x, y), SHADOW); s.shadow.add((x, y))
    def outline(s):
        src = s.im.copy()
        def solid(x, y):
            return 0 <= x < s.w and 0 <= y < s.h and (x, y) not in s.shadow and src.getpixel((x, y))[3] > 200
        for y in range(s.h):
            for x in range(s.w):
                if solid(x, y): continue
                if solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1):
                    s.im.putpixel((x, y), OUTLINE)

PEOPLE = {
    # From her photo: long straight brown hair with lighter caramel ends, center part,
    # oversized black hoodie, medium-blue straight jeans.
    'elsie': dict(skin='#f6d3bb', skin2='#e6b497', hair='#5e3a26', hair2='#7c5034', hair3='#4a2c1c', ends='#a8744a', top='#36343c', top2='#4b4853', top3='#25232a', pants='#5a7fb6', pants2='#41629a', shoe='#f4f0e6', long=True, hoodie=True),
    'mom': dict(skin='#f2cdb2', skin2='#dcb090', hair='#8a6a4a', hair2='#a8865e', hair3='#6e5238', top='#6fae8f', top2='#8cc6a8', top3='#568c72', pants='#4a4f63', pants2='#363a4a', shoe='#eeeeee', long=True),
    'dad': dict(skin='#efc9ad', skin2='#d8a888', hair='#6b5a4a', hair2='#857260', hair3='#54463a', top='#d9a441', top2='#ecc062', top3='#b58630', pants='#5a5148', pants2='#433c35', shoe='#333333', long=False),
    'ruby': dict(skin='#f5d2b8', skin2='#e0b090', hair='#7a4a2a', hair2='#9a6440', hair3='#5a3420', top='#8f7fd8', top2='#ab9ee6', top3='#7264b8', pants='#3e4a6b', pants2='#2c3550', shoe='#ffffff', long=True),
    'arkhip': dict(skin='#f0cdb0', skin2='#d8ac8c', hair='#b08a50', hair2='#c9a468', hair3='#8a6a3a', top='#3a8a6a', top2='#56a886', top3='#2c6e54', pants='#2b2b33', pants2='#1d1d24', shoe='#222222', long=False),
    'ranger': dict(skin='#e8c4a4', skin2='#d0a484', hair='#5a4a3a', hair2='#74624e', hair3='#40342a', top='#8a8a5a', top2='#a4a470', top3='#6e6e46', pants='#4a5a3a', pants2='#36422a', shoe='#3a2a1a', long=False),
    # His brother Maksim: 9 years old, lighter hair (drawn at full size; the game shows him smaller).
    'maksim': dict(skin='#f3d0b2', skin2='#ddb092', hair='#c4a060', hair2='#dcbc7c', hair3='#9a7a44', top='#d8604a', top2='#ec806a', top3='#b44a38', pants='#4a5a7a', pants2='#36425a', shoe='#e8e8e8', long=False),
    'him': dict(skin='#f0cbab', skin2='#d9a888', hair='#3b2a20', hair2='#5a4030', hair3='#2a1d16', top='#4f7fb0', top2='#74a0cf', top3='#3c6390', pants='#55504a', pants2='#3e3a36', shoe='#2b2b2b', long=False),
}

def person(st, d, f):
    c = Canvas(16, 24)
    C = {k: hexc(v) for k, v in st.items() if isinstance(v, str)}
    up = 1 if f in (0, 2) else 0  # contact frames sit 1px lower: the head bob
    c.shadow_ellipse(7.5, 22.5, 5.5, 1.4)
    # legs: contact frames have one leg reaching (longer) and one lifted (shorter)
    if d in ('down', 'up'):
        L = {0: (4, 2), 1: (3, 3), 2: (2, 4), 3: (3, 3)}[f]
        for lx, ln in ((5, L[0]), (9, L[1])):
            c.rect(lx, 18 + up - 1, lx + 1, 18 + up - 1 + ln, C['pants'])
            c.rect(lx + 1, 18 + up - 1, lx + 1, 18 + up - 1 + ln, C['pants2'])
            c.rect(lx, 18 + up + ln, lx + 1, 18 + up + ln, C['shoe'])
    else:
        # side: legs scissor
        pos = {0: (4, 10), 1: (7, 7), 2: (10, 4), 3: (7, 7)}[f]
        for i, lx in enumerate(pos):
            col = C['pants2'] if i == 1 else C['pants']
            c.rect(lx, 18 + up - 1, lx + 1, 21, col)
            c.rect(lx, 22 - (1 if up else 0), lx + 2, 22 - (1 if up else 0), C['shoe'])
    # torso
    y0 = 11 + up
    if d == 'side':
        c.rect(5, y0, 10, y0 + 6, C['top']); c.rect(5, y0, 5, y0 + 6, C['top2']); c.rect(10, y0, 10, y0 + 6, C['top3']); c.rect(5, y0 + 6, 10, y0 + 6, C['top3'])
        swing = {0: 2, 1: 0, 2: -2, 3: 0}[f]
        c.rect(7 + swing // 2, y0 + 1, 8 + swing // 2, y0 + 5, C['top3']); c.px(7 + swing // 2, y0 + 6, C['skin']); c.px(8 + swing // 2, y0 + 6, C['skin'])
    else:
        c.rect(4, y0, 11, y0 + 6, C['top']); c.rect(4, y0, 4, y0 + 6, C['top2']); c.rect(11, y0, 11, y0 + 6, C['top3']); c.rect(4, y0 + 6, 11, y0 + 6, C['top3'])
        al = {0: 0, 1: 1, 2: 2, 3: 1}[f]; ar = 2 - al
        c.rect(3, y0 + 1, 3, y0 + 3 + al, C['top3']); c.px(3, y0 + 4 + al, C['skin'])
        c.rect(12, y0 + 1, 12, y0 + 3 + ar, C['top3']); c.px(12, y0 + 4 + ar, C['skin'])
        if d == 'down': c.rect(6, y0, 9, y0, C['top2'])
    if st.get('hoodie'):
        if d == 'down':
            c.rect(5, y0 + 4, 10, y0 + 5, C['top3'])
            c.rect(6, y0, 9, y0, C['top3'])
            c.px(6, y0 + 1, C['top2']); c.px(9, y0 + 1, C['top2'])
        elif d == 'up':
            c.rect(5, y0, 10, y0 + 2, C['top2'])
            c.rect(6, y0 + 2, 9, y0 + 2, C['top3'])
        else:
            c.rect(5, y0, 6, y0 + 2, C['top2'])
            c.rect(6, y0 + 4, 9, y0 + 5, C['top3'])
    # head
    hy = 1 + up
    if d == 'down':
        if st['long']: c.rect(3, hy + 3, 12, hy + 11, C['hair3'])
        c.rect(4, hy + 1, 11, hy + 9, C['skin']); c.rect(4, hy + 8, 11, hy + 9, C['skin2'])
        c.rect(3, hy, 12, hy + 3, C['hair']); c.rect(5, hy, 9, hy, C['hair2']); c.rect(4, hy + 1, 6, hy + 1, C['hair2'])
        c.rect(3, hy + 3, 4, hy + 6 if not st['long'] else hy + 10, C['hair']); c.rect(11, hy + 3, 12, hy + 6 if not st['long'] else hy + 10, C['hair'])
        c.px(5, hy + 4, C['hair']); c.px(10, hy + 4, C['hair'])
        if 'ends' in C:
            c.px(7, hy, C['hair3']); c.px(8, hy, C['hair3']); c.px(7, hy + 1, C['hair3'])
            c.rect(3, hy + 11, 4, hy + 13, C['ends']); c.rect(11, hy + 11, 12, hy + 13, C['ends'])
            c.rect(3, hy + 9, 3, hy + 10, C['hair2']); c.rect(12, hy + 9, 12, hy + 10, C['hair2'])
        c.rect(6, hy + 5, 6, hy + 6, OUTLINE); c.rect(9, hy + 5, 9, hy + 6, OUTLINE)
        c.px(5, hy + 7, hexc('#f09a8a')); c.px(10, hy + 7, hexc('#f09a8a'))
    elif d == 'up':
        c.rect(4, hy + 1, 11, hy + 9, C['skin'])
        c.rect(3, hy, 12, hy + (11 if st['long'] else 7), C['hair']); c.rect(5, hy, 10, hy + 1, C['hair2']); c.rect(4, hy + 2, 5, hy + 6, C['hair2'])
        c.rect(3, hy + 8, 12, hy + (11 if st['long'] else 7), C['hair3'] if st['long'] else C['hair'])
        if 'ends' in C:
            c.rect(3, hy + 12, 12, hy + 13, C['ends']); c.rect(4, hy + 14, 11, hy + 14, C['ends'])
            c.rect(7, hy, 8, hy + 3, C['hair3'])
    else:
        if st['long']: c.rect(3, hy + 3, 7, hy + 11, C['hair3'])
        c.rect(5, hy + 1, 11, hy + 9, C['skin']); c.rect(5, hy + 8, 11, hy + 9, C['skin2'])
        c.rect(4, hy, 11, hy + 3, C['hair']); c.rect(6, hy, 10, hy, C['hair2'])
        c.rect(4, hy + 3, 7, hy + (10 if st['long'] else 6), C['hair']); c.rect(5, hy + 4, 6, hy + 5, C['hair2'])
        c.rect(10, hy + 5, 10, hy + 6, OUTLINE); c.px(10, hy + 7, hexc('#f09a8a'))
        if 'ends' in C:
            c.rect(3, hy + 11, 6, hy + 13, C['ends']); c.rect(3, hy + 8, 3, hy + 10, C['hair2'])
    c.outline()
    return c.im

DOGS = {
    'Marchello': dict(body='#f8f5ef', body2='#ffffff', body3='#d8d2c6', ear='#24201f', nose='#111111', patch='#24201f', long=True),
    'Sonny': dict(body='#26232a', body2='#3a3640', body3='#18161b', ear='#26232a', nose='#e9a3b0', blaze='#f4f1ec', chest='#f4f1ec', paws='#f4f1ec', spots=True, puppy=True),
    'Nola': dict(body='#cfa36f', body2='#e0bb88', body3='#a88050', ear='#9a9690', nose='#2a2220', beard='#a8a49e', fringe='#b98b58', curly=True),
    'June': dict(body='#fbf7f0', body2='#ffffff', body3='#ddd3c4', ear='#a0522d', nose='#3a2a22', patch='#a0522d', back='#9a5a34', curly=True),
    # Montenegro: the trail dog from the parking lot. Black and tan German Shepherd mix, one floppy ear, no name.
    'Shep': dict(body='#c08040', body2='#d6964e', body3='#94602c', ear='#1d1a19', nose='#111111', beard='#2a2220', saddle='#1d1a19', one_up=True, big=True),
}

def rrect(c, x0, y0, x1, y1, col):
    c.rect(x0 + 1, y0, x1 - 1, y1, col); c.rect(x0, y0 + 1, x1, y1 - 1, col)

def dog(st, f, pose='trot'):
    c = Canvas(24, 18)
    C = {k: hexc(v) for k, v in st.items() if isinstance(v, str)}
    up = 1 if (f in (1, 3) and pose == 'trot') else 0          # airborne frames sit 1px higher: the bounce
    puppy = st.get('puppy')
    by = 8 - up
    c.shadow_ellipse(11.5, 16.6, 7.5, 1.2)
    # little legs: front and back pairs swap reach each step
    reach = {0: (-1, 1), 1: (0, 0), 2: (1, -1), 3: (0, 0)}[f] if pose == 'trot' else (0, 0)
    if pose == 'sit':
        by = 10
        c.shadow_ellipse(10.5, 16.6, 7, 1.2)
        rrect(c, 4, by + 1, 12, by + 7, C['body'])                  # haunch on the ground
        c.rect(5, by + 7, 12, by + 7, C['body3'])
        rrect(c, 8, by - 3, 15, by + 4, C['body'])                  # back rising to the chest
        c.rect(11, by + 4, 12, 16, C['body']); c.rect(14, by + 4, 15, 16, C['body3'])  # straight front legs
        if 'paws' in C: c.rect(11, 16, 15, 16, C['paws'])
        if 'chest' in C: c.rect(13, by - 2, 15, by + 4, C['chest'])
        if 'back' in C: rrect(c, 6, by + 1, 9, by + 3, C['back'])
        if 'saddle' in C: rrect(c, 5, by - 1, 12, by + 3, C['saddle'])
        c.rect(1, by + 5, 4, by + 6, C['body'])                     # tail curled on the ground
        hy = by - 9 - (1 if puppy else 0)
        return finish_head(c, C, st, hy, 11, puppy)
    if pose == 'lie':
        by = 11
        rrect(c, 3, by, 18, by + 4, C['body']); c.rect(4, by, 16, by, C['body2'])
        c.rect(17, by + 4, 22, by + 5, C.get('paws', C['body']))   # front paws stretched out
        if 'back' in C: rrect(c, 7, by, 11, by + 1, C['back'])
        if 'saddle' in C: rrect(c, 5, by, 14, by + 2, C['saddle'])
        c.rect(0, by + 2, 3, by + 3, C['body'])
        hy = by - 4 - (1 if puppy else 0)
        return finish_head(c, C, st, hy, 15, puppy, closed=True)
    legs = [(5 + reach[0], 'body3'), (8 - reach[0], 'body'), (12 + reach[1], 'body3'), (15 - reach[1], 'body')]
    for lx, key in legs:
        bottom = 16 - (1 if (up and key == 'body3') else 0)
        c.rect(lx, by + 4, lx + 1, bottom, C[key])
        if 'paws' in C: c.rect(lx, bottom, lx + 1, bottom, C['paws'])
    # body
    rrect(c, 4, by, 17, by + 5, C['body'])
    c.rect(5, by, 15, by, C['body2'])
    c.rect(5, by + 5, 16, by + 5, C['body3'])
    if st.get('long'):
        c.rect(4, by + 5, 17, by + 6, C['body'])
        for x in range(5, 17, 2): c.px(x, by + 6, C['body3'])
    if st.get('curly'):
        for x in range(5, 16, 3): c.px(x, by + 2, C['body3']); c.px(x + 1, by + 1, C['body2'])
    if 'back' in C: rrect(c, 7, by, 11, by + 2, C['back'])
    if 'saddle' in C: rrect(c, 4, by, 15, by + 3, C['saddle']); c.rect(6, by, 13, by, hexc('#34302c'))
    if 'chest' in C: c.rect(15, by + 2, 17, by + 5, C['chest'])
    # tail: wags up and down with the step (or fast when happy)
    ty = by - (2 if f in (0, 2) else 1)
    if pose == 'wag': ty = by - 3
    if st.get('curly'):
        c.rect(2, ty, 3, ty + 1, C['body']); c.px(3, ty + 2, C['body']); c.px(1, ty - 1, C['body2'])
    else:
        c.rect(1, ty - 1, 3, ty + 1, C['body']); c.px(0, ty - 2, C['body2'])
    # head: round, and it lags the body by a pixel so it nods as she runs
    hy = by - 5 + (0 if up else 1) - (1 if puppy else 0)
    if pose == 'sniff': hy += 5
    return finish_head(c, C, st, hy, 14, puppy, wag=(pose == 'wag'), up=up)

def finish_head(c, C, st, hy, hx, puppy, closed=False, wag=False, up=0):
    hs = 8 if puppy else 7
    rrect(c, hx, hy, hx + hs - 1, hy + hs - 1, C['body'])
    c.rect(hx + 1, hy, hx + hs - 3, hy, C['body2'])
    # muzzle and nose
    mz = C.get('beard', C['body2'])
    rrect(c, hx + hs - 2, hy + 3, hx + hs + 1, hy + hs - 1, mz)
    if 'blaze' in C: c.rect(hx + hs - 3, hy, hx + hs - 2, hy + 3, C['blaze']); rrect(c, hx + hs - 2, hy + 3, hx + hs + 1, hy + hs - 1, C['blaze'])
    c.rect(hx + hs, hy + 3, hx + hs + 1, hy + 4, C['nose'])
    if st.get('spots'): c.px(hx + hs + 1, hy + 4, OUTLINE)
    # eye (patch around it for Marchello and June; fringe hides Nola's)
    ex, ey = hx + hs - 3, hy + 2
    if 'patch' in C: rrect(c, ex - 1, ey - 1, ex + 1, ey + 1, C['patch'])
    if 'fringe' in C:
        c.rect(hx + 1, hy, hx + hs - 1, hy + 2, C['fringe']); c.px(hx + hs - 2, hy + 3, C['fringe'])
    elif not closed:
        c.px(ex, ey, OUTLINE)
    if wag: c.px(hx + hs, hy + 6, hexc('#e9778a')); c.px(hx + hs - 1, hy + 6, hexc('#e9778a'))
    # floppy ear hangs at the back of the head and swings opposite to the bounce
    eary = hy + 1 + (1 if up else 0)
    c.rect(hx, eary, hx + 2, eary + 4, C['ear']); c.px(hx + 1, eary + 5, C['ear'])
    if st.get('one_up'):
        # the other ear stands straight up
        c.rect(hx + 2, hy - 2, hx + 4, hy, C['ear']); c.rect(hx + 3, hy - 3, hx + 3, hy - 3, C['ear'])
        c.px(hx + 3, hy - 1, hexc('#c08040'))
    c.outline()
    # eye on top of the outline pass for patch dogs (so it stays a dark dot with a glint)
    if 'patch' in C:
        c.im.putpixel((ex, ey), OUTLINE if not closed else c.im.getpixel((ex, ey)))
    if closed: c.im.putpixel((ex, ey), OUTLINE); c.im.putpixel((ex - 1, ey), OUTLINE)
    return c.im

def sheet(frames, cols, fw, fh):
    rows = (len(frames) + cols - 1) // cols
    im = Image.new('RGBA', (cols * fw, rows * fh), (0, 0, 0, 0))
    for i, f in enumerate(frames): im.paste(f, ((i % cols) * fw, (i // cols) * fh))
    return im

for name, st in PEOPLE.items():
    frames = [person(st, d, f) for d in ('down', 'up', 'side') for f in range(4)]
    sheet(frames, 4, 16, 24).save(os.path.join(OUT, f'sheet_{name}.png'))
POSES = ['trot0', 'trot1', 'trot2', 'trot3', 'stand', 'wag', 'sit', 'lie', 'sniff']
def dog_pose(st, p):
    if p.startswith('trot'): return dog(st, int(p[-1]))
    if p == 'stand': return dog(st, 1, 'stand')
    return dog(st, 1, p)
dframes = [dog_pose(st, p) for st in DOGS.values() for p in POSES]
sheet(dframes, len(POSES), 24, 18).save(os.path.join(OUT, 'sheet_dogs.png'))
# a big preview to inspect
pv = Image.new('RGBA', (64 * 2 + 216 + 16, 74), (120, 180, 90, 255))
pv.paste(Image.open(os.path.join(OUT, 'sheet_elsie.png')), (0, 0), Image.open(os.path.join(OUT, 'sheet_elsie.png')))
pv.paste(Image.open(os.path.join(OUT, 'sheet_him.png')), (68, 0), Image.open(os.path.join(OUT, 'sheet_him.png')))
d = Image.open(os.path.join(OUT, 'sheet_dogs.png')); pv.paste(d, (140, 0), d)
pv.resize((pv.width * 6, pv.height * 6), Image.NEAREST).save(os.path.join(OUT, 'preview_sprites.png'))
print('ok')
