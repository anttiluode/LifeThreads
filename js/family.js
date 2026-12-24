/* Reads a GEDCOM file and works out years, relationships, places and layouts. No drawing here. */
(function (root) {
'use strict';
const NOW = new Date().getFullYear();
const ENT = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',auml:'ä',ouml:'ö',aring:'å',Auml:'Ä',Ouml:'Ö',Aring:'Å',uuml:'ü',Uuml:'Ü',eacute:'é',ndash:'–',mdash:'—'};
const clean = s => (s || '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/x/i.test(e[1]) ? parseInt(e.slice(2), 16) : +e.slice(1)) || m : ENT[e] ?? m)
  .replace(/\{geni:\w+\}/g, '').replace(/'''?/g, '').replace(/@@/g, '@').replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/[đð]/g, 'd').replace(/['’`´]/g, '').replace(/[-–.]/g, ' ').replace(/\s+/g, ' ').trim();

/* ANSEL: the encoding of old GEDCOM files. Accents come before their letter. */
const AN1 = {0xa1:'Ł',0xa2:'Ø',0xa3:'Đ',0xa4:'Þ',0xa5:'Æ',0xa6:'Œ',0xa7:'ʹ',0xa8:'·',0xa9:'♭',0xaa:'®',0xab:'±',0xac:'Ơ',0xad:'Ư',0xae:'ʼ',0xb0:'ʻ',0xb1:'ł',0xb2:'ø',0xb3:'đ',0xb4:'þ',0xb5:'æ',0xb6:'œ',0xb7:'ʺ',0xb8:'ı',0xb9:'£',0xba:'ð',0xbc:'ơ',0xbd:'ư',0xc0:'°',0xc1:'ℓ',0xc2:'℗',0xc3:'©',0xc4:'♯',0xc5:'¿',0xc6:'¡',0xcf:'ß'};
const AN2 = {0xe0:'\u0309',0xe1:'\u0300',0xe2:'\u0301',0xe3:'\u0302',0xe4:'\u0303',0xe5:'\u0304',0xe6:'\u0306',0xe7:'\u0307',0xe8:'\u0308',0xe9:'\u030c',0xea:'\u030a',0xeb:'\u0361',0xed:'\u0315',0xee:'\u030b',0xef:'\u0310',0xf0:'\u0327',0xf1:'\u0328',0xf2:'\u0323',0xf3:'\u0324',0xf4:'\u0325',0xf5:'\u0333',0xf6:'\u0332',0xf7:'\u0326',0xf8:'\u031c',0xf9:'\u032e'};
function ansel(b) { let o = '', m = ''; for (const c of b) { if (AN2[c]) { m += AN2[c]; continue; } if (c === 0xec || c === 0xfa || c === 0xfb) continue; o += (c < 128 ? String.fromCharCode(c) : AN1[c] || '') + m; m = ''; } return o.normalize('NFC'); }
function decode(buf) {
  const b = new Uint8Array(buf), char = /\n\s*1\s+CHAR\s+(\S+)/.exec(String.fromCharCode(...b.slice(0, 4000)).replace(/\r/g, '\n'))?.[1].toUpperCase();
  if (b[0] === 0x30 && b[1] === 0) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0 && b[1] === 0x30) return new TextDecoder('utf-16be').decode(b);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch { if (char === 'ANSEL') return ansel(b); if (char === 'MACINTOSH') return new TextDecoder('macintosh').decode(b); return new TextDecoder('windows-1252').decode(b); }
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

/* A GEDCOM date becomes {y, y1, y2, exact, text, k}. exact is false for ABT, BEF, AFT, ranges and so on. Years can have
   three digits or be BC. French Republican and Hebrew dates are turned into the ordinary year they fall in. */
const FR = 'VEND BRUM FRIM NIVO PLUV VENT GERM FLOR PRAI MESS THER FRUC COMP'.split(' '), HB = 'TSH CSH KSL TVT SHV ADR ADS NSN IYR SVN TMZ AAV ELL'.split(' ');
function year(s, cal) {
  if (cal === 'F') { const m = /([A-Z]{4})\s+(\d{1,2})\b/i.exec(s) || /()\b(\d{1,2})\s*$/.exec(s); return m ? 1791 + +m[2] + (FR.indexOf(m[1].toUpperCase()) > 3 ? 1 : 0) : null; }
  if (cal === 'H') { const m = /\b(\d{4})\b/.exec(s); if (!m) return null; const i = HB.findIndex(x => s.toUpperCase().includes(x)); return +m[1] - (i >= 0 && i < 4 ? 3761 : 3760); }
  const m = /(?:^|\D)(\d{4})(?!\d)/.exec(s) || /(?:^|[^\d/])(\d{3})(?!\d)/.exec(s) || /(?:^|\D)(\d{1,2})\s*B\.?\s?C/i.exec(s); if (!m) return null;
  return /B\.?\s?C/i.test(s) ? -m[1] : +m[1];
}
function date(s) {
  if (!s) return null; let cal = /FRENCH/i.test(s) ? 'F' : /HEBREW/i.test(s) ? 'H' : '';
  s = s.replace(/@#D[^@]*@/g, '').replace(/\b(GREGORIAN|JULIAN|FRENCH_R|HEBREW)\b/gi, '').replace(/\s+/g, ' ').trim();
  const bare = s.replace(/\(.*?\)/g, '').trim(), phrase = !bare, t = bare || s.replace(/[()]/g, ''), ys = t.split(/\b(?:AND|TO)\b|\s[-–]\s|(?<=\d{4})[-–](?=\d{4})/i).map(x => year(x, cal)).filter(y => y != null && y <= NOW + 1);
  if (!ys.length) return null;
  const y = ys.length > 1 ? Math.round((ys[0] + ys[1]) / 2) : ys[0];
  const d = {y, y1: ys[0], y2: ys[1] ?? ys[0], exact: !phrase && ys.length === 1 && !/\b(ABT|ABOUT|BEF|BEFORE|AFT|AFTER|CAL|EST|BET|FROM|TO|CIRCA|CA)\b|[?~]/i.test(t), raw: t, cal};
  d.text = dateText(d); return d;
}
const EN = {ABT:'about',ABOUT:'about',CIRCA:'about',CA:'about',CAL:'about',EST:'about',BEF:'before',BEFORE:'before',AFT:'after',AFTER:'after',BET:'',BETWEEN:'',AND:'–',FROM:'',TO:'–',INT:''}, MON = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
function dateText(d, W = EN, lang = 'en') {
  const t = d.raw.replace(/\p{L}+/gu, w => { const u = w.toUpperCase(), i = MON.indexOf(u); if (i >= 0) return new Intl.DateTimeFormat(lang, {month: 'short', timeZone: 'UTC'}).format(new Date(Date.UTC(2000, i, 15))).replace(/\.$/, ''); return W[u] ?? EN[u] ?? w; }).replace(/\s+/g, ' ').trim();
  return d.cal ? `${t} (${d.y})` : t;
}
const EV = {BIRT:'Born',CHR:'Christened',BAPM:'Baptised',DEAT:'Died',BURI:'Buried',MARR:'Married',DIV:'Divorced',RESI:'Lived',OCCU:'Work',EMIG:'Emigrated',IMMI:'Immigrated',CENS:'Census',GRAD:'Graduated',CONF:'Confirmed',NATU:'Naturalised',RETI:'Retired',EVEN:'Event',ENGA:'Engaged',WILL:'Will',PROB:'Probate'};
function event(n) {
  const type = clean(kid(n, 'TYPE')?.v), adr = kid(n, 'ADDR');
  let label = EV[n.t]; if (n.t === 'EVEN') label = /^(marriage|avioliitto)$/i.test(type) ? 'Married' : type || 'Event';
  const place = [clean(kid(n, 'PLAC')?.v), ...(adr ? [clean(adr.v), ...['ADR1', 'ADR2', 'CITY', 'STAE', 'CTRY'].map(t => clean(kid(adr, t)?.v))] : [])].filter(x => x && !x.includes('@'))
    .filter((x, i, a) => !a.some((y, j) => j !== i && norm(y).includes(norm(x)) && (norm(y) !== norm(x) || j < i))).join(', ');
  const map = kid(kid(n, 'PLAC') || {k: []}, 'MAP'), num = v => { const m = /([NSEW])?\s*(-?[\d.]+)\s*([NSEW])?/i.exec(v || ''); return m ? (/[SW]/i.test(m[1] || m[3] || '') ? -1 : 1) * +m[2] : NaN; };
  const la = num(map && kid(map, 'LATI')?.v), lo = num(map && kid(map, 'LONG')?.v), coord = Math.abs(la) <= 90 && Math.abs(lo) <= 180 && (la || lo) ? [la, lo] : null;
  return {coord, type, tag: label === 'Married' ? 'MARR' : n.t, label, date: date(kid(n, 'DATE')?.v), place, text: n.v === 'Y' ? '' : clean(n.v), note: kids(n, 'NOTE').map(x => clean(x.v)).filter(x => x && x[0] !== '@').join('\n')};
}

function build(text) {
  const recs = parse(text), notes = {}, P = [], byId = {}, recOf = {};
  for (const r of recs) if (r.t === 'NOTE' && r.id) notes[r.id] = clean(r.v);
  for (const r of recs) if (r.t === 'INDI') {
    const n = kid(r, 'NAME'), raw = clean(n?.v), m = /^(.*?)\/(.*?)\/(.*)$/.exec(raw);
    const given = clean((n && kid(n, 'GIVN')?.v) || (m ? m[1] : raw)), sur = clean((n && kid(n, 'SURN')?.v) || (m ? m[2] : ''));
    const p = {i: P.length, id: r.id, given, sur, name: [given, sur].filter(Boolean).join(' ') || 'Name not in the file', married: clean(n && kid(n, '_MARNM')?.v),
      sex: kid(r, 'SEX')?.v[0] || '', events: r.k.filter(c => EV[c.t] && c.t !== 'MARR').map(event).concat(kids(r, 'MARR').map(event)), parents: [], spouses: [], children: [], fams: [], link: {},
      alias: [...kids(r, '_ALIAS').map(x => clean(x.v)), ...(kids(r, '_ALIAS').length ? [] : [...kids(r, 'NAME').slice(1).map(x => clean(x.v.replace(/\//g, ''))), ...kids(r, 'NAME').map(x => clean(kid(x, 'NICK')?.v))])].filter((x, i, a) => x && a.indexOf(x) === i),
      from: clean(kid(r, '_FROM')?.v), diff: kids(r, '_DIFF').map(x => clean(x.v)), notes: kids(r, 'NOTE').map(x => notes[x.v.trim()] ?? clean(x.v)).filter(Boolean), deadTag: !!(kid(r, 'DEAT') || kid(r, 'BURI'))};
    P.push(p); byId[r.id] = p; recOf[r.id] = r;
  }
  const F = [];
  const add = (a, b) => { if (!a.includes(b)) a.push(b); };
  for (const r of recs) if (r.t === 'FAM') {
    const sp = [...kids(r, 'HUSB'), ...kids(r, 'WIFE')].map(c => byId[c.v.trim()]).filter(Boolean), ch = kids(r, 'CHIL').map(c => byId[c.v.trim()]).filter(Boolean);
    const f = {sp, ch, events: r.k.filter(c => EV[c.t]).map(event)}; F.push(f);
    for (const c of kids(r, 'CHIL')) { const x = byId[c.v.trim()], how = [kid(c, '_FREL')?.v, kid(c, '_MREL')?.v, kid(c, 'PEDI')?.v, ...kids(recOf[c.v.trim()] || {k: []}, 'FAMC').filter(q => q.v.trim() === r.id).map(q => kid(q, 'PEDI')?.v)].find(v => v && !/^(birth|natural|biological)$/i.test(v.trim())); if (x && how) x.link[sp.map(q => q.id).join()] = /adopt/i.test(how) ? 'adopted' : /foster/i.test(how) ? 'foster' : /step/i.test(how) ? 'step' : 'other'; }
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
    p.blank = p.b == null; if (p.blank) p.b = mid;
    p.living = !p.deadTag && (p.b >= NOW - 100 || p.blank);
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
function blood(p, me, A) {              // steps up from me to the shared ancestor (u), then down to p (d)
  let best = null; const m = new Map([[p, 0]]), q = [p];
  for (let i = 0; i < q.length; i++) { const x = q[i], d = m.get(x), u = A.get(x); if (best && d >= best.u + best.d) break; if (u !== undefined && (!best || u + d < best.u + best.d)) best = {u, d, via: x}; for (const y of x.parents) if (!m.has(y)) { m.set(y, d + 1); q.push(y); } }
  if (!best) return null; const {u, d, via} = best;
  const shared = u === 1 && d === 1 ? p.parents.filter(x => me.parents.includes(x)).length : 2;
  let side = ''; if (u > 1) { const par = me.parents.find(x => { const s = new Set([x]), w = [x]; for (const y of w) { if (y === via) return true; for (const z of y.parents) if (!s.has(z)) { s.add(z); w.push(z); } } return false; }); side = par?.sex || ''; }
  return {u, d, sex: p.sex, side, half: shared < 2 && p.parents.length + me.parents.length > 3};
}
function relate(P, me) {
  const A = ancestors(me);
  // worked out only when somebody looks at the person: {u, d, ...}, {of, ...} for a partner, or null
  for (const p of P) { let v; delete p.kin; Object.defineProperty(p, 'kin', {configurable: true, get() { if (v === undefined) { v = blood(p, me, A); if (!v) for (const s of p.spouses) { const k = blood(s, me, A); if (k) { v = {of: k, sex: p.sex}; break; } } v ??= null; } return v; }}); }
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
  if (!names.length) {                  // nobody known further back: colour the lines going down instead
    let top = me; for (let i = 0; i < 20 && top.children.length === 1 && top.children[0].up; i++) top = top.children[0];
    top.children.filter(c => c.up).sort((a, b) => b.children.length - a.children.length).slice(0, 4).sort((a, b) => a.b - b.b).forEach((c, i) => { c.branch = i; names.push({c: i, p: c}); }); }
  for (const p of q) if (p.up && p.branch === 6) p.branch = p.up === me ? 4 : p.up.branch;
  return {anc: A, order: q, legend: names};
}
function pathBetween(p) { const r = []; for (let x = p; x; x = x.up) r.push(x); return r; }

function deepest(me) {                  // longest unbroken line of parents; ties go to the earliest known birth
  let best = [me];
  const go = (p, line) => { if (line.length > best.length || (line.length === best.length && p.b < best[best.length - 1].b)) best = line.slice(); for (const x of p.parents) if (!line.includes(x)) { line.push(x); go(x, line); line.pop(); } };
  go(me, [me]); return best;
}

/* ---------- what the file says: [key, values, person] so that it can be worded in any language ---------- */
const km = (a, b) => { const r = Math.PI / 180, s = Math.sin((b.la - a.la) * r / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin((b.lo - a.lo) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))); };
function facts(P, me) {
  const F = [], full = P.filter(p => p.age != null), top = (a, f) => a.reduce((x, y) => x === null || f(y) > f(x) ? y : x, null);
  const e = top(P.filter(p => p.birth), p => -p.birth.y); if (e) F.push(['f_first', {d: e.birth}, e]);
  const o = top(full, p => p.age); if (o) F.push(['f_long', {n: o.age}, o]);
  const c = top(P, p => p.children.length); if (c?.children.length) F.push(['f_kids', {n: c.children.length}, c]);
  const d = deepest(me); if (d.length > 1) F.push(['f_deep', {n: d.length - 1}, d[d.length - 1]]);
  let far = null; for (const p of P) for (let i = 1; i < (p.stays || []).length; i++) { const a = p.stays[i - 1].h, b = p.stays[i].h; if (a.how === 'country' || b.how === 'country') continue; const q = km(a, b); if (q > 60 && (!far || q > far.q)) far = {q, a, b, p}; }
  if (far) F.push(['f_far', {n: Math.round(far.q / 10) * 10, a: far.a.name, b: far.b.name}, far.p]);
  const nm = new Map(); for (const p of P) { const g = p.given.split(/[ ,]/)[0]; if (g.length > 1) nm.set(g, (nm.get(g) || 0) + 1); }
  F.push(['f_names', {t: [...nm].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => `${x[0]} (${x[1]})`).join(', ')}]);
  const lo = e ? Math.floor(e.birth.y / 100) * 100 : 1500; for (let y = lo; y < NOW; y += 100) { const a = full.filter(p => p.birth.y >= y && p.birth.y < y + 100 && p.age >= 15).map(p => p.age).sort((a, b) => a - b); if (a.length >= 8) F.push(['f_age', {y, n: a[a.length >> 1], m: a.length}]); }
  return F;
}
function checks(P) {
  const C = [], y = d => d && d.exact ? d.y : null, add = (p, k, v = {}) => C.push([k, v, p]);
  for (const p of P) {
    const b = y(p.birth), d = y(p.death);
    if (b && d && d < b) add(p, 'c_before', {b, d});
    if (p.age > 104) add(p, 'c_old', {n: p.age});
    for (const q of p.parents) { if (Object.keys(p.link).some(k => k.split(',').includes(q.id))) continue; const pb = y(q.birth), pd = y(q.death);
      if (b && pb) { const n = b - pb; if (n < 15 || n > (q.sex === 'F' ? 50 : 75)) add(p, 'c_age', {q, n}); }
      if (b && pd && b > pd + (q.sex === 'F' ? 0 : 1)) { const alt = q.events.find(e => e.tag === 'DEAT' && e.date && e.date.y >= b); add(p, alt ? 'c_after_ok' : 'c_after', {b, q, d: pd, alt: alt?.date.y}); } }
    if (p.parents.length > 2 && !Object.keys(p.link).length) add(p, 'c_parents', {n: p.parents.length});
    for (const f of p.fams) for (const e of f.events) if (e.tag === 'MARR' && e.date?.exact && b && e.date.y - b < 15) add(p, 'c_married', {n: e.date.y - b});
  }
  for (const p of P) for (const d of p.diff) add(p, 'c_text', {t: d});
  const seen = {}; for (const p of P) if (p.birth && p.sur) { const k = norm(p.name) + p.birth.y + '|' + p.parents.map(x => x.i).sort(); if (seen[k]) add(p, 'c_twice'); seen[k] = 1; }
  return C;
}

/* ---------- layouts: x and z for "roots", x for "loom" ---------- */
function layout(P, order) {
  const lone = P.filter(p => p.depth < 0);
  for (let i = order.length - 1; i >= 0; i--) { const p = order[i]; p.w = Math.max(1, p.sub.reduce((s, x) => s + x.w, 0)); }
  const R = 10 * Math.max(1, Math.sqrt(P.length / 900)); let maxR = 0;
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
root.Family = {NOW, decode, parse, build, relate, pathBetween, deepest, facts, checks, layout, norm, date, dateText, clean, km};
if (typeof module !== 'undefined') module.exports = root.Family;
})(typeof window !== 'undefined' ? window : globalThis);
