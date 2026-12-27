"""Uso: python3 -I strumenti/converti.py map.osm js/mappa-dati.js
Trasforma un'esportazione di openstreetmap.org nei dati della mappa (metri dal centro, z verso sud)."""
import sys,json,math,collections,xml.etree.ElementTree as ET
r=ET.parse(sys.argv[1]).getroot()
tags=lambda e:{x.get('k'):x.get('v') for x in e.findall('tag')}
nodi={n.get('id'):(float(n.get('lat')),float(n.get('lon'))) for n in r.findall('node')}
ways=[(tags(w),[nodi[x.get('ref')] for x in w.findall('nd') if x.get('ref') in nodi]) for w in r.findall('way')]
# il centro e l'estensione si prendono dalle strade con un nome di via del paese
vie=[p for t,pts in ways if 'highway' in t and t.get('name','').split(' ')[0] in('Via','Viale','Piazza','Largo') for p in pts]
la=[p[0] for p in vie];lo=[p[1] for p in vie]
lat0,lon0=(min(la)+max(la))/2,(min(lo)+max(lo))/2
k=111320*math.cos(math.radians(lat0))
def m(p): return [round((p[1]-lon0)*k),round((lat0-p[0])*110950)]
W=(max(lo)-min(lo))/2*k+45; H=(max(la)-min(la))/2*110950+45
def dentro(l): return any(abs(x)<=W and abs(z)<=H for x,z in l)
def piatto(l): return [v for p in l for v in p]
out={'mezzaLarghezza':round(W),'mezzaAltezza':round(H),'edifici':[],'strade':[],'terreni':[],'luoghi':[]}
for t,pts in ways:
    if len(pts)<2: continue
    l=[m(p) for p in pts]
    if not dentro(l): continue
    if 'building' in t and len(l)>3:
        tipo=1 if t['building']=='church' or t.get('amenity')=='place_of_worship' else 0
        out['edifici'].append([tipo,piatto(l[:-1])])
    elif 'highway' in t:
        cl={'primary':2,'secondary':2,'tertiary':2,'residential':1,'unclassified':1,'living_street':1,'pedestrian':1}.get(t['highway'],0)
        out['strade'].append([t.get('name',''),cl,piatto(l)])
    else:
        uso=t.get('landuse') or t.get('natural') or t.get('leisure') or t.get('place')
        if uso and len(l)>3: out['terreni'].append([uso,piatto(l)])
for n in r.findall('node'):
    t=tags(n)
    if t.get('name') and (t.get('amenity') or t.get('historic') or t.get('tourism')):
        p=m(nodi[n.get('id')])
        if dentro([p]): out['luoghi'].append([t['name'],p])
open(sys.argv[2],'w').write('/* Generato da strumenti/converti.py. Dati (c) contributori OpenStreetMap, licenza ODbL. */\nexport default '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print(W,H,len(out['edifici']),len(out['strade']),collections.Counter(u for u,_ in out['terreni']),[n for n,_ in out['luoghi']])
