'use strict';
const $ = s => document.querySelector(s), RANGS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'], VAL = { A: 11, V: 10, D: 10, R: 10 }, val = c => VAL[c[0]] || +c[0];
const JETONS = [[5, '#c9482f'], [10, '#234a8f'], [25, '#1e6b4f'], [100, '#1d1f24'], [500, '#7a3b94']];
const jeton = (n, c) => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="${c}"/><circle cx="32" cy="32" r="26.500" fill="none" stroke="#fff6e0" stroke-width="9" stroke-dasharray="13.870 13.870"/><circle cx="32" cy="32" r="20.500" fill="${c}" stroke="#fff6e0" stroke-width="2"/></svg><span>${n}</span>`;
let E = null, occupe = false, vues = 0;
const sabot = () => Kit.melanger(Array.from({ length: 6 }, () => [...'cpkt'].flatMap(s => RANGS.map(r => [r, s]))).flat());
function compte(L) { let t = 0, a = 0; for (const c of L) { t += val(c); if (c[0] === 'A') a++; } while (t > 21 && a) { t -= 10; a--; } return { t, souple: a > 0 }; }
const bj = m => m.c.length === 2 && !m.coupee && compte(m.c).t === 21;
const tirer = () => { if (E.sabot.length < 1) E.sabot = sabot(); return E.sabot.pop(); }, garder = () => Pont.garder(E);

/* ---------- Une donne ---------- */
function miser(n) { if (E.phase !== 'mise' || E.banque < n) return Kit.bruit('non'); E.banque -= n; E.mise += n; Kit.bruit('jeton'); dessiner(); garder(); }
async function donner() {
  if (occupe || !E.mise) return; occupe = true; if (E.sabot.length < 78) { E.sabot = sabot(); Kit.message('On mélange les cartes'); } E.derniere = E.mise; E.mains = [{ c: [], mise: E.mise }]; E.mise = 0; E.croupier = []; E.i = 0; E.phase = 'jeu'; E.cache = true; Pont.debut(); vues = 0;
  for (const qui of ['j', 'b', 'j', 'b']) { (qui === 'j' ? E.mains[0].c : E.croupier).push(tirer()); Kit.bruit('carte'); dessiner(); await Kit.attendre(330); } occupe = false; garder(); if (bj(E.mains[0])) return banque(); dessiner();
}
const main = () => E.mains[E.i], peutCouper = () => main().c.length === 2 && val(main().c[0]) === val(main().c[1]) && E.mains.length < 4 && E.banque >= main().mise, peutDoubler = () => main().c.length === 2 && E.banque >= main().mise;
function suite() { const m = main(); if (m && compte(m.c).t < 21 && !m.finie) { dessiner(); return garder(); } m.finie = true; E.i++; while (E.i < E.mains.length && (E.mains[E.i].finie || compte(E.mains[E.i].c).t >= 21)) E.i++; if (E.i >= E.mains.length) return banque(); dessiner(); garder(); }
const GESTES = {
  tirer() { main().c.push(tirer()); Kit.bruit('carte'); suite(); }, rester() { main().finie = true; Kit.bruit('clic'); suite(); },
  doubler() { if (!peutDoubler()) return; const m = main(); E.banque -= m.mise; m.mise *= 2; m.c.push(tirer()); m.finie = true; Kit.bruit('jeton'); suite(); },
  couper() { if (!peutCouper()) return; const m = main(), as = m.c[0][0] === 'A'; E.banque -= m.mise; const n = { c: [m.c.pop()], mise: m.mise, coupee: true, finie: as }; m.coupee = true; m.finie = as; m.c.push(tirer()); n.c.push(tirer()); E.mains.splice(E.i + 1, 0, n); Kit.bruit('carte'); suite(); }
};
async function banque() {
  occupe = true; E.i = -1; E.phase = 'banque'; dessiner(); await Kit.attendre(550); E.cache = false; Kit.bruit('carte'); dessiner('tourne'); await Kit.attendre(700);
  if (E.mains.some(m => compte(m.c).t <= 21 && !bj(m))) while (compte(E.croupier).t < 17) { E.croupier.push(tirer()); Kit.bruit('carte'); dessiner(); await Kit.attendre(750); }
  const B = compte(E.croupier).t, bjB = E.croupier.length === 2 && B === 21; let gain = 0, mises = 0;
  for (const m of E.mains) { const t = compte(m.c).t; mises += m.mise; let r; if (t > 21) r = ['Dépassé', 0]; else if (bj(m) && !bjB) r = ['Black Jack !', 2.500]; else if (bjB && !bj(m)) r = ['La banque a black jack', 0]; else if (B > 21) r = ['La banque saute', 2]; else if (t > B) r = ['Gagné', 2]; else if (t === B) r = ['Égalité', 1]; else r = ['Perdu', 0]; m.verdict = r[0]; m.gain = Math.floor(m.mise * r[1]); gain += m.gain; }
  E.banque += gain; E.phase = 'fin'; const net = gain - mises; E.max = Math.max(E.max || 0, E.banque); Pont.fin({ gagne: net > 0 ? true : net < 0 ? false : null, score: E.banque, xp: net > 0 ? 8 : 4 }); Kit.bruit(net > 0 ? 'bien' : net < 0 ? 'perd' : 'clic'); if (E.mains.some(m => m.verdict === 'Black Jack !')) Kit.fete(1800); occupe = false; garder(); dessiner();
}
async function encore() {
  if (E.phase !== 'fin') return; E.phase = 'mise'; E.mains = []; E.croupier = []; E.i = -1; if (E.banque < 5) { E.banque = 1000; garder(); dessiner(); await Kit.fenetre('Plus de jetons', '<p>La maison vous offre 1 000 jetons pour continuer.</p>', [{ texte: 'Merci !', or: true }], { verrou: true }); }
  E.mise = Math.min(E.derniere || 0, E.banque); E.banque -= E.mise; dessiner(); garder();
}
/** Le meilleur choix selon la stratégie de base. */
function conseil() {
  const m = main(), { t, souple } = compte(m.c), b = val(E.croupier[0]), p = val(m.c[0]), entre = (a, z) => b >= a && b <= z;
  if (peutCouper()) { if (p === 11 || p === 8 || (p === 9 && b !== 7 && b < 10) || (p === 7 && b <= 7) || (p === 6 && b <= 6) || ((p === 2 || p === 3) && b <= 7) || (p === 4 && entre(5, 6))) return ['couper', 'Partagez : deux mains valent mieux qu’une ici.']; }
  if (souple) { if (t >= 19) return ['rester', 'Restez, votre main est belle.']; if (t === 18) return peutDoubler() && entre(3, 6) ? ['doubler', 'Doublez, la banque est en difficulté.'] : b >= 9 && b !== 11 || b === 11 ? ['tirer', 'Tirez : l’as vous protège.'] : ['rester', 'Restez à 18.']; return peutDoubler() && (entre(5, 6) || (t >= 15 && b === 4) || (t === 17 && b === 3)) ? ['doubler', 'Doublez, la banque est en difficulté.'] : ['tirer', 'Tirez sans crainte, l’as vous protège.']; }
  if (peutDoubler() && ((t === 11 && b < 11) || (t === 10 && b < 10) || (t === 9 && entre(3, 6)))) return ['doubler', `Doublez : ${t} est une très bonne base.`]; if (t >= 17) return ['rester', `Restez à ${t}, tirer est trop risqué.`]; if (t >= 13 && b <= 6) return ['rester', 'Restez : la banque risque de dépasser 21.']; if (t === 12 && entre(4, 6)) return ['rester', 'Restez : la banque risque de dépasser 21.']; return ['tirer', t <= 11 ? 'Tirez, vous ne pouvez pas dépasser 21.' : 'Tirez, la banque a une carte forte.'];
}

/* ---------- Affichage ---------- */
function dessiner(anim) {
  const nb = E.croupier.length + E.mains.reduce((s, m) => s + m.c.length, 0); let k = 0; const A = () => ++k > vues ? 'arrive' : '';
  $('#banque').innerHTML = E.croupier.map((c, i) => E.cache && i === 1 ? Kit.carte() : Kit.carte(...c, i === 1 && anim === 'tourne' ? 'tourne' : i >= (E.vb || 0) ? 'arrive' : '')).join('') || Kit.carte() + Kit.carte(); E.vb = E.croupier.length; if (!E.croupier.length) $('#banque').style.opacity = .25; else $('#banque').style.opacity = 1;
  const tb = E.cache ? E.croupier.slice(0, 1) : E.croupier, ct = compte(tb); $('#tb').innerHTML = `Banque ${tb.length ? `<span class="total ${ct.t > 21 ? 'brule' : ''}">${ct.t}</span>` : ''}`;
  $('#mains').innerHTML = E.mains.map((m, i) => { const t = compte(m.c); return `<div class="mj ${E.phase === 'jeu' && i === E.i && E.mains.length > 1 ? 'active' : ''}"><div class="mainc">${m.c.map((c, n) => Kit.carte(...c, n >= (m.v || 0) ? 'arrive' : '')).join('')}</div><div class="nom"><span class="total ${t.t > 21 ? 'brule' : bj(m) ? 'bj' : ''}">${t.t}</span><span class="pile">Mise ${Kit.nombre(m.mise)}</span></div>${m.verdict && E.phase === 'fin' ? `<div class="verdict ${m.gain > m.mise ? 'bon' : ''}">${m.verdict}${m.gain > m.mise ? ` : + ${Kit.nombre(m.gain - m.mise)}` : ''}</div>` : ''}</div>`; }).join('') || `<div style="font-size:1.35rem;color:#ffe2d9;text-align:center;line-height:1.5">${E.mise ? 'Appuyez sur « Distribuer » pour commencer.' : 'Choisissez des jetons pour miser.'}</div>`; for (const m of E.mains) m.v = m.c.length; vues = nb;
  const B = $('#bas'), b = (a, t, c = '', d = '') => `<button class="btn ${c}" data-a="${a}" ${d}>${t}</button>`;
  if (E.phase === 'mise') B.innerHTML = `<div id="mise">Votre mise<b>${Kit.nombre(E.mise)}</b></div>${JETONS.map(([n, c]) => `<button class="jeton" data-j="${n}" ${E.banque < n ? 'disabled' : ''} aria-label="Miser ${n}">${jeton(n, c)}</button>`).join('')}${b('effacer', 'Effacer', '', E.mise ? '' : 'disabled')}${b('donner', 'Distribuer', 'or', E.mise ? '' : 'disabled')}`;
  else if (E.phase === 'jeu' && !occupe) B.innerHTML = b('tirer', 'Tirer', 'or') + b('rester', 'Rester', 'or') + (peutDoubler() ? b('doubler', 'Doubler') : '') + (peutCouper() ? b('couper', 'Partager') : '') + b('conseil', Kit.icone('idee') + 'Conseil'); else if (E.phase === 'fin') B.innerHTML = b('encore', 'Donne suivante', 'or'); else B.innerHTML = '';
  Kit.score({ Jetons: Kit.nombre(E.banque) });
}
$('#bas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || occupe) return; if (b.dataset.j) return miser(+b.dataset.j); const a = b.dataset.a; if (a === 'donner') donner(); else if (a === 'effacer') { E.banque += E.mise; E.mise = 0; Kit.bruit('jeton'); dessiner(); garder(); } else if (a === 'encore') encore(); else if (a === 'conseil') Kit.message(conseil()[1], 4200); else if (E.phase === 'jeu') GESTES[a]?.(); });
Kit.barre({ titre: 'Black Jack', regles: `<p>Approchez-vous de <b>21</b> plus que la banque, sans dépasser. Les jetons sont pour de faux : aucun argent.</p><ul><li>Les cartes de 2 à 10 valent leur nombre, les figures valent 10, l’as vaut 11 ou 1.</li><li><b>Tirer</b> : demander une carte. <b>Rester</b> : s’arrêter là.</li><li><b>Doubler</b> : doubler la mise et recevoir une seule carte.</li><li><b>Partager</b> : avec deux cartes de même valeur, jouer deux mains.</li></ul><p>Un as et une carte de 10 dès le départ font un black jack, payé une fois et demie. La banque tire jusqu’à 17.</p>` });
E = Pont.reprendre(); if (!E?.sabot) E = { sabot: sabot(), banque: 1000, mise: 0, phase: 'mise', mains: [], croupier: [], i: -1 }; if (E.phase === 'banque') banque(); else dessiner();
Object.defineProperty(E, 'encours', { get: () => E.phase === 'jeu', enumerable: true });
