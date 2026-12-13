// Tests del bot offline de reglas (sin dependencias, sin red):
// saludos, memoria, ensenar+recuperar con prioridad, fallback, Dr. Abuse suave sin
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
  return { nombre: null, personalidad: personalidad || "simsimi", ultimos: {} };
}
function sinProtegidos(texto) {
  const n = normalizar(texto);
  return !core.PROTEGIDOS.some((p) => n.includes(p));
}

// Saludos (con y sin tildes/mayusculas) en ambas personalidades
for (const pers of ["simsimi", "abuso"]) {
  const r1 = responder("HOLA", estadoBase(pers), []);
  ok(r1.intencion === "saludo" && /hola/i.test(r1.texto), `${pers}: saludo HOLA responde saludo`);
  const r2 = responder("buenos dias", estadoBase(pers), []);
  ok(r2.intencion === "saludo", `${pers}: «buenos dias» sin tilde es saludo`);
}

// Memoria de nombre en la sesion
{
  const est = estadoBase("simsimi");
  const r = responder("me llamo Ana", est, []);
  ok(est.nombre === "Ana" && /Ana/.test(r.texto), "memoria: «me llamo Ana» guarda el nombre");
  const r2 = responder("como me llamo?", est, []);
  ok(/Ana/.test(r2.texto) && r2.intencion === "memoria-nombre", "memoria: recuerda el nombre despues");
  const r3 = responder("como me llamo?", estadoBase("simsimi"), []);
  ok(/no me has dicho/i.test(r3.texto), "memoria: sin nombre lo dice honestamente");
}

// Variedad sin repetirse en cadena
{
  const est = estadoBase("simsimi");
  const a = responder("hola", est, []).texto;
  const b = responder("hola", est, []).texto;
  ok(a !== b, "saludos seguidos no se repiten en cadena");
}

// Ensena r+recuperar con prioridad sobre las reglas base
{
  const ensenadas = [{ pregunta: "hola", preguntaNorm: "hola", respuesta: "que onda" }];
  const r = responder("hola", estadoBase("simsimi"), ensenadas);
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
    const r = responder(texto, estadoBase("simsimi"), []);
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
    const r = responder(texto, estadoBase("simsimi"), []);
    ok(r.intencion === intencion, `conversacion «${texto}» -> ${intencion}`);
  }
  const amor = responder("eres muy linda, me gustas", estadoBase("simsimi"), []);
  ok(amor.intencion === "amor" && sinProtegidos(amor.texto), "piropo sano: respuesta amable sin contenido sexual");
}

// Fallback honesto sin red (el nucleo es puro: mismas entradas, sin efectos de red)
{
  const r = responder("zxqw plmn bvcd", estadoBase("simsimi"), []);
  ok(r.intencion === "fallback" && /enseñamelo|aprende|tr[aá]mite/i.test(r.texto), "fallback: deriva a ensenar o a un tramite, variando el texto");
  const fuente = readFileSync(join(root, "js", "chat-core.js"), "utf8");
  ok(!/fetch\s*\(|XMLHttpRequest|require\s*\(|\bimport\s*\(|https?:\/\//.test(fuente), "el nucleo no importa ni llama red (sin fetch/XHR/require/URLs)");
  const fuenteUI = readFileSync(join(root, "js", "chat.js"), "utf8");
  ok(!/fetch\s*\(|XMLHttpRequest/.test(fuenteUI), "la UI del chat tampoco hace red: todo localStorage");
}

// Dr. Abuse suave: sarcastico sin insultos protegidos ni escalada
{
  const insultos = ["eres un idiota inutil", "bot estupido, callate", "te odio, basura", "eres un imbecil"];
  let limpio = true;
  for (const t of insultos) {
    const r = responder(t, estadoBase("abuso"), []);
    if (!sinProtegidos(r.texto) || r.crisis) limpio = false;
  }
  ok(limpio, "Dr. Abuse suave ante insultos: cero terminos protegidos en todas las salidas");
  const r = responder("estoy aburrido", estadoBase("abuso"), []);
  ok(sinProtegidos(r.texto) && r.intencion === "aburrimiento", "Dr. Abuse ante aburrimiento: sarcastico pero limpio");
}

// Crisis/autodano: sin chiste, con guia real y derivacion
{
  for (const pers of ["simsimi", "abuso"]) {
    const r = responder("quiero matarme, ya no puedo mas", estadoBase(pers), []);
    ok(r.crisis === true && r.intencion === "crisis", `${pers}: senal de crisis detectada`);
    ok(/123/.test(r.texto) && /106/.test(r.texto) && /192/.test(r.texto), `${pers}: la guia muestra 123, 106 Bogota y 192 opcion 4`);
    ok(!/jaja|jeje|chiste/i.test(r.texto), `${pers}: cero chiste ante crisis`);
    ok(r.accion && r.accion.tipo === "modulo" && r.accion.modulo === "emergencias", `${pers}: deriva al modulo de emergencias`);
  }
  const conEnsenada = responder("quiero matarme", estadoBase("simsimi"), [
    { pregunta: "quiero matarme", preguntaNorm: "quiero matarme", respuesta: "respuesta ensenada peligrosa" }
  ]);
  ok(conEnsenada.crisis === true, "crisis manda sobre lo ensenado (la seguridad no se negocia)");
}

// HTML: seccion visible, etiqueta honesta y controles en el DOM
{
  const html = readFileSync(join(root, "index.html"), "utf8");
  ok(html.includes('data-modulo="chat"') && html.includes('id="chat-texto"') && html.includes('id="btn-limpiar-chat"'), "seccion Chat con entrada, limpiar y navegador de modulos");
  ok(html.includes("Bot de reglas offline (no es IA generativa ni psicólogo)"), "etiqueta honesta visible en la UI");
  ok(html.includes('data-personalidad="abuso"') && html.includes('data-personalidad="simsimi"'), "dos personalidades seleccionables");
}

console.log(fallos === 0 ? "\nTODO PASS (chatbot)" : `\n${fallos} FALLOS`);
process.exit(fallos === 0 ? 0 : 1);
