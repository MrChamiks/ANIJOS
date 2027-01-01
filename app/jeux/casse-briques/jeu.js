'use strict';
/* Casse-Briques : murs de pierre, raquette de métal, capsules qui tombent. */
const $ = s => document.querySelector(s), W = 640, H = 440, BAN = 50, BL = 32, BH = 16, RY = H - 20;
const TYPE = { a: [0, 1, 40, '#eee'], b: [1, 1, 60, '#d93a55'], c: [2, 1, 50, '#c4bdce'], d: [3, 1, 60, '#a9b6f2'], e: [4, 1, 70, '#2c7a3a'], f: [5, 1, 60, '#d6a2e2'], g: [6, 1, 50, '#ecd9a0'], h: [7, 1, 70, '#3450d6'], i: [8, 2, 120, '#dbe04a'], j: [9, 3, 200, '#7f8c7b'], x: [10, 1, 100, '#f2b21b'], '#': [11, 1e9, 0, '#c9d0d6'], o: [12, 1, 250, '#ffe07a'] };
const BONUS = { G: ['Grande raquette', '#2f7fd6'], M: ['Trois billes', '#8b46c9'], L: ['Bille lente', '#2b9a5b'], C: ['Raquette collante : cliquez pour lancer', '#c98a1b'], T: ['Tir : cliquez pour tirer', '#c5303a'], V: ['Une vie de plus', '#d43f86'], F: ['Bille de feu', '#e0671c'], P: ['500 points', '#4f5b66'], R: ['Petite raquette', '#15181b'] };
const img = n => { const i = new Image(); i.src = n; i.onload = () => { sale = true; fondPret = -1; }; return i; }, I = { b: img('briques.webp'), r: img('roche.webp'), m: img('marbre.webp') };
const toile = $('#toile'), cx = toile.getContext('2d'); const mur = document.createElement('canvas'), mx = mur.getContext('2d'), fond = document.createElement('canvas'), fx = fond.getContext('2d');
let S = 1, sale = true, fondPret = -1, E = null, pause = true, billes = [], caps = [], tirs = [], eclats = [], ondes = [], raq = { x: W / 2, l: 70, cible: 70 }, effets = {}, dernier = 0, ennui = 0, texte = '', texteT = 0, fini = true;
const R = { calme: { l: 96, v: 215, vmax: 290, vies: 5, chance: .24, malus: false }, normal: { l: 70, v: 285, vmax: 400, vies: 3, chance: .16, malus: true } };

function mesurer() { const j = $('#jeu'), e = Math.min((j.clientWidth - 24) / W, (j.clientHeight - 18) / (H + BAN)), d = devicePixelRatio || 1; S = e * d; for (const c of [toile, fond]) { c.width = Math.round(W * S); c.height = Math.round((H + BAN) * S); } mur.width = toile.width; mur.height = Math.round(H * S); toile.style.width = W * e + 'px'; toile.style.height = (H + BAN) * e + 'px'; sale = true; fondPret = -1; dessiner(); }
const dire = t => { texte = t; texteT = 2200; $('#dit').textContent = t; };
function mettre(niveau) { E.niveau = niveau; E.g = MURS[(niveau - 1) % MURS.length].map(l => [...l].map(c => c === '.' ? null : { t: c, v: TYPE[c][1] })); caps = []; tirs = []; eclats = []; ondes = []; effets = {}; raq.cible = R[E.rythme].l; sale = true; fondPret = -1; servir(); garder(); }
function servir() { const c = R[E.rythme]; billes = [{ x: raq.x, y: RY - 5, vx: 0, vy: 0, colle: 0, v: c.v * (1 + Math.min(.25, E.niveau * .008)) }]; effets = {}; raq.cible = c.l; ennui = 0; dire('Cliquez pour lancer la bille'); }
function commencer(rythme, niveau = 1) { E = { encours: true, rythme, score: 0, vies: R[rythme].vies, temps: 0, max: Math.max(niveau, E?.max || 1) }; raq.l = R[rythme].l; fini = false; mettre(niveau); pauser(false); Pont.debut(); }
const garder = () => Pont.garder(E ? { ...E, encours: E.encours } : null);

/* ---------- Mouvement ---------- */
const case_ = (x, y) => { const c = Math.floor(x / BL), r = Math.floor(y / BH); return E.g[r]?.[c] ? [c, r] : null; };
function frapper(c, r, force) {
  const b = E.g[r]?.[c]; if (!b) return; const t = TYPE[b.t]; if (b.t === '#') { if (force) { } else Kit.bruit('rebond'); return; }
  b.v -= force ? 9 : 1; ennui = 0; if (b.v > 0) { sale = true; Kit.bruit('rebond'); E.score += 10; return; }
  E.g[r][c] = null; sale = true; E.score += t[2]; const x = c * BL + BL / 2, y = r * BH + BH / 2;
  for (let i = 0; i < 7; i++) eclats.push({ x: x + (Math.random() - .5) * 24, y: y + (Math.random() - .5) * 10, vx: (Math.random() - .5) * 130, vy: -Math.random() * 90, a: Math.random() * 6, t: 0, c: t[3], s: 2 + Math.random() * 4 });
  if (b.t === 'x') { Kit.bruit('boum'); ondes.push({ x, y, t: 0 }); setTimeout(() => { if (E?.g) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) frapper(c + i, r + j, true); }, 90); } else Kit.bruit('brique');
  if ((b.t === 'o' || Math.random() < R[E.rythme].chance * .55) && caps.length < 5) { const L = 'GGMMLLCTTFVP' + (R[E.rythme].malus ? 'RR' : ''); let k = L[Kit.hasard(L.length)]; if (k === 'V' && Math.random() < .5) k = 'P'; caps.push({ x, y, k }); }
}
function avancer(b, dt) {
  if (b.colle !== null && b.colle !== undefined) { b.x = raq.x + b.colle; b.y = RY - 5; return true; }
  const n = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 3), d = dt / n, r = 5;
  for (let i = 0; i < n; i++) {
    b.x += b.vx * d; if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); Kit.bruit('rebond'); } else if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); Kit.bruit('rebond'); }
    let t = [-r * .7, 0, r * .7].map(o => case_(b.x + Math.sign(b.vx) * r, b.y + o)).find(Boolean); if (t) { const acier = E.g[t[1]][t[0]].t === '#'; if (!effets.F || acier) { b.x -= b.vx * d; b.vx *= -1; } frapper(...t, effets.F); }
    b.y += b.vy * d; if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); Kit.bruit('rebond'); }
    t = [-r * .7, 0, r * .7].map(o => case_(b.x + o, b.y + Math.sign(b.vy) * r)).find(Boolean); if (t) { const acier = E.g[t[1]][t[0]].t === '#'; if (!effets.F || acier) { b.y -= b.vy * d; b.vy *= -1; } frapper(...t, effets.F); }
    if (b.vy > 0 && b.y > RY - r && b.y < RY + 9 && Math.abs(b.x - raq.x) < raq.l / 2 + r) {
      const e = Math.max(-1, Math.min(1, (b.x - raq.x) / (raq.l / 2))); b.v = Math.min(R[E.rythme].vmax, b.v * 1.012); const v = b.v * (effets.L ? .68 : 1), a = e * 1.05; b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.y = RY - r; Kit.bruit('pose'); if (effets.C) { b.colle = b.x - raq.x; return true; }
    }
    if (b.y > H + 12) return false;
  }
  return true;
}
function lancer() { let parti = false; for (const b of billes) if (b.colle !== null && b.colle !== undefined) { const v = b.v * (effets.L ? .68 : 1), a = b.colle ? Math.max(-1, Math.min(1, b.colle / (raq.l / 2))) * 1.05 : (Math.random() - .5) * .7; b.vx = Math.sin(a) * v; b.vy = -Math.cos(a) * v; b.colle = null; parti = true; } if (parti) { Kit.bruit('pose'); $('#dit').textContent = ''; texteT = 0; } return parti; }
function tirer() { if (!effets.T || tirs.length > 5) return; for (const s of [-1, 1]) tirs.push({ x: raq.x + s * (raq.l / 2 - 7), y: RY - 8 }); Kit.bruit('tourne'); }
function prendre(k) {
  Kit.bruit(k === 'R' ? 'non' : 'bonus'); dire(BONUS[k][0]); E.score += 50; const c = R[E.rythme];
  if (k === 'G') { raq.cible = Math.min(170, c.l * 1.55); effets.G = 25; } if (k === 'R') { raq.cible = c.l * .65; effets.G = 15; } if (k === 'P') E.score += 450; if (k === 'V') E.vies++; if (k === 'L') { effets.L = 16; for (const b of billes) { b.vx *= .68; b.vy *= .68; } } if (k === 'C') effets.C = 20; if (k === 'T') effets.T = 16; if (k === 'F') effets.F = 9;
  if (k === 'M') { const s = billes.slice(0, 4); for (const b of s) for (const a of [-.45, .45]) { const v = Math.hypot(b.vx, b.vy) || b.v, g = (b.colle != null ? -Math.PI / 2 : Math.atan2(b.vy, b.vx)) + a; billes.push({ ...b, colle: null, vx: Math.cos(g) * v, vy: Math.sin(g) * v }); } }
}
function pas(dt) {
  E.temps += dt; if (fleches.g) raq.x -= 430 * dt; if (fleches.d) raq.x += 430 * dt; raq.l += (raq.cible - raq.l) * Math.min(1, dt * 9); raq.x = Math.max(raq.l / 2, Math.min(W - raq.l / 2, raq.x));
  for (const k in effets) if ((effets[k] -= dt) <= 0) { delete effets[k]; if (k === 'G') raq.cible = R[E.rythme].l; if (k === 'L') for (const b of billes) { b.vx /= .68; b.vy /= .68; } if (k === 'C') lancer(); }
  billes = billes.filter(b => avancer(b, dt)); ennui += dt;
  const peu = E.g.reduce((n, l) => n + l.filter(c => c && c.t !== '#').length, 0) < 4; if (ennui > (peu ? 3 : 7)) {   // rien touché depuis un moment : la bille file vers une brique qui reste
    ennui = peu ? 1 : 4; const B = []; E.g.forEach((l, r) => l.forEach((c, k) => { if (c && c.t !== '#') B.push([(k + .5) * BL, (r + .5) * BH]); })); for (const b of billes) { const v = Math.hypot(b.vx, b.vy), q = B.length && B[Math.floor(Math.random() * B.length)], a = q ? Math.atan2(q[1] - b.y, q[0] - b.x) : Math.atan2(b.vy, b.vx) + (Math.random() - .5) * .9; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; } }
  for (const b of billes) { const v = Math.hypot(b.vx, b.vy); if (v && Math.abs(b.vy) < v * .18) { b.vy = (b.vy < 0 ? -1 : 1) * v * .2; b.vx = Math.sign(b.vx) * Math.sqrt(v * v - b.vy * b.vy); } }
  for (const c of caps) c.y += 105 * dt; caps = caps.filter(c => { if (c.y > RY - 10 && c.y < RY + 14 && Math.abs(c.x - raq.x) < raq.l / 2 + 13) { prendre(c.k); return false; } return c.y < H + 20; });
  for (const t of tirs) t.y -= 480 * dt; tirs = tirs.filter(t => { const c = case_(t.x, t.y); if (c) { frapper(...c); return false; } return t.y > -10; });
  for (const e of eclats) { e.t += dt; e.vy += 420 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.a += 6 * dt; } eclats = eclats.filter(e => e.t < 1.1 && e.y < H); for (const o of ondes) o.t += dt; ondes = ondes.filter(o => o.t < .4);
  if (!E.g.some(r => r.some(b => b && b.t !== '#'))) return reussi();
  if (!billes.length) { E.vies--; Kit.bruit('perd'); if (E.vies <= 0) return perdu(); raq.cible = R[E.rythme].l; caps = []; tirs = []; servir(); garder(); }
}
async function reussi() {
  fini = true; E.score += 1000; const n = E.niveau; E.max = Math.max(E.max, n + 1); Kit.fete(); Kit.bruit('gagne'); Pont.fin({ gagne: true, score: E.score, bonus: 20 }); E.niveau = n + 1; const g = E.g; E.g = MURS[n % MURS.length].map(l => [...l].map(c => c === '.' ? null : { t: c, v: TYPE[c][1] })); garder(); E.g = g;
  const r = await Kit.fenetre(`Mur ${n} abattu !`, `<p class="gros">${Kit.nombre(E.score)} points</p>${n % MURS.length === 0 ? '<p>Vous avez fait tomber tous les murs. On recommence, un peu plus vite.</p>' : ''}`, [{ texte: 'Mur suivant', or: true, valeur: 1 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); if (r === 2) return Pont.retour(); fini = false; mettre(n + 1);
}
async function perdu() {
  fini = true; E.encours = false; const s = E.score, n = E.niveau, avant = Pont.boite?.fiche('casse-briques').meilleur || 0; Pont.fin({ gagne: false, score: s, bonus: n }); garder();
  const r = await Kit.fenetre('Plus de bille', `<p class="gros">${Kit.nombre(s)} points</p><p>Vous êtes au mur ${n}.${s > avant && avant ? ' C’est votre record !' : ''}</p>`, [{ texte: `Reprendre au mur ${n}`, or: true, valeur: 1 }, { texte: 'Repartir du premier mur', valeur: 0 }, { texte: 'Retour à la boîte', valeur: 2 }], { verrou: true }); r === 2 ? Pont.retour() : commencer(E.rythme, r ? n : 1);
}

/* ---------- Dessin ---------- */
const TEINTES = ['', 'hue-rotate(185deg) saturate(.55)', 'hue-rotate(75deg) saturate(.5) brightness(.9)', 'saturate(.12) brightness(1.05)', 'hue-rotate(-38deg) saturate(.9) brightness(.82)', 'hue-rotate(235deg) saturate(.5)'];
function peindreFond() {
  const n = Math.floor((E?.niveau ? E.niveau - 1 : 0) / 5) % TEINTES.length; if (fondPret === n || !I.r.complete || !I.r.naturalWidth) return; fondPret = n; fx.setTransform(S, 0, 0, S, 0, 0); fx.filter = TEINTES[n] || 'none'; for (let y = BAN; y < H + BAN; y += 260) for (let x = 0; x < W; x += 260) fx.drawImage(I.r, x, y, 260, 260); fx.filter = 'none';
  const g = fx.createLinearGradient(0, BAN, 0, BAN + 20); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); fx.fillStyle = g; fx.fillRect(0, BAN, W, 20); if (I.m.complete && I.m.naturalWidth) fx.drawImage(I.m, 0, 0, 1024, 128, 0, 0, W, BAN); fx.fillStyle = '#00000026'; fx.fillRect(0, BAN - 3, W, 3); fx.fillStyle = '#1c0f07'; fx.fillRect(0, BAN - 1, W, 1);
}
function peindreMur() {
  if (!sale || !E?.g || !I.b.complete || !I.b.naturalWidth) return; sale = false; mx.setTransform(S, 0, 0, S, 0, 0); mx.clearRect(0, 0, W, H); mx.shadowColor = '#000a'; mx.shadowBlur = 5 * S; mx.shadowOffsetX = 2 * S; mx.shadowOffsetY = 3 * S;
  E.g.forEach((l, r) => l.forEach((b, c) => { if (!b) return; const t = TYPE[b.t]; mx.drawImage(I.b, ((c * 7 + r * 3) % 4) * 128, t[0] * 64, 128, 64, c * BL, r * BH, BL, BH); }));
  mx.shadowColor = 'transparent'; E.g.forEach((l, r) => l.forEach((b, c) => { if (!b) return; const t = TYPE[b.t]; mx.drawImage(I.b, ((c * 7 + r * 3) % 4) * 128, t[0] * 64, 128, 64, c * BL, r * BH, BL, BH); const coups = t[1] - b.v; if (t[1] < 9 && coups > 0) { mx.strokeStyle = '#000c'; mx.lineWidth = 1; mx.beginPath(); const x = c * BL, y = r * BH; mx.moveTo(x + 9, y); mx.lineTo(x + 13, y + 6); mx.lineTo(x + 10, y + 10); mx.lineTo(x + 15, y + 16); if (coups > 1) { mx.moveTo(x + 32, y + 5); mx.lineTo(x + 24, y + 8); mx.lineTo(x + 19, y + 5); mx.lineTo(x + 13, y + 6); mx.moveTo(x + 24, y + 8); mx.lineTo(x + 22, y + 16); } mx.stroke(); } }));
}
const rr = (x, y, l, h, r) => { cx.beginPath(); cx.roundRect(x, y, l, h, r); };
function compteur(x, t, n) { const s = String(Math.floor(t)).padStart(n, '0'); for (let i = 0; i < s.length; i++) { const a = x + i * 20; cx.fillStyle = '#111'; cx.fillRect(a, 8, 19, 34); cx.fillStyle = '#fdfdfb'; rr(a + 1, 9, 17, 32, 2); cx.fill(); cx.fillStyle = '#0002'; cx.fillRect(a + 1, 25, 17, 1); cx.fillStyle = '#0b0b0b'; cx.fillText(s[i], a + 9.500, 26.500); } }
const RB = { g: null };
function raquette(x, y, l, h) {
  const g = cx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#59626a'); g.addColorStop(.3, '#fbfdff'); g.addColorStop(.6, '#9aa4ac'); g.addColorStop(1, '#353c42'); const o = cx.createLinearGradient(0, y, 0, y + h); o.addColorStop(0, '#7d5410'); o.addColorStop(.3, '#ffe9a6'); o.addColorStop(.6, '#d79d2c'); o.addColorStop(1, '#6e480a');
  rr(x, y, l, h, h * .35); cx.fillStyle = g; cx.fill(); const e = h * .75; rr(x, y - .5, e, h + 1, h * .3); cx.fillStyle = o; cx.fill(); rr(x + l - e, y - .5, e, h + 1, h * .3); cx.fill(); cx.fillStyle = o; cx.fillRect(x + e + h * .25, y, h * .18, h); cx.fillRect(x + l - e - h * .43, y, h * .18, h);
}
function dessiner() {
  peindreFond(); peindreMur(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(fond, 0, 0); cx.setTransform(S, 0, 0, S, 0, 0); if (!E) return;
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = '700 25px Georgia,serif'; compteur(10, E.score, 7); raquette(232, 19, 34, 12); cx.fillStyle = '#1a1a1a'; cx.font = '700 23px Georgia,serif'; cx.textAlign = 'left'; cx.fillText('× ' + E.vies, 274, 26);
  cx.font = '700 15px DM'; cx.fillStyle = '#5b5148'; cx.fillText('Mur', 352, 26.500); cx.font = '700 30px Fraunces,Georgia'; const ar = cx.createLinearGradient(0, 12, 0, 40); ar.addColorStop(0, '#d5202c'); ar.addColorStop(.5, '#e0891b'); ar.addColorStop(1, '#1d56c4'); cx.fillStyle = ar; cx.fillText(E.niveau, 387, 27);
  cx.strokeStyle = '#333'; cx.lineWidth = 2; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(492, 27, 12, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#333'; cx.fillRect(489.500, 9.500, 5, 4); cx.beginPath(); cx.moveTo(492, 27); const an = (E.temps % 60) / 60 * Math.PI * 2; cx.lineTo(492 + Math.sin(an) * 9, 27 - Math.cos(an) * 9); cx.strokeStyle = '#d5202c'; cx.stroke(); cx.textAlign = 'center'; cx.font = '700 25px Georgia,serif'; compteur(W - 110, E.temps, 5);
  cx.save(); cx.beginPath(); cx.rect(0, BAN, W, H); cx.clip(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(mur, 0, Math.round(BAN * S)); cx.setTransform(S, 0, 0, S, 0, BAN * S);
  for (const e of eclats) { cx.save(); cx.globalAlpha = 1 - e.t / 1.1; cx.translate(e.x, e.y); cx.rotate(e.a); cx.fillStyle = e.c; cx.fillRect(-e.s / 2, -e.s / 2, e.s, e.s * .7); cx.restore(); } for (const o of ondes) { const g = cx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 20 + o.t * 130); g.addColorStop(0, `rgba(255,240,170,${.9 - o.t * 2.2})`); g.addColorStop(.6, `rgba(255,140,30,${Math.max(0, .7 - o.t * 1.800)})`); g.addColorStop(1, 'rgba(255,80,0,0)'); cx.fillStyle = g; cx.fillRect(o.x - 80, o.y - 80, 160, 160); }
  for (const c of caps) { cx.fillStyle = '#0006'; rr(c.x - 11, c.y - 5, 26, 14, 7); cx.fill(); cx.fillStyle = BONUS[c.k][1]; rr(c.x - 13, c.y - 7, 26, 14, 7); cx.fill(); cx.fillStyle = '#fff5'; rr(c.x - 10, c.y - 6, 20, 5, 3); cx.fill(); cx.strokeStyle = '#fffb'; cx.lineWidth = 1; rr(c.x - 13, c.y - 7, 26, 14, 7); cx.stroke(); cx.fillStyle = '#fff'; cx.font = '700 11px DM'; cx.fillText(c.k, c.x, c.y + .8); }
  cx.fillStyle = '#ff5b3a'; for (const t of tirs) { cx.fillRect(t.x - 1.300, t.y - 7, 2.600, 11); } cx.fillStyle = '#0007'; rr(raq.x - raq.l / 2 + 3, RY + 4, raq.l, 10, 5); cx.fill(); raquette(raq.x - raq.l / 2, RY, raq.l, 11); if (effets.T) { cx.fillStyle = '#c5303a'; for (const s of [-1, 1]) cx.fillRect(raq.x + s * (raq.l / 2 - 7) - 2.500, RY - 6, 5, 7); } if (effets.C) { cx.fillStyle = '#ffd25799'; cx.fillRect(raq.x - raq.l / 2 + 8, RY - 2, raq.l - 16, 2.500); }
  for (const b of billes) { cx.fillStyle = '#0006'; cx.beginPath(); cx.arc(b.x + 3, b.y + 4, 5, 0, 7); cx.fill(); const g = cx.createRadialGradient(b.x - 1.800, b.y - 2, .5, b.x, b.y, 5.400); if (effets.F) { g.addColorStop(0, '#fff'); g.addColorStop(.4, '#ffd34d'); g.addColorStop(1, '#e0410c'); } else { g.addColorStop(0, '#fff'); g.addColorStop(.5, '#c3cad0'); g.addColorStop(1, '#4a5258'); } cx.fillStyle = g; cx.beginPath(); cx.arc(b.x, b.y, 5.200, 0, 7); cx.fill(); } cx.restore();
}
function tour(t) { requestAnimationFrame(tour); const dt = Math.min(.034, (t - dernier) / 1000); dernier = t; if (texteT > 0 && !billes.some(b => b.colle === 0) && (texteT -= dt * 1000) <= 0) $('#dit').textContent = ''; if (!E || pause || fini || Kit.fenetreOuverte()) return; pas(dt); dessiner(); }

/* ---------- Commandes ---------- */
const fleches = {};
addEventListener('pointermove', e => { if (pause || fini || !E) return; const r = toile.getBoundingClientRect(); raq.x = Math.max(raq.l / 2, Math.min(W - raq.l / 2, (e.clientX - r.left) / r.width * W)); });
$('#jeu').addEventListener('pointerdown', e => { if (e.target.closest('button') || pause || fini || Kit.fenetreOuverte()) return; if (!lancer()) tirer(); });
addEventListener('keydown', e => { if (Kit.fenetreOuverte()) return; if (e.key === 'ArrowLeft') fleches.g = true; else if (e.key === 'ArrowRight') fleches.d = true; else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') return pauser(!pause); else if (e.key === ' ' || e.key === 'ArrowUp') { if (pause) pauser(false); else if (!fini && !lancer()) tirer(); } else return; e.preventDefault(); });
addEventListener('keyup', e => { if (e.key === 'ArrowLeft') fleches.g = false; if (e.key === 'ArrowRight') fleches.d = false; });
function pauser(v) { if (v && (fini || !E?.encours)) return; pause = v; $('#pause').classList.toggle('oui', v); $('#cadre').classList.toggle('vise', !v); fleches.g = fleches.d = false; if (v) garder(); }
addEventListener('blur', () => pauser(true)); addEventListener('pagehide', () => { if (E?.encours && !fini) garder(); }); $('#reprendre').onclick = () => pauser(false);
async function nouvelle(premiere) {
  if (!fini) pauser(true); const m = E?.max || 1, g = [{ cle: 'rythme', titre: 'Rythme', choix: [{ valeur: 'calme', texte: 'Tranquille', detail: 'Grande raquette, cinq vies' }, { valeur: 'normal', texte: 'Normal', detail: 'Bille plus vive, trois vies' }] }]; if (m > 1) g.push({ cle: 'depart', titre: 'Départ', choix: [{ valeur: m, texte: `Mur ${m}`, detail: 'Votre dernier mur' }, { valeur: 1, texte: 'Mur 1', detail: 'Depuis le début' }] });
  const r = await Kit.reglages('Casse-Briques', g, { rythme: E?.rythme || 'calme' }, 'Jouer', '', { verrou: premiere }); if (r) commencer(r.rythme, r.depart || 1);
}
const CAPS = Object.entries(BONUS).map(([k, [t, c]]) => `<tr><td style="width:3.500rem"><span style="display:inline-block;background:${c};color:#fff;border-radius:99px;padding:.1em .9em;font-weight:700">${k}</span></td><td style="text-align:left">${t}</td></tr>`).join('');
Kit.barre({ titre: 'Casse-Briques', nouvelle: () => nouvelle(false), outils: [{ icone: 'pause', texte: 'Pause', faire: () => pauser(!pause) }], regles: `<p>Renvoyez la bille avec la raquette pour casser toutes les briques. Bougez la <b>souris</b> (ou les flèches) et <b>cliquez</b> pour lancer.</p><p>Les briques mousse et granit demandent plusieurs coups. Les briques rayées explosent. L’acier ne casse pas.</p><h3>Les capsules à attraper</h3><table>${CAPS}</table>` });
addEventListener('resize', mesurer); document.fonts?.ready.then(() => dessiner());
const sv = Pont.reprendre(); E = sv; if (E?.encours && E.g) { raq.l = raq.cible = R[E.rythme].l; fini = false; mesurer(); servir(); pauser(true); } else { const e = sv ? { max: sv.max, rythme: sv.rythme } : null; E = null; mesurer(); E = e; nouvelle(true); }
for (const k of ['b', 'r', 'm']) I[k].addEventListener('load', () => { if (!E || E.g) dessiner(); }); requestAnimationFrame(tour);
