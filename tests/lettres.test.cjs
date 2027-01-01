const test = require('node:test'), ok = require('node:assert'), fs = require('fs'), path = require('path'); const M = require('../app/jeux/lettres/moteur.js'), { graphe } = require('../outils/dico.cjs');
const lire = n => { const b = fs.readFileSync(path.join(__dirname, '../app/jeux/lettres', n)); return new M.Dico(new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
const mots = lire('mots.bin'), courants = lire('courants.bin'), code = s => [...s].map(c => c === '?' ? 0 : c.charCodeAt(0) - 96); let g = 7; const alea = n => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor(g / 2147483648 * n); };
const sac = () => { const s = Object.entries(M.SAC).flatMap(([l, n]) => Array(n).fill(l === '?' ? 0 : code(l)[0])); for (let i = s.length - 1; i > 0; i--) { const j = alea(i + 1);[s[i], s[j]] = [s[j], s[i]]; } return s; };
test('plateau et sac', () => { ok.equal(sac().length, 102); const n = [0, 0, 0, 0, 0]; for (const p of M.PRIME) n[p]++; ok.deepEqual(n.slice(1), [24, 12, 17, 8]); });
test('dictionnaire', () => { for (const m of ['maison', 'oeil', 'chevaux', 'zoo', 'kiwis', 'aimerions', 'qi']) ok.ok(mots.mot(m), m); for (const m of ['maisn', 'xyz', 'bb', 'aimerionsx', 'a']) ok.ok(!mots.mot(m), m); });
test('points', () => {
  const P = new Uint8Array(225), pose = (s, r, c, d = 1) => code(s).map((l, k) => ({ i: r * 15 + c + k * d, l })); let a = M.analyser(P, pose('mot', 7, 6)); ok.equal(a.points, (2 + 1 + 1) * 2); a = M.analyser(P, pose('jouaient'.slice(0, 7), 7, 4)); ok.equal(a.points, (8 + 1 + 1 + 1 + 1 + 1 + 1) * 2 + 50);
  ok.ok(M.analyser(P, pose('mot', 0, 0)).erreur); for (const p of pose('mot', 7, 6)) P[p.i] = p.l; a = M.analyser(P, [{ i: 7 * 15 + 9, l: 19 }]); ok.equal(a.mots.length, 1); ok.equal(a.points, 5); ok.ok(M.analyser(P, pose('ab', 0, 0)).erreur);
});
test('tous les coups sont trouvés, avec les bons points', () => {
  const L = []; (function f(n, s) { for (let a = n; a; a++) { const e = courants.g[a], t = s + String.fromCharCode(97 + (e & 31)); if (e & 32 && t.length < 7) L.push(t); if (e >>> 7) f(e >>> 7, t); if (e & 64) break; } })(courants.racine, '');
  for (let p = 0; p < 4; p++) {
    const petit = L.filter(() => alea(12) === 0), b = graphe(petit), D = new M.Dico(new Uint32Array(b.buffer, b.byteOffset, b.length / 4)), S = sac(), P = new Uint8Array(225);
    for (let t = 0; t < 5; t++) {
      const ch = S.splice(0, 7); if (t === 3) ch[0] = 0; const C = M.coups(P, ch, D), vu = new Map(); for (const c of C) { const a = M.analyser(P, c.poses); ok.ok(!a.erreur, a.erreur); ok.ok(a.mots.every(m => D.contient(m.L))); ok.equal(a.points, c.points); const k = JSON.stringify(c.poses.slice().sort((x, y) => x.i - y.i)); ok.ok(!vu.has(k) || c.poses.length === 1, 'coup en double'); vu.set(k, 1); }
      if (t < 3) { let n = 0; const st = Array(27).fill(0); for (const l of ch) st[l]++; if (!st[0]) { const tous = new Set(); for (const m of petit) { const co = code(m); for (const pas of [1, 15]) for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) { if ((pas === 1 ? c : r) + co.length > 15) continue; const d = r * 15 + c, poses = [], s = st.slice(); let bon = true; for (let k = 0; k < co.length && bon; k++) { const i = d + k * pas; if (P[i]) bon = (P[i] & 31) === co[k]; else if (s[co[k]]-- > 0) poses.push({ i, l: co[k] }); else bon = false; } if (!bon || !poses.length) continue; const a = M.analyser(P, poses); if (!a.erreur && a.mots.every(x => D.contient(x.L))) tous.add(JSON.stringify(poses)); } } for (const k of tous) ok.ok(vu.has(k), 'coup oublié ' + k); ok.equal(vu.size, tous.size); } }
      if (C.length) for (const q of C[alea(C.length)].poses) P[q.i] = q.l;
    }
  }
});
test('vitesse avec le grand dictionnaire', () => { let pire = 0, P = new Uint8Array(225); const S = sac(); for (let t = 0; t < 12; t++) { const ch = S.splice(0, 7), t0 = Date.now(), C = M.coups(P, ch, mots); pire = Math.max(pire, Date.now() - t0); C.sort((a, b) => b.points - a.points); if (C[0]) for (const q of C[0].poses) P[q.i] = q.l; } const t0 = Date.now(), n = M.coups(P, [0, 0, 1, 5, 19, 20, 18], mots).length; console.log('pire coup', pire, 'ms ; deux jokers', Date.now() - t0, 'ms,', n, 'coups'); });
