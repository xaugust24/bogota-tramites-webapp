/* Datos Abiertos Bogota (CKAN) en vivo desde el navegador, con respaldo a snapshot estatico. */
(function (global) {
  "use strict";

  var API = "https://datosabiertos.bogota.gov.co/api/3/action/package_search";
  var SNAPSHOT = "data/datos-abiertos-snapshot.json";

  function aItems(resultados) {
    return (resultados || []).map(function (d) {
      var org = (d.organization && d.organization.title) || "Sin organizacion indicada";
      return {
        title: d.title || "(sin titulo)",
        organization: org,
        url: "https://datosabiertos.bogota.gov.co/dataset/" + (d.name || "")
      };
    });
  }

  /* Devuelve {items, origen, origenEtiqueta, fechaSnapshot, conteo} — nunca lanza.
     origen es un codigo cerrado ('en vivo' | 'respaldo estatico'): jamas se muestra
     un respaldo como si fuera en vivo; la etiqueta visible vive en origenEtiqueta. */
  function buscar(q) {
    var url = API + "?q=" + encodeURIComponent(q || "salud") + "&rows=10";
    return fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.success || !data.result) throw new Error("Respuesta CKAN invalida");
        return {
          items: aItems(data.result.results),
          origen: "en vivo",
          origenEtiqueta: "En vivo (API CKAN de Datos Abiertos Bogota)",
          fechaSnapshot: null,
          conteo: data.result.count
        };
      })
      .catch(function () {
        return fetch(SNAPSHOT)
          .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          })
          .then(function (snap) {
            var qn = global.BuscarBogota ? global.BuscarBogota.normalizar(q) : String(q || "").toLowerCase();
            var items = (snap.datasets || []).filter(function (d) {
              var hay = global.BuscarBogota
                ? global.BuscarBogota.normalizar(d.title + " " + d.organization + " " + d.q)
                : (d.title + d.organization).toLowerCase();
              return !qn || hay.indexOf(qn) !== -1;
            });
            if (!items.length) items = snap.datasets || [];
            return {
              items: items,
              origen: "respaldo estatico",
              origenEtiqueta: "Respaldo estatico incluido en esta webapp (la API en vivo no respondio)",
              fechaSnapshot: snap.generado || null,
              conteo: null
            };
          });
      });
  }

  global.DatosAbiertos = { buscar: buscar, aItems: aItems };

  function pintar(r) {
    var ul = document.getElementById("datos-resultados");
    var estado = document.getElementById("datos-estado");
    if (!ul || !estado) return;
    ul.innerHTML = "";
    var extra = r.conteo != null ? " Coincidencias en total: " + r.conteo + "." : "";
    estado.textContent = "Fuente: " + (r.origenEtiqueta || r.origen) +
      (r.fechaSnapshot ? " — snapshot del " + r.fechaSnapshot + " (puede estar desactualizado)." : ".") + extra;
    r.items.forEach(function (d) {
      var li = document.createElement("li");
      li.className = "card";
      var h = document.createElement("h3");
      var a = document.createElement("a");
      a.href = d.url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = d.title;
      h.appendChild(a);
      var p = document.createElement("p");
      p.className = "entidad";
      p.textContent = d.organization;
      li.appendChild(h); li.appendChild(p);
      ul.appendChild(li);
    });
    if (!r.items.length) {
      var li2 = document.createElement("li");
      li2.className = "card";
      li2.textContent = "Sin resultados para esa busqueda. Prueba con otro tema (salud, movilidad, educacion…).";
      ul.appendChild(li2);
    }
  }

  function init() {
    var form = document.getElementById("form-datos");
    if (!form) return;
    var estado = document.getElementById("datos-estado");
    function consultar() {
      var q = document.getElementById("q-datos").value;
      if (estado) estado.textContent = "Consultando Datos Abiertos Bogota…";
      buscar(q).then(pintar).catch(function () {
        if (estado) estado.textContent = "No se pudo consultar Datos Abiertos ni el respaldo. Revisa tu conexion e intentalo de nuevo.";
      });
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); consultar(); });
    consultar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
