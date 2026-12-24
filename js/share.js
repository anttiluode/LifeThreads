/* Makes one HTML page that holds the viewer and one family. Used by the page itself and by tools/single_file.js. */
(function (root) {
'use strict';
const F = root.Family || require('./family.js');
const NEVER = /^(EMAIL|EMAI|PHON|WWW|FAX|OBJE|_UID|_UPD|FILE|_PROJECT_GUID|_EXPORTED_FROM_SITE_ID)$/;
/* contact details and photo links always go; with hide, everything about people who may be alive goes too */
function clean(text, hide) {
  const alive = new Set(); if (hide) for (const p of F.build(text).P) if (p.living) alive.add(p.id);
  const recs = []; for (const l of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) { if (/^\s*0\s/.test(l) || !recs.length) recs.push([]); recs[recs.length - 1].push(l); }
  const out = []; for (const r of recs) { const m = /^\s*0\s+(?:(@[^@]+@)\s+)?(\w+)/.exec(r[0]) || [], id = m[1], tag = m[2]; if (/^SUB[MN]$/.test(tag)) continue;
    let keep = [], skip = null; for (const l of r) { const q = /^\s*(\d+)\s+(?:@[^@]+@\s+)?(\w+)/.exec(l); if (q) { const lv = +q[1]; if (skip !== null && lv > skip) continue; skip = NEVER.test(q[2]) ? lv : null; } if (skip === null) keep.push(l); }
    if (hide) { if (alive.has(id)) keep = [r[0], '1 NAME Living person', ...keep.filter(l => /^\s*1 (SEX|FAMS|FAMC) /.test(l))];
      else if (tag === 'FAM' && r.some(l => { const q = /^\s*1 (?:HUSB|WIFE) (@[^@]+@)/.exec(l); return q && alive.has(q[1]); })) keep = keep.filter(l => /^\s*(0 |1 (HUSB|WIFE|CHIL) )/.test(l));
      else if (/^(NOTE|SOUR|REPO|OBJE|_APART)$/.test(tag)) continue; }
    if (tag === 'HEAD') keep = keep.filter(l => /^\s*0 |^\s*1 CHAR|^\s*1 SOUR/.test(l));
    out.push(...keep.map(l => l.replace(/[\w.+-]+@@?[\w-]+(\.[\w-]+)+/g, ''))); }
  return {text: out.join('\n'), hidden: alive.size};
}
async function page(get, text, places, hide, rootId, lang, squares) {
  const tag = s => '<' + 'script>' + s + '</' + 'script>', c = clean(text, hide), js = s => s.replace(/<\/(?=script)/gi, '<\\/'), json = v => JSON.stringify(v).replace(/<\//g, '<\\/').replace(/<(?=!)/g, '\\u003c'); const still = {};
  for (const p of F.build(c.text).P) for (const e of [...p.events, ...p.fams.flatMap(f => f.events)]) if (places[e.place]) still[e.place] = places[e.place];
  let h = await get('index.html'); const css = await get('style.css'); h = h.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>');
  const data = `window.MY_GED=${json(c.text)};window.MY_RESOLVED=${json(still)};window.MY_ROOT=${json(rootId)};window.MY_LANG=${json(lang || 'en')};`;
  for (const m of [...h.matchAll(/<(?:script) src="([^"]+)"><\/script>/g)]) { const code = await get(m[1]); h = h.replace(m[0], () => (m[1].endsWith('app.js') ? tag(data) + '\n' : '') + tag(js(code))); }
  for (const n of ['world', ...squares || []]) try { const d = await get('data/relief/' + n + '.js'); h = h.replace(tag(data), () => tag(data) + '\n' + tag(d)); } catch { /* a square that is all sea has no file */ }
  return h;
}
root.Share = {clean, page}; if (typeof module !== 'undefined') module.exports = root.Share;
})(typeof window !== 'undefined' ? window : globalThis);
