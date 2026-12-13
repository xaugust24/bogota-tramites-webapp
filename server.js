/* Servidor estatico minimo (solo stdlib) para correr la webapp en Think4Ever u otro hosting Node.
   En GitHub Pages este archivo se ignora: Pages sirve los archivos tal cual.
   Runtime T4E: escucha en process.env.PORT, respeta BASE_PATH si viene prefijado y usa rutas relativas. */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.md': 'text/markdown; charset=utf-8'
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Metodo no permitido');
  }
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('URL invalida');
  }
  if (BASE && (urlPath === BASE || urlPath.startsWith(BASE + '/'))) {
    urlPath = urlPath.slice(BASE.length) || '/';
  }
  if (urlPath === '/') urlPath = '/index.html';
  const destino = path.resolve(ROOT, '.' + urlPath);
  if (destino !== ROOT && !destino.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Prohibido');
  }
  fs.stat(destino, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    const tipo = TIPOS[path.extname(destino).toLowerCase()] || 'application/octet-stream';
    const sinCache = destino === path.join(ROOT, 'sw.js') || destino === path.join(ROOT, 'index.html');
    res.writeHead(200, {
      'Content-Type': tipo,
      'Content-Length': st.size,
      'Cache-Control': sinCache ? 'no-cache' : 'public, max-age=3600'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(destino).pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Bogota en una webapp escuchando en puerto ' + PORT + (BASE ? ' base=' + BASE : ''));
});
