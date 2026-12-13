/* Almacen de sesion: lo que la webapp "guarda" vive SOLO en memoria de esta pestana.
   Regla de la webapp publica: CERO persistencia individual. No usa localStorage,
   sessionStorage, indexedDB ni cookies: al recargar o cerrar la pestana se pierde todo.
   El conocimiento compartido (data/*.json y data/chat-memory.md) no pasa por aqui:
   ese es publico, identico para todos y se sirve como archivo estatico. */
(function () {
  "use strict";

  var memoria = {};

  function leer(clave, defecto) {
    if (!Object.prototype.hasOwnProperty.call(memoria, clave)) return defecto;
    var v = memoria[clave];
    return v === undefined ? defecto : v;
  }

  function guardar(clave, valor) {
    memoria[clave] = valor;
    return true;
  }

  function borrar(clave) {
    delete memoria[clave];
  }

  function olvidarTodo() {
    memoria = {};
  }

  var api = {
    leer: leer,
    guardar: guardar,
    borrar: borrar,
    olvidarTodo: olvidarTodo,
    /* Solo para pruebas: el objeto interno NUNCA se expone para escritura directa. */
    _EstadoInterno: function () { return memoria; }
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.AlmacenSesion = api;
  }
  if (typeof global !== "undefined") {
    global.AlmacenSesion = api;
  }
})();