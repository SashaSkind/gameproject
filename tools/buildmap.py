import json, math, sys
OUT = sys.argv[1]
trails = json.load(open('trails.json'))['elements']
land = json.load(open('land.json'))['elements']
route = json.load(open('route.json'))
MPP = 0.8  # meters per pixel
pts = route['pts']; wnames = route['ways']
lats=[p[0] for p in pts]; lons=[p[1] for p in pts]
M=180
lat0 = max(lats) + M/111000; lon0 = min(lons) - M/88900
latmin = min(lats) - M/111000; lonmax = max(max(lons), -122.03816) + M/88900
def P(lat, lon): return ((lon-lon0)*88900/MPP, (lat0-lat)*111000/MPP)
W = round((lonmax-lon0)*88900/MPP); H = round((lat0-latmin)*111000/MPP)
def inb(x,y,m=60): return -m<=x<=W+m and -m<=y<=H+m
def rdp(pl, eps):
    if len(pl)<3: return pl
    (ax,ay),(bx,by)=pl[0],pl[-1]
    L=math.hypot(bx-ax,by-ay)
    dmax=0;idx=0
    for i in range(1,len(pl)-1):
        x,y=pl[i]
        d=abs((by-ay)*x-(bx-ax)*y+bx*ay-by*ax)/L if L>1e-6 else math.hypot(x-ax,y-ay)
        if d>dmax: dmax=d;idx=i
    if dmax>eps:
        return rdp(pl[:idx+1],eps)[:-1]+rdp(pl[idx:],eps)
    return [pl[0],pl[-1]]
def pip(x,y,poly):
    c=False;j=len(poly)-1
    for i in range(len(poly)):
        xi,yi=poly[i];xj,yj=poly[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
        j=i
    return c
# meadow polygon
meadow=None
for e in trails:
    if e.get('tags',{}).get('name')=='Pogonip Meadow': meadow=[P(g['lat'],g['lon']) for g in e['geometry']]
rp=[P(*p) for p in pts]
# cut route where it first enters the meadow, then go 40px further in
cut=next(i for i,(x,y) in enumerate(rp) if pip(x,y,meadow))
rp=rp[:cut+1]; wn=wnames[:cut]
# trail name changes along the route
marks=[]; last=None
for i,n in enumerate(wn):
    if n and n!=last and n not in [m['name'] for m in marks]:
        marks.append({'i':i,'name':n})
    if n: last=n
# simplify keeping mark indices approximately: map mark to coordinates instead
markpts=[{'name':m['name'],'x':round(rp[m['i']][0],1),'y':round(rp[m['i']][1],1)} for m in marks]
route_s=rdp(rp,1.5)
r=lambda pl:[[round(x,1),round(y,1)] for x,y in pl]
paths=[];roads=[];buildings=[];grass=[];woods=[];streams=[]
for e in trails:
    if e['type']!='way': continue
    t=e.get('tags',{});hw=t.get('highway')
    if not hw: continue
    pl=[P(g['lat'],g['lon']) for g in e['geometry']]
    if not any(inb(x,y) for x,y in pl): continue
    pl=rdp(pl,2)
    (roads if hw in ('secondary','tertiary','residential','unclassified','service') else paths).append(r(pl))
for e in land:
    if e['type']!='way': continue
    t=e.get('tags',{})
    pl=[P(g['lat'],g['lon']) for g in e['geometry']]
    if not any(inb(x,y,200) for x,y in pl): continue
    if 'building' in t: buildings.append({'name':t.get('name',''),'kind':t.get('building'),'poly':r(rdp(pl,1))})
    elif t.get('waterway'): streams.append(r(rdp(pl,2)))
    elif t.get('natural') in ('grassland',) or t.get('landuse') in ('meadow','grass'): grass.append(r(rdp(pl,2)))
    elif t.get('natural') in ('wood','scrub') or t.get('landuse')=='forest': woods.append(r(rdp(pl,3)))
if meadow: grass.append(r(rdp(meadow,2)))
labels=[]
for e in trails:
    t=e.get('tags',{})
    if e['type']=='node' and t.get('amenity')=='college':
        x,y=P(e['lat'],e['lon']); labels.append({'text':t['name'],'x':round(x),'y':round(y)})
for e in land:
    t=e.get('tags',{})
    if t.get('name')=='Clubhouse':
        xs=[P(g['lat'],g['lon']) for g in e['geometry']]
        labels.append({'text':'Pogonip Clubhouse','x':round(sum(p[0] for p in xs)/len(xs)),'y':round(sum(p[1] for p in xs)/len(xs))})
# meadow label near route end
labels.append({'text':'Pogonip Meadow','x':round(rp[-1][0]+60),'y':round(rp[-1][1]+40)})
L=sum(math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(route_s,route_s[1:]))
data={'meadow':r(rdp(meadow,2)),'width':W,'height':H,'metersPerPixel':MPP,'route':r(route_s),'trailMarks':markpts,'paths':paths,'roads':roads,'buildings':buildings,'grass':grass,'woods':woods,'streams':streams,'labels':labels}
with open(OUT,'w') as o:
    o.write('// Generated from OpenStreetMap data (c) OpenStreetMap contributors, ODbL. Do not edit by hand.\n')
    o.write('// World units are pixels; 1 px = %.1f m. North is up.\n' % MPP)
    o.write('''type Pt = [number, number];
export interface PogonipMapData {
  width: number;
  height: number;
  metersPerPixel: number;
  meadow: Pt[];
  route: Pt[];
  trailMarks: Array<{ name: string; x: number; y: number }>;
  paths: Pt[][];
  roads: Pt[][];
  buildings: Array<{ name: string; kind: string; poly: Pt[] }>;
  grass: Pt[][];
  woods: Pt[][];
  streams: Pt[][];
  labels: Array<{ text: string; x: number; y: number }>;
}
''')
    o.write('export const POGONIP_MAP: PogonipMapData = ' + json.dumps(data, separators=(',',':')) + ';\n')
print('world',W,H,'route px',round(L),'pts',len(route_s),'paths',len(paths),'roads',len(roads),'bld',len(buildings),'grass',len(grass),'woods',len(woods),'streams',len(streams))
print(markpts); print(labels)
