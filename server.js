/* Servidor estatico minimo (solo stdlib) para correr la webapp en Think4Ever u otro hosting Node.
   En GitHub Pages este archivo se ignora: Pages sirve los archivos tal cual y no hay proxy,
   asi que alli el "Modo en linea" del chat queda desactivado por diseno (100% local).
   Runtime T4E: escucha en process.env.PORT, respeta BASE_PATH si viene prefijado y usa rutas relativas.
   Proxy del modo en linea: POST api/simsimi/talk lee SIMSIMI_API_KEY SOLO de process.env y reenvia
   por HTTPS al proveedor conversacional configurado. La clave nunca sale al navegador ni a un archivo:
   este modulo no la imprime y no registra el texto enviado. */
'use strict';
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');
const PROXY_PATH = '/api/simsimi/talk';
const UPSTREAM_DEFAULT = 'https://wsapi.simsimi.com/190410/talk';
const MAX_UTEXT = 500;
const MAX_BODY = 8192;
const TIMEOUT_MS = 10000;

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

function json(res, status, obj) {
  const cuerpo = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(cuerpo),
    'Cache-Control': 'no-store'
  });
  res.end(cuerpo);
}

function leerCuerpo(req, cb) {
  let total = 0;
  const partes = [];
  req.on('data', (trozo) => {
    total += trozo.length;
    if (total > MAX_BODY) {
      cb(new Error('cuerpo-grande'));
      req.destroy();
      return;
    }
    partes.push(trozo);
  });
  req.on('end', () => cb(null, Buffer.concat(partes).toString('utf8')));
  req.on('error', () => cb(new Error('cuerpo-ilegible')));
}

/* Busca el texto en los campos habituales del proveedor conversacional, en varios niveles. */
function extraerTexto(datos) {
  if (typeof datos === 'string') return datos.trim();
  if (!datos || typeof datos !== 'object') return '';
  const candidatos = [
    datos.atext, datos.text, datos.reply, datos.response, datos.message, datos.answer,
    datos.data && datos.data.atext, datos.data && datos.data.text, datos.data && datos.data.reply,
    datos.data && datos.data.response, datos.data && datos.data.message, datos.data && datos.data.answer
  ];
  for (const c of candidatos) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return '';
}

function proxyTalk(req, res) {
  const clave = process.env.SIMSIMI_API_KEY;
  if (!clave) {
    /* Sin credencial el modo en linea no existe, pero la pagina sigue funcionando offline. */
    return json(res, 200, { modo: 'offline', motivo: 'sin_credencial' });
  }
  leerCuerpo(req, (err, crudo) => {
    if (err) return json(res, 400, { modo: 'offline', motivo: 'cuerpo_invalido' });
    let entrada;
    try { entrada = JSON.parse(crudo); } catch (e) { entrada = null; }
    const utext = String((entrada && entrada.utext) || '').trim().slice(0, MAX_UTEXT);
    const lang = String((entrada && entrada.lang) || 'es').slice(0, 8).replace(/[^a-zA-Z-]/g, '') || 'es';
    if (!utext) return json(res, 400, { modo: 'offline', motivo: 'sin_texto' });

    let destino;
    try { destino = new URL(process.env.SIMSIMI_API_URL || UPSTREAM_DEFAULT); } catch (e) {
      return json(res, 200, { modo: 'offline', motivo: 'upstream_config' });
    }
    const transporte = destino.protocol === 'http:' ? http : https;
    const cuerpo = JSON.stringify({ utext: utext, lang: lang });
    let respondido = false;
    const responder = (status, obj) => {
      if (respondido) return;
      respondido = true;
      json(res, status, obj);
    };
    const peticion = transporte.request({
      protocol: destino.protocol,
      hostname: destino.hostname,
      port: destino.port || (destino.protocol === 'http:' ? 80 : 443),
      path: destino.pathname + destino.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(cuerpo),
        'x-api-key': clave
      },
      timeout: TIMEOUT_MS
    }, (arriba) => {
      let total = 0;
      const trozos = [];
      arriba.on('data', (t) => {
        total += t.length;
        if (total > 262144) { arriba.destroy(); return; }
        trozos.push(t);
      });
      arriba.on('end', () => {
        const crudoUp = Buffer.concat(trozos).toString('utf8');
        /* Solo se acepta JSON del proveedor: una pagina de error en texto o HTML nunca se
           muestra como si fuera la respuesta del bot (se degrada a la respuesta local). */
        let datos = null;
        try { datos = JSON.parse(crudoUp); } catch (e) { datos = null; }
        const texto = extraerTexto(datos);
        if (arriba.statusCode >= 200 && arriba.statusCode < 300 && texto) {
          return responder(200, { modo: 'online', texto: texto.slice(0, 900) });
        }
        /* Error del proveedor: el cliente cae a su respuesta local; no se filtra el cuerpo ajeno. */
        console.log('[proxy] modo en linea sin respuesta util (status ' + arriba.statusCode + ')');
        responder(502, { modo: 'offline', motivo: 'upstream_sin_texto' });
      });
      arriba.on('error', () => {
        console.log('[proxy] modo en linea: error leyendo la respuesta del proveedor');
        responder(502, { modo: 'offline', motivo: 'upstream_error' });
      });
    });
    peticion.on('timeout', () => {
      peticion.destroy();
      console.log('[proxy] modo en linea: timeout del proveedor');
      responder(504, { modo: 'offline', motivo: 'timeout' });
    });
    peticion.on('error', (e) => {
      console.log('[proxy] modo en linea: error de red (' + (e.code || 'sin_codigo') + ')');
      responder(502, { modo: 'offline', motivo: 'upstream_error' });
    });
    peticion.end(cuerpo);
  });
}

const server = http.createServer((req, res) => {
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
  if (urlPath === PROXY_PATH) {
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8', Allow: 'POST' });
      return res.end(JSON.stringify({ modo: 'offline', motivo: 'metodo_no_permitido' }));
    }
    return proxyTalk(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Metodo no permitido');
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
    /* Texto (html, css, js, json, md, manifest, sw): siempre se revalida, para que una
       version nueva de la app llegue a quien ya la tenia abierta o instalada.
       Solo los binarios (iconos e imagenes) se cachean fuerte: no cambian entre versiones. */
    const cacheableFuerte = /\.(png|svg|jpe?g|webp|ico)$/i.test(destino);
    res.writeHead(200, {
      'Content-Type': tipo,
      'Content-Length': st.size,
      'Cache-Control': cacheableFuerte ? 'public, max-age=3600' : 'no-cache'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(destino).pipe(res);
  });
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log('Bogota en una webapp escuchando en puerto ' + PORT + (BASE ? ' base=' + BASE : ''));
  });
}

module.exports = { server, extraerTexto, PROXY_PATH };
