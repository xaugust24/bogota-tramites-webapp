/* Tema visual: claro (Frutiger Aero) u oscuro (Vista Dark MSN).
   Regla de la webapp publica: CERO persistencia individual. El tema elegido vive solo en
   esta pestana (js/almacen-sesion.js): al recargar o cerrar se vuelve al tema del sistema
   (prefers-color-scheme), que es lo que respeta la preferencia de cada dispositivo. */
(function () {
  "use strict";

  var CLAVE = "sesion:tema";

  function temaSistema() {
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "oscuro";
    return "claro";
  }

  function temaActual() {
    var guardado = AlmacenSesion.leer(CLAVE, null);
    return guardado === "oscuro" || guardado === "claro" ? guardado : temaSistema();
  }

  function pintar() {
    var btn = document.getElementById("btn-tema");
    if (!btn) return;
    var oscuro = document.documentElement.getAttribute("data-tema") === "oscuro";
    btn.setAttribute("aria-pressed", oscuro ? "true" : "false");
    /* Boton de sol (claro) y luna (oscuro): el icono dice en que tema estas. */
    var icono = document.getElementById("tema-icono");
    if (icono) icono.setAttribute("href", oscuro ? "#i-luna" : "#i-sol");
    var texto = oscuro ? "Tema oscuro activado" : "Tema claro activado";
    btn.setAttribute("aria-label", texto + ". Cambiar a tema " + (oscuro ? "claro" : "oscuro") + " (vale solo en esta pestaña)");
    btn.title = texto + ". Cambiar a tema " + (oscuro ? "claro" : "oscuro") + " (vale solo en esta pestaña).";
  }

  function aplicar(tema) {
    document.documentElement.setAttribute("data-tema", tema === "oscuro" ? "oscuro" : "claro");
    AlmacenSesion.guardar(CLAVE, tema);
    pintar();
  }

  function init() {
    var btn = document.getElementById("btn-tema");
    if (btn) {
      btn.addEventListener("click", function () {
        aplicar(document.documentElement.getAttribute("data-tema") === "oscuro" ? "claro" : "oscuro");
      });
    }
    pintar();
  }

  /* Se marca antes de pintar para no provocar un destello de tema claro en modo oscuro. */
  document.documentElement.setAttribute("data-tema", temaActual());

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();