'use strict';
/* Sudoku : fabrique des grilles à solution unique et mesure leur difficulté en les résolvant comme une personne.
   Une grille est un tableau de 81 nombres (0 = vide). Les candidats d'une case sont des bits : 1 << (chiffre - 1). */
(() => {
  const LIG = i => Math.floor(i / 9), COL = i => i % 9, CAR = i => Math.floor(i / 27) * 3 + Math.floor(i % 9 / 3);
  const UNITES = []; for (let u = 0; u < 9; u++) UNITES.push(Array.from({ length: 9 }, (_, k) => u * 9 + k)); for (let u = 0; u < 9; u++) UNITES.push(Array.from({ length: 9 }, (_, k) => k * 9 + u)); for (let u = 0; u < 9; u++) UNITES.push(Array.from({ length: 9 }, (_, k) => Math.floor(u / 3) * 27 + u % 3 * 3 + Math.floor(k / 3) * 9 + k % 3));
  const VOISINS = Array.from({ length: 81 }, (_, i) => [...new Set(UNITES.filter(U => U.includes(i)).flat())].filter(j => j !== i)), nb = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; }, chiffre = m => 32 - Math.clz32(m), liste = m => { const L = []; for (let v = 1; v < 10; v++) if (m >> (v - 1) & 1) L.push(v); return L; };
  const nomUnite = u => u < 9 ? `la ligne ${u + 1}` : u < 18 ? `la colonne ${u - 8}` : 'ce carré', melange = T => { for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; } return T; };

  /** Compte les solutions, sans dépasser max. sortie reçoit la dernière trouvée. */
  function solutions(G, max = 2, sortie, hasard) {
    const L = new Uint16Array(9), C = new Uint16Array(9), K = new Uint16Array(9), g = G.slice(), vides = []; for (let i = 0; i < 81; i++) { if (!g[i]) { vides.push(i); continue; } const b = 1 << (g[i] - 1); if ((L[LIG(i)] | C[COL(i)] | K[CAR(i)]) & b) return 0; L[LIG(i)] |= b; C[COL(i)] |= b; K[CAR(i)] |= b; } let n = 0;
    (function cherche(d) {
      if (d === vides.length) { n++; if (sortie) for (let i = 0; i < 81; i++) sortie[i] = g[i]; return; } let m = 10, q = d, cm = 0; for (let k = d; k < vides.length; k++) { const i = vides[k], c = 511 & ~(L[LIG(i)] | C[COL(i)] | K[CAR(i)]), t = nb(c); if (t < m) { m = t; q = k; cm = c; if (t < 2) break; } } if (!m) return;
      const i = vides[q]; vides[q] = vides[d]; vides[d] = i; let V = liste(cm); if (hasard) V = melange(V); for (const v of V) { const b = 1 << (v - 1); g[i] = v; L[LIG(i)] |= b; C[COL(i)] |= b; K[CAR(i)] |= b; cherche(d + 1); L[LIG(i)] &= ~b; C[COL(i)] &= ~b; K[CAR(i)] &= ~b; if (n >= max) break; } g[i] = 0; vides[d] = vides[q]; vides[q] = i;
    })(0); return n;
  }

  const candidats = G => { const c = new Uint16Array(81); for (let i = 0; i < 81; i++) if (!G[i]) { let m = 511; for (const j of VOISINS[i]) if (G[j]) m &= ~(1 << (G[j] - 1)); c[i] = m; } return c; };
  const combis = (A, k) => k === 0 ? [[]] : A.flatMap((a, i) => combis(A.slice(i + 1), k - 1).map(r => [a, ...r]));
  /** La déduction la plus simple possible : { niveau, pose:[case, chiffre] } ou { niveau, retire:[[case, bits]] }, avec son explication. */
  function etape(G, c) {
    for (let u = 26; u >= 0; u--) for (let v = 1; v < 10; v++) { const b = 1 << (v - 1); if (UNITES[u].some(i => G[i] === v)) continue; const P = UNITES[u].filter(i => c[i] & b); if (P.length === 1) return { niveau: u > 17 ? 1 : 1.5, pose: [P[0], v], zone: UNITES[u], texte: `Dans ${nomUnite(u)}, le ${v} n’a plus qu’une place possible.` }; }
    for (let i = 0; i < 81; i++) if (!G[i] && nb(c[i]) === 1) return { niveau: 2, pose: [i, chiffre(c[i])], zone: [i], texte: `Dans cette case, seul le ${chiffre(c[i])} est encore possible.` };
    const ote = (niveau, R, zone, texte) => { const retire = R.filter(([i, b]) => c[i] & b); return retire.length ? { niveau, retire, zone, texte } : null; }; let e;
    for (let u = 0; u < 27; u++) for (let v = 1; v < 10; v++) { const b = 1 << (v - 1), P = UNITES[u].filter(i => c[i] & b); if (P.length < 2 || P.length > 3) continue; for (let w = 0; w < 27; w++) if (w !== u && (u > 17) !== (w > 17) && P.every(i => UNITES[w].includes(i))) if ((e = ote(3, UNITES[w].filter(i => !P.includes(i)).map(i => [i, b]), P, `Dans ${nomUnite(u)}, le ${v} est forcément dans une de ces cases. On peut l’enlever du reste de ${w > 17 ? 'leur carré' : nomUnite(w)}.`))) return e; }
    for (const k of [2, 3]) {
      for (const U of UNITES) { const V = U.filter(i => c[i] && nb(c[i]) <= k); for (const S of combis(V, k)) { const m = S.reduce((a, i) => a | c[i], 0); if (nb(m) === k && (e = ote(k === 2 ? 3.5 : 5, U.filter(i => !S.includes(i)).map(i => [i, m]), S, `Ces ${k === 2 ? 'deux' : 'trois'} cases se partagent ${liste(m).join(k === 2 ? ' et ' : ', ')}. On peut les enlever des cases voisines.`))) return e; } }
      for (const U of UNITES) { const V = []; for (let v = 1; v < 10; v++) { const n = U.filter(i => c[i] >> (v - 1) & 1).length; if (n && n <= k) V.push(v); } for (const S of combis(V, k)) { const m = S.reduce((a, v) => a | 1 << (v - 1), 0), P = U.filter(i => c[i] & m); if (P.length === k && (e = ote(k === 2 ? 4 : 5.5, P.map(i => [i, c[i] & ~m]), P, `${S.join(k === 2 ? ' et ' : ', ')} ne vont que dans ces ${k === 2 ? 'deux' : 'trois'} cases : aucun autre chiffre n’y a sa place.`))) return e; } }
    }
    for (const [d, a] of [[0, 9], [9, 0]]) for (let v = 1; v < 10; v++) { const b = 1 << (v - 1), R = []; for (let u = d; u < d + 9; u++) { const P = UNITES[u].filter(i => c[i] & b); if (P.length === 2) R.push([u, P.map(i => d ? LIG(i) : COL(i)), P]); } for (const [x, y] of combis(R, 2)) if (x[1].join() === y[1].join() && (e = ote(6, x[1].flatMap(k => UNITES[a + k].filter(i => !x[2].includes(i) && !y[2].includes(i)).map(i => [i, b])), [...x[2], ...y[2]], `Le ${v} forme un rectangle avec ces quatre cases. On peut l’enlever ailleurs sur leurs ${d ? 'lignes' : 'colonnes'}.`))) return e; }
    for (let i = 0; i < 81; i++) if (nb(c[i]) === 2) { const V = VOISINS[i].filter(j => nb(c[j]) === 2 && nb(c[j] & c[i]) === 1); for (const [p, q] of combis(V, 2)) { const z = c[p] & c[q] & ~c[i]; if (nb(z) === 1 && nb(c[p] | c[q] | c[i]) === 3 && (c[p] & c[i]) !== (c[q] & c[i]) && (e = ote(6.5, VOISINS[p].filter(j => j !== i && VOISINS[q].includes(j)).map(j => [j, z]), [i, p, q], `Quoi qu’il arrive dans la case centrale, une des deux autres sera un ${chiffre(z)}.`))) return e; } }
    return null;
  }
  /** Résout par la logique seule. Rend le niveau le plus haut utilisé (99 si la logique ne suffit pas) et le travail total. */
  function mesurer(G) {
    const g = G.slice(), c = candidats(g); let niveau = 0, dur = 0, vides = g.filter(v => !v).length; while (vides) { const e = etape(g, c); if (!e) return { niveau: 99, dur }; niveau = Math.max(niveau, e.niveau); if (e.niveau >= 3) dur++; if (e.pose) { const [i, v] = e.pose; g[i] = v; c[i] = 0; for (const j of VOISINS[i]) c[j] &= ~(1 << (v - 1)); vides--; } else for (const [i, b] of e.retire) c[i] &= ~b; } return { niveau, dur };
  }
  const NIVEAUX = { facile: { dons: [40, 44], de: 1, a: 1.5 }, moyen: { dons: [32, 35], de: 1, a: 2 }, difficile: { dons: [26, 30], de: 3, a: 4 }, expert: { dons: [22, 28], de: 5, a: 6.5 } };
  /** Une grille neuve : { grille, solution, niveau }. */
  function fabriquer(nom, limite = 4000) {
    const N = NIVEAUX[nom], t0 = Date.now(); let secours = null;
    while (true) {
      const S = Array(81).fill(0); solutions(S, 1, S, true); const G = S.slice(), but = N.dons[0] + Math.floor(Math.random() * (N.dons[1] - N.dons[0] + 1)); let n = 81;
      for (const i of melange(Array.from({ length: 41 }, (_, k) => k))) { if (n <= but) break; const P = i === 40 ? [40] : [i, 80 - i], a = P.map(k => G[k]); for (const k of P) G[k] = 0; if (solutions(G, 2) !== 1) P.forEach((k, q) => { G[k] = a[q]; }); else n -= P.length; }
      const m = mesurer(G), r = { grille: G, solution: S, niveau: m.niveau }; if (n <= N.dons[1] && m.niveau >= N.de && m.niveau <= N.a) return r; const e = m.niveau > N.a ? m.niveau - N.a + 1 : N.de - m.niveau; if (m.niveau < 99 && (!secours || e < secours.e)) secours = { e, r }; if (Date.now() - t0 > limite && secours) return secours.r;
    }
  }
  const api = { UNITES, VOISINS, LIG, COL, CAR, NIVEAUX, candidats, etape, mesurer, solutions, fabriquer, nb, liste };
  if (typeof module !== 'undefined') module.exports = api; else window.Sudoku = api;
})();
