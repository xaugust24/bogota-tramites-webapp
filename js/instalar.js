/* Boton de descarga/instalacion: instala la PWA en el celular (no es un APK nativo de tienda).
   La app instalada se actualiza sola: al abrirla con internet, el service worker baja la version
   nueva publicada y la muestra en la apertura siguiente; sin internet sigue con lo ya cargado.
   Ningun dato sale del navegador por este boton. */
(function () {
  "use strict";

  var deferredPrompt = null;
  var btn = null;
  var msg = null;

  function pintar(texto) {
    if (msg) msg.textContent = texto;
  }

  function esStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    pintar("Puedes instalar la app en tu celular: pesa muy poco y luego se actualiza sola al tener internet.");
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    pintar("¡App instalada! Ábrela desde tu pantalla de inicio. Al volver a tener internet se actualiza sola a la última versión publicada; sin conexión sigue con los datos ya cargados.");
  });

  function init() {
    btn = document.getElementById("btn-instalar");
    msg = document.getElementById("instalar-msg");
    if (!btn) return;
    if (esStandalone()) {
      btn.disabled = true;
      pintar("La app ya está instalada en este dispositivo: ábrela desde tu pantalla de inicio.");
      return;
    }
    pintar("Instala la app para usarla también sin conexión, con los datos ya cargados.");
    btn.addEventListener("click", function () {
      if (esStandalone()) {
        pintar("La app ya está instalada en este dispositivo.");
        return;
      }
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function (eleccion) {
          if (eleccion && eleccion.outcome === "accepted") {
            pintar("Instalando… luego la abres desde tu pantalla de inicio.");
          } else {
            pintar("Instalación cancelada por ahora. Puedes hacerlo cuando quieras con este mismo botón.");
          }
          deferredPrompt = null;
        }).catch(function () {
          deferredPrompt = null;
          pintar("No se pudo abrir el instalador. Prueba desde el menú del navegador.");
        });
        return;
      }
      pintar("En Chrome/Android: toca el menú ⋮ y elige «Instalar app» o «Añadir a pantalla principal». En iPhone (Safari): Compartir → «Añadir a pantalla de inicio».");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
