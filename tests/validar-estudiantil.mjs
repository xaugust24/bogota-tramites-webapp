// Validacion del area estudiantil (addendum): ningun numero sin fuente+fecha; comparador con
// fichas incompletas muestra "Sin dato en la fuente"; la resena es solo local (borrador/export).
// Ejecutar: node tests/validar-estudiantil.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import core from "../js/estudiantes-core.js";
import resenas from "../js/resenas-core.js";
import buscarCore from "../js/search-core.js";
import iconos from "../js/iconos.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const doc = JSON.parse(readFileSync(join(root, "data", "estudiantes.json"), "utf8"));
const tramites = JSON.parse(readFileSync(join(root, "data", "tramites.json"), "utf8"));
const { comparar, valorCampo, SIN_DATO, aFichasBuscables, ordenarCalendario } = core;
const { crearBorrador, validarResena, exportarBorradores } = resenas;
const { buscar } = buscarCore;

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}

// Dominios oficiales permitidos: *.gov.co y *.edu.co (universidades publicas/privadas y SED
// usan .edu.co como dominio oficial, igual que el SENA ya documentado en el registro base).
function dominioPermitido(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return h.endsWith(".gov.co") || h === "gov.co" || h.endsWith(".edu.co");
  } catch {
    return false;
  }
}

const CAMPOS_OBJETO = ["costoPublicado", "valorInscripcion", "duracion", "examenPuntaje", "beneficios", "fechasInscripcion"];
function revisarNumeroSinFuente(entrada, etiqueta) {
  for (const campo of CAMPOS_OBJETO) {
    const v = entrada[campo];
    if (v === null || v === undefined) continue;
    ok(
      typeof v === "object" && !!v.valor && dominioPermitido(v.fuenteUrl),
      `${etiqueta}: ${campo} con valor SOLO si trae fuenteUrl oficial (valor: ${String(v && v.valor).slice(0, 40)})`
    );
  }
  for (const campo of ["fechaCierreISO", "fechaISO"]) {
    const v = entrada[campo];
    if (v === null || v === undefined) continue;
    ok(/^\d{4}-\d{2}-\d{2}$/.test(v), `${etiqueta}: ${campo} es fecha ISO (${v})`);
    ok(dominioPermitido(entrada.url) && !!entrada.verifiedDate, `${etiqueta}: ${campo} con su fuente+verifiedDate`);
  }
}

const todos = [
  ...doc.instituciones.map((e) => ["institucion:" + e.id, e]),
  ...doc.programas.map((e) => ["programa:" + e.id, e]),
  ...doc.becas.map((e) => ["beca:" + e.id, e]),
  ...doc.apoyos.map((e) => ["apoyo:" + e.id, e]),
  ...doc.calendario.map((e) => ["calendario:" + e.id, e]),
  ...doc.eventos.map((e) => ["evento:" + e.id, e]),
  ...doc.espacios.map((e) => ["espacio:" + e.id, e]),
  ...doc.empleo.map((e) => ["empleo:" + e.id, e]),
  ...doc.faq.map((e) => ["faq:" + e.id, e]),
];

ok(doc.instituciones.length >= 6, `directorio con ${doc.instituciones.length} instituciones`);
ok(doc.becas.length >= 3, `radar con ${doc.becas.length} becas/convocatorias`);
ok(doc.calendario.filter((c) => c.fechaISO).length >= 5, "calendario con >= 5 fechas verificadas");
ok(doc.faq.length >= 3, `FAQ con ${doc.faq.length} respuestas citadas`);

const ids = new Set();
for (const [etiqueta, e] of todos) {
  ok(dominioPermitido(e.url), `${etiqueta}: url https en dominio oficial (${e.url})`);
  ok(/^\d{4}-\d{2}-\d{2}$/.test(e.verifiedDate || ""), `${etiqueta}: verifiedDate presente`);
  ok(!ids.has(e.id), `${etiqueta}: id unico`);
  ids.add(e.id);
  revisarNumeroSinFuente(e, etiqueta);
  if (e.checklistVerified) {
    ok(Array.isArray(e.checklist) && e.checklist.length >= 1, `${etiqueta}: checklist verificado con items`);
  } else if (Array.isArray(e.checklist)) {
    ok(e.checklist.length === 0, `${etiqueta}: checklist NO verificado debe estar vacio (regla T4E)`);
  }
}
// Lo que la fuente NO publica debe quedar en null, no estimado.
const sena = doc.instituciones.find((i) => i.id === "sena-formacion");
ok(sena && sena.costoPublicado === null && sena.modalidad === null, "SENA sin costo/modalidad inventados (null => «Sin dato»)");
const ud = doc.instituciones.find((i) => i.id === "udistrital-admisiones");
ok(ud && ud.valorInscripcion && /175\.092/.test(ud.valorInscripcion.valor), "UDistrital: valor de inscripción solo el publicado en su instructivo");
const arte = doc.programas.find((p) => p.id === "udistrital-arte-danzario");
ok(arte && arte.examenPuntaje && /250/.test(arte.examenPuntaje.valor), "Arte Danzario: puntaje solo el publicado en la oferta");
const unal = doc.programas.find((p) => p.id === "unal-admisiones-programas");
ok(unal && unal.examenPuntaje === null, "UNAL admisiones sin puntaje inventado (null)");

// --- Comparador con fichas incompletas ---
const r = comparar(doc.instituciones, ["sena-formacion", "udistrital-admisiones", "upn"]);
ok(!r.error && r.instituciones.length === 3, "comparador acepta 3 instituciones");
const filaModalidad = r.filas.find((f) => f.campo === "modalidad");
ok(filaModalidad && filaModalidad.valores.every((v) => v === SIN_DATO), "comparador: modalidad sin fuente => «Sin dato en la fuente»");
const filaCosto = r.filas.find((f) => f.campo === "costoPublicado");
ok(filaCosto && filaCosto.valores[0] === SIN_DATO && filaCosto.valores[1] !== SIN_DATO, "comparador: costo solo donde la fuente lo publica (UDistrital), resto Sin dato");
ok(comparar(doc.instituciones, ["sena-formacion"]).error, "comparador exige al menos 2");
ok(!!comparar(doc.instituciones, idsNaN()).error, "comparador con ids desconocidos devuelve error, no explota");
function idsNaN() { return ["no-existe-1", "no-existe-2"]; }

// --- Calendario ordenado ---
const ordenado = ordenarCalendario(doc.calendario);
const fechas = ordenado.filter((c) => c.fechaISO).map((c) => c.fechaISO);
ok(JSON.stringify(fechas) === JSON.stringify([...fechas].sort()), "calendario ordenado por fecha ascendente");

// --- Buscador unico: lo estudiantil tambien aparece, y lo base no se rompe ---
const extra = aFichasBuscables(doc);
const fusion = [...tramites.fichas, ...extra];
ok(buscar(fusion, "sisben", "Todas")[0].id.startsWith("sisben-"), "buscador fusionado: sisben sigue primero");
ok(buscar(fusion, "jovenes a la e", "Todas").some((f) => f.id === "est-jovenes-a-la-e-publicas"), "fusionado: «jovenes a la e» encuentra la beca");
ok(buscar(fusion, "certificado de estudios", "Todas").some((f) => f.id === "est-faq-certificado-estudios"), "fusionado: «certificado de estudios» encuentra la FAQ");
ok(buscar(fusion, "biblioteca", "Todas").some((f) => f.id.startsWith("est-")), "fusionado: «biblioteca» encuentra espacios/BibloRed");
ok(buscar(fusion, "tullave", "Todas").some((f) => f.id === "transmilenio-tullave"), "fusionado: tullave sigue encontrando TransMilenio");

// --- Resenas: solo borrador local, nunca publicadas ni remotas ---
const errores = validarResena({ seudonimo: "x", institucionId: "", texto: "corto" });
ok(errores.length === 3, "resena invalida devuelve 3 errores (texto, seudonimo, institucion)");
const borrador = crearBorrador(
  { seudonimo: "estudiante_bosa", institucionId: "sena-formacion", texto: "El curso me sirvió mucho, solo que la sede quedaba lejos de mi casa." },
  "2026-12-12"
);
ok(borrador.publicada === false && borrador.remoto === false, "borrador: publicada=false y remoto=false");
ok(borrador.estado === "borrador-pendiente-moderacion", "borrador: estado pendiente de moderacion");
const exportado = JSON.parse(exportarBorradores([borrador], "2026-12-12"));
ok(exportado.borradores.length === 1 && /SOLO en esta pestaña abierta/.test(exportado.nota), "exportacion JSON rotula que nada fue publicado");
const fuenteResenas = readFileSync(join(root, "js", "resenas-core.js"), "utf8");
ok(!/fetch\s*\(|XMLHttpRequest/.test(fuenteResenas), "resenas-core no tiene red (sin fetch/XHR)");
const fuenteUI = readFileSync(join(root, "js", "estudiantes.js"), "utf8");
ok(fuenteUI.includes("sesion:resenas-borradores") && /AlmacenSesion/.test(fuenteUI), "UI guarda los borradores de resena solo en la sesion (sin localStorage)");
ok(/Notification\.requestPermission/.test(fuenteUI) && fuenteUI.includes("recordatorio-beca"), "becas: recordatorio local + Notification API con permiso (sin push)");

// --- Patron replicado fuera de educacion: aviso y resena local tambien en fichas de tramites ---
const fuenteApp = readFileSync(join(root, "js", "app.js"), "utf8");
ok(/Notification\.requestPermission/.test(fuenteApp) && fuenteApp.includes(":aviso"), "fichas de tramites: recordatorio con aviso Notification API (sin push)");
ok(fuenteApp.includes("sesion:resenas-borradores") && fuenteApp.includes("ResenasCore.crearBorrador"), "fichas de tramites: resena de sesion (misma clave compartida, sin almacenamiento)");
ok(fuenteApp.includes("institucionId: ficha.id"), "resena de tramite se guarda asociada a la entidad de su ficha");
const htmlNav = readFileSync(join(root, "index.html"), "utf8");
for (const destino of ["inicio", "datos", "directorio", "fuentes"]) {
  ok(htmlNav.includes(`href="#/seccion/${destino}"`), `acceso rapido visible a #/seccion/${destino} (sidebar)`);
}
for (const idSeccion of ["buscador", "datos-abiertos", "estudiantes", "fuentes-oficiales"]) {
  ok(htmlNav.includes(`id="${idSeccion}"`), `seccion con id="${idSeccion}" existente`);
}

// --- Codificacion limpia y tarjetas sin filas vacias (quejas de las capturas del propietario) ---
const crudoTramites = readFileSync(join(root, "data", "tramites.json"), "utf8");
const crudoEstudiantes = readFileSync(join(root, "data", "estudiantes.json"), "utf8");
ok(!/[Ã├┬]/.test(crudoTramites + crudoEstudiantes), "sin mojibake (Ã/├/┬) en tramites.json ni estudiantes.json");
ok(crudoTramites.includes("Sisbén") && !crudoTramites.includes("Sisb├"), "SISBEN se escribe con tilde correcta, sin doble codificacion");
const fuenteEstUI = readFileSync(join(root, "js", "estudiantes.js"), "utf8");
ok((fuenteEstUI.match(/lineaVerificado\(/g) || []).length >= 6, "verifiedDate visible en tarjetas estudiantiles (directorio, programas, becas, apoyos, espacios/empleo, eventos, FAQ)");
const fuenteDatosJs = readFileSync(join(root, "js", "datos.js"), "utf8");
ok(/origen:\s*"en vivo"/.test(fuenteDatosJs) && /origen:\s*"respaldo estatico"/.test(fuenteDatosJs), "origen CKAN como codigo cerrado exacto (regla T4E disclose origin)");
ok(fuenteEstUI.includes("EstudiantesCore.esSinDato(entrada, par[1])"), "listaDatos omite campos sin dato en tarjetas (el comparador si los conserva)");

// --- Boton de descarga/instalacion PWA (sin APK nativo falso) ---
const fuenteInstalar = readFileSync(join(root, "js", "instalar.js"), "utf8");
ok(fuenteInstalar.includes("beforeinstallprompt") && fuenteInstalar.includes("appinstalled"), "instalar.js maneja beforeinstallprompt/appinstalled");
ok(!/fetch\s*\(|[^\s"']+\.apk/i.test(fuenteInstalar), "instalar.js no descarga ningun archivo .apk ni hace red (solo prompt del navegador)");
const htmlInstalar = readFileSync(join(root, "index.html"), "utf8");
ok(htmlInstalar.includes('id="btn-instalar"') && htmlInstalar.includes('href="#i-descarga"'), "boton de descarga visible en el encabezado con icono propio");
ok(htmlInstalar.includes('id="instalar-msg"'), "mensaje de instalacion/actualizacion visible para la persona");

// --- Modulos con sidebar: cada destino tiene boton + seccion; solo "inicio" visible al cargar ---
const htmlModulos = readFileSync(join(root, "index.html"), "utf8");
const MODULOS = ["inicio", "datos", "rutas", "emergencias", "barrio", "cerca", "chat", "directorio", "programas", "becas", "calendario", "espacios", "empleo", "faq", "resenas", "fuentes"];
for (const m of MODULOS) {
  const veces = (htmlModulos.match(new RegExp(`data-modulo="${m}"`, "g")) || []).length;
  ok(veces >= 2, `sidebar: modulo ${m} con boton y seccion (data-modulo x${veces})`);
}
const seccionesOcultas = (htmlModulos.match(/<section[^>]*data-modulo="[^"]+"[^>]*hidden>/g) || []).length;
ok(seccionesOcultas === MODULOS.length - 1, `al cargar solo "inicio" es visible (${seccionesOcultas} secciones ocultas de ${MODULOS.length - 1})`);
const jsModulos = readFileSync(join(root, "js", "modulos.js"), "utf8");
ok(jsModulos.includes('aria-current') && jsModulos.includes("#/seccion/"), "modulos.js marca aria-current y usa hash #/seccion/<modulo>");
ok((htmlModulos.match(/class="modulo-link"/g) || []).length === MODULOS.length, "sidebar con un boton por modulo");

// --- Diseno Frutiger Aero: sprite propio completo, sin recursos externos en CSS ---
const sprite = readFileSync(join(root, "icons", "categorias.svg"), "utf8");
const idsSprite = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
const esperados = {
  "Salud": "i-salud", "Planeación y SISBEN": "i-escudo", "Educación": "i-gorro",
  "Integración Social": "i-integracion", "Movilidad": "i-autobus", "Hacienda": "i-recibo",
  "Vivienda y Hábitat": "i-casa", "Ambiente": "i-hoja", "Catastro y mapas": "i-pin",
  "Becas y apoyos": "i-medalla", "Empleo y práctica": "i-maletin", "Estudiantes": "i-libro",
  "Puerta oficial": "i-portal", "Nacional": "i-bandera", "Calendario": "i-calendario",
  "Comunidad": "i-bocadillo",
};
for (const [categoria, simbolo] of Object.entries(esperados)) {
  ok(iconos.iconoPara(categoria) === simbolo, `icono ${categoria} -> ${simbolo}`);
  ok(idsSprite.includes(simbolo), `sprite contiene <symbol id="${simbolo}">`);
}
ok(idsSprite.length >= 15, `sprite con ${idsSprite.length} simbolos propios (>= 15)`);
ok(!/fontawesome|font-awesome/i.test(sprite), "sprite sin FontAwesome");
const indexHtml = readFileSync(join(root, "index.html"), "utf8");
const idsInline = [...indexHtml.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
ok(JSON.stringify([...idsInline].sort()) === JSON.stringify([...idsSprite].sort()), "sprite inline en index.html == icons/categorias.svg");
const css = readFileSync(join(root, "css", "styles.css"), "utf8");
ok(!/https?:\/\//.test(css) && !/@import/.test(css) && !/url\s*\(/.test(css), "CSS sin recursos externos (sin http, @import, url() ni webfonts)");
ok(/backdrop-filter/.test(css) && /prefers-reduced-motion/.test(css), "CSS glass con backdrop-filter y prefers-reduced-motion");
ok(iconos.claseCategoria("Planeación y SISBEN") === "cat-planeacion-y-sisben", "claseCategoria normaliza tildes para el degradado por categoria");

console.log(fallos === 0 ? "\nTODO PASS (estudiantil)" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
