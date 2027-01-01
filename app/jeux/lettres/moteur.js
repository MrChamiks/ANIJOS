'use strict';
/* Mot Compte Triple : dictionnaire compact, calcul des points, recherche de tous les coups.
   Plateau : 225 cases, 0 = vide, 1 à 26 = lettre, +32 = lettre jouée avec un joker (elle vaut zéro). */
(() => {
  const N = 15, VALEUR = [0, 1, 3, 3, 2, 1, 4, 2, 4, 1, 8, 10, 1, 2, 1, 1, 3, 8, 1, 1, 1, 1, 4, 10, 10, 10, 10];   // indice 1 = A
  const SAC = { a: 9, b: 2, c: 2, d: 3, e: 15, f: 2, g: 2, h: 2, i: 8, j: 1, k: 1, l: 5, m: 3, n: 6, o: 6, p: 2, q: 1, r: 6, s: 6, t: 6, u: 6, v: 2, w: 1, x: 1, y: 1, z: 1, '?': 2 };
  const MT = new Set([0, 7, 14, 105, 119, 210, 217, 224]), MD = new Set(), LT = new Set(), LD = new Set(), sym = (S, L) => { for (const [r, c] of L) for (const [a, b] of [[r, c], [c, r]]) for (const x of [a, 14 - a]) for (const y of [b, 14 - b]) S.add(x * N + y); };
  sym(MD, [[1, 1], [2, 2], [3, 3], [4, 4], [7, 7]]); sym(LT, [[1, 5], [5, 5]]); sym(LD, [[0, 3], [2, 6], [3, 7], [6, 6]]);
  const PRIME = new Uint8Array(225); for (let i = 0; i < 225; i++) PRIME[i] = MT.has(i) ? 4 : MD.has(i) ? 3 : LT.has(i) ? 2 : LD.has(i) ? 1 : 0;
  const multiL = i => PRIME[i] === 2 ? 3 : PRIME[i] === 1 ? 2 : 1, multiM = i => PRIME[i] === 4 ? 3 : PRIME[i] === 3 ? 2 : 1, let_ = x => x & 31, pts = x => x & 32 ? 0 : VALEUR[x & 31];

  /* ---------- Dictionnaire (graphe de mots) ---------- */
  class Dico {
    constructor(u32) { this.g = u32; this.racine = u32[0]; }
    /** Arête partant du nœud vers cette lettre (1 à 26), ou 0. */
    arete(noeud, l) { const g = this.g; for (let a = noeud; a; a++) { const e = g[a]; if ((e & 31) === l - 1) return e; if (e & 64) return 0; } return 0; }
    contient(L) { let n = this.racine, e = 0; for (const x of L) { e = this.arete(n, let_(x)); if (!e) return false; n = e >>> 7; } return !!(e & 32); }
    mot(s) { return this.contient([...s.toLowerCase()].map(c => c.charCodeAt(0) - 96)); }
  }

  /* ---------- Coup posé par le joueur ----------
     poses : [{ i, l }] ; rend { erreur } ou { mots:[{ L, i, pas }], points }. */
  function analyser(P, poses) {
    if (!poses.length) return { erreur: 'vide' }; const B = P.slice(); for (const p of poses) B[p.i] = p.l; const neuf = new Set(poses.map(p => p.i)), R = poses.map(p => Math.floor(p.i / N)), C = poses.map(p => p.i % N), premier = !P.some(Boolean);
    const ligne = R.every(r => r === R[0]), colonne = C.every(c => c === C[0]); if (!ligne && !colonne) return { erreur: 'Les lettres doivent être sur une seule ligne' };
    const lire = (i, pas) => { let d = i; while ((pas === 1 ? d % N > 0 : d >= N) && B[d - pas]) d -= pas; const L = []; let k = d; for (; ;) { L.push(B[k]); if (pas === 1 ? k % N === N - 1 : k >= 210) break; if (!B[k + pas]) break; k += pas; } return { i: d, pas, L }; };
    let pas = ligne && !colonne ? 1 : colonne && !ligne ? N : lire(poses[0].i, 1).L.length > 1 ? 1 : N; const w = lire(poses[0].i, pas); for (const p of poses) { const k = (p.i - w.i) / pas; if (k < 0 || k >= w.L.length || k % 1) return { erreur: 'Il y a un trou dans votre mot' }; }
    if (premier) { if (!neuf.has(112)) return { erreur: 'Le premier mot doit passer par l’étoile du centre' }; if (poses.length < 2) return { erreur: 'Posez au moins deux lettres' }; }
    const mots = w.L.length > 1 ? [w] : []; for (const p of poses) { const x = lire(p.i, pas === 1 ? N : 1); if (x.L.length > 1) mots.push(x); } if (!premier && !poses.some(p => [[1, p.i % N < 14], [-1, p.i % N > 0], [N, p.i < 210], [-N, p.i >= N]].some(([d, ok]) => ok && P[p.i + d]))) return { erreur: 'Votre mot doit toucher une lettre du plateau' };
    let points = 0; for (const m of mots) { let s = 0, f = 1; m.L.forEach((l, k) => { const i = m.i + k * m.pas; if (neuf.has(i)) { s += pts(l) * multiL(i); f *= multiM(i); } else s += pts(l); }); points += s * f; } if (poses.length === 7) points += 50; return { mots, points };
  }

  /* ---------- Tous les coups possibles (méthode d'Appel et Jacobson) ---------- */
  function coups(P, chevalet, dico) {
    const sortie = [], stock = new Uint8Array(27); for (const l of chevalet) stock[l]++; const premier = !P.some(Boolean);      // stock[0] : jokers
    for (const sens of [0, 1]) {
      const B = new Uint8Array(225), at = (r, c) => sens ? c * N + r : r * N + c; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) B[r * N + c] = P[at(r, c)];
      const masque = new Int32Array(225).fill(0x7ffffff), croix = new Int16Array(225).fill(-1);
      for (let i = 0; i < 225; i++) { if (B[i]) continue; const h = i >= N && B[i - N], b = i < 210 && B[i + N]; if (!h && !b) continue; let d = i, s = 0; while (d >= N && B[d - N]) d -= N; const av = [], ap = []; for (let k = d; k < i; k += N) { av.push(B[k]); s += pts(B[k]); } for (let k = i + N; k < 225 && B[k]; k += N) { ap.push(B[k]); s += pts(B[k]); } croix[i] = s; let n = dico.racine, ok = true, m = 0; for (const l of av) { const e = dico.arete(n, let_(l)); if (!e) { ok = false; break; } n = e >>> 7; } if (ok && n) for (let a = n; ; a++) { const e = dico.g[a]; let q = e, v = true; for (const l of ap) { q = dico.arete(q >>> 7, let_(l)); if (!q) { v = false; break; } } if (v && q & 32) m |= 1 << (e & 31) + 1; if (e & 64) break; } masque[i] = m; }
      const ancre = i => !B[i] && (premier ? i === 112 : (i % N > 0 && B[i - 1]) || (i % N < 14 && B[i + 1]) || (i >= N && B[i - N]) || (i < 210 && B[i + N]));
      for (let r = 0; r < N; r++) {
        const poses = [];
        const finir = (fin) => { let s = 0, f = 1, x = 0, k = poses.length ? 0 : 0; const d = debut(fin); for (let c = d; c < fin; c++) { const i = r * N + c, p = B[i] ? 0 : poses.find(q => q.c === c)?.l; if (B[i]) s += pts(B[i]); else { const g = at(r, c), v = pts(p) * multiL(g), m = multiM(g); s += v; f *= m; if (croix[i] >= 0) x += (croix[i] + v) * m; k++; } } sortie.push({ poses: poses.map(q => ({ i: at(r, q.c), l: q.l })), points: s * f + x + (k === 7 ? 50 : 0) }); };
        const debut = fin => { let c = fin - 1; while (c >= 0 && (B[r * N + c] || poses.some(q => q.c === c))) c--; return c + 1; };
        const droite = (n, c, fin, apres) => { if (c < N && B[r * N + c]) { const e = dico.arete(n, let_(B[r * N + c])); if (e) droite(e >>> 7, c + 1, e & 32, apres); return; } if (fin && apres && poses.length) finir(c); if (c >= N || !n) return; const i = r * N + c; for (let a = n; ; a++) { const e = dico.g[a], l = (e & 31) + 1; if (masque[i] >> l & 1) { if (stock[l]) { stock[l]--; poses.push({ c, l }); droite(e >>> 7, c + 1, e & 32, true); poses.pop(); stock[l]++; } if (stock[0]) { stock[0]--; poses.push({ c, l: l | 32 }); droite(e >>> 7, c + 1, e & 32, true); poses.pop(); stock[0]++; } } if (e & 64) break; } };
        for (let c = 0; c < N; c++) {
          if (!ancre(r * N + c)) continue;
          if (c && B[r * N + c - 1]) { let d = c; while (d && B[r * N + d - 1]) d--; let n = dico.racine; for (let k = d; k < c && n; k++) { const e = dico.arete(n, let_(B[r * N + k])); n = e ? e >>> 7 : 0; } if (n) droite(n, c, 0, false); continue; }
          let lim = 0; for (let k = c - 1; k >= 0 && !B[r * N + k] && !ancre(r * N + k); k--) lim++;
          const gauche = (n, L) => { L.forEach((l, k) => poses.push({ c: c - L.length + k, l })); droite(n, c, 0, false); poses.length = 0; if (L.length >= lim || !n) return; for (let a = n; ; a++) { const e = dico.g[a], l = (e & 31) + 1; for (const [s, v] of [[l, l], [0, l | 32]]) if (stock[s]) { stock[s]--; L.push(v); gauche(e >>> 7, L); L.pop(); stock[s]++; } if (e & 64) break; } };
          gauche(dico.racine, []);
        }
      }
    }
    return sortie;
  }
  /** Qualité de ce qui reste sur le chevalet : on garde les jokers, les S, un mélange de voyelles et de consonnes. */
  function reste(chevalet, poses) { const R = chevalet.slice(); for (const p of poses) R.splice(R.indexOf(p.l & 32 ? 0 : p.l), 1); let s = 0, v = 0; const vu = new Set(); for (const l of R) { if (!l) s += 22; else if (l === 19) s += 7; else if (l === 17) s -= 6; else if ('kwxyz'.includes(String.fromCharCode(96 + l))) s -= 1; if (vu.has(l)) s -= 2.500; vu.add(l); if ([1, 5, 9, 15, 21].includes(l)) v++; } return s - Math.abs(v - R.length / 2) * 2; }
  const API = { N, VALEUR, SAC, PRIME, Dico, analyser, coups, reste, let_, pts }; if (typeof module !== 'undefined') module.exports = API; else window.Lettres = API;
})();
