// Regla de la webapp publica: CERO persistencia individual.
// Ningun archivo de la app puede escribir en localStorage, sessionStorage, indexedDB ni cookies:
// todo lo individual vive solo en memoria de la pestana (js/almacen-sesion.js).
// El service worker solo cachea el shell publico (GET) y jamas datos de alguien.
// Ejecutar: node tests/validar-sin-persistencia.mjs
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

const PROHIBIDO = /localStorage|sessionStorage|indexedDB|document\.cookie|idbKeyval|localforage/;
/* Unica excepcion permitida y documentada: el barrido de residuos de versiones antiguas,
   que solo BORRA claves viejas (nunca escribe, nunca lee contenido, nunca envia nada). */
const EXCEPCION_BORRADO = "js/limpiar-residuos.js";
/* Quita comentarios (de bloque y de linea) antes de buscar: el nombre de la API que se
   prohibe puede aparecer en un comentario o en un aviso, nunca en codigo. */
function sinComentarios(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}
const fuentes = [];
for (const f of readdirSync(join(root, "js"))) {
  if (/\.js$/.test(f)) fuentes.push("js/" + f);
}
fuentes.push("sw.js", "server.js");

const culpables = [];
for (const rel of fuentes) {
  if (rel === EXCEPCION_BORRADO) continue;
  const src = sinComentarios(readFileSync(join(root, rel), "utf8"));
  src.split(/\r?\n/).forEach((linea, i) => {
    if (PROHIBIDO.test(linea)) culpables.push(rel + ":" + (i + 1) + " " + linea.trim().slice(0, 90));
  });
}
ok(culpables.length === 0, "ningun modulo de la app usa almacenamiento persistente (localStorage/sessionStorage/indexedDB/cookie)" +
  (culpables.length ? " -> " + culpables.join(" | ") : ""));

// La excepcion se comporta como tal: solo borra claves viejas, nunca escribe.
{
  const src = sinComentarios(readFileSync(join(root, EXCEPCION_BORRADO), "utf8"));
  ok(/removeItem/.test(src), "limpiar-residuos borra las claves de versiones antiguas");
  ok(!/\.setItem\s*\(/.test(src) && !/sessionStorage|indexedDB|document\.cookie/.test(src),
    "limpiar-residuos NUNCA escribe: ni setItem ni otras APIs de almacenamiento");
}

// El almacen de sesion existe, es volatil y no toca ninguna API de almacenamiento.
{
  const src = readFileSync(join(root, "js", "almacen-sesion.js"), "utf8");
  ok(!PROHIBIDO.test(sinComentarios(src)), "js/almacen-sesion.js no usa ninguna API de almacenamiento");
  ok(/function olvidarTodo/.test(src), "js/almacen-sesion.js puede olvidar todo (volatil por diseno)");
  const ui = readFileSync(join(root, "js", "app.js"), "utf8");
  ok(/AlmacenSesion\.leer|AlmacenSesion\.guardar/.test(ui), "js/app.js guarda sus marcas y recordatorios en el almacen de sesion");
  const est = readFileSync(join(root, "js", "estudiantes.js"), "utf8");
  ok(/AlmacenSesion\.leer|AlmacenSesion\.guardar/.test(est), "js/estudiantes.js guarda sus marcas, recordatorios y borradores en el almacen de sesion");
}

// El interruptor de tema tampoco persiste: solo sesion (misma regla que el resto).
{
  const src = readFileSync(join(root, "js", "tema.js"), "utf8");
  ok(!PROHIBIDO.test(sinComentarios(src)), "js/tema.js no usa almacenamiento persistente (el tema elegido es solo de sesion)");
  ok(/AlmacenSesion\.leer/.test(src) && /prefers-color-scheme/.test(src),
    "el tema se elige por sesion y por defecto sigue la preferencia del sistema");
}

// El CSS define los dos temas con las mismas variables de superficie.
{
  const src = readFileSync(join(root, "css", "styles.css"), "utf8");
  ok(/\[data-tema="oscuro"\]/.test(src), "existe el tema oscuro [data-tema=oscuro]");
  ok(/\[data-tema="oscuro"\][\s\S]{0,4000}--aurora/.test(src), "el tema oscuro reemplaza el aurora de fondo");
}

// El service worker solo cachea el shell (GET) y nunca una peticion con metodo distinto.
{
  const src = readFileSync(join(root, "sw.js"), "utf8");
  ok(/event\.request\.method !== "GET"/.test(src), "el service worker ignora todo lo que no sea GET (el proxy del modo en linea pasa limpio)");
  ok(/js\/almacen-sesion\.js/.test(src), "el service worker precachea js/almacen-sesion.js");
}

// Las leyendas de la UI ya no prometen que algo se guarda en el dispositivo.
{
  const html = readFileSync(join(root, "index.html"), "utf8");
  ok(!/se guarda <strong>solo en este navegador<\/strong>/.test(html), "la UI no promete que la resena se guarda en el navegador");
  ok(!/Tus marcas se guardan solo en este navegador/.test(html), "la UI no promete que las marcas se guardan en el navegador");
}

console.log(fallos === 0 ? "TODO PASS (sin persistencia)" : "HAY " + fallos + " FALLOS");
process.exit(fallos === 0 ? 0 : 1);