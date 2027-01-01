// Écrit le texte des nouveautés d'une version : node outils/notes.cjs 1.0.0
const fs = require('fs'), path = require('path'); const notes = v => { const t = fs.readFileSync(path.join(__dirname, '../NOUVEAUTES.md'), 'utf8').replace(/\r/g, ''); const b = t.split(/^## /m).find(x => x.split('\n')[0].trim() === v); return b ? b.split('\n').slice(1).join('\n').trim() : ''; };
module.exports = notes; if (require.main === module) { const n = notes(process.argv[2]); if (!n) { console.error(`NOUVEAUTES.md ne dit rien sur la version ${process.argv[2]}`); process.exit(1); } console.log(n); }
