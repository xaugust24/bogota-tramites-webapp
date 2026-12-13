/* Chat del bot de reglas (js/chat-core.js) con un "Modo en linea" OPCIONAL y apagado por defecto.
   Regla de webapp publica: CERO persistencia individual. Historial, perfil de sesion,
   contexto y ensenanzas viven solo en variables de esta pestana abierta; al recargar
   o cerrar se pierde todo. Lo unico persistente del bot es el conocimiento publico
   compartido (data/chat-memory.md e instituciones-educativas.json), identico para todos.
   El modo en linea NUNCA llama al proveedor directamente: solo a la ruta relativa del proxy
   del propio servicio (api/simsimi/talk), que guarda la clave en el entorno del servidor.
   Crisis, rutas, tramites, conteos, fichas y lo ensenado se resuelven siempre locales. */
(function () {
  "use strict";

  var MAX_HISTORIAL = 100;

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }

  /* Estado volatil de la pestana: todo nace vacio en cada carga.
     modoOnline tambien es solo de esta sesion: no se escribe en ningun almacenamiento. */
  var modoOnline = false;
  var sesion = { historial: [], estado: { nombre: null, personalidad: "amigo", ultimos: {}, perfil: {} } };
  var datosTM = null;
  fetch("data/transmilenio.json")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { datosTM = d; })
    .catch(function () { datosTM = null; });
  if (!Array.isArray(sesion.historial)) sesion.historial = [];
  var ensenadas = [];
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

  function limitarHistorial() {
    if (sesion.historial.length > MAX_HISTORIAL) {
      sesion.historial = sesion.historial.slice(sesion.historial.length - MAX_HISTORIAL);
    }
  }

  function indiceActual() {
    return [].concat(window.__tramitesFichas || [], window.__estudiantesFichas || [], window.__serviciosFichas || [])
      .filter(function (f) { return f && f.id && f.title; });
  }

  var SLOTS_MEMORIA = [["nombre", "Nombre"], ["localidad", "Localidad"], ["estudio", "Estudio"], ["ocupacion", "Ocupación"], ["edad", "Edad"]];  function esCopiaEstatica() {
    return typeof location !== "undefined" && /(^|\.)github\.io$/i.test(location.hostname || "");
  }

  function pintarModoOnline() {
    var btn = $("btn-modo-online");
    if (!btn) return;
    var estatica = esCopiaEstatica();
    if (estatica) modoOnline = false;
    btn.disabled = estatica;
    btn.setAttribute("aria-pressed", modoOnline ? "true" : "false");
    btn.textContent = estatica
      ? "No disponible en esta copia estática"
      : (modoOnline ? "Encendido (proveedor externo)" : "Apagado (100% offline)");
    var aviso = $("aviso-modo-online");
    var nota = $("nota-modo-online");
    if (aviso) aviso.hidden = !modoOnline;
    if (nota) nota.hidden = !estatica;
  }

  /* Unica llamada de red conversacional: ruta RELATIVA al proxy del propio servicio.
     No hay URL absoluta ni clave en el navegador. Devuelve null si no hay proxy,
     no hay internet, el proxy no tiene credencial o tarda mas de 6 s: el motor local responde. */
  function consultarModoOnline(texto) {
    if (typeof fetch !== "function" || typeof AbortController !== "function") return Promise.resolve(null);
    var ctrl = new AbortController();
    var temporizador = setTimeout(function () { ctrl.abort(); }, 6000);
    return fetch("api/simsimi/talk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ utext: String(texto).slice(0, 500), lang: "es" }),
      signal: ctrl.signal
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return d && d.modo === "online" && d.texto ? String(d.texto).slice(0, 900) : null; })
      .catch(function () { return null; })
      .then(function (v) { clearTimeout(temporizador); return v; });
  }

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
        limitarHistorial();
        renderMemoria();
        var msgE = $("chat-estado");
        if (msgE) msgE.textContent = "Dato borrado de esta conversación.";
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    if (!alguno) {
      var liVacio = el("li");
      liVacio.appendChild(el("span", null, "Todavía no recuerdo ningún dato tuyo en esta conversación. Cuéntame tu nombre, tu localidad o qué estudias y lo recuerdo solo mientras esta pestaña esté abierta."));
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
    if (turno.origen) {
      var etiqueta = turno.origen === "online"
        ? "en línea"
        : (turno.origen === "consulta" ? "consultando…" : "sin internet");
      var clase = turno.origen === "online"
        ? "chip-online"
        : (turno.origen === "consulta" ? "chip-consulta" : "chip-local");
      var chip = el("span", "chat-chip-origen " + clase, etiqueta);
      chip.title = turno.origen === "online"
        ? "Esta respuesta vino del proveedor externo del modo en línea."
        : (turno.origen === "consulta"
          ? "Estoy consultando el proveedor externo del modo en línea…"
          : "Esta respuesta se generó sin usar internet (offline).");
      burbujaEl.appendChild(chip);
    }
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
        $("chat-estado").textContent = "Modo enseñar: tu próximo mensaje valdrá SOLO en esta conversación abierta como respuesta para esa pregunta. Cancela escribiendo «cancelar».";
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
    if (rol === "bot") turno.origen = (extra && extra.origen) || "local";
    sesion.historial.push(turno);
    limitarHistorial();
    return turno;
  }

  function guardarEnsenanza(pregunta, respuesta) {
    var filtro = window.ChatCore.filtrarEnsenanza(pregunta, respuesta);
    if (!filtro.ok) return filtro;
    var norm = window.ChatCore.normalizar(pregunta);
    ensenadas = ensenadas.filter(function (e) { return e.preguntaNorm !== norm; });
    ensenadas.push({ pregunta: pregunta.trim(), preguntaNorm: norm, respuesta: respuesta.trim() });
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
        ? "¡Aprendido! Desde ahora, si dices «" + preguntaPendiente + "» te respondo eso. Vale solo en esta conversación abierta: al recargar o cerrar se pierde."
        : "No lo guardé: " + f1.motivo;
      agregarTurno("bot", resp1, null);
      pintarHistorial();
      estadoMsg.textContent = f1.ok ? "Enseñanza activa solo en esta conversación. Nada salió a la red." : "Enseñanza rechazada y no guardada.";
      return;
    }

    /* Enseñar con formato: aprende: pregunta -> respuesta */
    var ens = window.ChatCore.interpretarEnsenanza(texto);
    if (ens) {
      agregarTurno("tu", texto, null);
      var f2 = guardarEnsenanza(ens.pregunta, ens.respuesta);
      var resp2 = f2.ok
        ? "¡Aprendido! Cuando digas «" + ens.pregunta + "», te respondo «" + ens.respuesta + "». Vale solo en esta conversación abierta: al recargar o cerrar se pierde."
        : "No lo guardé: " + f2.motivo;
      agregarTurno("bot", resp2, null);
      pintarHistorial();
      estadoMsg.textContent = f2.ok ? "Enseñanza activa solo en esta conversación. Nada salió a la red." : "Enseñanza rechazada y no guardada.";
      return;
    }

    /* Conversación normal: el núcleo NO hace red. El unico caso en que un mensaje sale del
       navegador es modo en línea ENCENDIDO + motor local sin respuesta (fallback, sin crisis),
       y sale solo al proxy relativo del propio servicio, nunca al proveedor directamente. */
    agregarTurno("tu", texto, null);
    var respuesta = window.ChatCore.responder(texto, sesion.estado, ensenadas, datosTM, memoriaEntries, datosInst, indiceActual());

    if (modoOnline && window.ChatCore.puedeConsultarOnline(respuesta)) {
      var turnoOnline = agregarTurno("bot", "Un momento, consulto el modo en línea…", { origen: "consulta" });
      limitarHistorial();
      pintarHistorial();
      estadoMsg.textContent = "Modo en línea encendido: este mensaje sale a un proveedor externo. Crisis, rutas, trámites, conteos y fichas nunca salen.";
      consultarModoOnline(texto).then(function (remoto) {
        if (remoto) {
          turnoOnline.texto = remoto;
          turnoOnline.origen = "online";
          estadoMsg.textContent = "Respondió el modo en línea (proveedor externo). Apágalo arriba para volver a 100% offline.";
        } else {
          /* Sin red, sin credencial o proveedor caído: degrada a la respuesta local, sin error técnico. */
          turnoOnline.texto = respuesta.texto;
          turnoOnline.origen = "local";
          estadoMsg.textContent = "El modo en línea no respondió: te respondí con mis reglas locales, sin internet.";
        }
        limitarHistorial();
        pintarHistorial();
      });
      return;
    }

    agregarTurno("bot", respuesta.texto, respuesta);
    limitarHistorial();
    pintarHistorial();
    if (respuesta.crisis) {
      estadoMsg.textContent = "Tu seguridad va primero: usa los canales oficiales de la guía que te mostré arriba.";
    } else if (respuesta.intencion === "ensenada") {
      estadoMsg.textContent = "Respondió con una enseñanza de esta conversación abierta (sin conexión).";
    } else {
      estadoMsg.textContent = "";
    }
  }

  function init() {
    var form = $("form-chat");
    if (!form || !window.ChatCore) return;
    pintarPersonalidad();
    pintarHistorial();
    pintarModoOnline();

    var btnOnline = $("btn-modo-online");
    if (btnOnline) {
      btnOnline.addEventListener("click", function () {
        if (esCopiaEstatica()) { pintarModoOnline(); return; }
        modoOnline = !modoOnline;
        pintarModoOnline();
        $("chat-estado").textContent = modoOnline
          ? "Modo en línea encendido: solo la conversación abierta que no entiendo sale al proveedor externo. Crisis, rutas TransMilenio, trámites, conteos, fichas y lo enseñado siguen saliendo de mis reglas locales."
          : "Modo en línea apagado: el chat vuelve a ser 100% local, sin ninguna conexión.";
        if (modoOnline) {
          agregarTurno("bot", "Modo en línea encendido. Aviso: los mensajes de conversación abierta que no entienda saldrán a un proveedor externo. Crisis, rutas TransMilenio, trámites, conteos y fichas seguirán respondiéndose sin salir de tu navegador.", null);
          pintarHistorial();
        }
      });
    }

    document.querySelectorAll(".personalidad-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sesion.estado.personalidad = btn.getAttribute("data-personalidad");
        limitarHistorial();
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
      /* Limpiar = olvidar todo lo individual de esta conversacion: historial, perfil,
         contexto/pendientes y lo ensenado en ella. Nada queda en ningun almacenamiento. */
      var persActual = sesion.estado.personalidad;
      sesion.historial = [];
      sesion.estado = { nombre: null, personalidad: persActual, ultimos: {}, perfil: {} };
      ensenadas = [];
      ensenanzaPendiente = null;
      pintarHistorial();
      var avisoLimpio = persActual === "terapeuta"
        ? "Conversación limpia. Olvidé todo lo de esta conversación, también lo enseñado en ella."
        : "¡Conversación limpia! Olvidé todo lo de esta conversación, también lo enseñado en ella.";
      agregarTurno("bot", avisoLimpio, null);
      pintarHistorial();
      $("chat-estado").textContent = "";
    });

    $("btn-borrar-memoria").addEventListener("click", function () {
      sesion.estado.perfil = {};
      sesion.estado.nombre = null;
      sesion.estado.localidad = null;
      sesion.estado.ultimos = {};
      sesion.estado.ultimaFicha = null;
      sesion.estado.ultimaEstacionId = null;
      sesion.estado.ultimoDestinoId = null;
      sesion.estado.pendienteRuta = null;
      renderMemoria();
      $("chat-estado").textContent = "Todo lo que el bot recordaba de ti en esta conversación quedó olvidado.";
    });

    $("btn-borrar-ensenadas").addEventListener("click", function () {
      ensenadas = [];
      ensenanzaPendiente = null;
      $("chat-estado").textContent = "Lo enseñado en esta conversación se olvidó. El bot vuelve a sus reglas base.";
    });

    if (!sesion.historial.length) {
      var extraOnline = esCopiaEstatica()
        ? ""
        : " Si tienes internet, puedes encender arriba el modo en línea (opcional, apagado por defecto: por defecto soy 100% offline).";
      agregarTurno("bot", sesion.estado.personalidad === "terapeuta"
        ? "Hola. Soy el Terapeuta, un bot de reglas offline (no psicólogo). Cuénteme qué necesita… o enséñeme algo con «aprende: … -> …»." + extraOnline
        : "¡Hola! Soy un bot de reglas offline estilo chatbot conversacional de los 2000 (no IA generativa). Escríbeme, pregúntame por un trámite o por cómo llegar en TransMilenio, o enséñame con «aprende: hola -> que onda»." + extraOnline, null);
      pintarHistorial();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
