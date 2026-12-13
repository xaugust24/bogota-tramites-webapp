# Informe — Bogotá en una webapp

Fecha de verificación de fuentes: **2026-12-12**. Todas las afirmaciones de esta corrida salen de comandos ejecutados ese día; lo no verificado quedó marcado como pendiente o como «verificar en la fuente», nunca como hecho.

## 1. El problema y la persona (ficticia) para quien se hizo

**Problema.** En Bogotá, hacer un trámite simple obliga a saltar entre decenas de portales de entidades (cada uno pesado, con su propio buscador, su propio inicio de sesión y sus propias palabras). Para una persona con un celular de gama baja y datos limitados eso significa páginas que no cargan, sesiones que se caen y la duda constante de *qué entidad es*, *qué requisitos son* y *a qué sede ir*.

**Persona demo ficticia** (nombre e historia inventados solo para probar el recorrido; no hay ningún dato real en el repo): «Carmenza», vecina de Bosa, 41 años, celular Android gama baja con datos prepago. Necesita: (1) saber si ya está en el SISBEN para la afiliación de salud de su mamá, (2) pedir cupo escolar para su hijo, (3) revisar si tiene un comparendo y cómo se paga, y (4) personalizar su TuLlave. Antes abría cada portal por separado, con páginas que tardaban y se cerraban. Con esta webapp escribe «sisben», «cupo» o «comparendo» en un solo buscador, lee el resumen y el paso siguiente, marca lo que ya tiene listo, se pone un recordatorio en su propio celular y toca **un** enlace oficial verificado para hacer el trámite en la entidad.

## 2. Cómo agrega sin scraping

- **Curaduría manual, ficha por ficha**: cada ficha de `data/tramites.json` se escribió a partir de la página oficial enlazada, verificada por red en esta corrida. No hay rastreo automatizado de portales ni robots que recorran entidades.
- **La webapp no ejecuta trámites**: enlaza (con `target="_blank"`) al portal oficial, donde la persona inicia sesión o radica si el trámite lo exige. Aquí nunca se piden documentos, claves ni datos personales; no hay formularios que envíen nada a ningún servidor.
- **Datos abiertos bajo demanda**: el panel consulta la API CKAN oficial solo cuando la persona toca «Consultar» (una petición por acción humana). El snapshot incluido se generó una sola vez consultando esa misma API pública.
- Las 4 fichas SISBEN se reutilizaron del registro ya verificado `xaugust24/XAUGUSTX-AI` (`mcp/fuentes_bogota.json`, verificado 2026-12-12), con sus checklists y su nota de origen.

## 3. Mapa entidad → fuente verificada

Verificación por red el 2026-12-12 (curl con seguimiento de redirecciones). «200» = respuesta verificada en esta corrida.

| Ficha(s) | Entidad | URL fijada | Verificación |
|---|---|---|---|
| `portal-bogota-servicios` | Alcaldía de Bogotá (fuente madre distrital) | `bogota.gov.co/servicios` | **200**. El Portal anuncia 1.400+ trámites de 60+ entidades (anuncio 2025) |
| `govco-nacional` | Gobierno de Colombia (fuente madre nacional) | `www.gov.co/inicio` | **200** (la raíz `www.gov.co/` redirige 302 al ingreso; se fijó `/inicio`) |
| `sisben-*` ×4 | SDP / Salud (SISBEN IV, sisbensol) | `sdp.gov.co/…/sisben/metodologia-4`, `sisbensol.sdp.gov.co`, dos notas en `bogota.gov.co` | Registro previo verificado 2026-12-12 reutilizado; fichas con checklist verificado |
| `sds-salud-portal-bogota` | Secretaría de Salud (SDS) | `bogota.gov.co/mi-ciudad/salud` | **200**. La página propia `saludcapital.gov.co` respondió **502** en esta corrida: no se fijó, se enlaza la sección verificada |
| `capital-salud-eps` | Capital Salud EPS-S | `capitalsalud.gov.co` | **200** |
| `subred-norte`, `subred-centro-oriente`, `subred-sur`, `subred-sur-occidente` | Subredes de Salud | sus portales `.gov.co` | **200** en los cuatro (Sur solo respondió con `www.`) |
| `sed-matriculas-cupos` | SED — matrículas/cupos | nota oficial en `bogota.gov.co` (admisiones 2027) | **200**; checklist armado solo con afirmaciones de esa nota |
| `sed-educacion-portal-bogota` | SED — educación y transporte escolar | `bogota.gov.co/mi-ciudad/educacion` | **200**. El portal `educacionbogota.edu.co` no respondió a curl (sin conexión): no se fijó como enlace |
| `sdis-integracion-social` | Integración Social (SDIS) | `integracionsocial.gov.co` | **200** |
| `sdm-pico-y-placa` | SDM — pico y placa | `movilidadbogota.gov.co/pico-y-placa` | **200** |
| `sdm-comparendos` | SDM — comparendos | `movilidadbogota.gov.co/consulta-de-comparendos` | **200** |
| `mi-movilidad` | SDM — Mi Movilidad a un clic | `portalmimovilidad.movilidadbogota.gov.co` | **200** |
| `transmilenio-tullave` | TransMilenio — TuLlave | `transmilenio.gov.co/viaje-en-transmi/tullave/que-es-la-tarjeta-tullave` | **200**; checklist desde esa página |
| `sdh-rit` | Secretaría de Hacienda — RIT | `haciendabogota.gov.co/es/sdh/requisitos-para-solicitar-o-actualizar-el-rit` | **200**; requisitos desde esa página |
| `sdh-hacienda` | Secretaría de Hacienda | `haciendabogota.gov.co` | **200** |
| `habitat-vivienda` | Secretaría del Hábitat | `www.habitatbogota.gov.co` | **200** |
| `ambiente-bogota` | Secretaría de Ambiente | `ambientebogota.gov.co` | **200** |
| `catastro-bogota` | Catastro Distrital | `www.catastrobogota.gov.co` | **200** |
| `ideca-geoportal`, `mapas-bogota` | IDECA / Mapas Bogotá | `ideca.gov.co`, `mapas.bogota.gov.co` | **200** |
| `registraduria-cedula` | Registraduría Nacional | `www.registraduria.gov.co/-Servicios-a-la-ciudadania-.html` | **Excepción documentada**: el portal responde **403** (anti-bot) a curl y al lector web en esta corrida; la URL se localizó en la búsqueda oficial `site:registraduria.gov.co` y quedó fijada como enlace de derivación, con la nota visible en la propia ficha. Pendiente: confirmar a mano en un navegador |
| `dian-colombia` | DIAN | `www.dian.gov.co` | **200** |
| `colpensiones` | Colpensiones | `www.colpensiones.gov.co` | **200** |
| `sena-cursos` | SENA | `www.sena.edu.co` | **200**. Excepción de dominio documentada: el dominio oficial del SENA es `.edu.co`, no `.gov.co`; el validador lo permite solo para ese host |

Dominios permitidos en el validador: `*.gov.co` (incluye `bogota.gov.co` y subdominios oficiales) + `www.sena.edu.co` exacto.

## 4. Límites honestos

- **La webapp no hace el trámite.** Todo lo que exige cuenta, pago o radicación (SISBÉN en línea, Oficina Virtual de Hacienda, comparendos con PSE, Registraduría, DIAN…) se **enlaza** a su portal oficial; aquí solo se orienta.
- **9 de 30 fichas llevan checklist verificado** (SISBEN ×4, matrículas SED, pico y placa, comparendos, TuLlave, RIT). Las **21 restantes dicen «verificar requisitos en la fuente»** con el checklist vacío a propósito: preferimos no inventar una sola línea.
- Los requisitos, sedes, horarios y convocatorias **cambian**: manda la página oficial el día del trámite. Cada ficha muestra su fecha de verificación.
- **Datos abiertos en el navegador**: la API CKAN respondió 200 por curl (ver §5), pero **no emite cabecera `Access-Control-Allow-Origin`** (comprobado con y sin `Origin`, y con `OPTIONS`), así que el navegador bloquea leerla cross-origin. El panel lo intenta igual y, al fallar la lectura en el navegador, muestra el **snapshot incluido rotulado con su fecha (2026-12-12)**. Si Datos Abiertos publica CORS, el panel pasará a en vivo sin cambiar código.
- El portal de la Registraduría (403 anti-bot) y los caídos `saludcapital.gov.co` (502) y `educacionbogota.edu.co` (sin conexión por curl) quedaron como pendientes de reverificación manual; las fichas enlazan las alternativas verificadas que sí respondieron.
- Sin telemetría: no hay analíticas, píxeles ni cuentas. El checklist y el recordatorio viven solo en `localStorage` del dispositivo.

## 5. Pruebas ejecutadas en esta corrida (2026-12-12)

- `node --check` en `js/search-core.js`, `js/app.js`, `js/datos.js`, `sw.js` y `tests/validar.mjs`: **todos salieron con código 0**.
- `node tests/validar.mjs`: **TODO PASS** — 30 fichas con URL HTTPS en dominio oficial, `verifiedDate` presente, checklist vacío donde no está verificado, y el buscador encuentra primero lo esperado para `sisben`, `cupo escolar`, `comparendo`, `RIT`, `pico y placa`, y encuentra por `TuLlave`, `matricula` y `cedula` (sin tildes) sus fichas.
- Servidor estático local breve (`python -m http.server 8734`): **HTTP 200** en `/`, `index.html`, `manifest.webmanifest`, `sw.js`, `css/styles.css`, los tres JS, `data/tramites.json`, `data/datos-abiertos-snapshot.json` e iconos SVG/192/512.
- **CKAN en vivo por curl**: `package_search?q=salud` → **200**, `success=true`, **287** coincidencias; primer resultado «Percepción del estado de salud» — Secretaría Distrital de Salud - SDS. Conteos del mismo día con el generador del snapshot: salud **287**, movilidad **65**, educación **106**. Bloqueo exacto en navegador: sin cabecera CORS (ver §4).
- Escaneo de secretos antes del push: `git grep` sobre patrones de credenciales (`ghp_`, `gho_`, `BEGIN … PRIVATE KEY`, `api_key`, `password`, `secret`, `token` como asignación). Resultado: **sin hallazgos** (solo texto normal de la UI). Se reporta en el `worker_done` de la tarea.
- Peso orientativo del shell servido en local: ~124 KB sin comprimir entre HTML, CSS, JS, datos e iconos.

## 6. Resultado offline / PWA

- `manifest.webmanifest` instalable (nombre, `standalone`, tema oscuro, iconos SVG + PNG 192/512 generados localmente con PIL, sin assets externos).
- `sw.js` (caché `bogota-webapp-v1`) precarga el shell completo (página, CSS, JS, datos, manifiesto, iconos) y sirve **cache-first** para mismo origen con actualización en segundo plano: tras la primera visita, la webapp abre sin conexión con las fichas ya visitadas. Lo que no se cachea a propósito: el CKAN (otro origen; offline manda el snapshot).
- Tema oscuro, tipografía del sistema, controles ≥ 52 px, foco visible y `prefers-reduced-motion` respetado; sin fuentes ni librerías externas.

## 7. Área estudiantil (addendum, misma verificación del 2026-12-12)

Se agregó la sección **Área estudiantil** reutilizando el patrón común (fichas con entidad, resumen, checklist, URL oficial, `verifiedDate`, siguiente paso; buscador único sin tildes ahora fusionado con estas fichas; recordatorios locales). Datos en `data/estudiantes.json`. Regla dura: todo campo numérico (costo, puntaje, duración, fechas) es `null` o un objeto `{valor, fuenteUrl}` leído en la fuente oficial; lo ausente se muestra como «Sin dato en la fuente», nunca estimado. Lo validan `tests/validar-estudiantil.mjs` y los tests de comparador/reseñas descritos abajo.

1. **Directorio + buscador de programas + comparador.** 8 instituciones (colegios oficiales SED como directorio distrital, SENA, UNAL Admisiones, Universidad Distrital, UPN, Uniandes, Javeriana, Externado — todas con HTTP 200 por curl, salvo UNAL/Distrital documentadas abajo) con filtros por tipo/modalidad/localidad/jornada: como la modalidad/jornada/costo de la mayoría **no constan en la página fijada**, quedan en `null` y el filtro solo los muestra con «Todas». 6 entradas de programas/admisiones (oferta UDistrital, SNIES-Mineducación, UNAL Admisiones, portal SED, oferta SENA). El comparador (2–4 fichas, `js/estudiantes-core.js#comparar`) muestra «Sin dato en la fuente» por campo vacío. Únicos números fijados, porque la fuente sí los publica: **valor de inscripción UDistrital 2027-1 ($175.092)** y su matrícula calculada por información socioeconómica (sin tarifa única); **puntaje mínimo Saber 11 de Arte Danzario UDistrital (250 puntos globales desde 2021)** e inscripción en línea hasta el **2026-11-04**; la oferta UDistrital informa **47 programas de pregrado en 7 facultades**. La página de admisiones UDistrital se localizó en la búsqueda oficial `site:udistrital.edu.co` y se leyó con lector web (curl directo devolvió 000 en esta corrida); la principal `unal.edu.co` también dio 000 por curl, por eso la ficha UNAL enlaza Admisiones (200).
2. **Becas, financiación y apoyos.** Radar con 4 entradas: **Jóvenes a la E de instituciones públicas** (Atenea; cierre verificado **2026-11-13**, ya cerrada al verificar; resultados 2026-12-29 y formalización hasta 2027-01-15; beneficio de hasta 1 SMMLV por periodo + bienestar según institución) y **Jóvenes a la E 6 privadas** (cierre **2026-11-18**, matrícula financiada por Atenea + apoyo de hasta 1 SMMLV), ambas con checklist de requisitos/pasos tomado de la fuente (bachiller de colegio de Bogotá, edad, Saber 11, admisión iniciada, registro SICORE…). De ICETEX: la **lista oficial de becas vigentes** (actualizada el 2026-12-11 según la fuente; sin fecha única de cierre, así queda dicho en la ficha) y un ejemplo cerrado con fecha verificada (**Chile AGCID, cierre 2026-10-15**, promedio mínimo 4.0 certificado, carta de aceptación definitiva). Recordatorio local por beca: fecha guardada en `localStorage` + botón «Activar aviso» con **Notification API y permiso**, con el aviso honesto en la UI: sin servidor de push, la notificación solo suena con el navegador abierto. Apoyos no académicos como fichas enlazadas: apoyos de permanencia SED (alimentación, movilidad, kits, póliza, sujetos a criterios/cupos) y pasajes IMG en TuLlave personalizada (Abecé TransMilenio 2026, con sus dos pasos verificados).
3. **Calendario académico y eventos.** 8 fechas verificadas y ordenadas (cierres ICETEX/UDistrital/Atenea, traslado SED 2026-12-03, segunda fase de matrículas 2026-12-23, resultados Jóvenes a la E 2026-12-29, formalización 2027-01-15), cada una con su URL y la leyenda «verificado el 2026-12-12; la fecha puede cambiar, confirma en la fuente». Eventos: solo la **agenda oficial de BibloRed** (200), etiquetada como agenda vigente **sin evento puntual fijado en esta corrida** — sin fuente con fecha/lugar no se publica ningún evento.
4. **Infraestructura para estudiar.** BibloRed (red de bibliotecas/salas de lectura) y Mapas Bogotá para ubicarse, con horarios/servicios en `null` («consultar en la fuente») porque no se fijó ninguna ficha de sede en esta corrida. Rutas/tarifas estudiantiles: la ficha de apoyo IMG/TuLlave anterior (tarifa preferencial solo en lo que publica el Abecé oficial).
5. **Empleo y práctica (patrón para otras áreas).** Servicio social estudiantil obligatorio en espacios BibloRed (ficha oficial en Portal Bogotá, 200), Bogotá Trabaja (200), Agencia Pública de Empleo SENA (200), cursos cortos/formación complementaria SENA con duración en `null` («consultar en la fuente»), y el patrón salud enlazado (vacantes solo en portales de Capital Salud/Subredes). Nada de bolsa de trabajo propia.
6. **FAQ + reseñas moderadas (versión honesta).** 4 FAQ con fuente citada y fecha: certificado de estudios SED (paso a paso del Formulario Único de Trámites, Portal Bogotá 200), traslado entre colegios oficiales (ventanas dic-2026 de la nota SED, ya cerradas al verificar), apoyos de permanencia SED, y homologación universitaria (respuesta honesta: cada institución define su proceso; se enlazan Admisiones UNAL y SNIES). **Reseñas:** formulario que guarda el texto **solo en `localStorage`** como borrador `pendiente de moderación` (`publicada=false`, `remoto=false`), con **exportación a JSON** para revisión humana y borrado local; la UI lo dice en grande. `js/resenas-core.js` no contiene `fetch`: por construcción no puede publicar nada. Sin backend no hay comunidad real y la webapp no la simula.

**Pruebas extra ejecutadas:** `node --check` en los 3 archivos JS nuevos (0) y en el resto (0); `node tests/validar-estudiantil.mjs` → **TODO PASS (estudiantil)**: toda entrada con URL en dominio oficial (`*.gov.co` o `*.edu.co`, el dominio oficial de universidades/SED como ya ocurría con el SENA) y `verifiedDate`; todo campo numérico con `fuenteUrl` oficial o en `null` (SENA sin costo/modalidad inventados); comparador con fichas incompletas mostrando «Sin dato en la fuente» (modalidad) y el costo solo donde la fuente lo publica (UDistrital); calendario ordenado ascendente; buscador fusionado encuentra Jóvenes a la E, la FAQ de certificados y BibloRed sin romper `sisben`/`tullave`; reseña inválida con 3 errores, borrador con `publicada=false/remoto=false`, exportación rotulada y núcleo de reseñas sin red. Servidor local breve: **HTTP 200** en `/`, `data/estudiantes.json` y los JS nuevos. Revisión estática de IDs: los 24 `id` que usa `js/estudiantes.js` existen en `index.html`.

## 8. Pendientes exactos

1. **Probar en Think4Ever/Hack4thon 2.0 real** (subir el repo tal cual: es estático sin build) y corregir lo que allí se observe.
2. **Instalar en Chrome Android** (gama baja real si es posible): confirmar el prompt de instalación, el arranque offline con el service worker y que el buscador se siente rápido con datos reales.
3. **Verificación manual en navegador de la Registraduría** (403 anti-bot por herramientas): abrir la URL fijada y confirmar que lleva al portal de servicios esperado.
4. **Reverificar cuando respondan**: `saludcapital.gov.co` (502 en esta corrida) y `educacionbogota.edu.co` (sin conexión por curl): si vuelven, fijar sus páginas propias de trámite en las fichas SDS/SED.
5. **Completar, ficha por ficha, los 21 checklists marcados «verificar en la fuente»**, solo con requisitos leídos en la página oficial de cada entidad (SDIS, Subredes, Hábitat, Ambiente, Catastro, nacionales…), y subirlos a verificados únicamente con esa evidencia.
6. **CORS de CKAN**: si Datos Abiertos Bogotá publica `Access-Control-Allow-Origin`, el panel quedará en vivo automáticamente; mientras tanto el respaldo mostrará siempre su fecha. Considerar regenerar el snapshot periódicamente.
7. **Prueba con usuaria real** de gama baja (la persona demo de arriba es ficticia): medir si encuentra «sisben/cupos/comparendo» sin ayuda y ajustar palabras clave.
8. **GitHub Pages: activo.** Activado vía API (`POST /repos/xaugust24/bogota-tramites-webapp/pages`, `build_type=legacy`, fuente rama `main` raíz) en esta misma corrida; estado `built` y URL verificada con HTTP 200: https://xaugust24.github.io/bogota-tramites-webapp/ (también 200 en `manifest.webmanifest`, `sw.js` y `data/tramites.json`).
9. **Área estudiantil — completar con evidencia, no con relleno:** ampliar el directorio de colegios oficiales sede por sede solo cuando la SED publique una fuente estable consultable; agregar programas individuales (plan, duración, costo) uno por uno desde la ficha oficial de cada programa; fijar horarios/servicios de bibliotecas BibloRed por sede desde su ficha oficial; publicar eventos puntuales solo con fecha/lugar/enlace leídos en la agenda oficial del día.
10. **Reseñas — falta el canal humano:** hoy los borradores solo viven en el navegador de cada persona y pueden exportarse en JSON; para una moderación real se necesita un canal decidido por el propietario (repositorio, correo o backend propio) — hasta entonces no hay comunidad ni publicación, y la UI no debe simularla.
11. **Avisos de becas en dispositivo real:** probar el permiso de Notification API y el recordatorio en Chrome Android (gama baja); recordar que sin servidor de push el aviso exige el navegador abierto — si se quiere aviso cerrado-el-navegador, hace falta infraestructura push fuera de esta webapp estática.
