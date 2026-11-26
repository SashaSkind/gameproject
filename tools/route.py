import json, math, heapq, sys
d = json.load(open(sys.argv[1]))['elements']
ok = {'footway','path','track','service','pedestrian','steps','unclassified','residential','tertiary','secondary'}
penalty = {'secondary':4,'tertiary':3,'residential':2,'unclassified':2,'service':1.3}
adj = {}
coord = {}
names = {}
for e in d:
    if e['type']!='way': continue
    t=e.get('tags',{})
    hw=t.get('highway')
    if hw not in ok: continue
    nodes=e['nodes']; geom=e['geometry']
    for nid,g in zip(nodes,geom): coord[nid]=(g['lat'],g['lon'])
    pen=penalty.get(hw,1.0)
    for a,b in zip(nodes,nodes[1:]):
        la,lo=coord[a]; lb,lob=coord[b]
        dist=math.hypot((la-lb)*111000,(lo-lob)*111000*math.cos(math.radians(37)))
        adj.setdefault(a,[]).append((b,dist*pen,e['id']))
        adj.setdefault(b,[]).append((a,dist*pen,e['id']))
    names[e['id']]=(t.get('name',''),hw)
def nearest(lat,lon):
    return min(coord, key=lambda n:(coord[n][0]-lat)**2+((coord[n][1]-lon)*0.8)**2)
def dij(s,g):
    dist={s:0};prev={};pq=[(0,s)]
    while pq:
        c,u=heapq.heappop(pq)
        if u==g: break
        if c>dist[u]: continue
        for v,w,wid in adj.get(u,[]):
            nc=c+w
            if nc<dist.get(v,1e18): dist[v]=nc;prev[v]=(u,wid);heapq.heappush(pq,(nc,v))
    path=[g];ways=[]
    while path[-1]!=s:
        u,wid=prev[path[-1]];path.append(u);ways.append(wid)
    return path[::-1],ways[::-1]
def reach(s):
    seen={s};st=[s]
    while st:
        u=st.pop()
        for v,_,_ in adj.get(u,[]):
            if v not in seen: seen.add(v);st.append(v)
    return seen
_pts=[tuple(map(float,p.split(','))) for p in sys.argv[2:]]
R=reach(nearest(*_pts[0]))
def nearest(lat,lon):
    return min(R, key=lambda n:(coord[n][0]-lat)**2+((coord[n][1]-lon)*0.8)**2)
pts=[tuple(map(float,p.split(','))) for p in sys.argv[2:]]
full=[];allways=[]
for a,b in zip(pts,pts[1:]):
    p,w=dij(nearest(*a),nearest(*b))
    full+= p if not full else p[1:]; allways+=w
seen=[]
for w in allways:
    if not seen or seen[-1]!=w: seen.append(w)
L=0
for a,b in zip(full,full[1:]):
    la,lo=coord[a];lb,lob=coord[b];L+=math.hypot((la-lb)*111000,(lo-lob)*88600)
print('length m',round(L),'nodes',len(full))
last=None
for w in seen:
    n=names[w]
    if n!=last: print(' ',n); last=n
json.dump({'pts':[coord[n] for n in full],'ways':[names[w][0] for w in allways]}, open('route.json','w'))
