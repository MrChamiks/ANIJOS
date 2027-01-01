const test = require('node:test'), assert = require('node:assert'), S = require('../app/jeux/sudoku/moteur.js');
test('chaque grille a une seule solution et la bonne difficulté', () => {
  const pire = {}; for (const n of ['facile', 'moyen', 'difficile', 'expert']) for (let k = 0; k < 12; k++) {
    const t = Date.now(), r = S.fabriquer(n); pire[n] = Math.max(pire[n] || 0, Date.now() - t); const s = []; assert.equal(S.solutions(r.grille, 2, s), 1); assert.deepEqual(s, r.solution); for (const U of S.UNITES) assert.equal(new Set(U.map(i => r.solution[i])).size, 9);
    const N = S.NIVEAUX[n]; assert.ok(r.niveau >= N.de && r.niveau <= N.a, `${n} : niveau ${r.niveau}`); for (let i = 0; i < 81; i++) assert.equal(!r.grille[i], !r.grille[80 - i], 'grille symétrique');
  } console.log('temps le plus long (ms)', JSON.stringify(pire));
});
test('les conseils ne se trompent jamais', () => {
  for (let k = 0; k < 12; k++) { const { grille, solution } = S.fabriquer(k % 2 ? 'expert' : 'difficile'), g = grille.slice(), c = S.candidats(g); for (let e; (e = S.etape(g, c));) { assert.ok(e.texte); if (e.pose) { const [i, v] = e.pose; assert.equal(v, solution[i]); g[i] = v; c[i] = 0; for (const j of S.VOISINS[i]) c[j] &= ~(1 << (v - 1)); } else for (const [i, b] of e.retire) { assert.ok(!(b >> (solution[i] - 1) & 1), 'un bon chiffre a été enlevé : ' + e.texte); c[i] &= ~b; } } assert.deepEqual(g, solution); }
});
test('une grille impossible ou ouverte est refusée', () => { const V = Array(81).fill(0); assert.equal(S.solutions(V, 2), 2); V[0] = V[1] = 5; assert.equal(S.solutions(V, 2), 0); });
