/* Turns the place names of a file into points on the map. Loads only the countries the family needs.
   Rule: if it is not clear which place is meant, the place is left off the map and listed. */
(function (root) {
'use strict';
const F = root.Family || require('./family.js'), norm = F.norm, node = typeof window === 'undefined';
const HISTORIC = {prussia: 'DE PL RU', preussen: 'DE PL RU', 'east prussia': 'PL RU LT', 'west prussia': 'PL', posen: 'PL', silesia: 'PL CZ', schlesien: 'PL CZ', pomerania: 'DE PL', bohemia: 'CZ', bohmen: 'CZ', moravia: 'CZ', galicia: 'PL UA ES', 'austria hungary': 'AT HU CZ SK SI HR RO UA PL', 'austro hungarian empire': 'AT HU CZ SK SI HR RO UA PL', 'russian empire': 'RU UA PL BY LT LV EE FI', ussr: 'RU UA BY LT LV EE GE AM KZ', 'soviet union': 'RU UA BY LT LV EE GE AM KZ', yugoslavia: 'RS HR BA SI MK ME', czechoslovakia: 'CZ SK', 'ottoman empire': 'TR GR BG LB SY AM', england: 'GB', scotland: 'GB', wales: 'GB', 'northern ireland': 'GB', 'great britain': 'GB', britain: 'GB', uk: 'GB', eng: 'GB', sct: 'GB', wls: 'GB', nir: 'GB', irl: 'IE', eire: 'IE', holland: 'NL', america: 'US', 'united states of america': 'US', us: 'US', 'u s a': 'US', 'u s': 'US', eeuu: 'US', 'west germany': 'DE', 'east germany': 'DE', 'british colonial america': 'US', 'new spain': 'MX US GT', 'nueva espana': 'MX US GT', persia: 'IR', burma: 'MM', ceylon: 'LK', palestine: 'PS IL'};
const ALIAS = {'helsingin pit': 'vantaa', 'helsingin pitaja': 'vantaa', 'helsingin mlk': 'vantaa', 'helsingin maalaiskunta': 'vantaa', helsinge: 'vantaa', 'pyhajarvi ul': 'karkkila'};   // the rural parish took the name Vantaa in the 1970s
const UNCLEAR = new Set(['FI pyhajarvi']);          // several parishes carried this name
const strip = s => s.replace(/\b(county|parish|province|provincia|departamento|department|departement|district|municipality|municipio|kreis|landkreis|lan|laani|fylke|amt|socken|pitaja|srk|seurakunta|kunta|estado|state|condado|comarca|borough|township|twp|co|of|de|di)\b/g, ' ').replace(/\s+/g, ' ').trim();
const load = {};                          // file -> promise
const script = f => load[f] ||= node ? Promise.resolve().then(() => { globalThis.window ||= globalThis; (0, eval)(require('fs').readFileSync(require('path').join(__dirname, '../data/places', f + '.js'), 'utf8')); })
  : new Promise(ok => { const s = document.createElement('script'); s.src = 'data/places/' + f + '.js'; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.append(s); });

let B = null; const IX = {};
function base() {
  if (B) return B; const b = root.PLACE_BASE; if (!b) return null; B = {cc: new Map(), c: {}, r: {}, rn: new Map(), ab: new Map()};
  for (const l of b.c.split('\n')) { const [cc, en, iso, la, lo, names] = l.split('|'); B.c[cc] = {cc, en, la: la / 100, lo: lo / 100}; for (const n of [...names.split(';'), iso.toLowerCase()]) if (n) B.cc.set(n, [cc]); }
  for (const k in HISTORIC) B.cc.set(k, HISTORIC[k].split(' '));
  for (const l of b.r.split('\n')) { const [cc, i, n, la, lo, ab, alt] = l.split('|'), o = {cc, i: +i, n, la: la / 100, lo: lo / 100}; (B.r[cc] ||= [])[i] = o; for (const x of new Set([n, ...(alt || '').split(';')].flatMap(v => [norm(v), strip(norm(v))]))) if (x) B.rn.has(x) ? B.rn.get(x).push(o) : B.rn.set(x, [o]); if (ab) B.ab.set(ab, [...(B.ab.get(ab) || []), o]); }
  return B;
}
function index(cc) {
  if (IX[cc]) return IX[cc]; const d = root.PLACES?.[cc]; if (!d) return null; const m = new Map(), c = new Map(), put = (M, k, o) => { if (k) M.has(k) ? M.get(k).push(o) : M.set(k, [o]); };
  const a2 = d.a2.map(l => { const [n, r, la, lo, alt] = l.split('|'), o = {n, r: r === '' ? null : +r, la: la / 100, lo: lo / 100}; for (const x of new Set([n, ...(alt || '').split(';')].flatMap(v => [norm(v), strip(norm(v))]))) put(c, x, o); return o; });
  for (const l of d.p.split('\n')) { const [n, la, lo, r, a, pop, alt] = l.split('|'), o = {n, la: la / 100, lo: lo / 100, cc, r: r === '' || r === undefined ? null : +r, a2: a ? a2[a] : null, pop: parseInt(pop) || 0, seat: /\*/.test(pop)}; put(m, norm(n), o); if (alt) for (const x of new Set(alt.split(';').map(norm))) if (x !== norm(n)) put(m, x, o); }
  return IX[cc] = {m, c};
}

/* split "Oravilahti 9, Rääkkylä, Finland" into its parts, country and region */
function read(raw, us) {
  const b = base(), src = raw.split(/[,;()\/\n]+/).map(s => s.trim()).filter(s => /\p{L}/u.test(s)), parts = src.map(s => ({raw: s, n: norm(s).replace(/^(no|nro|nr|n)\s*\d+\s*|^\d+\s+|\s+\d+$/g, '').trim()})).filter((p, i, a) => p.n && a.findIndex(q => q.n === p.n) === i); let ccs = null, reg = null;
  if (!b) return {parts, ccs, reg};
  const country = n => b.cc.get(n);
  const cut = (p, f) => { const w = p.n.split(' '); for (let k = Math.min(4, w.length - 1); k > 0; k--) { const t = w.slice(-k).join(' '), hit = f(t); if (hit) { p.n = w.slice(0, -k).join(' '); return hit; } } return null; };
  const last = parts[parts.length - 1]; if (!last) return {parts, ccs, reg};
  const georgia = last.n === 'georgia' && us && !/tbilisi|tiflis|batumi|kutaisi|sukhumi/.test(norm(raw));
  if (!georgia && (ccs = country(last.n))) parts.pop(); else if (!georgia && !b.rn.has(last.n)) ccs = cut(last, t => t === 'georgia' && us ? null : country(t)); else ccs = null;
  if (!ccs) { const i = parts.findIndex(p => p.n.length > 3 && country(p.n) && !b.rn.has(p.n)); if (i === 0 && parts.length > 1) { ccs = country(parts[0].n); parts.shift(); } }
  const pick = l => l && (ccs ? l.filter(r => ccs.includes(r.cc)) : l.length === 1 || us && l.some(r => r.cc === 'US') ? l.filter(r => l.length === 1 || r.cc === 'US') : [])[0];
  for (let i = parts.length - 1; i >= 0 && !reg; i--) { const p = parts[i]; if (/^[A-Z]{2,3}$/.test(p.raw) && (ccs || i > 0)) reg = pick(b.ab.get(p.raw)); if (!reg && (ccs || parts.length > 1 || us)) reg = pick(b.rn.get(p.n)) || pick(b.rn.get(strip(p.n))); if (reg) { p.region = true; break; } if (ccs || us) { const r = cut(p, t => pick(b.rn.get(t))); if (r) reg = r; } }
  if (reg && !ccs) ccs = [reg.cc]; return {parts, ccs, reg};
}
const all = P => { const m = new Map(); for (const p of P) for (const e of [...p.events, ...p.fams.flatMap(f => f.events)]) if (e.place) { const o = m.get(e.place) || {n: 0, coord: null}; o.n++; o.coord ||= e.coord; m.set(e.place, o); } return m; };
const american = raws => [...raws.keys()].filter(r => /\b(USA|U\.S\.A?\.?|United States|Estados Unidos)\b/i.test(r)).length > 0 || [...raws.keys()].filter(r => base()?.rn.get(norm(r.split(',').pop()))?.some(x => x.cc === 'US')).length > 2;

/* which countries does this family need? */
async function prepare(P) {
  if (root.MY_RESOLVED) return []; await script('base'); if (!base()) return [];
  const raws = all(P), us = american(raws), n = {}, open = []; for (const [r, o] of raws) { const q = read(r, us); if (q.ccs) for (const c of q.ccs) n[c] = (n[c] || 0) + o.n / q.ccs.length; else if (!o.coord) open.push(q); }
  let need = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 30);
  if (open.length) { await script('names'); const M = new Map(); for (const l of (root.PLACE_NAMES || '').split('\n')) { const [k, a] = l.split('|'); if (a) for (const x of a.split(';')) M.set(x, [...(M.get(x) || []), ...k.split(' ')]); }
    const v = {}; for (const q of open) { const s = new Set(q.parts.flatMap(p => [p.n, ...(p.n.includes(' ') ? p.n.split(' ') : []), ALIAS[p.n]]).flatMap(x => M.get(x) || [])); if (need.some(c => s.has(c) && n[c] > 2)) continue; for (const c of s) v[c] = (v[c] || 0) + 1 / s.size; }
    const t = Object.values(v).reduce((a, b) => a + b, 0); need.push(...Object.keys(v).filter(c => !need.includes(c) && (v[c] >= Math.max(1, t * .12) || !need.length && v[c] === Math.max(...Object.values(v)))).sort((a, b) => v[b] - v[a]).slice(0, 5)); }
  await Promise.all(need.map(script)); return need;
}
function near1(a, b) {                    // one letter added, dropped or changed
  if (Math.abs(a.length - b.length) > 1 || a === b) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return Math.max(a.length, b.length) - i - j <= 1; }

function resolve(P, override) {
  const raws = all(P), res = new Map(), odd = [], us = base() ? american(raws) : false, ov = new Map(Object.entries(override || {}).map(([k, v]) => [norm(k), v]));
  if (root.MY_RESOLVED) for (const r in root.MY_RESOLVED) res.set(r, root.MY_RESOLVED[r]);
  else if (base()) {
    const Q = new Map(), count = new Map(), votes = {}; for (const [r, o] of raws) { const q = read(r, us); Q.set(r, q); for (const p of new Set(q.parts.map(p => p.n))) count.set(p, (count.get(p) || 0) + o.n); if (q.ccs?.length === 1) votes[q.ccs[0]] = (votes[q.ccs[0]] || 0) + o.n; }
    const loaded = Object.keys(root.PLACES || {}).filter(index); const inCc = (n, ccs) => ccs.flatMap(c => index(c)?.m.get(n) || []);
    for (const [r, q] of Q) if (!q.ccs) { const c = new Set(q.parts.flatMap(p => inCc(p.n, loaded).filter(e => e.pop).map(e => e.cc))); for (const x of c) votes[x] = (votes[x] || 0) + .4 / c.size; }
    const home = loaded.slice().sort((a, b) => (votes[b] || 0) - (votes[a] || 0)), HV = Math.max(1, ...Object.values(votes));
    for (const [r, o] of raws) { const q = Q.get(r), put = (h, how = '') => { res.set(r, {name: h.n, la: h.la, lo: h.lo, cc: h.cc, how}); };
      const own = q.parts.find(p => ov.has(p.n)); if (own) { put({n: own.raw, la: ov.get(own.n)[0], lo: ov.get(own.n)[1], cc: ov.get(own.n)[2] || home[0]}); continue; }
      if (o.coord) { const cc = q.ccs?.[0] || home[0]; put({n: q.parts[0]?.raw || r, la: o.coord[0], lo: o.coord[1], cc}); continue; }
      const ccs = q.ccs ? q.ccs.filter(c => loaded.includes(c)) : home, C = [];
      q.parts.forEach((p, i) => { const see = (n, weak) => { for (const e of inCc(n, ccs)) C.push({e, i, n, weak}); }; const w = p.n.split(' ');
        see(p.n, 0); if (ALIAS[p.n]) see(ALIAS[p.n], 0); if (w.length > 1) { const s = strip(p.n); if (s !== p.n) see(s, .3); for (const k of [2, 1]) for (let j = 0; j + k <= w.length; j++) { const x = w.slice(j, j + k).join(' '); if (x !== p.n && x.length > 3) see(x, 1.2); } }
        for (const x of w) if (/n$/.test(x) && x.length > 5 && ccs.includes('FI')) for (const e of inCc(x.slice(0, -1), ['FI'])) if (e.pop) C.push({e, i, n: x.slice(0, -1), weak: .5}); });
      for (const c of C) { const e = c.e; let s = 6 - c.i - c.weak + Math.log10(e.pop * 1000 + 1) * .2 + (e.seat ? 1 : 0);
        if (q.reg) { if (e.cc === q.reg.cc && e.r === q.reg.i) s += q.parts[c.i]?.region ? 0 : 3; else s -= 9; }
        const cnt = q.parts.some((p, i) => i !== c.i && e.a2 && (norm(e.a2.n) === p.n || strip(norm(e.a2.n)) === strip(p.n))); if (cnt) s += 3;
        const by = C.some(x => x.i !== c.i && x.e.pop && x.e !== e && F.km(x.e, e) < (e.pop ? 60 : 19)); if (by) s += 3; if (!e.pop && !by && !cnt) s = -99;
        // "Puumala, Nurmes" is a farm in Nurmes, not the far-off town of Puumala. A much bigger later name may be the old province ("Kitee, Kuopio").
        if (!by && !cnt && !(q.reg && e.cc === q.reg.cc && e.r === q.reg.i) && C.some(x => x.i > c.i && !x.weak && x.e.cc === e.cc && x.e.pop && x.e.pop < 10 * Math.max(1, e.pop))) s = -99;
        if (!q.ccs) s += 3 * (votes[e.cc] || 0) / HV; c.s = s; }
      C.sort((a, b) => b.s - a.s); let hit = null, amb = false; const bad = new Set();
      for (const c of C) { if (c.s < 0 || bad.has(c.n)) continue; if (UNCLEAR.has(c.e.cc + ' ' + c.n) && c.s < 9) { amb = true; bad.add(c.n); continue; }
        const rival = C.find(x => x !== c && x.n === c.n && F.km(x.e, c.e) > (c.e.pop ? 45 : 4) && x.s > c.s - .75); if (rival && !(c.e.pop >= 10 * (rival.e.pop || 1))) { if (c.e.pop) amb = true; bad.add(c.n); continue; } hit = c; break; }
      if (hit) { put(hit.e); continue; }
      if (amb) { odd.push({r, n: o.n, why: 'ambiguous'}); continue; }
      let sp = null; const words = q.parts.flatMap(p => [p.n, ...p.n.split(' ')]).filter(x => x.length >= 6), known = [...count].filter(x => x[1] >= 3 && x[0].length > 4).sort((a, b) => b[1] - a[1]);
      for (const w of words) { const k = known.find(x => near1(w, x[0]) && inCc(x[0], ccs).some(e => e.pop)); if (k) { sp = inCc(k[0], ccs).filter(e => e.pop).sort((a, b) => b.pop - a.pop)[0]; break; } }
      if (!sp && q.ccs) for (const w of words) if (w.length >= 11) { for (const c of ccs) for (const [k, l] of index(c).m) if (k[0] === w[0] && near1(w, k)) for (const e of l) if (e.pop && (!q.reg || e.r === q.reg.i) && (!sp || e.pop > sp.pop)) sp = e; if (sp) break; }
      if (sp) { put(sp, 'spelling'); odd.push({r, n: o.n, why: 'spelling', to: sp.n}); continue; }
      let cty = null; for (const p of q.parts) if (!p.region) for (const c of ccs) { const l = (index(c).c.get(p.n) || index(c).c.get(strip(p.n)) || []).filter(a => !q.reg || a.r === q.reg.i); if (l.length === 1 && q.ccs) cty ||= {...l[0], cc: c}; }
      if (cty) put(cty, 'region'); else if (q.reg) put(q.reg, 'region'); else if (q.ccs?.length === 1 && base().c[q.ccs[0]]) { put({...base().c[q.ccs[0]], n: base().c[q.ccs[0]].en}, 'country'); if (q.parts.length) odd.push({r, n: o.n, why: 'missing'}); } else odd.push({r, n: o.n, why: 'missing'});
    }
  }
  // stays: where a person was, by year
  const spots = new Map(); for (const p of P) { p.stays = []; for (const e of [...p.events, ...p.fams.flatMap(f => f.events)]) { const h = e.place && res.get(e.place); if (!h) continue;
      const y = e.date ? e.date.y : /^(BIRT|CHR|BAPM)$/.test(e.tag) ? p.b : /^(DEAT|BURI)$/.test(e.tag) ? p.e : null; if (y != null) p.stays.push({y: Math.max(p.b, Math.min(p.e, y)), h}); }
    if (p.stays.some(s => s.h.how !== 'country')) { const c = new Set(p.stays.filter(s => s.h.how !== 'country').map(s => s.h.cc)); p.stays = p.stays.filter(s => s.h.how !== 'country' || !c.has(s.h.cc)); }   // "Finland" adds nothing to "Kitee, Finland"
    p.stays.sort((a, b) => a.y - b.y); for (const s of p.stays) { const k = s.h.la + ',' + s.h.lo, o = spots.get(k) || {...s.h, who: new Set()}; o.who.add(p); spots.set(k, o); } }
  const people = {}; for (const p of P) for (const c of new Set(p.stays.map(s => s.h.cc))) if (c) people[c] = (people[c] || 0) + 1;
  return {res, odd, people, spots: [...spots.values()].sort((a, b) => b.who.size - a.who.size)};
}
/* events of the countries where somebody in the file was recorded at the time, and who they were */
function history(P, people) {
  const H = root.HISTORY || (node ? require('../data/history.js') : {}), out = [], none = Object.keys(people).filter(c => !H[c] && people[c] >= 3).sort((a, b) => people[b] - people[a]);
  const by = {}; for (const p of P) if (p.stays.length) for (const c of new Set(p.stays.map(s => s.h.cc))) (by[c] ||= []).push(p);
  for (const cc in people) for (const l of (H[cc] || '').split('\n')) { const [a, b, en, own] = l.split('|'); if (!en) continue;
    const who = by[cc].filter(p => { if (p.s1 > +b || p.s2 < +a) return false; let s = p.stays[0]; for (const x of p.stays) if (x.y <= +b) s = x; return s.h.cc === cc; }); if (who.length) out.push({a: +a, b: +b, en, own, cc, who}); }
  return {events: out.sort((x, y) => y.who.length - x.who.length), none};
}
/* the middle of the family: between the two busiest areas, so that the first view holds both */
function middle(spots) { const w = spots.length ? spots : [{la: 30, lo: 10, who: {size: 1}}], med = k => { const a = w.flatMap(s => Array(s.who.size).fill(s[k])).sort((x, y) => x - y); return a[a.length >> 1]; };
  let la = med('la'), lo = med('lo'); const far = w.find(s => Math.abs(s.la - la) + Math.abs(s.lo - lo) > 2 && Math.abs(s.lo - lo) < 14); if (far) { la = (la + far.la) / 2; lo = (lo + far.lo) / 2; } return {la, lo}; }
const countryName = (cc, lang) => { try { return new Intl.DisplayNames([lang || 'en'], {type: 'region'}).of(cc); } catch { return cc; } };
root.Places = {prepare, resolve, history, middle, countryName, read}; if (typeof module !== 'undefined') module.exports = root.Places;
})(typeof window !== 'undefined' ? window : globalThis);
