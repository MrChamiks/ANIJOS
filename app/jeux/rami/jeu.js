'use strict';
const $ = s => document.querySelector(s), { JOKER, coul, nb, somme, combinaison, ranger, coup } = Rami;
const COUL = ['#1d55b3', '#cf2a2a', '#1d2126', '#c9730a'], NOMC = ['bleu', 'rouge', 'noir', 'orange'];
const SIGNE = ['<circle cx="10" cy="10" r="7"/>', '<path d="M10 2 18 17H2Z"/>', '<rect x="3" y="3" width="14" height="14" rx="1.500"/>', '<path d="M10 1 19 10 10 19 1 10Z"/>'];
const ETOILE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l4.900 11 12 1.300-9 8 2.600 11.700L20 29l-10.500 6 2.600-11.700-9-8 12-1.300Z" fill="#cf2a2a"/><circle cx="16" cy="18" r="1.700" fill="#fff"/><circle cx="24" cy="18" r="1.700" fill="#fff"/><path d="M14.500 22.500q5.500 5 11 0" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round"/></svg>';
const tuile = (t, cl = '') => JOKER(t) ? `<button class="tu joker ${cl}" data-t="${t}" aria-label="Joker">${ETOILE}</button>` : `<button class="tu ${cl}" data-t="${t}" style="--c:${COUL[coul(t)]}" aria-label="${nb(t)} ${NOMC[coul(t)]}">${nb(t)}<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">${SIGNE[coul(t)]}</svg></button>`;

/* ---------- Partie ---------- */
let E = null, choix = new Set(), fraiches = new Set(), minuterie = null, bulles = {};
const AVIS = { facile: 'Débutants', moyen: 'Habitués', fort: 'Champions' };
function commencer(nbAdv, force) {
  const sac = Kit.melanger([...Array(106).keys()]), J = [{ nom: Pont.nom, avatar: Pont.avatar }, ...Kit.ADVERSAIRES.slice(0, nbAdv)].map(j => ({ ...j, main: sac.splice(0, 14), ouvert: false }));
  E = { encours: true, force, sac, J, table: [], tour: Kit.hasard(J.length), passes: 0, tri: 'couleur' }; choix.clear(); fraiches.clear(); bulles = {}; Pont.debut(); debutTour();
}
const moi = () => E.J[0], garder = () => Pont.garder(E), monTour = () => E?.encours && E.tour === 0;
function debutTour() { E.avant = { table: E.table.map(c => c.slice()), main: moi().main.slice() }; garder(); dessiner(); clearTimeout(minuterie); if (E.encours && E.tour) minuterie = setTimeout(jouerAutre, 1300); else if (E.encours) { Kit.bruit('clic'); } }
const posees = () => E.avant.main.filter(t => !moi().main.includes(t));
function suivant() { E.tour = (E.tour + 1) % E.J.length; choix.clear(); debutTour(); }
function dire(i, t) { bulles[i] = t; setTimeout(() => { if (bulles[i] === t) { delete bulles[i]; dessinerJoueurs(); } }, 3600); }

function jouerAutre() {
  if (!E?.encours || !E.tour) return; const j = E.J[E.tour], paresse = E.force === 'facile' && Math.random() < .22;
  let r = paresse ? null : coup(E.table, j.main, j.ouvert, E.force === 'fort'); if (!r && j.ouvert && E.force === 'moyen') r = coup(E.table, j.main, true, true);
  if (r) { const cles = new Map(r.combis.map(c => [c.slice().sort().join(), c])); const T = []; for (const c of E.table) { const k = c.slice().sort().join(); if (cles.has(k)) { T.push(c); cles.delete(k); } } E.table = [...T, ...[...cles.values()].map(c => combinaison(c).ids)]; j.main = j.main.filter(t => !r.posees.includes(t)); j.ouvert = true; fraiches = new Set(r.posees); E.passes = 0; dire(E.tour, `pose ${r.posees.length} tuile${r.posees.length > 1 ? 's' : ''}`); Kit.bruit('pose'); if (!j.main.length) return fin(E.tour); }
  else if (E.sac.length) { j.main.push(E.sac.pop()); E.passes = 0; fraiches.clear(); dire(E.tour, 'pioche'); Kit.bruit('prend'); } else { E.passes++; fraiches.clear(); dire(E.tour, 'passe'); if (E.passes >= E.J.length) return fin(); }
  suivant();
}

/* ---------- Gestes du joueur ---------- */
const sortir = t => { moi().main = moi().main.filter(x => x !== t); E.table = E.table.map(c => c.filter(x => x !== t)).filter(c => c.length); };
function nettoyer() { E.table = E.table.flatMap(c => combinaison(c) ? [combinaison(c).ids] : ranger(c)); }
function poser(ts, cible) {
  if (!monTour() || !ts.length) return; if (!moi().ouvert && (cible || ts.some(t => E.avant.table.flat().includes(t)))) { const vieux = cible && cible.some(t => E.avant.table.flat().includes(t)); if (vieux || ts.some(t => E.avant.table.flat().includes(t))) { Kit.bruit('non'); return Kit.message('Posez d’abord vos 30 points avec vos propres tuiles'); } }
  const c = cible ? E.table.find(x => x[0] === cible[0]) : null; if (c && ts.every(t => c.includes(t))) return; const id = c?.find(t => !ts.includes(t)); for (const t of ts) sortir(t); const d = id !== undefined ? E.table.findIndex(x => x.includes(id)) : -1; if (d >= 0) E.table.splice(d, 1, ...ranger([...E.table[d], ...ts])); else E.table.push(...ranger(ts)); nettoyer(); choix.clear(); Kit.bruit('pose'); dessiner(); garder();
}
function rendre(ts) { ts = ts.filter(t => E.avant.main.includes(t) && !moi().main.includes(t)); if (!ts.length) { if (monTour()) { Kit.bruit('non'); Kit.message('Cette tuile reste sur la table'); } return; } for (const t of ts) sortir(t); moi().main.push(...ts); nettoyer(); choix.clear(); Kit.bruit('prend'); dessiner(); garder(); }
function reprendre() { E.table = E.avant.table.map(c => c.slice()); moi().main = E.avant.main.slice(); choix.clear(); Kit.bruit('carte'); dessiner(); garder(); }
function valider() {
  const p = posees(); if (!p.length) return; if (!E.table.every(c => combinaison(c))) { Kit.bruit('non'); return Kit.message('Les groupes en rouge ne sont pas complets', 3400); }
  if (!moi().ouvert) { const v = E.table.filter(c => c.some(t => p.includes(t))).reduce((s, c) => s + combinaison(c).valeur, 0); if (v < 30) { Kit.bruit('non'); return Kit.message(`Il faut au moins 30 points pour commencer : vous en avez ${v}`, 3800); } moi().ouvert = true; }
  E.passes = 0; fraiches.clear(); Kit.bruit('bien'); if (!moi().main.length) return fin(0); suivant();
}
async function piocher() {
  if (!monTour()) return; if (posees().length) reprendre(); if (E.sac.length) { const t = E.sac.pop(); moi().main.push(t); E.passes = 0; fraiches = new Set([t]); Kit.bruit('prend'); } else { E.passes++; if (E.passes >= E.J.length) return fin(); } suivant();
}
function conseil() {
  const a = E.avant, r = coup(a.table, a.main, moi().ouvert, false) || (moi().ouvert ? coup(a.table, a.main, true, true) : null); if (!r) { Kit.message(E.sac.length ? 'Rien à poser cette fois : piochez une tuile' : 'Rien à poser : passez votre tour', 3400); return; }
  E.table = r.combis.map(c => combinaison(c).ids); moi().main = a.main.filter(t => !r.posees.includes(t)); choix.clear(); Kit.bruit('bonus'); dessiner(); garder(); Kit.message('Voici un coup possible. Validez-le, ou reprenez vos tuiles.', 4200);
}
async function fin(gagnant) {
  E.encours = false; clearTimeout(minuterie); const pts = E.J.map(j => somme(j.main)); if (gagnant === undefined) gagnant = pts.indexOf(Math.min(...pts)); const g = gagnant === 0, total = pts.reduce((a, b) => a + b, 0) - pts[gagnant]; garder(); dessiner(); Kit.bruit(g ? 'gagne' : 'perd'); if (g) Kit.fete(); Pont.fin({ gagne: g, score: g ? total : undefined, bonus: g ? 25 : 8 });
  const r = await Kit.fenetre(g ? 'Bravo, vous avez gagné !' : `${E.J[gagnant].nom} a gagné`, `<table><tr><th>Joueur</th><th>Tuiles restantes</th><th>Points en main</th></tr>${E.J.map((j, i) => `<tr class="${i === gagnant ? 'fort' : ''}"><td>${Kit.h(j.nom)}</td><td>${j.main.length}</td><td>${pts[i]}</td></tr>`).join('')}</table>`, [{ texte: 'Rejouer', or: true, valeur: 1 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); r === 2 ? Pont.retour() : commencer(E.J.length - 1, E.force);
}

/* ---------- Affichage ---------- */
function dessinerJoueurs() { $('#joueurs').innerHTML = E.J.slice(1).map((j, i) => `<div class="joueur ${E.tour === i + 1 && E.encours ? 'actif' : ''}">${Kit.avatar(j.avatar, '3.200rem')}<span><b>${j.nom}</b><small>${j.main.length} tuile${j.main.length > 1 ? 's' : ''}</small></span>${bulles[i + 1] ? `<div class="bulle">${bulles[i + 1]}</div>` : ''}</div>`).join(''); }
const trier = L => L.slice().sort((a, b) => JOKER(a) - JOKER(b) || (E.tri === 'couleur' ? coul(a) - coul(b) || nb(a) - nb(b) : nb(a) - nb(b) || coul(a) - coul(b)) || a - b);
function dessiner() {
  dessinerJoueurs(); const p = new Set(posees()), T = $('#table'), R = T.getBoundingClientRect(), main = trier(moi().main);
  T.innerHTML = E.table.map((c, i) => `<div class="combi ${combinaison(c) ? '' : 'faux'}" data-c="${i}">${c.map(t => tuile(t, (p.has(t) && E.tour === 0 ? 'neuve ' : '') + (choix.has(t) ? 'choisie ' : '') + (fraiches.has(t) ? 'fraiche' : ''))).join('')}</div>`).join('') || `<div class="aide">${monTour() ? 'Choisissez au moins trois tuiles qui vont ensemble,<br>puis touchez la table pour les poser.' : 'La table est vide.'}</div>`;
  let t = Math.min(74, innerHeight * .07); for (; t > 22; t -= 1.500) { T.style.setProperty('--t', t + 'px'); if (T.scrollHeight <= T.clientHeight + 1) break; }
  const M = $('#main'), w = M.clientWidth - 26; let m = Math.min(66, innerHeight * .066); while (m > 26 && Math.ceil(main.length / Math.floor(w / (m * 1.06 + 2.500))) > 2) m -= 1; M.style.setProperty('--m', m + 'px'); M.parentNode.style.setProperty('--m', Math.min(66, innerHeight * .066) + 'px');
  M.innerHTML = main.map(t => tuile(t, (choix.has(t) ? 'choisie ' : '') + (fraiches.has(t) ? 'fraiche' : ''))).join('');
  const my = monTour(), n = p.size, b = (a, t, ok, c = '') => `<button class="btn ${c}" data-g="${a}" ${ok ? '' : 'disabled'}>${t}</button>`;
  $('#gestes').innerHTML = (n ? b('valider', 'Valider', my, 'or grand') + b('reprendre', 'Reprendre mes tuiles', my, 'grand') : b('piocher', E.sac.length ? 'Piocher' : 'Passer', my, 'or grand')) + b('conseil', Kit.icone('idee') + 'Conseil', my) + b('tri', Kit.icone('trier') + (E.tri === 'couleur' ? 'Par nombre' : 'Par couleur'), true);
  Kit.score({ [my ? 'À vous de jouer' : E.encours ? `Au tour de ${E.J[E.tour].nom}` : 'Partie finie']: '', Pioche: E.sac.length });
}
/* ---------- Souris et doigts ---------- */
const deTable = el => el.closest('#table');
function toucher(el) {
  const t = +el.dataset.t; if (!monTour()) return;
  if (deTable(el) && choix.size && !choix.has(t)) { const c = E.table[+el.closest('.combi').dataset.c]; const ts = [...choix]; if (!ts.some(x => c.includes(x))) return poser(ts, c); }
  choix.has(t) ? choix.delete(t) : choix.add(t); Kit.bruit('prend'); dessiner();
}
for (const z of ['#table', '#main']) Kit.glisser($(z), '.tu', {
  prendre: el => { if (!monTour()) return null; const f = el.cloneNode(true); f.style.setProperty('--t', el.offsetWidth + 'px'); el.classList.add('ombre'); return f; },
  survol: (x, y) => { const e = document.elementFromPoint(x, y); document.querySelectorAll('.cible').forEach(c => c.classList.remove('cible')); (e?.closest('.combi') || e?.closest('#table'))?.classList.add('cible'); },
  lacher: (x, y, el, annule) => { document.querySelectorAll('.cible').forEach(c => c.classList.remove('cible')); const t = +el.dataset.t, ts = choix.has(t) && choix.size > 1 ? [...choix] : [t], e = document.elementFromPoint(x, y); if (annule || !e) return dessiner(); const c = e.closest('.combi'); if (c) poser(ts, E.table[+c.dataset.c]); else if (e.closest('#table')) poser(ts); else if (e.closest('#main') && deTable(el)) rendre(ts); dessiner(); },
  clic: toucher
});
$('#table').addEventListener('click', e => { if (!e.target.closest('.tu') && choix.size) { const c = e.target.closest('.combi'); poser([...choix], c ? E.table[+c.dataset.c] : null); } });
$('#main').addEventListener('click', e => { if (!e.target.closest('.tu') && choix.size) { const T = [...choix].filter(t => E.table.flat().includes(t)); if (T.length) rendre(T); } });
$('#gestes').addEventListener('click', e => { const g = e.target.closest('button')?.dataset.g; if (!g) return; if (g === 'tri') { E.tri = E.tri === 'couleur' ? 'nombre' : 'couleur'; Kit.bruit('carte'); dessiner(); garder(); } else if (monTour()) ({ valider, reprendre, piocher, conseil })[g](); });

async function nouvelle(premiere) {
  const r = await Kit.reglages('Rami des Nombres', [{ cle: 'n', titre: 'Adversaires', choix: [1, 2, 3].map(n => ({ valeur: n, texte: String(n), detail: Kit.ADVERSAIRES.slice(0, n).map(a => a.nom).join(', ') })) }, { cle: 'force', titre: 'Leur niveau', choix: Object.entries(AVIS).map(([v, t]) => ({ valeur: v, texte: t })) }], { n: E ? E.J.length - 1 : 1, force: E?.force || 'facile' }, 'Distribuer', '', { verrou: premiere }); if (r) commencer(r.n, r.force);
}
Kit.barre({ titre: 'Rami des Nombres', nouvelle: () => nouvelle(false), regles: `<p>Soyez le premier à poser toutes vos tuiles.</p><h3>Ce qu’on peut poser</h3><ul><li><b>Une suite</b> : au moins trois nombres qui se suivent, de la même couleur.</li><li><b>Une série</b> : trois ou quatre fois le même nombre, de couleurs différentes.</li></ul><p>Le joker remplace n’importe quelle tuile.</p><h3>Le premier coup</h3><p>La première fois, ce que vous posez doit valoir au moins <b>30 points</b> (on additionne les nombres), avec vos seules tuiles.</p><h3>Ensuite</h3><p>Vous pouvez compléter les groupes de la table, les couper et les réarranger, du moment que tout est en règle à la fin. Un groupe rouge n’est pas encore en règle. Si vous ne posez rien, vous piochez une tuile.</p><h3>Comment faire</h3><p>Touchez vos tuiles pour les choisir, puis touchez la table ou un groupe. Vous pouvez aussi les glisser. <b>Conseil</b> vous montre un coup possible.</p>` });
addEventListener('resize', () => E && dessiner()); E = Pont.reprendre(); if (E?.encours && E.J) { dessiner(); if (E.tour) minuterie = setTimeout(jouerAutre, 1300); } else nouvelle(true);
