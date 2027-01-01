'use strict';
/* Règles et réflexion du Rami des Nombres.
   Tuile 0 à 103 : quatre couleurs × treize nombres × deux exemplaires ; 104 et 105 : jokers. */
(() => {
  const JOKER = t => t >= 104, coul = t => Math.floor(t / 26), nb = t => t % 13 + 1;
  const somme = L => L.reduce((s, t) => s + (JOKER(t) ? 30 : nb(t)), 0);

  /** Combinaison rangée si elle est valable, sinon null. Rend { type, ids, valeur }. */
  function combinaison(ids) {
    const n = ids.length; if (n < 3) return null; const V = ids.filter(t => !JOKER(t)), J = ids.filter(JOKER); if (!V.length) return null;
    // Suite déjà dans l'ordre : on garde la place choisie pour les jokers.
    if (V.every(t => coul(t) === coul(V[0]))) { const i0 = ids.findIndex(t => !JOKER(t)), d = nb(ids[i0]) - i0; if (d >= 1 && d + n - 1 <= 13 && ids.every((t, i) => JOKER(t) || nb(t) === d + i)) return { type: 'suite', ids: ids.slice(), valeur: n * d + n * (n - 1) / 2 }; }
    if (n <= 4 && V.every(t => nb(t) === nb(V[0])) && new Set(V.map(coul)).size === V.length) return { type: 'serie', ids: [...V.sort((a, b) => coul(a) - coul(b)), ...J], valeur: n * nb(V[0]) };
    if (n <= 13 && V.every(t => coul(t) === coul(V[0])) && new Set(V.map(nb)).size === V.length) {
      V.sort((a, b) => nb(a) - nb(b)); const o = [V[0]], j = J.slice(); for (let i = 1; i < V.length; i++) { let g = nb(V[i]) - nb(V[i - 1]) - 1; if (g > j.length) return null; while (g--) o.push(j.pop()); o.push(V[i]); }
      let bas = nb(V[0]), haut = nb(V[V.length - 1]); while (j.length) { if (haut < 13) { o.push(j.pop()); haut++; } else if (bas > 1) { o.unshift(j.pop()); bas--; } else return null; } return { type: 'suite', ids: o, valeur: (bas + haut) * (haut - bas + 1) / 2 };
    }
    return null;
  }
  /** Range un tas de tuiles posées ensemble : une combinaison, ou deux si une suite est coupée par un double. */
  function ranger(ids) {
    const c = combinaison(ids); if (c) return [c.ids]; const V = ids.filter(t => !JOKER(t)), J = ids.filter(JOKER);
    if (V.length > 2 && V.every(t => coul(t) === coul(V[0]))) {
      const s = V.slice().sort((a, b) => nb(a) - nb(b)); if (!J.length) { const vu = new Set(), a = [], b = []; for (const t of s) (vu.has(nb(t)) ? b : a).push(t), vu.add(nb(t)); if (b.length) { for (let k = 2; k < s.length - 2; k++) { const g = [], d = []; for (const t of s) { const dbl = s.filter(u => nb(u) === nb(t)).length > 1; if (dbl) (g.some(u => nb(u) === nb(t)) ? d : g).push(t); else (nb(t) <= nb(s[k]) ? g : d).push(t); } if (combinaison(g) && combinaison(d)) return [combinaison(g).ids, combinaison(d).ids]; } return [s]; } }
      const m = []; let c0 = [s[0]]; for (let i = 1; i < s.length; i++) { if (nb(s[i]) - nb(s[i - 1]) > 1 + J.length) { m.push(c0); c0 = []; } c0.push(s[i]); } m.push(c0); if (m.length > 1) { m[0].push(...J); return m.map(x => combinaison(x)?.ids || x); } return [[...s, ...J]];
    }
    return [ids.slice().sort((a, b) => JOKER(a) - JOKER(b) || nb(a) - nb(b) || coul(a) - coul(b))];
  }

  /* ---------- Recherche exacte du meilleur coup ----------
     On avance nombre par nombre (1 à 13). Pour chaque couleur on suit au plus deux suites ouvertes (longueur 0, 1, 2, ou 3 et plus),
     le reste des tuiles du même nombre devant former des séries. */
  const GROUPES = {};    // pour « combien de tuiles de chaque couleur », les nombres de jokers possibles et le découpage
  for (let k = 0; k < 81; k++) { const g = [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9) % 3, Math.floor(k / 27)], dbl = [0, 1, 2, 3].filter(c => g[c] === 2), un = [0, 1, 2, 3].filter(c => g[c] === 1), r = []; if (!dbl.length) { if (!un.length) r[0] = []; else for (const j of [0, 1, 2]) { const t = un.length + j; if (t === 3 || t === 4) r[j] = [[un, j]]; } } for (let m = 0; m < 1 << un.length; m++) { const A = [...dbl, ...un.filter((_, i) => m >> i & 1)], B = [...dbl, ...un.filter((_, i) => !(m >> i & 1))]; for (let a = 0; a <= 2; a++) for (let b = 0; a + b <= 2; b++) if (!r[a + b] && A.length && B.length && A.length + a >= 3 && A.length + a <= 4 && B.length + b >= 3 && B.length + b <= 4) r[a + b] = [[A, a], [B, b]]; } GROUPES[k] = r; }
  const ETATS = []; for (let a = 0; a <= 3; a++) for (let b = 0; b <= a; b++) ETATS.push([a, b]); const NUM = {}; ETATS.forEach((e, i) => { NUM[e] = i; });
  const ACTIONS = ETATS.map(([a, b]) => { const f = L => L === 0 ? [[0, 0], [1, 1], [1, 2]] : L < 3 ? [[L + 1, 1], [L + 1, 2]] : [[0, 0], [3, 1], [3, 2]], o = []; for (const [na, ua] of f(a)) for (const [n, ub] of f(b)) { if (a === b && n * 3 + ub > na * 3 + ua) continue; const inv = n > na; o.push({ e: NUM[inv ? [n, na] : [na, n]], inv, ua, ub, reel: (ua === 1) + (ub === 1), jok: (ua === 2) + (ub === 2) }); } return o; });

  /** table : tuiles à garder posées ; main : tuiles qu'on peut ajouter ; poids(t, v) : intérêt de poser la tuile (v : nombre joué).
      Rend { combis:[[ids]], posees:[ids], note } ou null si la table ne peut pas être rangée. */
  function chercher(table, main, poids, limite = 1500) {
    const T = [[], [], [], []], M = [[], [], [], []]; for (let c = 0; c < 4; c++) for (let v = 1; v <= 13; v++) { T[c][v] = []; M[c][v] = []; }
    const JT = table.filter(JOKER), JM = main.filter(JOKER), nj = JT.length + JM.length; for (const t of table) if (!JOKER(t)) T[coul(t)][nb(t)].push(t); for (const t of main) if (!JOKER(t)) M[coul(t)][nb(t)].push(t);
    const memo = new Map(), t0 = Date.now(); let trop = false, tic = 0; const NON = -1e9;
    function aller(v, e, j) {
      if (v > 13) { for (const x of e) for (const L of ETATS[x]) if (L === 1 || L === 2) return NON; return j >= JT.length ? 0 : NON; }
      const cle = ((((v * 10 + e[0]) * 10 + e[1]) * 10 + e[2]) * 10 + e[3]) * 3 + j, m = memo.get(cle); if (m) return m.n; if ((++tic & 255) === 0 && Date.now() - t0 > limite) trop = true; if (trop) return NON;
      let best = NON, choix = null; const pris = [null, null, null, null], g = [0, 0, 0, 0], ne = [0, 0, 0, 0];
      (function couleur(c, jr, note) {
        if (c === 4) { const k = g[0] + 3 * g[1] + 9 * g[2] + 27 * g[3], G = GROUPES[k]; for (let jg = 0; jg <= nj - jr; jg++) { if (!G[jg]) continue; let plus = 0; for (let q = j; q < jr + jg; q++) if (q >= JT.length) plus += poids(104, v); const s = aller(v + 1, [ne[0], ne[1], ne[2], ne[3]], jr + jg); if (s > NON / 2 && s + note + plus > best) { best = s + note + plus; choix = { a: pris.slice(), g: g.slice(), jg, k, j2: jr + jg, e2: ne.slice() }; } } return; }
        const t = T[c][v].length, r = M[c][v].length; for (const a of ACTIONS[e[c]]) { if (a.reel > t + r || jr + a.jok > nj) continue; for (let u = Math.max(t, a.reel); u <= t + r && u - a.reel <= 2; u++) { pris[c] = a; g[c] = u - a.reel; ne[c] = a.e; let p = 0; for (let i = 0; i < u - t; i++) p += poids(M[c][v][i], v); couleur(c + 1, jr + a.jok, note + p); } }
      })(0, j, 0); memo.set(cle, { n: best, choix }); return best;
    }
    const note = aller(1, [0, 0, 0, 0], 0); if (trop || note < NON / 2) return null;
    const combis = [], posees = [], jokers = [...JT, ...JM]; let e = [0, 0, 0, 0], j = 0, ouvertes = [[[], []], [[], []], [[], []], [[], []]], nbJ = 0; const jok = () => { const t = jokers[nbJ++]; if (nbJ > JT.length) posees.push(t); return t; };
    for (let v = 1; v <= 13; v++) { const { choix } = memo.get(((((v * 10 + e[0]) * 10 + e[1]) * 10 + e[2]) * 10 + e[3]) * 3 + j), reste = []; for (let c = 0; c < 4; c++) { const a = choix.a[c], u = a.reel + choix.g[c], tu = [...T[c][v], ...M[c][v]].slice(0, u); posees.push(...tu.slice(T[c][v].length)); const O = ouvertes[c]; [a.ua, a.ub].forEach((x, i) => { if (x === 0) { if (O[i].length) combis.push(O[i]); O[i] = []; } else O[i].push(x === 1 ? tu.shift() : jok()); }); if (a.inv) O.reverse(); reste[c] = tu; } const G = GROUPES[choix.k][choix.jg]; for (const [C, n] of G) { const s = C.map(c => reste[c].shift()); for (let i = 0; i < n; i++) s.push(jok()); combis.push(s); } e = choix.e2; j = choix.j2; }
    for (const O of ouvertes) for (const s of O) if (s.length) combis.push(s); return { combis, posees, note };
  }
  /** Meilleur coup d'un joueur. ouvert : a-t-il déjà posé ses 30 points ? remanie : a-t-il le droit de déplacer les tuiles de la table ? */
  function coup(combis, main, ouvert, remanie = true) {
    if (!ouvert) { const r = chercher([], main, (_t, v) => v); if (!r || r.note < 30) return null; const s = chercher([], main, (t, v) => v + (JOKER(t) ? -8 : 0)); const total = L => L.reduce((a, c) => a + combinaison(c).valeur, 0), b = s && total(s.combis) >= 30 ? s : r; return { combis: [...combis, ...b.combis], posees: b.posees }; }
    const P = t => JOKER(t) ? -14 : 10 + nb(t) / 20;
    if (remanie) { const tout = chercher(combis.flat(), main, () => 1); if (tout && tout.posees.length === main.length) return tout; const r = chercher(combis.flat(), main, P); return r && r.posees.length ? r : null; }
    const r = chercher([], main, P) || { combis: [], posees: [] }, C = combis.map(c => c.slice()), posees = r.posees.slice(); let reste = main.filter(t => !posees.includes(t)), bouge = true;
    while (bouge) { bouge = false; for (const t of reste) { if (JOKER(t) && reste.length > 1) continue; const i = C.findIndex(c => combinaison([...c, t])); if (i >= 0) { C[i] = combinaison([...C[i], t]).ids; posees.push(t); reste = reste.filter(x => x !== t); bouge = true; break; } } }
    return posees.length ? { combis: [...C, ...r.combis], posees } : null;
  }
  const API = { JOKER, coul, nb, somme, combinaison, ranger, chercher, coup }; if (typeof module !== 'undefined') module.exports = API; else window.Rami = API;
})();
