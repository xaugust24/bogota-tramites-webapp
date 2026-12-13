/* Iconos por categoria: resuelve el simbolo del sprite propio (icons/categorias.svg,
   tambien inline en index.html) y crea el <svg><use/></svg> decorativo.
   Sin librerias de iconos, sin emojis: solo paths SVG propios con degradado y gloss. */
(function (global) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var MAPA = [
    [/salud/i, "i-salud"],
    [/sisben|planeaci/i, "i-escudo"],
    [/educaci|colegio/i, "i-gorro"],
    [/integraci/i, "i-integracion"],
    [/movilidad|tullave|transmi/i, "i-autobus"],
    [/hacienda|rit\b/i, "i-recibo"],
    [/habitat|vivienda/i, "i-casa"],
    [/ambiente/i, "i-hoja"],
    [/catastro|mapa/i, "i-pin"],
    [/beca|apoyo/i, "i-medalla"],
    [/calendario|evento/i, "i-calendario"],
    [/empleo|practica|práctica|monitoria/i, "i-maletin"],
    [/comunidad|pregunta|faq|resena|reseña/i, "i-bocadillo"],
    [/estudiantes|programa|universidad|instituto|sena|directorio/i, "i-libro"],
    [/puerta oficial|portal/i, "i-portal"],
    [/nacional/i, "i-bandera"]
  ];

  function iconoPara(texto) {
    var t = String(texto || "");
    for (var i = 0; i < MAPA.length; i++) {
      if (MAPA[i][0].test(t)) return MAPA[i][1];
    }
    return "i-info";
  }

  function conTildesFuera(texto) {
    return String(texto || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  /* Clase CSS por categoria: cat-salud, cat-planeacion-y-sisben, etc. (solo visual). */
  function claseCategoria(texto) {
    var slug = conTildesFuera(texto).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return "cat-" + (slug || "info");
  }

  /* SVG decorativo: el texto accesible vive en el titulo/contenido, no en el icono. */
  function crear(texto) {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "icono-cat");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("viewBox", "0 0 64 64");
    var use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#" + iconoPara(texto));
    svg.appendChild(use);
    return svg;
  }

  /* Envuelve el icono en el chip gloss tipo burbuja (visual, no interactivo). */
  function chip(texto) {
    var span = document.createElement("span");
    span.className = "chip-icono";
    span.setAttribute("aria-hidden", "true");
    span.appendChild(crear(texto));
    return span;
  }

  var api = { iconoPara: iconoPara, claseCategoria: claseCategoria, crear: crear, chip: chip };
  global.IconosBogota = api;
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
})(typeof window !== "undefined" ? window : globalThis);
