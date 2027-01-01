// Construit les deux dictionnaires compacts (graphe de mots minimal) du jeu de lettres.
//   app/jeux/lettres/mots.bin      tous les mots acceptés
//   app/jeux/lettres/courants.bin  mots courants, pour un adversaire facile
const fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '..');
const plat = m => m.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '');
const bon = m => /^[a-z]{2,15}$/.test(m);

// Mots de deux lettres admis dans les jeux de lettres : les listes y mêlent trop d'abréviations.
const DEUX = 'aa ah ai an as au bi bu ca ce ci da de do du eh en es et eu ex fa fi go ha he hi ho if il in je ka la le li lu ma me mi mu na ne ni no nu oc oh ok om on or os ou pi pu qi ra re ri ru sa se si su ta te to tu un us ut va ve vu wu xi'.split(' ');
const SANS_VOYELLE = new Set(['brr', 'grr', 'pfft', 'psitt', 'pst', 'pschitt', 'zzz', 'hmm', 'pff', 'krch']);

// Mots du correcteur Dicollecte, déployés avec ses règles de terminaisons (pluriels, féminins, conjugaisons).
function dicollecte() {
  const lire = f => fs.readFileSync(path.join(racine, 'node_modules/dictionary-fr', f), 'utf8').split(/\r?\n/);
  const regles = new Map();
  for (const l of lire('index.aff')) {
    const m = l.match(/^SFX\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/); if (!m || /^[YN]$/.test(m[2])) continue;
    const [, drapeau, ote, ajoute, cond] = m;
    if (!regles.has(drapeau)) regles.set(drapeau, []);
    regles.get(drapeau).push({ ote: ote === '0' ? '' : ote, ajoute: ajoute.split('/')[0].replace(/^0$/, ''), cond: cond === '.' ? null : new RegExp(cond + '$') });
  }
  const sortie = new Set();
  for (const l of lire('index.dic').slice(1)) {
    const [entree] = l.split(/\s/); const [mot, drapeaux = ''] = entree.split('/');
    if (!mot || mot[0] !== mot[0].toLowerCase() || /['’.\-\d]/.test(mot)) continue;
    sortie.add(mot);
    for (const d of drapeaux.match(/../g) || []) for (const r of regles.get(d) || [])
      if (mot.endsWith(r.ote) && (!r.cond || r.cond.test(mot))) sortie.add(mot.slice(0, mot.length - r.ote.length) + r.ajoute);
  }
  return sortie;
}
/** Les deux listes de mots, à partir des dictionnaires et des fréquences (dossier sources/, hors du dépôt). */
function listes() {
  const liste = new Set(DEUX);
  for (const m of [...require('an-array-of-french-words'), ...dicollecte()]) {
    const p = plat(m); if (bon(p) && p.length > 2 && (/[aeiouy]/.test(p) || SANS_VOYELLE.has(p))) liste.add(p);
  }
  const frequents = fs.readFileSync(path.join(racine, 'sources/fr_50k.txt'), 'utf8').split('\n').map(l => l.split(' ')[0]);
  const courants = new Set();
  const sur = dicollecte(), ANGLAIS = new Set('jan waters fuel fun tom sam ben dan max ted kit sally job fan set fox ray jet red black white box boss show star stop pool girl boy boys girls story money music man men lady day days night game games play news flash speed power rock soul punk funk live mike jack jimmy bob billy danny rob pat mat les mac hum ok hey mm hmm'.split(' ').filter(m => !['max', 'set', 'box', 'job', 'jet', 'stop', 'star', 'boss', 'flash', 'rock', 'les', 'mat', 'news'].includes(m)));
  frequents.slice(0, 32000).forEach((m, rang) => { const p = plat(m); if (bon(p) && liste.has(p) && sur.has(m) && !ANGLAIS.has(p) && (p.length > 3 || rang < 9000)) courants.add(p); });
  return { liste, courants };
}

function graphe(mots) {
  mots = [...mots].sort();
  // Construction incrémentale de Daciuk : les suffixes identiques sont partagés.
  const registre = new Map(); let nb = 0;
  const nouveau = () => ({ fils: new Map(), fin: false, id: -1 });
  const cle = n => (n.fin ? 1 : 0) + '|' + [...n.fils].map(([c, f]) => c + f.id).join(',');
  const racineG = nouveau(); let pile = [], precedent = '';
  const figer = jusque => {
    while (pile.length > jusque) {
      const { pere, c, n } = pile.pop(); const k = cle(n); const vu = registre.get(k);
      if (vu) pere.fils.set(c, vu); else { n.id = nb++; registre.set(k, n); }
    }
  };
  for (const m of mots) {
    let p = 0; while (p < m.length && p < precedent.length && m[p] === precedent[p]) p++;
    figer(p);
    let n = pile.length ? pile[pile.length - 1].n : racineG;
    for (let i = p; i < m.length; i++) { const f = nouveau(); n.fils.set(m[i], f); pile.push({ pere: n, c: m[i], n: f }); n = f; }
    n.fin = true; precedent = m;
  }
  figer(0);
  // Arêtes sur 32 bits : lettre (5) | fin de mot (1) | dernière sœur (1) | adresse des fils (25).
  const aretes = [0], adresses = new Map(), file = [racineG];
  const placer = n => { if (!n.fils.size) return 0; if (adresses.has(n)) return adresses.get(n); const a = aretes.length; adresses.set(n, a); for (let i = 0; i < n.fils.size; i++) aretes.push(0); file.push(n); return a; };
  file.length = 0; const debut = placer(racineG);
  while (file.length) { const n = file.pop(); let a = adresses.get(n), i = 0; for (const [c, f] of n.fils) { i++; aretes[a++] = ((c.charCodeAt(0) - 97) | (f.fin ? 32 : 0) | (i === n.fils.size ? 64 : 0) | (placer(f) << 7)) >>> 0; } }
  aretes[0] = debut;
  return Buffer.from(Uint32Array.from(aretes).buffer);
}
module.exports = { graphe, plat };
if (require.main === module) {
  const { liste, courants } = listes();
const sortie = path.join(racine, 'app/jeux/lettres'); fs.mkdirSync(sortie, { recursive: true });
for (const [nom, mots] of [['mots', liste], ['courants', courants]]) {
  const b = graphe(mots); fs.writeFileSync(path.join(sortie, nom + '.bin'), b);
  console.log(nom, mots.size, 'mots,', (b.length / 1024).toFixed(0), 'Ko');
}
if (process.argv[2] === 'voir') for (const m of process.argv.slice(3)) console.log(m, liste.has(m), courants.has(m));
}
