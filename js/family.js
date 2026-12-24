/* Reads a GEDCOM file and works out years, relationships, places and layouts. No drawing here. */
(function (root) {
'use strict';
const NOW = new Date().getFullYear();
const ENT = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',auml:'ä',ouml:'ö',aring:'å',Auml:'Ä',Ouml:'Ö',Aring:'Å',uuml:'ü',Uuml:'Ü',eacute:'é',ndash:'–',mdash:'—'};
const clean = s => (s || '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1)) || m : ENT[e] ?? m)
  .replace(/\{geni:\w+\}/g, '').replace(/'''?/g, '').replace(/@@/g, '@').replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function decode(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}

function parse(text) {
  const recs = []; let stack = [], last = null;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
    const m = /^\s*(\d+)\s+(?:(@[^@\s]+@)\s+)?([A-Za-z0-9_]+)(?: (.*))?$/.exec(line);
    if (!m) { if (last && line.trim()) last.v += '\n' + line; continue; }
    const lv = +m[1], tag = m[3].toUpperCase(), v = m[4] || '';
    if ((tag === 'CONT' || tag === 'CONC') && stack[lv - 1]) { last = stack[lv - 1]; last.v += (tag === 'CONT' ? '\n' : '') + v; continue; }
    const n = {t: tag, v, id: m[2], k: []};
    if (lv === 0) { recs.push(n); stack = [n]; }
    else { stack.length = Math.min(lv, stack.length); if (stack.length) stack[stack.length - 1].k.push(n); stack[lv] = n; }
    last = n;
  }
  return recs;
}
const kid = (n, t) => n.k.find(c => c.t === t), kids = (n, t) => n.k.filter(c => c.t === t);

/* A GEDCOM date becomes {y, exact, text}. exact is false for ABT, BEF, AFT, ranges and so on. */
function date(s) {
  if (!s) return null;
  const ys = [...s.replace(/\(.*?\)/g, '').matchAll(/(?:^|[^\d])(\d{4})(?!\d)/g)].map(m => +m[1]).filter(y => y <= NOW + 1);
  if (!ys.length) return null;
  const y = ys.length > 1 ? Math.round((ys[0] + ys[1]) / 2) : ys[0];
  const M = {JAN:'Jan',FEB:'Feb',MAR:'Mar',APR:'Apr',MAY:'May',JUN:'Jun',JUL:'Jul',AUG:'Aug',SEP:'Sep',OCT:'Oct',NOV:'Nov',DEC:'Dec',ABT:'about',BEF:'before',AFT:'after',CAL:'about',EST:'about',BET:'',AND:'–',FROM:'',TO:'–'};
  return {y, y1: ys[0], y2: ys[1] ?? ys[0], exact: !/ABT|BEF|AFT|CAL|EST|BET|FROM/i.test(s), text: s.replace(/[A-Z]{2,4}/gi, w => M[w.toUpperCase()] ?? w).replace(/\s+/g, ' ').trim()};
}
const EV = {BIRT:'Born',CHR:'Christened',BAPM:'Baptised',DEAT:'Died',BURI:'Buried',MARR:'Married',DIV:'Divorced',RESI:'Lived',OCCU:'Work',EMIG:'Emigrated',IMMI:'Immigrated',CENS:'Census',GRAD:'Graduated',CONF:'Confirmed',NATU:'Naturalised',RETI:'Retired',EVEN:'Event',ENGA:'Engaged',WILL:'Will',PROB:'Probate'};
function event(n) {
  const type = clean(kid(n, 'TYPE')?.v), adr = kid(n, 'ADDR');
  let label = EV[n.t]; if (n.t === 'EVEN') label = /^(marriage|avioliitto)$/i.test(type) ? 'Married' : type || 'Event';
  const place = [clean(kid(n, 'PLAC')?.v), ...(adr ? [clean(adr.v), ...['ADR1', 'ADR2', 'CITY', 'STAE', 'CTRY'].map(t => clean(kid(adr, t)?.v))] : [])].filter(x => x && !x.includes('@'))
    .filter((x, i, a) => !a.some((y, j) => j !== i && norm(y).includes(norm(x)) && (norm(y) !== norm(x) || j < i))).join(', ');
  return {tag: label === 'Married' ? 'MARR' : n.t, label, date: date(kid(n, 'DATE')?.v), place, text: n.v === 'Y' ? '' : clean(n.v), note: kids(n, 'NOTE').map(x => clean(x.v)).filter(x => x && x[0] !== '@').join('\n')};
}

function build(text) {
  const recs = parse(text), notes = {}, P = [], byId = {};
  for (const r of recs) if (r.t === 'NOTE' && r.id) notes[r.id] = clean(r.v);
  for (const r of recs) if (r.t === 'INDI') {
    const n = kid(r, 'NAME'), raw = clean(n?.v), m = /^(.*?)\/(.*?)\/(.*)$/.exec(raw);
    const given = clean((n && kid(n, 'GIVN')?.v) || (m ? m[1] : raw)), sur = clean((n && kid(n, 'SURN')?.v) || (m ? m[2] : ''));
    const p = {i: P.length, id: r.id, given, sur, name: [given, sur].filter(Boolean).join(' ') || 'Name not in the file', married: clean(n && kid(n, '_MARNM')?.v),
      sex: kid(r, 'SEX')?.v[0] || '', events: r.k.filter(c => EV[c.t] && c.t !== 'MARR').map(event).concat(kids(r, 'MARR').map(event)), parents: [], spouses: [], children: [], fams: [],
      alias: [...kids(r, '_ALIAS').map(x => clean(x.v)), ...(kids(r, '_ALIAS').length ? [] : [...kids(r, 'NAME').slice(1).map(x => clean(x.v.replace(/\//g, ''))), ...kids(r, 'NAME').map(x => clean(kid(x, 'NICK')?.v))])].filter((x, i, a) => x && a.indexOf(x) === i),
      from: clean(kid(r, '_FROM')?.v), diff: kids(r, '_DIFF').map(x => clean(x.v)), notes: kids(r, 'NOTE').map(x => notes[x.v.trim()] ?? clean(x.v)).filter(Boolean), deadTag: !!(kid(r, 'DEAT') || kid(r, 'BURI'))};
    P.push(p); byId[r.id] = p;
  }
  const F = [];
  const add = (a, b) => { if (!a.includes(b)) a.push(b); };
  for (const r of recs) if (r.t === 'FAM') {
    const sp = [...kids(r, 'HUSB'), ...kids(r, 'WIFE')].map(c => byId[c.v.trim()]).filter(Boolean), ch = kids(r, 'CHIL').map(c => byId[c.v.trim()]).filter(Boolean);
    const f = {sp, ch, events: r.k.filter(c => EV[c.t]).map(event)}; F.push(f);
    for (const s of sp) { s.fams.push(f); for (const o of sp) if (o !== s) add(s.spouses, o); for (const c of ch) if (c !== s) { add(s.children, c); add(c.parents, s); } }
  }
  years(P); 
  for (const p of P) p.children.sort((a, b) => a.b - b.b);
  return {P, F, apart: recs.filter(r => r.t === '_APART').map(r => clean(kid(r, 'TEXT')?.v))};
}

/* birth/death = what the file says. b/e = where the thread is drawn. s1..s2 = the part backed by dates in the file. */
function years(P) {
  const first = (p, tags) => { for (const t of tags) { const e = p.events.find(e => e.tag === t && e.date); if (e) return e.date; } return null; };
  for (const p of P) {
    p.birth = first(p, ['BIRT', 'CHR', 'BAPM']); p.death = first(p, ['DEAT', 'BURI']);
    p.b = p.birth ? p.birth.y : null;
  }
  for (const p of P) {
    p.ev = [];
    for (const e of p.events) if (e.date) p.ev.push(e.date.y1, e.date.y2);
    for (const f of p.fams) { for (const e of f.events) if (e.date) p.ev.push(e.date.y); for (const c of f.ch) if (c.birth && (p.sex === 'F' || !p.death || c.birth.y <= p.death.y)) p.ev.push(c.birth.y); }
    // year ranges written in notes, such as "master of the farm 1553-1566", are evidence too
    for (const t of [...p.notes, ...p.events.map(e => e.text + ' ' + e.note)]) for (const m of t.matchAll(/(?<!\d)(1[3-9]\d\d|20\d\d)\s*[-–]\s*(1[3-9]\d\d|20\d\d)(?!\d)/g)) if (+m[2] >= +m[1] && +m[2] - m[1] < 90 && +m[2] <= NOW) { p.ev.push(+m[1], +m[2]); p.adult = Math.min(p.adult ?? 9999, +m[1]); p.adultTo = Math.max(p.adultTo ?? 0, +m[2]); }
    p.ev.sort((a, b) => a - b);
  }
  // Only for placing a thread at a sensible height. Never shown as a fact.
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  for (let pass = 0; pass < 200; pass++) {
    let missing = 0, set = 0;
    for (const p of P) if (p.b == null) {
      const c = p.children.filter(x => x.b != null).map(x => x.b), q = p.parents.filter(x => x.b != null).map(x => x.b), s = p.spouses.filter(x => x.b != null).map(x => x.b);
      const g = c.length ? Math.min(...c) - 28 : s.length ? mean(s) : q.length ? Math.max(...q) + 28 : p.ev.length ? p.ev[0] - 25 : null;
      if (g == null) { missing++; continue; }
      p.b = Math.round(p.ev.length ? Math.min(g, p.ev[0], (p.adult ?? 9999) - 22) : g); set++;
    }
    if (!missing || !set) break;
  }
  const known = P.filter(p => p.b != null).map(p => p.b), mid = known.length ? Math.round(mean(known)) : 1900;
  for (const p of P) {
    if (p.b == null) p.b = mid;
    p.living = !p.deadTag && p.b >= NOW - 100;
    const lastEv = p.ev.length ? p.ev[p.ev.length - 1] : null;
    if (p.death) p.e = Math.max(p.death.y, p.b); else if (p.living) p.e = NOW; else p.e = Math.min(NOW, Math.max(lastEv ?? 0, p.b) + 12);
    p.s1 = p.birth ? p.b : p.ev.length ? p.ev[0] : 1e9;
    p.s2 = p.death || p.living ? p.e : lastEv ?? -1e9;
    if (p.living && !p.birth) p.s2 = lastEv ?? -1e9;
    p.age = p.birth && p.death && p.death.y >= p.birth.y ? p.death.y - p.birth.y : null;
  }
}

/* ---------- relationships ---------- */
function ancestors(p) {
  const m = new Map([[p, 0]]), q = [p];
  for (let i = 0; i < q.length; i++) for (const x of q[i].parents) if (!m.has(x)) { m.set(x, m.get(q[i]) + 1); q.push(x); }
  return m;
}
const G = n => n <= 0 ? '' : n === 1 ? 'great-' : n <= 3 ? 'great-'.repeat(n) : n + '× great-';
const sx = (p, m, f, n) => p.sex === 'M' ? m : p.sex === 'F' ? f : n;
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function blood(p, me, A) {              // what p is to me
  const B = ancestors(p); let best = null;
  for (const [x, u] of A) if (B.has(x)) { const d = B.get(x); if (!best || u + d < best.u + best.d) best = {u, d}; }
  if (!best) return null;
  const {u, d} = best;
  if (!u && !d) return 'you';
  if (!d) return u === 1 ? sx(p, 'father', 'mother', 'parent') : G(u - 2) + sx(p, 'grandfather', 'grandmother', 'grandparent');
  if (!u) return d === 1 ? sx(p, 'son', 'daughter', 'child') : G(d - 2) + sx(p, 'grandson', 'granddaughter', 'grandchild');
  if (u === 1 && d === 1) { const n = p.parents.filter(x => me.parents.includes(x)).length; return (n < 2 && p.parents.length + me.parents.length > 3 ? 'half-' : '') + sx(p, 'brother', 'sister', 'sibling'); }
  if (d === 1) return (u === 2 ? '' : u === 3 ? 'great-' : G(u - 2)) + sx(p, 'uncle', 'aunt', 'aunt or uncle');
  if (u === 1) return (d === 2 ? '' : d === 3 ? 'great-' : G(d - 2)) + sx(p, 'nephew', 'niece', 'niece or nephew');
  const c = Math.min(u, d) - 1, r = Math.abs(u - d);
  return ord(c) + ' cousin' + (r ? ` ${r === 1 ? 'once' : r === 2 ? 'twice' : r + ' times'} removed` : '');
}
function relate(P, me) {
  const A = ancestors(me);
  for (const p of P) p.rel = blood(p, me, A);
  for (const p of P) if (!p.rel) {
    const s = p.spouses.find(x => x.rel && !x.viaMarriage);
    if (s) { p.viaMarriage = true; p.relText = s === me ? sx(p, 'your husband', 'your wife', 'your partner') : `${sx(p, 'husband', 'wife', 'partner')} of your ${s.rel}`; }
  }
  for (const p of P) { if (p.rel) p.relText = p.rel === 'you' ? 'the centre of this view' : 'your ' + p.rel; else if (!p.viaMarriage) p.relText = 'related by marriage'; delete p.viaMarriage; }
  // spanning tree outward from me: parents, then children, then partners
  for (const p of P) { p.up = null; p.depth = -1; p.sub = []; p.branch = 6; }
  me.depth = 0; const q = [me];
  for (let i = 0; i < q.length; i++) {
    const p = q[i], ps = p.parents.slice().sort((a, b) => (a.sex === 'F') - (b.sex === 'F'));
    for (const x of [...ps, ...p.children, ...p.spouses]) if (x.depth < 0) { x.depth = p.depth + 1; x.up = p; p.sub.push(x); q.push(x); }
  }
  // colour: which of my four grandparents a person hangs from
  me.branch = 4; const names = [];
  me.parents.slice().sort((a, b) => (a.sex === 'F') - (b.sex === 'F')).forEach((par, i) => {
    par.branch = 5;
    par.parents.slice().sort((a, b) => (a.sex === 'F') - (b.sex === 'F')).slice(0, 2).forEach((g, j) => { if (g.up === par) { g.branch = Math.min(1, i) * 2 + j; names.push({c: g.branch, p: g}); } });
  });
  for (const p of q) if (p.up && p.branch === 6) p.branch = p.up === me ? 4 : p.up.branch;
  return {anc: A, order: q, legend: names};
}
function pathBetween(p) { const r = []; for (let x = p; x; x = x.up) r.push(x); return r; }

function deepest(me) {                  // longest unbroken line of parents; ties go to the earliest known birth
  let best = [me];
  const go = (p, line) => { if (line.length > best.length || (line.length === best.length && p.b < best[best.length - 1].b)) best = line.slice(); for (const x of p.parents) if (!line.includes(x)) { line.push(x); go(x, line); line.pop(); } };
  go(me, [me]); return best;
}

/* ---------- places ---------- */
let IDX = null;
function gaz() {
  if (IDX) return IDX; IDX = new Map();
  for (const l of (root.GAZ || '').split('\n')) { const [n, la, lo, cc, reg, pop] = l.split('|'); if (!n) continue; const k = norm(n), o = {n, la: +la, lo: +lo, cc, reg, pop: +pop}; IDX.has(k) ? IDX.get(k).push(o) : IDX.set(k, [o]); }
  return IDX;
}
const CC = {finland:'FI',suomi:'FI',sweden:'SE',sverige:'SE',ruotsi:'SE',norway:'NO',norge:'NO',estonia:'EE',viro:'EE',denmark:'DK',germany:'DE',deutschland:'DE',russia:'RU',canada:'CA',usa:'US','united states':'US',england:'GB',scotland:'GB',uk:'GB',ireland:'IE',france:'FR',italy:'IT',spain:'ES',poland:'PL',netherlands:'NL',australia:'AU',espana:'ES',mexico:'MX',argentina:'AR',brazil:'BR',brasil:'BR',chile:'CL',colombia:'CO',peru:'PE',venezuela:'VE',uruguay:'UY',paraguay:'PY',bolivia:'BO',ecuador:'EC',cuba:'CU',guatemala:'GT','costa rica':'CR','puerto rico':'PR',portugal:'PT',italia:'IT',polska:'PL',nederland:'NL',belgium:'BE',austria:'AT',switzerland:'CH',hungary:'HU',greece:'GR',ukraine:'UA',lithuania:'LT',latvia:'LV',iceland:'IS',wales:'GB','united kingdom':'GB','great britain':'GB','united states of america':'US',india:'IN',china:'CN',japan:'JP',philippines:'PH','south africa':'ZA','new zealand':'NZ',israel:'IL',turkey:'TR'};
const ST = {alabama:'AL',alaska:'AK',arizona:'AZ',arkansas:'AR',california:'CA',colorado:'CO',connecticut:'CT',florida:'FL',georgia:'GA',idaho:'ID',illinois:'IL',indiana:'IN',iowa:'IA',kansas:'KS',kentucky:'KY',louisiana:'LA',maine:'ME',maryland:'MD',massachusetts:'MA',michigan:'MI',minnesota:'MN',mississippi:'MS',missouri:'MO',montana:'MT',nebraska:'NE',nevada:'NV','new york':'NY',ohio:'OH',oklahoma:'OK',oregon:'OR',pennsylvania:'PA',tennessee:'TN',texas:'TX',utah:'UT',virginia:'VA',washington:'WA',wisconsin:'WI',wyoming:'WY',ontario:'ON',quebec:'QC',manitoba:'MB',alberta:'AB'};
const CAP = {ON:'08',QC:'10',MB:'03',AB:'01'};
const ALIAS = {'helsingin pit':'vantaa','helsingin pitaja':'vantaa','helsingin mlk':'vantaa','helsingin maalaiskunta':'vantaa','helsinge':'vantaa'};   // the rural parish was renamed Vantaa in the 1970s
const STC = {AK:[64,-152],CA:[37.2,-119.5],ID:[44.4,-114.6],IA:[42,-93.5],IL:[40,-89.2],MA:[42.3,-71.8],MI:[44.3,-85.4],MN:[46.3,-94.3],MT:[47,-109.6],NY:[42.9,-75.5],OH:[40.3,-82.8],OR:[43.9,-120.6],WA:[47.4,-120.5],WI:[44.6,-89.9],WY:[43,-107.5],ON:[44.5,-80.5],QC:[46.8,-71.9],MB:[50,-97.5],AB:[52,-114]};
const PROV = new Set(['kuopio','viipuri','vaasa','oulu','mikkeli','hame','uusimaa','turku ja pori','pohjois-karjala','keski-suomi','etela-savo','pirkanmaa','ita-suomi','county']);
function near1(a, b) {                 // one letter added, dropped, changed
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
function places(P, override) {
  const g = gaz(), count = new Map(), raws = new Map();
  for (const p of P) for (const e of [...p.events, ...p.fams.flatMap(f => f.events)]) if (e.place) raws.set(e.place, (raws.get(e.place) || 0) + 1);
  const ov = new Map(Object.entries(override || {}).map(([k, v]) => [norm(k), v]));
  const look = s => { let cc = null, st = null; let t = ' ' + norm(s).replace(/[,.;()]/g, ' , ').replace(/\s+/g, ' ') + ' ';
    for (const k in CC) if (t.includes(' ' + k + ' ')) { cc = CC[k]; t = t.replace(' ' + k + ' ', ' , '); }
    for (const k in ST) if (t.includes(' ' + k + ' ')) { const c2 = CAP[ST[k]] ? 'CA' : 'US'; if (cc && cc !== c2) continue; st = ST[k]; cc = c2; t = t.replace(' ' + k + ' ', ' , '); }
    const out = []; for (const part of t.split(',')) { const w = part.trim().split(' ').filter(Boolean); 
      const full = w.join(' '); if (!full) continue; if (!ov.has(full) && ALIAS[full]) { out.push(ALIAS[full]); continue; } if (g.has(full) || ov.has(full)) { out.push(full); continue; }
      for (const n of [2, 1]) for (let i = 0; i + n <= w.length; i++) { const x = w.slice(i, i + n).join(' '); if (x.length > 3 && (g.has(x) || ov.has(x)) && !out.includes(x)) out.push(x); } }
    return {cc, st, out, t}; };
  const L = new Map(); const ccs = {};
  for (const [r, n] of raws) { const l = look(r); L.set(r, l); if (l.cc) ccs[l.cc] = (ccs[l.cc] || 0) + n; for (const x of l.out) count.set(x, (count.get(x) || 0) + n); }
  const home = Object.keys(ccs).sort((a, b) => ccs[b] - ccs[a])[0] || (g.has([...count].sort((a, b) => b[1] - a[1])[0]?.[0]) ? g.get([...count].sort((a, b) => b[1] - a[1])[0][0]).sort((a, b) => b.pop - a.pop)[0].cc : null);
  const res = new Map(), odd = [];
  const choose = (k, cc, st) => { if (ov.has(k)) return {n: k[0].toUpperCase() + k.slice(1), la: ov.get(k)[0], lo: ov.get(k)[1]};
    const c = g.get(k) || [], f = c.filter(x => cc ? x.cc === cc && (!st || x.reg === (CAP[st] || st)) : x.cc === home); const u = f.length ? f : cc ? [] : c.filter(x => x.pop >= 100); 
    const s = u.slice().sort((a, b) => b.pop - a.pop)[0]; if (s && f.length > 1) return {...s, amb: true}; return s; };
  for (const [r, n] of raws) {
    const {cc, st, out, t} = L.get(r); let c = out.filter(x => choose(x, cc, st));
    if (c.length > 1) { const d = c.filter(x => !PROV.has(x)); if (d.length) c = d; }
    c.sort((a, b) => count.get(b) - count.get(a) || out.indexOf(b) - out.indexOf(a));
    let hit = c[0] && choose(c[0], cc, st), how = '';
    if (!hit) {                         // misspellings: first against this family's own places, then all
      const words = t.split(',').flatMap(x => [x.trim(), ...x.trim().split(' ')]).filter(x => x.length >= 6);
      const pool = [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
      let k = null; for (const w of words) { k = pool.find(x => count.get(x) >= 3 && near1(w, x)); if (k) break; }
      if (!k) for (const w of words) if (w.length >= 12 || (w.length >= 8 && w.includes(' '))) { let b = null; for (const x of g.keys()) if (x[0] === w[0] && near1(w, x)) { const y = choose(x, cc, st); if (y && (!b || y.pop > b.pop)) b = {...y, k: x}; } if (b) { hit = b; how = 'spelling'; break; } }
      if (k) { hit = choose(k, cc, st) || choose(k); how = 'spelling'; }
    }
    if (!hit && st && STC[st]) { hit = {n: Object.keys(ST).find(k => ST[k] === st).replace(/\b\w/g, x => x.toUpperCase()), la: STC[st][0], lo: STC[st][1]}; how = 'state'; }
    if (hit?.amb) odd.push({r, n, why: 'ambiguous'});
    else if (hit) { res.set(r, {name: hit.n, la: hit.la, lo: hit.lo, cc: hit.cc, how}); if (how === 'spelling') odd.push({r, n, why: 'spelling', to: hit.n}); }
    else odd.push({r, n, why: 'missing'});
  }
  // stays: where a person was, by year
  const cc = new Map(); for (const p of P) { p.stays = []; for (const e of [...p.events, ...p.fams.flatMap(f => f.events)]) { const h = e.place && res.get(e.place); if (!h) continue;
      const y = e.date ? e.date.y : e.tag === 'BIRT' ? p.b : e.tag === 'DEAT' || e.tag === 'BURI' ? p.e : null; if (y != null) p.stays.push({y, h}); }
    p.stays.sort((a, b) => a.y - b.y); for (const s of p.stays) { const k = s.h.name + s.h.la + s.h.lo; const o = cc.get(k) || {...s.h, who: new Set()}; o.who.add(p); cc.set(k, o); } }
  // Finnish history is shown only when more than half of the people with a place have a Finnish one
  const some = P.filter(p => p.stays.length), finnish = some.length > 0 && some.filter(p => p.stays.some(s => s.h.cc === 'FI')).length > some.length / 2;
  return {res, odd, finnish, spots: [...cc.values()].sort((a, b) => b.who.size - a.who.size)};
}

/* ---------- what the file says ---------- */
function facts(P, me) {
  const F = [], full = P.filter(p => p.age != null), by = (a, f) => a.slice().sort((x, y) => f(y) - f(x));
  const e = by(P.filter(p => p.birth), p => -p.birth.y)[0]; if (e) F.push({h: 'Earliest birth', t: `${e.birth.text}`, p: e});
  const o = by(full, p => p.age)[0]; if (o) F.push({h: 'Longest life', t: `about ${o.age} years`, p: o});
  const c = by(P, p => p.children.length)[0]; if (c?.children.length) F.push({h: 'Most children in the file', t: `${c.children.length} children`, p: c});
  const d = deepest(me); if (d.length > 1) F.push({h: 'Deepest line', t: `${d.length - 1} generations back`, p: d[d.length - 1]});
  const nm = {}; for (const p of P) { const g = p.given.split(/[ ,]/)[0]; if (g) nm[g] = (nm[g] || 0) + 1; }
  F.push({h: 'Most common first names', t: Object.entries(nm).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => `${x[0]} (${x[1]})`).join(', ')});
  for (let y = 1500; y < NOW; y += 100) { const a = full.filter(p => p.birth.y >= y && p.birth.y < y + 100 && p.age >= 15).map(p => p.age).sort((a, b) => a - b); if (a.length >= 8) F.push({h: `Born in the ${y}s`, t: `half lived past ${a[a.length >> 1]}, among ${a.length} who reached 15 and have both years in the file`}); }
  return F;
}
function checks(P) {
  const C = [], y = d => d && d.exact ? d.y : null, add = (p, t) => C.push({p, t});
  for (const p of P) {
    const b = y(p.birth), d = y(p.death);
    if (b && d && d < b) add(p, `died ${d}, before being born ${b}`);
    if (p.age > 104) add(p, `lived ${p.age} years. Possible, but worth a look`);
    
    for (const q of p.parents) { const pb = y(q.birth), pd = y(q.death);
      if (b && pb) { const a = b - pb; if (a < 15) add(p, `${q.name} would have been ${a} at this birth`); else if (q.sex === 'F' && a > 50) add(p, `mother ${q.name} would have been ${a} at this birth`); else if (a > 75) add(p, `${q.name} would have been ${a} at this birth`); }
      if (b && pd && b > pd + (q.sex === 'F' ? 0 : 1)) { const alt = q.events.find(e => e.tag === 'DEAT' && e.date && e.date.y >= b); add(p, `born ${b}, after ${q.name} died in ${pd}` + (alt ? `. The other file says ${alt.date.y}, which fits` : '')); } }
    if (p.parents.length > 2) add(p, `has ${p.parents.length} parents in the file`);
    for (const f of p.fams) for (const e of f.events) if (e.tag === 'MARR' && e.date?.exact && b && e.date.y - b < 15) add(p, `married at ${e.date.y - b}`);
  }
  for (const p of P) for (const d of p.diff) add(p, d);
  const seen = {}; for (const p of P) if (p.birth && p.sur) { const k = norm(p.name) + p.birth.y; if (seen[k]) add(p, `same name and birth year as another person: possibly entered twice`); seen[k] = 1; }
  return C;
}

/* ---------- layouts: x and z for "roots", x for "loom" ---------- */
function layout(P, order) {
  const lone = P.filter(p => p.depth < 0);
  for (let i = order.length - 1; i >= 0; i--) { const p = order[i]; p.w = Math.max(1, p.sub.reduce((s, x) => s + x.w, 0)); }
  const R = 10; let maxR = 0;
  order[0].a0 = 0; order[0].a1 = Math.PI * 2;
  for (const p of order) {
    const a = (p.a0 + p.a1) / 2, r = p.depth ? R * Math.pow(p.depth, .92) : 0; p.ra = a; p.rr = r; p.rx = Math.cos(a) * r; p.rz = Math.sin(a) * r; maxR = Math.max(maxR, r);
    let t = p.a0; const tot = p.sub.reduce((s, x) => s + Math.pow(x.w, .8), 0); for (const x of p.sub) { x.a0 = t; t += (p.a1 - p.a0) * Math.pow(x.w, .8) / tot; x.a1 = t; }
  }
  let n = 0; const st = [];               // in-order walk, no recursion so deep trees are fine
  const push = p => {                     // father's line, then the person, partners and children, then mother's line
    const ps = p.sub.filter(x => p.parents.includes(x)), o = p.sub.filter(x => !p.parents.includes(x)), L = ps.filter(x => x.sex !== 'F').slice(0, 1), M = ps.filter(x => !L.includes(x));
    const seq = [...L.map(x => [x, 0]), [p, 1], ...o.map(x => [x, 0]), ...M.map(x => [x, 0])]; while (seq.length) st.push(seq.pop()); };
  st.push([order[0], 0]); while (st.length) { const [p, k] = st.pop(); if (k) p.lx = n++; else push(p); }
  lone.forEach((p, i) => { const a = i * 2.39996, r = maxR + 18 + Math.sqrt(i) * 3; p.ra = a; p.rr = r; p.rx = Math.cos(a) * r; p.rz = Math.sin(a) * r; p.lx = n++; });
  return {maxR: maxR + (lone.length ? 18 + Math.sqrt(lone.length) * 3 : 0), n};
}
root.Family = {NOW, decode, parse, build, relate, pathBetween, deepest, places, facts, checks, layout, norm, date, clean};
if (typeof module !== 'undefined') module.exports = root.Family;
})(typeof window !== 'undefined' ? window : globalThis);
