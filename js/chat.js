/* Chat sin internet: interfaz del bot de reglas (js/chat-core.js).
   Historial, memoria corta y ensenanzas viven SOLO en localStorage de este navegador.
   Este modulo no hace ninguna llamada de red. */
(function () {
  "use strict";

  var CLAVE_SESION = "bogota-webapp:chat-sesion";
  var CLAVE_PERFIL = "bogota-webapp:chat-perfil";
  var CLAVE_ENSENADAS = "bogota-webapp:chat-ensenadas";
  var MAX_HISTORIAL = 100;

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function leerJson(clave, defecto) {
    try {
      var v = localStorage.getItem(clave);
      return v === null ? defecto : JSON.parse(v);
    } catch (e) { return defecto; }
  }
  function guardarJson(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin espacio */ }
  }

  var sesion = leerJson(CLAVE_SESION, { historial: [], estado: { nombre: null, personalidad: "amigo", ultimos: {} } });
  if (!sesion.estado) sesion.estado = { nombre: null, personalidad: "amigo", ultimos: {} };
  /* Migracion de sesiones guardadas con nombres anteriores de personalidad. */
  if (sesion.estado.personalidad !== "terapeuta") sesion.estado.personalidad = "amigo";
  /* Perfil en clave separada: se puede borrar sin tocar historial ni lo ensenado. */
  sesion.estado.perfil = leerJson(CLAVE_PERFIL, sesion.estado.perfil || {});
  if (sesion.estado.perfil.nombre && !sesion.estado.nombre) sesion.estado.nombre = sesion.estado.perfil.nombre;
  if (sesion.estado.perfil.localidad && !sesion.estado.localidad) sesion.estado.localidad = sesion.estado.perfil.localidad;
  var datosTM = null;
  fetch("data/transmilenio.json")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { datosTM = d; })
    .catch(function () { datosTM = null; });
  if (!Array.isArray(sesion.historial)) sesion.historial = [];
  var ensenadas = leerJson(CLAVE_ENSENADAS, []);
  if (!Array.isArray(ensenadas)) ensenadas = [];
  var ensenanzaPendiente = null; /* {pregunta} cuando se pulsa "Ensenar respuesta" en un mensaje del bot */
  var memoriaEntries = null;
  var datosInst = null;
  fetch("data/chat-memory.md")
    .then(function (r) { return r.ok ? r.text() : null; })
    .then(function (txt) {
      memoriaEntries = (txt && window.ChatCore) ? window.ChatCore.parsearMemory(txt) : null;
    })
    .catch(function () { memoriaEntries = null; });
  fetch("data/instituciones-educativas.json")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { datosInst = d; })
    .catch(function () { datosInst = null; });

  function guardarSesion() {
    if (sesion.historial.length > MAX_HISTORIAL) {
      sesion.historial = sesion.historial.slice(sesion.historial.length - MAX_HISTORIAL);
    }
    var copia = { historial: sesion.historial, estado: Object.assign({}, sesion.estado) };
    delete copia.estado.perfil;
    guardarJson(CLAVE_SESION, copia);
    guardarJson(CLAVE_PERFIL, sesion.estado.perfil || {});
  }

  function indiceActual() {
    return [].concat(window.__tramitesFichas || [], window.__estudiantesFichas || [], window.__serviciosFichas || [])
      .filter(function (f) { return f && f.id && f.title; });
  }

  var SLOTS_MEMORIA = [["nombre", "Nombre"], ["localidad", "Localidad"], ["estudio", "Estudio"], ["ocupacion", "Ocupación"], ["edad", "Edad"]];
  function renderMemoria() {
    var ul = $("memoria-lista");
    if (!ul) return;
    ul.innerHTML = "";
    var per = sesion.estado.perfil || {};
    var alguno = false;
    SLOTS_MEMORIA.forEach(function (par) {
      var v = per[par[0]];
      if (v === null || v === undefined || v === "") return;
      alguno = true;
      var li = el("li");
      li.appendChild(el("span", null, par[1] + ": " + v));
      var btn = el("button", "secundario-btn", "Borrar");
      btn.type = "button";
      btn.addEventListener("click", function () {
        var actual = sesion.estado.perfil || {};
        delete actual[par[0]];
        sesion.estado.perfil = actual;
        if (par[0] === "nombre") sesion.estado.nombre = null;
        if (par[0] === "localidad") sesion.estado.localidad = null;
        guardarSesion();
        renderMemoria();
        var msgE = $("chat-estado");
        if (msgE) msgE.textContent = "Dato borrado de este navegador.";
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    if (!alguno) {
      var liVacio = el("li");
      liVacio.appendChild(el("span", null, "Todavía no recuerdo ningún dato tuyo. Cuéntame tu nombre, tu localidad o qué estudias y lo recuerdo solo aquí."));
      ul.appendChild(liVacio);
    }
  }

  function pintarPersonalidad() {
    document.querySelectorAll(".personalidad-btn").forEach(function (btn) {
      var activa = btn.getAttribute("data-personalidad") === sesion.estado.personalidad;
      btn.setAttribute("aria-pressed", activa ? "true" : "false");
      btn.classList.toggle("chip-activa", activa);
    });
  }

  function burbuja(turno, esBot, preguntaDelUsuario) {
    var fila = el("div", "chat-fila " + (esBot ? "chat-bot" : "chat-tu"));
    var burbujaEl = el("div", "chat-burbuja");
    burbujaEl.appendChild(el("p", null, turno.texto));
    if (turno.accion && turno.accion.tipo === "ficha") {
      var a = el("a", "btn-oficial", turno.accion.etiqueta || "Abrir la ficha");
      a.href = "#/tramite/" + encodeURIComponent(turno.accion.ficha);
      burbujaEl.appendChild(a);
    }
    if (turno.accion && turno.accion.tipo === "externo") {
      var a3 = el("a", "btn-oficial", turno.accion.etiqueta || "Abrir la fuente oficial");
      a3.href = turno.accion.url;
      a3.target = "_blank";
      a3.rel = "noopener";
      burbujaEl.appendChild(a3);
    }
    if (turno.accion && turno.accion.tipo === "modulo") {
      var a2 = el("a", "btn-oficial", turno.accion.etiqueta || "Ir al módulo");
      a2.href = "#/seccion/" + encodeURIComponent(turno.accion.modulo);
      burbujaEl.appendChild(a2);
    }
    if (turno.crisis) {
      var alerta = el("p", "badge error", "Guía de crisis: 123 · Línea 106 Bogotá · 192 opción 4 nacional");
      burbujaEl.appendChild(alerta);
    }
    if (esBot && preguntaDelUsuario) {
      var btnEns = el("button", "secundario-btn chat-ensenar-btn", "Enseñar otra respuesta");
      btnEns.type = "button";
      btnEns.addEventListener("click", function () {
        ensenanzaPendiente = { pregunta: preguntaDelUsuario };
        var entrada = $("chat-texto");
        entrada.placeholder = "Escribe la respuesta que quieres enseñar para «" + preguntaDelUsuario + "»…";
        entrada.focus();
        $("chat-estado").textContent = "Modo enseñar: tu próximo mensaje se guardará SOLO en este navegador como respuesta para esa pregunta. Cancela escribiendo «cancelar».";
      });
      burbujaEl.appendChild(btnEns);
    }
    fila.appendChild(burbujaEl);
    return fila;
  }

  function pintarHistorial() {
    var log = $("chat-log");
    log.innerHTML = "";
    var ultimoDelUsuario = "";
    sesion.historial.forEach(function (turno) {
      if (turno.rol === "tu") {
        ultimoDelUsuario = turno.texto;
        log.appendChild(burbuja(turno, false, null));
      } else {
        log.appendChild(burbuja(turno, true, ultimoDelUsuario));
      }
    });
    log.scrollTop = log.scrollHeight;
    renderMemoria();
  }

  function agregarTurno(rol, texto, extra) {
    var turno = { rol: rol, texto: texto };
    if (extra) {
      if (extra.accion) turno.accion = extra.accion;
      if (extra.crisis) turno.crisis = true;
    }
    sesion.historial.push(turno);
    guardarSesion();
    return turno;
  }

  function guardarEnsenanza(pregunta, respuesta) {
    var filtro = window.ChatCore.filtrarEnsenanza(pregunta, respuesta);
    if (!filtro.ok) return filtro;
    var norm = window.ChatCore.normalizar(pregunta);
    ensenadas = ensenadas.filter(function (e) { return e.preguntaNorm !== norm; });
    ensenadas.push({ pregunta: pregunta.trim(), preguntaNorm: norm, respuesta: respuesta.trim() });
    guardarJson(CLAVE_ENSENADAS, ensenadas);
    return { ok: true };
  }

  function enviar(textoUsuario) {
    var texto = String(textoUsuario || "").trim();
    if (!texto) return;
    var estadoMsg = $("chat-estado");

    /* Cancelar modo enseñar */
    if (ensenanzaPendiente && /^cancelar$/i.test(texto)) {
      ensenanzaPendiente = null;
      $("chat-texto").placeholder = "Escribe tu mensaje…";
      estadoMsg.textContent = "Enseñanza cancelada. Nada se guardó.";
      return;
    }

    /* Una intencion de ruta o una senal de crisis NUNCA se consume como ensenanza:
       se cancela el modo ensenar y el mensaje sigue su curso normal. */
    if (ensenanzaPendiente) {
      var normEnvio = window.ChatCore ? window.ChatCore.normalizar(texto) : texto.toLowerCase();
      var esRutaOCrisis = /(como llego|ruta en transmilenio|ruta transmilenio|que bus tomo|desde .+ (hasta|a) |estacion.*cerca|quiero morir|matarme|suicid)/.test(normEnvio);
      if (esRutaOCrisis) {
        ensenanzaPendiente = null;
        $("chat-texto").placeholder = "Escribe tu mensaje…";
        estadoMsg.textContent = "Modo enseñar cancelado: primero resolvemos tu mensaje.";
      }
    }

    /* Enseñar desde el botón de un mensaje del bot */
    if (ensenanzaPendiente) {
      var preguntaPendiente = ensenanzaPendiente.pregunta;
      ensenanzaPendiente = null;
      $("chat-texto").placeholder = "Escribe tu mensaje…";
      agregarTurno("tu", texto, null);
      var f1 = guardarEnsenanza(preguntaPendiente, texto);
      var resp1 = f1.ok
        ? "¡Aprendido! Desde ahora, si dices «" + preguntaPendiente + "» te respondo eso. Quedó guardado solo en este navegador."
        : "No lo guardé: " + f1.motivo;
      agregarTurno("bot", resp1, null);
      pintarHistorial();
      estadoMsg.textContent = f1.ok ? "Enseñanza guardada localmente. Nada salió a la red." : "Enseñanza rechazada y no guardada.";
      return;
    }

    /* Enseñar con formato: aprende: pregunta -> respuesta */
    var ens = window.ChatCore.interpretarEnsenanza(texto);
    if (ens) {
      agregarTurno("tu", texto, null);
      var f2 = guardarEnsenanza(ens.pregunta, ens.respuesta);
      var resp2 = f2.ok
        ? "¡Aprendido! Cuando digas «" + ens.pregunta + "», te respondo «" + ens.respuesta + "». Guardado solo en este navegador."
        : "No lo guardé: " + f2.motivo;
      agregarTurno("bot", resp2, null);
      pintarHistorial();
      estadoMsg.textContent = f2.ok ? "Enseñanza guardada localmente. Nada salió a la red." : "Enseñanza rechazada y no guardada.";
      return;
    }

    /* Conversación normal: el núcleo NO hace red. */
    agregarTurno("tu", texto, null);
    var respuesta = window.ChatCore.responder(texto, sesion.estado, ensenadas, datosTM, memoriaEntries, datosInst, indiceActual());
    agregarTurno("bot", respuesta.texto, respuesta);
    guardarSesion();
    pintarHistorial();
    if (respuesta.crisis) {
      estadoMsg.textContent = "Tu seguridad va primero: usa los canales oficiales de la guía que te mostré arriba.";
    } else if (respuesta.intencion === "ensenada") {
      estadoMsg.textContent = "Respondió con una enseñanza guardada en este navegador (sin conexión).";
    } else {
      estadoMsg.textContent = "";
    }
  }

  function init() {
    var form = $("form-chat");
    if (!form || !window.ChatCore) return;
    pintarPersonalidad();
    pintarHistorial();

    document.querySelectorAll(".personalidad-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sesion.estado.personalidad = btn.getAttribute("data-personalidad");
        guardarSesion();
        pintarPersonalidad();
        var aviso = sesion.estado.personalidad === "terapeuta"
          ? "Personalidad: Terapeuta: humor genérico sin insultos protegidos y sin chistes ante crisis."
          : "Personalidad: Amigo, cercano y juguetón (estilo chatbot conversacional de los 2000).";
        agregarTurno("bot", aviso, null);
        pintarHistorial();
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var entrada = $("chat-texto");
      var texto = entrada.value;
      entrada.value = "";
      enviar(texto);
      entrada.focus();
    });

    $("btn-limpiar-chat").addEventListener("click", function () {
      /* Limpiar conversa: borra historial y contexto corto (ultimos/pendientes), NO el perfil ni lo ensenado. */
      var perActual = sesion.estado.perfil || {};
      var persActual = sesion.estado.personalidad;
      sesion.historial = [];
      sesion.estado = {
        nombre: perActual.nombre || null,
        personalidad: persActual,
        ultimos: {},
        perfil: perActual,
        localidad: perActual.localidad || null
      };
      ensenanzaPendiente = null;
      guardarSesion();
      pintarHistorial();
      $("chat-estado").textContent = "Conversación limpia. Tu perfil recordado y lo enseñado no se borraron; usa el panel de memoria para borrarlos.";
    });

    $("btn-borrar-memoria").addEventListener("click", function () {
      sesion.estado.perfil = {};
      sesion.estado.nombre = null;
      sesion.estado.localidad = null;
      guardarSesion();
      renderMemoria();
      $("chat-estado").textContent = "Todo lo que el bot recordaba de ti en este navegador quedó borrado.";
    });

    $("btn-borrar-ensenadas").addEventListener("click", function () {
      ensenadas = [];
      guardarJson(CLAVE_ENSENADAS, ensenadas);
      $("chat-estado").textContent = "Lo enseñado se borró de este navegador. El bot vuelve a sus reglas base.";
    });

    if (!sesion.historial.length) {
      agregarTurno("bot", sesion.estado.personalidad === "terapeuta"
        ? "Hola. Soy el Terapeuta, un bot de reglas offline (no psicólogo). Cuénteme qué necesita… o enséñeme algo con «aprende: … -> …»."
        : "¡Hola! Soy un bot de reglas offline estilo chatbot conversacional de los 2000 (no IA generativa). Escríbeme, pregúntame por un trámite o por cómo llegar en TransMilenio, o enséñame con «aprende: hola -> que onda».", null);
      pintarHistorial();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
