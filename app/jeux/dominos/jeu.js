'use strict';
const $ = s => document.querySelector(s), BUT = 100;
const TOUS = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) TOUS.push([a, b]);
const PT = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const TEINTE = ['', '#1d6fa3', '#1c7a45', '#c52338', '#7a3b94', '#b0620a', '#1d2126'];
const pts = (n, cx, cy) => PT[n].map(([x, y]) => `<circle cx="${cx + x * 13}" cy="${cy + y * 13}" r="5.600" fill="${TEINTE[n]}"/><circle cx="${cx + x * 13 - 1.500}" cy="${cy + y * 13 - 1.800}" r="1.600" fill="#fff6"/>`).join('');
const DEFS = '<defs><linearGradient id="iv" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fffef8"/><stop offset="1" stop-color="#efe3c8"/></linearGradient></defs>';
/** Domino couché [a|b] ou debout. */
const couche = (a, b) => `<svg viewBox="0 0 100 50" aria-hidden="true">${DEFS}<rect x="1" y="4" width="98" height="46" rx="8" fill="#b39f78"/><rect x="1" y="1" width="98" height="46" rx="8" fill="url(#iv)"/><path d="M50 7V41" stroke="#3a3226" stroke-width="1.600"/><circle cx="50" cy="24" r="3" fill="#d6a645" stroke="#7f5a17" stroke-width=".7"/>${pts(a, 25.500, 24)}${pts(b, 74.500, 24)}</svg>`;
const debout = (a, b) => `<svg viewBox="0 0 50 100" aria-hidden="true">${DEFS}<rect x="1" y="4" width="48" height="96" rx="8" fill="#b39f78"/><rect x="1" y="1" width="48" height="95" rx="8" fill="url(#iv)"/><path d="M7 48.500H43" stroke="#3a3226" stroke-width="1.600"/><circle cx="25" cy="48.500" r="3" fill="#d6a645" stroke="#7f5a17" stroke-width=".7"/>${pts(a, 25, 25)}${pts(b, 25, 72.500)}</svg>`;

/* ---------- Partie ---------- */
let E = null, choisi = null, minuterie = null, bulles = {}, dernier = null;
const poids = m => m.reduce((s, d) => s + d[0] + d[1], 0), garder = () => Pont.garder(E), monTour = () => E?.encours && !E.fini && E.tour === 0;
function commencer(n, force) { E = { encours: true, force, J: [{ nom: Pont.nom, avatar: Pont.avatar }, ...Kit.ADVERSAIRES.slice(0, n)].map(j => ({ ...j, score: 0 })), manche: 0, premier: null }; bulles = {}; Pont.debut(); donner(); }
function donner() {
  const s = Kit.melanger(TOUS.map(d => d.slice())), n = E.J.length === 2 ? 7 : 6; for (const j of E.J) j.main = s.splice(0, n); E.talon = s; E.chaine = []; E.bouts = null; E.passes = 0; E.manche++; E.fini = false; choisi = null; dernier = null;
  if (E.premier === null) { let m = null; E.J.forEach((j, i) => { for (const [a, b] of j.main) { const v = a === b ? 100 + a : a + b; if (!m || v > m.v) m = { v, i }; } }); E.tour = m.i; if (m.i) dire(m.i, 'commence'); } else E.tour = E.premier; tour();
}
/** Bouts où le domino peut aller : 'd' (droite), 'g' (gauche). */
const places = d => !E.bouts ? ['d'] : ['g', 'd'].filter(c => d.includes(E.bouts[c]));
const jouables = m => m.filter(d => places(d).length);
function poser(i, d, cote) {
  const j = E.J[i]; j.main = j.main.filter(x => x !== d); let [a, b] = d; if (!E.bouts) { E.bouts = { g: a, d: b }; E.chaine.push({ a, b, c: 'c' }); } else { if (a !== E.bouts[cote]) [a, b] = [b, a]; E.bouts[cote] = b; E.chaine.push({ a, b, c: cote }); }
  dernier = E.chaine.length - 1; E.passes = 0; choisi = null; Kit.bruit('pose'); if (!j.main.length) return finManche(i); E.tour = (i + 1) % E.J.length; tour();
}
function piocher(i) { const d = E.talon.pop(); E.J[i].main.push(d); Kit.bruit('prend'); return d; }
function passer(i) { E.passes++; dire(i, 'passe'); Kit.bruit('non'); if (E.passes >= E.J.length) return finManche(); E.tour = (i + 1) % E.J.length; tour(); }
function dire(i, t) { bulles[i] = t; setTimeout(() => { if (bulles[i] === t) { delete bulles[i]; joueurs(); } }, 3000); }
function tour() { garder(); dessiner(); clearTimeout(minuterie); if (E.encours && !E.fini && E.tour) minuterie = setTimeout(autre, 1150); }
function autre() {
  if (!E?.encours || E.fini || !E.tour) return; const i = E.tour, j = E.J[i], L = jouables(j.main);
  if (!L.length) { if (E.talon.length) { piocher(i); dire(i, 'pioche'); dessiner(); garder(); minuterie = setTimeout(autre, 750); return; } return passer(i); }
  let d, c; if (E.force === 'facile') { d = Kit.auHasard(L); c = Kit.auHasard(places(d)); }
  else { const note = (x, k) => { const reste = j.main.filter(y => y !== x), [a, b] = x, sortie = !E.bouts ? [a, b] : [a === E.bouts[k] ? b : a, E.bouts[k === 'g' ? 'd' : 'g']]; return a + b + (a === b ? 7 : 0) + 3 * reste.filter(y => y.some(v => sortie.includes(v))).length; }; for (const x of L) for (const k of places(x)) { const n = note(x, k); if (!d || n > d.n) d = { x, n, k }; } c = d.k; d = d.x; }
  poser(i, d, c);
}
async function finManche(g) {
  E.fini = true; clearTimeout(minuterie); const P = E.J.map(j => poids(j.main)), bloque = g === undefined; if (bloque) { const m = Math.min(...P); g = P.indexOf(m); } const gain = P.reduce((a, b) => a + b, 0) - P[g] - (bloque ? P[g] : 0); E.J[g].score += Math.max(0, gain); E.premier = g; const over = E.J[g].score >= BUT; if (over) E.encours = false; garder(); dessiner(); await Kit.attendre(700);
  const moi = g === 0; if (over) { Kit.bruit(moi ? 'gagne' : 'perd'); if (moi) Kit.fete(); Pont.fin({ gagne: moi, bonus: moi ? 20 : 8 }); } else Kit.bruit(moi ? 'bien' : 'perd');
  const titre = over ? (moi ? 'Bravo, vous avez gagné !' : `${E.J[g].nom} gagne la partie`) : moi ? 'Manche gagnée !' : `${E.J[g].nom} gagne la manche`;
  const r = await Kit.fenetre(titre, `${bloque ? '<p>Plus personne ne peut jouer : la main la plus légère l’emporte.</p>' : ''}<table><tr><th>Joueur</th><th>Reste en main</th><th>Total</th></tr>${E.J.map((j, i) => `<tr class="${i === g ? 'fort' : ''}"><td>${Kit.h(j.nom)}</td><td>${P[i]}${i === g ? ` (+${Math.max(0, gain)})` : ''}</td><td>${j.score}</td></tr>`).join('')}</table><p>Le premier à ${BUT} points gagne.</p>`, over ? [{ texte: 'Rejouer', or: true, valeur: 1 }, { texte: 'Retour à la boîte', valeur: 2 }] : [{ texte: 'Manche suivante', or: true, valeur: 0 }], { verrou: true });
  r === 2 ? Pont.retour() : r === 1 ? commencer(E.J.length - 1, E.force) : donner();
}

/* ---------- Le serpent de dominos (unité : petit côté) ---------- */
const DIR = { d: [1, 0], b: [0, 1], g: [-1, 0], h: [0, -1] }, ANG = { d: 0, b: 90, g: 180, h: 270 }, LARG = 11.500;
function tracer() {
  const P = [], bras = {}; const c0 = E.chaine[0]; if (!c0) return { P, bras }; const dbl0 = c0.a === c0.b; P.push({ x: 0, y: 0, r: dbl0 ? 90 : 0, a: c0.a, b: c0.b, k: 0 }); const d0 = dbl0 ? .5 : 1;
  bras.d = { x: d0, y: 0, dir: 'd', sens: 'd', vert: 'b', n: 0, l: dbl0 ? 1 : .5 }; bras.g = { x: -d0, y: 0, dir: 'g', sens: 'g', vert: 'h', n: 0, l: dbl0 ? 1 : .5 };
  const suite = (B, dbl) => { const len = dbl ? 1 : 2; let { x, y, dir, sens, n, l } = B, [dx, dy] = DIR[dir]; if (dx && Math.abs(x + dx * (len + .2)) > LARG && Math.sign(x) === dx) { const s = B.vert === 'b' ? 1 : -1; x -= dx * .5; y += s * l; dir = B.vert; n = 0; } else if (dy && n >= 2) { const s = -DIR[sens][0]; y -= dy * .5; x += s * l; sens = s > 0 ? 'd' : 'g'; dir = sens; n = 0; }[dx, dy] = DIR[dir]; return { x: x + dx * len / 2, y: y + dy * len / 2, r: ANG[dir] + (dbl ? 90 : 0), fin: { x: x + dx * len, y: y + dy * len, dir, sens, vert: B.vert, n: n + 1, l: dbl ? 1 : .5 } }; };
  E.chaine.slice(1).forEach((t, i) => { const s = suite(bras[t.c], t.a === t.b); P.push({ ...s, a: t.a, b: t.b, k: i + 1 }); bras[t.c] = s.fin; }); return { P, bras, suite };
}
let U = 60; const vus = new Set();
function dessinerChaine() {
  const { P, bras, suite } = tracer(), T = $('#table').getBoundingClientRect(), C = $('#chaine'); const buts = [];
  if (monTour() && choisi) { const d = E.J[0].main[choisi.i]; if (d) { if (!E.chaine.length) buts.push({ x: 0, y: 0, r: 0, c: 'd' }); else for (const c of places(d)) buts.push({ ...suite(bras[c], d[0] === d[1]), c }); } }
  const B = [...P, ...buts], m = f => B.length ? f(...B.map(p => p.x)) : 0, n = f => B.length ? f(...B.map(p => p.y)) : 0, x0 = m(Math.min) - 1.300, x1 = m(Math.max) + 1.300, y0 = n(Math.min) - 1.200, y1 = n(Math.max) + 1.200; U = Math.min(78, T.width / (x1 - x0), T.height / (y1 - y0)); C.style.setProperty('--u', U + 'px'); C.style.transform = `translate(${-(x0 + x1) / 2 * U}px,${-(y0 + y1) / 2 * U}px)`;
  if (!E.chaine.length) vus.clear();
  C.innerHTML = P.map(p => `<div class="do ${p.k === dernier && !vus.has(E.manche + '-' + p.k) ? 'neuf' : ''}" style="left:${(p.x - 1) * U}px;top:${(p.y - .5) * U}px;transform:rotate(${p.r}deg)">${couche(p.a, p.b)}</div>`).join('') + buts.map(p => `<button class="but" data-c="${p.c}" aria-label="Poser ici" style="left:${(p.x - 1) * U}px;top:${(p.y - .5) * U}px;transform:rotate(${p.r}deg)"></button>`).join(''); for (const p of P) vus.add(E.manche + '-' + p.k);
}
function joueurs() { $('#joueurs').innerHTML = E.J.slice(1).map((j, i) => `<div class="joueur ${E.tour === i + 1 && !E.fini ? 'actif' : ''}">${Kit.avatar(j.avatar, '3.200rem')}<span><b>${j.nom}</b><small>${j.score} point${j.score > 1 ? 's' : ''}</small></span><span class="dos" aria-label="${j.main.length} dominos">${'<i></i>'.repeat(j.main.length)}</span>${bulles[i + 1] ? `<div class="bulle">${bulles[i + 1]}</div>` : ''}</div>`).join(''); }
function dessiner() {
  joueurs(); const my = monTour(), M = E.J[0].main, J = my ? jouables(M) : []; $('#bas').style.setProperty('--m', Math.min(66, innerHeight * .064, ($('#main').clientWidth - 30) / (Math.max(7, M.length) * 1.200)) + 'px'); dessinerChaine();
  $('#main').innerHTML = M.map((d, i) => `<button class="md ${my ? (J.includes(d) ? 'joue' : 'non') : ''} ${choisi?.i === i ? 'choisi' : ''}" data-i="${i}" aria-label="${d[0]} et ${d[1]}">${debout(...d)}</button>`).join('');
  $('#gestes').innerHTML = my && !J.length ? (E.talon.length ? '<button class="btn or" data-g="piocher">Piocher</button><div id="etat">Aucun domino ne convient</div>' : '<button class="btn or" data-g="passer">Passer</button><div id="etat">Le talon est vide</div>') : `<div id="etat" style="font-size:1.3rem;font-weight:700">${my ? (choisi ? 'Touchez un cadre pour poser' : 'À vous de jouer') : E.fini ? '' : `${E.J[E.tour].nom} réfléchit…`}</div>`;
  Kit.score({ [Kit.h(E.J[0].nom)]: E.J[0].score, Manche: E.manche, Talon: E.talon.length });
}
function toucher(el) { if (!monTour()) return; const i = +el.dataset.i, d = E.J[0].main[i], p = places(d); if (!p.length) { Kit.bruit('non'); return Kit.message(`Il faut un ${E.bouts.g}${E.bouts.g !== E.bouts.d ? ` ou un ${E.bouts.d}` : ''}`); } if (p.length === 1 || (E.bouts && E.bouts.g === E.bouts.d && E.chaine.length === 1)) return poser(0, d, p[p.length - 1]); choisi = choisi?.i === i ? null : { i }; Kit.bruit('prend'); dessiner(); }
Kit.glisser($('#main'), '.md', {
  prendre: el => { if (!monTour() || !places(E.J[0].main[+el.dataset.i]).length) return null; const f = el.cloneNode(true); f.style.setProperty('--m', el.offsetWidth + 'px'); choisi = { i: +el.dataset.i }; dessinerChaine(); el.classList.add('ombre'); return f; },
  lacher: (x, y, el, annule) => { const t = $('#table').getBoundingClientRect(), i = +el.dataset.i, d = E.J[0].main[i]; if (!annule && y < t.bottom && choisi) { let m = null; for (const b of document.querySelectorAll('.but')) { const r = b.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (!m || q < m.q) m = { q, c: b.dataset.c }; } if (m) return poser(0, d, m.c); } choisi = null; dessiner(); }, clic: toucher
});
$('#table').addEventListener('click', e => { const b = e.target.closest('.but'); if (b && choisi) poser(0, E.J[0].main[choisi.i], b.dataset.c); });
$('#gestes').addEventListener('click', e => { const g = e.target.closest('button')?.dataset.g; if (!monTour()) return; if (g === 'piocher') { piocher(0); dessiner(); garder(); } if (g === 'passer') passer(0); });
async function nouvelle(premiere) { const r = await Kit.reglages('Dominos', [{ cle: 'n', titre: 'Adversaires', choix: [1, 2, 3].map(n => ({ valeur: n, texte: String(n), detail: Kit.ADVERSAIRES.slice(0, n).map(a => a.nom).join(', ') })) }, { cle: 'force', titre: 'Leur niveau', choix: [{ valeur: 'facile', texte: 'Tranquille' }, { valeur: 'fort', texte: 'Habitués' }] }], { n: E ? E.J.length - 1 : 1, force: E?.force || 'facile' }, 'Distribuer', '', { verrou: premiere }); if (r) { clearTimeout(minuterie); commencer(r.n, r.force); } }
Kit.barre({ titre: 'Dominos', nouvelle: () => nouvelle(false), regles: `<p>Débarrassez-vous de vos dominos avant les autres.</p><ul><li>Posez un domino dont un côté a le <b>même nombre</b> qu’un bout de la chaîne.</li><li>Si aucun ne convient, <b>piochez</b> jusqu’à pouvoir jouer. Si le talon est vide, vous passez.</li><li>Les doubles se posent en travers.</li></ul><p>Celui qui pose son dernier domino marque tous les points restés dans les mains des autres. Si tout est bloqué, la main la plus légère gagne. Le premier à ${BUT} points remporte la partie.</p>` });
addEventListener('resize', () => E?.chaine && dessiner()); E = Pont.reprendre(); if (E?.encours && E.J && !E.fini) { dessiner(); if (E.tour) minuterie = setTimeout(autre, 1150); } else if (E?.encours && E.fini) donner(); else nouvelle(true);
