/* Buscador sin dependencias: normaliza tildes/mayusculas y puntua por palabras clave. */
(function (global) {
  "use strict";

  function normalizar(texto) {
    return String(texto == null ? "" : texto)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function palabras(texto) {
    return normalizar(texto).split(/[^a-z0-9ñ]+/).filter(Boolean);
  }

  function puntuarFicha(ficha, tokens, frase) {
    var keywords = {};
    (ficha.keywords || []).forEach(function (k) {
      palabras(k).forEach(function (p) { keywords[p] = true; });
    });
    var titulo = {};
    palabras(ficha.title).forEach(function (p) { titulo[p] = true; });
    var entidad = {};
    palabras(ficha.entity).forEach(function (p) { entidad[p] = true; });
    var todo = {};
    palabras(
      ficha.title + " " + ficha.entity + " " + ficha.category + " " +
      ficha.summary + " " + (ficha.keywords || []).join(" ") + " " + ficha.nextStep
    ).forEach(function (p) { todo[p] = true; });

    var puntos = 0;
    tokens.forEach(function (t) {
      if (keywords[t]) puntos += 6;
      if (titulo[t]) puntos += 5;
      if (entidad[t]) puntos += 3;
      if (todo[t]) puntos += 2;
    });
    if (frase && frase.length > 2) {
      var hay = normalizar(ficha.title + " " + (ficha.keywords || []).join(" ") + " " + ficha.summary);
      if (hay.indexOf(frase) !== -1) puntos += 8;
    }
    return puntos;
  }

  function buscar(fichas, texto, categoria) {
    var lista = (fichas || []).filter(function (f) {
      return !categoria || categoria === "Todas" || f.category === categoria;
    });
    var frase = normalizar(texto);
    var tokens = palabras(texto);
    if (!tokens.length) return lista.slice();
    return lista
      .map(function (f) { return { ficha: f, puntos: puntuarFicha(f, tokens, frase) }; })
      .filter(function (r) { return r.puntos > 0; })
      .sort(function (a, b) {
        if (b.puntos !== a.puntos) return b.puntos - a.puntos;
        return a.ficha.title.localeCompare(b.ficha.title, "es");
      })
      .map(function (r) { return r.ficha; });
  }

  var api = { normalizar: normalizar, palabras: palabras, buscar: buscar };
  global.BuscarBogota = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
