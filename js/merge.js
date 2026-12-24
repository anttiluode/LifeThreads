/* Joins several GEDCOM files of the same family into one. Starts from the home person of each file (its first
   person) and walks outward: the father of the same person, the mother of the same person, and so on. Two records
   are joined only if a year or a first name supports it. Everything uncertain or contradictory is written down. */
(function (root) {
'use strict';
const F = root.Family || require('./family.js'), clean = F.clean, norm = F.norm;
const SAME = `johan juho johannes juhana juhani jussi johans johann|henrik heikki henric hendrik henrich hinrik|erik erkki eerik eric erich erikki|anders antti andreas antero|matts matti mathias matthias mats|marten martti martin mårten|michel mikko michael mickel mikael michell mikkel|simon simo siponi sipi sigfrid|jakob jaakko jacob jaako|gustaf kustaa gustav kusti gusta|carl karl kalle kaarle kaarlo|petter pekka pietari peter pehr petrus per petri|lars lassi lauri laurentius laurits|paul paavo pahl pavel|isaac iisakki isak iisak isac|david taavetti taavi|thomas tuomas tomas|staffan tahvo stefan tapani|goran joran yrjo georg jorgen jurgen|olof olli olavi olaf uolevi|christian kristian|marcus markku markus|fredrik fredrick reetrikki|adam aatami aatu|brita riitta britha birgitta pirkko|catharina kaisa caisa carin karin katri katariina kaarina katarina cajsa kaija|helena leena lena elin elina helen|walborg valpuri valborg vappu|anna annika anni anna-maja|maria maija maja marja mari|lisa liisa elisabet elisabeth elisabetha liisu|christina stina stiina kirsti kristiina tiina kristina kerstin|eva eeva ewa|hedvig hedda hetvi heta|ulrica ulla ulriika ulrika|sofia sophia sohvi sofie|greta margareta margaretha kreeta marketta reetta|beata pieta piata|agneta aune agnes|regina reeta|wilhelm vilhelm wilhelmi ville|wilhelmina vilhelmina vilhelmiina wilhelmiina miina|viktor wiktor vihtori victor|josef joosef joseph|frans ransu`;
const ROOT = new Map(); SAME.split('|').forEach((g, i) => g.split(' ').forEach(n => ROOT.set(norm(n), i)));
const kid = (n, t) => n.k.find(c => c.t === t), kids = (n, t) => n.k.filter(c => c.t === t);
const forms = s => new Set(norm(clean(s).replace(/\/.*\//, ' ')).split(/[^a-z\u00e5\u00e4\u00f6-]+/).filter(w => w.length > 2 && !/(poika|tytar|dotter|dtr|son|sson|dr|tr)$/.test(w)).map(w => ROOT.get(w) ?? w));

function merge(files) {                  // [{name, text}] -> {text, report}
  const S = [], all = [];
  files.forEach((f, fi) => {
    const recs = F.parse(f.text), head = recs.find(r => r.t === 'HEAD'), src = clean(head && kid(head, 'SOUR')?.v) || f.name, label = /geni/i.test(src) ? 'Geni' : /heritage/i.test(src) ? 'MyHeritage' : src || f.name;
    const notes = {}; for (const r of recs) if (r.t === 'NOTE' && r.id) notes[r.id] = r.v;
    const by = {}, P = [], Fm = [];
    for (const r of recs) if (r.t === 'INDI') {
      const g = kid(r, 'RFN')?.v.trim(), p = {r, fi, label, key: /^geni:/.test(g || '') ? g : fi + r.id, sex: kid(r, 'SEX')?.v.trim()[0] || '', given: new Set(), par: [], sp: [], ch: [], notes};
      for (const n of kids(r, 'NAME')) for (const x of forms(kid(n, 'GIVN')?.v || n.v)) p.given.add(x);
      const y = tags => { for (const t of tags) for (const e of kids(r, t)) { const d = F.date(kid(e, 'DATE')?.v); if (d) return d; } return null; };
      p.b = y(['BIRT', 'CHR', 'BAPM']); p.d = y(['DEAT', 'BURI']); by[r.id] = p; P.push(p); all.push(p);
    }
    for (const r of recs) if (r.t === 'FAM') { const h = kids(r, 'HUSB').map(c => by[c.v.trim()]).filter(Boolean), w = kids(r, 'WIFE').map(c => by[c.v.trim()]).filter(Boolean), c = kids(r, 'CHIL').map(c => by[c.v.trim()]).filter(Boolean), sp = [...h, ...w];
      h.forEach(p => p.sex ||= 'M'); w.forEach(p => p.sex ||= 'F'); Fm.push({r, sp, c, label}); for (const a of sp) { for (const b of sp) if (a !== b) a.sp.push(b); for (const x of c) { a.ch.push(x); x.par.push(a); } } }
    S.push({label, P, Fm});
  });
  const rep = {files: S.map((s, i) => `${files[i].name}: ${s.P.length} people (${s.label})`), joined: 0, twice: [], apart: [], diff: [], differentHome: []};
  const say = p => `${clean(kid(p.r, 'NAME')?.v).replace(/\//g, '').replace(/\s+/g, ' ').trim()} (${p.b?.y ?? '?'}–${p.d?.y ?? '?'})`;

  /* groups of records that are the same person */
  for (const p of all) p.g = [p]; const q = [], apart = new Set(); let head = 0;
  const join = (a, b) => { if (a.g === b.g) return true; const ids = new Set([...a.g, ...b.g].filter(p => p.key.startsWith('geni:')).map(p => p.key));
    if (ids.size > 1) return false;       // Geni says these are two different people
    const A = a.g, B = b.g; for (const x of A) for (const y of B) q.push([x, y]); const m = A.concat(B); for (const p of m) p.g = m; return true; };
  const seen = new Map(); for (const p of all) { if (seen.has(p.key)) join(seen.get(p.key), p); else seen.set(p.key, p); }
  const named = (a, b) => [...a.given].some(x => b.given.has(x)), eq = (x, y) => x && y && x.y === y.y, gap = (x, y) => x && y ? Math.abs(x.y - y.y) : null;
  const ok = (a, b, how) => {
    if (a.sex && b.sex && a.sex !== b.sex) return false;
    const n = named(a, b), yrs = !!eq(a.b, b.b) + !!eq(a.d, b.d), gb = gap(a.b, b.b), gd = gap(a.d, b.d), clash = (gb ?? 0) > 10 && !eq(a.d, b.d) || (gd ?? 0) > 10 && (gb ?? 99) > 2;
    if (how === 'parent') return !clash && (n || yrs === 2);          // position in the tree already agrees
    if (how === 'partner') return !clash && n && (yrs > 0 || gb === null || gb <= 3);
    return !clash && n && (yrs > 0 || (gb !== null && gb <= 2)); };   // brothers and sisters often share names: a year is required
  const h0 = S[0].P[0]; for (const s of S.slice(1)) { const h = s.P[0]; if (h0 && h && !join(h0, h) || !ok(h0, h, 'partner')) rep.differentHome.push(say(h)); }
  while (head < q.length) { const [a, b] = q[head++];
    for (const s of ['M', 'F']) { const x = a.par.filter(p => p.sex === s), y = b.par.filter(p => p.sex === s); 
      for (const u of x) for (const v of y) if (u.g !== v.g) { if (ok(u, v, 'parent')) { if (!join(u, v)) apart.add([a, u, v]); } else apart.add([a, u, v]); } }
    for (const [k, how] of [['sp', 'partner'], ['ch', 'child']]) for (const u of a[k]) { if (b[k].some(v => v.g === u.g)) continue; const c = [...new Set(b[k])].filter(v => v.g !== u.g && !a[k].some(w => w.g === v.g) && ok(u, v, how)); if (c.length === 1) join(u, c[0]); } }
  const G = [...new Set(all.map(p => p.g))];
  const told = new Set(); for (const [a, u, v] of apart) if (u.g !== v.g) { const t = `${say(a)}: ${u.sex === 'M' ? 'father' : 'mother'} is ${say(u)} in ${u.label} but ${say(v)} in ${v.label}`, k = [G.indexOf(u.g), G.indexOf(v.g)].sort().join(); if (!told.has(k)) { told.add(k); rep.apart.push(t); } }

  /* write one record per group; the first file's name is the main one */
  const out = ['0 HEAD', '1 SOUR LifeThreads merge', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8'], id = new Map(G.map((g, i) => [g, `@P${i + 1}@`]));
  const put = (lv, t, v) => { const L = String(v ?? '').split('\n'); out.push(`${lv} ${t}${L[0] ? ' ' + L[0] : ''}`); for (const l of L.slice(1)) out.push(`${lv + 1} CONT ${l}`); };
  const tree = (n, lv) => { put(lv, n.t, n.v); for (const c of n.k) if (!/^(SOUR|OBJE|EMAIL|PHON|_UID)$/.test(c.t)) tree(c, lv + 1); };
  const detail = d => !d ? 0 : d.exact ? 1 + d.text.split(' ').length : 1;
  const evs = (list, diff, who) => {      // same event told twice becomes one; different years are both kept
    const res = []; for (const [e, label] of list) { const d = F.date(kid(e, 'DATE')?.v), place = [kid(e, 'PLAC')?.v, ...['ADR1', 'CITY'].map(t => kid(e, 'ADDR') && kid(kid(e, 'ADDR'), t)?.v)].filter(Boolean).join(), o = {e, d, label, place};
      const i = res.findIndex(x => x.e.t === e.t && (/^(BIRT|DEAT|CHR|BAPM|BURI|MARR|DIV)$/.test(e.t) ? !x.d || !d || x.d.y === d.y : clean(x.e.v) === clean(e.v) && x.d?.y === d?.y && x.place === place));
      if (i < 0) { res.push(o); continue; } const x = res[i], [w, l] = detail(d) > detail(x.d) || (detail(d) === detail(x.d) && !x.place && place) ? [o, x] : [x, o];
      if (!w.place && l.place) { w.e = {...w.e, k: [...w.e.k, ...l.e.k.filter(c => c.t === 'PLAC' || c.t === 'ADDR')]}; w.place = l.place; } res[i] = w; }
    for (const [t, word] of [['BIRT', 'birth'], ['DEAT', 'death'], ['MARR', 'marriage']]) { const m = res.filter(x => x.e.t === t && x.d); if (m.length > 1) { const s = `${word} is ${m.map(x => `${x.d.text} in ${x.label}`).join(', ')}`; diff.push(s); rep.diff.push(who + ': ' + s); } }
    return res.sort((a, b) => a.e.t === b.e.t ? detail(b.d) - detail(a.d) : 0).map(x => x.e); };
  for (const g of G) { g.sort((a, b) => a.fi - b.fi); const m = g[0], srcs = [...new Set(g.map(p => p.label))]; if (srcs.length > 1) rep.joined++;
    if (g.some((p, i) => g.some((o, j) => j > i && o.fi === p.fi))) rep.twice.push(say(m) + ' in ' + g.find((p, i) => g.some((o, j) => j > i && o.fi === p.fi)).label);
    out.push(`0 ${id.get(g)} INDI`); const nm = kid(m.r, 'NAME'); if (nm) tree(nm, 1); const main = clean(nm?.v).replace(/\//g, '').replace(/\s+/g, ' ').trim(), alias = new Map();
    for (const p of g) for (const n of kids(p.r, 'NAME')) { for (const v of [n.v, kid(n, 'NICK')?.v]) { const a = clean(v).replace(/\//g, '').replace(/\s+/g, ' ').trim(); if (a && norm(a) !== norm(main)) alias.set(norm(a), a); } }
    for (const a of alias.values()) put(1, '_ALIAS', a.replace(/\n/g, ' ')); if (g.find(p => p.sex)) put(1, 'SEX', g.find(p => p.sex).sex); put(1, '_FROM', srcs.join(' and '));
    const diff = [], list = g.flatMap(p => p.r.k.filter(c => /^(BIRT|CHR|BAPM|DEAT|BURI|RESI|OCCU|EMIG|IMMI|CENS|GRAD|CONF|NATU|RETI|EVEN|WILL|PROB)$/.test(c.t)).map(e => [e, p.label]));
    for (const e of evs(list, diff, say(m))) tree(e, 1); for (const d of diff) put(1, '_DIFF', d);
    const ns = new Set(); for (const p of g) for (const n of kids(p.r, 'NOTE')) { const t = clean(p.notes[n.v.trim()] ?? n.v), k = t.replace(/\s/g, ''); if (t && !ns.has(k)) { ns.add(k); put(1, 'NOTE', t); } } }
  const fams = new Map(); for (const s of S) for (const f of s.Fm) { const sp = [...new Set(f.sp.map(p => p.g))], k = sp.map(g => id.get(g)).sort().join(); const o = fams.get(k) || {sp, c: new Set(), ev: []}; f.c.forEach(p => o.c.add(p.g)); o.ev.push(...f.r.k.filter(c => /^(MARR|DIV|ENGA)$/.test(c.t)).map(e => [e, f.label])); fams.set(k || 'x' + fams.size, o); }
  const L = [...fams.values()]; for (const f of L) if (f.sp.length < 2) for (const c of [...f.c]) if (L.some(o => o !== f && o.sp.length > f.sp.length && o.c.has(c) && f.sp.every(g => o.sp.includes(g)))) f.c.delete(c);
  let n = 0; for (const f of L) { if (f.sp.length + f.c.size < 2) continue; const F_ = `@F${++n}@`; out.push(`0 ${F_} FAM`); f.sp.forEach(g => put(1, g.find(p => p.sex)?.sex === 'F' ? 'WIFE' : 'HUSB', id.get(g))); f.c.forEach(g => put(1, 'CHIL', id.get(g))); for (const e of evs(f.ev, [], f.sp.map(g => say(g[0])).join(' and '))) tree(e, 1); }
  for (const t of rep.apart) { out.push('0 @N' + out.length + '@ _APART'); put(1, 'TEXT', t); } out.push('0 TRLR', '');
  rep.people = G.length; return {text: out.join('\n'), report: rep};
}
root.Merge = {merge}; if (typeof module !== 'undefined') module.exports = root.Merge;
})(typeof window !== 'undefined' ? window : globalThis);
