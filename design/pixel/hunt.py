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
