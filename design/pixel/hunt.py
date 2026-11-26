"""The clue stone on the patio (where every envelope code goes in) and the hint note that appears after each chapter.

Writes public/assets/yard/: clue-stone.png, hint-note.png.
"""
import os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'yard_world.py')).read()
ns = {}
exec(compile(src.split('# ===================== ground =====================')[0], 'yard_helpers', 'exec'), ns)
Pix = ns['Pix']

# a mossy stone lectern with a glowing slot for the code
s = Pix(24, 28)
s.shade(12, 25, 10, 2.5, 0.7)
s.rect(5, 12, 18, 25, '#8f8a80'); s.rect(5, 12, 6, 25, '#a8a398'); s.rect(17, 12, 18, 25, '#77726a')
s.rect(2, 6, 21, 12, '#a8a398'); s.rect(2, 6, 21, 7, '#c4bfb2'); s.rect(2, 11, 21, 12, '#8f8a80')
s.rect(7, 8, 16, 9, '#2b2118'); s.rect(8, 8, 15, 8, '#8fe3ff')
s.rect(9, 16, 14, 21, '#6e695f'); s.rect(10, 17, 13, 20, '#ffd34d')       # a little envelope carved in front
s.px(10, 17, '#e8b830'); s.px(13, 17, '#e8b830'); s.px(11, 18, '#e8b830'); s.px(12, 18, '#e8b830')
for (x, y) in ((3, 6), (4, 6), (19, 7), (6, 24), (16, 13)):
    s.px(x, y, '#5a8a4a')
s.outline()
s.save('clue-stone')

# a folded paper note
n = Pix(14, 12)
n.rect(1, 2, 12, 10, '#fff8e8'); n.rect(1, 2, 12, 3, '#ffffff'); n.rect(7, 2, 7, 10, '#e8dcc4')
for y in (5, 7):
    n.rect(2, y, 5, y, '#b8a888'); n.rect(9, y, 11, y, '#b8a888')
n.px(12, 1, '#e0684b'); n.px(11, 1, '#e0684b'); n.px(12, 2, '#e0684b')
n.outline()
n.save('hint-note')
print('ok')

# Buster's toy (confirmed from a photo): a red-and-black rubber Santa chicken
OBJ = os.path.join(os.path.dirname(OUT.rstrip('/')), 'obj')
c = Pix(18, 14)
c.rect(3, 5, 13, 11, '#d8302a'); c.rect(4, 4, 12, 4, '#e8483a')          # red body
c.rect(3, 8, 13, 9, '#1d1a19'); c.rect(7, 8, 8, 9, '#e8c84a')             # black belt + buckle
c.rect(13, 2, 16, 6, '#f4e8d0'); c.px(15, 3, '#1d1a19')                   # head
c.rect(16, 4, 17, 5, '#f0a030')                                            # beak
c.rect(12, 0, 15, 2, '#d8302a'); c.rect(12, 2, 16, 2, '#ffffff'); c.px(11, 0, '#ffffff')  # Santa hat
c.rect(1, 4, 3, 6, '#1d1a19')                                              # tail
c.rect(5, 12, 5, 13, '#f0a030'); c.rect(10, 12, 10, 13, '#f0a030')        # legs
c.outline()
c.im.save(os.path.join(OBJ, 'toy-chicken.png'))
print('chicken ok')

# Marchello's sweater (worn over his back), clean and dirty
for name, base, hi in (('sweater', '#d8403a', '#f06a5a'), ('sweater-dirty', '#9a5a40', '#b0704e')):
    w = Pix(16, 10)
    w.rect(1, 1, 14, 8, base); w.rect(2, 1, 13, 2, hi)
    for x in range(2, 14, 3):
        w.px(x, 4, '#ffffff' if name == 'sweater' else '#d8c8b0'); w.px(x + 1, 5, '#ffffff' if name == 'sweater' else '#d8c8b0')
    w.rect(0, 2, 1, 7, base); w.rect(14, 2, 15, 7, base)
    if name != 'sweater':
        for (x, y, r) in ((4, 6, 1.6), (10, 3, 1.8), (12, 7, 1.2), (7, 2, 1.1)):
            w.disc(x, y, r, '#5a3a22')
    w.outline()
    w.im.save(os.path.join(OBJ, name + '.png'))
print('sweater ok')
