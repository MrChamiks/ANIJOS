// Prépare la carte de France (départements), les villes et la silhouette du couvercle.
const fs = require('fs'), path = require('path'); const R = path.join(__dirname, '..'), lis = f => JSON.parse(fs.readFileSync(path.join(R, 'sources', f), 'utf8'));
const COS = Math.cos(46.5 * Math.PI / 180), K = 97, X = lon => (lon + 5.35) * COS * K, Y = lat => (51.3 - lat) * K;
const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
const chemin = (g, n, tol = 0, mini = 0) => polys(g).map(p => p.map(a => { let q = a.map(([l, b]) => [X(l), Y(b)]); if (tol) q = dp(q, tol); if (mini && aire(q) < mini) return ''; let s = '', d = ''; for (const [x, y] of q) { const t = x.toFixed(n) + ' ' + y.toFixed(n); if (t !== d) s += (s ? 'L' : 'M') + t; d = t; } return s + 'Z'; }).join('')).join('');
const aire = q => Math.abs(q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0) / 2);
function dp(p, t) { if (p.length < 3) return p; const [a, b] = [p[0], p[p.length - 1]]; let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const d = L ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]); if (d > m) { m = d; k = i; } } return m > t ? [...dp(p.slice(0, k + 1), t).slice(0, -1), ...dp(p.slice(k), t)] : [a, b]; }
const deps = lis('departements.geojson').features.map(f => ({ code: f.properties.code, nom: f.properties.nom, d: chemin(f.geometry, 1) })).sort((a, b) => a.code < b.code ? -1 : 1);
const regs = lis('regions.geojson').features.map(f => chemin(f.geometry, 1, 1.2));
const metro = c => !/^9[78]/.test(c.codeDepartement || '97');
const villes = lis('communes.json').filter(c => metro(c) && c.centre && c.population).sort((a, b) => b.population - a.population).slice(0, 420).map(c => [c.nom, +c.centre.coordinates[0].toFixed(4), +c.centre.coordinates[1].toFixed(4), c.population, c.codeDepartement]);
// Petites communes, tirées dans chaque département : servent à chercher des rues dans toute la France.
const tous = lis('communes.json').filter(c => metro(c) && c.centre && c.population > 1500); let g = 12345; const alea = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648;
const pardep = {}; for (const c of tous) (pardep[c.codeDepartement] ||= []).push(c);
const bourgs = Object.values(pardep).flatMap(l => l.sort(() => alea() - .5).slice(0, 12).map(c => [c.nom, +c.centre.coordinates[0].toFixed(4), +c.centre.coordinates[1].toFixed(4), c.population, c.codeDepartement]));
fs.writeFileSync(path.join(R, 'app/jeux/france/carte.js'), `// Produit par outils/carte.cjs. Contours : IGN et france-geojson (Licence Ouverte). Communes : geo.api.gouv.fr (Licence Ouverte).\nconst CARTE=${JSON.stringify({ cos: COS, k: K, lon0: -5.35, lat0: 51.3, deps, regs, villes, bourgs })};\n`);
const sil = lis('regions.geojson').features.map(f => chemin(f.geometry, 0, 4, 120)).join('');
fs.writeFileSync(path.join(R, 'app/commun/silhouette.js'), `// Silhouette de la France (produite par outils/carte.cjs).\nwindow.SILHOUETTE=${JSON.stringify(sil)};\n`);
console.log(deps.length, 'départements', villes.length, 'villes', bourgs.length, 'bourgs', fs.statSync(path.join(R, 'app/jeux/france/carte.js')).size >> 10, 'Ko, silhouette', sil.length >> 10, 'Ko'); console.log(villes.slice(0, 5), villes[419]);
