'use strict';
/* Mots mêlés : range des mots dans une grille de lettres, dans les directions permises. */
(() => {
  const nu = m => m.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toUpperCase().replace(/[^A-Z]/g, ''), DIR = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]], melange = T => { for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; } return T; };
  const NIVEAUX = { facile: { n: 10, mots: 10, dirs: 2, long: 9 }, moyen: { n: 13, mots: 16, dirs: 4, long: 11 }, difficile: { n: 16, mots: 24, dirs: 8, long: 13 } };
  const ligne = (n, x, y, d, l) => { const [dx, dy] = DIR[d], X = x + dx * (l - 1), Y = y + dy * (l - 1); if (X < 0 || Y < 0 || X >= n || Y >= n || x < 0 || y < 0 || x >= n || y >= n) return null; return Array.from({ length: l }, (_, k) => (y + dy * k) * n + x + dx * k); };
  /** Combien de fois ce mot se lit dans la grille, dans tous les sens. */
  function lectures(L, n, w) { let t = 0; for (let i = 0; i < n * n; i++) if (L[i] === w[0]) for (let d = 0; d < 8; d++) { const C = ligne(n, i % n, Math.floor(i / n), d, w.length); if (C && C.every((c, k) => L[c] === w[k])) t++; } return [...w].reverse().join('') === w ? t / 2 : t; }
  function essayer(liste, N) {
    const { n } = N, L = Array(n * n).fill(''), P = [], dispo = melange(liste.map(m => ({ m, w: nu(m) })).filter(x => x.w.length > 2 && x.w.length <= Math.min(n, N.long))); let sens = Array(N.dirs).fill(0);
    for (const { m, w } of dispo) { if (P.length === N.mots) break; if (P.some(p => p.w.includes(w) || w.includes(p.w))) continue; let b = null; for (let t = 0; t < 260; t++) { const d = Math.floor(Math.random() * N.dirs), C = ligne(n, Math.floor(Math.random() * n), Math.floor(Math.random() * n), d, w.length); if (!C || !C.every((c, k) => !L[c] || L[c] === w[k])) continue; const note = C.filter(c => L[c]).length * 1.3 - sens[d] * .55 + Math.random(); if (!b || note > b.note) b = { note, C, d }; } if (!b) continue; b.C.forEach((c, k) => { L[c] = w[k]; }); sens[b.d]++; P.push({ m, w, C: b.C }); }
    return P.length < Math.min(N.mots, 8) ? null : { L, P };
  }
  function fabriquer(liste, niveau) {
    const N = NIVEAUX[niveau]; while (true) { const r = essayer(liste, N); if (!r) continue; const reserve = r.P.map(p => p.w).join('') + 'EEEAAISNRTULO'; for (let t = 0; t < 30; t++) { const L = r.L.map(l => l || reserve[Math.floor(Math.random() * reserve.length)]); if (r.P.every(p => lectures(L, N.n, p.w) === 1)) return { n: N.n, lettres: L.join(''), mots: r.P.map(({ m, w, C }) => ({ m, w, C })).sort((a, b) => a.w < b.w ? -1 : 1) }; } }
  }
  const api = { nu, DIR, NIVEAUX, ligne, lectures, fabriquer }; if (typeof module !== 'undefined') module.exports = api; else window.Meles = api;
})();
