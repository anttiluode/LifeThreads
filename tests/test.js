// node tests/test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), R = path.join(__dirname, '..');
const F = globalThis.Family = require('../js/family.js'), Pl = require('../js/places.js'), W = require('../js/words.js'); let n = 0;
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
T('relationships', () => { const k = x => W.kin(by(x).kin); assert.equal(k('Dad'), 'your father'); assert.equal(k('Aunt'), 'your aunt'); assert.equal(k('Cousin'), 'your 1st cousin'); assert.equal(k('Gran'), 'your grandmother'); });
T('unknown birth stays unknown', () => { assert.equal(by('Mum').birth, null); assert(Number.isFinite(by('Mum').b)); });
T('years in a note count as evidence', () => { const g = by('Gran'); assert.equal(g.notes[0], 'Isäntä 1901 - 1920'); assert.equal(g.s1, 1901); assert(g.b <= 1901); });
T('clashing dates are reported', () => assert(F.checks(P).some(c => c[2] === me && c[0] === 'c_after' && c[1].q === by('Mum'))));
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
T('old and other calendars, medieval years', () => { const y = s => F.date(s)?.y; assert.equal(y('ABT 980'), 980); assert.equal(y('44 B.C.'), -44); assert.equal(y('11 FEB 1731/32'), 1731); assert.equal(y('@#DFRENCH R@ 12 VEND 3'), 1794); assert.equal(y('@#DFRENCH R@ 12 GERM 3'), 1795); assert.equal(y('@#DHEBREW@ 5 NSN 5700'), 1940); assert.equal(y('(unknown)'), undefined); });
T('ANSEL text', () => assert.equal(F.decode(Uint8Array.from([...Buffer.from('0 HEAD\n1 CHAR ANSEL\n1 NOTE '), 0xe8, 0x61, 0xe2, 0x65, 0xb2]).buffer).split('NOTE ')[1], 'äéø'));
T('adoption is kept', () => { const Q = F.build('0 HEAD\n0 @A@ INDI\n1 NAME A /X/\n1 FAMC @F@\n2 PEDI adopted\n0 @B@ INDI\n1 NAME B /X/\n0 @F@ FAM\n1 HUSB @B@\n1 CHIL @A@\n').P; assert.equal(Object.values(Q[0].link)[0], 'adopted'); });
const Share = require('../js/share.js');
T('a page to share holds no living people and no contact details', () => { const src = '0 HEAD\n1 SUBM @S@\n0 @S@ SUBM\n1 NAME Owner Person\n0 @A@ INDI\n1 NAME Secret /Young/\n1 BIRT\n2 DATE 1990\n2 PLAC Hidden Town\n1 EMAIL a@b.fi\n1 FAMC @F@\n0 @B@ INDI\n1 NAME Old /Young/\n1 BIRT\n2 DATE 1850\n1 DEAT\n2 DATE 1910\n1 RESI\n2 ADDR x@@y.com\n2 EMAIL q@w.fi\n0 @F@ FAM\n1 HUSB @B@\n1 CHIL @A@\n';
  const h = Share.clean(src, true).text, a = Share.clean(src, false).text; assert(!/Secret|1990|Hidden|Owner|@b\.fi|y\.com|w\.fi/.test(h)); assert(/Old/.test(h)); assert(/Secret/.test(a) && !/Owner|@b\.fi|y\.com|w\.fi/.test(a)); });
T('every phrase exists in every language with the same blanks', () => { const g = s => (s.match(/\{\w+\}/g) || []).sort().join(); for (const l in W.LANGS) for (const k in W.W.en) { assert(W.W[l][k], l + ' ' + k); assert.equal(g(W.W[l][k]), g(W.W.en[k]), l + ' ' + k); } });
const Relief = require('../js/relief.js');
T('height squares: the right ones, also across the date line and near the poles', () => { assert(Relief.squares(61, 26).includes('6_0')); assert(Relief.squares(-13.5, -72).includes('3_3')); const f = Relief.squares(-17, 179); assert(f.includes('11_3') && f.includes('0_3')); for (const [a, b] of [[89, 0], [-89, 179], [0, -180]]) assert(Relief.squares(a, b).every(s => /^(\d|1[01])_[0-5]$/.test(s))); });
T('the relief files hold the real mountains', () => { (0, eval)('globalThis.window ||= globalThis;' + fs.readFileSync(path.join(R, 'data/relief/world.js'), 'utf8')); const b = Buffer.from(globalThis.RELIEF.world, 'base64'); assert.equal(b.readUInt32BE(16), 1440); assert.equal(b.readUInt32BE(20), 720); });
(async () => {
  const fam = async (pl, y = 1850) => { const d = F.build('0 HEAD\n' + pl.map((x, i) => `0 @I${i}@ INDI\n1 NAME P${i} /X/\n1 BIRT\n2 DATE ${y}\n2 PLAC ${x}\n1 DEAT\n2 DATE ${y + 60}\n2 PLAC ${x}\n`).join('')); await Pl.prepare(d.P); const g = Pl.resolve(d.P); return {...g, P: d.P, h: Pl.history(d.P, g.people)}; };
  const TA = async (name, f) => { await f(); n++; console.log('ok', name); };
  await TA('parish is chosen over the old province', async () => assert.equal((await fam(['Kitee, Kuopio, Finland'])).res.get('Kitee, Kuopio, Finland').name, 'Kitee'));
  await TA('history belongs to the country', async () => { for (const [cc, pl] of [['US', ['Chicago, Illinois, USA', 'Duluth, Minnesota, USA']], ['ES', ['Sevilla, España', 'Granada, España']], ['AR', ['Buenos Aires, Argentina']], ['SE', ['Uppsala, Sweden']], ['FI', ['Kitee', 'Vihti, Finland']]]) { const h = (await fam(pl)).h.events; assert(h.length, cc); assert(h.every(e => e.cc === cc), cc); } });
  await TA('nobody there, nothing shown', async () => { assert.equal((await fam(['Nowhereville'])).h.events.length, 0); assert((await fam(['Kitee, Finland'], 1750)).h.events.every(e => e.a <= 1810)); });
  await TA('same names in different countries', async () => { const p = ['Córdoba, España', 'Córdoba, Argentina', 'Boston, Suffolk, Massachusetts, USA', 'Halifax, NS, Canada', 'Halifax, Yorkshire, England'], r = (await fam(p)).res; const lo = p.map(x => Math.round(r.get(x).lo)); assert.deepEqual(lo, [-5, -64, -71, -64, -2]); });
  await TA('a farm is not mistaken for a far-off town, a state not for a county', async () => { const r = (await fam(['Puumala, Nurmes, Finland', 'Iowa, USA', 'Boston, Massachusetts, USA'])).res; assert.equal(r.get('Puumala, Nurmes, Finland').name, 'Nurmes'); assert.equal(r.get('Iowa, USA').name, 'Iowa'); });
  await TA('unclear places are left off', async () => { const g = await fam(['Pyhäjärvi, Finland', 'Kitee, Finland']); assert(!g.res.has('Pyhäjärvi, Finland')); assert.equal(g.odd[0].why, 'ambiguous'); });
  const now = async (list) => { const g = await fam(Object.keys(list)); for (const k in list) { const h = g.res.get(k); if (list[k] === null) assert(!h || h.how === 'country', k + ' should stay off the map, got ' + h?.name); else { assert(h, k + ' not found'); assert(Math.abs(h.la - list[k][0]) < .12 && Math.abs(h.lo - list[k][1]) < .2, k + ' at ' + h.la + ',' + h.lo + ' ' + h.name); } } return g; };
  await TA('former German names', async () => { const g = await now({'Sorquitten, Kr. Sensburg, Ostpreußen': [53.85, 21.14], 'Breslau, Germany': [51.1, 17.03], 'Groß Wartenberg, Schlesien, Deutschland': [51.31, 17.72], 'Kublitz, Kr. Stolp, Pommern, Preußen': [54.44, 17], 'Koenigsberg, Ostpreussen': [54.71, 20.51], 'Memel, Ostpreußen': [55.71, 21.14], 'Reichenberg, Böhmen': [50.77, 15.06], 'Straßburg, Elsass, Deutschland': [48.58, 7.75]}); assert.equal(g.res.get('Breslau, Germany').name, 'Breslau (Wrocław)'); });
  await TA('Hungarian, Polish and Finnish names over the border', () => now({'Pozsony, Hungary': [48.15, 17.11], 'Kolozsvár, Hungary': [46.77, 23.6], 'Lwów, Poland': [49.84, 24.02], 'Viipuri, Finland': [60.71, 28.75], 'Sortavala, Finland': [61.71, 30.71]}));
  await TA('names still in the old country stay there', () => now({'Greifswald, Pommern': [54.09, 13.39], 'Görlitz, Schlesien': [51.16, 14.99], 'Berlin, Germany': [52.52, 13.41], 'Hamburg, Germany': [53.55, 10], 'Kitee, Finland': [62.1, 30.15], 'Budapest, Hungary': [47.5, 19.04]}));
  await TA('a former name shared by several places is left off', () => now({'Neudorf, Schlesien': null, 'Rosenberg, Westpreußen': null}));
  await TA('Breslau in 1880 has German history', async () => { const g = await fam(['Breslau, Germany', 'Liegnitz, Schlesien, Germany'], 1880); assert(g.people.DE && !g.people.PL); assert(!g.h.events.some(e => e.cc === 'PL')); });
  console.log(n + ' tests passed');
})().catch(e => { console.error(e); process.exit(1); });
