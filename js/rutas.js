/* Rutas TransMilenio: mapa interactivo propio (SVG, sin librerias ni CDN) con datos locales
   verificados de los servicios GIS oficiales. Sin tiempos reales ni buses en vivo.
   Geolocalizacion: solo para ubicarte en el mapa y sugerir la estacion mas cercana;
   tu posicion nunca sale del navegador. */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function normalizar(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }
  function haversineM(lat1, lon1, lat2, lon2) {
    var R = 6371000;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  var datos = null;
  var porId = {};
  var porCodigo = {};
  var proy = null; /* {minLon, minLat, ancho, alto} en unidades SVG */
  var vista = null; /* {x, y, w, h} */
  var rutasCirc = {}; /* codigo -> circulo por estacion (para resaltar) */
  var rutaActiva = null;
  var arrastre = null;

  function proyectar(lon, lat) {
    return [
      (lon - proy.minLon) / proy.rangoLon * 1000,
      (proy.maxLat - lat) / proy.rangoLat * proy.alto
    ];
  }

  function aplicarVista() {
    var svg = $("mapa-tm");
    if (svg && vista) {
      svg.setAttribute("viewBox", vista.x + " " + vista.y + " " + vista.w + " " + vista.h);
    }
    actualizarEtiquetas();
  }

  function limitarVista() {
    var maxX = 1000, maxY = proy.alto;
    vista.w = Math.max(120, Math.min(vista.w, 1000));
    vista.h = vista.w * proy.alto / 1000;
    vista.x = Math.max(-60, Math.min(vista.x, maxX - vista.w + 60));
    vista.y = Math.max(-60, Math.min(vista.y, maxY - vista.h + 60));
  }

  function recentrarEn(lon, lat) {
    var p = proyectar(lon, lat);
    vista.x = p[0] - vista.w / 2;
    vista.y = p[1] - vista.h / 2;
    limitarVista();
    aplicarVista();
  }

  function zoom(factor) {
    var cx = vista.x + vista.w / 2, cy = vista.y + vista.h / 2;
    vista.w = vista.w * factor;
    limitarVista();
    vista.x = cx - vista.w / 2;
    vista.y = cy - vista.h / 2;
    limitarVista();
    aplicarVista();
  }

  function formatearDistancia(m) {
    if (m < 1000) return Math.round(m) + " m";
    return (m / 1000).toFixed(1).replace(".", ",") + " km";
  }

  /* Nombre corto para la etiqueta del mapa: 172 estaciones no caben con su nombre completo.
     Se recorta en el ultimo espacio posible y se marca con puntos suspensivos; si el nombre
     ya es corto, se muestra tal cual. Los portales conservan su etiqueta completa. */
  function abreviar(nombre) {
    var n = String(nombre || "").replace(/^Estaci[oó]n\s+/i, "").trim();
    if (n.length <= 14) return n;
    var corte = n.slice(0, 14);
    var espacio = corte.lastIndexOf(" ");
    if (espacio >= 8) corte = corte.slice(0, espacio);
    return corte.replace(/[\s,.\-]+$/, "") + "…";
  }

  /* Nombres en el mapa. Por defecto, al alejar solo se nombran los portales y al acercar
     se ven todas; el boton "Nombres" fuerza ver todas sin acercar. Con 172 estaciones,
     mostrarlas todas a la vez seria ilegible: se toma una etiqueta por zona (la de la
     estacion con mas rutas de esa zona) y las demas se ocultan hasta acercar. */
  var nombresTodos = false;

  function actualizarEtiquetas() {
    var capa = $("capa-etiquetas");
    if (!capa || !vista) return;
    var todas = nombresTodos || vista.w <= 320;
    capa.setAttribute("class", todas ? "cerca" : "lejos");
    var etiquetas = capa.querySelectorAll(".mapa-etiqueta");
    for (var i = 0; i < etiquetas.length; i++) etiquetas[i].classList.remove("etiqueta-oculta");
    if (!todas) return;

    /* Al acercar a mano se ven todas (la persona esta mirando esa zona);
       con el boton en mapa abierto se filtra para que ninguna letra pise otra. */
    if (vista.w > 320 && nombresTodos) {
      var minimo = Math.max(26, vista.w * 0.035);
      var elegidas = [];
      var portal = [], resto = [];
      for (var j = 0; j < etiquetas.length; j++) {
        var t = etiquetas[j];
        var est = porId[t.getAttribute("data-id")];
        var dato = {
          el: t,
          x: parseFloat(t.getAttribute("data-x")),
          y: parseFloat(t.getAttribute("data-y")),
          rutas: est && est.rutas ? est.rutas.length : 0
        };
        (t.classList.contains("etiqueta-portal") ? portal : resto).push(dato);
      }
      portal.forEach(function (d) { elegidas.push(d); });
      resto.sort(function (a, b) { return b.rutas - a.rutas; });
      resto.forEach(function (d) {
        var muyCerca = elegidas.some(function (e) {
          var dx = Math.abs(d.x - e.x), dy = Math.abs(d.y - e.y);
          return dx < minimo && dy < minimo * 0.7;
        });
        if (!muyCerca) elegidas.push(d);
      });
      var visibles = {};
      elegidas.forEach(function (d) { visibles[d.el.getAttribute("data-id")] = true; });
      for (var k = 0; k < etiquetas.length; k++) {
        var el = etiquetas[k];
        if (!visibles[el.getAttribute("data-id")]) el.classList.add("etiqueta-oculta");
      }
    }
  }

  /* Indicador honesto de operacion: compara la hora actual con el horario publicado en la fuente
     para el tipo de dia (lun-vie / sabado / domingo-festivo). Si no hay horario legible, no afirma nada. */
  function horarioSegunDia(ruta) {
    var d = new Date().getDay();
    if (d === 6) return ruta.horarioSabado;
    if (d === 0) return ruta.horarioDomingoFestivo;
    return ruta.horarioLunesViernes;
  }

  function operaAhora(ruta) {
    var m = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/.exec(horarioSegunDia(ruta) || "");
    if (!m) return null;
    var ahora = new Date();
    var cur = ahora.getHours() * 60 + ahora.getMinutes();
    var ini = (+m[1]) * 60 + (+m[2]);
    var fin = (+m[3]) * 60 + (+m[4]);
    return cur >= ini && cur <= fin;
  }

  function marcaHorario(ruta) {
    if (!ruta) return "";
    var op = operaAhora(ruta);
    if (op === null) return "";
    return op ? " · opera ahora según el horario publicado" : " · fuera del horario publicado ahora";
  }

  function mostrarEstacion(est) {
    var caja = $("estacion-detalle");
    caja.innerHTML = "";
    caja.appendChild(el("h3", null, est.nombre));
    caja.appendChild(el("p", "entidad", "Troncal " + (est.troncal || "—")));
    caja.appendChild(el("p", "meta-detalle",
      "Verificado el " + datos.generado + " en la fuente oficial de TransMilenio."));
    if (!est.rutas.length) {
      caja.appendChild(el("p", null,
        "Sin ruta troncal asociada en la capa oficial de rutas consultada el 2026-12-12. Consulta los servicios vigentes de esta troncal directamente en el portal de TransMilenio antes de viajar."));
    } else {
      caja.appendChild(el("p", null, "Rutas que llegan a esta estación:"));
      var fila = el("div", "categorias");
      est.rutas.forEach(function (codigo) {
        var b = el("button", null, codigo + (porCodigo[codigo] ? " · " + porCodigo[codigo].origen + " → " + porCodigo[codigo].destino + marcaHorario(porCodigo[codigo]) : ""));
        b.type = "button";
        b.addEventListener("click", function () { resaltarRuta(codigo, true); });
        fila.appendChild(b);
      });
      caja.appendChild(fila);
    }
    var a = el("a", "btn-oficial", "Ver mapa oficial de TransMilenio ↗");
    a.href = "https://www.transmilenio.gov.co/mapas";
    a.target = "_blank";
    a.rel = "noopener";
    caja.appendChild(a);
  }

  function seleccionarEstacion(id, centrar) {
    var est = porId[id];
    if (!est) return;
    document.querySelectorAll(".estacion").forEach(function (c) {
      c.classList.toggle("estacion-activa", c.getAttribute("data-id") === id);
    });
    mostrarEstacion(est);
    if (centrar) recentrarEn(est.lon, est.lat);
    /* La ficha queda bajo el mapa: se trae a la vista para que la informacion se lea
       sin tener que buscarla (salta si la persona pidio menos movimiento). */
    var ficha = $("estacion-detalle");
    if (ficha && !centrar) {
      var suave = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      try { ficha.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "nearest" }); } catch (e) { ficha.scrollIntoView(); }
    }
  }

  function resaltarRuta(codigo, desdeEstacion) {
    rutaActiva = (rutaActiva === codigo) ? null : codigo;
    document.querySelectorAll(".trazado-ruta").forEach(function (p) {
      var activo = rutaActiva && p.getAttribute("data-codigo") === rutaActiva;
      var atenuado = rutaActiva && !activo;
      p.setAttribute("opacity", atenuado ? "0.08" : (activo ? "1" : "0.5"));
      p.setAttribute("stroke-width", activo ? "7" : "3");
    });
    document.querySelectorAll(".estacion").forEach(function (c) {
      var enRuta = rutaActiva && porCodigo[rutaActiva] &&
        porCodigo[rutaActiva].estaciones.indexOf(c.getAttribute("data-id")) !== -1;
      c.classList.toggle("estacion-en-ruta", !!enRuta);
      if (enRuta) c.setAttribute("fill", porCodigo[rutaActiva].color);
      else c.setAttribute("fill", "#ffffff");
    });
    document.querySelectorAll(".ruta-chip").forEach(function (chip) {
      var activo = chip.getAttribute("data-codigo") === rutaActiva;
      chip.setAttribute("aria-pressed", activo ? "true" : "false");
      chip.classList.toggle("chip-activa", activo);
    });
    var info = $("ruta-info");
    if (info) {
      info.innerHTML = "";
      if (rutaActiva && porCodigo[rutaActiva]) {
        var r = porCodigo[rutaActiva];
        var horarios = [];
        if (r.horarioLunesViernes) horarios.push("lun–vie " + r.horarioLunesViernes);
        if (r.horarioSabado) horarios.push("sáb " + r.horarioSabado);
        if (r.horarioDomingoFestivo) horarios.push("dom/fest " + r.horarioDomingoFestivo);
        info.appendChild(el("p", null,
          "Ruta " + r.codigo + ": " + r.origen + " → " + r.destino + " (" + r.estaciones.length + " estaciones)" +
          (horarios.length ? ". Horarios publicados en la fuente: " + horarios.join("; ") : "") +
          marcaHorario(r) + ". Toca una estación del mapa para ver sus rutas."));
      } else if (!desdeEstacion) {
        info.appendChild(el("p", "ayuda", "Ninguna ruta resaltada. Toca un código de ruta o una estación del mapa."));
      }
    }
  }

  function buscarRuta(origenId, destinoId) {
    var caja = $("ruta-resultado");
    caja.innerHTML = "";
    if (!origenId || !destinoId || origenId === destinoId) {
      caja.appendChild(el("p", "ayuda", "Elige una estación de origen y otra de destino, distintas."));
      return;
    }
    var origen = porId[origenId], destino = porId[destinoId];
    function paradas(ruta, desde, hasta) {
      return Math.abs(ruta.estaciones.indexOf(desde) - ruta.estaciones.indexOf(hasta));
    }
    function linea(texto) { caja.appendChild(el("p", null, texto)); }
    var directas = origen.rutas
      .filter(function (c) { return destino.rutas.indexOf(c) !== -1; })
      .map(function (c) { return { codigo: c, paradas: paradas(porCodigo[c], origenId, destinoId) }; })
      .sort(function (a, b) { return a.paradas - b.paradas; });
    if (directas.length) {
      var d = directas[0], rutaD = porCodigo[d.codigo];
      linea("Ruta directa " + d.codigo + " (" + rutaD.origen + " → " + rutaD.destino + "): baja en " +
        (rutaD.estaciones.indexOf(origenId) < rutaD.estaciones.indexOf(destinoId) ? destino.nombre : "sentido contrario") +
        " tras " + d.paradas + " parada(s).");
      if (directas.length > 1) caja.appendChild(el("p", "ayuda",
        "También directa: " + directas.slice(1, 4).map(function (x) { return x.codigo + " (" + x.paradas + " paradas)"; }).join("; ") + "."));
      return;
    }
    var mejor = null;
    origen.rutas.forEach(function (c1) {
      var r1 = porCodigo[c1];
      if (!r1) return;
      r1.estaciones.forEach(function (transbordo) {
        if (transbordo === origenId || transbordo === destinoId) return;
        (porId[transbordo].rutas || []).forEach(function (c2) {
          if (c2 === c1 || destino.rutas.indexOf(c2) === -1) return;
          var total = paradas(r1, origenId, transbordo) + paradas(porCodigo[c2], transbordo, destinoId);
          if (!mejor || total < mejor.total) {
            mejor = { c1: c1, c2: c2, transbordo: porId[transbordo].nombre, total: total };
          }
        });
      });
    });
    if (mejor) {
      linea("Con un transbordo: ruta " + mejor.c1 + " hasta " + mejor.transbordo +
        ", cambia a la ruta " + mejor.c2 + " hasta " + destino.nombre +
        " (" + mejor.total + " paradas en total).");
    } else {
      linea("Sin ruta troncal directa ni con un transbordo en los datos cargados. " +
        "Camina a la estación troncal más cercana a tu origen/destino o confirma el servicio en el portal de TransMilenio.");
    }
  }

  var watchId = null;
  var cercanaId = null;

  function mostrarPosicion(pos, centrar) {
    var msg = $("ubicacion-msg");
    var lat = pos.coords.latitude, lon = pos.coords.longitude;
    var capa = $("capa-ubicacion");
    capa.innerHTML = "";
    var p = proyectar(lon, lat);
    var halo = svgEl("circle", { id: "halo-ubicacion", cx: p[0], cy: p[1], r: 26, fill: "#2b93d6", opacity: "0.25" });
    var punto = svgEl("circle", { cx: p[0], cy: p[1], r: 10, fill: "#2b93d6", stroke: "#ffffff", "stroke-width": "4" });
    var etiqueta = svgEl("text", { x: p[0], y: p[1] - 30, "text-anchor": "middle", "class": "mapa-etiqueta-fuerte" });
    etiqueta.textContent = "Usted está aquí";
    if (pos.coords.accuracy) {
      var radioM = pos.coords.accuracy / ((proy.rangoLat / proy.alto) * 110540);
      halo.setAttribute("r", Math.max(26, Math.min(radioM, 160)));
    }
    capa.appendChild(halo);
    capa.appendChild(punto);
    capa.appendChild(etiqueta);
    capa.hidden = false;
    var cercana = null, mejorD = Infinity;
    datos.estaciones.forEach(function (e) {
      var d = haversineM(lat, lon, e.lat, e.lon);
      if (d < mejorD) { mejorD = d; cercana = e; }
    });
    /* Tarjeta superior de cercania + origen autocompletado (solo cuando cambia la mas cercana). */
    var tarjeta = $("estacion-cercana");
    if (tarjeta) {
      tarjeta.hidden = false;
      $("cercana-titulo").textContent = "Estás a " + formatearDistancia(mejorD) + " de la Estación " + cercana.nombre;
      $("cercana-texto").textContent = "Troncal " + cercana.troncal +
        (cercana.rutas.length
          ? ". Rutas desde aquí: " + cercana.rutas.slice(0, 8).join(", ") + (cercana.rutas.length > 8 ? " y más abajo en su ficha." : ".")
          : ". Sin ruta asociada en la capa oficial consultada (ver su ficha).");
    }
    if (cercanaId !== cercana.id) {
      cercanaId = cercana.id;
      var selOrigen = $("ruta-origen");
      if (selOrigen) selOrigen.value = cercana.id;
      seleccionarEstacion(cercana.id, false);
    }
    if (centrar) recentrarEn(lon, lat);
    msg.textContent = "Usted está aquí. La estación más cercana es " + cercana.nombre +
      " (aprox. " + formatearDistancia(mejorD) + ")" +
      (cercana.rutas.length ? ", con rutas " + cercana.rutas.slice(0, 6).join(", ") + (cercana.rutas.length > 6 ? "…" : "") + "." : ".");
  }

  /* GPS continuo con watchPosition: el marcador y la estacion cercana se actualizan al moverte.
     Solo vive en el dispositivo; al volver a tocar el boton se detiene el seguimiento. */
  function ubicarPersona() {
    var msg = $("ubicacion-msg");
    var textoBtn = $("btn-ubicacion-texto");
    if (watchId !== null && navigator.geolocation && navigator.geolocation.clearWatch) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      if (textoBtn) textoBtn.textContent = "Mi ubicación";
      msg.textContent = "Seguimiento detenido. Tu posición no se guardó ni se envió a ningún servidor.";
      return;
    }
    if (!navigator.geolocation) {
      msg.textContent = "Este navegador no puede ubicarte. Elige tu estación en el mapa o en la lista.";
      return;
    }
    msg.textContent = "Buscando tu ubicación… se actualiza mientras te mueves. Tu posición nunca sale de tu dispositivo.";
    var primero = true;
    function alPos(pos) {
      mostrarPosicion(pos, primero);
      primero = false;
    }
    function alError(err) {
      msg.textContent = err.code === 1
        ? "Permiso de ubicación denegado. Puedes elegir tu estación en el mapa o en la lista; tu posición nunca sale de tu dispositivo."
        : "No pudimos obtener tu ubicación. Elige tu estación en el mapa o en la lista.";
      if (watchId !== null && navigator.geolocation.clearWatch) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
        if (textoBtn) textoBtn.textContent = "Mi ubicación";
      }
    }
    var opciones = { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 };
    if (navigator.geolocation.watchPosition) {
      watchId = navigator.geolocation.watchPosition(alPos, alError, opciones);
      if (textoBtn) textoBtn.textContent = "Detener seguimiento";
    } else {
      navigator.geolocation.getCurrentPosition(alPos, alError, opciones);
    }
  }

  function poblarListas() {
    var nombres = datos.estaciones.slice().sort(function (a, b) {
      return a.nombre.localeCompare(b.nombre, "es");
    });
    ["ruta-origen", "ruta-destino"].forEach(function (sid, idx) {
      var sel = $(sid);
      var vacia = el("option", null, idx === 0 ? "Estación de origen" : "Estación de destino");
      vacia.value = "";
      sel.appendChild(vacia);
      nombres.forEach(function (e) {
        var op = el("option", null, e.nombre + " (" + e.troncal + ")");
        op.value = e.id;
        sel.appendChild(op);
      });
    });

    var cont = $("estaciones-lista");
    var porTroncal = {};
    nombres.forEach(function (e) {
      (porTroncal[e.troncal] = porTroncal[e.troncal] || []).push(e);
    });
    Object.keys(porTroncal).sort(function (a, b) { return a.localeCompare(b, "es"); }).forEach(function (troncal) {
      var det = el("details", "estaciones-troncal");
      det.appendChild(el("summary", null, "Troncal " + troncal + " (" + porTroncal[troncal].length + " estaciones)"));
      var fila = el("div", "categorias");
      porTroncal[troncal].forEach(function (e) {
        var b = el("button", null, e.nombre);
        b.type = "button";
        b.addEventListener("click", function () { seleccionarEstacion(e.id, true); });
        fila.appendChild(b);
      });
      det.appendChild(fila);
      cont.appendChild(det);
    });

    var chips = $("rutas-chips");
    datos.rutas.slice().sort(function (a, b) { return a.codigo.localeCompare(b.codigo); }).forEach(function (r) {
      var b = el("button", "ruta-chip", r.codigo);
      b.type = "button";
      b.setAttribute("data-codigo", r.codigo);
      b.setAttribute("aria-pressed", "false");
      b.title = r.origen + " → " + r.destino;
      b.addEventListener("click", function () { resaltarRuta(r.codigo, false); });
      chips.appendChild(b);
    });
  }

  function dibujarMapa() {
    var svg = $("mapa-tm");
    var lats = datos.estaciones.map(function (e) { return e.lat; });
    var lons = datos.estaciones.map(function (e) { return e.lon; });
    var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
    var minLon = Math.min.apply(null, lons), maxLon = Math.max.apply(null, lons);
    var padX = (maxLon - minLon) * 0.03, padY = (maxLat - minLat) * 0.03;
    proy = {
      minLon: minLon - padX, minLat: minLat - padY,
      rangoLon: (maxLon - minLon) + padX * 2,
      rangoLat: (maxLat - minLat) + padY * 2,
      alto: 900
    };
    proy.alto = Math.round(1000 * (proy.rangoLat / proy.rangoLon) * Math.cos((minLat + maxLat) / 2 * Math.PI / 180));
    proy.alto = Math.max(640, Math.min(proy.alto, 1250));
    proy.maxLat = minLat - padY + proy.rangoLat;
    vista = { x: 0, y: 0, w: 1000, h: proy.alto };

    var capaRutas = $("capa-rutas");
    var capaEst = $("capa-estaciones");
    var capaEtiquetas = $("capa-etiquetas");
    datos.rutas.forEach(function (ruta) {
      var pts = ruta.estaciones
        .map(function (id) { return porId[id]; })
        .filter(Boolean)
        .map(function (e) { var p = proyectar(e.lon, e.lat); return p[0].toFixed(1) + "," + p[1].toFixed(1); })
        .join(" ");
      if (!pts) return;
      var linea = svgEl("polyline", {
        points: pts, fill: "none", stroke: ruta.color, "stroke-width": "3",
        opacity: "0.5", "stroke-linejoin": "round", "stroke-linecap": "round", "class": "trazado-ruta"
      });
      linea.setAttribute("data-codigo", ruta.codigo);
      capaRutas.appendChild(linea);
    });
    datos.estaciones.forEach(function (e) {
      var p = proyectar(e.lon, e.lat);
      var c = svgEl("circle", {
        cx: p[0], cy: p[1], r: "7", fill: "#ffffff", stroke: "#23455e", "stroke-width": "2.5",
        "class": "estacion"
      });
      c.setAttribute("data-id", e.id);
      /* Area tactil transparente y grande: el punto de 7 unidades es imposible de tocar
         en un celular. Lleva el foco, el rol de boton y la etiqueta accesible completa. */
      var toque = svgEl("circle", {
        cx: p[0], cy: p[1], r: "18", fill: "transparent", "class": "estacion-toque",
        tabindex: "0", role: "button"
      });
      toque.setAttribute("data-id", e.id);
      toque.setAttribute("aria-label", "Estación " + e.nombre + ", troncal " + e.troncal + ", rutas " + (e.rutas.join(", ") || "sin ruta asociada en la fuente"));
      toque.addEventListener("click", function () {
        if (!arrastre || !arrastre.movido) seleccionarEstacion(e.id, false);
      });
      toque.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); seleccionarEstacion(e.id, false); }
      });
      capaEst.appendChild(c);
      capaEst.appendChild(toque);
      rutasCirc[e.id] = c;
      /* Etiqueta para todas las estaciones: completa en los portales, abreviada en el resto. */
      var esPortal = /^portal/i.test(e.nombre);
      var ancla = p[0] > 760 ? "end" : (p[0] < 240 ? "start" : "middle");
      var t = svgEl("text", {
        x: p[0], y: p[1] - 13, "text-anchor": ancla,
        "class": "mapa-etiqueta" + (esPortal ? " etiqueta-portal" : "")
      });
      t.setAttribute("data-id", e.id);
      t.setAttribute("data-x", p[0]);
      t.setAttribute("data-y", p[1]);
      t.textContent = esPortal ? e.nombre.replace(/^Portal\s*/i, "") : abreviar(e.nombre);
      capaEtiquetas.appendChild(t);
    });
    actualizarEtiquetas();
    aplicarVista();
  }

  function init() {
    var svg = $("mapa-tm");
    if (!svg) return;
    var status = $("rutas-estado");
    fetch("data/transmilenio.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (doc) {
        datos = doc;
        datos.estaciones.forEach(function (e) { porId[e.id] = e; });
        datos.rutas.forEach(function (r) { porCodigo[r.codigo] = r; });
        status.textContent = datos.totalEstaciones + " estaciones y " + datos.totalRutas +
          " rutas troncales operativas. Fuente: servicios GIS oficiales de TransMilenio (Datos Abiertos Bogotá), verificados el " + datos.generado + ".";
        dibujarMapa();
        poblarListas();
        $("btn-ubicacion").addEventListener("click", ubicarPersona);
        $("btn-ver-cercana").addEventListener("click", function () {
          if (cercanaId) seleccionarEstacion(cercanaId, true);
        });
        $("btn-zoom-mas").addEventListener("click", function () { zoom(0.75); });
        $("btn-zoom-menos").addEventListener("click", function () { zoom(1.35); });
        $("btn-zoom-reset").addEventListener("click", function () {
          vista = { x: 0, y: 0, w: 1000, h: proy.alto };
          aplicarVista();
        });
        /* Interruptor de nombres: ver todas las abreviaturas sin acercar (solo en esta pestaña). */
        var btnNombres = $("btn-nombres");
        if (btnNombres) {
          btnNombres.addEventListener("click", function () {
            nombresTodos = !nombresTodos;
            btnNombres.setAttribute("aria-pressed", nombresTodos ? "true" : "false");
            btnNombres.textContent = nombresTodos ? "Nombres: sí" : "Nombres: no";
            actualizarEtiquetas();
          });
        }
        $("btn-calcular-ruta").addEventListener("click", function () {
          buscarRuta($("ruta-origen").value, $("ruta-destino").value);
        });
        $("buscar-estacion").addEventListener("input", function (ev) {
          var q = normalizar(ev.target.value);
          if (!q) return;
          var match = datos.estaciones.filter(function (e) { return normalizar(e.nombre).indexOf(q) !== -1; })[0];
          if (match) seleccionarEstacion(match.id, true);
        });
        /* Pan con arrastre (tambien tactil) */
        svg.addEventListener("pointerdown", function (ev) {
          arrastre = { x: ev.clientX, y: ev.clientY, vx: vista.x, vy: vista.y, movido: false };
          svg.setPointerCapture(ev.pointerId);
        });
        svg.addEventListener("pointermove", function (ev) {
          if (!arrastre) return;
          var rect = svg.getBoundingClientRect();
          var escala = vista.w / rect.width;
          var dx = (ev.clientX - arrastre.x) * escala;
          var dy = (ev.clientY - arrastre.y) * escala;
          if (Math.abs(ev.clientX - arrastre.x) + Math.abs(ev.clientY - arrastre.y) > 6) arrastre.movido = true;
          vista.x = arrastre.vx - dx;
          vista.y = arrastre.vy - dy;
          limitarVista();
          aplicarVista();
        });
        function finArrastre() {
          setTimeout(function () { arrastre = null; }, 350);
        }
        svg.addEventListener("pointerup", finArrastre);
        svg.addEventListener("pointercancel", finArrastre);
      })
      .catch(function () {
        status.textContent = "No pudimos cargar el mapa de rutas (¿sin conexión en la primera visita?). " +
          "Consulta el mapa oficial en transmilenio.gov.co y vuelve a abrir esta página con conexión.";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
