/* Rebuilds data/places/*.js and data/world.js. You only need this to refresh the data.
   node tools/build_places.js pa.tsv admin1CodesASCII.txt countryInfo.txt countries-50m.json
   pa.tsv: GeoNames allCountries.txt, only settlements, countries and administrative areas, columns 2-9,11,12,15:
   unzip -p allCountries.zip | awk -F'\t' '($7=="A" && $8 ~ /^(ADM[1-4]H?|PCL.*)$/) || $7=="P"' | cut -f2-9,11,12,15 */
const fs = require('fs'), path = require('path'), rl = require('readline'), out = path.join(__dirname, '..', 'data'), [pa, a1f, cif, wf] = process.argv.slice(2);
const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[ł]/g, 'l').replace(/[ø]/g, 'o').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/[đð]/g, 'd').replace(/['’`´]/g, '').replace(/[-–.]/g, ' ').replace(/\s+/g, ' ').trim();
const FULL = new Set('FI SE NO DK IS EE LV LT GB IE NL BE LU CH AT CZ SK HU SI HR PT'.split(' '));   // every hamlet
const SCRIPT = {RU: 'Cyrillic', UA: 'Cyrillic', BY: 'Cyrillic', BG: 'Cyrillic', RS: 'Cyrillic', MK: 'Cyrillic', GR: 'Greek', CY: 'Greek', IL: 'Hebrew', JP: 'Han', CN: 'Han', TW: 'Han', KR: 'Hangul', AM: 'Armenian', GE: 'Georgian', EG: 'Arabic', LB: 'Arabic', SY: 'Arabic', IR: 'Arabic', PS: 'Arabic', JO: 'Arabic', IQ: 'Arabic', MA: 'Arabic', DZ: 'Arabic', TN: 'Arabic', IN: 'Devanagari', TH: 'Thai'};
const latin = /^[\p{Script=Latin}\p{M}\s'’.\-–]+$/u, re = Object.fromEntries(Object.entries(SCRIPT).map(([c, s]) => [c, new RegExp(`^[\\p{Script=${s}}\\p{M}\\s\\-]+$`, 'u')]));
const alts = (name, s, cc, cap) => { const seen = new Set([norm(name)]), r = []; if (cap) for (const a of s.split(',')) { if (a.length < 3 && !re[cc]?.test(a) || a.length > 30 || /^[A-Z]{3,4}$/.test(a) || !(latin.test(a) || re[cc]?.test(a))) continue; const k = norm(a); if (!k || seen.has(k)) continue; seen.add(k); r.push(a.replace(/[|;]/g, ' ')); if (r.length >= cap) break; } return r.join(';'); };

const C = {}; for (const l of fs.readFileSync(cif, 'utf8').split('\n')) if (l && l[0] !== '#') { const c = l.split('\t'); C[c[0]] = {cc: c[0], iso3: c[1], num: c[2], en: c[4], names: new Set([c[4]]), P: [], A2: new Map(), A1: new Map()}; }
for (const lang of 'en es pt fr de it nl sv nb da fi is et lv lt pl cs sk hu sl hr ro bg ru uk el tr he ar hi zh ja ko vi id ca eu gl ga cy'.split(' ')) { const d = new Intl.DisplayNames([lang], {type: 'region'}); for (const cc in C) { const n = d.of(cc); if (n && n !== cc) C[cc].names.add(n); } }
const official = {}; for (const l of fs.readFileSync(a1f, 'utf8').split('\n')) { const [k, n] = l.split('\t'); if (n) official[k] = n; }
const vote = new Map(), codes = {};
(async () => {
  for await (const l of rl.createInterface({input: fs.createReadStream(pa), crlfDelay: Infinity})) {
    const [name, , alt, la, lo, cl, code, cc, a1, a2, pop_] = l.split('\t'), c = C[cc], pop = +pop_ || 0; if (!c) continue;
    if (cl === 'A') {
      if (/^PCL/.test(code)) { if (!c.la || /^PCL(I|D|IX)?$/.test(code)) { c.la = +la; c.lo = +lo; } continue; }
      if (code === 'ADM1') { c.A1.set(a1, {n: official[cc + '.' + a1] || name, la, lo, alt: alts(official[cc + '.' + a1] || name, name + ',' + alt, cc, 24)}); continue; }
      if (code === 'ADM2') { c.A2.set(a1 + '.' + a2, {n: name, la, lo, a1, alt: alts(name, alt, cc, 5)}); continue; }
      if (code === 'ADM1H' || code === 'ADM2H') continue; }
    const seat = /^PPL(A\d?|C)$/.test(code), muni = /^ADM[34]H?$/.test(code); if (code === 'PPLX' && pop < 2000) continue;
    if (/^(MX|ID|IT|PH|CN)$/.test(cc) && pop < 200 && !seat && !muni) continue;
    if (!(pop > 0 || seat || FULL.has(cc) || (muni && c.P.length < 60000))) continue;
    c.P.push({name, la: +la, lo: +lo, a1, a2, pop, rank: (seat ? 3 : cl === 'P' && pop > 0 ? 2 : muni ? 2 : 1), alt, sure: pop > 0 || seat || muni});
  }
  let tot = 0; const sizes = [];
  for (const cc in C) { const c = C[cc], best = new Map(), L = []; if (!c.P.length) continue;
    const a1 = [...c.A1.keys()], a2 = [...c.A2.keys()], i1 = new Map(a1.map((k, i) => [k, i])), i2 = new Map(a2.map((k, i) => [k, i]));
    c.P.sort((a, b) => b.rank - a.rank || b.pop - a.pop);
    for (const p of c.P) { const k = norm(p.name); if (!k || /^\d/.test(k)) continue; const o = best.get(k) || []; if (o.some(q => Math.abs(q.la - p.la) < .13 && Math.abs(q.lo - p.lo) < .22)) continue; o.push(p); best.set(k, o);   // a municipality and its seat are one place
      const al = alts(p.name, p.alt, cc, p.pop >= 20000 ? 26 : p.pop >= 1000 ? 5 : p.sure && p.alt ? 2 : 0);
      L.push([p.name.replace(/[|;]/g, ' '), Math.round(p.la * 100), Math.round(p.lo * 100), i1.get(p.a1) ?? '', i2.get(p.a1 + '.' + p.a2) ?? '', (p.sure ? Math.ceil(p.pop / 1000) || 1 : 0) + (p.rank === 3 ? '*' : ''), al].join('|').replace(/\|+$/, ''));
      if (p.pop >= 1500 || (p.rank === 3 && p.pop > 300)) for (const x of [k, ...(p.pop >= 20000 ? al.split(';').map(norm) : [])]) if (x) vote.has(x) ? vote.get(x).add(cc) : vote.set(x, new Set([cc])); }
    const T = `(window.PLACES||(window.PLACES={})).${cc}=` + JSON.stringify({a1: a1.map(k => c.A1.get(k).n), a2: a2.map(k => { const a = c.A2.get(k); return [a.n, i1.get(a.a1) ?? '', Math.round(a.la * 100), Math.round(a.lo * 100), a.alt].join('|').replace(/\|+$/, ''); }), p: L.join('\n')}) + ';\n';
    fs.writeFileSync(path.join(out, 'places', cc + '.js'), '// GeoNames.org, CC BY 4.0\n' + T); tot += T.length; sizes.push([T.length, cc, L.length]); }
  for (const c of Object.values(C)) if (!c.la && c.P.length) { c.la = c.P[0].la; c.lo = c.P[0].lo; }
  const abbr = {}; for (const [k, n] of Object.entries(official)) if (k.startsWith('US.')) abbr[k] = k.slice(3); Object.assign(abbr, {'CA.01': 'AB', 'CA.02': 'BC', 'CA.03': 'MB', 'CA.04': 'NB', 'CA.05': 'NL', 'CA.07': 'NS', 'CA.08': 'ON', 'CA.09': 'PE', 'CA.10': 'QC', 'CA.11': 'SK', 'CA.12': 'YT', 'CA.13': 'NT', 'CA.14': 'NU', 'AU.02': 'NSW', 'AU.04': 'QLD', 'AU.05': 'SA', 'AU.06': 'TAS', 'AU.07': 'VIC', 'AU.08': 'WA', 'AU.01': 'ACT', 'AU.03': 'NT'});
  const base = {c: Object.values(C).filter(c => c.la).map(c => [c.cc, c.en, c.iso3, Math.round(c.la * 100), Math.round(c.lo * 100), [...new Set([...c.names].map(norm))].join(';')].join('|')),
    r: Object.values(C).flatMap(c => [...c.A1].map(([k, a], i) => [c.cc, i, a.n, Math.round(a.la * 100), Math.round(a.lo * 100), abbr[c.cc + '.' + k] || '', a.alt].join('|')))};
  fs.writeFileSync(path.join(out, 'places', 'base.js'), '// GeoNames.org, CC BY 4.0. Countries and their first-level regions\nwindow.PLACE_BASE=' + JSON.stringify({c: base.c.join('\n'), r: base.r.join('\n')}) + ';\n');
  const g = new Map(); for (const [n, s] of vote) { if (s.size > 6) continue; const k = [...s].sort().join(' '); g.has(k) ? g.get(k).push(n) : g.set(k, [n]); }
  fs.writeFileSync(path.join(out, 'places', 'names.js'), '// Which countries have a place of this name. Only loaded when a file does not say the country.\nwindow.PLACE_NAMES=' + JSON.stringify([...g].map(([k, a]) => k + '|' + a.join(';')).join('\n')) + ';\n');
  const w = JSON.parse(fs.readFileSync(wf)), {scale: s, translate: t} = w.transform, num = Object.fromEntries(Object.values(C).map(c => [c.num, c.cc]));
  const A = w.arcs.map(a => { let x = 0, y = 0, px = 0, py = 0; const r = []; for (const d of a) { x += d[0]; y += d[1]; const X = Math.round((x * s[0] + t[0]) * 100), Y = Math.round((y * s[1] + t[1]) * 100); if (r.length && X === px && Y === py) continue; r.push(X - px, Y - py); px = X; py = Y; } return r; });
  fs.writeFileSync(path.join(out, 'world.js'), '// Coastlines and borders: Natural Earth 1:50m, public domain. a: lines, first point then steps, in 1/100 degree. c: country, rings of line numbers\nvar WORLD=' + JSON.stringify({a: A, c: w.objects.countries.geometries.map(q => [num[q.id] || '', q.type === 'Polygon' ? q.arcs : (q.arcs || []).flat()])}) + ';\n');
  sizes.sort((a, b) => b[0] - a[0]); console.log('total MB', (tot / 1e6).toFixed(1), sizes.slice(0, 14).map(x => `${x[1]} ${(x[0] / 1e6).toFixed(1)}MB ${x[2]}`).join(', ')); for (const f of ['places/base.js', 'places/names.js', 'world.js']) console.log(f, (fs.statSync(path.join(out, f)).size / 1e6).toFixed(2), 'MB'); console.log('no centre:', Object.values(C).filter(c => !c.la).map(c => c.cc).join(' '));
})();
