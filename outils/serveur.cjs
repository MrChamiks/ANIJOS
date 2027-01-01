// Petit serveur pour essayer la boîte dans un navigateur : node outils/serveur.cjs puis http://localhost:5250
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'app'), T = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff: 'font/woff', json: 'application/json', bin: 'application/octet-stream' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(R, p)); if (!f.startsWith(R)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[f.split('.').pop()] || 'text/plain', 'Cache-Control': 'no-store' }); r.end(e ? '' : d); });
}).listen(process.env.PORT || 5250, '127.0.0.1', () => console.log('http://localhost:5250'));
