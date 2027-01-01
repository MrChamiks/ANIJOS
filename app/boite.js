'use strict';
const $ = s => document.querySelector(s), { icone, h } = Kit;
const JEUX = [
  { id: 'belote', nom: 'La Belote', detail: 'À quatre, avec Marie', feutre: '#0f5f4a' },
  { id: 'mahjong', nom: 'Mahjong', detail: 'Retrouvez les paires', feutre: '#0d626f' },
  { id: 'lettres', nom: 'Mot Compte Triple', detail: 'Des lettres, des mots', feutre: '#567327' },
  { id: 'rami', nom: 'Rami des Nombres', detail: 'Suites et séries', feutre: '#284f9a' },
  { id: 'dominos', nom: 'Dominos', detail: 'Le premier à 100', feutre: '#a04a30' },
  { id: 'puzzle', nom: 'Atelier Puzzle', detail: 'Avec vos photos', feutre: '#b9821f' },
  { id: 'france', nom: 'La France à la Carte', detail: 'Où sommes-nous ?', feutre: '#2c7fac' },
  { id: 'black-jack', nom: 'Black Jack', detail: 'Approchez de 21', feutre: '#8a1f30' },
  { id: 'blocs', nom: 'Pluie de Blocs', detail: 'Remplissez les lignes', feutre: '#45327a' },
  { id: 'casse-briques', nom: 'Casse-Briques', detail: 'Trente murs à abattre', feutre: '' },
  { id: 'sudoku', nom: 'Sudoku', detail: 'Une grille toute neuve', feutre: '#4f6787' },
  { id: 'mots-meles', nom: 'Mots Mêlés', detail: 'Ouvrez l’œil', feutre: '#c07a2c' },
  { id: 'mots-croises', nom: 'Mots Croisés', detail: 'Ou fléchés, au choix', feutre: '#6b4a63' },
  { id: 'berlingots', nom: 'Berlingots', detail: 'Alignez les bonbons', feutre: '#c24f7e' },
  { id: 'salade', nom: 'Salade de Fruits', detail: 'Jusqu’à la pastèque', feutre: '#4c8f3c' }
];
const VUES = { rami: '24 10 252 200', lettres: '28 16 250 190', belote: '40 10 222 200', france: '42 4 216 216', dominos: '44 14 222 200', mahjong: '52 14 216 200', sudoku: '40 6 220 206', 'mots-meles': '36 6 228 206', 'mots-croises': '36 6 228 206', berlingots: '44 8 212 204', salade: '40 4 220 210', 'casse-briques': '16 8 268 212' };
const parId = Object.fromEntries(JEUX.map(j => [j.id, j]));

/* ---------- Rangement ---------- */
const bureau = window.bureauAnijos || null;
const ranger = {
  lire(n) { if (bureau) return bureau.lire(n); try { return JSON.parse(localStorage.getItem('anijos-' + n)); } catch { return null; } },
  ecrire(n, v) { if (bureau) return bureau.ecrire(n, v); try { v === null ? localStorage.removeItem('anijos-' + n) : localStorage.setItem('anijos-' + n, JSON.stringify(v)); } catch { } }
};
const VIERGE = { version: 1, nom: '', avatar: 'mamie', xp: 0, favoris: [], jeux: {}, reglages: { son: true, zoom: 1, pleinEcran: false }, vue: 'tous' };
const lu = ranger.lire('profil') || {};
const profil = { ...VIERGE, ...lu, reglages: { ...VIERGE.reglages, ...lu.reglages } };
const enregistrer = () => ranger.ecrire('profil', profil);
const fiche = id => profil.jeux[id] ||= { parties: 0, victoires: 0, temps: 0, meilleur: null, dernier: 0 };

/* ---------- Niveaux ---------- */
const palier = n => 80 + 25 * (n - 1);
function niveau(xp = profil.xp) { let n = 1, r = xp; while (r >= palier(n)) { r -= palier(n); n++; } return { n, acquis: r, total: palier(n) }; }
let recTimer;
function gagnerXp(pts, montrer) {
  const avant = niveau().n; profil.xp += pts; const ap = niveau();
  if (ap.n > avant) { recompense(`<b>Niveau ${ap.n} !</b>Votre compte monte d’un niveau.`, 5200); Kit.bruit('bien'); }
  else if (montrer) recompense(`<b>+ ${pts} points</b>Encore ${ap.total - ap.acquis} avant le niveau ${ap.n + 1}.`, 2800);
}
function recompense(t, ms) { clearTimeout(recTimer); $('#recompense').replaceChildren(); requestAnimationFrame(() => { $('#recompense').innerHTML = Kit.avatar(profil.avatar, '3rem') + `<div>${t}</div>`; }); recTimer = setTimeout(() => $('#recompense').replaceChildren(), ms); }

/* ---------- Compartiments ---------- */
function encours(id) {
  if (id !== 'belote') return !!ranger.lire('jeu-' + id)?.encours;
  try { const { g } = JSON.parse(localStorage.getItem('belote-simple-1')); return (g.round > 1 || g.played.length > 0) && !g.result?.over; } catch { return false; }   // la Belote range sa partie elle-même
}
function dessinerCases() {
  const fav = profil.vue === 'favoris', liste = fav ? JEUX.filter(j => profil.favoris.includes(j.id)) : JEUX, n = liste.length, z = $('#cases');
  for (const b of document.querySelectorAll('#onglets button')) b.setAttribute('aria-selected', b.dataset.vue === profil.vue);
  z.style.setProperty('--col', n <= 3 ? 3 : n === 4 ? 4 : n <= 6 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6); z.classList.toggle('peu', n <= 4);
  if (!n) { z.innerHTML = `<div class="vide"><h2>Pas encore de favori</h2>Dans « Tous les jeux », appuyez sur l’étoile ${icone('etoile', 26)} d’un jeu pour le retrouver ici.</div>`; return; }
  z.innerHTML = liste.map(j => {
    const f = profil.jeux[j.id], ec = encours(j.id), d = ec ? 'Partie en cours' : f?.victoires ? `${f.victoires} victoire${f.victoires > 1 ? 's' : ''}` : j.detail, e = profil.favoris.includes(j.id);
    return `<div class="casier"><button class="case ${j.id === 'casse-briques' ? 'roche' : ''}" data-jeu="${j.id}" style="--feutre:${j.feutre}"><svg viewBox="${VUES[j.id] || '30 4 240 212'}" aria-hidden="true">${Pieces.COUVERTURES[j.id]()}</svg><span class="plaque"><b>${j.nom}</b><small class="${ec ? 'encours' : ''}">${d}</small></span></button><button class="etoile" data-etoile="${j.id}" aria-pressed="${e}" title="${e ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-label="${e ? 'Retirer' : 'Ajouter'} ${j.nom} ${e ? 'des' : 'aux'} favoris">${icone('etoile', 28)}</button></div>`;
  }).join('');
}
function dessinerProfil() {
  $('#profil').innerHTML = `${Kit.avatar(profil.avatar, '3.300rem')}<span><b>${h(profil.nom || 'Mon profil')}</b><small>Niveau ${niveau().n}</small></span>${maj.etat === 'disponible' ? '<i class="pastille" title="Mise à jour disponible">1</i>' : ''}`;
}

/* ---------- Ouvrir et fermer un jeu ---------- */
let ouvert = null, horloge = null, dernierGeste = 0, xpTemps = 0;
function ouvrir(id) {
  if (ouvert || !parId[id]) return; ouvert = id; fiche(id).dernier = Date.now(); xpTemps = 0;
  const f = document.createElement('iframe'); f.src = `jeux/${id}/index.html`; f.title = parId[id].nom; f.allow = 'fullscreen';
  f.onload = () => { const w = f.contentWindow; const g = () => { dernierGeste = Date.now(); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) w.addEventListener(e, g, true); g(); w.focus(); };
  $('#scene').replaceChildren(f); $('#scene').hidden = false; document.body.classList.add('en-jeu'); $('#annonce').replaceChildren();
  horloge = setInterval(() => {
    if (!document.hasFocus() || Date.now() - dernierGeste > 120e3) return;
    const t = ++fiche(id).temps; if (++xpTemps % 30 === 0) gagnerXp(1); if (t % 15 === 0) enregistrer();
  }, 1000);
}
function fermer() { if (!ouvert) return; clearInterval(horloge); ouvert = null; $('#scene').hidden = true; $('#scene').replaceChildren(); document.body.classList.remove('en-jeu'); enregistrer(); dessinerCases(); dessinerProfil(); annoncer(); window.focus(); }

window.Boite = {
  debut(id) { fiche(id).dernier = Date.now(); enregistrer(); },
  fin(id, { gagne = null, score, bonus = 0, moins, xp } = {}) {
    const f = fiche(id); f.parties++; if (gagne === true) f.victoires++;
    if (Number.isFinite(score) && (f.meilleur === null || (moins ? score < f.meilleur : score > f.meilleur))) f.meilleur = score;
    if (xp !== undefined) gagnerXp(xp); else gagnerXp(20 + (gagne === true ? 30 : 0) + Math.min(50, Math.max(0, Math.round(bonus))), true); enregistrer();
  },
  garder(id, v) { ranger.ecrire('jeu-' + id, v); }, reprendre(id) { return ranger.lire('jeu-' + id); }, fermer,
  get reglages() { return profil.reglages; }, reglerSon(v) { profil.reglages.son = !!v; enregistrer(); }, get nom() { return profil.nom || 'Vous'; }, get avatar() { return profil.avatar; }, fiche
};

/* ---------- Tiroir du profil ---------- */
const duree = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}`;
let galerie = false, infos = { version: '1.0.0', installe: false };
function dessinerTiroir() {
  const nv = niveau(), F = Object.entries(profil.jeux).filter(([id, f]) => parId[id] && (f.temps || f.parties)).sort((a, b) => b[1].temps - a[1].temps), somme = k => F.reduce((s, [, f]) => s + f[k], 0), r = profil.reglages, haut = $('#tiroir').scrollTop;
  $('#tiroir').innerHTML = `<button class="fermer" aria-label="Fermer" data-t="fermer">${icone('non')}</button>
  <div class="identite"><button data-t="galerie" aria-label="Changer d’image">${Kit.avatar(profil.avatar, '5.600rem')}</button><div><input type="text" id="nom" maxlength="18" value="${h(profil.nom)}" placeholder="Votre prénom" aria-label="Votre prénom"><button class="lien" data-t="galerie">${galerie ? 'Garder cette image' : 'Changer d’image'}</button></div></div>
  ${galerie ? `<div class="galerie">${Kit.AVATARS.map(a => `<button data-avatar="${a}" aria-pressed="${a === profil.avatar}" aria-label="Image ${a}">${Kit.avatar(a, '3.600rem', false)}</button>`).join('')}</div>` : ''}
  <div class="niveau"><b>Niveau ${nv.n}</b><span>encore ${nv.total - nv.acquis} points</span></div><div class="jauge"><i style="width:${Math.round(nv.acquis / nv.total * 100)}%"></i></div>
  ${carteMaj()}
  <h3>Mes statistiques</h3><div class="chiffres"><div><b>${duree(somme('temps'))}</b>de jeu</div><div><b>${somme('parties')}</b>parties finies</div><div><b>${somme('victoires')}</b>victoires</div><div><b style="font-size:1.25rem">${F.length ? parId[F[0][0]].nom : 'Aucun'}</b>jeu préféré</div></div>
  ${F.length ? `<table class="parjeu"><tr><th>Jeu</th><th>Temps</th><th>Parties</th><th>Gagnées</th></tr>${F.map(([id, f]) => `<tr><td>${parId[id].nom}${f.meilleur !== null ? `<br><small style="font-weight:400;color:#6b4a2c">Record ${Kit.nombre(f.meilleur)}</small>` : ''}</td><td>${duree(f.temps)}</td><td>${f.parties}</td><td>${f.victoires}</td></tr>`).join('')}</table>` : ''}
  <h3>Réglages</h3>
  <div class="reglage">Sons<div><button data-son="1" aria-pressed="${r.son}">Oui</button><button data-son="" aria-pressed="${!r.son}">Non</button></div></div>
  ${bureau ? `<div class="reglage">Taille<div>${[[1, '1rem', 'Normale'], [1.15, '1.250rem', 'Grande'], [1.3, '1.500rem', 'Très grande']].map(([z, t, n]) => `<button data-zoom="${z}" aria-pressed="${r.zoom === z}" aria-label="${n}" title="${n}" style="font-size:${t}">A</button>`).join('')}</div></div>
  <div class="reglage">Plein écran<div><button data-plein="1" aria-pressed="${r.pleinEcran}">Oui</button><button data-plein="" aria-pressed="${!r.pleinEcran}">Non</button></div></div>` : ''}
  <div class="pied"><span>ANIJOS ${h(infos.version)}</span><button class="lien" data-t="credits">Crédits</button></div>`;
  $('#tiroir').scrollTop = haut;
  const n = $('#nom'); n.oninput = () => { profil.nom = n.value.trim(); enregistrer(); dessinerProfil(); }; n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
}
function tiroir(oui) { galerie = false; document.body.classList.toggle('tiroir', oui); $('#tiroir').inert = !oui; if (oui) { $('#tiroir').scrollTop = 0; dessinerTiroir(); $('#tiroir .fermer').focus({ focusVisible: false }); } }

/* ---------- Mises à jour ---------- */
const maj = { etat: bureau ? 'recherche' : 'a-jour', version: '', notes: '', pourcent: 0, demande: false, vu: false };
function carteMaj() {
  if (!navigator.onLine && !['telechargement', 'prete'].includes(maj.etat)) return `<div class="carte-maj"><b>Mises à jour</b><p>Il faut une connexion internet pour les chercher.</p><button class="btn petit" disabled>Chercher une mise à jour</button></div>`;
  switch (maj.etat) {
    case 'disponible': return `<div class="carte-maj neuve"><b>Nouvelle version ${h(maj.version)}</b><p>${h(maj.notes) || 'Des nouveautés vous attendent.'}</p><button class="btn or" data-t="maj">Mettre à jour</button></div>`;
    case 'telechargement': return `<div class="carte-maj neuve"><b>Mise à jour en cours…</b><div class="jauge" style="margin-top:.700rem"><i style="width:${maj.pourcent}%"></i></div><p>${maj.pourcent} %. ANIJOS redémarrera tout seul.</p></div>`;
    case 'prete': return `<div class="carte-maj neuve"><b>La mise à jour est prête</b><button class="btn or" data-t="installer">Redémarrer ANIJOS</button></div>`;
    case 'erreur': return `<div class="carte-maj"><b>Mises à jour</b><p>La recherche n’a pas abouti. Réessayez dans un moment.</p><button class="btn petit" data-t="chercher">Réessayer</button></div>`;
    case 'recherche': return `<div class="carte-maj"><b>Mises à jour</b><p>Recherche en cours…</p></div>`;
    default: return `<div class="carte-maj"><b>ANIJOS est à jour</b><p>Version ${h(infos.version)}</p><button class="btn petit" data-t="chercher">Chercher une mise à jour</button></div>`;
  }
}
function annoncer() {
  const z = $('#annonce'); if (ouvert || maj.vu || maj.etat !== 'disponible') return z.replaceChildren();
  z.innerHTML = `<span>Une mise à jour est disponible.</span><button class="btn or petit" data-t="maj">Mettre à jour</button><button class="lien" data-t="plus-tard">Plus tard</button>`;
}
function surMaj(e) {
  Object.assign(maj, e);
  if (e.etat === 'prete' && maj.demande && !ouvert) bureau.maj.installer();
  dessinerProfil(); annoncer(); if (document.body.classList.contains('tiroir')) dessinerTiroir();
}

/* ---------- Gestes ---------- */
const CREDITS = `<p>ANIJOS est fait pour la famille par MrChamiks.</p><h3>Éléments libres utilisés</h3><ul><li>Lettres : Fraunces et DM Sans (licence OFL).</li><li>Dessins des tuiles de Mahjong : game-icons.net, par Lorc, Delapouite et contributeurs (CC BY 3.0).</li><li>Images de profil : Fluent Emoji de Microsoft (MIT).</li><li>Mots français : Dicollecte (MPL 2.0) et an-array-of-french-words (MIT) ; fréquences : FrequencyWords (CC BY-SA 4.0).</li><li>Définitions des mots croisés : le Wiktionnaire et ses contributeurs, textes raccourcis (CC BY-SA 4.0).</li><li>Carte et communes : IGN, france-geojson et geo.api.gouv.fr (Licence Ouverte).</li><li>Vues de rues : Panoramax et ses contributeurs. Photos de lieux : Wikimedia Commons. L’auteur est indiqué sous chaque image.</li></ul>`;
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target.id === 'voile') tiroir(false); return; } const d = b.dataset;
  if (d.jeu) { Kit.bruit('carte'); ouvrir(d.jeu); }
  else if (d.etoile) { const i = profil.favoris.indexOf(d.etoile); i < 0 ? profil.favoris.push(d.etoile) : profil.favoris.splice(i, 1); Kit.bruit('clic'); enregistrer(); dessinerCases(); document.querySelector(`[data-etoile="${d.etoile}"]`)?.focus({ focusVisible: false }); }
  else if (d.vue) { profil.vue = d.vue; Kit.bruit('clic'); enregistrer(); dessinerCases(); }
  else if (b.id === 'profil') { Kit.bruit('clic'); tiroir(true); }
  else if (d.avatar) { profil.avatar = d.avatar; Kit.bruit('clic'); enregistrer(); dessinerProfil(); dessinerTiroir(); }
  else if ('son' in d) { profil.reglages.son = !!d.son; enregistrer(); Kit.bruit('clic'); dessinerTiroir(); }
  else if (d.zoom) { profil.reglages.zoom = +d.zoom; bureau?.zoom(+d.zoom); enregistrer(); dessinerTiroir(); }
  else if ('plein' in d) { bureau?.pleinEcran(!!d.plein); }
  else switch (d.t) {
    case 'fermer': tiroir(false); break; case 'galerie': galerie = !galerie; dessinerTiroir(); break; case 'credits': Kit.fenetre('Crédits', CREDITS); break;
    case 'chercher': surMaj({ etat: 'recherche' }); bureau ? bureau.maj.chercher() : setTimeout(() => surMaj({ etat: 'a-jour' }), 600); break;
    case 'maj': maj.demande = true; surMaj({ etat: 'telechargement', pourcent: 0 }); tiroir(true); bureau?.maj.telecharger(); break;
    case 'installer': bureau?.maj.installer(); break; case 'plus-tard': maj.vu = true; annoncer(); break;
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('tiroir')) tiroir(false); });
for (const e of ['online', 'offline']) addEventListener(e, () => { if (e === 'online' && ['erreur', 'recherche'].includes(maj.etat)) bureau?.maj.chercher(); if (document.body.classList.contains('tiroir')) dessinerTiroir(); });
addEventListener('pagehide', enregistrer);

async function bienvenue() {
  let choisi = profil.avatar;
  await Kit.fenetre('Bienvenue dans ANIJOS', `<p>Comment vous appelez-vous ?</p><input type="text" id="prenom" maxlength="18" placeholder="Votre prénom" style="width:100%;font-size:1.400rem;padding:.5em .7em;border:2px solid #c9b48c;border-radius:12px;background:#fff"><p>Choisissez une image :</p><div class="galerie">${Kit.AVATARS.slice(0, 18).map(a => `<button type="button" data-a="${a}" aria-pressed="${a === choisi}" aria-label="Image ${a}">${Kit.avatar(a, '3.600rem', false)}</button>`).join('')}</div>`, [{ texte: 'Ouvrir la boîte', or: true }], {
    verrou: true, pret: (d, finir) => { d.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; choisi = b.dataset.a; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); }); const n = d.querySelector('#prenom'); n.focus(); n.oninput = () => { profil.nom = n.value.trim(); }; n.onkeydown = e => { if (e.key === 'Enter') finir(true); }; }
  });
  profil.avatar = choisi; profil.accueilli = true; enregistrer(); dessinerProfil();
}

document.body.insertAdjacentHTML('afterbegin', Pieces.DEFS); $('#logo').innerHTML = Pieces.logo(); dessinerCases(); dessinerProfil();
if (bureau) {
  bureau.infos().then(i => { infos = i; }); bureau.maj.surEtat(surMaj); bureau.maj.etat().then(e => e && surMaj(e)); if (profil.reglages.zoom !== 1) bureau.zoom(profil.reglages.zoom); if (profil.reglages.pleinEcran) bureau.pleinEcran(true);
  bureau.surPleinEcran(v => { profil.reglages.pleinEcran = v; enregistrer(); if (document.body.classList.contains('tiroir')) dessinerTiroir(); });
}
if (!profil.accueilli) bienvenue();
