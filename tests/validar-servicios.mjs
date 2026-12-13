// Validacion de los bloques Mi Barrio / Emergencias / Cerca de mi:
// solo enlaces oficiales verificados (con excepciones documentadas de operadores
// de servicios publicos domiciliarios), sin datos inventados ni mojibake.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const crudo = readFileSync(join(root, "data", "servicios.json"), "utf8");
const doc = JSON.parse(crudo);
const html = readFileSync(join(root, "index.html"), "utf8");

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

// Operadores domiciliarios oficiales con .com.co (Enel, Vanti) son la excepcion documentada:
// sus dominios comerciales son el canal oficial de cortes/reportes para hogares en Bogota.
const EXCEPCIONES = new Set(["www.enel.com.co", "enel.com.co", "www.grupovanti.com", "grupovanti.com"]);
function dominioPermitido(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return h.endsWith(".gov.co") || h.endsWith(".edu.co") || EXCEPCIONES.has(h);
  } catch {
    return false;
  }
}

ok(!/[Ã├┬]/.test(crudo), "sin mojibake en servicios.json");

const grupos = { barrio: "Mi barrio al día", emergencias: "Movilidad y emergencias", cerca: "Salud y servicios cercanos" };
const ids = new Set();
for (const [grupo, etiqueta] of Object.entries(grupos)) {
  const items = doc[grupo] || [];
  ok(items.length >= 3, `${etiqueta}: al menos 3 fichas (${items.length})`);
  ok(html.includes(`data-modulo="${grupo}"`) && html.includes(`id="servicios-${grupo}"`), `${etiqueta}: seccion y contenedor en index`);
  for (const e of items) {
    ok(dominioPermitido(e.url), `${grupo}:${e.id}: url oficial (${e.url})`);
    ok(/^\d{4}-\d{2}-\d{2}$/.test(e.verifiedDate || ""), `${grupo}:${e.id}: verifiedDate presente`);
    ok(!!e.titulo && !!e.entidad && !!e.resumen, `${grupo}:${e.id}: titulo/entidad/resumen`);
    ok(Array.isArray(e.keywords) && e.keywords.length >= 3, `${grupo}:${e.id}: keywords >= 3`);
    ok(!ids.has(e.id), `${grupo}:${e.id}: id unico`);
    ids.add(e.id);
  }
}

const rutasJs = readFileSync(join(root, "js", "rutas.js"), "utf8");
ok(rutasJs.includes("watchPosition"), "GPS continuo con watchPosition (se detiene al volver a tocar el boton)");
ok(rutasJs.includes("operaAhora") || rutasJs.includes("marcaHorario"), "indicador de horario publicado por ruta");
ok(html.includes('id="estacion-cercana"'), "tarjeta superior de estacion mas cercana en el HTML");

console.log(fallos === 0 ? "\nTODO PASS (servicios)" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
