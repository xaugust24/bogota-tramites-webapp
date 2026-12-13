/* Resenas honestas para una web estatica: SOLO borradores de esta pestaña, pendientes de moderacion.
   Este modulo no tiene red (sin fetch): la UI guarda en memoria de sesion y permite exportar JSON.
   Nada se publica remotamente y nada simula un foro en vivo. */
(function (global) {
  "use strict";

  var MAX_TEXTO = 500;
  var MIN_TEXTO = 10;

  function validarResena(entrada) {
    var errores = [];
    var texto = String((entrada && entrada.texto) || "").trim();
    var seudonimo = String((entrada && entrada.seudonimo) || "").trim();
    if (texto.length < MIN_TEXTO) errores.push("Escribe al menos " + MIN_TEXTO + " caracteres en tu reseña.");
    if (texto.length > MAX_TEXTO) errores.push("Tu reseña supera los " + MAX_TEXTO + " caracteres; acórtala.");
    if (seudonimo.length < 2 || seudonimo.length > 40) errores.push("Usa un seudónimo corto (2 a 40 letras), sin datos personales reales.");
    if (!entrada || !entrada.institucionId) errores.push("Elige la institución sobre la que escribes.");
    return errores;
  }

  function crearBorrador(entrada, fechaISO) {
    var errores = validarResena(entrada);
    if (errores.length) throw new Error(errores.join(" "));
    return {
      seudonimo: String(entrada.seudonimo).trim(),
      institucionId: entrada.institucionId,
      texto: String(entrada.texto).trim(),
      creadaEn: fechaISO || "",
      estado: "borrador-pendiente-moderacion",
      publicada: false,
      remoto: false
    };
  }

  function exportarBorradores(borradores, fechaISO) {
    return JSON.stringify({
      nota: "Reseñas guardadas SOLO en esta pestaña abierta (al recargar o cerrar se pierden). Ninguna fue publicada ni enviada a un servidor. Revisión humana pendiente antes de cualquier uso.",
      exportadoEn: fechaISO || "",
      borradores: borradores || []
    }, null, 1);
  }

  var api = {
    validarResena: validarResena,
    crearBorrador: crearBorrador,
    exportarBorradores: exportarBorradores,
    MAX_TEXTO: MAX_TEXTO,
    MIN_TEXTO: MIN_TEXTO
  };
  global.ResenasCore = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
