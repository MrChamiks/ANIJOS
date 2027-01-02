'use strict';
/* Salade de Fruits : une caisse, des fruits ronds qui tombent, roulent, s'empilent et fusionnent deux par deux.
   Petits pas de temps : on déplace, on écarte ce qui se chevauche, on en déduit les vitesses, puis on frotte. */
(() => {
  const L = 500, H = 640, LIGNE = 92, RAYONS = [19, 26, 34, 42, 52, 63, 74, 86, 99, 113, 130], POINTS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 100], G = 1900, SOUS = 8, DT = 1 / 60, POUSSE = .22;
  class Caisse {
    constructor(hasard = Math.random, etat) { this.r = hasard; this.F = []; this.id = 1; this.points = 0; this.alerte = 0; this.finie = false; if (etat) { Object.assign(this, { id: etat.id, points: etat.points }); this.F = etat.F.map(([k, x, y, a]) => ({ ...this.fruit(k, x, y), a, age: 9 })); } }
    etat() { const n = v => Math.round(v * 100) / 100; return { id: this.id, points: this.points, F: this.F.map(f => [f.k, n(f.x), n(f.y), n(f.a)]) }; }
    fruit(k, x, y) { return { id: this.id++, k, x, y, a: 0, vx: 0, vy: 0, w: 0, R: RAYONS[k], m: RAYONS[k] ** 2, age: 0, haut: 0 }; }
    tirer() { return Math.floor(this.r() * 5); }
    lacher(k, x) { const R = RAYONS[k], f = this.fruit(k, Math.max(R, Math.min(L - R, x)) + (this.r() - .5) * .5, LIGNE - 50); f.vy = 120; f.chute = true; this.F.push(f); return f; }
    secouer() { for (const f of this.F) { f.vx += (this.r() - .5) * 900; f.vy -= 260 + this.r() * 420; f.w += (this.r() - .5) * 12; } this.calme = 2.5; }
    /** Avance d'un soixantième de seconde. Rend les fusions et les chocs de ce pas. */
    pas() {
      const F = this.F, E = { fusions: [], chocs: 0 }, h = DT / SOUS; for (const f of F) { f.age += DT; f.R = RAYONS[f.k] * (f.age < POUSSE && f.ne ? .62 + .38 * f.age / POUSSE : 1); } const P = [], T = F.slice().sort((a, b) => a.x - a.R - (b.x - b.R)); for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length && T[j].x - T[j].R < T[i].x + T[i].R + 14; j++) if (Math.abs(T[i].y - T[j].y) < T[i].R + T[j].R + 14) P.push([T[i], T[j]]);
      // Deux fruits pareils s'unissent à l'instant où ils se touchent : ils ne se repoussent pas, donc pas de rebond avant la fusion.
      const pris = new Map(), unis = [], unir = (a, b) => { pris.set(a, b); pris.set(b, a); unis.push([a, b]); };
      for (let s = 0; s < SOUS; s++) {
        for (const f of F) { f.vy += G * h; f.px = f.x; f.py = f.y; f.x += f.vx * h; f.y += f.vy * h; f.a += f.w * h; f.nf = f.nm = 0; } const C = [];
        for (const [a, b] of P) { const dx = b.x - a.x, dy = b.y - a.y, R = a.R + b.R, d2 = dx * dx + dy * dy; if (d2 >= R * R || pris.get(a) === b) continue; if (a.k === b.k && !pris.has(a) && !pris.has(b)) { unir(a, b); continue; } const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, e = Math.min(R - d, 900 * h), q = e / (a.m + b.m); a.x -= nx * q * b.m; a.y -= ny * q * b.m; b.x += nx * q * a.m; b.y += ny * q * a.m; C.push([a, b, nx, ny, e * a.m * b.m / (a.m + b.m)]); }
        for (const f of F) { if (f.x < f.R) { f.nm = f.R - f.x; f.sm = -1; f.x = f.R; } else if (f.x > L - f.R) { f.nm = f.x - L + f.R; f.sm = 1; f.x = L - f.R; } if (f.y > H - f.R) { f.nf = f.y - H + f.R; f.y = H - f.R; } }
        for (const f of F) { const v = f.vy; f.vx = (f.x - f.px) / h; f.vy = (f.y - f.py) / h; if (v > 260 && f.vy < v * .3) { E.chocs = Math.max(E.chocs, v); } }
        for (const [a, b, nx, ny, n] of C) { const tx = -ny, ty = nx, u = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty - (a.w * a.R + b.w * b.R), k = 3 * (1 / a.m + 1 / b.m), j = Math.max(-.35 * n / h, Math.min(.35 * n / h, -u / k)); a.vx -= tx * j / a.m; a.vy -= ty * j / a.m; b.vx += tx * j / b.m; b.vy += ty * j / b.m; a.w -= 2 * j / (a.m * a.R); b.w -= 2 * j / (b.m * b.R); }
        for (const f of F) { if (f.nf) { const u = f.vx - f.w * f.R, l = .45 * f.nf / h, j = Math.max(-l, Math.min(l, -u / 3)); f.vx += j; f.w -= 2 * j / f.R; } if (f.nm) { const u = f.vy + f.sm * f.w * f.R, l = .2 * f.nm / h, j = Math.max(-l, Math.min(l, -u / 3)); f.vy += j; f.w += f.sm * 2 * j / f.R; } const c = 1 - .25 * h, r = 1 - 1.100 * h; f.vx *= c; f.vy *= c; f.w *= r; const v = Math.hypot(f.vx, f.vy); if (v > 2200) { f.vx *= 2200 / v; f.vy *= 2200 / v; } }
      }
      for (const [a, b] of P) if (a.k === b.k && !pris.has(a) && !pris.has(b) && Math.hypot(a.x - b.x, a.y - b.y) <= a.R + b.R + .8) unir(a, b);
      for (const [a, b] of unis) { const k = a.k + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; this.points += POINTS[k]; E.fusions.push({ k, x, y, points: POINTS[k], a: a.id, b: b.id }); if (k < 11) { const R = RAYONS[k], f = this.fruit(k, Math.max(R * .62, Math.min(L - R * .62, x)), y); f.ne = true; f.R = R * .62; f.vx = (a.vx + b.vx) / 2; f.vy = (a.vy + b.vy) / 2; f.a = a.R > b.R ? a.a : b.a; this.F.push(f); } } if (pris.size) this.F = this.F.filter(f => !pris.has(f));
      this.calme = Math.max(0, (this.calme || 0) - DT); let m = 0; for (const f of this.F) { if (f.y - f.R < LIGNE && f.age > 1.1 && !this.calme && Math.hypot(f.vx, f.vy) < 160) f.haut += DT; else f.haut = Math.max(0, f.haut - DT * 2); m = Math.max(m, f.haut); } this.alerte = m; if (m > 2.2) this.finie = true; return E;
    }
  }
  const api = { L, H, LIGNE, RAYONS, POINTS, DT, Caisse }; if (typeof module !== 'undefined') module.exports = api; else window.Salade = api;
})();
