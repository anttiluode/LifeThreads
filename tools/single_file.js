/* One page with the viewer and one family in it, opens with a double-click.
   node tools/single_file.js family.ged "Our family.html"
   node tools/single_file.js family.ged "To share.html" --hide-living
   Options: --places places.json   {"Pyhäjärvi": [60.53, 24.21, "FI"]}     --lang fi */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), F = globalThis.Family = require('../js/family.js'), Places = require('../js/places.js'), Share = require('../js/share.js'), Relief = require('../js/relief.js');
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i < 0 ? null : a.splice(i, 2)[1]; }, pl = opt('--places'), lang = opt('--lang'), hide = a.includes('--hide-living'), [ged, out] = a.filter(x => !x.startsWith('--'));
if (!out) { console.log('usage: node tools/single_file.js family.ged page.html [--hide-living] [--places places.json] [--lang fi]'); process.exit(1); }
(async () => {
  const text = F.decode(fs.readFileSync(ged)), {P} = F.build(text); await Places.prepare(P); const g = Places.resolve(P, pl && JSON.parse(fs.readFileSync(pl, 'utf8'))), used = Object.fromEntries(g.res);
  const page = await Share.page(async f => fs.readFileSync(path.join(R, f), 'utf8'), text, used, hide, P[0]?.id, lang, (m => Relief.squares(m.la, m.lo))(Places.middle(g.spots))); fs.writeFileSync(out, page);
  console.log(`Wrote ${out} (${(page.length / 1e6).toFixed(1)} MB), ${P.length} people` + (hide ? `, ${P.filter(p => p.living).length} possibly living people hidden` : ', INCLUDING living people'));
})();
