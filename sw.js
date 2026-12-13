/* Service worker: cache del shell de la webapp para abrirla sin conexion despues de la primera visita.
   Los datos de Bogota Abiertos (CKAN) son de otro origen y no se cachean aqui: si no hay red, la UI usa el snapshot estatico. */
var CACHE = "bogota-webapp-v15";
var SHELL = [
  "./",
  "index.html",
  "css/styles.css",
  "js/search-core.js",
  "js/almacen-sesion.js",
  "js/limpiar-residuos.js",
  "js/tema.js",
  "js/iconos.js",
  "js/instalar.js",
  "js/datos.js",
  "js/estudiantes-core.js",
  "js/resenas-core.js",
  "js/estudiantes.js",
  "js/rutas.js",
  "js/servicios.js",
  "js/chat-core.js",
  "js/chat.js",
  "js/modulos.js",
  "js/app.js",
  "data/tramites.json",
  "data/estudiantes.json",
  "data/transmilenio.json",
  "data/servicios.json",
  "data/datos-abiertos-snapshot.json",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/categorias.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-180.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      var network = fetch(event.request).then(function (resp) {
        if (resp && resp.ok) {
          var copy = resp.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return resp;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
