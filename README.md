# Bogotá en una webapp

Webapp **estática** (HTML/CSS/JS vanilla, sin build ni dependencias externas) que reúne los trámites y servicios de Bogotá en un solo buscador pensado para un celular de gama baja: letra y botones grandes, tema oscuro, sin fuentes ni librerías externas, sin telemetría ni rastreadores.

**Orienta y deriva al portal oficial. Nunca pide documentos, claves ni datos personales.** El trámite lo hace la persona, en la entidad.

## Qué incluye

- **Buscador único en español** (`sisben`, `cupo escolar`, `comparendo`, `TuLlave`, `RIT`, `cédula`…), sin importar tildes ni mayúsculas.
- **30 fichas** de entidades distritales y nacionales frecuentes (Salud, SISBEN/SDP, Educación SED, Integración Social, Movilidad SDM + TransMilenio/TuLlave, Hacienda SDH, Hábitat, Ambiente, Catastro/IDECA/Mapas y Registraduría, DIAN, Colpensiones, SENA), cada una con entidad, resumen, canal, fecha de verificación y enlace oficial.
- **Checklist real solo donde se verificó** en la página oficial (SISBEN ×4, matrículas SED, pico y placa, comparendos, TuLlave y RIT). Donde no se pudo verificar línea por línea, la ficha dice «verificar en la fuente» y **no inventa requisitos**.
- **Detalle por trámite** con checklist marcable y recordatorio de fecha guardados **solo en el navegador** (localStorage). Nada sale del celular.
- **Panel de Datos Abiertos de Bogotá**: consulta la API CKAN oficial (`package_search`) desde el navegador y, si no responde, usa un snapshot estático incluido y rotulado con su fecha. La API hoy no emite cabecera CORS, así que en el navegador el panel mostrará el respaldo rotulado; ver `INFORME.md`.
- **PWA instalable**: `manifest.webmanifest`, service worker de shell (offline básico tras la primera visita) e iconos SVG/PNG 192/512 generados localmente.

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
node --check sw.js
node tests/validar.mjs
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
data/datos-abiertos-snapshot.json  respaldo CKAN del 2026-12-12
manifest.webmanifest  sw.js  icons/
tests/validar.mjs
INFORME.md                 problema, mapa de fuentes, límites y pendientes
```

## Publicar

El repo sirve tal cual en GitHub Pages desde la raíz de la rama `main` (sin build) y en cualquier hosting estático (incluido Think4Ever/Hack4thon 2.0).

**GitHub Pages activo:** https://xaugust24.github.io/bogota-tramites-webapp/ (verificado con HTTP 200 el 2026-12-12, incluido manifiesto, service worker y datos).

Lee `INFORME.md` antes de reutilizar: incluye el mapa entidad → fuente verificada, los bloqueos exactos encontrados y los pendientes honestos.
