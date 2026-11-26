import json, math, sys
d = json.load(open(sys.argv[1]))
out = sys.argv[2]
sx, sy = d['transform']['scale']; tx, ty = d['transform']['translate']
arcs = []
for a in d['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy
        pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(idx):
    pts = []
    for i in idx:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts += a if not pts else a[1:]
    return pts
LAT0, LAT1, LON0, LON1 = 46.7, 37.8, -125.2, -119.3
K = 170.0
C = math.cos(math.radians(42.3))
def P(lon, lat): return (round((lon - LON0) * C * K, 1), round((LAT0 - lat) * K, 1))
W = round((LON1 - LON0) * C * K); H = round((LAT0 - LAT1) * K)
def rdp(pl, eps):
    if len(pl) < 3: return pl
    (ax, ay), (bx, by) = pl[0], pl[-1]
    L = math.hypot(bx - ax, by - ay)
    dmax = 0; idx = 0
    for i in range(1, len(pl) - 1):
        x, y = pl[i]
        dd = abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / L if L > 1e-6 else math.hypot(x - ax, y - ay)
        if dd > dmax: dmax = dd; idx = i
    if dmax > eps: return rdp(pl[:idx + 1], eps)[:-1] + rdp(pl[idx:], eps)
    return [pl[0], pl[-1]]
states = {}
for g in d['objects']['states']['geometries']:
    name = g['properties']['name']
    if name not in ('Oregon', 'California', 'Washington', 'Nevada', 'Idaho'): continue
    polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
    rings = []
    for poly in polys:
        r = ring(poly[0])
        if not any(LON0 - 1 < lon < LON1 + 1 and LAT1 - 1 < lat < LAT0 + 1 for lon, lat in r): continue
        pr = rdp([P(lon, lat) for lon, lat in r], 0.8)
        if len(pr) > 3: rings.append(pr)
    states[name] = rings
data = {'width': W, 'height': H, 'states': states}
with open(out, 'w') as o:
    o.write('// Generated from us-atlas states-10m (US Census Bureau cartographic boundaries). Do not edit by hand.\n')
    o.write(f'// Projection: x = (lon - {LON0}) * cos(42.3deg) * {K}, y = ({LAT0} - lat) * {K}.\n')
    o.write('export const OREGON_MAP: { width: number; height: number; states: Record<string, Array<Array<[number, number]>>> } = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    o.write(f'export const MAP_PROJ = {{ lat0: {LAT0}, lon0: {LON0}, k: {K}, c: {C} }};\n')
print(W, H, {k: sum(len(r) for r in v) for k, v in states.items()})
