'use strict';
/* Mahjong : on vide le plateau en retirant les tuiles par paires.
   Chaque plateau est construit à l'envers (on retire des paires libres et on leur donne la même image) : il a donc toujours une solution. */
const $ = s => document.querySelector(s);

/* ---------- Images des tuiles ---------- */
const TR = 'M0-11C-6-11-7-5-4-2C-13-4-14 8-7 8Q-4 8-1 5Q-1 9-5 11H5Q1 9 1 5Q4 8 7 8C14 8 13-4 4-2C7-5 6-11 0-11Z', CA = 'M0-12 9 0 0 12-9 0Z';
const FACES = [];
for (const [s, c, d] of [['t', '#1b4f9f', TR], ['k', '#c52338', CA]]) for (let n = 2; n <= 10; n++) FACES.push({ id: s + n, nom: `${n} de ${s === 't' ? 'trèfle' : 'carreau'}`, svg: `<text x="0" y="0" font-size="${n === 10 ? 52 : 58}" font-family="Fraunces,Georgia,serif" font-weight="700" text-anchor="middle" letter-spacing="-3" fill="${c}">${n}</text><path transform="translate(0 30) scale(1.9)" d="${d}" fill="${c}"/>` });
const R = '#b5262b', B = '#15577e', V = '#1c7a45', O = '#b26a0c', M = '#6c3a86';
const DESSINS = { lion: R, lotus: V, balance: B, cle: O, tortue: V, cygne: B, rose: R, lune: '#33488f', couronne: O, dauphin: B, cerise: R, hibou: '#7a4a22', theiere: M, soleil: O, lapin: '#5a6470', amphore: B, centaure: V, scorpion: M, poissons: B, ancre: '#33488f', plume: V, raisin: M, gland: '#7a4a22', champignon: R, elephant: '#5a6470', escargot: V, renard: '#c2431d', chat: '#2e2a28', belier: R, cheval: '#7a4a22', cerf: '#7a4a22', colombe: B, tournesol: O, poire: V, fraise: R, palmier: V, ecureuil: '#c2431d', hippocampe: B, canard: O, coq: R, parapluie: M, moulin: B, violon: '#7a4a22', voilier: B, sapin: V, feuille: O, carotte: '#c2431d', grenouille: V, perroquet: R, libellule: B, coccinelle: R, marguerite: M, phare: '#33488f', tasse: '#7a4a22' };
for (const [k, c] of Object.entries(DESSINS)) FACES.push({ id: k, nom: k, svg: `<g transform="translate(-36 -38) scale(.1406)" color="${c}">${ICONES_TUILES[k]}</g>` });
const FACE = Object.fromEntries(FACES.map(f => [f.id, f]));
const dessin = id => `<svg viewBox="-40 -50 80 100" aria-hidden="true">${FACE[id].svg}</svg>`;

/* ---------- Plateaux : chaque forme dit quelles cases (x, y) sont remplies ---------- */
const FORMES = [
  (x, y, L, H) => true,
  (x, y, L, H) => Math.abs(x - (L - 1) / 2) / (L / 2) + Math.abs(y - (H - 1) / 2) / (H / 2) < 1.28,                         // losange
  (x, y, L, H) => y < H / 2 || Math.abs(x - (L - 1) / 2) > L * .18,                                                          // arche
  (x, y, L, H) => Math.abs(x - (L - 1) / 2) > L * .22 || (y > H * .25 && y < H * .75),                                      // pont
  (x, y, L, H) => !(Math.abs(x - (L - 1) / 2) < L * .17 && Math.abs(y - (H - 1) / 2) < H * .22),                             // anneau
  (x, y, L, H) => Math.abs(x - (L - 1) / 2) <= L * (.2 + .32 * Math.abs(y - (H - 1) / 2) / (H / 2)) + .3,                    // sablier
  (x, y, L, H) => Math.hypot((x - (L - 1) / 2) / (L / 2), (y - (H - 1) / 2) / (H / 2)) < 1.03,                               // ovale
  (x, y, L, H) => Math.abs(x - (L - 1) / 2) < L * .2 || Math.abs(y - (H - 1) / 2) < H * .26,                                 // croix
  (x, y, L, H) => y >= H - 1 - Math.floor((L / 2 - Math.abs(x - (L - 1) / 2)) * H / (L / 2)),                                // pyramide
  (x, y, L, H) => (Math.floor(Math.abs(x - (L - 1) / 2) + .5) % 3 !== 2) || y === Math.floor(H / 2)                          // colonnes
];
function alea(graine) { let a = graine * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const chevauche = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
/** Positions en demi-tuiles : une tuile couvre 2 × 2 demi-cases. */
function batir(niveau) {
  const r = alea(niveau + 11), grand = Math.min(1, niveau / 28), L = Math.round(6 + grand * 5 + r() * 1.4), H = Math.round(3.6 + grand * 2 + r() * .8), etages = Math.min(5, 2 + Math.floor(niveau / 5 + r() * 1.3));
  const cible = Math.min(132, 22 + niveau * 4 + Math.floor(r() * 10)), forme = niveau === 1 ? FORMES[0] : FORMES[Math.floor(r() * FORMES.length)];
  let T = [], sous = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) if (forme(x, y, L, H)) sous.push({ x: 2 * x, y: 2 * y, z: 0 });
  T.push(...sous); const axe = 2 * L - 2;
  for (let z = 1; z < etages && T.length < cible; z++) {
    const dx = r() < .5 ? 1 : 0, dy = r() < .6 ? 1 : 0, garde = .62 + r() * .35, motif = FORMES[Math.floor(r() * FORMES.length)], ici = [];
    for (let y = dy; y <= 2 * H - 2; y += 2) for (let x = (dx ? 1 : 0); x <= axe / 2; x += 2) {
      const sym = [{ x, y, z }]; if (axe - x !== x) { if (axe - x - x < 2) continue; sym.push({ x: axe - x, y, z }); }
      // Posée seulement si le dessous la porte entièrement.
      const portee = p => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => sous.some(s => p.x + a >= s.x && p.x + a < s.x + 2 && p.y + b >= s.y && p.y + b < s.y + 2));
      if (sym.every(portee) && motif(x / 2, y / 2, L, H) && r() < garde && !ici.some(t => sym.some(p => chevauche(p, t)))) ici.push(...sym);
    }
    if (!ici.length) break; T.push(...ici); sous = ici;
  }
  while (T.length > cible + 8 || T.length % 2) {                                   // on allège par le haut, en gardant la symétrie
    const libres = T.filter(t => !T.some(u => u.z > t.z && chevauche(u, t))), seuls = libres.filter(t => 2 * t.x === axe);
    const t = T.length % 2 && seuls.length ? seuls[0] : libres[Math.floor(r() * libres.length)], m = T.find(u => u.z === t.z && u.y === t.y && u.x === axe - t.x);
    T = T.filter(u => u !== t && (u !== m || (T.length % 2 === 1 && !seuls.length)));
  }
  return T.map((t, i) => ({ ...t, i }));
}

/* ---------- Règles ---------- */
let E = null;     // { mode, niveau, tuiles:[{x,y,z,i,f,etat}], reserve:[i], places, melanges, conseils, annules, histoire }
const dessus = (t, L) => L.some(u => u.z > t.z && chevauche(u, t));
const libreDans = (t, L, mode) => !dessus(t, L) && (mode === 'reserve' || !L.some(u => u.z === t.z && u.x === t.x - 2 && Math.abs(u.y - t.y) < 2) || !L.some(u => u.z === t.z && u.x === t.x + 2 && Math.abs(u.y - t.y) < 2));
const surPlateau = () => E.tuiles.filter(t => t.etat === 'plateau');
const libre = t => t.etat === 'plateau' && libreDans(t, surPlateau(), E.mode);
/** Donne les images en rejouant une solution au hasard. attente : images de la réserve à qui il manque leur sœur. */
function distribuer(liste, mode, faces, attente = []) {
  for (let essai = 0; essai < 300; essai++) {
    let L = liste.slice(), donne = new Map(), ok = true, k = 0; const sac = Kit.melanger(faces.slice());
    const prendre = () => { const F = L.filter(t => libreDans(t, L, mode)); if (!F.length) return null; F.sort((a, b) => b.z - a.z + (Math.random() - .5) * (2 + essai / 40)); const t = F[0 | Math.random() * Math.min(F.length, 6)]; return t; };
    for (const f of attente) { const t = prendre(); if (!t) { ok = false; break; } donne.set(t, f); L = L.filter(u => u !== t); }
    while (ok && L.length) {
      const F = L.filter(t => libreDans(t, L, mode)); if (F.length < (mode === 'reserve' ? 1 : 2)) { ok = false; break; }
      const a = prendre(); const reste = L.filter(u => u !== a), G = (mode === 'reserve' ? reste.filter(t => libreDans(t, reste, mode)) : F.filter(u => u !== a)); if (!G.length) { ok = false; break; }
      const b = Kit.auHasard(G), f = sac[k++ % sac.length]; donne.set(a, f); donne.set(b, f); L = L.filter(u => u !== a && u !== b);
    }
    if (ok) { for (const [t, f] of donne) t.f = f; return true; }
  }
  return false;
}
function commencer(mode, niveau) {
  const r = alea(niveau * 7 + 3); let T = batir(niveau); const n = Math.max(5, Math.min(FACES.length, Math.round(T.length / (niveau < 6 ? 4.6 : 3.4))));
  const choix = FACES.map(f => f.id).sort(() => r() - .5).slice(0, n), faces = Array.from({ length: T.length / 2 }, (_, i) => choix[i % n]);
  let g = niveau; while (!distribuer(T, mode, faces)) { g += 1000; T = batir(g); while (faces.length < T.length / 2) faces.push(choix[faces.length % n]); }
  T.forEach(t => { t.etat = 'plateau'; });
  E = { encours: true, mode, niveau, tuiles: T, reserve: [], places: 4, melanges: 3, conseils: 5, annules: 10, histoire: [], niveaux: { ...(E?.niveaux || {}), [mode]: niveau } };
  Pont.debut(); construire(); garder();
}
const garder = () => Pont.garder(E);

/* ---------- Affichage ---------- */
let L = 70, H = 92, choisie = null, occupe = false; const els = new Map();
function construire() {
  $('#tuiles').replaceChildren(); els.clear(); choisie = null; occupe = false; $('#jeu').classList.toggle('classique', E.mode === 'classique');
  for (const t of E.tuiles.slice().sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) { const b = document.createElement('button'); b.className = 't'; b.dataset.i = t.i; b.setAttribute('aria-label', FACE[t.f].nom); b.innerHTML = dessin(t.f); if (t.etat === 'partie') b.hidden = true; els.set(t.i, b); $('#tuiles').append(b); }
  mesurer(); dessinerOutils();
}
let ox = 0, oy = 0, ep = 7;
function mesurer() {
  if (!E) return; const T = E.tuiles, mx = Math.max(...T.map(t => t.x)) + 2, nx = Math.min(...T.map(t => t.x)), my = Math.max(...T.map(t => t.y)) + 2, ny = Math.min(...T.map(t => t.y)), ze = Math.max(...T.map(t => t.z));
  const j = $('#jeu').getBoundingClientRect(), haut = j.height; H = Math.min(104, haut * .125); L = H * .77; dessinerReserve();
  const p = $('#plateau').getBoundingClientRect(), lar = p.width - 20, hau = p.height - 26; ep = 7;
  L = Math.min(118, (lar - ze * ep) / ((mx - nx) / 2), (hau - ze * ep) / ((my - ny) / 2) * .78); H = L / .78;
  ox = p.left - j.left + (p.width - (mx - nx) / 2 * L + ze * ep) / 2 - nx / 2 * L; oy = p.top - j.top + (p.height - (my - ny) / 2 * H + ze * ep) / 2 - ny / 2 * H - 4;
  $('#tuiles').style.setProperty('--l', L - 2 + 'px'); $('#tuiles').style.setProperty('--h', H - 2 + 'px'); placer();
}
function dessinerReserve() {
  const z = $('#reserve'); let t = ''; for (let i = 0; i < E.places; i++) t += `<div class="place" style="width:${L}px;height:${H}px"></div>`;
  if (E.places < 5) t += `<button class="place cadenas" style="width:${L}px;height:${H}px" title="Ouvrir une case de plus" aria-label="Ouvrir une case de plus">${Kit.icone('plus', 30)}</button>`;
  z.innerHTML = t; z.querySelector('.cadenas')?.addEventListener('click', () => { E.places = 5; Kit.bruit('bonus'); mesurer(); garder(); Kit.message('Une case de plus dans la réserve'); });
}
function placer() {
  const P = surPlateau(), j = $('#jeu').getBoundingClientRect();
  for (const t of E.tuiles) {
    const b = els.get(t.i); b.style.pointerEvents = t.etat === 'plateau' ? '' : 'none'; if (t.etat === 'partie') continue;
    if (t.etat === 'plateau') { const l = libreDans(t, P, E.mode); b.classList.toggle('bloquee', !l); b.tabIndex = l ? 0 : -1; b.style.zIndex = t.z * 400 + t.y * 12 + t.x; b.style.transform = `translate(${ox + t.x / 2 * L - t.z * ep}px,${oy + t.y / 2 * H - t.z * ep}px)`; }
    else { const k = E.reserve.indexOf(t.i), c = $('#reserve').children[k]; if (!c) continue; const r = c.getBoundingClientRect(), e = r.width / (L - 2) * .93; b.classList.remove('bloquee'); b.tabIndex = -1; b.style.zIndex = 9000 + k; b.style.transform = `translate(${r.left - j.left + r.width / 2 - (L - 2) / 2 - 2}px,${r.top - j.top + r.height / 2 - (H - 2) / 2 - 2}px) scale(${e})`; }
  }
  Kit.score({ Niveau: E.niveau, Tuiles: P.length + E.reserve.length });
}
function dessinerOutils() {
  const o = [['annuler', 'Annuler', E.annules, E.histoire.length], ['idee', 'Conseil', E.conseils, 1], ['melanger', 'Mélanger', E.melanges, 1]];
  $('#outils').innerHTML = o.map(([i, t, n, ok]) => `<button data-o="${i}" ${n && ok ? '' : 'disabled'}>${Kit.icone(i, 30)}${t}<i>${n}</i></button>`).join('');
}
const calmer = () => document.querySelectorAll('.conseil').forEach(b => b.classList.remove('conseil'));

/* ---------- Jouer ---------- */
async function toucher(t) {
  if (occupe || !E.encours) return; calmer(); const b = els.get(t.i);
  if (!libre(t)) { if (t.etat === 'plateau') { Kit.bruit('non'); b.classList.add('non'); setTimeout(() => b.classList.remove('non'), 260); } return; }
  if (E.mode === 'classique') {
    if (choisie === t) { choisie = null; b.classList.remove('choisie'); return; }
    if (choisie && choisie.f === t.f) { const a = choisie; choisie = null; els.get(a.i).classList.remove('choisie'); E.histoire.push([a.i, t.i]); retirer(a, t); return; }
    if (choisie) els.get(choisie.i).classList.remove('choisie'); choisie = t; b.classList.add('choisie'); Kit.bruit('prend'); return;
  }
  Kit.bruit('prend'); const soeur = E.reserve.find(i => E.tuiles[i].f === t.f);
  t.etat = 'reserve'; E.reserve.push(t.i); E.histoire.push([t.i]);
  if (soeur !== undefined) { occupe = true; if (E.reserve.length > E.places) { /* la sœur est déjà là : la paire part aussitôt */ } placer(); await Kit.attendre(270); occupe = false; E.histoire[E.histoire.length - 1].push(soeur); E.reserve = E.reserve.filter(i => i !== t.i && i !== soeur); retirer(t, E.tuiles[soeur]); return; }
  placer(); dessinerOutils(); garder();
  if (E.reserve.length >= E.places) setTimeout(perdu, 420);
}
function retirer(a, b) {
  Kit.bruit('paire'); for (const t of [a, b]) { t.etat = 'partie'; const e = els.get(t.i); e.classList.add('part'); e.style.transform += ' scale(1.35)'; setTimeout(() => { if (t.etat === 'partie') e.hidden = true; }, 230); }
  placer(); dessinerOutils(); garder();
  if (!surPlateau().length && !E.reserve.length) return setTimeout(gagne, 380);
  if (E.mode === 'classique' && !paire()) setTimeout(bloque, 500);
}
function paire() {
  const F = surPlateau().filter(libre);
  for (const i of E.reserve) { const t = F.find(u => u.f === E.tuiles[i].f); if (t) return [t]; }
  for (const a of F) { const b = F.find(u => u !== a && u.f === a.f); if (b) return [a, b]; }
  return null;
}
function conseil() {
  if (!E.conseils || occupe) return; let p = paire();
  if (!p && E.mode === 'reserve') {         // pas de paire visible : la tuile libre qui découvre le plus vite une sœur
    const P = surPlateau(), F = P.filter(libre); let m = null; for (const a of F) { const reste = P.filter(u => u !== a), dec = reste.filter(u => libreDans(u, reste, E.mode)), n = dec.some(u => u.f === a.f) ? 3 : dec.some((u, i) => dec.slice(i + 1).some(v => v.f === u.f) || E.reserve.some(k => E.tuiles[k].f === u.f)) ? 2 : P.filter(u => u.z < a.z && chevauche(u, a)).length / 10; if (!m || n > m.n) m = { a, n }; } if (m) p = [m.a];
  }
  if (!p) return bloque(); E.conseils--; calmer(); for (const t of p) els.get(t.i).classList.add('conseil'); Kit.bruit('bonus'); dessinerOutils(); garder();
}
function annuler(gratuit) {
  if (occupe || !E.histoire.length || (!E.annules && !gratuit)) return; const h = E.histoire.pop(), t = E.tuiles[h[0]]; if (!gratuit) E.annules--; if (choisie) { els.get(choisie.i).classList.remove('choisie'); choisie = null; } calmer();
  for (const i of h) { const e = els.get(i); e.hidden = false; void e.offsetWidth; e.classList.remove('part'); }
  t.etat = 'plateau'; E.reserve = E.reserve.filter(i => i !== t.i); if (h.length > 1) { const s = E.tuiles[h[1]]; if (E.mode === 'classique') s.etat = 'plateau'; else { s.etat = 'reserve'; E.reserve.push(s.i); } }
  Kit.bruit('carte'); placer(); dessinerOutils(); garder();
}
function melanger() {
  if (!E.melanges || occupe) return; const P = surPlateau(), attente = E.reserve.map(i => E.tuiles[i].f), compte = {}; for (const t of P) compte[t.f] = (compte[t.f] || 0) + 1; for (const f of attente) compte[f]--;
  const faces = Object.entries(compte).flatMap(([f, n]) => Array(Math.max(0, n >> 1)).fill(f));
  if (!distribuer(P, E.mode, faces, attente)) return Kit.message('Impossible de mélanger davantage');
  E.melanges--; E.histoire = []; if (choisie) { els.get(choisie.i).classList.remove('choisie'); choisie = null; } calmer(); Kit.bruit('carte');
  for (const t of P) { const e = els.get(t.i); e.innerHTML = dessin(t.f); e.setAttribute('aria-label', FACE[t.f].nom); e.animate([{ rotate: '0deg', opacity: .2 }, { rotate: '360deg', opacity: 1 }], { duration: 380, delay: Math.random() * 120 }); } placer(); dessinerOutils(); garder();
}
async function gagne() {
  E.encours = false; const n = E.niveau; Kit.fete(); Kit.bruit('gagne'); Pont.fin({ gagne: true, score: n, bonus: E.tuiles.length / 4 }); E.niveau = n + 1; E.niveaux[E.mode] = n + 1; E.termine = true; garder();
  const r = await Kit.fenetre('Plateau terminé !', `<p class="gros">Niveau ${n} réussi</p><p>Le niveau ${n + 1} vous attend.</p>`, [{ texte: 'Niveau suivant', or: true, valeur: 1 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); r === 2 ? Pont.retour() : commencer(E.mode, n + 1);
}
async function perdu() {
  if (!E.encours || E.reserve.length < E.places) return; Kit.bruit('perd'); const b = [];
  if (E.places < 5) b.push({ texte: 'Ouvrir une case de plus', or: true, valeur: 'case' }); b.push({ texte: 'Revenir trois coups en arrière', or: !b.length, valeur: 'arriere' }, { texte: 'Recommencer ce plateau', valeur: 'encore' });
  const r = await Kit.fenetre('La réserve est pleine', '<p>Plus aucune place pour une nouvelle tuile. Pas d’inquiétude, rien n’est perdu :</p>', b, { verrou: true });
  if (r === 'case') { E.places = 5; mesurer(); garder(); } else if (r === 'arriere') { for (let i = 0; i < 3; i++) annuler(true); } else recommencer();
}
async function bloque() {
  const b = []; if (E.melanges) b.push({ texte: 'Mélanger les tuiles', or: true, valeur: 'm' }); if (E.histoire.length) b.push({ texte: 'Revenir trois coups en arrière', valeur: 'a', or: !b.length }); b.push({ texte: 'Recommencer ce plateau', valeur: 'r' });
  const r = await Kit.fenetre('Plus de paire possible', '<p>Aucune tuile libre ne va avec une autre.</p>', b, { verrou: true }); if (r === 'm') melanger(); else if (r === 'a') { for (let i = 0; i < 3; i++) annuler(true); } else recommencer();
}
const recommencer = () => commencer(E.mode, E.niveau);

/* ---------- Démarrage ---------- */
async function nouvelle(premiere) {
  const nv = E?.niveaux || {}; const r = await Kit.reglages('Mahjong', [{ cle: 'mode', titre: 'Façon de jouer', choix: [{ valeur: 'reserve', texte: 'Avec réserve', detail: `Niveau ${nv.reserve || 1}` }, { valeur: 'classique', texte: 'Classique', detail: `Niveau ${nv.classique || 1}` }] }], { mode: E?.mode || 'reserve' }, 'Jouer', '<p><b>Avec réserve</b> : touchez les tuiles claires, elles vont attendre leur sœur dans la réserve.<br><b>Classique</b> : touchez deux tuiles identiques qui ont un côté libre.</p>', { verrou: premiere });
  if (r) commencer(r.mode, nv[r.mode] || 1);
}
Kit.barre({
  titre: 'Mahjong', nouvelle: () => nouvelle(false), regles: `<p>Videz le plateau en retirant les tuiles deux par deux. Une tuile grisée est bloquée : retirez d’abord celles qui la gênent.</p>
  <h3>Avec réserve</h3><p>Touchez une tuile claire : elle part dans la réserve, en haut. Dès que deux tuiles identiques s’y trouvent, elles disparaissent. Si toutes les cases sont prises, la partie s’arrête. Le bouton ＋ ouvre une case de plus.</p>
  <h3>Classique</h3><p>Touchez deux tuiles identiques. Chacune doit n’avoir rien au-dessus d’elle et avoir son côté gauche ou droit libre.</p>
  <h3>Les aides</h3><p><b>Annuler</b> reprend le dernier coup, <b>Conseil</b> fait briller une bonne tuile, <b>Mélanger</b> redistribue les images. Chaque plateau a toujours une solution.</p>` });
$('#tuiles').addEventListener('click', e => { const b = e.target.closest('.t'); if (b) toucher(E.tuiles[+b.dataset.i]); });
$('#outils').addEventListener('click', e => { const o = e.target.closest('button')?.dataset.o; if (o === 'annuler') annuler(); if (o === 'idee') conseil(); if (o === 'melanger') melanger(); });
addEventListener('resize', mesurer); document.fonts?.ready.then(mesurer);
E = Pont.reprendre();
if (E?.encours && E.tuiles) { construire(); if (E.reserve.length >= E.places) perdu(); else if (E.mode === 'classique' && !paire()) bloque(); }
else if (E?.termine) commencer(E.mode, E.niveau); else nouvelle(true);
