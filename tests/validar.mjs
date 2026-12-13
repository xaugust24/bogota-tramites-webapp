// Validacion sin dependencias: registro de fichas + buscador sin tildes.
// Ejecutar: node tests/validar.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import core from "../js/search-core.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const doc = JSON.parse(readFileSync(join(root, "data", "tramites.json"), "utf8"));
const fichas = doc.fichas || [];
const { buscar, normalizar } = core;

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

// Dominios oficiales permitidos: *.gov.co (incluye bogota.gov.co y subdominios).
// Excepcion documentada: el dominio oficial del SENA es www.sena.edu.co.
function dominioPermitido(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return h.endsWith(".gov.co") || h === "gov.co" || h === "www.sena.edu.co" || h === "sena.edu.co";
  } catch {
    return false;
  }
}

ok(fichas.length >= 20, `hay ${fichas.length} fichas (>= 20)`);
const ids = new Set(fichas.map((f) => f.id));
ok(ids.size === fichas.length, "ids unicos en todas las fichas");

for (const f of fichas) {
  ok(dominioPermitido(f.url), `${f.id}: url https en dominio oficial (${f.url})`);
  ok(/^\d{4}-\d{2}-\d{2}$/.test(f.verifiedDate || ""), `${f.id}: verifiedDate presente (${f.verifiedDate})`);
  ok(!!f.title && !!f.entity && !!f.summary && !!f.nextStep, `${f.id}: titulo/entidad/resumen/siguiente paso`);
  ok(Array.isArray(f.keywords) && f.keywords.length >= 3, `${f.id}: keywords >= 3`);
  if (f.checklistVerified) {
    ok(Array.isArray(f.checklist) && f.checklist.length >= 1, `${f.id}: checklist marcado verificado y con items`);
  } else {
    ok(!f.checklist || f.checklist.length === 0, `${f.id}: checklist NO verificado => vacio (nada inventado)`);
  }
}

function primero(q) {
  const r = buscar(fichas, q, "Todas");
  return r.length ? r[0].id : "(sin resultados)";
}
function contiene(q, id) {
  return buscar(fichas, q, "Todas").some((f) => f.id === id);
}

ok(primero("sisben").startsWith("sisben-"), `buscar "sisben" -> primero ${primero("sisben")}`);
ok(contiene("sisben", "sisben-sol-sdp-registro"), `buscar "sisben" encuentra sisbensol`);
ok(primero("cupo escolar") === "sed-matriculas-cupos", `buscar "cupo escolar" -> ${primero("cupo escolar")}`);
ok(contiene("matricula", "sed-matriculas-cupos"), `buscar "matricula" (sin tilde) encuentra SED`);
ok(primero("comparendo") === "sdm-comparendos", `buscar "comparendo" -> ${primero("comparendo")}`);
ok(contiene("TuLlave", "transmilenio-tullave"), `buscar "TuLlave" encuentra TuLlave`);
ok(primero("RIT") === "sdh-rit", `buscar "RIT" -> ${primero("RIT")}`);
ok(contiene("cedula", "registraduria-cedula"), `buscar "cedula" (sin tilde) encuentra Registraduria`);
ok(primero("pico y placa") === "sdm-pico-y-placa", `buscar "pico y placa" -> ${primero("pico y placa")}`);
ok(contiene("salud", "capital-salud-eps"), `buscar "salud" encuentra Capital Salud`);
ok(normalizar("BOGOTÁ Cédula") === "bogota cedula", "normalizar quita tildes y mayusculas");

console.log(fallos === 0 ? "\nTODO PASS" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
