/* Bogota en una webapp: lista buscable, detalle por tramite, checklist local y recordatorio local.
   Ningun dato sale del navegador: solo se guarda en localStorage (tu celular). */
(function () {
  "use strict";

  var estado = { fichas: [], categoria: "Todas", texto: "", extra: null };

  /* El area estudiantil (js/estudiantes.js) aporta sus fichas al mismo buscador unico. */
  function aplicarExtra() {
    if (!estado.extra || !estado.fichas.length) return;
    var ids = {};
    estado.fichas.forEach(function (f) { ids[f.id] = true; });
    estado.extra.forEach(function (f) {
      if (!ids[f.id]) estado.fichas.push(f);
    });
    pintarCategorias();
    pintar();
    ruta();
  }
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function claveCheck(id) { return "bogota-webapp:checklist:" + id; }
  function claveRec(id) { return "bogota-webapp:recordatorio:" + id; }

  function leerChecks(id) {
    try { return JSON.parse(localStorage.getItem(claveCheck(id)) || "[]"); }
    catch (e) { return []; }
  }
  function guardarChecks(id, arr) {
    try { localStorage.setItem(claveCheck(id), JSON.stringify(arr)); } catch (e) { /* sin espacio: se ignora */ }
  }

  function badge(ficha) {
    return ficha.checklistVerified
      ? el("span", "badge verificado", "Requisitos verificados en la fuente")
      : el("span", "badge pendiente", "Requisitos: verificar en la fuente oficial");
  }

  function tarjeta(ficha) {
    var tieneIconos = typeof window !== "undefined" && window.IconosBogota;
    var li = el("li", "card" + (tieneIconos ? " " + IconosBogota.claseCategoria(ficha.category) : ""));
    var h = el("h3");
    var a = el("a");
    a.href = "#/tramite/" + encodeURIComponent(ficha.id);
    a.textContent = ficha.title;
    h.appendChild(a);
    var head = el("div", "card-head");
    if (tieneIconos) head.appendChild(IconosBogota.chip(ficha.category));
    head.appendChild(h);
    li.appendChild(head);
    li.appendChild(el("p", "entidad", ficha.entity));
    li.appendChild(badge(ficha));
    li.appendChild(el("p", "resumen", ficha.summary));
    li.appendChild(el("p", "meta",
      ficha.category + " · Verificado el " + ficha.verifiedDate + " · " + ficha.channel));
    return li;
  }

  function pintar() {
    var resultados = BuscarBogota.buscar(estado.fichas, estado.texto, estado.categoria);
    var ul = $("resultados");
    ul.innerHTML = "";
    resultados.forEach(function (f) { ul.appendChild(tarjeta(f)); });
    var c = $("contador");
    if (!estado.fichas.length) {
      c.textContent = "Cargando fichas…";
    } else if (!resultados.length) {
      c.textContent = "Nada coincide con «" + estado.texto + "». Prueba con otra palabra (ej.: sisben, cupo, comparendo, tullave, rit) o entra directo al Portal Bogotá.";
    } else {
      c.textContent = resultados.length + (resultados.length === 1 ? " ficha encontrada" : " fichas encontradas") +
        (estado.categoria !== "Todas" ? " en " + estado.categoria : "") + ". Toca el título para ver el paso a paso.";
    }
  }

  function pintarCategorias() {
    var cats = ["Todas"];
    estado.fichas.forEach(function (f) {
      if (cats.indexOf(f.category) === -1) cats.push(f.category);
    });
    var div = $("categorias");
    div.innerHTML = "";
    cats.forEach(function (cat) {
      var b = el("button", null, cat);
      b.type = "button";
      b.setAttribute("aria-pressed", estado.categoria === cat ? "true" : "false");
      b.addEventListener("click", function () {
        estado.categoria = cat;
        pintarCategorias();
        pintar();
      });
      div.appendChild(b);
    });
  }

  function mostrarLista() {
    $("vista-lista").hidden = false;
    $("vista-detalle").hidden = true;
    document.title = "Bogotá en una webapp — Tus trámites de Bogotá en un solo lugar";
  }

  function mostrarDetalle(ficha) {
    var art = $("detalle");
    art.innerHTML = "";
    var tieneIconos = typeof window !== "undefined" && window.IconosBogota;
    art.className = tieneIconos ? IconosBogota.claseCategoria(ficha.category) : "";

    var bloqueTitulo = el("div");
    bloqueTitulo.appendChild(el("p", "entidad", ficha.entity));
    bloqueTitulo.appendChild(el("h2", null, ficha.title));
    if (tieneIconos) {
      var head = el("div", "detalle-head");
      head.appendChild(IconosBogota.chip(ficha.category));
      head.appendChild(bloqueTitulo);
      art.appendChild(head);
    } else {
      art.appendChild(bloqueTitulo);
    }
    art.appendChild(badge(ficha));
    art.appendChild(el("p", null, ficha.summary));
    art.appendChild(el("p", "meta-detalle",
      "Tema: " + ficha.category + " · Verificado el " + ficha.verifiedDate +
      " · Canal: " + ficha.channel));

    var h3 = el("h3", null, "Requisitos / pasos a preparar");
    art.appendChild(h3);

    if (ficha.checklistVerified && ficha.checklist && ficha.checklist.length) {
      var hechos = leerChecks(ficha.id);
      var ul = el("ul", "checklist");
      ficha.checklist.forEach(function (item, i) {
        var li = el("li");
        var cb = document.createElement("input");
        cb.type = "checkbox";
        cb.id = "check-" + ficha.id + "-" + i;
        cb.checked = hechos.indexOf(i) !== -1;
        if (cb.checked) li.className = "hecho";
        cb.addEventListener("change", function () {
          var arr = leerChecks(ficha.id);
          var pos = arr.indexOf(i);
          if (cb.checked && pos === -1) arr.push(i);
          if (!cb.checked && pos !== -1) arr.splice(pos, 1);
          guardarChecks(ficha.id, arr);
          li.className = cb.checked ? "hecho" : "";
        });
        var label = el("label", null, item);
        label.htmlFor = cb.id;
        label.style.display = "contents";
        li.appendChild(cb);
        var span = el("span", null, item);
        label.innerHTML = "";
        label.appendChild(span);
        li.appendChild(label);
        ul.appendChild(li);
      });
      art.appendChild(ul);
      art.appendChild(el("p", "ayuda", "Marca lo que ya tienes listo. Tus marcas se guardan solo en este navegador, en tu celular."));
    } else {
      var caja = el("div", "caja");
      caja.appendChild(el("p", null,
        "Todavía no fijamos una lista de requisitos para esta ficha, porque no pudimos verificarla línea por línea en la fuente. " +
        "No inventamos la lista: entra al enlace oficial siguiente y confirma allí documentos, sedes y horarios el día de tu trámite."));
      art.appendChild(caja);
    }

    if (ficha.nextStep) {
      var caja2 = el("div", "caja");
      var p = el("p");
      p.appendChild(el("strong", null, "Siguiente paso: "));
      p.appendChild(document.createTextNode(ficha.nextStep));
      caja2.appendChild(p);
      art.appendChild(caja2);
    }

    var a = el("a", "btn-oficial", "Ir al portal oficial de esta entidad ↗");
    a.href = ficha.url;
    a.target = "_blank";
    a.rel = "noopener";
    art.appendChild(a);
    art.appendChild(el("p", "ayuda", "Se abre el sitio oficial verificado (" + ficha.url.replace("https://", "").split("/")[0] + "). Ahí sí inicias sesión o radicás, solo en ese portal."));

    /* Recordatorio local */
    var h4 = el("h3", null, "Recordatorio para ti (solo en este celular)");
    art.appendChild(h4);
    var fila = el("div", "recordatorio");
    var wrap = el("div");
    var lab = el("label", null, "Fecha en que quieres hacer este trámite");
    var fecha = document.createElement("input");
    fecha.type = "date";
    fecha.id = "recordatorio-fecha";
    try { fecha.value = localStorage.getItem(claveRec(ficha.id)) || ""; } catch (e) {}
    lab.htmlFor = fecha.id;
    wrap.appendChild(lab);
    wrap.appendChild(fecha);
    var btn = el("button", null, "Guardar recordatorio");
    btn.type = "button";
    fila.appendChild(wrap);
    fila.appendChild(btn);
    var msg = el("p", "ayuda", "");
    if (fecha.value) msg.textContent = "Guardado: " + fecha.value + ". Lo verás cuando vuelvas a esta ficha en este navegador.";
    btn.addEventListener("click", function () {
      try {
        if (fecha.value) localStorage.setItem(claveRec(ficha.id), fecha.value);
        else localStorage.removeItem(claveRec(ficha.id));
      } catch (e) { /* se ignora */ }
      msg.textContent = fecha.value
        ? "Guardado: " + fecha.value + ". Este recordatorio vive solo en tu navegador; no enviamos correos ni mensajes."
        : "Recordatorio borrado.";
    });
    art.appendChild(fila);
    art.appendChild(msg);

    if (ficha.verificationNote) {
      var nota = el("small", "nota", "Nota de verificación: " + ficha.verificationNote);
      art.appendChild(nota);
    }

    $("vista-lista").hidden = true;
    $("vista-detalle").hidden = false;
    document.title = ficha.title + " — Bogotá en una webapp";
    window.scrollTo(0, 0);
    $("btn-volver").focus();
  }

  function ruta() {
    var m = /^#\/tramite\/(.+)$/.exec(location.hash || "");
    if (m) {
      var id = decodeURIComponent(m[1]);
      var ficha = null;
      estado.fichas.forEach(function (f) { if (f.id === id) ficha = f; });
      if (ficha) { mostrarDetalle(ficha); return; }
    }
    mostrarLista();
  }

  function init() {
    $("form-buscar").addEventListener("submit", function (e) { e.preventDefault(); pintar(); });
    $("q").addEventListener("input", function (e) {
      estado.texto = e.target.value;
      pintar();
    });
    $("btn-volver").addEventListener("click", function () {
      location.hash = "#/";
      mostrarLista();
    });
    window.addEventListener("hashchange", ruta);
    window.addEventListener("estudiantes-cargados", function (e) {
      estado.extra = e.detail || null;
      aplicarExtra();
    });

    fetch("data/tramites.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (doc) {
        estado.fichas = doc.fichas || [];
        if (!estado.extra && window.__estudiantesFichas) estado.extra = window.__estudiantesFichas;
        aplicarExtra();
        pintarCategorias();
        pintar();
        ruta();
      })
      .catch(function () {
        $("contador").textContent =
          "No pudimos cargar las fichas (¿sin conexión en la primera visita?). " +
          "Entra directo al Portal Bogotá: https://bogota.gov.co/servicios";
      });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () { /* sin PWA si el navegador no puede */ });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
