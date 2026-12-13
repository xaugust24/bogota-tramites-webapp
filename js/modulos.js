/* Modulos con sidebar: una seccion visible a la vez, resto oculto (sin scroll infinito).
   Hash #/seccion/<modulo> compatible con el detalle de fichas (#/tramite/<id>) de app.js:
   app.js sigue mandando en la vista de detalle; aqui solo se alternan paneles de la lista. */
(function () {
  "use strict";

  var MODULOS = ["inicio", "datos", "rutas", "emergencias", "barrio", "cerca", "chat", "directorio", "programas", "becas", "calendario", "espacios", "empleo", "faq", "resenas", "fuentes"];
  var actual = "inicio";

  function seccion(modulo) {
    return document.querySelector('section[data-modulo="' + modulo + '"]');
  }

  function activar(modulo, darFoco, desplazar) {
    if (MODULOS.indexOf(modulo) === -1) modulo = "inicio";
    actual = modulo;
    MODULOS.forEach(function (m) {
      var s = seccion(m);
      if (s) s.hidden = m !== modulo;
    });
    var cabecera = document.querySelector(".top");
    if (cabecera) cabecera.hidden = (modulo === "chat" || modulo === "rutas");
    document.querySelectorAll(".modulo-link").forEach(function (btn) {
      if (btn.getAttribute("data-modulo") === modulo) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
    var destino = seccion(modulo);
    var titulo = destino ? destino.querySelector("h2, h3") : null;
    if (darFoco && titulo) {
      titulo.tabIndex = -1;
      titulo.focus({ preventScroll: true });
      titulo.scrollIntoView({ block: "start" });
    } else if (desplazar && titulo) {
      titulo.scrollIntoView({ block: "start" });
    }
  }

  function moduloDesdeHash() {
    var m = /^#\/seccion\/([a-z]+)$/.exec(location.hash || "");
    return m ? m[1] : null;
  }

  function init() {
    document.querySelectorAll(".modulo-link").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var destino = btn.getAttribute("data-modulo");
        if (location.hash === "#/seccion/" + destino) {
          activar(destino, true);
        } else {
          location.hash = "#/seccion/" + destino;
        }
      });
    });
    window.addEventListener("hashchange", function () {
      var m = moduloDesdeHash();
      if (m) activar(m, true);
    });
    var moduloInicial = moduloDesdeHash();
    activar(moduloInicial || "inicio", false, !!moduloInicial);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
