'use strict';
/* Grilles de mots croisés : on remplit case par case, de gauche à droite et de haut en bas, en suivant deux arbres
   de mots à la fois (la ligne et la colonne). Une case noire ne se pose que si les mots en cours sont finis. */
(() => {
  /** Arbre des mots : enfants, mot fini, longueurs restantes possibles, nombre de mots dessous. */
  class Arbre {
    constructor(mots) { const n = mots.reduce((s, m) => s + m.length, 1) + 1; this.E = new Int32Array(n * 26); this.fin = new Int32Array(n).fill(-1); this.reste = new Int32Array(n); this.poids = new Float32Array(n); let N = 1; mots.forEach((m, i) => { let p = 0; for (const c of m) { const k = p * 26 + c.charCodeAt(0) - 65; if (!this.E[k]) this.E[k] = N++; p = this.E[k]; } this.fin[p] = i; }); this.N = N; for (let p = N - 1; p >= 0; p--) { let r = this.fin[p] >= 0 ? 1 : 0, w = r; for (let c = 0; c < 26; c++) { const e = this.E[p * 26 + c]; if (e) { r |= this.reste[e] << 1; w += this.poids[e]; } } this.reste[p] = r; this.poids[p] = w; } this.mots = mots; }
  }
  /** Une tentative. Rend le tableau des cases (lettre ou '#') ou null. */
  function essai(A, l, h, r, { noires = .2, seules = .12, budget = 9000 } = {}) {
    const T = Array(l * h).fill(''), { E, fin, reste, poids } = A, col = Array(l * h), lig = Array(l * h), lc = new Uint8Array(l * h), ll = new Uint8Array(l * h), pris = new Set(), maxN = Math.round(l * h * noires), maxS = Math.round(l * h * seules); let pas = 0;
    const finit = (n, L) => L === 0 || L === 1 || (fin[n] >= 0 && !pris.has(fin[n]));
    /** n, L : mot en cours sur la ligne ; les colonnes se lisent dans la case du dessus. */
    const suite = (i, nb, ns) => {
      if (i === l * h) return true; if (++pas > budget) return false; const x = i % l, y = (i - x) / l, g = x ? i - 1 : -1, u = y ? i - l : -1, n = g < 0 || T[g] === '#' ? 0 : lig[g], L = g < 0 || T[g] === '#' ? 0 : ll[g], m = u < 0 || T[u] === '#' ? 0 : col[u], M = u < 0 || T[u] === '#' ? 0 : lc[u], O = [], rl = (1 << (l - x)) - 1, rc = (1 << (h - y)) - 1;
      if (nb < maxN && (g < 0 || T[g] !== '#') && (u < 0 || T[u] !== '#') && finit(n, L) && finit(m, M)) { const s = (L === 1) + (M === 1); if (ns + s <= maxS && !(L === 1 && ll[g] === 1 && lc[g] === 1 && y === h - 1) && (L !== 1 || M !== 1)) O.push([-1, (L > 3 || M > 3 ? 4.5 : L > 2 || M > 2 ? 2.5 : 1) - s * 3 - (nb / (i + 6)) * 14 + r() * 3]); }
      for (let c = 0; c < 26; c++) { const a = E[n * 26 + c], d = E[m * 26 + c]; if (!a || !d || !(reste[a] & rl || L === 0) || !(reste[d] & rc || M === 0)) continue; O.push([c, Math.min(5, Math.log(poids[a])) * .55 + Math.min(5, Math.log(poids[d])) * .9 + r() * 1.6]); }
      O.sort((a, b) => b[1] - a[1]); if (O.length > 7) O.length = 7;
      for (const [c] of O) {
        if (c < 0) { const F = []; if (L > 1) F.push(fin[n]); if (M > 1) { if (F[0] === fin[m]) continue; F.push(fin[m]); } F.forEach(f => pris.add(f)); T[i] = '#'; if (suite(i + 1, nb + 1, ns + (L === 1) + (M === 1))) return true; F.forEach(f => pris.delete(f)); }
        else { const a = E[n * 26 + c], d = E[m * 26 + c], F = []; let s = 0; if (x === l - 1) { if (L === 0) s++; else { if (fin[a] < 0 || pris.has(fin[a])) continue; F.push(fin[a]); } } if (y === h - 1) { if (M === 0) s++; else { if (fin[d] < 0 || pris.has(fin[d]) || F[0] === fin[d]) continue; F.push(fin[d]); } } if (s === 2 || ns + s > maxS) continue; F.forEach(f => pris.add(f)); T[i] = String.fromCharCode(65 + c); lig[i] = a; ll[i] = L + 1; col[i] = d; lc[i] = M + 1; if (suite(i + 1, nb, ns + s)) return true; F.forEach(f => pris.delete(f)); }
        T[i] = ''; if (pas > budget) return false;
      } return false;
    };
    return suite(0, 0, 0) ? T : null;
  }
  /** Les mots de la grille : { mot, sens 'h' | 'v', C: cases }. */
  function lire(T, l, h) { const S = []; for (const [A, B, pas, rang, sens] of [[h, l, 1, l, 'h'], [l, h, l, 1, 'v']]) for (let a = 0; a < A; a++) for (let b = 0; b < B;) { const C = []; while (b < B && T[a * rang + b * pas] !== '#') C.push(a * rang + b++ * pas); if (C.length > 1) S.push({ mot: C.map(i => T[i]).join(''), sens, C }); b++; } return S; }
  /** Toutes les cases blanches se touchent-elles, et chacune appartient-elle à un mot ? */
  function saine(T, l, h) { const S = lire(T, l, h), vu = new Set(S.flatMap(s => s.C)); if (T.some((c, i) => c !== '#' && !vu.has(i))) return false; const d = T.findIndex(c => c !== '#'), F = [d], V = new Set(F); while (F.length) { const i = F.pop(), x = i % l; for (const j of [x ? i - 1 : -1, x < l - 1 ? i + 1 : -1, i - l, i + l]) if (j >= 0 && j < l * h && T[j] !== '#' && !V.has(j)) { V.add(j); F.push(j); } } return V.size === T.filter(c => c !== '#').length; }
  const TAILLES = { croises: { petite: [7, 7], moyenne: [9, 9], grande: [11, 11] }, fleches: { petite: [8, 6], moyenne: [10, 7], grande: [12, 9] } }, NIVEAUX = { facile: 7000, moyen: 16000, difficile: 1e9 };
  let LEX = null; const lexique = D => LEX ||= D.split('\n').map(l => { const [m, r, ...d] = l.split('|'); return { m, r: +r, d: d.map(t => [+t[0], t.slice(1)]) }; });
  /** Une définition assez courte pour tenir dans une case fléchée. */
  const courte = (t, max = 38) => t.length <= max && t.split(/[ -]/).every(w => w.length < 12);
  /** Les définitions permises à ce niveau : le premier sens en facile, les deux premiers et les synonymes en moyen, tous en difficile. */
  const permises = (o, niveau, type) => o.d.filter(([s, t]) => (niveau === 'difficile' || (niveau === 'moyen' && s < 3) || s === 1 || (s === 0 && !o.d.some(e => e[0] === 1))) && (type === 'croises' || courte(t)));
  /** Cherche la meilleure grille par petites tranches : appeler suite() jusqu'à ce qu'elle rende une grille. */
  function chercheur(DEF, { type, taille, niveau, vus = [], hasard = Math.random, duree = 1500 }) {
    const [l, h] = TAILLES[type][taille], evite = new Set(vus), V = new Map(); for (const o of lexique(DEF)) if (o.r <= NIVEAUX[niveau] && o.m.length <= Math.max(l, h) && !(o.m.length > 3 && evite.has(o.m))) { const D = permises(o, niveau, type); if (D.length) V.set(o.m, { ...o, d: D }); }
    const A = new Arbre([...V.keys()]), t0 = Date.now(); let best = null, n = 0, bons = 0;
    const note = T => { const S = lire(T, l, h); let s = 0; for (const w of S) { const k = w.C.length; s += k < 3 ? -1.4 : Math.min(k, 8) - 2.4; if (niveau !== 'difficile' && k > 3) s -= V.get(w.mot).r / 30000; } if (type === 'fleches') T.forEach((c, i) => { if (c === '#' && !S.some(w => (w.sens === 'h' && w.C[0] === i + 1) || (w.sens === 'v' && w.C[0] === i + l))) s -= 2; }); return { s, S }; };
    return { V, suite(ms = 25) { const t = Date.now(); while (Date.now() - t < ms) { n++; const T = essai(A, l, h, hasard, { noires: [.17, .2, .23][n % 3], budget: 2500 + Math.min(6000, n * 4) }); if (!T || !saine(T, l, h)) continue; bons++; const q = note(T); if (!best || q.s > best.s) best = { ...q, T }; } if (best && (Date.now() - t0 > duree || bons > 60)) return definir(best, V, l, h, type, niveau, hasard); return null; } };
  }
  function definir({ T, S }, V, l, h, type, niveau, r) { const pris = new Set(); return { l, h, T: T.join(''), S: S.map(w => { const serre = type === 'fleches' && S.some(v => v !== w && v.sens !== w.sens && (w.sens === 'h' ? w.C[0] - 1 === v.C[0] - l : w.C[0] - l === v.C[0] - 1) && w.C[0] % l > 0 && w.C[0] >= l); let D = V.get(w.mot).d.filter(d => !pris.has(d[1])); if (!D.length) D = V.get(w.mot).d; if (serre) { const c = D.filter(d => courte(d[1], 24)); D = c.length ? c : [D.reduce((a, b) => a[1].length <= b[1].length ? a : b)]; } const d = D[Math.floor(r() * (niveau === 'moyen' ? Math.min(3, D.length) : D.length))][1]; pris.add(d); return { ...w, d }; }) }; }
  const api = { Arbre, essai, lire, saine, TAILLES, chercheur, lexique, courte }; if (typeof module !== 'undefined') module.exports = api; else window.Croises = api;
})();
