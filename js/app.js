/* Bogota en una webapp: lista buscable, detalle por tramite, checklist y recordatorio de sesion.
   Regla de la webapp publica: CERO persistencia individual. El checklist, el recordatorio y los
   borradores de resena viven solo en memoria de esta pestana (js/almacen-sesion.js): al recargar
   o cerrar se pierden. Nada sale del navegador y ningun dato identifica a nadie. */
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

  function claveCheck(id) { return "sesion:checklist:" + id; }
  function claveRec(id) { return "sesion:recordatorio:" + id; }

  /* Almacen de sesion (memoria de la pestana): sin localStorage, sin indexedDB, sin cookies. */
  function leerChecks(id) {
    var arr = AlmacenSesion.leer(claveCheck(id), []);
    return Array.isArray(arr) ? arr : [];
  }
  function guardarChecks(id, arr) {
    AlmacenSesion.guardar(claveCheck(id), arr);
  }
  function leerRec(id, defecto) { return AlmacenSesion.leer(claveRec(id), defecto); }
  function guardarRec(id, valor) { AlmacenSesion.guardar(claveRec(id), valor); }
  function borrarRec(id) { AlmacenSesion.borrar(claveRec(id)); }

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
      art.appendChild(el("p", "ayuda", "Marca lo que ya tienes listo. Tus marcas valen solo mientras esta pestaña esté abierta: al recargar o cerrar se pierden, sin guardarse en ningún almacenamiento."));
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

    /* Recordatorio de sesion */
    var h4 = el("h3", null, "Recordatorio para ti (solo en esta pestaña)");
    art.appendChild(h4);
    var fila = el("div", "recordatorio");
    var wrap = el("div");
    var lab = el("label", null, "Fecha en que quieres hacer este trámite");
    var fecha = document.createElement("input");
    fecha.type = "date";
    fecha.id = "recordatorio-fecha";
    try { fecha.value = leerRec(ficha.id, "") || ""; } catch (e) {}
    lab.htmlFor = fecha.id;
    wrap.appendChild(lab);
    wrap.appendChild(fecha);
    var btn = el("button", null, "Guardar recordatorio");
    btn.type = "button";
    var btnAviso = el("button", "secundario-btn", "Activar aviso en este navegador");
    btnAviso.type = "button";
    fila.appendChild(wrap);
    fila.appendChild(btn);
    fila.appendChild(btnAviso);
    var msg = el("p", "ayuda", "Sin servidor de push: el aviso solo puede mostrarse con este navegador activo. El recordatorio vive solo mientras esta pestaña esté abierta.");
    if (fecha.value) msg.textContent = "Guardado: " + fecha.value + ". Lo verás si vuelves a esta ficha en esta misma pestaña. " + msg.textContent;
    btn.addEventListener("click", function () {
      if (fecha.value) guardarRec(ficha.id, fecha.value);
      else borrarRec(ficha.id);
      msg.textContent = fecha.value
        ? "Guardado: " + fecha.value + ". Este recordatorio vive solo en esta pestaña abierta; al recargar o cerrar se pierde. No enviamos correos ni mensajes."
        : "Recordatorio borrado.";
    });
    /* Mismo aviso local que en becas: Notification API con permiso, sin push ni servidor. */
    btnAviso.addEventListener("click", function () {
      if (!("Notification" in window)) {
        msg.textContent = "Este navegador no soporta notificaciones. Tu recordatorio sigue guardado en la fecha que elegiste.";
        return;
      }
      var manejarPermiso = function (permiso) {
        guardarRec(ficha.id + ":aviso", { fecha: fecha.value || null, permiso: permiso });
        if (permiso !== "granted") {
          msg.textContent = "Permiso de notificación: " + permiso + ". El recordatorio queda guardado; sin permiso no hay aviso.";
          return;
        }
        var objetivo = fecha.value ? new Date(fecha.value + "T09:00:00") : null;
        var ms = objetivo ? objetivo.getTime() - Date.now() : -1;
        if (ms > 0 && ms < 2147483647) {
          setTimeout(function () {
            new window.Notification("Recordatorio: " + ficha.title, {
              body: "Entra al portal oficial de esta entidad y confirma requisitos y fechas en la fuente."
            });
          }, ms);
          msg.textContent = "Aviso activado para el " + fecha.value + ". Ojo: sin servidor de push, solo suena si este navegador sigue abierto.";
        } else {
          msg.textContent = "Aviso activado, pero la fecha elegida ya pasó o no elegiste ninguna: pon una fecha futura, guárdala y vuelve a activarlo.";
        }
      };
      if (window.Notification.requestPermission.length > 0) {
        window.Notification.requestPermission(manejarPermiso);
      } else {
        window.Notification.requestPermission().then(manejarPermiso);
      }
    });
    art.appendChild(fila);
    art.appendChild(msg);

    /* Reseña de sesion por entidad: mismo patrón honesto del área estudiantil, para todas las áreas.
       El borrador vive solo en esta pestaña abierta, nunca se publica ni se envía a un servidor. */
    var CLAVE_RESENAS = "sesion:resenas-borradores";
    function leerResenas() {
      var arr = AlmacenSesion.leer(CLAVE_RESENAS, []);
      return Array.isArray(arr) ? arr : [];
    }
    function guardarResenas(arr) {
      AlmacenSesion.guardar(CLAVE_RESENAS, arr);
    }
    var h5 = el("h3", null, "Tu experiencia con esta entidad (solo en esta pestaña)");
    art.appendChild(h5);
    art.appendChild(el("p", "ayuda",
      "Tu reseña vale SOLO mientras esta pestaña esté abierta, como borrador pendiente de moderación humana: al recargar o cerrar se pierde. No se publica ni se envía a ningún servidor; puedes exportarla en JSON para revisión humana."));
    var formR = document.createElement("form");
    var labS = el("label", null, "Seudónimo (sin datos personales reales)");
    var inpS = document.createElement("input");
    inpS.type = "text"; inpS.id = "resena-ficha-seudonimo"; inpS.maxLength = 40; inpS.autocomplete = "off";
    labS.htmlFor = inpS.id;
    var labT = el("label", null, "Tu reseña");
    var txtT = document.createElement("textarea");
    txtT.id = "resena-ficha-texto"; txtT.rows = 4; txtT.maxLength = 500;
    labT.htmlFor = txtT.id;
    var btnR = el("button", null, "Guardar borrador local");
    btnR.type = "submit";
    var pBtnR = el("p"); pBtnR.appendChild(btnR);
    var msgR = el("p", "ayuda", "");
    msgR.setAttribute("aria-live", "polite");
    var listaR = el("ul", "cards compactas");
    var btnExportR = el("button", "secundario-btn", "Exportar mis borradores (JSON)");
    btnExportR.type = "button";
    function pintarResenasFicha() {
      listaR.innerHTML = "";
      leerResenas()
        .filter(function (b) { return b.institucionId === ficha.id; })
        .forEach(function (b) {
          var li = el("li", "card");
          var h = el("h3", null, b.seudonimo);
          li.appendChild(h);
          li.appendChild(el("p", null, b.texto));
          li.appendChild(el("span", "badge pendiente", "Borrador local · no publicado · pendiente de moderación"));
          var btnBorrar = el("button", "secundario-btn", "Borrar este borrador");
          btnBorrar.type = "button";
          btnBorrar.addEventListener("click", function () {
            var arr = leerResenas();
            var pos = arr.indexOf(arr.filter(function (x) { return x.institucionId === ficha.id && x.texto === b.texto && x.creadaEn === b.creadaEn; })[0]);
            if (pos !== -1) arr.splice(pos, 1);
            guardarResenas(arr);
            pintarResenasFicha();
          });
          li.appendChild(btnBorrar);
          listaR.appendChild(li);
        });
    }
    formR.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!window.ResenasCore) {
        msgR.textContent = "El módulo de reseñas no cargó. Tu texto no se guardó en ningún lado.";
        return;
      }
      try {
        var borrador = window.ResenasCore.crearBorrador(
          { seudonimo: inpS.value, institucionId: ficha.id, texto: txtT.value },
          new Date().toISOString().slice(0, 10)
        );
        var arr = leerResenas();
        arr.push(borrador);
        guardarResenas(arr);
        txtT.value = "";
        msgR.textContent = "Guardada SOLO en esta pestaña abierta como borrador pendiente de moderación humana: al recargar o cerrar se pierde. No se publicó ni se envió a ningún servidor.";
        pintarResenasFicha();
      } catch (err) {
        msgR.textContent = err.message;
      }
    });
    btnExportR.addEventListener("click", function () {
      if (!window.ResenasCore) return;
      var json = window.ResenasCore.exportarBorradores(leerResenas(), new Date().toISOString().slice(0, 10));
      var blob = new Blob([json], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = el("a");
      a.href = url;
      a.download = "resenas-bogota-webapp-borradores.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
    formR.appendChild(labS); formR.appendChild(inpS);
    formR.appendChild(labT); formR.appendChild(txtT);
    formR.appendChild(pBtnR);
    art.appendChild(formR);
    art.appendChild(msgR);
    pintarResenasFicha();
    art.appendChild(listaR);
    var pExp = el("p"); pExp.appendChild(btnExportR);
    art.appendChild(pExp);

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
      /* Acumula grupos (estudiantes + servicios): aplicarExtra deduplica por id. */
      estado.extra = (estado.extra || []).concat(e.detail || []);
      aplicarExtra();
    });

    fetch("data/tramites.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (doc) {
        estado.fichas = doc.fichas || [];
        window.__tramitesFichas = estado.fichas;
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
