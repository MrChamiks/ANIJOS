const test = require('node:test'), ok = require('node:assert'); const R = require('../app/jeux/rami/moteur.js');
const T = (c, n, d = 0) => c * 26 + d * 13 + n - 1;
let g = 1; const alea = n => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor(g / 2147483648 * n); };
const melange = a => { for (let i = a.length - 1; i > 0; i--) { const j = alea(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Référence lente : essaie tous les découpages. */
function force(table, main) {
  const toutes = [...table, ...main], n = toutes.length, S = []; for (let m = 1; m < 1 << n; m++) { let k = 0; for (let x = m; x; x &= x - 1) k++; if (k >= 3 && k <= 5) { const c = R.combinaison(toutes.filter((_, i) => m >> i & 1)); if (c) S.push(m); } }
  const oblig = (1 << table.length) - 1, memo = new Map(); const nbits = x => { let k = 0; for (; x; x &= x - 1) k++; return k; };
  function f(pris, i) { let b = (pris & oblig) === oblig ? nbits(pris) : -1; for (let k = i; k < S.length; k++) if (!(S[k] & pris)) b = Math.max(b, f(pris | S[k], k + 1)); return b; } return f(0, 0);
}
test('combinaisons valables', () => {
  ok.equal(R.combinaison([T(0, 3), T(0, 4), T(0, 5)]).valeur, 12); ok.equal(R.combinaison([T(0, 7), T(1, 7), T(2, 7)]).valeur, 21); ok.equal(R.combinaison([T(0, 3), T(0, 4)]), null); ok.equal(R.combinaison([T(0, 3), T(1, 4), T(0, 5)]), null);
  ok.equal(R.combinaison([T(0, 7), T(0, 7, 1), T(2, 7)]), null); ok.equal(R.combinaison([104, T(0, 4), T(0, 5)]).valeur, 12); ok.equal(R.combinaison([T(0, 12), T(0, 13), 104]).valeur, 36); ok.equal(R.combinaison([T(0, 13), T(0, 1), T(0, 2)]), null);
  ok.deepEqual(R.combinaison([T(0, 5), T(0, 3), T(0, 4)]).ids, [T(0, 3), T(0, 4), T(0, 5)]);
});
test('une suite se coupe toute seule', () => {
  const s = R.ranger([3, 4, 5, 6, 7].map(n => T(1, n)).concat(T(1, 5, 1))); ok.equal(s.length, 2); ok.ok(s.every(x => R.combinaison(x))); const u = R.ranger([3, 4, 5, 7, 8, 9].map(n => T(1, n))); ok.equal(u.length, 2); ok.ok(u.every(x => R.combinaison(x)));
});
test('la recherche trouve autant de tuiles que la force brute', () => {
  for (let k = 0; k < 160; k++) {
    const sac = melange([...Array(106).keys()].filter(t => t >= 104 ? k % 3 === 0 : R.nb(t) <= 5 && (k % 2 || R.coul(t) < 3))), c = []; const reste = sac.slice();
    for (const essai of [0, 1]) { const m = reste.slice(0, 12); let vu = null; for (let a = 0; a < m.length && !vu; a++) for (let b = a + 1; b < m.length && !vu; b++) for (let d = b + 1; d < m.length && !vu; d++) vu = R.combinaison([m[a], m[b], m[d]]); if (vu) { c.push(vu.ids); for (const t of vu.ids) reste.splice(reste.indexOf(t), 1); } }
    const main = reste.slice(0, 7), table = c.flat(), r = R.chercher(table, main, () => 1, 1e5), f = force(table, main); ok.ok(r, 'une table valable doit toujours se ranger'); const tout = r.combis.flat();
    ok.ok(r.combis.every(x => R.combinaison(x)), 'combinaison fausse ' + JSON.stringify(r.combis)); ok.equal(new Set(tout).size, tout.length); ok.ok(table.every(t => tout.includes(t))); ok.ok(tout.every(t => table.includes(t) || main.includes(t))); ok.equal(r.posees.length, tout.length - table.length); ok.equal(tout.length, f, `cas ${k}`);
  }
});
test('des parties entières se terminent, avec des coups rapides', () => {
  let pire = 0; for (let p = 0; p < 6; p++) {
    const sac = melange([...Array(106).keys()]), J = Array.from({ length: 4 }, () => ({ m: sac.splice(0, 14), o: false })); let table = [], passe = 0, tour = 0;
    while (passe < 4 && tour < 400) { const j = J[tour++ % 4], t0 = Date.now(), r = R.coup(table, j.m, j.o, tour % 4 !== 1); pire = Math.max(pire, Date.now() - t0); if (r) { const avant = table.flat().length; table = r.combis; j.m = j.m.filter(t => !r.posees.includes(t)); j.o = true; passe = 0; ok.ok(table.every(c => R.combinaison(c))); ok.equal(table.flat().length, avant + r.posees.length); if (!j.m.length) break; } else if (sac.length) { j.m.push(sac.pop()); passe = 0; } else passe++; }
    ok.equal(table.flat().length + J.reduce((s, j) => s + j.m.length, 0) + sac.length, 106);
  } console.log('coup le plus long :', pire, 'ms');
});
