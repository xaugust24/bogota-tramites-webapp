// Validacion del modulo Rutas TransMilenio: datos oficiales, integridad estacion<->ruta,
// ubicaciones reales en Bogota y UI con geolocalizacion local. Ejecutar: node tests/validar-rutas.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const crudo = readFileSync(join(root, "data", "transmilenio.json"), "utf8");
const doc = JSON.parse(crudo);
const rutasJs = readFileSync(join(root, "js", "rutas.js"), "utf8");
const html = readFileSync(join(root, "index.html"), "utf8");

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

const estaciones = doc.estaciones || [];
const rutas = doc.rutas || [];
const idsEst = new Set(estaciones.map((e) => e.id));
const codigos = new Set(rutas.map((r) => r.codigo));

ok(estaciones.length >= 150, `estaciones troncales: ${estaciones.length} (>= 150)`);
ok(rutas.length >= 100, `rutas troncales operativas: ${rutas.length} (>= 100)`);
ok(idsEst.size === estaciones.length, "ids de estacion unicos");
ok(codigos.size === rutas.length, "codigos de ruta unicos");
ok(doc.fuente && doc.fuente.servicioEstaciones.includes("transmilenio.gov.co") && doc.fuente.servicioRutas.includes("transmilenio.gov.co"),
  "fuentes GIS oficiales de TransMilenio identificadas en el registro");
ok(/^\d{4}-\d{2}-\d{2}$/.test(doc.fuente.verificado || ""), "fecha de verificacion de fuentes presente");
ok(!/[Ã├┬]/.test(crudo), "sin mojibake en transmilenio.json");

for (const e of estaciones) {
  ok(e.lat > 3.8 && e.lat < 5.0 && e.lon > -74.6 && e.lon < -73.8, `${e.nombre}: coordenadas en Bogota (${e.lat}, ${e.lon})`);
  ok(e.rutas.every((c) => codigos.has(c)), `${e.nombre}: todas sus rutas existen en el registro`);
}
for (const r of rutas) {
  ok(r.estaciones.length >= 2, `ruta ${r.codigo}: al menos 2 estaciones (${r.estaciones.length})`);
  ok(r.estaciones.every((id) => idsEst.has(id)), `ruta ${r.codigo}: estaciones referenciadas existen`);
  ok(!!r.origen && !!r.destino, `ruta ${r.codigo}: origen/destino de la fuente`);
}
const conRutas = estaciones.filter((e) => e.rutas.length).length;
ok(conRutas >= estaciones.length * 0.85, `estaciones con ruta asociada: ${conRutas}/${estaciones.length} (el resto se declara sin ruta en la UI)`);
const portal80 = estaciones.find((e) => e.nombre === "Portal 80");
ok(portal80 && portal80.rutas.includes("D10"), "Portal 80 lista sus rutas reales (incluye D10)");

ok(rutasJs.includes("navigator.geolocation.getCurrentPosition"), "geolocalizacion local del dispositivo (sin enviar posicion a servidores)");
ok(rutasJs.includes("Usted está aquí"), "el mapa muestra el marcador «Usted está aquí»");
ok(rutasJs.includes("haversine") || rutasJs.includes("haversineM"), "distancia a la estacion mas cercana calculada en el dispositivo");
ok(!/https?:\/\//.test(rutasJs.replace(/https:\/\/www\.transmilenio\.gov\.co\/mapas/g, "").replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "")), "rutas.js sin recursos externos (sin CDN ni librerias de mapas; solo namespace SVG y enlace oficial)");
ok(html.includes('data-modulo="rutas"') && html.includes('id="mapa-tm"'), "seccion Rutas TransMilenio en index con mapa SVG propio");

console.log(fallos === 0 ? "\nTODO PASS (rutas)" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
