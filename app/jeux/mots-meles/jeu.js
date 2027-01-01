'use strict';
const $ = s => document.querySelector(s), TEINTES = ['#f7a4a0', '#9fd3a8', '#a9c7f2', '#f5cf7a', '#d7b3ee', '#8fd6d4', '#f3b585', '#c6d67c', '#f2a9cf', '#b9c0d6'], NOMS = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
let E = null, depart = null, bout = null, tire = false, idee = null; const garder = () => Pont.garder(E), liste = t => THEMES[t].split(' ');
function commencer(theme, niveau) { const T = Object.keys(THEMES), vus = E?.vus || []; let t = theme; if (!THEMES[t]) { const L = T.filter(x => !vus.includes(x)); t = Kit.auHasard(L.length ? L : T); } E = { encours: true, choix: theme, theme: t, niveau, ...Meles.fabriquer(liste(t), niveau), trouves: [], aides: 0, vus: [...vus, t].slice(-12) }; depart = bout = idee = null; Pont.debut(); garder(); dessiner(); }

/* ---------- Jouer : glisser d'un bout à l'autre du mot, ou toucher ses deux bouts ---------- */
const caseA = e => { const r = $('#lettres').getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * E.n), y = Math.floor((e.clientY - r.top) / r.height * E.n); return x < 0 || y < 0 || x >= E.n || y >= E.n ? null : y * E.n + x; };
/** Les cases de a vers b, redressées vers la direction la plus proche. */
function chemin(a, e) { const n = E.n, r = $('#lettres').getBoundingClientRect(), ax = a % n, ay = Math.floor(a / n), dx = (e.clientX - r.left) / r.width * n - ax - .5, dy = (e.clientY - r.top) / r.height * n - ay - .5; if (Math.hypot(dx, dy) < .55) return [a]; const o = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ux = Math.round(Math.cos(o * Math.PI / 4)), uy = Math.round(Math.sin(o * Math.PI / 4)); let k = Math.max(1, Math.round((dx * ux + dy * uy) / (ux * ux + uy * uy))); while (k && (ax + ux * k < 0 || ax + ux * k >= n || ay + uy * k < 0 || ay + uy * k >= n)) k--; return Array.from({ length: k + 1 }, (_, i) => (ay + uy * i) * n + ax + ux * i); }
function essayer(C) {
  if (C.length < 2) return false; const s = C.join(), r = C.slice().reverse().join(), m = E.mots.findIndex((x, i) => !E.trouves.some(t => t.i === i) && (x.C.join() === s || x.C.join() === r)); if (m < 0) { Kit.bruit('non'); return false; }
  E.trouves.push({ i: m, c: TEINTES[E.trouves.length % TEINTES.length] }); idee = null; Kit.bruit('paire'); garder(); if (E.trouves.length === E.mots.length) setTimeout(gagne, 350); return true;
}
const G = $('#grille');
G.addEventListener('pointerdown', e => { if (!E?.encours || e.button) return; const c = caseA(e); if (c === null) return; G.setPointerCapture(e.pointerId); if (depart !== null && depart !== c) { const C = chemin(depart, e); depart = bout = null; essayer(C); return dessiner(); } tire = depart === null; depart = tire ? c : null; bout = tire ? [c] : null; if (tire) Kit.bruit('prend'); dessiner(); });
G.addEventListener('pointermove', e => { if (depart === null || !E?.encours) return; const C = chemin(depart, e); if (C.join() !== bout?.join()) { bout = C; traits(); } });
G.addEventListener('pointerup', e => { if (!tire || depart === null) return; tire = false; const C = chemin(depart, e); if (C.length < 2) return; depart = bout = null; essayer(C); dessiner(); });
G.addEventListener('pointercancel', () => { depart = bout = null; tire = false; if (E) dessiner(); });
function conseil() { const R = E.mots.map((_, i) => i).filter(i => !E.trouves.some(t => t.i === i)); if (!R.length) return; if (idee !== null) { const m = E.mots[idee]; Kit.message(`${m.m} : il fait ${m.w.length} lettres, à partir du rond jaune`, 3600); return; } idee = Kit.auHasard(R); E.aides++; Kit.bruit('bonus'); garder(); dessiner(); }
async function gagne() {
  E.encours = false; garder(); dessiner(); Kit.fete(); Kit.bruit('gagne'); Pont.fin({ gagne: true, bonus: { facile: 8, moyen: 18, difficile: 32 }[E.niveau] }); await Kit.attendre(700);
  const r = await Kit.fenetre('Tous les mots sont trouvés !', `<p class="gros">${E.mots.length} mots</p><p>${E.theme}${E.aides ? `, avec ${E.aides} conseil${E.aides > 1 ? 's' : ''}` : ', sans aucune aide'}.</p>`, [{ texte: 'Nouvelle grille', or: true, valeur: 1 }, { texte: 'Choisir le thème', valeur: 3 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); r === 2 ? Pont.retour() : r === 3 ? nouvelle(true) : commencer(E.choix, E.niveau);
}

/* ---------- Affichage ---------- */
function traits() { const n = E.n, p = c => [(c % n + .5) * 100, (Math.floor(c / n) + .5) * 100], t = (C, c, o) => { const [a, b] = p(C[0]), [x, y] = p(C[C.length - 1]); return `<line x1="${a}" y1="${b}" x2="${x + .01}" y2="${y}" stroke="${c}" stroke-opacity="${o}" stroke-width="74" stroke-linecap="round"/>`; }; $('#traits').setAttribute('viewBox', `0 0 ${n * 100} ${n * 100}`); $('#traits').innerHTML = E.trouves.map(f => t(E.mots[f.i].C, f.c, .8)).join('') + (bout ? t(bout, '#ffc53d', .95) : ''); }
function dessiner() {
  $('#grille').style.setProperty('--n', E.n); const r = idee !== null ? E.mots[idee].C[0] : -1; $('#lettres').innerHTML = [...E.lettres].map((l, i) => `<span${i === r ? ' class="idee"' : ''}>${l}</span>`).join(''); traits(); $('#theme').textContent = E.theme;
  $('#liste').innerHTML = E.mots.map((m, i) => { const f = E.trouves.some(t => t.i === i); return `<div class="${f ? 'vu' : i === idee ? 'idee' : ''}">${m.m}</div>`; }).join(''); $('#conseil').innerHTML = Kit.icone('idee') + 'Conseil'; $('#conseil').disabled = !E.encours; Kit.score({ [NOMS[E.niveau]]: '', Trouvés: `${E.trouves.length} / ${E.mots.length}` });
}
$('#conseil').onclick = conseil;
async function nouvelle(premiere) {
  const r = await Kit.reglages('Mots Mêlés', [{ cle: 'niveau', titre: 'Difficulté', choix: [{ valeur: 'facile', texte: 'Facile', detail: '10 mots, à l’endroit' }, { valeur: 'moyen', texte: 'Moyen', detail: '16 mots, en biais aussi' }, { valeur: 'difficile', texte: 'Difficile', detail: '24 mots, dans tous les sens' }] }, { cle: 'theme', titre: 'Thème', choix: [{ valeur: '', texte: 'Surprise' }, ...Object.keys(THEMES).map(t => ({ valeur: t, texte: t }))] }], { niveau: E?.niveau || 'facile', theme: E?.choix || '' }, 'Chercher les mots', '', { verrou: premiere }); if (r) commencer(r.theme, r.niveau);
}
Kit.barre({ titre: 'Mots Mêlés', nouvelle: () => nouvelle(false), regles: '<p>Retrouvez dans la grille tous les mots de la liste.</p><ul><li><b>Glissez</b> de la première à la dernière lettre du mot, ou touchez ses deux bouts l’un après l’autre.</li><li>En <b>Facile</b>, les mots vont vers la droite ou vers le bas. En <b>Moyen</b>, ils peuvent aussi être en biais. En <b>Difficile</b>, ils peuvent se lire à l’envers.</li><li>Les accents ne sont pas écrits dans la grille.</li></ul><p><b>Conseil</b> montre la première lettre d’un mot qui manque.</p>' });
E = Pont.reprendre(); if (E?.encours) dessiner(); else nouvelle(true);
