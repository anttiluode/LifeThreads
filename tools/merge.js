// node tools/merge.js merged.ged first.ged second.ged ...     The first file's names are kept as the main ones.
const fs = require('fs'), path = require('path'), F = require('../js/family.js'), {merge} = require('../js/merge.js');
const [out, ...files] = process.argv.slice(2); if (files.length < 2) { console.log('usage: node tools/merge.js merged.ged first.ged second.ged ...'); process.exit(1); }
const {text, report: r} = merge(files.map(f => ({name: path.basename(f), text: F.decode(fs.readFileSync(f))})));
fs.writeFileSync(out, text); const sec = (h, a) => a.length ? `\n${h} (${a.length})\n` + a.map(x => '  - ' + x).join('\n') + '\n' : '';
const t = `${r.files.join('\n')}\nTogether: ${r.people} different people, ${r.joined} of them found in more than one service.\n` + sec('Home person does not match, check that these files belong together', r.differentHome) + sec('The files disagree about a parent. Both are kept', r.apart) + sec('The files disagree about a date. Both are shown', r.diff) + sec('Entered twice in the same file, now one person', r.twice);
fs.writeFileSync(out.replace(/\.ged$/i, '') + ' report.txt', '\ufeff' + t); console.log(t);
