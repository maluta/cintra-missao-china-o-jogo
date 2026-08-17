/* Apoio para os testes de navegador (test/shots.js e test/touch.js).
 * Sobe um servidor estático do projeto e localiza um Chromium utilizável.
 * Requer Playwright, que NÃO é dependência do jogo — só destes dois testes. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.png': 'image/png'
};

// Servidor estático simples; devolve o index.html para qualquer caminho
// desconhecido, como fazem os servidores de página única.
function serve() {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(fs.readFileSync(path.join(ROOT, 'index.html')));
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(fs.readFileSync(p));
  });
  return new Promise(resolve => {
    server.listen(0, () => resolve({
      server,
      url: 'http://127.0.0.1:' + server.address().port + '/index.html'
    }));
  });
}

// Usa o Chromium do Playwright; se a build exata não estiver em cache,
// aproveita a mais recente já baixada na máquina.
function chromePath(chromium) {
  const wanted = chromium.executablePath();
  if (fs.existsSync(wanted)) return wanted;
  const cache = path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!fs.existsSync(cache)) return undefined;
  const builds = fs.readdirSync(cache)
    .filter(d => /^chromium-\d+$/.test(d))
    .map(d => ({ d, n: parseInt(d.split('-')[1], 10) }))
    .sort((a, b) => b.n - a.n);
  for (const b of builds) {
    const p = path.join(cache, b.d, 'chrome-linux64', 'chrome');
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

module.exports = { serve, chromePath, ROOT };
