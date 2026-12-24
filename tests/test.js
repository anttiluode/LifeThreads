// node tests/test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), R = path.join(__dirname, '..');
(0, eval)(fs.readFileSync(path.join(R, 'data/gaz.js'), 'utf8')); const F = require('../js/family.js'); let n = 0;
const T = (name, f) => { f(); n++; console.log('ok', name); };
const ged = `0 HEAD
0 @I1@ INDI
1 NAME Me /Test/
1 SEX M
1 BIRT
2 DATE 3 MAR 1970
2 PLAC Kitee, Kuopio, Finland
1 FAMC @F1@
0 @I2@ INDI
1 NAME Dad /Test/
1 SEX M
1 BIRT
2 DATE ABT 1940
1 DEAT
2 DATE BET 1990 AND 1992
1 FAMC @F2@
0 @I3@ INDI
1 NAME Mum /Else/
1 SEX F
1 DEAT
2 DATE 1965
1 FAMS @F1@
0 @I4@ INDI
1 NAME Aunt /Test/
1 SEX F
1 FAMC @F2@
0 @I5@ INDI
1 NAME Cousin /Kin/
1 SEX F
1 FAMC @F3@
0 @I6@ INDI
1 NAME Gran /Old/
1 SEX F
1 NOTE <p>Is&auml;nt&auml; 1901 - 1920</p>
1 DEAT
0 @I7@ INDI
1 NAME Loop /A/
1 FAMC @F4@
1 FAMS @F4@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
0 @F2@ FAM
1 WIFE @I6@
1 CHIL @I2@
1 CHIL @I4@
0 @F3@ FAM
1 WIFE @I4@
1 CHIL @I5@
0 @F4@ FAM
1 HUSB @I7@
1 CHIL @I7@
0 TRLR`;
const {P} = F.build(ged.replace(/\n/g, '\r\n')), by = k => P.find(p => p.name.startsWith(k)), me = by('Me'), r = F.relate(P, me);
T('names, dates and approximate dates', () => { assert.equal(me.birth.y, 1970); assert(me.birth.exact); assert(!by('Dad').birth.exact); assert.equal(by('Dad').death.y, 1991); });
T('relationships', () => { assert.equal(by('Dad').rel, 'father'); assert.equal(by('Aunt').rel, 'aunt'); assert.equal(by('Cousin').rel, '1st cousin'); assert.equal(by('Gran').rel, 'grandmother'); });
T('unknown birth stays unknown', () => { assert.equal(by('Mum').birth, null); assert(Number.isFinite(by('Mum').b)); });
T('years in a note count as evidence', () => { const g = by('Gran'); assert.equal(g.notes[0], 'Isäntä 1901 - 1920'); assert.equal(g.s1, 1901); assert(g.b <= 1901); });
T('clashing dates are reported', () => assert(F.checks(P).some(c => c.p === me && /after Mum/.test(c.t))));
T('parish is chosen over the old province, never invented', () => { const g = F.places(P); assert.equal(g.res.get('Kitee, Kuopio, Finland').name, 'Kitee'); });
T('unconnected and circular records do not hang', () => { const l = F.layout(P, r.order); assert.equal(l.n, P.length); assert(P.every(p => Number.isFinite(p.rx) && Number.isFinite(p.lx))); });
T('Windows-1252 text', () => assert.equal(F.decode(Uint8Array.from([0x30, 0x20, 0xe4]).buffer), '0 ä'));
T('sample file', () => { const d = F.build(fs.readFileSync(path.join(R, 'sample/invented-family.ged'), 'utf8')); F.relate(d.P, d.P[0]); assert(d.P.length > 300); });
const {merge} = require('../js/merge.js'), per = (id, name, sex, b, d, more = '') => `0 @${id}@ INDI\n1 NAME ${name}\n1 SEX ${sex}\n${b ? `1 BIRT\n2 DATE ${b}\n` : ''}${d ? `1 DEAT\n2 DATE ${d}\n` : ''}${more}`;
const one = '0 HEAD\n1 SOUR MYHERITAGE\n' + per('A', 'Home /X/', 'M', 1900) + per('B', 'Heikki /X/', 'M', 1870, 1930) + per('C', 'Riitta /Y/', 'F', 1875) + per('D', 'Anna /X/', 'F', 1902) + '0 @F@ FAM\n1 HUSB @B@\n1 WIFE @C@\n1 CHIL @A@\n1 CHIL @D@\n';
const two = '0 HEAD\n1 SOUR Geni.com\n' + per('A', 'Home /X/', 'M', 1900) + per('Q', 'Henrik /Z/', 'M', '3 MAY 1870', 1931) + per('R', 'Olga /W/', 'F', 1840) + per('S', 'Anna /X/', 'F', 1909) + '0 @F@ FAM\n1 HUSB @Q@\n1 WIFE @R@\n1 CHIL @A@\n1 CHIL @S@\n';
const mg = merge([{name: 'a', text: one}, {name: 'b', text: two}]), J = F.build(mg.text).P, jn = k => J.filter(p => p.name.startsWith(k));
T('merge joins Heikki and Henrik, keeps the fuller date', () => { assert.equal(jn('Heikki').length, 1); assert.equal(jn('Heikki')[0].birth.text, '3 May 1870'); assert.equal(jn('Henrik').length, 0); });
T('merge keeps both when dates disagree', () => assert(/1930 in MyHeritage, 1931 in Geni/.test(jn('Heikki')[0].diff.join())));
T('merge does not join different mothers, and says so', () => { assert.equal(jn('Riitta').length + jn('Olga').length, 2); assert.equal(mg.report.apart.length, 1); });
T('merge does not join two sisters called Anna', () => assert.equal(jn('Anna').length, 2));
const fam = pl => { const d = F.build('0 HEAD\n' + pl.map((x, i) => `0 @I${i}@ INDI\n1 NAME P${i} /X/\n1 BIRT\n2 DATE ${1800 + i}\n2 PLAC ${x}\n`).join('')); return F.places(d.P); };
T('Finnish history only for mostly Finnish families', () => {
  for (const [name, pl] of Object.entries({usa: ['Chicago, Illinois, USA', 'Boston, Massachusetts, USA', 'Duluth, Minnesota, USA', 'Vaasa, Finland'], spain: ['Sevilla, España', 'Granada, España', 'Córdoba, España'], south: ['Buenos Aires, Argentina', 'Córdoba, Argentina', 'Lima, Peru', 'São Paulo, Brazil'], sweden: ['Uppsala, Sweden', 'Falun, Sweden'], none: ['Nowhereville']})) assert.equal(fam(pl).finnish, false, name);
  assert.equal(fam(['Kitee', 'Vihti, Finland', 'Boston, Massachusetts, USA']).finnish, true); });
T('the same town name goes to the right country', () => { const at = p => fam([p]).res.get(p); assert(at('Córdoba, España').lo > -6); assert(at('Córdoba, Argentina').lo < -60); });
console.log(n + ' tests passed');
