/* Barrido de residuos: las versiones antiguas de la webapp guardaban marcas, recordatorios y
   borradores en el almacenamiento del navegador. La regla actual es CERO persistencia
   individual, asi que aqui se BORRAN esas claves viejas la primera vez que se abre la app.
   Este archivo es la unica excepcion que toca una API de almacenamiento y solo para eliminar:
   nunca escribe, nunca lee contenido, nunca envia nada a ningun servidor. */
(function () {
  "use strict";

  var PREFIJOS = ["bogota-webapp:", "bogota-chat:", "chat-perfil", "chat-sesion", "chat-ensenadas"];

  function barrer() {
    if (typeof window === "undefined" || !window.localStorage) return 0;
    var borrados = 0;
    try {
      var claves = [];
      for (var i = 0; i < window.localStorage.length; i++) claves.push(window.localStorage.key(i));
      claves.forEach(function (k) {
        if (!k) return;
        var vieja = PREFIJOS.some(function (p) { return k.indexOf(p) === 0; });
        if (vieja) {
          window.localStorage.removeItem(k);
          borrados++;
        }
      });
    } catch (e) { return borrados; }
    return borrados;
  }

  var api = { barrer: barrer, PREFIJOS: PREFIJOS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.LimpiarResiduos = api;

  /* Se ejecuta una sola vez al cargar la app: lo que dejaron las versiones antiguas
     se borra aqui, en el navegador de quien entra, sin enviarlo a ningun lado. */
  barrer();
})();