// Essai de la vraie application : ANIJOS_ESSAI=tests/app.cjs ANIJOS_DONNEES=<dossier vide> electron .
const fs = require('fs'), path = require('path');
module.exports = async ({ app, fenetre }) => {
  const S = process.env.ANIJOS_SORTIE || path.join(__dirname, '../.cache/captures'); fs.mkdirSync(S, { recursive: true }); const R = [], erreurs = []; const dire = (n, ok, d = '') => { R.push({ n, ok: !!ok, d: String(d) }); };
  const pause = ms => new Promise(r => setTimeout(r, ms)); while (!fenetre() || fenetre().webContents.isLoading()) await pause(100); const f = fenetre(), wc = f.webContents; f.setContentSize(1366, 720);
  wc.on('console-message', e => { const m = e.message ?? '', n = e.level; if (n === 'error' || n === 3) erreurs.push(m + ' ' + (e.sourceId || '')); }); const js = c => wc.executeJavaScript(`(async()=>{${c}})()`), jeu = c => wc.mainFrame.frames[0].executeJavaScript(`(async()=>{${c}})()`), photo = async n => fs.writeFileSync(path.join(S, n + '.png'), (await wc.capturePage()).toPNG());
  try {
    await pause(900); await photo('00-bienvenue'); await js(`document.querySelector('#prenom').value='Mamie';document.querySelector('#prenom').oninput();document.querySelector('dialog .btn.or').click()`); await pause(300); await photo('01-boite');
    dire('profil enregistré sur le disque', JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'donnees/profil.json'), 'utf8')).nom === 'Mamie');
    const part = process.env.ANIJOS_PART || '12', liste = [...(part.includes('1') ? ['belote', 'mahjong', 'lettres', 'rami', 'dominos'] : []), ...(part.includes('2') ? ['puzzle', 'france', 'black-jack', 'blocs', 'casse-briques'] : [])];
    for (const id of liste) {
      const avant = erreurs.length; await js(`ouvrir('${id}')`); await pause(id === 'puzzle' || id === 'lettres' ? 1800 : 1000); await jeu(`const b=document.querySelector('dialog .btn.or');if(b)b.click()`); await pause(id === 'france' ? 6000 : 900); await photo('jeu-' + id); const t = await jeu('return document.title'); dire(id + ' s’ouvre', t && erreurs.length === avant, erreurs.slice(avant).join(' | ')); await js('fermer()'); await pause(200);
    }
    if (part.includes('2')) { await js(`ouvrir('france')`); await pause(900); await jeu(`Kit.fermerFenetre();commencer('rue','facile')`); let q = 0; while (await jeu('return E.attente') && q++ < 60) await pause(300); await pause(2500); dire('vue de rue en direct', await jeu('return !!(globe&&globe.pret)')); await photo('france-rue'); await js('fermer()'); }
    dire('parties en cours affichées', await js(`return document.querySelectorAll('.encours').length`) >= 2, await js(`return [...document.querySelectorAll('.encours')].map(e=>e.parentNode.firstChild.textContent).join(', ')`));
    await js(`Boite.fin('mahjong',{gagne:true,score:3})`); dire('expérience et victoire', await js(`return profil.xp>=50&&profil.jeux.mahjong.victoires===1`)); await js('tiroir(true)'); await pause(500); await photo('02-profil'); await js('tiroir(false)');
  } catch (e) { dire('essai', false, e.stack); }
  fs.writeFileSync(path.join(S, 'resultat.json'), JSON.stringify({ R, erreurs }, null, 1)); app.exit(R.every(r => r.ok) ? 0 : 1);
};
