// La Belote : l'ordre des cartes, les cartes permises et les points, comparés à une seconde écriture des règles, sur de vraies manches.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, '../app/jeux/belote/index.html'), 'utf8'), de = page.indexOf('const names='), a = page.indexOf('\nfunction tally()');
const J = new Function('Pont', page.slice(de, a) + '\nreturn{lire:()=>g,mettre:x=>g=x,start,bid,chooseBid,choosePlay,options,play,best,strength,value,next,ranks}')({ debut() {} });
const ATOUT = ['V', '9', 'A', '10', 'R', 'D', '8', '7'], AUTRE = ['A', '10', 'R', 'D', 'V', '9', '8', '7'], PA = { V: 20, 9: 14, A: 11, 10: 10, R: 4, D: 3 }, PN = { A: 11, 10: 10, R: 4, D: 3, V: 2 };
const coul = c => c >> 3, rang = c => J.ranks[c % 8], force = (c, atout, demande) => coul(c) === atout ? 200 - ATOUT.indexOf(rang(c)) : coul(c) === demande ? 100 - AUTRE.indexOf(rang(c)) : 0;
const gagnant = (pli, atout) => pli.reduce((x, y) => force(y.c, atout, coul(pli[0].c)) > force(x.c, atout, coul(pli[0].c)) ? y : x);
function permises(main, pli, atout, qui) {
  if (!pli.length) return main; const d = coul(pli[0].c), suit = main.filter(c => coul(c) === d), tete = gagnant(pli, atout), at = main.filter(c => coul(c) === atout), monte = at.filter(c => force(c, atout, d) > force(tete.c, atout, d));
  if (d !== atout && suit.length) return suit; if (d !== atout && tete.p % 2 === qui % 2) return main; return !at.length ? main : monte.length ? monte : at;
}
test('à l’atout : valet, 9, as, 10, roi, dame, 8, 7 ; ailleurs : as, 10, roi, dame, valet, 9, 8, 7', () => {
  J.mettre({ trump: 1 }); const range = t => [...Array(8).keys()].map(i => t * 8 + i).sort((x, y) => J.strength(y) - J.strength(x)).map(rang);
  assert.deepStrictEqual(range(1), ATOUT); for (const t of [0, 2, 3]) assert.deepStrictEqual(range(t), AUTRE);
});
test('chaque atout contre chaque autre, dans les deux sens : le plus fort gagne le pli', () => {
  const faux = []; for (let t = 0; t < 4; t++) for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (x !== y) { const pli = [{ p: 0, c: t * 8 + x }, { p: 3, c: t * 8 + y }]; J.mettre({ trump: t, trick: pli }); if (J.best().c !== gagnant(pli, t).c) faux.push(`${rang(x)} contre ${rang(y)}`); }
  assert.deepStrictEqual([...new Set(faux)], []);
});
test('le règlement affiché dit la même chose', () => {
  assert.match(page, /Atout<\/b><br>Valet, 9, As, 10, Roi, Dame, 8, 7\.<br>20, 14, 11, 10, 4, 3, 0, 0/); assert.match(page, /Autres couleurs<\/b><br>As, 10, Roi, Dame, Valet, 9, 8, 7\.<br>11, 10, 4, 3, 2, 0, 0, 0/);
});
test('3 000 manches : cartes permises, gagnant de chaque pli et 162 points', () => {
  let manches = 0, plis = 0; const faux = { permises: 0, gagnant: 0, points: 0 }, ex = {};
  while (manches < 3000) {
    J.start(); let g = J.lire(); while (g.phase === 'bid') J.bid(J.chooseBid()); if (g.phase === 'redeal') continue; g.phase = 'play'; manches++;
    while (sum(g.wins) < 8) {
      const o = permises(g.hands[g.turn], g.trick, g.trump, g.turn), v = J.options(); if ([...o].sort().join() !== [...v].sort().join()) { faux.permises++; ex.permises ??= `${g.trick.map(x => rang(x.c))} / main ${g.hands[g.turn].map(rang)} : ${v.map(rang)} au lieu de ${o.map(rang)}`; }
      J.play(J.choosePlay()); if (g.phase !== 'trick') continue; plis++; const w = gagnant(g.trick, g.trump); if (w.p !== g.turn) { faux.gagnant++; ex.gagnant ??= `${g.trick.map(x => rang(x.c) + (coul(x.c) === g.trump ? ' atout' : ''))} : gagné par ${rang(g.trick.find(x => x.p === g.turn).c)}`; }
      const pts = sum(g.trick.map(x => (coul(x.c) === g.trump ? PA : PN)[rang(x.c)] || 0)) + (sum(g.wins) === 8 ? (g.wins[g.turn % 2] === 8 ? 100 : 10) : 0); if (pts !== g.amount) faux.points++; g.trick = []; g.phase = 'play';
    }
    if (sum(g.earned) !== (g.wins.includes(8) ? 252 : 162)) faux.points++;
  }
  assert.deepStrictEqual(faux, { permises: 0, gagnant: 0, points: 0 }, `${JSON.stringify(faux)} sur ${plis} plis ; ${JSON.stringify(ex)}`);
});
function sum(L) { return L.reduce((x, y) => x + y, 0); }
