/* Area estudiantil: directorio + comparador, programas, becas con recordatorio de sesion,
   calendario, espacios, empleo, FAQ y resenas SOLO de esta pestaña (borradores, nunca publicadas).
   Los datos vienen de data/estudiantes.json (fuentes oficiales verificadas, sin numeros inventados).
   Regla de la webapp publica: CERO persistencia individual. Marcas, recordatorios y borradores
   viven en memoria de la pestana (js/almacen-sesion.js): al recargar o cerrar se pierden. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function hoyISO() { return new Date().toISOString().slice(0, 10); }
  /* Almacen de sesion: misma API que antes, pero en memoria de la pestana (sin almacenamiento). */
  function leerLocal(clave, defecto) {
    return AlmacenSesion.leer(clave, defecto);
  }
  function guardarLocal(clave, valor) {
    AlmacenSesion.guardar(clave, valor);
  }

  var seleccionComparador = [];
  var docEstudiantes = null;

  function campoTexto(entrada, campo) {
    var v = EstudiantesCore.valorCampo(entrada, campo);
    var span = el("span", v === EstudiantesCore.SIN_DATO ? "sin-dato" : null, v);
    return span;
  }

  function enlaceOficial(url, texto) {
    var a = el("a", "btn-oficial", texto || "Ir a la fuente oficial ↗");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    return a;
  }

  /* Icono decorativo por categoria (sprite propio): solo clases/visual, sin tocar datos ni logica. */
  function anteponerIcono(li, clave) {
    if (typeof window === "undefined" || !window.IconosBogota) return;
    li.className += " " + IconosBogota.claseCategoria(clave);
    li.insertBefore(IconosBogota.chip(clave), li.firstChild);
  }

  function notaVerificacion(entrada) {
    if (!entrada.verificationNote) return null;
    return el("small", "nota", "Nota de verificación: " + entrada.verificationNote);
  }

  /* Regla T4E: la fecha de verificacion siempre visible para la persona usuaria. */
  function lineaVerificado(entrada) {
    return el("p", "meta-detalle", "Verificado el " + (entrada.verifiedDate || "") + " en la fuente oficial.");
  }

  /* En tarjetas solo se muestran los campos que SI constan en la fuente:
     lo que no aparece no se dibuja (nada de filas vacias repetidas).
     El comparador si conserva el "Sin dato" porque su funcion es contrastar. */
  function listaDatos(entrada, campos) {
    var dl = el("dl", "ficha-datos");
    var visibles = 0;
    campos.forEach(function (par) {
      if (EstudiantesCore.esSinDato(entrada, par[1])) return;
      visibles++;
      var fila = el("div", "dato-fila");
      fila.appendChild(el("dt", null, par[0]));
      var dd = el("dd");
      dd.appendChild(campoTexto(entrada, par[1]));
      fila.appendChild(dd);
      dl.appendChild(fila);
    });
    if (!visibles) return dl; /* vacia: el llamador la anexa sin efecto visible, pero sin filas */
    return dl;
  }

  /* Checklist marcable que vive solo en esta pestaña (mismo patron que el detalle de tramites). */
  function renderChecklist(contenedor, id, items, verificado) {
    if (!items || !items.length) {
      contenedor.appendChild(el("p", "ayuda",
        "Sin lista fijada: verifica requisitos directamente en la fuente oficial enlazada."));
      return;
    }
    var clave = "bogota-webapp:checklist:" + id;
    var hechos = leerLocal(clave, []);
    var ul = el("ul", "checklist");
    items.forEach(function (item, i) {
      var texto = typeof item === "string" ? item : item.texto;
      var li = el("li");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = "check-" + id + "-" + i;
      cb.checked = hechos.indexOf(i) !== -1;
      if (cb.checked) li.className = "hecho";
      cb.addEventListener("change", function () {
        var arr = leerLocal(clave, []);
        var pos = arr.indexOf(i);
        if (cb.checked && pos === -1) arr.push(i);
        if (!cb.checked && pos !== -1) arr.splice(pos, 1);
        guardarLocal(clave, arr);
        li.className = cb.checked ? "hecho" : "";
      });
      var label = el("label", null);
      label.htmlFor = cb.id;
      label.appendChild(el("span", null, texto));
      li.appendChild(cb);
      li.appendChild(label);
      ul.appendChild(li);
    });
    contenedor.appendChild(ul);
    contenedor.appendChild(el("p", "ayuda", verificado
      ? "Requisitos verificados en la fuente el " + FECHA_VERIF + ". Tus marcas valen solo mientras esta pestaña esté abierta."
      : "Pasos generales de orientación, no requisitos fijados: manda la convocatoria oficial enlazada."));
  }
  var FECHA_VERIF = "2026-12-12";

  /* ---------------- Directorio + comparador ---------------- */
  function poblarFiltros(instituciones) {
    var pares = [["f-tipo", "tipo"], ["f-modalidad", "modalidad"], ["f-localidad", "localidad"], ["f-jornada", "jornada"]];
    pares.forEach(function (par) {
      var select = $(par[0]);
      if (!select) return;
      var vistos = [];
      instituciones.forEach(function (inst) {
        var v = EstudiantesCore.valorCampo(inst, par[1]);
        if (v !== EstudiantesCore.SIN_DATO && vistos.indexOf(v) === -1) vistos.push(v);
      });
      vistos.sort(function (a, b) { return a.localeCompare(b, "es"); });
      vistos.forEach(function (v) {
        var op = el("option", null, v);
        op.value = v;
        select.appendChild(op);
      });
    });
  }

  function filtradas(instituciones) {
    var filtros = [["f-tipo", "tipo"], ["f-modalidad", "modalidad"], ["f-localidad", "localidad"], ["f-jornada", "jornada"]];
    return instituciones.filter(function (inst) {
      return filtros.every(function (par) {
        var select = $(par[0]);
        var elegido = select ? select.value : "Todas";
        return !elegido || elegido === "Todas" || EstudiantesCore.valorCampo(inst, par[1]) === elegido;
      });
    });
  }

  function renderDirectorio() {
    var ul = $("directorio");
    if (!ul || !docEstudiantes) return;
    ul.innerHTML = "";
    var lista = filtradas(docEstudiantes.instituciones);
    $("directorio-contador").textContent = lista.length + " institución(es). Marca 2 a 4 para compararlas; lo que no conste en la fuente se mostrará «" + EstudiantesCore.SIN_DATO + "», nunca estimado.";
    lista.forEach(function (inst) {
      var li = el("li", "card");
      anteponerIcono(li, inst.tipo + " " + inst.nombre);
      li.appendChild(el("h3", null, inst.nombre));
      li.appendChild(el("p", "entidad", inst.tipo));
      li.appendChild(el("p", null, inst.resumen));
      li.appendChild(lineaVerificado(inst));
      li.appendChild(listaDatos(inst, [
        ["Modalidad", "modalidad"], ["Jornada", "jornada"], ["Localidad", "localidad"],
        ["Duración", "duracion"], ["Costo publicado", "costoPublicado"],
        ["Valor de inscripción", "valorInscripcion"], ["Enfoque / convenios", "enfoque"]
      ]));
      var nota = notaVerificacion(inst);
      if (nota) li.appendChild(nota);
      var lab = el("label", "comparar-label");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = seleccionComparador.indexOf(inst.id) !== -1;
      cb.addEventListener("change", function () {
        var pos = seleccionComparador.indexOf(inst.id);
        if (cb.checked) {
          if (seleccionComparador.length >= 4) {
            cb.checked = false;
            $("comparador-aviso").textContent = "Máximo 4 instituciones a la vez. Desmarca una para elegir otra.";
            return;
          }
          seleccionComparador.push(inst.id);
        } else if (pos !== -1) {
          seleccionComparador.splice(pos, 1);
        }
        renderComparador();
      });
      lab.appendChild(cb);
      lab.appendChild(el("span", null, "Comparar esta institución"));
      li.appendChild(lab);
      li.appendChild(enlaceOficial(inst.url, "Ir al portal oficial ↗"));
      ul.appendChild(li);
    });
    if (!lista.length) {
      ul.appendChild(el("li", "card", "Ninguna institución coincide con esos filtros. Vuelve a «Todas» en cada filtro."));
    }
  }

  function renderComparador() {
    var cont = $("comparador");
    if (!cont || !docEstudiantes) return;
    cont.innerHTML = "";
    var r = EstudiantesCore.comparar(docEstudiantes.instituciones, seleccionComparador);
    if (r.error) {
      cont.appendChild(el("p", "ayuda", r.error + " Llevas " + seleccionComparador.length + " seleccionada(s)."));
      return;
    }
    var wrap = el("div", "tabla-wrap");
    var tabla = document.createElement("table");
    tabla.className = "comparador-tabla";
    var thead = document.createElement("thead");
    var trh = document.createElement("tr");
    trh.appendChild(el("th", null, "Campo"));
    r.instituciones.forEach(function (inst) { trh.appendChild(el("th", null, inst.nombre)); });
    thead.appendChild(trh);
    tabla.appendChild(thead);
    var tbody = document.createElement("tbody");
    r.filas.forEach(function (fila) {
      var tr = document.createElement("tr");
      tr.appendChild(el("th", null, fila.etiqueta));
      fila.valores.forEach(function (v) {
        var td = el("td", v === EstudiantesCore.SIN_DATO ? "sin-dato" : null, v);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    wrap.appendChild(tabla);
    cont.appendChild(wrap);
    var baja = r.instituciones.map(function (i) { return i.url; });
    var p = el("p");
    r.instituciones.forEach(function (inst, i) {
      var a = el("a", null, "Fuente oficial: " + inst.nombre);
      a.href = inst.url; a.target = "_blank"; a.rel = "noopener";
      p.appendChild(a);
      if (i < baja.length - 1) p.appendChild(document.createTextNode(" · "));
    });
    cont.appendChild(p);
  }

  /* ---------------- Programas ---------------- */
  function renderProgramas(texto) {
    var ul = $("programas");
    if (!ul || !docEstudiantes) return;
    var buscables = docEstudiantes.programas.map(function (p) {
      return EstudiantesCore.aFichaBuscable(p, "Estudiantes");
    });
    var visibles = BuscarBogota.buscar(buscables, texto || "", "Todas").map(function (f) {
      var id = f.id.replace(/^est-/, "");
      return docEstudiantes.programas.filter(function (p) { return p.id === id; })[0];
    }).filter(Boolean);
    ul.innerHTML = "";
    $("programas-contador").textContent = texto
      ? visibles.length + " programa(s) para «" + texto + "»."
      : "Todos los programas registrados. Puntajes y fechas solo aparecen si la fuente oficial los publica.";
    visibles.forEach(function (prog) {
      var li = el("li", "card");
      anteponerIcono(li, prog.titulo + " " + prog.institucion);
      li.appendChild(el("h3", null, prog.titulo));
      li.appendChild(el("p", "entidad", prog.institucion));
      li.appendChild(el("p", null, prog.resumen));
      li.appendChild(lineaVerificado(prog));
      li.appendChild(listaDatos(prog, [
        ["Requisitos de admisión", "requisitosAdmision"],
        ["Examen / puntaje de corte", "examenPuntaje"],
        ["Fechas de inscripción", "fechasInscripcion"],
        ["Duración", "duracion"]
      ]));
      if (prog.sede) li.appendChild(el("p", "ayuda", "Sede publicada en la fuente: " + prog.sede));
      var nota = notaVerificacion(prog);
      if (nota) li.appendChild(nota);
      li.appendChild(enlaceOficial(prog.url, "Ver en la fuente oficial ↗"));
      ul.appendChild(li);
    });
    if (!visibles.length) {
      ul.appendChild(el("li", "card", "Nada coincide. Prueba con «udistrital», «snies», «sena» o «admisiones»."));
    }
  }

  /* ---------------- Becas + apoyos ---------------- */
  function bloqueRecordatorioBeca(beca) {
    var wrap = el("div", "recordatorio-beca");
    var clave = "sesion:recordatorio-beca:" + beca.id;
    var guardado = leerLocal(clave, null);
    var lab = el("label", null, "Recordatorio (fecha de cierre o la tuya)");
    var fecha = document.createElement("input");
    fecha.type = "date";
    fecha.id = "rec-" + beca.id;
    fecha.value = (guardado && guardado.fecha) || beca.fechaCierreISO || "";
    lab.htmlFor = fecha.id;
    wrap.appendChild(lab);
    wrap.appendChild(fecha);
    var filaBtns = el("div", "recordatorio");
    var btnGuardar = el("button", null, "Guardar recordatorio");
    btnGuardar.type = "button";
    var btnAviso = el("button", "secundario-btn", "Activar aviso en este navegador");
    btnAviso.type = "button";
    filaBtns.appendChild(btnGuardar);
    filaBtns.appendChild(btnAviso);
    wrap.appendChild(filaBtns);
    var msg = el("p", "ayuda", "Sin servidor de push: el aviso solo puede mostrarse con este navegador activo. El recordatorio vive solo mientras esta pestaña esté abierta.");
    if (guardado && guardado.fecha) msg.textContent = "Guardado: " + guardado.fecha + ". " + msg.textContent;

    btnGuardar.addEventListener("click", function () {
      guardarLocal(clave, { fecha: fecha.value || null });
      msg.textContent = fecha.value
        ? "Guardado: " + fecha.value + ". Vive solo en esta pestaña abierta; al recargar o cerrar se pierde. No enviamos correos ni mensajes."
        : "Recordatorio borrado.";
    });

    btnAviso.addEventListener("click", function () {
      if (!("Notification" in window)) {
        msg.textContent = "Este navegador no soporta notificaciones. Tu recordatorio sigue en la fecha que elegiste, solo mientras esta pestaña esté abierta.";
        return;
      }
      var manejarPermiso = function (permiso) {
        guardarLocal(clave, { fecha: fecha.value || null, aviso: permiso });
        if (permiso !== "granted") {
          msg.textContent = "Permiso de notificación: " + permiso + ". El recordatorio queda en esta pestaña; sin permiso no hay aviso.";
          return;
        }
        var objetivo = fecha.value ? new Date(fecha.value + "T09:00:00") : null;
        var ms = objetivo ? objetivo.getTime() - Date.now() : -1;
        if (ms > 0 && ms < 2147483647) {
          setTimeout(function () {
            new window.Notification("Recordatorio de beca: " + beca.titulo, {
              body: "Entra a la convocatoria oficial antes del cierre y confirma requisitos en la fuente."
            });
          }, ms);
          msg.textContent = "Aviso activado para el " + fecha.value + ". Ojo: sin servidor de push, solo suena si este navegador sigue abierto.";
        } else {
          msg.textContent = "Aviso activado, pero la fecha elegida ya pasó o está fuera de alcance: elige una fecha futura y vuelve a activarlo.";
        }
      };
      if (window.Notification.requestPermission.length > 0) {
        window.Notification.requestPermission(manejarPermiso);
      } else {
        window.Notification.requestPermission().then(manejarPermiso);
      }
    });
    wrap.appendChild(msg);
    return wrap;
  }

  function renderBecasYApoyos() {
    var ul = $("becas");
    if (!ul || !docEstudiantes) return;
    ul.innerHTML = "";
    docEstudiantes.becas.forEach(function (beca) {
      var li = el("li", "card");
      anteponerIcono(li, "Becas y apoyos");
      li.appendChild(el("h3", null, beca.titulo));
      li.appendChild(el("p", "entidad", beca.entidad));
      li.appendChild(el("p", null, beca.resumen));
      var cierre = beca.fechaCierreISO
        ? "Cierre verificado en la fuente: " + beca.fechaCierreISO + " (" + EstudiantesCore.etiquetaFecha(beca.fechaCierreISO, hoyISO()) + ")."
        : "Sin fecha de cierre verificada: consultar en la fuente oficial enlazada.";
      li.appendChild(el("p", "meta-detalle", cierre));
      li.appendChild(el("p", null, beca.estadoAlVerificar));
      li.appendChild(lineaVerificado(beca));
      if (beca.siguientePaso) {
        li.appendChild(el("p", null, "Siguiente paso: " + beca.siguientePaso));
      }
      var ben = el("p");
      ben.appendChild(el("strong", null, "Beneficio publicado: "));
      ben.appendChild(campoTexto(beca, "beneficios"));
      li.appendChild(ben);
      var det = el("details");
      var sum = el("summary", null, "Requisitos y pasos (checklist local)");
      det.appendChild(sum);
      renderChecklist(det, beca.id, beca.checklist, beca.checklistVerified);
      li.appendChild(det);
      li.appendChild(bloqueRecordatorioBeca(beca));
      li.appendChild(enlaceOficial(beca.url, "Ir a la convocatoria oficial ↗"));
      ul.appendChild(li);
    });

    var ulA = $("apoyos");
    if (ulA) {
      ulA.innerHTML = "";
      docEstudiantes.apoyos.forEach(function (ap) {
        var li = el("li", "card");
        li.appendChild(el("h3", null, ap.titulo));
        li.appendChild(el("p", "entidad", ap.entidad));
        li.appendChild(el("p", null, ap.resumen));
        li.appendChild(lineaVerificado(ap));
        var det = el("details");
        det.appendChild(el("summary", null, "Pasos verificados"));
        renderChecklist(det, ap.id, ap.checklist, ap.checklistVerified);
        li.appendChild(det);
        var nota = notaVerificacion(ap);
        if (nota) li.appendChild(nota);
        li.appendChild(enlaceOficial(ap.url, "Ir a la fuente oficial ↗"));
        ulA.appendChild(li);
      });
    }
  }

  /* ---------------- Calendario, eventos, espacios, empleo, FAQ ---------------- */
  function tarjetaSimple(e, campos) {
    var li = el("li", "card");
    anteponerIcono(li, (e.entidad || "") + " " + (e.titulo || ""));
    li.appendChild(el("h3", null, e.titulo || e.pregunta));
    if (e.entidad) li.appendChild(el("p", "entidad", e.entidad));
    if (e.resumen) li.appendChild(el("p", null, e.resumen));
    li.appendChild(lineaVerificado(e));
    if (campos && campos.length) li.appendChild(listaDatos(e, campos));
    var nota = notaVerificacion(e);
    if (nota) li.appendChild(nota);
    li.appendChild(enlaceOficial(e.url, "Ir a la fuente oficial ↗"));
    return li;
  }

  function renderCalendario() {
    var ul = $("calendario");
    if (!ul || !docEstudiantes) return;
    ul.innerHTML = "";
    EstudiantesCore.ordenarCalendario(docEstudiantes.calendario).forEach(function (c) {
      var li = el("li", "card");
      anteponerIcono(li, "Calendario");
      li.appendChild(el("h3", null, c.titulo));
      li.appendChild(el("p", "entidad", c.entidad));
      li.appendChild(el("p", "meta-detalle",
        (c.fechaISO ? "Fecha: " + c.fechaISO + " — " + EstudiantesCore.etiquetaFecha(c.fechaISO, hoyISO()) : "Sin fecha verificada") +
        ". Verificado el " + c.verifiedDate + "; la fecha puede cambiar, confirma en la fuente."));
      li.appendChild(enlaceOficial(c.url, "Confirmar en la fuente oficial ↗"));
      ul.appendChild(li);
    });

    var ulE = $("eventos");
    if (ulE) {
      ulE.innerHTML = "";
      docEstudiantes.eventos.forEach(function (ev) {
        var li = el("li", "card");
        anteponerIcono(li, "Calendario eventos");
        li.appendChild(el("h3", null, ev.titulo));
        li.appendChild(el("p", "entidad", ev.entidad));
        li.appendChild(el("p", null, ev.resumen));
        li.appendChild(lineaVerificado(ev));
        li.appendChild(el("p", "meta-detalle", ev.fechaISO
          ? "Fecha publicada: " + ev.fechaISO
          : "Agenda oficial vigente: consúltala antes de ir, la programación cambia."));
        li.appendChild(enlaceOficial(ev.url, "Ver la agenda oficial ↗"));
        ulE.appendChild(li);
      });
    }
  }

  function renderEspaciosYEmpleo() {
    var ulE = $("espacios");
    if (ulE) {
      ulE.innerHTML = "";
      docEstudiantes.espacios.forEach(function (e) {
        ulE.appendChild(tarjetaSimple(e, [["Horarios", "horarios"], ["Servicios", "servicios"]]));
      });
    }
    var ulJ = $("empleo");
    if (ulJ) {
      ulJ.innerHTML = "";
      docEstudiantes.empleo.forEach(function (e) { ulJ.appendChild(tarjetaSimple(e, [])); });
    }
    var ulF = $("faq");
    if (ulF) {
      ulF.innerHTML = "";
      docEstudiantes.faq.forEach(function (f) {
        var li = el("li", "card");
        anteponerIcono(li, "Comunidad preguntas");
        var det = el("details");
        det.appendChild(el("summary", null, f.pregunta));
        det.appendChild(el("p", null, f.respuesta));
        det.appendChild(lineaVerificado(f));
        var nota = notaVerificacion(f);
        if (nota) det.appendChild(nota);
        det.appendChild(enlaceOficial(f.url, "Fuente oficial de esta respuesta ↗"));
        if (f.fuenteSecundariaUrl) {
          det.appendChild(el("p"));
          det.lastChild.appendChild(enlaceOficial(f.fuenteSecundariaUrl, "Ver también: SNIES ↗"));
        }
        li.appendChild(det);
        ulF.appendChild(li);
      });
    }
  }

  /* ---------------- Reseñas: SOLO borradores de esta pestaña ---------------- */
  var CLAVE_RESENAS = "sesion:resenas-borradores";

  function leerResenas() { return leerLocal(CLAVE_RESENAS, []); }

  function renderResenas() {
    var ul = $("resenas-lista");
    if (!ul || !docEstudiantes) return;
    ul.innerHTML = "";
    var borradores = leerResenas();
    $("resenas-contador").textContent = borradores.length
      ? borradores.length + " borrador(es) en esta pestaña. Nada está publicado."
      : "Todavía no tienes borradores. Lo que escribas vive solo en esta pestaña, pendiente de moderación humana.";
    borradores.forEach(function (b, idx) {
      var inst = docEstudiantes.instituciones.filter(function (i) { return i.id === b.institucionId; })[0];
      var fichaTramite = !inst && window.__tramitesFichas
        ? window.__tramitesFichas.filter(function (f) { return f.id === b.institucionId; })[0]
        : null;
      var li = el("li", "card");
      li.appendChild(el("h3", null, (inst ? inst.nombre : (fichaTramite ? fichaTramite.title : b.institucionId)) + " — " + b.seudonimo));
      li.appendChild(el("p", null, b.texto));
      li.appendChild(el("span", "badge pendiente", "Borrador de esta pestaña · no publicado · pendiente de moderación"));
      var btn = el("button", "secundario-btn", "Borrar este borrador");
      btn.type = "button";
      btn.addEventListener("click", function () {
        var arr = leerResenas();
        arr.splice(idx, 1);
        guardarLocal(CLAVE_RESENAS, arr);
        renderResenas();
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
  }

  function initResenas() {
    var form = $("form-resena");
    if (!form || !docEstudiantes) return;
    var select = $("resena-institucion");
    docEstudiantes.instituciones.forEach(function (inst) {
      var op = el("option", null, inst.nombre);
      op.value = inst.id;
      select.appendChild(op);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var entrada = {
        seudonimo: $("resena-seudonimo").value,
        institucionId: select.value,
        texto: $("resena-texto").value
      };
      var msg = $("resena-msg");
      try {
        var borrador = ResenasCore.crearBorrador(entrada, hoyISO());
        var arr = leerResenas();
        arr.push(borrador);
        guardarLocal(CLAVE_RESENAS, arr);
        $("resena-texto").value = "";
        msg.textContent = "Guardada SOLO en esta pestaña abierta como borrador pendiente de moderación humana: al recargar o cerrar se pierde. No se publicó ni se envió a ningún servidor.";
        renderResenas();
      } catch (err) {
        msg.textContent = err.message;
      }
    });
    $("btn-exportar-resenas").addEventListener("click", function () {
      var json = ResenasCore.exportarBorradores(leerResenas(), hoyISO());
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
    renderResenas();
  }

  /* ---------------- Init ---------------- */
  function init() {
    ["f-tipo", "f-modalidad", "f-localidad", "f-jornada"].forEach(function (fid) {
      var s = $(fid);
      if (s) s.addEventListener("change", renderDirectorio);
    });
    var formP = $("form-programas");
    if (formP) {
      formP.addEventListener("submit", function (e) { e.preventDefault(); });
      $("q-programas").addEventListener("input", function (e) { renderProgramas(e.target.value); });
    }

    fetch("data/estudiantes.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (doc) {
        docEstudiantes = doc;
        poblarFiltros(doc.instituciones);
        renderDirectorio();
        renderComparador();
        renderProgramas("");
        renderBecasYApoyos();
        renderCalendario();
        renderEspaciosYEmpleo();
        initResenas();
        var fichas = EstudiantesCore.aFichasBuscables(doc);
        window.__estudiantesFichas = fichas;
        window.dispatchEvent(new CustomEvent("estudiantes-cargados", { detail: fichas }));
      })
      .catch(function () {
        var aviso = $("estudiantes-error");
        if (aviso) aviso.textContent =
          "No pudimos cargar el área estudiantil (¿sin conexión en la primera visita?). " +
          "Vuelve a abrir la página con conexión: los enlaces oficiales de cada ficha también están en el Portal Bogotá.";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
