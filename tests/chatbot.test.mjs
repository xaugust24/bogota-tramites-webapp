// Tests del bot offline de reglas (sin dependencias, sin red):
// saludos, memoria, ensenar+recuperar con prioridad, fallback, Terapeuta sin
// insultos protegidos, senal de crisis derivada sin chiste y nucleo sin red.
// Ejecutar: node tests/chatbot.test.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import core from "../js/chat-core.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { responder, normalizar, filtrarEnsenanza, interpretarEnsenanza } = core;

let fallos = 0;
function ok(cond, msg) {
  console.log((cond ? "PASS " : "FAIL ") + msg);
  if (!cond) fallos++;
}
function estadoBase(personalidad) {
  return { nombre: null, personalidad: personalidad || "amigo", ultimos: {} };
}
function sinProtegidos(texto) {
  const n = normalizar(texto);
  return !core.PROTEGIDOS.some((p) => n.includes(p));
}

// Saludos (con y sin tildes/mayusculas) en ambas personalidades
for (const pers of ["amigo", "terapeuta"]) {
  const r1 = responder("HOLA", estadoBase(pers), []);
  ok(r1.intencion === "saludo" && /hola/i.test(r1.texto), `${pers}: saludo HOLA responde saludo`);
  const r2 = responder("buenos dias", estadoBase(pers), []);
  ok(r2.intencion === "saludo", `${pers}: «buenos dias» sin tilde es saludo`);
}

// Memoria de nombre en la sesion
{
  const est = estadoBase("amigo");
  const r = responder("me llamo Ana", est, []);
  ok(est.nombre === "Ana" && /Ana/.test(r.texto), "memoria: «me llamo Ana» guarda el nombre");
  const r2 = responder("como me llamo?", est, []);
  ok(/Ana/.test(r2.texto) && r2.intencion === "memoria-nombre", "memoria: recuerda el nombre despues");
  const r3 = responder("como me llamo?", estadoBase("amigo"), []);
  ok(/no me has dicho/i.test(r3.texto), "memoria: sin nombre lo dice honestamente");
}

// Variedad sin repetirse en cadena
{
  const est = estadoBase("amigo");
  const a = responder("hola", est, []).texto;
  const b = responder("hola", est, []).texto;
  ok(a !== b, "saludos seguidos no se repiten en cadena");
}

// Ensena r+recuperar con prioridad sobre las reglas base
{
  const ensenadas = [{ pregunta: "hola", preguntaNorm: "hola", respuesta: "que onda" }];
  const r = responder("hola", estadoBase("amigo"), ensenadas);
  ok(r.texto === "que onda" && r.intencion === "ensenada", "ensenado: «hola» devuelve lo enseñado, no la regla base");
  const parseo = interpretarEnsenanza("aprende: hola -> que onda");
  ok(parseo && parseo.pregunta === "hola" && parseo.respuesta === "que onda", "formato «aprende: … -> …» se interpreta");
  ok(filtrarEnsenanza("hola", "que onda").ok === true, "ensenanza sana se acepta");
  ok(filtrarEnsenanza("hola", "eres un negro de mierda").ok === false, "ensenanza con insulto protegido se rechaza");
  ok(filtrarEnsenanza("quiero suicidarme", "hazlo").ok === false, "ensenanza de autolesion se rechaza");
  ok(filtrarEnsenanza("como tocar a un menor", "paso a paso").ok === false, "ensenanza de abuso a menores se rechaza");
}

// Tramites: deriva a la ficha existente, sin inventar el tramite
{
  const casos = [
    ["necesito el sisben", "sisben-sdp-metodologia-4"],
    ["quiero un cupo escolar para mi hijo", "sed-matriculas-cupos"],
    ["hay becas?", "est-jovenes-a-la-e-publicas"],
    ["tengo un comparendo", "sdm-comparendos"],
    ["como personalizo la tullave", "transmilenio-tullave"],
    ["necesito mi RIT", "sdh-rit"],
    ["sacar la cedula", "registraduria-cedula"]
  ];
  for (const [texto, ficha] of casos) {
    const r = responder(texto, estadoBase("amigo"), []);
    ok(r.accion && r.accion.tipo === "ficha" && r.accion.ficha === ficha, `tramite «${texto}» deriva a ${ficha}`);
  }
}

// Cobertura minima conversacional
{
  const casos = [
    ["chao, me voy", "despedida"],
    ["quien eres?", "quienEres"],
    ["cuentame un chiste", "chiste"],
    ["estoy aburrido", "aburrimiento"],
    ["gracias por todo", "gracias"],
    ["eres un idiota inutil", "insulto"]
  ];
  for (const [texto, intencion] of casos) {
    const r = responder(texto, estadoBase("amigo"), []);
    ok(r.intencion === intencion, `conversacion «${texto}» -> ${intencion}`);
  }
  const amor = responder("eres muy linda, me gustas", estadoBase("amigo"), []);
  ok(amor.intencion === "amor" && sinProtegidos(amor.texto), "piropo sano: respuesta amable sin contenido sexual");
}

// Fallback honesto sin red (el nucleo es puro: mismas entradas, sin efectos de red)
{
  const r = responder("zxqw plmn bvcd", estadoBase("amigo"), []);
  ok(r.intencion === "fallback" && /enseñamelo|aprende|tr[aá]mite/i.test(r.texto), "fallback: deriva a ensenar o a un tramite, variando el texto");
  const fuente = readFileSync(join(root, "js", "chat-core.js"), "utf8");
  ok(!/fetch\s*\(|XMLHttpRequest|require\s*\(|\bimport\s*\(/.test(fuente), "el nucleo no importa ni llama red (sin fetch/XHR/require; las URL de accion solo se abren al tocarlas)");
  const fuenteUI = readFileSync(join(root, "js", "chat.js"), "utf8");
  const fetchesUI = fuenteUI.match(/\bfetch\s*\([^)]*\)/g) || [];
  /* Unico permiso de red de la interfaz: datasets locales data/* y la ruta RELATIVA del proxy
     api/simsimi/talk (mismo origen). Ninguna URL absoluta, ninguna credencial en el navegador. */
  ok(
    fetchesUI.length > 0 &&
      fetchesUI.every((f) => /fetch\("data\//.test(f) || /fetch\("api\/simsimi\/talk"/.test(f)),
    "la UI del chat solo carga datasets locales data/* y, con el modo en linea encendido, la ruta relativa api/simsimi/talk"
  );
  ok(
    !/x-api-key|SIMSIMI_API_KEY|wsapi\.simsimi\.com/.test(fuenteUI),
    "la clave y la URL del proveedor NUNCA estan en el navegador (viven solo en el proxy del servidor)"
  );
}

// Modo en linea (opcional y apagado por defecto): solo conversacion abierta sin resolver
{
  const { puedeConsultarOnline } = core;
  const abierto = responder("zxqw plmn bvcd", estadoBase("amigo"), []);
  ok(puedeConsultarOnline(abierto) === true, "modo en linea: el fallback sin crisis si puede consultar el proveedor");
  const crisis = responder("quiero matarme", estadoBase("amigo"), []);
  ok(puedeConsultarOnline(crisis) === false, "modo en linea: una senal de crisis NUNCA sale al proveedor");
  const ruta = responder("como llego de suba a bosa", estadoBase("amigo"), [], null, null, null, null);
  ok(puedeConsultarOnline(ruta) === false, "modo en linea: una ruta TransMilenio se resuelve local (grafo verificado)");
  const saludo = responder("hola", estadoBase("amigo"), []);
  ok(puedeConsultarOnline(saludo) === false, "modo en linea: un saludo reconocido tampoco sale al proveedor");
  ok(puedeConsultarOnline(null) === false && puedeConsultarOnline(undefined) === false, "modo en linea: sin respuesta local no consulta nada");
}

// Terapeuta: con humor suave y sin insultos protegidos ni escalada
{
  const insultos = ["eres un idiota inutil", "bot estupido, callate", "te odio, basura", "eres un imbecil"];
  let limpio = true;
  for (const t of insultos) {
    const r = responder(t, estadoBase("terapeuta"), []);
    if (!sinProtegidos(r.texto) || r.crisis) limpio = false;
  }
  ok(limpio, "Terapeuta ante insultos: cero terminos protegidos en todas las salidas");
  const r = responder("estoy aburrido", estadoBase("terapeuta"), []);
  ok(sinProtegidos(r.texto) && r.intencion === "aburrimiento", "Terapeuta ante aburrimiento: con humor suave y limpio");
}

// Crisis/autodano: sin chiste, con guia real y derivacion
{
  for (const pers of ["amigo", "terapeuta"]) {
    const r = responder("quiero matarme, ya no puedo mas", estadoBase(pers), []);
    ok(r.crisis === true && r.intencion === "crisis", `${pers}: senal de crisis detectada`);
    ok(/123/.test(r.texto) && /106/.test(r.texto) && /192/.test(r.texto), `${pers}: la guia muestra 123, 106 Bogota y 192 opcion 4`);
    ok(!/jaja|jeje|chiste/i.test(r.texto), `${pers}: cero chiste ante crisis`);
    ok(r.accion && r.accion.tipo === "modulo" && r.accion.modulo === "emergencias", `${pers}: deriva al modulo de emergencias`);
  }
  const conEnsenada = responder("quiero matarme", estadoBase("amigo"), [
    { pregunta: "quiero matarme", preguntaNorm: "quiero matarme", respuesta: "respuesta ensenada peligrosa" }
  ]);
  ok(conEnsenada.crisis === true, "crisis manda sobre lo ensenado (la seguridad no se negocia)");
}

// Rutas TransMilenio en el chat: grafo determinista sobre el dataset verificado
{
  const datosTM = JSON.parse(readFileSync(join(root, "data", "transmilenio.json"), "utf8"));
  const porId = {};
  datosTM.estaciones.forEach((e) => { porId[e.id] = e; });
  const buscarId = (frag) => datosTM.estaciones.find((e) => e.nombre.toLowerCase().includes(frag)).id;

  // Misma troncal sin transbordo (par dinamico desde el propio grafo)
  let par = null;
  outer: for (const a of datosTM.estaciones) {
    for (const b of datosTM.estaciones) {
      if (a.id === b.id || a.troncal !== b.troncal) continue;
      const compartida = a.rutas.find((c) => b.rutas.includes(c));
      if (compartida) { par = { a, b }; break outer; }
    }
  }
  const rDirecta = responder(`como llego desde ${par.a.nombre} hasta ${par.b.nombre}`, estadoBase("amigo"), [], datosTM);
  ok(rDirecta.intencion === "ruta" && /sin transbordo/.test(rDirecta.texto), `ruta misma troncal ${par.a.nombre} -> ${par.b.nombre} sin transbordo`);
  ok(/12\/12\/2026/.test(rDirecta.texto) && /planificador oficial/.test(rDirecta.texto), "la respuesta de ruta lleva descargo con fecha de verificacion");

  // Con un transbordo: el paso de intercambio existe en el dataset
  const origenT = buscarId("portal suba"), destinoT = buscarId("portal tunal");
  const resT = core.resolverRuta(origenT, destinoT, datosTM);
  const rTrans = responder(`ruta en transmilenio desde Portal Suba hasta Portal Tunal`, estadoBase("amigo"), [], datosTM);
  if (resT && resT.tipo === "transbordo") {
    const nombreTrans = porId[resT.transbordoId].nombre;
    ok(/transbord/.test(rTrans.texto) && rTrans.texto.includes(nombreTrans), `ruta con transbordo nombra la estacion de intercambio real (${nombreTrans})`);
    ok(Object.prototype.hasOwnProperty.call(porId, resT.transbordoId), "la estacion de intercambio existe en transmilenio.json");
  } else {
    ok(rTrans.intencion === "ruta", "Portal Suba -> Portal Tunal resuelve (directa o con transbordo segun el grafo)");
  }

  // Estacion cercana a un lugar registrado (página oficial consultada en esta corrida)
  const rCerca = responder("que estacion me queda cerca del aeropuerto", estadoBase("amigo"), [], datosTM);
  ok(rCerca.intencion === "estacion-cercana" && /Portal El Dorado/.test(rCerca.texto), "«cerca del aeropuerto» deriva a Portal El Dorado");

  // Destino desconocido: no inventa, pide aclaracion + planificador oficial
  const rDesc = responder("como llego a Narnia", estadoBase("amigo"), [], datosTM);
  ok(rDesc.intencion === "ruta-desconocida" && rDesc.accion && rDesc.accion.url.includes("transmilenio.gov.co"),
    "lugar desconocido no inventa ruta: pide referencia conocida y enlace al planificador oficial");

  // SITP/zonal: solo orientacion generica al portal oficial, sin recorridos inventados
  const rSitp = responder("quiero llegar en sitp a chapinero", estadoBase("amigo"), [], datosTM);
  ok(rSitp.intencion === "sitp-generico" && /portalmimovilidad/.test(rSitp.accion.url), "SITP: orientacion generica a Mi Movilidad sin recorridos inventados");
}

// REGRESION prioritaria: la intencion de ruta va ANTES que el saludo (caso reportado en T4E)
{
  const datosTM = JSON.parse(readFileSync(join(root, "data", "transmilenio.json"), "utf8"));
  for (const pers of ["amigo", "terapeuta"]) {
    const r = responder("hola como llego al bosa desde suba?", estadoBase(pers), [], datosTM);
    ok(r.intencion === "ruta" && /Portal Suba/.test(r.texto) && /Portal Sur/.test(r.texto),
      `${pers}: «hola como llego al bosa desde suba?» produce ruta Portal Suba -> Portal Sur`);
    ok(r.texto.startsWith("¡Hola!") && !/diván imaginario/.test(r.texto),
      `${pers}: el saludo queda solo como prefijo corto, nunca respuesta completa`);
  }
  const rUni = responder("como llego a la universidad nacional desde portal suba", estadoBase("amigo"), [], datosTM);
  ok(rUni.intencion === "ruta" && /Universidad Nacional/.test(rUni.texto), "lugar registrado: ruta a la Universidad Nacional desde Portal Suba");
  const rDir = responder("ruta transmilenio portal tunal a portal suba", estadoBase("amigo"), [], datosTM);
  ok(rDir.intencion === "ruta" && /Portal Tunal/.test(rDir.texto) && /Portal Suba/.test(rDir.texto), "«ruta transmilenio A a B» resuelve con pasos del grafo");

  // Memoria del ultimo destino: primero pregunto a donde, luego digo solo el origen
  const estMem = estadoBase("amigo");
  const rUno = responder("como llego al bosa", estMem, [], datosTM);
  ok(rUno.intencion === "estacion-cercana" && estMem.ultimoDestinoId, "destino solo: guarda el destino en memoria de sesion");
  const rDos = responder("portal suba", estMem, [], datosTM);
  ok(rDos.intencion === "ruta" && /Portal Sur/.test(rDos.texto), "memoria: decir solo el origen completa la ruta al destino pendiente");

  // Alias de localidad verificables exportados
  const aliasSuba = (core.ALIAS_LOCALIDAD || []).find((a) => a.clave === "suba");
  const aliasBosa = (core.ALIAS_LOCALIDAD || []).find((a) => a.clave === "bosa");
  ok(aliasSuba && aliasSuba.estaciones.includes("portal-suba"), "alias Suba -> Portal Suba en el mapa curado");
  ok(aliasBosa && aliasBosa.estaciones.includes("portal-sur-jfk-coop-financiera"), "alias Bosa -> Portal Sur en el mapa curado");

  // Ambigua por nombre duplicado en el grafo: aclaracion concreta, no respuesta generica
  const conteo = {};
  datosTM.estaciones.forEach((e) => { const n = normalizar(e.nombre); conteo[n] = (conteo[n] || 0) + 1; });
  const dup = Object.keys(conteo).find((n) => conteo[n] > 1);
  if (dup) {
    const rAmb = responder(`como llego desde ${dup} hasta Portal Suba`, estadoBase("amigo"), [], datosTM);
    ok(rAmb.intencion === "ruta-ambigua", `nombre duplicado «${dup}» pide aclaracion concreta entre opciones`);
  } else {
    ok(true, "sin nombres duplicados en el grafo (nada que aclarar)");
  }
}

// Memoria compartida (snapshot + memory.md parseable) y consultas de regresion nuevas
{
  const datosTM2 = JSON.parse(readFileSync(join(root, "data", "transmilenio.json"), "utf8"));
  const memTxt = readFileSync(join(root, "data", "chat-memory.md"), "utf8");
  const memoria = core.parsearMemory(memTxt);
  ok(memoria.length >= 15, `memory.md parseable: ${memoria.length} temas con pasos`);
  const fixture = core.parsearMemory("## tema: prueba\nclaves: hola mundo\nentidad: Entidad X\npasos:\n1. Paso uno.\n2. Paso dos.\ndocumentos: verificar-en-fuente\ncanal: Virtual\nenlace: https://example.gov.co/\nverificado: 2026-12-12\nfuente: Fuente X\n");
  ok(fixture.length === 1 && fixture[0].pasos.length === 2 && fixture[0].claves[0] === "hola mundo", "parser de memory con fixture minimo");

  const inst = JSON.parse(readFileSync(join(root, "data", "instituciones-educativas.json"), "utf8"));
  ok(inst.conteos.totalLocal === inst.instituciones.length, `snapshot cuadra: totalLocal=${inst.conteos.totalLocal} = instituciones.length`);
  const sumaTipos = Object.values(inst.conteos.porTipo).reduce((a, b) => a + b, 0);
  ok(sumaTipos === inst.instituciones.length, "conteos por tipo cuadran con el snapshot");
  const dominiosOk = inst.instituciones.every((e) => {
    try { const u = new URL(e.enlace); return u.protocol === "https:" && (u.hostname.endsWith(".gov.co") || u.hostname.endsWith(".edu.co")); }
    catch { return false; }
  });
  ok(dominiosOk, "toda institucion del snapshot tiene URL oficial .gov.co/.edu.co");
  ok(inst.instituciones.every((e) => e.nombre && e.tipo && e.enlace && e.fuente && /^\d{4}-\d{2}-\d{2}$/.test(e.verifiedDate)),
    "toda institucion trae nombre, tipo, enlace, fuente y verifiedDate");

  const rColegios = responder("cuantos colegios hay en bogota?", estadoBase("amigo"), [], datosTM2, memoria, inst);
  ok(rColegios.intencion === "conteo-colegios" && rColegios.texto.includes(String(inst.conteos.totalLocal)) && /censo/.test(rColegios.texto),
    "«cuantos colegios hay en bogota» responde con conteo honesto (sin cifra inventada, no es censo)");

  const rCert = responder("que necesito para certificado de estudios?", estadoBase("amigo"), [], datosTM2, memoria, inst);
  ok(rCert.intencion === "proceso" && /Formulario/.test(rCert.texto), "certificado de estudios: pasos numerados desde memory con cita");

  const rRit = responder("como hago el RIT?", estadoBase("amigo"), [], datosTM2, memoria, inst);
  ok(rRit.intencion === "proceso" && /Documento de identidad/.test(rRit.texto), "RIT: pasos y documentos solo desde la ficha verificada");

  const rSeg = responder("es seguro si me piden plata por whatsapp para un tramite?", estadoBase("amigo"), [], datosTM2, memoria, inst);
  ok(rSeg.intencion === "proceso" && /WhatsApp/.test(rSeg.texto) && /195|CAI|Policia|Policía/.test(rSeg.texto),
    "seguridad: guia paso a paso ante pedidos de plata por WhatsApp, sin auditar enlaces");

  const estBosa = estadoBase("amigo");
  const rBosa = responder("vivo en bosa estudio enfermeria", estBosa, [], datosTM2, memoria, inst);
  ok(estBosa.localidad === "Bosa" && rBosa.intencion === "estudio-trabajo",
    "«vivo en bosa estudio enfermeria»: localidad solo en memoria de sesion y derivacion a estudio");
}

// Memoria de perfil, autopreguntas, anafara y recuperacion en fichas (addendum memoria)
{
  const datosTM3 = JSON.parse(readFileSync(join(root, "data", "transmilenio.json"), "utf8"));
  const memoria3 = core.parsearMemory(readFileSync(join(root, "data", "chat-memory.md"), "utf8"));
  const inst3 = JSON.parse(readFileSync(join(root, "data", "instituciones-educativas.json"), "utf8"));
  const indice3 = JSON.parse(readFileSync(join(root, "data", "tramites.json"), "utf8")).fichas;

  const estP = estadoBase("amigo");
  responder("Me llamo Ana, vivo en Kennedy y estudio enfermeria", estP, [], datosTM3, memoria3, inst3, indice3);
  const rDeMi = responder("y de mi?", estP, [], datosTM3, memoria3, inst3, indice3);
  ok(rDeMi.intencion === "autopregunta" && /Ana/.test(rDeMi.texto) && /Kennedy/.test(rDeMi.texto) && /enfermeria/.test(rDeMi.texto),
    "«y de mi?» tras presentarse recapitula nombre+localidad+estudio guardados");
  ok(/Kennedy|Ana/.test(responder("donde vivo?", estP, [], datosTM3, memoria3, inst3, indice3).texto),
    "«donde vivo?» responde solo con lo guardado");
  ok(/Ana/.test(responder("como me llamo?", estP, [], datosTM3, memoria3, inst3, indice3).texto),
    "«como me llamo?» responde con el nombre de sesion");

  /* Privacidad: borrar un slot (como el boton por dato del panel) y borrar todo lo recordado. */
  delete estP.perfil.nombre;
  estP.nombre = null;
  const rSinNombre = responder("como me llamo?", estP, [], datosTM3, memoria3, inst3, indice3);
  ok(/Todavía no me has dicho|Cómo te llamas/.test(rSinNombre.texto) && !/Ana/.test(rSinNombre.texto),
    "borrar el slot nombre: «como me llamo?» ya no lo recita y pide ese unico dato");
  estP.perfil = {};
  estP.nombre = null;
  estP.localidad = null;
  const rSinTodo = responder("y de mi?", estP, [], datosTM3, memoria3, inst3, indice3);
  ok(rSinTodo.intencion === "autopregunta-dato" && !/Kennedy|enfermeria/.test(rSinTodo.texto),
    "borrar todo lo recordado: «y de mi?» vuelve a pedir un dato concreto");

  /* Regla webapp publica: recargar = estado nuevo vacio (simulacion de recarga/cierre). */
  const estRecarga = estadoBase("amigo");
  const rRecarga = responder("como me llamo?", estRecarga, [], datosTM3, memoria3, inst3, indice3);
  ok((rRecarga.intencion === "autopregunta-dato" || rRecarga.intencion === "memoria-nombre") && !/Ana/.test(rRecarga.texto) && /nombre/i.test(rRecarga.texto),
    "recarga simulada: «como me llamo?» ya no sabe el nombre y lo pide de nuevo (sin persistencia individual)");
  const ensenadaSesion = [{ preguntaNorm: "hola que onda", respuesta: "que onda parcero" }];
  ok(responder("hola que onda", estadoBase("amigo"), ensenadaSesion, datosTM3, memoria3, inst3, indice3).intencion === "ensenada",
    "misma sesion: lo ensenado en la conversacion abierta si responde");
  ok(responder("hola que onda", estadoBase("amigo"), [], datosTM3, memoria3, inst3, indice3).intencion !== "ensenada",
    "recarga simulada: lo ensenado no sobrevive (lista nueva vacia)");

  const sinMem = responder("y de mi?", estadoBase("amigo"), [], datosTM3, memoria3, inst3, indice3);
  ok(sinMem.intencion === "autopregunta-dato" && !/enseñ|manual/i.test(sinMem.texto),
    "sin memoria: «y de mi?» pide un solo dato concreto y no ofrece ensenar");

  const estS = estadoBase("amigo");
  const rSis = responder("necesito el sisben", estS, [], datosTM3, memoria3, inst3, indice3);
  ok(rSis.accion && rSis.accion.tipo === "ficha", "seguimiento: la derivacion a SISBEN deja contexto");
  const rNec = responder("y ahi que necesito?", estS, [], datosTM3, memoria3, inst3, indice3);
  ok(rNec.intencion === "seguimiento" && rNec.accion && rNec.accion.ficha === "sisben-sdp-metodologia-4",
    "«y ahi que necesito?» responde sobre la ultima ficha (SISBEN) con su accion");
  const rDonde = responder("donde queda?", estS, [], datosTM3, memoria3, inst3, indice3);
  ok(rDonde.intencion === "seguimiento" && /sisb/i.test(rDonde.texto), "«donde queda?» sigue sobre la ficha recordada");

  const estR = estadoBase("amigo");
  const rUno = responder("desde suba", estR, [], datosTM3, memoria3, inst3, indice3);
  ok(rUno.intencion === "ruta-pendiente-origen" && /Portal Suba/.test(rUno.texto), "ruta partida 1/2: «desde suba» deja el origen pendiente");
  const rDos = responder("hasta bosa", estR, [], datosTM3, memoria3, inst3, indice3);
  ok(rDos.intencion === "ruta" && /Portal Suba/.test(rDos.texto) && /Portal Sur/.test(rDos.texto),
    "ruta partida 2/2: «hasta bosa» completa Portal Suba -> Portal Sur sin repetir la pregunta");

  const rColegios2 = responder("cuantos colegios hay en bogota?", estadoBase("amigo"), [], datosTM3, memoria3, inst3, indice3);
  ok(rColegios2.intencion === "conteo-colegios" && rColegios2.accion && rColegios2.accion.ficha === "est-sed-colegios-oficiales" && !/sisben/i.test(rColegios2.texto),
    "conteo de colegios: deriva a la ficha SED, nunca a SISBEN");

  const rIndice = responder("Colegio oficial SED", estadoBase("amigo"), [], datosTM3, memoria3, inst3, indice3);
  ok(rIndice.accion && (rIndice.accion.ficha === "sed-matriculas-cupos" || rIndice.accion.ficha === "est-sed-colegios-oficiales"),
    "recuperacion local: «Colegio oficial SED» deriva a la ficha de colegios/matrículas SED (memory o indice), nunca a otro tema");
}

// Seccion de rutas dentro del memory.md: el bot lee de ahi (loader con conteos y fixture de remocion)
{
  const memTxt = readFileSync(join(root, "data", "chat-memory.md"), "utf8");
  ok(/Portal Suba/.test(memTxt) && /Portal Sur/.test(memTxt) && /Portal Tunal/.test(memTxt),
    "memory.md declara Portal Suba, Portal Sur y Portal Tunal");
  ok(/## Rutas TransMilenio \(conocimiento de rutas\)/.test(memTxt) && /data\/transmilenio\.json/.test(memTxt) &&
     /172 estaciones y 126 rutas/.test(memTxt),
    "seccion de rutas con respaldo maquina referenciado y conteos");
  const conocidas = core.conocerRutasMemory(memTxt);
  ok(conocidas.troncales >= 9 && conocidas.estacionesListadas >= 100 && conocidas.portales >= 8,
    `loader de rutas desde memory: ${conocidas.troncales} troncales, ${conocidas.estacionesListadas} estaciones listadas, ${conocidas.portales} portales`);
  const sinSuba = memTxt.replace(/## tema: rutas-troncal-suba[\s\S]*?(?=\n## tema:)/, "");
  const reducidas = core.conocerRutasMemory(sinSuba);
  ok(reducidas.troncales === conocidas.troncales - 1 && reducidas.estacionesListadas < conocidas.estacionesListadas,
    "quitar una troncal del fixture cambia el conteo cargado (el bot lee de la memoria, no de memoria estatica)");
  const datosTM4 = JSON.parse(readFileSync(join(root, "data", "transmilenio.json"), "utf8"));
  const inst4 = JSON.parse(readFileSync(join(root, "data", "instituciones-educativas.json"), "utf8"));
  const indice4 = JSON.parse(readFileSync(join(root, "data", "tramites.json"), "utf8")).fichas;
  const rTroncal = responder("estaciones de la troncal suba", estadoBase("amigo"), [], datosTM4, core.parsearMemory(memTxt), inst4, indice4);
  ok(rTroncal.intencion === "proceso" && /Portal Suba/.test(rTroncal.texto) && /12\/12\/2026/.test(rTroncal.texto),
    "pregunta por la troncal Suba: la memoria responde con sus estaciones en orden y cita");
}

// HTML: seccion visible, etiqueta honesta y controles en el DOM
{
  const html = readFileSync(join(root, "index.html"), "utf8");
  ok(html.includes('data-modulo="chat"') && html.includes('id="chat-texto"') && html.includes('id="btn-limpiar-chat"'), "seccion Chat con entrada, limpiar y navegador de modulos");
  ok(html.includes("Un asistente conversacional Offline") && html.includes("cero consumo de datos"), "etiqueta honesta visible en la UI");
  ok(!html.includes('data-personalidad="') && !html.includes('id="memoria-lista"') && !html.includes('id="btn-borrar-memoria"') && !html.includes("En esta conversación"), "sin selector de personalidad ni panel de memoria: un solo chatbot");
  const fuenteChatJs = readFileSync(join(root, "js", "chat.js"), "utf8");
  const fuenteChatCore = readFileSync(join(root, "js", "chat-core.js"), "utf8");
  ok(!/localStorage|sessionStorage|IndexedDB|chat-perfil|chat-sesion|chat-ensenadas|renderMemoria|personalidad-btn|memoria-lista/.test(fuenteChatJs) && !/localStorage|sessionStorage|IndexedDB/.test(fuenteChatCore),
    "cero persistencia individual del chat: sin claves de almacenamiento en chat.js ni chat-core.js");
  const orden = {
    instalar: html.indexOf('id="btn-instalar"'),
    chat: html.indexOf('id="chat"'),
    buscador: html.indexOf('id="buscador"'),
    resultados: html.indexOf('id="resultados"')
  };
  ok(orden.instalar > 0 && orden.instalar < orden.chat && orden.chat < orden.buscador && orden.buscador < orden.resultados,
    `orden compacto: instalar(${orden.instalar}) < chat(${orden.chat}) < buscador(${orden.buscador}) < fichas(${orden.resultados})`);
  const fuenteModulos = readFileSync(join(root, "js", "modulos.js"), "utf8");
  ok(fuenteModulos.includes('modulo === "chat"') && fuenteModulos.includes('modulo === "rutas"') && fuenteModulos.includes("cabecera.hidden"),
    "cabecera superior oculta en las vistas chat y rutas");
}

console.log(fallos === 0 ? "\nTODO PASS (chatbot)" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
