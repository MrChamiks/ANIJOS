'use strict';
/* Pluie de Blocs : puits de 10 × 20, pièces tirées par sacs de sept, rotations avec décalages contre les murs. */
const $ = s => document.querySelector(s), COLS = 10, RANGS = 20, CACHE = 2;
const PIECES = {
  I: { c: '#35b6d6', f: [[0, 1], [1, 1], [2, 1], [3, 1]], n: 4 }, O: { c: '#f2bd2c', f: [[0, 0], [1, 0], [0, 1], [1, 1]], n: 2 }, T: { c: '#a765dc', f: [[1, 0], [0, 1], [1, 1], [2, 1]], n: 3 },
  S: { c: '#58bd51', f: [[1, 0], [2, 0], [0, 1], [1, 1]], n: 3 }, Z: { c: '#e0484a', f: [[0, 0], [1, 0], [1, 1], [2, 1]], n: 3 }, L: { c: '#ef8c31', f: [[2, 0], [0, 1], [1, 1], [2, 1]], n: 3 }, J: { c: '#4675e2', f: [[0, 0], [0, 1], [1, 1], [2, 1]], n: 3 }
};
const tourner = (f, n, s) => f.map(([x, y]) => s > 0 ? [n - 1 - y, x] : [y, n - 1 - x]);
// Décalages essayés quand la rotation bute (règle usuelle, y vers le bas).
const DEC = { '01': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '10': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '12': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '21': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '23': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '32': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '30': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '03': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]] };
const DECI = { '01': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]], '10': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]], '12': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]], '21': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]], '23': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]], '32': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]], '30': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]], '03': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]] };
let E = null, pause = true, efface = null, pose = 0, dernier = 0, acc = 0, glisse = null;
const vide = () => Array.from({ length: RANGS + CACHE }, () => Array(COLS).fill(null));
const sac = () => Kit.melanger(Object.keys(PIECES));
function creer(k) { const p = PIECES[k]; return { k, n: p.n, f: p.f, r: 0, x: Math.floor((COLS - p.n) / 2), y: k === 'I' ? 0 : 0 }; }
const cases = (p, x = p.x, y = p.y, f = p.f) => f.map(([a, b]) => [x + a, y + b]);
const libre = c => c.every(([x, y]) => x >= 0 && x < COLS && y < RANGS + CACHE && (y < 0 || !E.g[y][x]));
function suivante() { while (E.suite.length < 7) E.suite.push(...sac()); E.p = creer(E.suite.shift()); E.echange = false; pose = 0; E.coups = 0; if (!libre(cases(E.p))) return fin(); }
const vitesse = () => E.rythme === 'calme' ? Math.max(420, 1000 - (E.niveau - 1) * 30) : Math.max(70, 1000 * Math.pow(.8 - (Math.min(E.niveau, 18) - 1) * .007, Math.min(E.niveau, 18) - 1));
function commencer(rythme) { E = { encours: true, rythme, g: vide(), suite: [...sac(), ...sac()], garde: null, echange: false, score: 0, lignes: 0, niveau: 1, serie: -1 }; efface = null; suivante(); pauser(false); Pont.debut(); marquer(); }
function marquer() { Kit.score({ Points: Kit.nombre(E.score), Lignes: E.lignes, Niveau: E.niveau }); }
const garder = () => Pont.garder(E && E.encours ? E : { rythme: E?.rythme });

function bouger(dx, dy) { if (!libre(cases(E.p, E.p.x + dx, E.p.y + dy))) return false; E.p.x += dx; E.p.y += dy; if (dx && E.coups++ < 15) pose = 0; return true; }
function rotation(s) {
  const p = E.p; if (p.k === 'O') return; const r2 = (p.r + s + 4) % 4, f = tourner(p.f, p.n, s);
  for (const [dx, dy] of (p.k === 'I' ? DECI : DEC)['' + p.r + r2]) if (libre(cases(p, p.x + dx, p.y + dy, f))) { Object.assign(p, { f, r: r2, x: p.x + dx, y: p.y + dy }); if (E.coups++ < 15) pose = 0; Kit.bruit('tourne'); return; }
}
function bas() { let y = E.p.y; while (libre(cases(E.p, E.p.x, y + 1))) y++; return y; }
function lacher() { const y = bas(); E.score += 2 * (y - E.p.y); E.p.y = y; Kit.bruit('chute'); figer(); }
function echanger() { if (E.echange) return Kit.bruit('non'); const k = E.p.k; if (E.garde) { const g = E.garde; E.garde = k; E.p = creer(g); } else { E.garde = k; suivante(); } E.echange = true; pose = 0; Kit.bruit('prend'); }
function figer() {
  for (const [x, y] of cases(E.p)) if (y >= 0) E.g[y][x] = E.p.k; if (cases(E.p).every(([, y]) => y < CACHE)) return fin();
  const L = E.g.map((r, i) => r.every(Boolean) ? i : -1).filter(i => i >= 0);
  if (L.length) {
    E.serie++; E.score += [0, 100, 300, 500, 800][L.length] * E.niveau + Math.max(0, E.serie) * 50 * E.niveau; E.lignes += L.length; const n = 1 + Math.floor(E.lignes / 10); efface = { L, t: 0 }; Kit.bruit(L.length === 4 ? 'bien' : 'ligne'); if (L.length === 4) Kit.message('Quatre lignes d’un coup !');
    if (n > E.niveau) { E.niveau = n; Kit.message('Niveau ' + n); } E.p = null;
  } else { E.serie = -1; Kit.bruit('pose'); suivante(); } marquer(); garder();
}
async function fin() {
  if (!E.encours) return; E.encours = false; pause = true; const avant = Pont.boite?.fiche('blocs').meilleur ?? 0, record = E.score > avant && E.score > 0; Kit.bruit(record ? 'gagne' : 'perd'); if (record) Kit.fete(); Pont.fin({ score: E.score, gagne: record ? true : null, bonus: E.lignes }); garder(); dessiner();
  const r = await Kit.fenetre(record ? 'Nouveau record !' : 'Partie terminée', `<p class="gros">${Kit.nombre(E.score)} points</p><p>${E.lignes} ligne${E.lignes > 1 ? 's' : ''}, niveau ${E.niveau}.${!record && avant ? ` Votre record : ${Kit.nombre(avant)}.` : ''}</p>`, [{ texte: 'Rejouer', or: true, valeur: 1 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); r === 2 ? Pont.retour() : commencer(E.rythme);
}

/* ---------- Dessin ---------- */
const toile = $('#toile'), cx = toile.getContext('2d'); let T = 32, dpr = 1;
function carre(c, x, y, t, col, a = 1) {
  c.globalAlpha = a; c.fillStyle = col; c.fillRect(x, y, t, t); const e = t * .15;
  c.fillStyle = '#ffffff80'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + t, y); c.lineTo(x + t - e, y + e); c.lineTo(x + e, y + e); c.lineTo(x + e, y + t - e); c.lineTo(x, y + t); c.fill();
  c.fillStyle = '#00000052'; c.beginPath(); c.moveTo(x + t, y + t); c.lineTo(x, y + t); c.lineTo(x + e, y + t - e); c.lineTo(x + t - e, y + t - e); c.lineTo(x + t - e, y + e); c.lineTo(x + t, y); c.fill();
  c.fillStyle = '#ffffff1c'; c.fillRect(x + e, y + e, t - 2 * e, (t - 2 * e) * .45); c.globalAlpha = 1;
}
function mesurer() { const h = $('#jeu').clientHeight - 48; T = Math.floor(h / RANGS); dpr = devicePixelRatio || 1; toile.width = T * COLS * dpr; toile.height = T * RANGS * dpr; toile.style.width = T * COLS + 'px'; toile.style.height = T * RANGS + 'px'; if (E?.g) dessiner(); }
function dessiner() {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#150c30'; cx.fillRect(0, 0, T * COLS, T * RANGS); cx.fillStyle = '#ffffff0a'; for (let x = 0; x < COLS; x += 2) cx.fillRect(x * T, 0, T, T * RANGS); cx.strokeStyle = '#ffffff12'; cx.lineWidth = 1; cx.beginPath(); for (let y = 1; y < RANGS; y++) { cx.moveTo(0, y * T + .5); cx.lineTo(T * COLS, y * T + .5); } cx.stroke();
  E.g.forEach((r, y) => r.forEach((k, x) => { if (k && y >= CACHE) { const ef = efface?.L.includes(y); if (ef) { const a = Math.max(0, 1 - efface.t / 260); carre(cx, x * T, (y - CACHE) * T, T, '#fff8d8', a); } else carre(cx, x * T, (y - CACHE) * T, T, PIECES[k].c); } }));
  if (E.p && E.encours) { const y = bas(), c = PIECES[E.p.k].c; for (const [a, b] of cases(E.p, E.p.x, y)) if (b >= CACHE) { cx.globalAlpha = .28; cx.fillStyle = c; cx.fillRect(a * T + 2, (b - CACHE) * T + 2, T - 4, T - 4); cx.globalAlpha = .9; cx.strokeStyle = c; cx.lineWidth = 2; cx.strokeRect(a * T + 2, (b - CACHE) * T + 2, T - 4, T - 4); cx.globalAlpha = 1; } for (const [a, b] of cases(E.p)) if (b >= CACHE) carre(cx, a * T, (b - CACHE) * T, T, c); }
  const mini = (c, k, oy, a = 1) => { const p = PIECES[k], t = 44, X = p.f.map(f => f[0]), Y = p.f.map(f => f[1]), w = Math.max(...X) - Math.min(...X) + 1, h = Math.max(...Y) - Math.min(...Y) + 1; for (const [x, y] of p.f) carre(c, 120 + (x - Math.min(...X) - w / 2) * t, oy + (y - Math.min(...Y) - h / 2) * t, t, p.c, a); };
  const g = $('#garde').getContext('2d'); g.clearRect(0, 0, 240, 160); if (E.garde) mini(g, E.garde, 80, E.echange ? .35 : 1); const s = $('#suite').getContext('2d'); s.clearRect(0, 0, 240, 440); E.suite.slice(0, 3).forEach((k, i) => mini(s, k, 75 + i * 145, i ? .75 : 1));
}
function tour(t) {
  requestAnimationFrame(tour); const dt = Math.min(60, t - dernier); dernier = t; if (!E || pause || !E.encours) return;
  if (efface) { efface.t += dt; if (efface.t > 260) { for (const i of efface.L) { E.g.splice(i, 1); E.g.unshift(Array(COLS).fill(null)); } efface = null; suivante(); garder(); } return dessiner(); }
  if (glisse) { glisse.t += dt; while (glisse && glisse.t > (glisse.n ? 42 : 170)) { glisse.t -= glisse.n ? 42 : 170; glisse.n++; bouger(glisse.d, 0); } }
  acc += dt * (touches.ArrowDown ? Math.max(1, vitesse() / 45) : 1); const v = vitesse();
  while (acc >= v && E.p) { acc -= v; if (bouger(0, 1)) { if (touches.ArrowDown) E.score++; pose = 0; } }
  if (E.p && !libre(cases(E.p, E.p.x, E.p.y + 1))) { pose += dt; if (pose > 500) figer(); } dessiner(); if (touches.ArrowDown) marquer();
}
const touches = {};
addEventListener('keydown', e => {
  if (!E?.encours || Kit.fenetreOuverte()) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(k)) e.preventDefault();
  if (k === 'p' || k === 'Escape') return pauser(!pause); if (pause) { if (k === ' ' || k === 'Enter') pauser(false); return; } if (e.repeat || efface || !E.p) { if (k === 'ArrowDown') touches[k] = true; return; } touches[k] = true;
  if (k === 'ArrowLeft' || k === 'ArrowRight') { const d = k === 'ArrowLeft' ? -1 : 1; bouger(d, 0); glisse = { d, t: 0, n: 0, k }; } if (k === 'ArrowUp' || k === 'x') rotation(1); if (k === 'w' || k === 'z') rotation(-1); if (k === ' ') lacher(); if (k === 'c' || k === 'Shift') echanger(); if (k === 'ArrowDown') acc = vitesse();
});
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; delete touches[k]; if (glisse?.k === k) glisse = null; });
function pauser(v) { pause = v; $('#pause').classList.toggle('oui', v && !!E?.encours); for (const k in touches) delete touches[k]; glisse = null; if (v) garder(); }
addEventListener('blur', () => { if (E?.encours) pauser(true); }); addEventListener('pagehide', () => { if (E?.encours) garder(); }); $('#reprendre').onclick = () => { pauser(false); focus(); };
async function nouvelle(premiere) { if (E?.encours) pauser(true); const r = await Kit.reglages('Pluie de Blocs', [{ cle: 'rythme', titre: 'Rythme', choix: [{ valeur: 'calme', texte: 'Tranquille', detail: 'Ça n’accélère presque pas' }, { valeur: 'normal', texte: 'Normal', detail: 'De plus en plus vite' }] }], { rythme: E?.rythme || 'calme' }, 'Jouer', '', { verrou: premiere }); if (r) commencer(r.rythme); }
Kit.barre({ titre: 'Pluie de Blocs', nouvelle: () => nouvelle(false), outils: [{ icone: 'pause', texte: 'Pause', faire: () => E?.encours && pauser(!pause) }], regles: `<p>Rangez les blocs qui tombent pour remplir des lignes entières. Une ligne pleine disparaît. La partie s’arrête quand les blocs touchent le haut.</p><ul><li><b>Flèches gauche et droite</b> : déplacer le bloc.</li><li><b>Flèche du haut</b> : le tourner.</li><li><b>Flèche du bas</b> : le faire descendre plus vite.</li><li><b>Espace</b> : le lâcher d’un coup.</li><li><b>C</b> : le mettre en réserve, ou reprendre celui qui y est.</li></ul><p>Plus vous remplissez de lignes d’un coup, plus vous marquez de points.</p>` });
addEventListener('resize', mesurer); const sv = Pont.reprendre(); E = sv?.encours ? sv : null; mesurer();
if (E) { marquer(); if (!E.p) { const L = E.g.map((r, i) => r.every(Boolean) ? i : -1).filter(i => i >= 0); for (const i of L) { E.g.splice(i, 1); E.g.unshift(Array(COLS).fill(null)); } suivante(); } pauser(true); dessiner(); } else { E = sv ? { rythme: sv.rythme } : null; const g = E; E = { g: vide(), suite: sac(), garde: null }; dessiner(); E = g; nouvelle(true); }
requestAnimationFrame(tour);
