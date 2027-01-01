// Boîte à outils commune aux jeux : barre du haut, fenêtres, messages, sons, confettis, avatars.
(() => {
  const TRACES = {
    retour: 'M15 5l-7 7 7 7', livre: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15', son: 'M3 9v6h4l5 4V5L7 9ZM16 8q4 4 0 8M19 5q7 7 0 14', muet: 'M3 9v6h4l5 4V5L7 9ZM16 9l6 6m-6 0 6-6',
    oui: 'M3 12l6 6L21 5', non: 'M5 5l14 14m0-14L5 19', idee: 'M9 17c0-3-4-4-4-8a7 7 0 1114 0c0 4-4 5-4 8ZM10 21h4M12 17v-6', neuf: 'M20 12a8 8 0 1 1-2.4-5.7M20 3v5h-5',
    annuler: 'M9 6L4 11l5 5M4 11h10a6 6 0 0 1 0 12', melanger: 'M3 6h4l10 12h4M3 18h4l3.2-3.8M13.8 9.8 17 6h4M18 3l3 3-3 3M18 15l3 3-3 3', pause: 'M8 5v14M16 5v14', joue: 'M7 4l13 8-13 8Z', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14',
    marteau: 'M9.500 9.500l6.500-6.500 5 5-6.500 6.500ZM12 12l-9 9M7.500 7.500l2-2',
    oeil: 'M2 12q10-14 20 0-10 14-20 0ZM12 9a3 3 0 1 0 .01 0', image: 'M3 5h18v14H3ZM3 16l5-5 4 4 3-3 6 6M15.5 9h.01', trier: 'M4 6h16M4 12h11M4 18h6', etoile: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.5 6.500 20.400l1-6.300L3 9.700l6.200-.9Z', loupe: 'M10.500 4a6.500 6.500 0 1 0 .01 0M15.500 15.500 21 21', boite: 'M4 9h16v11H4ZM3 5h18v4H3ZM10 13h4', carte: 'M9 4 3 6.500V20l6-2.500 6 2.500 6-2.500V4l-6 2.500ZM9 4v13.500M15 6.500V20', fleche: 'M5 12h14M13 6l6 6-6 6'
  };
  const icone = (n, t = 22) => `<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="${TRACES[n]}"/></svg>`;
  const racineCommun = new URL('.', document.currentScript.src).href;
  const Kit = window.Kit = { icone };
  const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  Kit.h = h;

  /* ---------- Hasard ---------- */
  Kit.hasard = n => Math.floor(Math.random() * n);
  Kit.auHasard = a => a[Kit.hasard(a.length)];
  Kit.melanger = a => { for (let i = a.length - 1; i > 0; i--) { const j = Kit.hasard(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  Kit.attendre = ms => new Promise(r => setTimeout(r, ms));
  Kit.nombre = n => Math.round(n).toLocaleString('fr-FR');

  /* ---------- Avatars ---------- */
  const PORTRAITS = { papi: 0, mamie: 1, monsieur: 2 };
  Kit.avatar = (nom, taille = '3rem', cadre = true) => {
    const fond = nom in PORTRAITS
      ? `background:url(${racineCommun}images/portraits.webp) ${PORTRAITS[nom] * 50}% 0/302% 202%`
      : `background:${couleur(nom)} url(${racineCommun}avatars/${h(nom)}.svg) center/74% no-repeat`;
    return `<i class="avatar" style="width:${taille};height:${taille};${fond};${cadre ? 'box-shadow:0 0 0 3px #ffe2a0,0 3px 8px #0006' : ''}"></i>`;
  };
  const FONDS = ['#ffd3b0', '#cfe8d4', '#cfe0f5', '#f7d0dc', '#fbe7a8', '#dcd3f3'];
  const couleur = n => FONDS[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % FONDS.length];
  Kit.AVATARS = ['mamie', 'papi', 'monsieur', 'cat-face', 'dog-face', 'rabbit-face', 'fox', 'owl', 'panda', 'koala', 'lion', 'horse-face', 'hedgehog', 'hatching-chick', 'swan', 'parrot', 'turtle', 'dolphin', 'butterfly', 'lady-beetle', 'snail', 'frog', 'sunflower', 'hibiscus', 'cherry-blossom', 'four-leaf-clover', 'strawberry', 'croissant', 'teapot', 'sailboat', 'rainbow'];
  // Adversaires : ceux de La Belote d'abord, pour retrouver les mêmes têtes partout.
  // Celui qui a la même image que vous passe en dernier, avec une autre image.
  Kit.ADVERSAIRES = [{ nom: 'Marie', avatar: 'mamie' }, { nom: 'Louis', avatar: 'monsieur' }, { nom: 'André', avatar: 'papi' }].sort((a, b) => (a.avatar === Pont.avatar) - (b.avatar === Pont.avatar)).map(a => a.avatar === Pont.avatar ? { ...a, avatar: 'four-leaf-clover' } : a);

  /* ---------- Barre du haut ---------- */
  Kit.barre = ({ titre, regles, nouvelle, outils = [] }) => {
    const b = document.getElementById('barre');
    b.innerHTML = `<div class="gauche"><button class="retour" data-k="retour">${icone('retour')}La boîte</button><h1>${titre}</h1></div><div class="centre" role="status"></div><div class="droite"></div>`;
    const d = b.querySelector('.droite');
    const ajouter = (ic, texte, f, court) => { const x = document.createElement('button'); x.className = 'outil' + (court ? ' rond' : ''); x.title = texte; x.setAttribute('aria-label', texte); x.innerHTML = icone(ic) + (court ? '' : `<span class="long">${texte}</span>`); x.onclick = f; d.append(x); return x; };
    for (const o of outils) o.bouton = ajouter(o.icone, o.texte, o.faire);
    if (nouvelle) ajouter('neuf', 'Nouvelle partie', nouvelle);
    if (regles) ajouter('livre', 'Règles', () => Kit.fenetre('Comment jouer ?', regles, [{ texte: 'Retour au jeu', or: true }]));
    const s = ajouter(Pont.son ? 'son' : 'muet', 'Son', () => { Pont.son = !Pont.son; s.innerHTML = icone(Pont.son ? 'son' : 'muet'); Kit.bruit('clic'); }, true);
    b.querySelector('.retour').onclick = () => Pont.retour();
  };
  /** Kit.score({ Points: 12, Niveau: 3 }) remplit le centre de la barre. */
  Kit.score = o => { const c = document.querySelector('#barre .centre'); const t = Object.entries(o).map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join(''); if (c.innerHTML !== t) c.innerHTML = t; };

  /* ---------- Fenêtres ---------- */
  let boite = null;
  /** Ouvre une fenêtre et rend (promesse) la valeur du bouton pressé, ou null si on la ferme. */
  Kit.fenetre = (titre, html, boutons = [{ texte: 'Fermer', or: true }], { verrou = false, pret } = {}) => new Promise(rep => {
    if (boite) { boite.remove(); boite = null; }
    const d = boite = document.createElement('dialog');
    d.innerHTML = `<div class="rangee"><h2>${titre}</h2>${verrou ? '' : `<button class="fermer" aria-label="Fermer">${icone('non')}</button>`}</div><div class="corps">${html}</div><div class="boutons">${boutons.map((b, i) => `<button class="btn ${b.or ? 'or' : ''}" data-i="${i}">${b.texte}</button>`).join('')}</div>`;
    document.body.append(d); let fini = false;
    const finir = v => { if (fini) return; fini = true; if (d.open) d.close(); d.remove(); if (boite === d) boite = null; rep(v); };
    d.addEventListener('click', e => { const b = e.target.closest('.boutons button'); if (b) { Kit.bruit('clic'); const x = boutons[+b.dataset.i]; finir(x.valeur !== undefined ? x.valeur : x.texte); } else if (e.target.closest('.fermer') || (e.target === d && !verrou)) finir(null); });
    d.addEventListener('cancel', e => { e.preventDefault(); if (!verrou) finir(null); });
    d.showModal(); d.scrollTop = 0; pret?.(d, finir);
  });
  Kit.fermerFenetre = () => { if (boite) { boite.close(); boite.remove(); boite = null; } };
  Kit.fenetreOuverte = () => !!boite;
  /** Groupes de choix (niveau, nombre de joueurs…) dans une fenêtre. Rend l'objet des choix, ou null. */
  Kit.reglages = (titre, groupes, actuel = {}, texteBouton = 'Commencer', intro = '', opt = {}) => {
    const v = {}; for (const g of groupes) v[g.cle] = actuel[g.cle] ?? g.choix[g.defaut || 0].valeur;
    const html = intro + groupes.map(g => `<h3>${g.titre}</h3><div class="choix" data-g="${g.cle}" style="grid-template-columns:repeat(${g.choix.length === 4 ? 2 : Math.min(3, g.choix.length)},1fr)">${g.choix.map((c, i) => `<button type="button" data-i="${i}" ${c.desactive ? 'disabled' : ''} aria-pressed="${v[g.cle] === c.valeur}">${c.texte}${c.detail ? `<small>${c.detail}</small>` : ''}</button>`).join('')}</div>`).join('');
    return Kit.fenetre(titre, html, [{ texte: texteBouton, or: true, valeur: true }], {
      ...opt, pret: d => d.addEventListener('click', e => { const b = e.target.closest('.choix button'); if (!b) return; const g = groupes.find(x => x.cle === b.parentNode.dataset.g); v[g.cle] = g.choix[+b.dataset.i].valeur; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); Kit.bruit('clic'); })
    }).then(r => r ? v : null);
  };

  /* ---------- Petits messages ---------- */
  Kit.message = (texte, ms = 2600) => { let z = document.getElementById('bulles'); if (!z) { z = document.createElement('div'); z.id = 'bulles'; z.setAttribute('role', 'status'); document.body.append(z); } z.replaceChildren(); const d = document.createElement('div'); d.textContent = texte; z.append(d); setTimeout(() => d.remove(), ms); };

  /* ---------- Sons (fabriqués sur place, aucun fichier) ---------- */
  let ac = null;
  const son = () => { if (!Pont.son) return null; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch { return null; } return ac; };
  const note = (f, t, d, v = .12, type = 'sine', vers) => { const a = ac, o = a.createOscillator(), g = a.createGain(), m = a.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, m); if (vers) o.frequency.exponentialRampToValueAtTime(vers, m + d); g.gain.setValueAtTime(0, m); g.gain.linearRampToValueAtTime(v, m + .006); g.gain.exponentialRampToValueAtTime(.0001, m + d); o.connect(g).connect(a.destination); o.start(m); o.stop(m + d + .02); };
  const souffle = (d, v, f = 1800, t = 0, q = .8) => { const a = ac, n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = a.createBufferSource(), l = a.createBiquadFilter(), g = a.createGain(); l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.value = v; s.buffer = b; s.connect(l).connect(g).connect(a.destination); s.start(a.currentTime + t); };
  const SONS = {
    clic: () => { souffle(.03, .25, 2600); }, pose: () => { souffle(.05, .5, 1300); note(190, 0, .07, .16, 'sine', 120); }, prend: () => souffle(.035, .28, 2100),
    carte: () => souffle(.1, .3, 3200, 0, .5), jeton: () => { note(2100, 0, .05, .05, 'triangle'); note(2650, .03, .06, .04, 'triangle'); }, non: () => { note(190, 0, .13, .12, 'triangle', 150); note(150, .12, .18, .12, 'triangle', 115); },
    paire: () => { note(660, 0, .14, .09, 'triangle'); note(990, .07, .22, .09, 'triangle'); }, bien: () => { note(523, 0, .16, .09, 'triangle'); note(659, .08, .16, .09, 'triangle'); note(784, .16, .3, .09, 'triangle'); },
    gagne: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .12, i === 5 ? .6 : .2, .1, 'triangle')), perd: () => [392, 349, 311, 262].forEach((f, i) => note(f, i * .17, .3, .09, 'triangle')),
    rebond: () => note(520, 0, .05, .07, 'square', 420), brique: () => { souffle(.05, .3, 2400); note(880 + Math.random() * 120, 0, .06, .05, 'triangle'); }, boum: () => { souffle(.35, .8, 260, 0, .4); note(90, 0, .3, .25, 'sine', 40); }, bonus: () => { note(784, 0, .08, .08, 'square'); note(1175, .07, .14, .07, 'square'); },
    ligne: () => [440, 554, 659, 880].forEach((f, i) => note(f, i * .05, .16, .08, 'triangle')), tourne: () => souffle(.025, .2, 3000), chute: () => { souffle(.06, .55, 700); note(120, 0, .09, .2, 'sine', 70); }
  };
  Kit.bruit = n => { if (son()) try { SONS[n]?.(); } catch { } };

  /* ---------- Confettis ---------- */
  Kit.fete = (ms = 2600) => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    document.getElementById('fete')?.remove();
    const c = document.createElement('canvas'); c.id = 'fete'; document.body.append(c); const L = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
    const P = Array.from({ length: 150 }, () => ({ x: Math.random() * L, y: -20 - Math.random() * H * .5, v: 2 + Math.random() * 3.500, a: Math.random() * 6, r: .05 + Math.random() * .12, t: 7 + Math.random() * 9, c: Kit.auHasard(['#ffda8b', '#e4572e', '#2e86ab', '#3fa66b', '#fff8e4', '#c33c8b']) }));
    const t0 = performance.now(); (function tour(t) { x.clearRect(0, 0, L, H); const reste = 1 - Math.max(0, (t - t0 - ms * .6) / (ms * .4)); if (t - t0 > ms) return c.remove(); x.globalAlpha = Math.max(0, reste); for (const p of P) { p.y += p.v * (H / 620); p.a += p.r; x.save(); x.translate(p.x + Math.sin(p.a) * 14, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.a * 1.700)); x.fillStyle = p.c; x.fillRect(-p.t / 2, -p.t / 3, p.t, p.t * .66); x.restore(); } requestAnimationFrame(tour); })(t0);
  };

  /* ---------- Glisser-déposer à la souris ou au doigt ----------
     prendre(el, e) → élément fantôme (ou null pour refuser) ; survol(x, y, el) ; lacher(x, y, el) ; clic(el). */
  Kit.glisser = (zone, selecteur, { prendre, survol, lacher, clic }) => {
    zone.addEventListener('pointerdown', e => {
      const el = e.target.closest(selecteur); if (!el || e.button || !zone.contains(el)) return;
      e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; let f = null, parti = false;
      const r = el.getBoundingClientRect(), dx = x0 - r.left, dy = y0 - r.top;
      const bouge = ev => {
        if (!parti && Math.hypot(ev.clientX - x0, ev.clientY - y0) > Math.max(12, innerHeight * .016)) {   // une main qui tremble un peu ne fait pas glisser la pièce
          parti = true; f = prendre ? prendre(el, e) : null;
          if (f) { f.style.cssText += `;position:fixed;left:0;top:0;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:50;transition:none`; document.body.append(f); }
        }
        if (f) { f.style.transform = `translate(${ev.clientX - dx}px,${ev.clientY - dy}px) scale(1.06)`; survol?.(ev.clientX, ev.clientY, el); }
      };
      const fin = ev => { removeEventListener('pointermove', bouge); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); if (f) { f.remove(); lacher?.(ev.clientX, ev.clientY, el, ev.type === 'pointercancel'); } else if (!parti && ev.type === 'pointerup') clic?.(el, ev); };
      addEventListener('pointermove', bouge); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    });
  };
})();
