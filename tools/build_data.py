"""Rebuilds data/gaz.js and data/world.js. Only needed if you want other places in the gazetteer.

usage: python build_data.py FI.txt cities5000.txt countries-50m.json countries-110m.json
Sources: GeoNames (CC BY 4.0) and Natural Earth via world-atlas (public domain).
"""
import json, os, sys, collections, unicodedata
fi, cities, c50, c110 = sys.argv[1:5]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c)).strip()

rows = {}
def add(name, alts, lat, lon, cc, reg, pop, rank):
    k = (norm(name), cc, reg, round(lat, 1), round(lon, 1))
    if k not in rows or rows[k][-1] < rank:
        rows[k] = [name, alts, round(lat, 2), round(lon, 2), cc, reg, pop, rank]
for line in open(fi, encoding='utf-8'):
    c = line.rstrip('\n').split('\t')
    code, pop = c[7], int(c[14] or 0)
    muni = code in ('ADM3', 'ADM3H')
    if not (muni or code in ('PPLA', 'PPLA2', 'PPLA3', 'PPLC') or (code == 'PPL' and pop > 0)): continue
    add(c[1], '', float(c[4]), float(c[5]), 'FI', '', pop, 2 if code[:4] in ('PPLA', 'PPLC') else 1)
for line in open(cities, encoding='utf-8'):
    c = line.rstrip('\n').split('\t')
    cc, pop = c[8], int(c[14] or 0)
    if cc == 'FI': continue
    near = cc in ('SE', 'NO', 'EE', 'DK')
    if pop < (5000 if near or cc in ('US', 'CA') else 20000): continue
    add(c[1], '', float(c[4]), float(c[5]), cc, c[10] if cc in ('US', 'CA') else '', pop, 1)
# one municipality and its seat share a name: keep the seat
best = collections.OrderedDict()
for r in sorted(rows.values(), key=lambda r: -r[-1]):
    k = (norm(r[0]), r[4], r[5])
    if any(abs(q[2]-r[2]) < .6 and abs(q[3]-r[3]) < 1.2 for q in best.get(k, [])): continue
    best.setdefault(k, []).append(r)
L = [f"{r[0]}|{r[2]}|{r[3]}|{r[4]}|{r[5]}|{r[6]//1000}" for v in best.values() for r in v]
with open(os.path.join(out, 'gaz.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// Place names: GeoNames.org, CC BY 4.0\nvar GAZ=' + json.dumps('\n'.join(L), ensure_ascii=False) + ';\n')

def lines(path, keep):
    t = json.load(open(path)); s, o = t['transform']['scale'], t['transform']['translate']; res = []
    use = collections.Counter()
    def walk(a):
        for x in a:
            if isinstance(x, list): walk(x)
            else: use[x if x >= 0 else ~x] += 1
    for g in t['objects']['countries']['geometries']: walk(g.get('arcs', []))
    for i, arc in enumerate(t['arcs']):
        x = y = 0; pts = []
        for d in arc:
            x += d[0]; y += d[1]; pts.append([round(x*s[0]+o[0], 2), round(y*s[1]+o[1], 2)])
        run = []
        for p in pts:                       # split where the line leaves the wanted area
            if keep(*p): run.append(p)
            else:
                if len(run) > 1: res.append([use[i] > 1, run])
                run = []
        if len(run) > 1: res.append([use[i] > 1, run])
    return res
near = lambda lo, la: -12 < lo < 45 and 48 < la < 72
W = lines(c50, near) + lines(c110, lambda lo, la: not near(lo, la) and la > -60)
with open(os.path.join(out, 'world.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// Coastlines and borders: Natural Earth, public domain. [isBorder, lon, lat, lon, lat, ...]\nvar WORLD=' +
            json.dumps([[int(b)] + [v for p in r for v in p] for b, r in W], separators=(',', ':')) + ';\n')
print(len(L), 'places', len(W), 'lines')
