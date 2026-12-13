/* Bot offline de reglas estilo 2002 (tipo Dr. Abuse / Simsimi). SIN red, SIN modelo descargado:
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
    simsimi: {
      saludo: ["¡Hola! Qué bueno verte por aquí. ¿En qué te ayudo hoy?", "¡Hola!", "¡Hey! Hola, hola. Cuéntame, ¿qué necesitas?"],
      despedida: ["¡Chao! Que te vaya bien. Aquí estoy cuando vuelvas.", "Nos vemos. ¡Cuídate mucho!", "¡Bye! Pásala bien."],
      quienEres: ["Soy un bot de reglas offline, estilo Simsimi de los 2000. No soy IA generativa ni psicólogo: respondo con patrones y con lo que me enseñes en este navegador.", "Soy tu bot de reglas de Bogotá: sin internet, sin modelo descargado. Me enseñaron a responder patrones en español y a derivarte a las fichas oficiales."],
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
        "Mmm, eso no está en mis reglas. Puedo ayudarte con SISBÉN, cupos, comparendos, TuLlave, becas… o me lo enseñas y lo aprendo aquí mismo.",
        "No tengo una respuesta para eso todavía. Si es un trámite, dime la palabra clave (becas, cédula, RIT) y te derivo a la ficha oficial."
      ]
    },
    abuso: {
      saludo: [
        "Hola. Vaya, otro paciente voluntario. Cuente su drama, pero con calma.",
        "Hola, hola. Soy todo oídos… bueno, soy un bot de reglas, así que oídos programados.",
        "Buenas. ¿Qué trae hoy al diván imaginario?"
      ],
      despedida: [
        "Váyase tranquilo. Su próxima sesión es… cuando quiera, esto es gratis y sin cita.",
        "Hasta luego. No me extrañe demasiado."
      ],
      quienEres: [
        "Soy el Dr. Abuse suave: una parodia de terapeuta sarcástico hecha de reglas. No soy psicólogo, no diagnostico a nadie y si la cosa es seria derivo a ayuda real.",
        "Soy un bot de reglas estilo 2002, con actitud de terapeuta de comedia. Sin IA generativa: patrones, memoria corta y mucho sarcasmo controlado."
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
        "Sin insultos, por favor: hay reglas para eso. Yo sarcasmo suave, usted cuénteme el drama de verdad."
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
    var lista = ensenadas || [];
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].preguntaNorm && (textoNorm === lista[i].preguntaNorm || textoNorm.indexOf(lista[i].preguntaNorm) !== -1)) {
        return lista[i];
      }
    }
    return null;
  }

  function responder(mensaje, estado, ensenadas) {
    estado = estado || { nombre: null, personalidad: "simsimi", ultimos: {} };
    estado.personalidad = estado.personalidad === "abuso" ? "abuso" : "simsimi";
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

    /* 4) Tramites de Bogota: derivar a la ficha existente. */
    for (var i = 0; i < FICHAS_TRAMITE.length; i++) {
      if (FICHAS_TRAMITE[i].tema.test(norm)) {
        estado.ultimos.tema = FICHAS_TRAMITE[i].ficha;
        return {
          texto: "Eso es de " + FICHAS_TRAMITE[i].nombre + ". Te abro la ficha verificada de la webapp; el trámite y los requisitos se confirman allí en la fuente oficial." +
            (estado.nombre ? " ¿Seguimos, " + estado.nombre + "?" : ""),
          intencion: "tramite",
          accion: { tipo: "ficha", ficha: FICHAS_TRAMITE[i].ficha, etiqueta: "Abrir ficha: " + FICHAS_TRAMITE[i].nombre }
        };
      }
    }
    if (/\b(trabajo|empleo|vacante|practica|practicas|monitoria|oficina|quiero estudiar|carrera|universidad|estudiar)\b/.test(norm)) {
      estado.ultimos.tema = "estudio-trabajo";
      return {
        texto: "Para estudiar o trabajar en Bogotá te derivo a los módulos de la webapp: Directorio y comparador, Becas y Empleo y práctica. Ahí están las fichas oficiales verificadas.",
        intencion: "estudio-trabajo",
        accion: { tipo: "modulo", modulo: "directorio", etiqueta: "Ir a Directorio y comparador" }
      };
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

    /* 6) Fallback honesto estilo Simsimi, variando. */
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
    FICHAS_TRAMITE: FICHAS_TRAMITE
  };
  global.ChatCore = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
