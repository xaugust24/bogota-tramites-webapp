/* Bloques Mi Barrio al Dia, Movilidad y Emergencias, y Salud y Servicios Cercanos.
   Mismo patron de fichas verificado (entidad, resumen, fecha, enlace oficial), sin alertas
   ni horarios copiados: los cortes y alertas cambian a diario y se consultan en la fuente. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }

  var GRUPOS = [
    ["barrio", "servicios-barrio", "Vivienda y Hábitat", "Mi barrio"],
    ["emergencias", "servicios-emergencias", "Salud", "Emergencias"],
    ["cerca", "servicios-cerca", "Catastro y mapas", "Servicios cercanos"]
  ];

  function tarjeta(e, categoriaIcono) {
    var tieneIconos = typeof window !== "undefined" && window.IconosBogota;
    var li = el("li", "card" + (tieneIconos ? " " + IconosBogota.claseCategoria(categoriaIcono) : ""));
    var head = el("div", "card-head");
    if (tieneIconos) head.appendChild(IconosBogota.chip(categoriaIcono));
    head.appendChild(el("h3", null, e.titulo));
    li.appendChild(head);
    li.appendChild(el("p", "entidad", e.entidad));
    li.appendChild(el("p", null, e.resumen));
    li.appendChild(el("p", "meta-detalle", "Verificado el " + e.verifiedDate + " en la fuente oficial."));
    if (e.verificationNote) {
      li.appendChild(el("small", "nota", "Nota de verificación: " + e.verificationNote));
    }
    var a = el("a", "btn-oficial", "Ir a la fuente oficial ↗");
    a.href = e.url;
    a.target = "_blank";
    a.rel = "noopener";
    li.appendChild(a);
    return li;
  }

  function init() {
    fetch("data/servicios.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (doc) {
        var buscables = [];
        GRUPOS.forEach(function (g) {
          var ul = $(g[1]);
          var items = doc[g[0]] || [];
          if (ul) {
            ul.innerHTML = "";
            items.forEach(function (e) {
              ul.appendChild(tarjeta(e, g[2]));
              if (window.EstudiantesCore) {
                buscables.push(window.EstudiantesCore.aFichaBuscable(e, g[3]));
              }
            });
          }
        });
        /* Mismo buscador unico: estas fichas tambien aparecen al buscar por su necesidad. */
        window.__serviciosFichas = buscables;
        if (buscables.length) {
          window.dispatchEvent(new CustomEvent("estudiantes-cargados", { detail: buscables }));
        }
      })
      .catch(function () {
        GRUPOS.forEach(function (g) {
          var ul = $(g[1]);
          if (ul) {
            ul.innerHTML = "";
            ul.appendChild(el("li", "card",
              "No pudimos cargar estas fichas (¿sin conexión en la primera visita?). Vuelve a abrir la página con conexión; los canales oficiales de cada servicio siguen siendo tus portales de siempre."));
          }
        });
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
