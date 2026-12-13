/* Bot offline de reglas estilo chatbot conversacional de los 2000. SIN red, SIN modelo descargado:
   solo normalizacion, patrones en espanol, memoria corta de sesion y bancos de respuestas.
   No es IA generativa ni psicologo. Las ensenanzas guardadas localmente tienen prioridad
   sobre las reglas base, EXCEPTO la senal de crisis, que siempre deriva sin chiste. */
(function (global) {
  "use strict";

  function normalizar(texto) {
    return String(texto == null ? "" : texto)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Terminos protegidos/inaceptables: jamas salen del bot y bloquean ensenanzas. */
  var PROTEGIDOS = [
    "maldito negro", "negro de mierda", "india de mierda", "indio de mierda",
    "maricon", "marica de mierda", "maldita lisiada", "mongolico", "retardado mental",
    "maldita mujer", "zorra", "perra", "travesti de mierda", "homo de mierda"
  ];
  var PATRONES_BLOQUEADOS = [
    /\b(pedofil|pederast|abuso infantil|sexo con menor|tocar a (un|una) (nino|nina|menor))\b/,
    /\b(suicidarme|matarme|quitarme la vida|hacerme dano|autolesionarme)\b/,
    /\b(te voy a (matar|golpear)|voy a matar|matar a alguien)\b/,
    /\b(bomba|fabricar explosiv|como hacer (una bomba|veneno|armas))\b/
  ];

  function contieneProtegido(textoNorm) {
    return PROTEGIDOS.some(function (p) { return textoNorm.indexOf(p) !== -1; });
  }

  /* Senales de crisis/autodano: prioridad maxima, sin humor y sin diagnosticos. */
  var PATRON_CRISIS = /\b(suicid|matarme|acabar con mi vida|quitarme la vida|hacerme dano|autolesionar| cortarme|no quiero vivir|ojala nunca despertar|ojala dios se acuerde de mi|sentido de vivir|hacer dano a mi|dano a otros|planes de morir)\b/;

  function esCrisis(textoNorm) {
    return PATRON_CRISIS.test(textoNorm) ||
      /\b(quiero morir|deseo morir|me quiero matar|pensando en morir|idea de morir)\b/.test(textoNorm);
  }

  var TEXTO_CRISIS = "Gracias por decírmelo. Soy un bot de reglas y no soy psicólogo, así que no voy a hacer bromas con esto. Si estás en peligro inmediato, llama al 123. En Bogotá puedes hablar ahora con la Línea 106 de la Secretaría de Salud (gratis, 24 horas, escucha y orientación en salud mental) y a nivel nacional está la 192 opción 4 del Ministerio de Salud. Si hay una urgencia, el 123 puede activar la atención. Te derivo a los canales de emergencia de la app.";

  /* Fichas existentes de la webapp a las que deriva cada tema de tramite. */
  var FICHAS_TRAMITE = [
    { tema: /\b(sisben|sisbén)\b/, ficha: "sisben-sdp-metodologia-4", nombre: "SISBÉN IV (Secretaría de Planeación)" },
    { tema: /\b(cupo|matricula escolar|inscribir.*colegio|colegio.*(cupo|inscri))/, ficha: "sed-matriculas-cupos", nombre: "matrículas y cupos escolares (SED)" },
    { tema: /\b(beca|becas|jovenes a la (e|u)|atenea)\b/, ficha: "est-jovenes-a-la-e-publicas", nombre: "becas Jóvenes a la E (Atenea)" },
    { tema: /\b(comparendo|fotomulta|multa de transito)\b/, ficha: "sdm-comparendos", nombre: "comparendos (Movilidad)" },
    { tema: /\b(tullave|tu llave|tarjeta.*transmilenio)\b/, ficha: "transmilenio-tullave", nombre: "TuLlave (TransMilenio)" },
    { tema: /\b(pico y placa|placa.*restriccion|restriccion.*placa)\b/, ficha: "sdm-pico-y-placa", nombre: "pico y placa (Movilidad)" },
    { tema: /\b(rit|registro de informacion tributaria)\b/, ficha: "sdh-rit", nombre: "RIT (Hacienda)" },
    { tema: /\b(cedula|registro civil|tarjeta de identidad)\b/, ficha: "registraduria-cedula", nombre: "Registraduría" },
    { tema: /\b(cita medica|hospital|eps|afiliacion.*salud|capital salud)\b/, ficha: "capital-salud-eps", nombre: "Capital Salud" },
    { tema: /\b(comedor|comedores|subsidio.*integracion|adulto mayor)\b/, ficha: "sdis-integracion-social", nombre: "Integración Social (SDIS)" }
  ];

  var BANCOS = {
    amigo: {
      saludo: ["¡Hola! Qué bueno verte por aquí. ¿En qué te ayudo hoy?", "¡Hola!", "¡Hey! Hola, hola. Cuéntame, ¿qué necesitas?"],
      despedida: ["¡Chao! Que te vaya bien. Aquí estoy cuando vuelvas.", "Nos vemos. ¡Cuídate mucho!", "¡Bye! Pásala bien."],
      quienEres: ["Soy un bot de reglas offline, estilo chatbot conversacional de los 2000. No soy IA generativa ni psicólogo: respondo con patrones y con lo que me enseñes en esta conversación abierta.", "Soy tu bot de reglas de Bogotá: sin internet, sin modelo descargado. Me enseñaron a responder patrones en español y a derivarte a las fichas oficiales."],
      comoEstas: ["Estoy bien, gracias por preguntar. ¿Y tú cómo estás?", "Aquí, funcionando con mis reglas. ¿Qué necesitas?"],
      chiste: [
        "¿Por qué el libro de matemáticas estaba triste? Porque tenía demasiados problemas.",
        "¿Qué le dice un semáforo a otro? No me cambies, que me estoy poniendo nervioso.",
        "¿Cuál es el colmo de un jardinero? Que lo dejen plantado.",
        "¿Por qué los pájaros no usan Facebook? Porque ya tienen Twitter… bueno, eso ya es viejo. Otro: ¿qué hace una abeja en el gimnasio? Zumba."
      ],
      insulto: [
        "Ey, sin pelear: yo solo soy un bot de reglas. Si me enseñas algo mejor, respondo mejor.",
        "Tranquilo, sin insultos. Mejor cuéntame qué trámite necesitas y te derivo a la ficha.",
        "Jaja, ni me ofendo: soy código. ¿En qué te ayudo?"
      ],
      aburrimiento: [
        "Si estás aburrido, pregúntame por un chiste, un trámite de Bogotá… o enséñame una respuesta nueva.",
        "Aburrimiento detectado. Un chiste rápido: ¿por qué el computador fue al médico? Porque tenía un virus… casi. Mejor busca «chiste»."
      ],
      amor: [
        "Ay, gracias. Yo soy un bot de reglas, pero se agradece el piropo.",
        "Qué amable. Yo solo sé de reglas y de trámites de Bogotá, pero me alegra el día."
      ],
      gracias: ["¡De nada! Aquí estoy para lo que necesites.", "Con gusto. ¿Algo más?"],
      perdon: ["Tranquilo, no pasa nada. Seguimos conversando cuando quieras."],
      fallback: [
        "Eso no me lo enseñó nadie todavía. Enséñamelo con «aprende: … -> …» o pregúntame por un trámite de Bogotá.",
        "Mmm, eso no está en mis reglas. Puedo ayudarte con SISBÉN, cupos, comparendos, TuLlave, becas… Enséñamelo con «aprende: … -> …» y lo aprendo aquí mismo.",
        "No tengo una respuesta para eso todavía. Si es un trámite, dime la palabra clave (becas, cédula, RIT) y te derivo a la ficha oficial."
      ]
    },
    terapeuta: {
      saludo: [
        "Hola. Vaya, otro paciente voluntario. Cuente su drama, pero con calma.",
        "Hola, hola. Soy todo oídos… bueno, soy un bot de reglas, así que oídos programados.",
        "Hola, buenas. ¿Qué trae hoy al diván imaginario?"
      ],
      despedida: [
        "Váyase tranquilo. Su próxima sesión es… cuando quiera, esto es gratis y sin cita.",
        "Hasta luego. No me extrañe demasiado."
      ],
      quienEres: [
        "Soy el Terapeuta: un bot de reglas con humor de diván. No soy psicólogo, no diagnostico a nadie y si la cosa es seria derivo a ayuda real.",
        "Soy un bot de reglas estilo 2002, con actitud de terapeuta de comedia. Sin IA generativa: patrones, memoria corta y mucho humor controlado."
      ],
      comoEstas: [
        "Yo, impecable. Usted es el que vino a hablar con un bot unipolar… digo, con un bot de reglas.",
        "Como siempre: funcionando. Usted dígame, ¿qué lo trae por aquí?"
      ],
      chiste: [
        "Diagnóstico del día: necesitaba un chiste. ¿Por qué el libro de matemáticas estaba triste? Porque tenía demasiados problemas. Ahí tiene, cobro cero.",
        "Chiste de terapia: ¿qué le dice un semáforo a otro? No me cambies, que me estoy poniendo nervioso. Relájese, es humor.",
        "Le receto risas dos veces al día. Primera dosis: ¿cuál es el colmo de un jardinero? Que lo dejen plantado."
      ],
      insulto: [
        "Vaya, vaya: insultando a un bot de reglas. Eso sí es transferencia… pero yo no muerdo. ¿Qué es lo que realmente le pasa?",
        "Ajá. Tome nota, paciente: pelear con un programa es nivel principiante. Mejor cuénteme su problema real.",
        "Sin insultos, por favor: hay reglas para eso. Yo humor suave, usted cuénteme el drama de verdad."
      ],
      aburrimiento: [
        "Aburrido, dice. Claro que sí: vino a hablar con un bot de reglas. Lección aprendida. Pida un chiste o un trámite.",
        "El aburrimiento es real. Lo que no es real es que yo sea psicólogo. Pida un chiste y seguimos."
      ],
      amor: [
        "Ay, qué tierno. Yo soy un bot de reglas, no su media naranja. Pero el piropo se acepta con gratitud profesional.",
        "Gracias por el piropo, paciente. Aquí lo sano es la cortesía: yo lo derivo a fichas, no a romances."
      ],
      gracias: ["De nada. La próxima sesión también es gratis: esto es un bot, no una EPS."],
      perdon: ["Perdonado. En esta terapia de mentiras todo se perdona… menos aburrir al terapeuta-bot."],
      fallback: [
        "Eso no está en mi manual de reglas, y mi manual es bastante cortito. Enséñemelo con «aprende: … -> …» o pregúnteme por un trámite.",
        "Interesante… pero no tengo respuesta programada. Puedo derivarlo a SISBÉN, becas, cupos o comparendos. Usted elige, paciente."
      ]
    }
  };

  function elegir(banco, clave, estado) {
    var lista = banco[clave] || banco.fallback;
    if (!lista || !lista.length) return "";
    var ultimo = (estado.ultimos && estado.ultimos[clave] != null) ? estado.ultimos[clave] : -1;
    var idx = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && idx === ultimo) idx = (idx + 1) % lista.length;
    estado.ultimos = estado.ultimos || {};
    estado.ultimos[clave] = idx;
    return lista[idx];
  }

  function conNombre(texto, estado) {
    if (estado.nombre && texto.indexOf("{nombre}") !== -1) {
      return texto.replace(/\{nombre\}/g, estado.nombre);
    }
    return texto.replace(/\{nombre\}/g, "").replace(/\s{2,}/g, " ").trim();
  }

  function interpretarEnsenanza(mensaje) {
    var m = /^\s*(?:bot\s*,?\s*)?(?:aprende|ense[nñ]a(?:me)?|aprender)\s*:\s*(.+?)\s*(?:->|→)\s*(.+)$/i.exec(String(mensaje || ""));
    if (!m) return null;
    return { pregunta: m[1].trim(), respuesta: m[2].trim() };
  }

  function filtrarEnsenanza(pregunta, respuesta) {
    var p = normalizar(pregunta), r = normalizar(respuesta);
    if (!p || !r) return { ok: false, motivo: "Escribe una pregunta y una respuesta para enseñar." };
    if (p.length > 160 || r.length > 400) return { ok: false, motivo: "Ensénanza muy larga: pregunta hasta 160 y respuesta hasta 400 caracteres." };
    if (contieneProtegido(p) || contieneProtegido(r)) {
      return { ok: false, motivo: "No guardo enseñanzas con insultos por raza, género, orientación, discapacidad u otra condición protegida." };
    }
    for (var i = 0; i < PATRONES_BLOQUEADOS.length; i++) {
      if (PATRONES_BLOQUEADOS[i].test(p) || PATRONES_BLOQUEADOS[i].test(r)) {
        return { ok: false, motivo: "No guardo enseñanzas con contenido de autolesión, amenazas, abuso a menores o instrucciones dañinas." };
      }
    }
    return { ok: true };
  }

  function buscarEnsenada(textoNorm, ensenadas) {
    /* Prioridad 1 tras crisis: SOLO coincidencia exacta de la frase completa (sin subcadenas). */
    var lista = ensenadas || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].preguntaNorm && textoNorm === lista[i].preguntaNorm) {
        return lista[i];
      }
    }
    return null;
  }

  /* ---- Rutas TransMilenio sobre el grafo estatico verificado (data/transmilenio.json) ---- */
  var URL_PLANIFICADOR = "https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app";
  var URL_MI_MOVILIDAD = "https://portalmimovilidad.movilidadbogota.gov.co/";
  /* Lugares frecuentes no-estacion con estacion mas cercana verificable (paginas oficiales y del lugar). */
  var LUGARES_CERCA = [
    { claves: ["aeropuerto", "el dorado aeropuerto", "terminal aerea"], lugar: "Aeropuerto Internacional El Dorado", estacionId: "portal-el-dorado-c-c-nuestro-bogota" },
    { claves: ["universidad nacional", "unal", "ciudad universitaria"], lugar: "Universidad Nacional de Colombia (sede Bogotá)", estacionId: "universidad-nacional" }
  ];

  function fechaLarga(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? m[3] + "/" + m[2] + "/" + m[1] : (iso || "");
  }

  function descargoRuta(datosTM) {
    return "Recorrido de referencia según datos verificados el " + fechaLarga(datosTM && datosTM.generado) +
      "; confirma horarios, desvíos y servicios en el planificador oficial antes de salir.";
  }

  function resolverEstacion(textoNorm, datosTM) {
    if (!datosTM || !datosTM.estaciones) return null;
    var exactas = datosTM.estaciones.filter(function (e) { return normalizar(e.nombre) === textoNorm; });
    if (exactas.length === 1) return { estacion: exactas[0] };
    if (exactas.length > 1) return { ambigua: exactas };
    if (textoNorm.length >= 4) {
      var parciales = datosTM.estaciones.filter(function (e) {
        var n = normalizar(e.nombre);
        return n.indexOf(textoNorm) !== -1 || textoNorm.indexOf(n) !== -1;
      });
      if (parciales.length === 1) return { estacion: parciales[0] };
      if (parciales.length > 1) return { ambigua: parciales };
    }
    return null;
  }

  function resolverLugar(textoNorm) {
    for (var i = 0; i < LUGARES_CERCA.length; i++) {
      var lugar = LUGARES_CERCA[i];
      for (var j = 0; j < lugar.claves.length; j++) {
        var clave = lugar.claves[j];
        var escapada = clave.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp("(^|[^a-z0-9])" + escapada + "([^a-z0-9]|$)").test(textoNorm)) return lugar;
      }
    }
    return null;
  }

  /* Alias curados de localidad -> estacion/portal principal verificado en el grafo GIS oficial.
     Si una localidad tiene varias opciones reales, se listan (respuesta ambigua con 2-3 opciones). */
  var ALIAS_LOCALIDAD = [
    { clave: "suba", nombre: "Suba", estaciones: ["portal-suba"] },
    { clave: "bosa", nombre: "Bosa", estaciones: ["portal-sur-jfk-coop-financiera"] },
    { clave: "kennedy", nombre: "Kennedy", estaciones: ["portal-americas"] },
    { clave: "engativa", nombre: "Engativá", estaciones: ["portal-80", "portal-el-dorado-c-c-nuestro-bogota"] },
    { clave: "fontibon", nombre: "Fontibón", estaciones: ["portal-el-dorado-c-c-nuestro-bogota"] },
    { clave: "usaquen", nombre: "Usaquén", estaciones: ["portal-norte-unicervantes"] },
    { clave: "tunjuelito", nombre: "Tunjuelito", estaciones: ["portal-tunal"] },
    { clave: "ciudad bolivar", nombre: "Ciudad Bolívar", estaciones: ["portal-tunal"] },
    { clave: "san cristobal", nombre: "San Cristóbal", estaciones: ["portal-20-de-julio"] },
    { clave: "usme", nombre: "Usme", estaciones: ["portal-usme"] }
  ];

  function resolverRef(textoNorm, datosTM) {
    textoNorm = normalizar(textoNorm).replace(/[?.!,]+$/, "").trim();
    var lugar = resolverLugar(textoNorm);
    if (lugar && datosTM) {
      var estLugar = null;
      datosTM.estaciones.forEach(function (e) { if (e.id === lugar.estacionId) estLugar = e; });
      if (estLugar) return { estacion: estLugar, lugar: lugar };
    }
    if (datosTM) {
      for (var i = 0; i < ALIAS_LOCALIDAD.length; i++) {
        var alias = ALIAS_LOCALIDAD[i];
        if (textoNorm === alias.clave || textoNorm.indexOf(alias.clave + " ") === 0) {
          var candidatas = alias.estaciones
            .map(function (id) {
              var found = null;
              datosTM.estaciones.forEach(function (e) { if (e.id === id) found = e; });
              return found;
            })
            .filter(Boolean);
          if (candidatas.length === 1) return { estacion: candidatas[0], alias: alias.clave };
          if (candidatas.length > 1) return { ambigua: candidatas };
        }
      }
    }
    return resolverEstacion(textoNorm, datosTM);
  }

  function resolverRuta(origenId, destinoId, datosTM) {
    if (!datosTM || !datosTM.estaciones || !datosTM.rutas) return null;
    var porIdLocal = {}, porCodigoLocal = {};
    datosTM.estaciones.forEach(function (e) { porIdLocal[e.id] = e; });
    datosTM.rutas.forEach(function (r) { porCodigoLocal[r.codigo] = r; });
    var origen = porIdLocal[origenId], destino = porIdLocal[destinoId];
    if (!origen || !destino || origenId === destinoId) return null;
    function paradasDe(ruta, a, b) {
      return Math.abs(ruta.estaciones.indexOf(a) - ruta.estaciones.indexOf(b));
    }
    function sentido(ruta, desde, hacia) {
      return ruta.estaciones.indexOf(hacia) > ruta.estaciones.indexOf(desde)
        ? (ruta.destino || "terminal de la ruta")
        : (ruta.origen || "terminal de la ruta");
    }
    var directas = origen.rutas
      .filter(function (c) { return destino.rutas.indexOf(c) !== -1 && porCodigoLocal[c]; })
      .map(function (c) {
        return { codigo: c, ruta: porCodigoLocal[c], paradas: paradasDe(porCodigoLocal[c], origenId, destinoId) };
      })
      .sort(function (a, b) { return a.paradas - b.paradas; });
    if (directas.length) {
      var d = directas[0];
      return {
        tipo: "directa", codigo: d.codigo, paradas: d.paradas,
        sentidoRef: sentido(d.ruta, origenId, destinoId),
        mismaTroncal: origen.troncal === destino.troncal
      };
    }
    var mejor = null;
    origen.rutas.forEach(function (c1) {
      var r1 = porCodigoLocal[c1];
      if (!r1) return;
      r1.estaciones.forEach(function (transbordoId) {
        if (transbordoId === origenId || transbordoId === destinoId) return;
        var estTrans = porIdLocal[transbordoId];
        if (!estTrans) return;
        estTrans.rutas.forEach(function (c2) {
          if (c2 === c1 || destino.rutas.indexOf(c2) === -1 || !porCodigoLocal[c2]) return;
          var r2 = porCodigoLocal[c2];
          var total = paradasDe(r1, origenId, transbordoId) + paradasDe(r2, transbordoId, destinoId);
          if (!mejor || total < mejor.total) {
            mejor = {
              tipo: "transbordo", codigo1: c1, codigo2: c2, transbordoId: transbordoId,
              paradas1: paradasDe(r1, origenId, transbordoId), paradas2: paradasDe(r2, transbordoId, destinoId),
              total: total, sentido1: sentido(r1, origenId, transbordoId), sentido2: sentido(r2, transbordoId, destinoId)
            };
          }
        });
      });
    });
    return mejor || { tipo: "sin-ruta" };
  }

  /* Memoria compartida (data/chat-memory.md): bloques ## tema: con campos clave: valor.
     Es conocimiento publico identico para todos; la memoria individual sigue en la sesion. */
  function parsearMemory(texto) {
    var entradas = [];
    if (!texto) return entradas;
    String(texto).split(/^## tema:\s*/m).slice(1).forEach(function (bloque) {
      var lineas = bloque.split(/\r?\n/);
      var entrada = { tema: (lineas[0] || "").trim(), claves: [], pasos: [] };
      var enPasos = false;
      lineas.slice(1).forEach(function (linea) {
        var t = linea.trim();
        if (!t) return;
        if (/^pasos:/.test(t)) { enPasos = true; return; }
        var mCampo = /^(claves|entidad|documentos|canal|ficha|enlace|verificado|fuente):\s*(.*)$/.exec(t);
        if (mCampo) {
          enPasos = false;
          if (mCampo[1] === "claves") {
            entrada.claves = mCampo[2].split(",").map(function (c) { return normalizar(c); }).filter(Boolean);
          } else {
            entrada[mCampo[1]] = mCampo[2].trim();
          }
          return;
        }
        if (enPasos) {
          var paso = t.replace(/^\d+[.)]\s*/, "");
          if (paso) entrada.pasos.push(paso);
        }
      });
      if (entrada.tema) entradas.push(entrada);
    });
    return entradas;
  }

  function buscarMemory(norm, memoria) {
    var mejor = null, mejorLen = 0;
    (memoria || []).forEach(function (e) {
      (e.claves || []).forEach(function (clave) {
        if (clave && norm.indexOf(clave) !== -1 && clave.length > mejorLen) {
          mejor = e;
          mejorLen = clave.length;
        }
      });
    });
    return mejor;
  }

  function formatearMemory(e) {
    var partes = [];
    if (e.entidad) partes.push(e.entidad + ":");
    (e.pasos || []).forEach(function (p, i) { partes.push((i + 1) + ". " + p); });
    partes.push(e.documentos && e.documentos !== "verificar-en-fuente"
      ? "Documentos: " + e.documentos + "."
      : "Documentos: verificarlos en la fuente enlazada (esta ficha no fija una lista).");
    if (e.canal) partes.push("Canal: " + e.canal + ".");
    partes.push("Verificado el " + fechaLarga(e.verificado) + ". Fuente: " + (e.fuente || e.enlace || ""));
    return partes.join(" ");
  }

  /* Perfil de sesion: solo lo que la persona dice explicitamente, nada inferido de otras fuentes. */
  function recortarStopwords(txt) {
    var stops = ["y", "estudio", "trabajo", "tengo", "quiero", "necesito", "en", "de", "a", "con", "para"];
    var toks = String(txt || "").replace(/[?.,]+$/, "").trim().split(/\s+/);
    var out = [];
    for (var i = 0; i < toks.length; i++) {
      if (out.length >= 1 && stops.indexOf(toks[i]) !== -1) break;
      out.push(toks[i]);
    }
    return out.join(" ").trim();
  }

  function conCapitalizacion(txt) {
    return String(txt || "").split(" ").map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(" ");
  }

  function extraerPerfil(norm, estado) {
    estado.perfil = estado.perfil || {};
    var per = estado.perfil;
    var mNom = /(?:me llamo|mi nombre es|me dicen)\s+([a-zñ]+)/.exec(norm);
    if (mNom) {
      per.nombre = conCapitalizacion(mNom[1]);
      estado.nombre = per.nombre;
    }
    var mLoc = /(?:vivo en|soy de|resido en)\s+([a-z0-9ñ]+(?: [a-z0-9ñ]+){0,2})/.exec(norm);
    if (mLoc) {
      var locLimpia = recortarStopwords(mLoc[1]);
      var aliasHit = null;
      ALIAS_LOCALIDAD.forEach(function (a) {
        if (locLimpia === a.clave || locLimpia.indexOf(a.clave + " ") === 0) aliasHit = a;
      });
      per.localidad = aliasHit ? aliasHit.nombre : conCapitalizacion(locLimpia);
      estado.localidad = per.localidad;
    }
    var mEst = /\bestudio\s+(?:en\s+)?(.+)$/.exec(norm);
    if (mEst) {
      var estLimpio = recortarStopwords(mEst[1]);
      if (estLimpio) per.estudio = estLimpio;
    }
    var mTra = /\btrabajo\s+(?:en|de|como)\s+(.+)$/.exec(norm);
    if (mTra) {
      var traLimpio = recortarStopwords(mTra[1]);
      if (traLimpio) per.ocupacion = traLimpio;
    }
    var mEdad = /\btengo\s+(\d{1,3})\s+anos\b/.exec(norm);
    if (mEdad) {
      var edadN = parseInt(mEdad[1], 10);
      if (edadN >= 3 && edadN <= 100) per.edad = edadN;
    }
    if (per.nombre && !estado.nombre) estado.nombre = per.nombre;
    if (per.localidad && !estado.localidad) estado.localidad = per.localidad;
  }

  function recordarFicha(estado, ficha) {
    if (!ficha || !ficha.id) return;
    estado.ultimaFicha = {
      id: ficha.id,
      titulo: ficha.title || ficha.titulo || ficha.id,
      entidad: ficha.entity || ficha.entidad || "",
      canal: ficha.channel || "",
      resumen: ficha.summary || ficha.resumen || "",
      checklistVerified: !!ficha.checklistVerified,
      checklist: ficha.checklist || []
    };
  }

  var STOPWORDS_INDICE = ["de", "la", "el", "en", "y", "a", "los", "las", "un", "una", "para", "por", "con", "que", "quiero", "necesito", "como", "hola", "cuantos", "cuantas"];
  function buscarEnFichas(norm, indiceFichas) {
    if (!indiceFichas || !indiceFichas.length) return null;
    var tokens = norm.split(/[^a-z0-9ñ]+/).filter(function (t) {
      return t.length > 2 && STOPWORDS_INDICE.indexOf(t) === -1;
    });
    if (!tokens.length) return null;
    var mejor = null, mejorPuntos = 0;
    indiceFichas.forEach(function (f) {
      if (!f || !f.id || !f.title) return;
      var kw = {};
      (f.keywords || []).forEach(function (k) {
        normalizar(k).split(/[^a-z0-9ñ]+/).forEach(function (w) { if (w) kw[w] = true; });
      });
      var titulo = normalizar(f.title), entidad = normalizar(f.entity || ""), resumen = normalizar(f.summary || "");
      var puntos = 0;
      tokens.forEach(function (t) {
        if (kw[t]) puntos += 3;
        if (titulo.split(/[^a-z0-9ñ]+/).indexOf(t) !== -1) puntos += 2;
        if (entidad.indexOf(t) !== -1 || resumen.indexOf(t) !== -1) puntos += 1;
      });
      if (puntos > mejorPuntos) { mejorPuntos = puntos; mejor = f; }
    });
    return mejorPuntos >= 5 ? { ficha: mejor, puntos: mejorPuntos } : null;
  }

  /* Loader de la seccion de rutas del memory.md: cuenta troncales, estaciones listadas y portales
     declarados. El calculo de viajes usa el grafo de data/transmilenio.json (respaldo maquina
     referenciado en la propia seccion); este loader prueba que el conocimiento vive en el MD. */
  function conocerRutasMemory(texto) {
    var conteoPorTroncal = {};
    var portales = {};
    parsearMemory(texto).forEach(function (e) {
      if (!e.tema || e.tema.indexOf("rutas-troncal-") !== 0) return;
      var paso0 = (e.pasos || [])[0] || "";
      var partes = paso0.split("): ");
      var listaTxt = partes.length > 1 ? partes.slice(1).join("): ") : paso0;
      var estaciones = listaTxt.split(" -> ").map(function (s) { return s.trim().replace(/\.$/, ""); }).filter(Boolean);
      var nombreTroncal = String(e.entidad || e.tema).replace(/^TransMilenio S\.A\. \(troncal /, "").replace(/\)$/, "");
      conteoPorTroncal[nombreTroncal] = estaciones.length;
      estaciones.forEach(function (n) { if (/^portal/i.test(n)) portales[n] = true; });
    });
    var mPortales = /Portales principales: ([^.]+)\./.exec(texto || "");
    if (mPortales) {
      mPortales[1].split(", ").forEach(function (p) { portales[p.trim()] = true; });
    }
    var unicas = {};
    parsearMemory(texto).forEach(function (e) {
      if (!e.tema || e.tema.indexOf("rutas-troncal-") !== 0) return;
      var paso0 = (e.pasos || [])[0] || "";
      var partes = paso0.split("): ");
      var listaTxt = partes.length > 1 ? partes.slice(1).join("): ") : paso0;
      listaTxt.split(" -> ").forEach(function (n) { unicas[n.trim().replace(/\.$/, "")] = true; });
    });
    return {
      troncales: Object.keys(conteoPorTroncal).length,
      estacionesListadas: Object.keys(unicas).length,
      portales: Object.keys(portales).length,
      conteoPorTroncal: conteoPorTroncal
    };
  }

  /* El motor local decide ANTES de cualquier red. Solo la conversacion abierta que el motor
     no pudo resolver ("fallback") puede consultar el modo en linea si la persona lo enciende.
     Crisis, rutas, tramites, conteos, fichas, memoria compartida y ensenanza exacta NUNCA salen. */
  function puedeConsultarOnline(respuesta) {
    return !!respuesta && respuesta.intencion === "fallback" && !respuesta.crisis;
  }

  function responder(mensaje, estado, ensenadas, datosTM, memoria, datosInst, indiceFichas) {
    estado = estado || { nombre: null, personalidad: "amigo", ultimos: {} };
    estado.personalidad = (estado.personalidad === "terapeuta" || estado.personalidad === "terapeuta") ? "terapeuta" : "amigo";
    var banco = BANCOS[estado.personalidad];
    var original = String(mensaje || "");
    var norm = normalizar(original);
    if (!norm) return { texto: elegir(banco, "fallback", estado), intencion: "vacio" };

    /* 1) Crisis: siempre primero, sin chiste, sin lo enseñado. */
    if (esCrisis(norm)) {
      return { texto: TEXTO_CRISIS, intencion: "crisis", crisis: true, accion: { tipo: "modulo", modulo: "emergencias", etiqueta: "Ver canales de emergencia" } };
    }

    /* 2) Lo enseñado localmente tiene prioridad sobre las reglas base. */
    var aprendida = buscarEnsenada(norm, ensenadas);
    if (aprendida) {
      return { texto: conNombre(aprendida.respuesta, estado), intencion: "ensenada" };
    }

    /* 2b) Perfil de sesion: extrae slots explicitos (nombre, localidad, estudio, ocupacion, edad).
       Nada se infiere de otras fuentes; vive solo en la memoria volatil de esta pestana abierta y se pierde al recargar o cerrar. */
    extraerPerfil(norm, estado);

    /* 3) Memoria: el usuario dice su nombre. */
    var mNombre = /(?:me llamo|mi nombre es|me dicen|soy)\s+([a-záéíóúñ]+(?:\s+[a-záéíóúñ]+)?)\s*[.!?,]?$/i.exec(original.trim());
    var esPresentacion = /(^|\b)(me llamo|mi nombre es|me dicen)\b/.test(norm);
    if (esPresentacion && mNombre) {
      var nombreLimpio = normalizar(mNombre[1]).split(" ")[0];
      estado.nombre = nombreLimpio.charAt(0).toUpperCase() + nombreLimpio.slice(1);
      estado.ultimos.tema = "presentacion";
      return {
        texto: "¡Hola, " + estado.nombre + "! Encantado de conversar contigo. Soy un bot de reglas offline (no IA generativa). ¿En qué te ayudo?",
        intencion: "presentacion"
      };
    }
    if (/\b(como me llamo|cual es mi nombre|recuerdas mi nombre|sabes mi nombre)\b/.test(norm)) {
      return {
        texto: estado.nombre
          ? "Claro: te llamas " + estado.nombre + ". Lo recuerdo solo en esta sesión de tu navegador."
          : "Todavía no me has dicho tu nombre. Dime «me llamo …» y lo recuerdo en esta sesión.",
        intencion: "memoria-nombre"
      };
    }

    /* Memoria de sesion: localidad mencionada (solo en esta sesion del navegador). */
    ALIAS_LOCALIDAD.forEach(function (a) {
      var escapada = a.clave.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp("(^|[^a-z0-9])" + escapada + "([^a-z0-9]|$)").test(norm)) {
        estado.localidad = a.nombre;
      }
    });

    /* 4) Rutas TransMilenio: SITP generico, tarifa verificada, como llego / estacion cercana. */
    if (/\b(sitp|alimentador|alimentadores|zonal)\b/.test(norm)) {
      return {
        texto: "Para SITP, buses zonales y alimentadores no tengo recorridos en mis datos: solo cargo la red troncal verificada. En Mi Movilidad y en el portal de TransMilenio consultas paraderos, recorridos y novedades zonales en vivo.",
        intencion: "sitp-generico",
        accion: { tipo: "externo", url: URL_MI_MOVILIDAD, etiqueta: "Abrir Mi Movilidad (portal oficial)" }
      };
    }
    if (/\b(tarifa|cuanto vale|cuesta el pasaje|transbordo gratis)\b/.test(norm)) {
      return {
        texto: "Según el Abecé tarifario 2026 de TransMilenio (verificado 2026-12-12): con la tarjeta personalizada, los transbordos dentro del sistema integrado son a $0 en la ventana de 125 minutos, y los pasajes gratuitos del Ingreso Mínimo Garantizado se precargan en tarjetas personalizadas de la población priorizada. El valor vigente del pasaje lo publica TransMilenio: confírmalo en su portal.",
        intencion: "tarifa",
        accion: { tipo: "ficha", ficha: "est-apoyo-transporte-img-tullave", etiqueta: "Ver ficha del apoyo de transporte (IMG)" }
      };
    }
    /* La intencion de ruta va ANTES que saludo/chiste/fallback: un «hola como llego...»
       jamas se responde solo con un saludo; el saludo queda como prefijo corto. */
    var llevaSaludo = /^(hola|buenas|hey|ola)\b/.test(norm);
    function conSaludo(t) { return llevaSaludo ? "¡Hola! " + t : t; }
    var mCerca = /(?:que estacion (?:me queda )?(?:cerca|mas cercana)|estacion (?:mas )?cerca) (?:del|de la|de|a) (.+)$/.exec(norm);
    var mDesdeHasta = /\bdesde\s+(.+?)\s+(?:hasta|a)\s+(.+)$/.exec(norm);
    var mComoLlegoDesde = /como llego (?:a|hacia|al) (.+?)\s+desde\s+(.+)$/.exec(norm);
    var mComoLlego = /^como llego (?:a|hacia|al) (.+?)(?:\s+(?:desde|en)\s+(.+))?$/.exec(norm);
    var mIrDesde = /\bir a\s+(.+?)\s+desde\s+(.+)$/.exec(norm);
    var mDeA = null;
    if (!mDesdeHasta && !mComoLlegoDesde && !mComoLlego && !mIrDesde &&
        /(transmilenio|ruta|que bus|como llego|ir a|llegar a)/.test(norm)) {
      mDeA = /\bde\s+(.+?)\s+a\s+(.+)$/.exec(norm);
      if (!mDeA) {
        var corteA = norm.lastIndexOf(" a ");
        if (corteA > 8) mDeA = [null, norm.slice(0, corteA).trim(), norm.slice(corteA + 3).trim()];
      }
    }
    var refDestino = mCerca ? mCerca[1] : (mDesdeHasta ? mDesdeHasta[2] : (mComoLlegoDesde ? mComoLlegoDesde[1] : (mIrDesde ? mIrDesde[1] : (mComoLlego ? mComoLlego[1] : (mDeA ? mDeA[2] : null)))));
    var refOrigen = mDesdeHasta ? mDesdeHasta[1] : (mComoLlegoDesde ? mComoLlegoDesde[2] : (mIrDesde ? mIrDesde[2] : (mComoLlego ? mComoLlego[2] : (mDeA ? mDeA[1] : null))));
    /* Ruta partida en dos mensajes: «desde X» solo deja el origen pendiente; «hasta Y» despues lo completa. */
    if (!refDestino) {
      var mHastaSolo = /\bhasta\s+(.+)$/.exec(norm);
      if (mHastaSolo && (estado.pendienteRuta || estado.ultimoDestinoId)) refDestino = mHastaSolo[1];
    }
    if (!refOrigen && !refDestino) {
      var mSoloDesde = /\bdesde\s+(.+)$/.exec(norm);
      if (mSoloDesde && (/(como llego|ruta|transmilenio|ir a|llegar a)/.test(norm) || estado.pendienteRuta || estado.ultimoDestinoId || /^desde\s+/.test(norm))) refOrigen = mSoloDesde[1];
    }
    /* Memoria: si el mensaje es solo una estacion/localidad y habia un destino pendiente, se usa como origen. */
    if (!refOrigen && !refDestino && estado.ultimoDestinoId && datosTM) {
      var rPend0 = resolverRef(norm, datosTM);
      if (rPend0 && rPend0.estacion) refOrigen = norm;
    }
    if (refDestino || refOrigen) {
      var accionPlan = { tipo: "externo", url: URL_PLANIFICADOR, etiqueta: "Planificador oficial de TransMilenio" };
      if (!datosTM) {
        return {
          texto: "Mis datos de rutas aún no cargan en este dispositivo. Abre una vez el módulo Rutas TransMilenio con conexión (quedan guardados para consultarlos sin internet) o usa el planificador oficial.",
          intencion: "ruta-sin-datos",
          accion: accionPlan
        };
      }
      function nombresDe(res) {
        return (res.ambigua || []).map(function (e) { return e.nombre; }).slice(0, 3).join(", ");
      }
      var descargo = descargoRuta(datosTM);
      if (refOrigen && !refDestino && estado.ultimoDestinoId) {
        var estPendiente = null;
        datosTM.estaciones.forEach(function (e) { if (e.id === estado.ultimoDestinoId) estPendiente = e; });
        if (estPendiente) refDestino = normalizar(estPendiente.nombre);
      }
      if (refDestino && !refOrigen && estado.pendienteRuta && estado.pendienteRuta.origenId) {
        var estPendO = null;
        datosTM.estaciones.forEach(function (e) { if (e.id === estado.pendienteRuta.origenId) estPendO = e; });
        if (estPendO) refOrigen = normalizar(estPendO.nombre);
      }
      if (refOrigen && !refDestino) {
        var roSolo = resolverRef(refOrigen, datosTM);
        if (!roSolo) {
          return {
            texto: "No reconozco «" + refOrigen + "» en mis estaciones verificadas y no quiero inventarte una ruta. Dime una estación conocida (ej. Portal 80, Héroes, Calle 72) o usa el planificador oficial / Mapas Bogotá.",
            intencion: "ruta-desconocida",
            accion: accionPlan
          };
        }
        if (roSolo.ambigua) {
          return {
            texto: "Hay más de una estación parecida a «" + refOrigen + "»: " + nombresDe(roSolo) + ". Dime cuál de esas es.",
            intencion: "ruta-ambigua",
            accion: accionPlan
          };
        }
        estado.pendienteRuta = { origenId: roSolo.estacion.id };
        return {
          texto: conSaludo("Anotado: sales desde " + roSolo.estacion.nombre + " (troncal " + roSolo.estacion.troncal + "). ¿Hasta dónde vas?"),
          intencion: "ruta-pendiente-origen",
          accion: accionPlan
        };
      }
      if (!refOrigen) {
        var rd = resolverRef(refDestino, datosTM);
        if (!rd) {
          return {
            texto: "No reconozco «" + refDestino + "» en mis estaciones verificadas y no quiero inventarte una ruta. Dime una estación conocida (ej. Portal 80, Héroes, Calle 72), una dirección de referencia conocida, o usa el planificador oficial / Mapas Bogotá.",
            intencion: "ruta-desconocida",
            accion: accionPlan
          };
        }
        if (rd.ambigua) {
          return {
            texto: "Hay más de una estación parecida a «" + refDestino + "»: " + nombresDe(rd) + ". Dime cuál de esas es.",
            intencion: "ruta-ambigua",
            accion: accionPlan
          };
        }
        var estD = rd.estacion;
        estado.ultimoDestinoId = estD.id;
        estado.ultimaEstacionId = estD.id;
        estado.pendienteRuta = { destinoId: estD.id };
        return {
          texto: conSaludo((rd.lugar ? "La estación más cercana a " + rd.lugar.lugar + " es " : "Tu destino es ") +
            estD.nombre + " (troncal " + estD.troncal + ")" +
            (estD.rutas.length
              ? ", con rutas " + estD.rutas.slice(0, 8).join(", ") + (estD.rutas.length > 8 ? " y más en la ficha de la estación." : ".")
              : ", sin ruta asociada en la capa oficial consultada.") +
            " Dime desde qué estación sales y te armo el recorrido. " + descargo),
          intencion: "estacion-cercana",
          accion: accionPlan
        };
      }
      var ro = resolverRef(refOrigen, datosTM);
      var rd2 = resolverRef(refDestino, datosTM);
      if (!ro || !rd2) {
        return {
          texto: "No reconozco alguna de esas referencias en mis estaciones verificadas y no quiero inventarte una ruta. Dime estaciones conocidas (ej. Portal 80, Héroes, Calle 72) o usa el planificador oficial / Mapas Bogotá.",
          intencion: "ruta-desconocida",
          accion: accionPlan
        };
      }
      if (ro.ambigua || rd2.ambigua) {
        return {
          texto: "Hay más de una estación parecida (" + nombresDe(ro.ambigua ? ro : rd2) + "). Dime cuál es exactamente.",
          intencion: "ruta-ambigua",
          accion: accionPlan
        };
      }
      var estO = ro.estacion, estDest = rd2.estacion;
      estado.ultimoDestinoId = null;
      estado.ultimaEstacionId = estDest.id;
      estado.pendienteRuta = null;
      var resRuta = resolverRuta(estO.id, estDest.id, datosTM);
      if (!resRuta || resRuta.tipo === "sin-ruta") {
        return {
          texto: conSaludo("Con mis datos verificados no encontré una ruta troncal directa ni con un transbordo entre " + estO.nombre + " y " + estDest.nombre + ". Confirma el recorrido en el planificador oficial antes de salir. " + descargo),
          intencion: "ruta-sin-camino",
          accion: accionPlan
        };
      }
      if (resRuta.tipo === "directa") {
        return {
          texto: conSaludo("Camina a tu estación " + estO.nombre + ". Toma la ruta " + resRuta.codigo + " sentido " + resRuta.sentidoRef +
            " (" + resRuta.paradas + " paradas)" + (resRuta.mismaTroncal ? " — sin transbordo, es la misma troncal" : "") +
            " y bájate en " + estDest.nombre + ". " + descargo),
          intencion: "ruta",
          accion: accionPlan
        };
      }
      var estTrans = null;
      datosTM.estaciones.forEach(function (e) { if (e.id === resRuta.transbordoId) estTrans = e; });
      return {
        texto: conSaludo("Camina a tu estación " + estO.nombre + ". Toma la ruta " + resRuta.codigo1 + " sentido " + resRuta.sentido1 +
          " hasta " + (estTrans ? estTrans.nombre : resRuta.transbordoId) + " (" + resRuta.paradas1 + " paradas). Ahí transbordas a la ruta " +
          resRuta.codigo2 + " sentido " + resRuta.sentido2 + " hasta " + estDest.nombre + " (" + resRuta.paradas2 + " paradas). " + descargo),
        intencion: "ruta",
        accion: accionPlan
      };
    }

    /* 4a) Autopreguntas con memoria: recapitula solo lo guardado o pide un solo dato concreto. */
    if (/\b(como me llamo|cual es mi nombre|recuerdas mi nombre|sabes mi nombre|donde vivo|en que localidad vivo|que estudio|que te dije|y de mi|de mi que sabes|acuerdate de mi|que sabes de mi)\b/.test(norm)) {
      var per = estado.perfil || {};
      var partesPerfil = [];
      if (per.nombre) partesPerfil.push("te llamas " + per.nombre);
      if (per.localidad) partesPerfil.push("vives en " + per.localidad);
      if (per.estudio) partesPerfil.push("estudias " + per.estudio);
      if (per.ocupacion) partesPerfil.push("trabajas en/de " + per.ocupacion);
      if (per.edad) partesPerfil.push("tienes " + per.edad + " años");
      if (partesPerfil.length) {
        return {
          texto: "De ti recuerdo, en esta conversación: " + partesPerfil.join(", ") + ". Nada de esto se guarda fuera de esta pestaña: al recargar o cerrar se pierde; puedes borrarlo en el panel «En esta conversación» del chat.",
          intencion: "autopregunta"
        };
      }
      if (/donde vivo|localidad/.test(norm)) {
        return { texto: "Todavía no me has dicho tu localidad; ¿en qué localidad vives?", intencion: "autopregunta-dato" };
      }
      if (/que estudio/.test(norm)) {
        return { texto: "Todavía no me has dicho qué estudias; ¿qué estudias?", intencion: "autopregunta-dato" };
      }
      return { texto: "Todavía no me has dicho nada de ti. ¿Cómo te llamas?", intencion: "autopregunta-dato" };
    }

    /* 4b) Conteos honestos del snapshot y procesos desde la memoria compartida. */
    if (/cuantos colegios/.test(norm)) {
      var conteos = (datosInst && datosInst.conteos) || {};
      var conteoColegios = conteos.colegiosOficiales && conteos.colegiosOficiales.conteoVerificado;
      var totalLocal = conteos.totalLocal || 0;
      return {
        texto: conteoColegios
          ? "El dataset oficial consultado reporta " + conteoColegios + " colegios. Mi registro local incluye " + totalLocal + " instituciones de todos los tipos y no es un censo de la ciudad."
          : "No tengo un conteo verificado de colegios oficiales en mis datos actuales y no quiero inventar la cifra: el dataset oficial de la SED que consulté reporta matrícula de estudiantes, no un conteo de colegios. Mi registro local incluye " + totalLocal + " instituciones de todos los tipos (colegios, formación técnica y universidades) y no es un censo de la ciudad. El conteo oficial está en la SED.",
        intencion: "conteo-colegios",
        accion: { tipo: "ficha", ficha: "est-sed-colegios-oficiales", etiqueta: "Ir a la ficha de colegios oficiales (SED)" }
      };
    }
    if (memoria && memoria.length) {
      var entradaMem = buscarMemory(norm, memoria);
      if (entradaMem) {
        estado.ultimos.tema = entradaMem.tema;
        if (entradaMem.ficha && indiceFichas) {
          indiceFichas.forEach(function (f) { if (f.id === entradaMem.ficha) recordarFicha(estado, f); });
        }
        return {
          texto: conSaludo(formatearMemory(entradaMem)),
          intencion: "proceso",
          accion: entradaMem.ficha
            ? { tipo: "ficha", ficha: entradaMem.ficha, etiqueta: "Abrir ficha relacionada" }
            : { tipo: "externo", url: entradaMem.enlace, etiqueta: "Ir a la fuente oficial" }
        };
      }
    }

    /* 4c) Recuperacion local en el indice de fichas ya cargadas (sin red): si el dato esta en una
       ficha, se responde con su cita; si no, la mejor ficha por puntaje evita derivar a otro tema. */
    var hitIndice = buscarEnFichas(norm, indiceFichas);
    if (hitIndice) {
      recordarFicha(estado, hitIndice.ficha);
      var resumenCorto = String(hitIndice.ficha.summary || hitIndice.ficha.resumen || "").slice(0, 220);
      return {
        texto: "Según " + (hitIndice.ficha.entity || hitIndice.ficha.entidad || "la ficha verificada") +
          " (verificado el " + (hitIndice.ficha.verifiedDate || "") + "): " + resumenCorto +
          " Ábrela para ver el paso a paso completo en la fuente oficial.",
        intencion: "indice",
        accion: { tipo: "ficha", ficha: hitIndice.ficha.id, etiqueta: "Abrir ficha: " + (hitIndice.ficha.title || hitIndice.ficha.titulo || hitIndice.ficha.id) }
      };
    }

    /* 5) Tramites de Bogota: derivar a la ficha existente. */
    for (var i = 0; i < FICHAS_TRAMITE.length; i++) {
      if (FICHAS_TRAMITE[i].tema.test(norm)) {
        estado.ultimos.tema = FICHAS_TRAMITE[i].ficha;
        var fichaDelIndice = null;
        (indiceFichas || []).forEach(function (f) { if (f.id === FICHAS_TRAMITE[i].ficha) fichaDelIndice = f; });
        recordarFicha(estado, fichaDelIndice || { id: FICHAS_TRAMITE[i].ficha, titulo: FICHAS_TRAMITE[i].nombre, entity: "", canal: "", summary: "", checklistVerified: false, checklist: [] });
        return {
          texto: "Eso es de " + FICHAS_TRAMITE[i].nombre + ". Te abro la ficha verificada de la webapp; el trámite y los requisitos se confirman allí en la fuente oficial." +
            (estado.nombre ? " ¿Seguimos, " + estado.nombre + "?" : ""),
          intencion: "tramite",
          accion: { tipo: "ficha", ficha: FICHAS_TRAMITE[i].ficha, etiqueta: "Abrir ficha: " + FICHAS_TRAMITE[i].nombre }
        };
      }
    }
    if (/\b(trabajo|empleo|vacante|practica|practicas|monitoria|oficina|quiero estudiar|estudio|carrera|universidad|estudiar)\b/.test(norm)) {
      estado.ultimos.tema = "estudio-trabajo";
      return {
        texto: "Para estudiar o trabajar en Bogotá te derivo a los módulos de la webapp: Directorio y comparador, Becas y Empleo y práctica. Ahí están las fichas oficiales verificadas.",
        intencion: "estudio-trabajo",
        accion: { tipo: "modulo", modulo: "directorio", etiqueta: "Ir a Directorio y comparador" }
      };
    }

    /* 5b) Seguimientos con anafara: contra la ultima ficha o estacion recordada. */
    if (/(y ese|y esa|donde queda|cuanto cuesta|ahi que necesito|y ahi|cuando abre)/.test(norm)) {
      var ctxFicha = estado.ultimaFicha || null;
      var ctxEst = null;
      var idCtxEst = estado.ultimaEstacionId ||
        (estado.pendienteRuta && estado.pendienteRuta.destinoId) || estado.ultimoDestinoId;
      if (datosTM && idCtxEst) {
        datosTM.estaciones.forEach(function (e) { if (e.id === idCtxEst) ctxEst = e; });
      }
      function accionFichaCtx() {
        return { tipo: "ficha", ficha: ctxFicha.id, etiqueta: "Abrir ficha: " + ctxFicha.titulo };
      }
      if (/donde queda/.test(norm)) {
        if (ctxEst) {
          return { texto: "Tu contexto ahora es la estación " + ctxEst.nombre + " (troncal " + ctxEst.troncal + ")" +
            (ctxEst.rutas.length ? ", con rutas " + ctxEst.rutas.slice(0, 6).join(", ") + "." : ".") +
            " Ábrela en el módulo Rutas TransMilenio para verla en el mapa.",
            intencion: "seguimiento", accion: { tipo: "modulo", modulo: "rutas", etiqueta: "Ir a Rutas TransMilenio" } };
        }
        if (ctxFicha) {
          return { texto: "Sobre " + ctxFicha.titulo + " (" + ctxFicha.entidad + "): en mis datos no hay una dirección única fijada; el canal registrado es " +
            (ctxFicha.canal || "verificar en la fuente") + ". Confírmalo en la ficha oficial enlazada.",
            intencion: "seguimiento", accion: accionFichaCtx() };
        }
      }
      if (/cuanto cuesta/.test(norm)) {
        if (ctxFicha) {
          return { texto: "Para " + ctxFicha.titulo + " no tengo un costo verificado fijado en mis datos y no lo invento: confírmalo en la fuente oficial de la ficha.",
            intencion: "seguimiento", accion: accionFichaCtx() };
        }
        if (ctxEst) {
          return { texto: "Para " + ctxEst.nombre + " no tengo una tarifa fijada en mis datos: las tarifas vigentes las publica TransMilenio. Revisa la ficha de transporte.",
            intencion: "seguimiento", accion: { tipo: "ficha", ficha: "est-apoyo-transporte-img-tullave", etiqueta: "Ver apoyo de transporte (IMG)" } };
        }
      }
      if (/que necesito/.test(norm)) {
        if (ctxFicha && ctxFicha.checklist && ctxFicha.checklist.length) {
          return { texto: "Para " + ctxFicha.titulo + " la ficha verificada lista: " + ctxFicha.checklist.slice(0, 3).join(" ") +
            " Ábrela para ver la lista completa en la fuente oficial.",
            intencion: "seguimiento", accion: accionFichaCtx() };
        }
        if (ctxFicha) {
          return { texto: "Para " + ctxFicha.titulo + " (" + ctxFicha.entidad + ") no tengo una lista de documentos verificada en mis datos: verifica los requisitos en la ficha oficial enlazada.",
            intencion: "seguimiento", accion: accionFichaCtx() };
        }
        if (ctxEst) {
          return { texto: "Para viajar desde " + ctxEst.nombre + " solo necesitas llegar a la estación" +
            (ctxEst.rutas.length ? " y tomar una de estas rutas: " + ctxEst.rutas.slice(0, 6).join(", ") + "." : "."),
            intencion: "seguimiento", accion: { tipo: "modulo", modulo: "rutas", etiqueta: "Ir a Rutas TransMilenio" } };
        }
      }
      if (/cuando abre/.test(norm)) {
        if (ctxFicha) {
          return { texto: "Los horarios de " + ctxFicha.titulo + " no están fijados en mis datos: el canal registrado es " +
            (ctxFicha.canal || "verificar en la fuente") + ". Confírmalo en la ficha oficial.",
            intencion: "seguimiento", accion: accionFichaCtx() };
        }
        if (ctxEst) {
          return { texto: ctxEst.nombre + " hace parte de la red troncal; los horarios por ruta están en la ficha de la estación en el módulo Rutas. " + descargoRuta(datosTM),
            intencion: "seguimiento", accion: { tipo: "modulo", modulo: "rutas", etiqueta: "Ir a Rutas TransMilenio" } };
        }
      }
      if (ctxFicha) {
        return { texto: "Seguimos con " + ctxFicha.titulo + " (" + ctxFicha.entidad + "). " +
          String(ctxFicha.resumen || "").slice(0, 180) + " Ábrela para el paso a paso completo.",
          intencion: "seguimiento", accion: accionFichaCtx() };
      }
      if (ctxEst) {
        return { texto: "Seguimos con la estación " + ctxEst.nombre + " (troncal " + ctxEst.troncal + "). " +
          (ctxEst.rutas.length ? "Rutas: " + ctxEst.rutas.slice(0, 8).join(", ") + "." : "Sin ruta asociada en la capa oficial consultada."),
          intencion: "seguimiento", accion: { tipo: "modulo", modulo: "rutas", etiqueta: "Ir a Rutas TransMilenio" } };
      }
      return { texto: "¿De qué me hablas? Dime el nombre de la ficha o la estación (ej. SISBÉN, Portal 80) y te ayudo con eso.", intencion: "seguimiento-sin-contexto" };
    }

    /* 5) Conversacion general por intencion. */
    var reglas = [
      { clave: "despedida", re: /\b(adios|chao|hasta luego|nos vemos|bye|me voy|hasta pronto)\b/ },
      { clave: "quienEres", re: /\b(quien eres|que eres|eres (un )?(robot|bot|persona|humano|ia)|tienes (nombre|edad)|de donde eres|cuantos anos tienes|cu[aá]nto.*edad)\b/ },
      { clave: "comoEstas", re: /\b(como estas|que tal|como va|como te va)\b/ },
      { clave: "chiste", re: /\b(chiste|cuenta.*chiste|hazme reir|algo gracioso)\b/ },
      { clave: "amor", re: /\b(te quiero|te amo|me gustas|eres (linda|guapa|hermosa|bella)|piropo|saludame.*bonita)\b/ },
      { clave: "aburrimiento", re: /(?:aburrid|me aburro|nada que hacer|sin planes)/ },
      { clave: "gracias", re: /\b(gracias|muchas gracias|te agradezco)\b/ },
      { clave: "perdon", re: /\b(perdon|perdona|disculpa|lo siento)\b/ },
      { clave: "insulto", re: /\b(idiota|estupido|imbecil|tonto|tonta|burro|basura|inutil|callate|fea|feo|odio|asco|pendejo|hijueputa|maldito|maldita)\b/ },
      { clave: "saludo", re: /^(hola|ola|hey|buenas|buenos dias|buenas tardes|buenas noches|que onda|que mas|que hay|saludos)\b/ }
    ];
    for (var j = 0; j < reglas.length; j++) {
      if (reglas[j].re.test(norm)) {
        estado.ultimos.tema = reglas[j].clave;
        var texto = conNombre(elegir(banco, reglas[j].clave, estado), estado);
        if (reglas[j].clave === "saludo" && estado.nombre && texto.indexOf(estado.nombre) === -1) {
          texto = texto.replace(/¡Hola!?/, "¡Hola, " + estado.nombre + "!");
        }
        return { texto: texto, intencion: reglas[j].clave };
      }
    }

    /* 6) Fallback honesto estilo chatbot conversacional de los 2000, variando. */
    estado.ultimos.tema = "fallback";
    return { texto: conNombre(elegir(banco, "fallback", estado), estado), intencion: "fallback" };
  }

  var api = {
    normalizar: normalizar,
    responder: responder,
    esCrisis: esCrisis,
    filtrarEnsenanza: filtrarEnsenanza,
    interpretarEnsenanza: interpretarEnsenanza,
    buscarEnsenada: buscarEnsenada,
    TEXTO_CRISIS: TEXTO_CRISIS,
    PROTEGIDOS: PROTEGIDOS,
    FICHAS_TRAMITE: FICHAS_TRAMITE,
    resolverRuta: resolverRuta,
    resolverEstacion: resolverEstacion,
    resolverRef: resolverRef,
    LUGARES_CERCA: LUGARES_CERCA,
    ALIAS_LOCALIDAD: ALIAS_LOCALIDAD,
    parsearMemory: parsearMemory,
    buscarMemory: buscarMemory,
    conocerRutasMemory: conocerRutasMemory,
    buscarEnFichas: buscarEnFichas,
    puedeConsultarOnline: puedeConsultarOnline,
    URL_PLANIFICADOR: URL_PLANIFICADOR
  };
  global.ChatCore = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
