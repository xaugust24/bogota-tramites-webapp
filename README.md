# Bogotá en una webapp

Webapp **estática** (HTML/CSS/JS vanilla, sin build ni dependencias externas) que reúne los trámites y servicios de Bogotá en un solo buscador pensado para un celular de gama baja: letra y botones grandes, tema oscuro, sin fuentes ni librerías externas, sin telemetría ni rastreadores.

**Orienta y deriva al portal oficial. Nunca pide documentos, claves ni datos personales.** El trámite lo hace la persona, en la entidad.

## Qué incluye

- **Buscador único en español** (`sisben`, `cupo escolar`, `comparendo`, `TuLlave`, `RIT`, `cédula`…), sin importar tildes ni mayúsculas.
- **30 fichas** de entidades distritales y nacionales frecuentes (Salud, SISBEN/SDP, Educación SED, Integración Social, Movilidad SDM + TransMilenio/TuLlave, Hacienda SDH, Hábitat, Ambiente, Catastro/IDECA/Mapas y Registraduría, DIAN, Colpensiones, SENA), cada una con entidad, resumen, canal, fecha de verificación y enlace oficial.
- **Checklist real solo donde se verificó** en la página oficial (SISBEN ×4, matrículas SED, pico y placa, comparendos, TuLlave y RIT). Donde no se pudo verificar línea por línea, la ficha dice «verificar en la fuente» y **no inventa requisitos**.
- **Detalle por trámite** con checklist marcable y recordatorio de fecha guardados **solo en el navegador** (localStorage), con **aviso local opcional** (Notification API con permiso, sin servidor de push) y **reseña local por entidad** (borrador en el mismo `localStorage`, exportable en JSON, nunca publicada). Nada sale del celular. Arriba, una fila de **accesos rápidos** lleva de un toque al buscador, a Datos Abiertos, al Área estudiantil y a las fuentes oficiales.
- **Panel de Datos Abiertos de Bogotá**: consulta la API CKAN oficial (`package_search`) desde el navegador y, si no responde, usa un snapshot estático incluido y rotulado con su fecha. La API hoy no emite cabecera CORS, así que en el navegador el panel mostrará el respaldo rotulado; ver `INFORME.md`.
- **Rutas TransMilenio** (módulo «Moverse»): mapa interactivo propio en SVG —sin librerías ni CDN— con las **172 estaciones y 126 rutas troncales operativas** de los servicios GIS oficiales de TransMilenio, buscador de estación, ficha por estación con sus rutas, resaltado de ruta, **«¿Cómo llego?» con transbordo** y botón **«Mi ubicación»** («Usted está aquí» + estación más cercana, calculado en el dispositivo). Sin tiempos reales.
- **Mi barrio al día / Emergencias / Cerca de mí**: tres bloques de fichas enlazadas a la fuente oficial — EAAB (cortes/calidad), Enel (cortes programados y fallas 115), UAESP (aseo y Puntos Limpios), Vanti (revisión de gas); SDM (tráfico/cierres/pico y placa), IDIGER (alertas) y Bomberos; SaludData/mapas de CAPS y vacunación, IDRD (parques/Ciclovía) y Casas de Justicia (`data/servicios.json`, mismo patrón verificado; los estados diarios se consultan en la fuente, no se copian aquí).
- **Rutas GPS continuo**: «Mi ubicación» usa `watchPosition` — el marcador se mueve contigo, la tarjeta «Estás a X m de la Estación Y» se actualiza, el origen de «¿Cómo llego?» se autocompleta con tu estación más cercana y cada ruta indica si **opera ahora según el horario publicado** en la fuente (lun–vie/sáb/dom). Sin conexión, el mapa y las estaciones ya cargadas siguen disponibles desde la caché (PWA).
- **Chat sin internet** (módulo «Conversar»): bot de reglas offline estilo chatbot conversacional de los 2000 —**no es IA generativa ni psicólogo**, etiqueta honesta en la UI— con dos personalidades de nombre propio: **«Amigo»** y **«Terapeuta»** (humor genérico sin insultos protegidos y sin chistes ante crisis, con derivación a 123 / Línea 106 Bogotá / 192 opción 4). Normaliza tildes y tiene **memoria volátil de la conversación** (regla de webapp pública: cero persistencia individual): si le dices «me llamo Ana, vivo en Kennedy y estudio enfermería», lo recuerda solo en variables de esta pestaña abierta, visible en el panel «En esta conversación» —con borrado por dato y «Olvidar todo lo de esta conversación»— y «¿y de mí?» lo recapitula sin ofrecer enseñarte nada; al recargar o cerrar se pierde todo, y «Limpiar conversación» también olvida lo enseñado en ella. Lo único persistente del bot es el conocimiento público compartido, idéntico para todos. Responde saludos/chistes/piropos sanos, deriva trámites (SISBÉN, cupos, becas, comparendos, TuLlave, RIT, cédula) a su ficha y **sabe llegar en TransMilenio**: «cómo llego desde Portal 80 hasta Calle 72», «qué estación me queda cerca del aeropuerto» o «cómo llego a la universidad nacional» se resuelven sobre el mismo dataset verificado de estaciones/rutas (con el descargo de fecha y enlace al planificador oficial; si no reconoce el lugar, no inventa). **Aprende localmente**: `aprende: hola -> que onda` o el botón «Enseñar otra respuesta», activo solo en esta conversación abierta (al recargar o cerrar se pierde; con borrar para olvidarlo), con filtro de contenido dañino y prioridad sobre las reglas — excepto la señal de crisis, que siempre deriva sin humor. Sin voz y sin servicios externos: el núcleo no hace fetch y la UI solo carga datasets locales cacheables (`js/chat-core.js`, testeado en `tests/chatbot.test.mjs`). Su conocimiento público compartido vive en **`data/chat-memory.md`** (procesos paso a paso solo desde las fichas verificadas, sección de rutas TransMilenio —troncales con estaciones en orden, portales y alias de localidad, con el respaldo máquina `data/transmilenio.json` referenciado—, contexto de Bogotá con fuentes —20 localidades, Red CADE, Línea 195/SDQS— y guía antiestafa por patrones) y en **`data/instituciones-educativas.json`** (snapshot fechado de instituciones educativas; los conteos son del registro local, no un censo, y el bot no inventa cifras de colegios).
- **PWA instalable** (`manifest.webmanifest`, service worker de shell, iconos SVG/PNG 192/512 locales) con **botón visible «Descargar e instalar la app gratis»** en el encabezado (`js/instalar.js`): dispara el prompt de instalación del navegador (o guía «Añadir a pantalla principal» si no hay prompt). No es un APK nativo de tienda: es la misma webapp instalada, que **se actualiza sola al reconectar** — el service worker baja la versión nueva publicada y la muestra en la apertura siguiente; sin conexión sigue con lo ya cargado (fichas, snapshot CKAN rotulado, checklist, recordatorios y reseñas locales).
- **Área estudiantil completa** (mismo patrón verificado): directorio de instituciones filtrable (SED, SENA, UNAL, Distrital, UPN, Uniandes, Javeriana, Externado) con **comparador de 2 a 4** que muestra «Sin dato en la fuente» en vez de estimar; buscador de programas/admisiones (incl. SNIES); **radar de becas** (Jóvenes a la E de Atenea e ICETEX) con fecha de cierre verificada, checklist marcable y recordatorio/aviso locales; **calendario académico** ordenado con vigencia visible; agenda de eventos gratuitos solo desde la fuente (BibloRed); espacios de estudio y rutas (TuLlave/IMG); empleo, prácticas, servicio social y cursos cortos solo enlazados; FAQ citadas; y **reseñas honestas**: borrador guardado solo en tu navegador, pendiente de moderación, exportable en JSON — nunca publicadas ni enviadas a un servidor.

> Regla del área estudiantil: costo, puntaje, duración y fechas aparecen **solo** si la fuente oficial los publica (modelo `{valor, fuenteUrl}` o `null`). Lo que no consta se muestra como «Sin dato en la fuente».

## Diseño

Apariencia **Frutiger Aero / Windows Vista** propia, sin librerías: fondo aurora solo con degradados CSS (sin imágenes), paneles glass con `backdrop-filter` y fallback sólido, botones y tarjetas tipo burbuja con brillo superior y degradado por categoría, y un **sprite SVG propio y colorido** (`icons/categorias.svg`, también inline en `index.html`): salud, SISBEN/escudo, educación, integración, autobús, recibo, casa, hoja, pin, medalla, calendario, maletín, bocadillo, portal, bandera, lupa e info — sin FontAwesome, sin emojis, sin webfonts (pila del sistema). Captura local de la página en [`docs/captura-inicio.jpg`](docs/captura-inicio.jpg) (Edge headless a 500 px; ver `INFORME.md` §9).

**Navegación por módulos con sidebar:** nada de scroll infinito. En escritorio hay un sidebar fijo a la izquierda (en celular se vuelve una barra superior deslizable) con 11 módulos — Buscar trámites, Datos abiertos, los 8 del área estudiantil (Directorio, Programas, Becas, Calendario, Espacios, Empleo, FAQ, Reseñas) y Fuentes oficiales — cada uno en su panel, visible de uno en uno, con `aria-current`, hash `#/seccion/<módulo>` compartible y foco al título al cambiar.

## Correr en local

Cualquier servidor estático sirve, por ejemplo:

```sh
python -m http.server 8000
# abre http://localhost:8000
```

Abrir `index.html` como archivo local también funciona casi todo, pero el service worker solo actúa servido por HTTP(S).

## Tests (sin dependencias)

```sh
node --check js/search-core.js
node --check js/app.js
node --check js/datos.js
node --check js/estudiantes-core.js
node --check js/resenas-core.js
node --check js/estudiantes.js
node --check sw.js
node tests/validar.mjs
node tests/validar-estudiantil.mjs
```

`tests/validar.mjs` valida el registro completo: toda ficha con URL HTTPS en dominio oficial permitido (`*.gov.co`, más la excepción documentada `www.sena.edu.co`), `verifiedDate` presente, checklist vacío donde no fue verificado, y que el buscador encuentre las verticales esperadas por palabra clave.

## Estructura

```
index.html                 UI (lista, detalle, datos abiertos)
css/styles.css             tema oscuro, táctil grande
js/search-core.js          buscador sin tildes (sin dependencias)
js/app.js                  lista + detalle + checklist/recordatorio locales
js/datos.js                CKAN en vivo con respaldo a snapshot
data/tramites.json         30 fichas curadas (fuentes oficiales verificadas)
data/estudiantes.json      área estudiantil: instituciones, programas, becas, calendario, espacios, empleo, FAQ
data/datos-abiertos-snapshot.json  respaldo CKAN del 2026-12-12
js/estudiantes-core.js     comparador honesto + conversión a fichas buscables (puro, sin red)
js/resenas-core.js         reseñas: solo borradores locales, sin red
js/estudiantes.js          UI del área estudiantil (directorio, becas, calendario, reseñas locales)
js/rutas.js                mapa TransMilenio (SVG propio, geolocalización local, cómo llegar)
data/transmilenio.json     estaciones y rutas troncales oficiales (GIS TransMilenio)
js/iconos.js               resuelve el icono por categoría desde el sprite propio
icons/categorias.svg       sprite Frutiger Aero (18 símbolos con degradado y gloss, sin librerías)
docs/captura-inicio.jpg    captura local de la página (evidencia de diseño)
manifest.webmanifest  sw.js  icons/
tests/validar.mjs          registro base: dominios, fechas, checklists, buscador
tests/validar-estudiantil.mjs  ningún número sin fuente; comparador con vacíos; reseña no remota
INFORME.md                 problema, mapa de fuentes, límites y pendientes
```

## Publicar

El repo sirve tal cual en GitHub Pages desde la raíz de la rama `main` (sin build) y en cualquier hosting estático (incluido Think4Ever/Hack4thon 2.0).

**GitHub Pages activo:** https://xaugust24.github.io/bogota-tramites-webapp/ (verificado con HTTP 200 el 2026-12-12, incluido manifiesto, service worker y datos).

## Uso responsable de la IA

Este es el texto que defiende el criterio ante el jurado (detalle en `INFORME.md` §13):

> La IA que construyó esta webapp **no genera respuestas libres sobre trámites críticos**: en tiempo de ejecución no corre ningún modelo generativo — las respuestas son fichas curadas y verificadas contra la fuente oficial (con fecha en cada una), un buscador determinista y datos públicos oficiales. Donde un requisito, costo, puntaje o fecha no consta, no se inventa: se declara el límite y se deriva al portal oficial. Opera bajo **transparencia algorítmica**: aviso explícito de prototipo en la pantalla de inicio y redirección sistemática al portal oficial sin suplantar al Estado. **Privacidad por diseño:** cero captura de datos personales reales — ningún formulario envía nada; checklist, recordatorios, reseñas locales y geolocalización viven solo en el dispositivo, sin telemetría ni cuentas. **Equidad de acceso:** optimizada para celulares básicos sin brecha tecnológica (vanilla sin librerías externas, letra y botones grandes, ~472 KB de shell, usable sin conexión y actualizable sola al reconectar).

Lee `INFORME.md` antes de reutilizar: incluye el mapa entidad → fuente verificada, los bloqueos exactos encontrados y los pendientes honestos.
