import json, sys
d, out = sys.argv[1], sys.argv[2]
stars = json.load(open(d + '/stars.6.json'))['features']
names = json.load(open(d + '/starnames.json'))
rows = []
for f in stars:
    m = f['properties']['mag']
    if m is None or m > 5.2: continue
    ra, dec = f['geometry']['coordinates']
    bv = f['properties'].get('bv') or '0.6'
    try: bv = float(bv)
    except: bv = 0.6
    rows.append('[%d,%.3f,%.3f,%.2f,%.2f]' % (f['id'], ra % 360, dec, m, bv))
for h in (97165, 98110):
    print(h, names.get(str(h), {}).get('bayer'), names.get(str(h), {}).get('c'))
with open(out, 'w') as o:
    o.write('// Generated from the d3-celestial Hipparcos-based catalog (stars.6.json), mag <= 5.2.\n')
    o.write('// Columns: [HIP id, RA deg (J2000), Dec deg (J2000), visual magnitude, B-V color index]\n')
    o.write('export type StarRow = [number, number, number, number, number];\n')
    o.write('export const STARS: StarRow[] = [\n' + ',\n'.join(rows) + '\n];\n')
print(len(rows), 'stars')
