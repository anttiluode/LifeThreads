"""Invents a family for the demo. Every person is random; any likeness is chance."""
import json, os, random
R = random.Random(7); here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M = 'Aatu Eino Heikki Juho Kalle Lauri Matti Niilo Olli Paavo Risto Tapani Urho Viljo'.split(); W = 'Aino Elina Helmi Ida Kerttu Lempi Maria Olga Saara Tyyne Ulla Vieno Hilma Anna'.split()
S = 'Koivula Hiekkaniemi Lammenranta Suvikallio Tuomela Halmesmaa Vesikko Pihlajisto Kuusivaara Rantamo'.split(); T = ['Porvoo', 'Turku', 'Tampere', 'Jyväskylä', 'Kuopio', 'Oulu', 'Rauma', 'Loviisa']
I, Fm = [], []
def person(sex, b, place, sur=None):
    age = R.choice([3, 41, 58, 63, 67, 70, 74, 78, 81, 86, 90]); I.append(dict(sex=sex, g=R.choice(M if sex == 'M' else W), s=sur or R.choice(S), b=b, d=b + age if b + age < 2020 else None, pl=place, dp=R.choice([place] * 4 + T), c=None, f=[])); return len(I) - 1
def up(c, g):
    p = I[c]; b = p['b']; pl = R.choice([p['pl']] * 3 + T); h = person('M', b - R.randint(23, 38), pl, p['s']); w = person('F', b - R.randint(20, 33), R.choice([pl] * 3 + T)); f = len(Fm); Fm.append([h, w, [c], b - R.randint(1, 5)]); p['c'] = f
    for x in (h, w): I[x]['f'].append(f); I[x]['d'] = max(I[x]['d'] or 0, b + R.randint(8, 45)) if b < 1960 else I[x]['d']
    for _ in range(R.choice([0, 1, 1, 2, 3])): s = person(R.choice('MF'), b + R.choice([-4, -2, 2, 3, 5, 7]), pl, p['s']); I[s]['c'] = f; Fm[f][2].append(s)
    for x in (h, w):
        if g < 4 or (g < 9 and R.random() < .45): up(x, g + 1)
up(person('F', 1984, 'Tampere', 'Koivula'), 0)
o = ['0 HEAD', '1 CHAR UTF-8']
for i, p in enumerate(I):
    o += [f'0 @I{i}@ INDI', f"1 NAME {p['g']} /{p['s']}/", f"1 SEX {p['sex']}"]
    if i == 0 or R.random() > .08: o += ['1 BIRT', f"2 DATE {p['b']}", f"2 PLAC {p['pl']}, Finland"]
    if p['d']: o += ['1 DEAT', f"2 DATE {p['d']}", f"2 PLAC {p['dp']}, Finland"]
    if p['c'] is not None: o.append(f"1 FAMC @F{p['c']}@")
    o += [f'1 FAMS @F{f}@' for f in p['f']]
for i, (h, w, c, y) in enumerate(Fm): o += [f'0 @F{i}@ FAM', f'1 HUSB @I{h}@', f'1 WIFE @I{w}@', *[f'1 CHIL @I{x}@' for x in c], '1 MARR', f'2 DATE {y}']
t = '\n'.join(o + ['0 TRLR', ''])
open(os.path.join(here, 'sample', 'invented-family.ged'), 'w', encoding='utf-8', newline='\n').write(t)
open(os.path.join(here, 'data', 'sample.js'), 'w', encoding='utf-8', newline='\n').write('window.SAMPLE_GED=' + json.dumps(t, ensure_ascii=False) + ';\n'); print(len(I), 'invented people')
