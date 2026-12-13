// Tests del proxy del modo en linea (sin dependencias, sin tocar el proveedor real):
// un servidor HTTP local hace de proveedor falso mediante SIMSIMI_API_URL, asi se prueba
// el reenvio con la clave, la degradacion a offline y el 405 sin publicar ningun secreto.
// Ejecutar: node tests/proxy-simsimi.test.mjs
import http from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = await import("../server.js");
const { server, extraerTexto, PROXY_PATH } = mod.default || mod;

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

/** Proveedor falso: responde lo que le pidan y deja en "visto" la cabecera y el cuerpo recibidos. */
function proveedorFalso(respuesta, visto) {
  const srv = http.createServer((req, res) => {
    let cuerpo = "";
    req.on("data", (t) => (cuerpo += t));
    req.on("end", () => {
      visto.clave = req.headers["x-api-key"];
      visto.cuerpo = cuerpo;
      visto.veces = (visto.veces || 0) + 1;
      if (visto.caido) {
        res.writeHead(500, { "Content-Type": "application/json" });
        return res.end('{"error":"proveedor caido"}');
      }
      if (visto.roto) {
        res.writeHead(200, { "Content-Type": "text/plain" });
        return res.end("no soy json");
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(respuesta));
    });
  });
  return new Promise((resolve) => srv.listen(0, "127.0.0.1", () => resolve(srv)));
}

function llamar(puerto, ruta, opciones) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      Object.assign({ hostname: "127.0.0.1", port: puerto, path: ruta, method: "POST" }, opciones || {}),
      (res) => {
        let cuerpo = "";
        res.on("data", (t) => (cuerpo += t));
        res.on("end", () => {
          let json = null;
          try { json = JSON.parse(cuerpo); } catch (e) { json = null; }
          resolve({ estado: res.statusCode, cuerpo, json });
        });
      }
    );
    req.on("error", reject);
    req.end(opciones && opciones.cuerpo);
  });
}

const puertoProxy = await new Promise((resolve) => {
  server.listen(0, "127.0.0.1", () => resolve(server.address().port));
});

// 1) La clave NO esta en el codigo: se lee solo de process.env (aqui se prueba borrandola).
delete process.env.SIMSIMI_API_KEY;
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "hola" }) });
  ok(r.estado === 200 && r.json && r.json.modo === "offline",
    "sin SIMSIMI_API_KEY el proxy responde offline (la pagina sigue funcionando)");
}
{
  const r = await llamar(puertoProxy, PROXY_PATH, { method: "GET" });
  ok(r.estado === 405, "GET al proxy: 405, solo se acepta POST");
}

// 2) Con proveedor falso: la clave viaja en la cabecera y el texto vuelve al navegador.
const visto = {};
const falso = await proveedorFalso({ atext: "respuesta del proveedor falso" }, visto);
process.env.SIMSIMI_API_KEY = "clave-de-prueba";
process.env.SIMSIMI_API_URL = "http://127.0.0.1:" + falso.address().port + "/talk";
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "hola", lang: "es" }) });
  ok(r.estado === 200 && r.json && r.json.modo === "online" && r.json.texto === "respuesta del proveedor falso",
    "con credencial: el proxy reenvia y devuelve el texto del proveedor");
  ok(visto.clave === "clave-de-prueba", "la clave se envia al proveedor en la cabecera x-api-key (desde el entorno)");
  ok(visto.veces === 1, "el proxy llamo al proveedor exactamente una vez");
  ok(!JSON.stringify(r.json).includes("clave-de-prueba"), "la clave nunca viaja de vuelta al navegador");
}
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "   " }) });
  ok(r.estado === 400 && r.json && r.json.modo === "offline", "sin texto: 400 y modo offline, se degrada");
}
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "x".repeat(9000) }) });
  ok(r.json && r.json.modo === "offline", "cuerpo enorme: se rechaza en el servidor y degrada a offline");
}

// 3) Proveedor caido o respuesta ilegible: degrada a offline sin filtrar el error ajeno.
visto.caido = true;
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "hola" }) });
  ok(r.json && r.json.modo === "offline", "proveedor con error: modo offline, el navegador cae a su respuesta local");
}
visto.caido = false;
visto.roto = true;
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "hola" }) });
  ok(r.json && r.json.modo === "offline", "respuesta ilegible del proveedor: modo offline, sin texto basura");
}
visto.roto = false;
{
  const r = await llamar(puertoProxy, PROXY_PATH, { cuerpo: JSON.stringify({ utext: "hola" }) });
  ok(r.estado === 200 && r.json.modo === "online", "tras los fallos el proxy se recupera y vuelve a estar en linea");
}

// 4) Rutas estaticas intactas (el proxy no rompe la webapp).
{
  const r = await new Promise((resolve, reject) => {
    http.get("http://127.0.0.1:" + puertoProxy + "/", (res) => {
      let c = "";
      res.on("data", (t) => (c += t));
      res.on("end", () => resolve({ estado: res.statusCode, cuerpo: c }));
    }).on("error", reject);
  });
  ok(r.estado === 200 && /<html/i.test(r.cuerpo), "la portada se sigue sirviendo normalmente");
}
{
  /* El texto se revalida siempre: una version nueva llega a quien ya tenia la app abierta. */
  const r = await new Promise((resolve, reject) => {
    http.get("http://127.0.0.1:" + puertoProxy + "/js/app.js", (res) => {
      res.resume();
      res.on("end", () => resolve({ estado: res.statusCode, cache: res.headers["cache-control"] }));
    }).on("error", reject);
  });
  ok(r.estado === 200 && /no-cache/.test(r.cache || ""), "js y css se sirven con no-cache (nunca quedan viejos en el navegador)");
}
{
  const fuente = readFileSync(join(root, "server.js"), "utf8");
  ok(fuente.includes("process.env.SIMSIMI_API_KEY"), "el proxy lee la clave SOLO de process.env");
  ok(!/QISk0QO4k5OVsLKheQarQ8uYhty08rQcvRc/.test(fuente), "ninguna clave real escrita en el codigo");
}

// 5) extraerTexto: varios formatos de proveedor conversacional.
ok(extraerTexto({ atext: "hola" }) === "hola", "extraerTexto: campo atext");
ok(extraerTexto({ data: { reply: "hola" } }) === "hola", "extraerTexto: campo anidado data.reply");
ok(extraerTexto("texto plano") === "texto plano", "extraerTexto: cuerpo en texto plano");
ok(extraerTexto({}) === "" && extraerTexto(null) === "", "extraerTexto: vacio cuando no hay texto util");

falso.close();
server.close();
console.log(fallos === 0 ? "TODO PASS" : "HAY " + fallos + " FALLOS");
process.exit(fallos === 0 ? 0 : 1);