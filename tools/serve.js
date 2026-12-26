// Lokaal testen:  node tools/serve.js  ->  http://localhost:7900/spellenkast/?lokaal
// Net als online staan de spellenkast en ganzenbord naast elkaar op één adres.
const http = require('http'), fs = require('fs'), path = require('path');
const KAST = path.resolve(__dirname, '..');
const ROOTS = { spellenkast: KAST, ganzenbord: process.env.GANZENBORD || path.resolve(KAST, '..', 'Ganzenbord') };
const PORT = Number(process.env.PORT) || 7900;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.glb': 'model/gltf-binary' };
http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const [, map, ...rest] = url.split('/');
  const root = ROOTS[map];
  if (!root || !rest.length) { res.writeHead(302, { Location: '/spellenkast/' }).end(); return; }
  const bestand = path.normalize(path.join(root, rest.join('/') || 'index.html'));
  if (!bestand.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(bestand, (err, data) => {
    if (err) { res.writeHead(404).end('Niet gevonden'); return; }
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(bestand)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Spellenkast draait op http://localhost:${PORT}/spellenkast/`));
