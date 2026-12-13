/* Nucleo puro del area estudiantil: comparador honesto, conversion a fichas buscables y calendario.
   Sin red, sin DOM: lo usa la UI y lo prueba tests/validar-estudiantil.mjs en Node. */
(function (global) {
  "use strict";

  var SIN_DATO = "Sin dato en la fuente";

  /* Un campo puede ser null, texto, {valor, fuenteUrl} o numero. Nunca se estima un valor ausente. */
  function valorCampo(entrada, campo) {
    var v = entrada ? entrada[campo] : undefined;
    if (v === null || v === undefined || v === "") return SIN_DATO;
    if (typeof v === "object") return v.valor ? String(v.valor) : SIN_DATO;
    return String(v);
  }

  function esSinDato(entrada, campo) {
    return valorCampo(entrada, campo) === SIN_DATO;
  }

  var CAMPOS_COMPARADOR = [
    ["Tipo", "tipo"],
    ["Modalidad", "modalidad"],
    ["Jornada", "jornada"],
    ["Localidad", "localidad"],
    ["Duración", "duracion"],
    ["Costo publicado", "costoPublicado"],
    ["Valor de inscripción", "valorInscripcion"],
    ["Enfoque / convenios", "enfoque"]
  ];

  /* Compara 2 a 4 instituciones. Lo que no consta en la fuente se muestra como SIN_DATO. */
  function comparar(instituciones, ids) {
    var lista = (instituciones || []).filter(function (i) {
      return (ids || []).indexOf(i.id) !== -1;
    });
    /* Respeta el orden elegido por la persona, no el del registro. */
    lista.sort(function (a, b) { return ids.indexOf(a.id) - ids.indexOf(b.id); });
    if (lista.length < 2) return { error: "Selecciona al menos 2 instituciones para comparar.", instituciones: lista, filas: [] };
    if (lista.length > 4) return { error: "Compara máximo 4 instituciones a la vez.", instituciones: lista, filas: [] };
    var filas = CAMPOS_COMPARADOR.map(function (par) {
      return {
        etiqueta: par[0],
        campo: par[1],
        valores: lista.map(function (i) { return valorCampo(i, par[1]); })
      };
    });
    return { error: null, instituciones: lista, filas: filas };
  }

  /* Convierte una entrada de cualquier modulo a la forma de ficha que busca buscar().
     El id buscable lleva prefijo 'est-' para no chocar con las fichas de tramites. */
  function aFichaBuscable(entrada, categoria) {
    var checklist = (entrada.checklist || []).map(function (item) {
      return typeof item === "string" ? item : (item.texto || "");
    }).filter(Boolean);
    return {
      id: "est-" + entrada.id,
      title: entrada.titulo || entrada.nombre || entrada.pregunta || entrada.id,
      entity: entrada.entidad || entrada.institucion || entrada.tipo || "Área estudiantil",
      category: categoria,
      summary: entrada.resumen || entrada.respuesta || "",
      url: entrada.url,
      channel: "Virtual (portal oficial enlazado)",
      verifiedDate: entrada.verifiedDate,
      checklistVerified: !!entrada.checklistVerified,
      checklist: checklist,
      nextStep: entrada.siguientePaso ||
        "Entra al enlace oficial de la ficha y confirma allí requisitos, fechas y condiciones vigentes.",
      keywords: entrada.keywords || []
    };
  }

  function aFichasBuscables(doc) {
    var grupos = [
      ["instituciones", "Estudiantes"],
      ["programas", "Estudiantes"],
      ["becas", "Becas y apoyos"],
      ["apoyos", "Becas y apoyos"],
      ["espacios", "Estudiantes"],
      ["empleo", "Empleo y práctica"],
      ["faq", "Estudiantes"]
    ];
    var out = [];
    (grupos || []).forEach(function (g) {
      (doc[g[0]] || []).forEach(function (e) { out.push(aFichaBuscable(e, g[1])); });
    });
    return out;
  }

  /* Calendario: fechas conocidas primero en orden ascendente; sin fecha verificada, al final. */
  function ordenarCalendario(entradas) {
    return (entradas || []).slice().sort(function (a, b) {
      if (!a.fechaISO && !b.fechaISO) return 0;
      if (!a.fechaISO) return 1;
      if (!b.fechaISO) return -1;
      return a.fechaISO < b.fechaISO ? -1 : (a.fechaISO > b.fechaISO ? 1 : 0);
    });
  }

  /* Etiqueta de vigencia frente a una fecha de referencia (ISO). No inventa el estado oficial. */
  function etiquetaFecha(fechaISO, hoyISO) {
    if (!fechaISO) return "Sin fecha verificada: consultar en la fuente";
    if (hoyISO && fechaISO < hoyISO) return "Fecha ya pasada según tu fecha actual";
    return "Fecha vigente o futura según tu fecha actual";
  }

  var api = {
    SIN_DATO: SIN_DATO,
    valorCampo: valorCampo,
    esSinDato: esSinDato,
    comparar: comparar,
    aFichaBuscable: aFichaBuscable,
    aFichasBuscables: aFichasBuscables,
    ordenarCalendario: ordenarCalendario,
    etiquetaFecha: etiquetaFecha
  };
  global.EstudiantesCore = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
