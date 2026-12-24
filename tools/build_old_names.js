/* Rebuilds data/places/old/*.js: former names of places that changed country or language (Breslau, Pozsony, Viipuri).
   node tools/build_old_names.js <folder>   (x_XX_ll.tsv: the same as w_ but not only settlements, used where GeoNames has a settlement of that name there)
   The folder holds  gn/XX.tsv      GeoNames country files, settlements only: unzip -p XX.zip XX.txt | awk -F'\t' '$7=="P"'
                     w_XX_ll.tsv    Wikidata: item, point, name today, English name, name in language ll, population
   GeoNames is CC BY 4.0, Wikidata is CC0. */
const fs = require('fs'), path = require('path'), dir = process.argv[2], out = path.join(__dirname, '..', 'data', 'places', 'old'), {norm} = require('../js/family.js');
const inside = (a, b, c, d) => (la, lo) => la >= a && la <= b && lo >= c && lo <= d, all = () => true;
const LAND = {PL: all, CZ: all, LT: all, SK: all, RO: all, SI: all, LV: all, EE: all, UA: all, BY: all, HU: all, RS: all, HR: all, RU: (la, lo, r) => /^(23|28|42|49|66)$/.test(r), FR: inside(47.4, 49.6, 5.9, 8.3), BE: inside(49.4, 50.9, 5.6, 6.5), DK: inside(54.7, 55.5, 8.3, 10.2), IT: inside(46.2, 47.1, 10.3, 12.5)};
const latin = /^[\p{Script=Latin}\p{M}\s'’.\-–]+$/u, km = (a, b) => Math.hypot((a.la - b.la) * 111, (a.lo - b.lo) * 111 * Math.cos(a.la * Math.PI / 180));
const close = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return Math.max(a.length, b.length) - i - j <= 1; };
const rows = cc => { const f = path.join(dir, 'gn', cc + '.tsv'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')) : []; };
const home = {}; for (const cc of ['DE', 'AT', 'HU', 'FI', 'PL']) for (const c of rows(cc)) (home[norm(c[1])] ||= new Set()).add(cc);
fs.mkdirSync(out, {recursive: true}); let total = 0;
for (const cc in LAND) {
  const P = [], by = new Map(), put = (p, n, sure) => { n = n.replace(/\s*\(.*?\)|,.*$/g, '').replace(/[|;*]/g, ' ').trim(); const k = norm(n); if (k.length < 3 || n.length > 34 || !latin.test(n) || !/^\p{Lu}/u.test(n) || /^[A-Z]{3,}$/.test(n) || k === p.k || p.o.has(k) || (!sure && close(k, p.k))) return; p.o.set(k, n); },
    add = (p, n, sure) => { const w = /^(.+?) \((?:an der |am )?(\p{Lu}[\p{L}]+)\)$/u.exec(n), s = /^(\p{Lu}[^,(]{2,}?) (?:in|an der|am|bei|i\.) \p{Lu}/u.exec(n); put(p, n, sure); if (w) put(p, w[1] + ' ' + w[2], sure); if (s) put(p, s[1], sure); };   // "Landsberg (Warthe)", "Strasburg in Westpreußen"
  for (const c of rows(cc)) { const la = +c[4], lo = +c[5]; if (!LAND[cc](la, lo, c[10])) continue; const p = {n: c[1], k: norm(c[1]), la, lo, pop: +c[14] || 0, o: new Map()}; for (const a of c[3].split(',')) add(p, a, false); P.push(p); by.has(p.k) ? by.get(p.k).push(p) : by.set(p.k, [p]); }
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith(`w_${cc}_`) || f.startsWith(`x_${cc}_`))) { const item = new Map();
    for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n').slice(1)) { const c = l.split('\t'), m = /\(([-\d.]+) ([-\d.]+)\)/.exec(c[1] || ''); if (!m || c.length < 6) continue; const s = x => x.replace(/^"|"(@[\w-]+)?$/g, ''), own = s(c[2]) || s(c[3]); if (!own) continue;
      let p = item.get(c[0]); if (!p) { const q = {n: own, k: norm(own), la: +m[2], lo: +m[1], pop: Math.round(+c[5]) || 0, o: new Map(), en: s(c[3])}; if (LAND[cc] !== all && cc !== 'RU' && !LAND[cc](q.la, q.lo)) continue; if (!latin.test(q.n) && q.en) { q.n = q.en.replace(/,.*$/, ''); q.k = norm(q.n); }
        p = (by.get(q.k) || []).find(x => km(x, q) < 5); if (!p) { if (f[0] === 'x') continue; p = q; P.push(p); } item.set(c[0], p); }
      add(p, s(c[4]), true); } }
  const L = P.filter(p => p.o.size).map(p => [p.n.replace(/[|;]/g, ' '), Math.round(p.la * 100), Math.round(p.lo * 100), p.pop >= 500 ? Math.round(p.pop / 1000) || 1 : 0, [...p.o].map(([k, n]) => ([...(home[k] || [])].some(h => h !== cc) ? '*' : '') + n).join(';')].join('|'));
  const T = `// Former names of places. GeoNames.org, CC BY 4.0, and Wikidata, CC0. Name today | latitude | longitude (1/100 degree) | thousands of people | former names. A star: the name also exists in the old home country\nwindow.OLD_NAMES = window.OLD_NAMES || {};\nwindow.OLD_NAMES.${cc} = [\n` + L.map(l => JSON.stringify(l)).join(',\n') + '\n];\n'; fs.writeFileSync(path.join(out, cc + '.js'), T); total += T.length; console.log(cc, L.length, 'places', P.reduce((a, p) => a + p.o.size, 0), 'names', (T.length / 1e6).toFixed(2) + ' MB');
}
console.log('total', (total / 1e6).toFixed(2), 'MB');
