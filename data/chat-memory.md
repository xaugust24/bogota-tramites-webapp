# Memoria compartida del chat offline (conocimiento publico, identico para todos los visitantes)
# Cada bloque ## tema: es parseable por el motor. Pasos solo desde fichas verificadas del repo.
# Si un dato no esta verificado, el campo documentos dice verificar-en-fuente.
# La seccion de rutas declara el conocimiento troncal y referencia el respaldo maquina data/transmilenio.json.

## Rutas TransMilenio (conocimiento de rutas)
claves: rutas transmilenio, mapa transmilenio, portales transmilenio, troncales
entidad: TransMilenio S.A. (red troncal)
pasos:
1. La red troncal verificada tiene 172 estaciones y 126 rutas operativas en el respaldo maquina data/transmilenio.json (servicios GIS oficiales de TransMilenio en Datos Abiertos Bogota, verificados el 12/12/2026).
2. Portales principales: Portal 20 de Julio, Portal Suba, Portal El Dorado – C.C. NUESTRO BOGOTÁ, Portal 80, Portal Américas, Portal Sur - JFK Coop. Financiera, Portal Tunal, Portal Usme, Portal Norte – Unicervantes.
3. Estaciones de intercambio frecuentes (comparten rutas con estaciones de varias troncales): Concejo de Bogotá, Escuela Militar, Calle 26 Atrio, AV. El Dorado, Universidad Nacional, Prado, Pepe Sierra UTEL Universidad, Movistar Arena, Campín - UAN, Calle 127 - L'Oréal Paris, Calle 106 - Maletas Explora, Calle 100 - Marketmedios, CAD, Alcalá – Colegio S. Tomás Dominicos.
4. Alias de localidad a estacion/portal principal: Suba a Portal Suba; Bosa a Portal Sur - JFK Coop. Financiera; Kennedy a Portal Americas; Engativa a Portal 80 o Portal El Dorado (se pregunta cual); Fontibon a Portal El Dorado; Usaquen a Portal Norte - Unicervantes; Tunjuelito y Ciudad Bolivar a Portal Tunal; San Cristobal a Portal 20 de Julio; Usme a Portal Usme.
5. Ejemplo verificado del grafo: Portal Suba a Portal Sur se resuelve directo con la ruta calculada por el motor sobre data/transmilenio.json; el detalle maquina (orden de paradas por ruta) vive en ese JSON referenciado aqui.
documentos: verificar-en-fuente
canal: Troncal TransMilenio; confirma horarios, desvios y servicios en el planificador oficial antes de salir
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (estaciones y rutas troncales) en Datos Abiertos Bogota; respaldo maquina data/transmilenio.json de esta webapp

## tema: rutas-troncal-americas
claves: troncal americas, estaciones troncal americas, americas estaciones
entidad: TransMilenio S.A. (troncal Americas)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta C19): Portal Américas -> Patio Bonito -> Biblioteca Tintal -> Transversal 86 -> Banderas -> Mandalay -> AV. Américas - AV. Boyacá -> Marsella -> Pradera -> Distrito Grafiti -> Puente Aranda -> Carrera 43 - Comapan -> Zona Industrial -> CDS - Carrera 32 -> Ricaurte - CL 13 -> San Facon Carrera 22 -> De La Sabana.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Americas de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta C19) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-autonorte
claves: troncal autonorte, estaciones troncal autonorte, autonorte estaciones
entidad: TransMilenio S.A. (troncal Autonorte)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta B18): Héroes - Colmena Seguros -> Calle 85 – GATO DUMAS -> Virrey -> Calle 100 - Marketmedios -> Calle 106 - Maletas Explora -> Pepe Sierra UTEL Universidad -> Calle 127 - L'Oréal Paris -> Prado -> Alcalá – Colegio S. Tomás Dominicos -> Calle 142 -> Calle 146 -> Mazurén -> Calle 161 -> Toberin - Foundever -> Portal Norte – Unicervantes -> Calle 187 -> Terminal.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Autonorte de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta B18) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-calle-26
claves: troncal calle 26, estaciones troncal calle 26, calle 26 estaciones
entidad: TransMilenio S.A. (troncal Calle 26)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta B23): Portal El Dorado – C.C. NUESTRO BOGOTÁ -> Modelia -> Normandía -> Av. Rojas – UNISALESIANA -> El Tiempo – Cámara de Comercio de Bogotá -> Salitre El Greco - Vive Claro -> CAN - British Council -> Gobernación -> Quinta Paredes -> Corferias -> Ciudad Universitaria - Lotería de Bogotá -> Concejo de Bogotá -> Centro Memoria.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Calle 26 de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta B23) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-calle-80
claves: troncal calle 80, estaciones troncal calle 80, calle 80 estaciones
entidad: TransMilenio S.A. (troncal Calle 80)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta D21): Escuela Militar -> Carrera 47 -> Carrera 53 -> AV. 68 -> Ferias -> AV. Boyacá -> Minuto de Dios -> Granja - Kr 77 -> AV. Cali -> Carrera 90 -> Quirigua -> Portal 80.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Calle 80 de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta D21) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-caracas
claves: troncal caracas, estaciones troncal caracas, caracas estaciones
entidad: TransMilenio S.A. (troncal Caracas)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta C17): Portal Usme -> Danubio -> Molinos -> Consuelo -> Socorro -> Santa Lucía -> Calle 40 Sur -> Quiroga -> Olaya -> Restrepo -> Fucha -> Nariño -> Hortúa -> Hospital -> Tercer Milenio.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Caracas de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta C17) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-cr-7-10
claves: troncal cr 7-10, estaciones troncal cr 7-10, cr 7-10 estaciones
entidad: TransMilenio S.A. (troncal Cr 7-10)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta H83): Museo Nacional -> San Diego -> Las Nieves -> San Victorino -> Bicentenario -> San Bernardo -> Policarpa -> Ciudad Jardín - UAN -> AV. 1 Mayo -> Country Sur.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Cr 7-10 de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta H83) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-nqs
claves: troncal nqs, estaciones troncal nqs, nqs estaciones
entidad: TransMilenio S.A. (troncal NQS)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta B11): Portal Sur - JFK Coop. Financiera -> Perdomo -> CC Paseo Villa del Río - Madelena -> Sevillana -> Venecia -> Alquería -> General Santander -> NQS - Calle 38A S -> NQS - Calle 30 S -> SENA -> Santa Isabel -> Comuneros -> Ricaurte - NQS -> Paloquemao -> CAD -> AV. El Dorado -> Universidad Nacional -> Campín - UAN -> Movistar Arena -> 7 de Agosto -> AV. Chile -> Calle 75.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal NQS de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta B11) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-soacha
claves: troncal soacha, estaciones troncal soacha, soacha estaciones
entidad: TransMilenio S.A. (troncal Soacha)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta G45): San Mateo - CC Unisur -> Terreros - Hospital Cardio Vascular -> León XIII -> La Despensa -> Bosa.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Soacha de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta G45) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: rutas-troncal-suba
claves: troncal suba, estaciones troncal suba, suba estaciones
entidad: TransMilenio S.A. (troncal Suba)
pasos:
1. Estaciones en orden (secuencia de referencia de la ruta C25): San Martín -> Rionegro -> Suba - Calle 95 -> Suba - Calle 100 -> Puentelargo -> Suba - Calle 116 -> Humedal Córdoba -> Niza - Calle 127 -> Suba - AV. Boyacá -> Gratamira -> 21 Ángeles -> Suba - TV. 91 -> La Campiña -> Portal Suba.
2. Para viajar, el bot calcula la ruta concreta sobre el grafo verificado; confirma servicios y horarios en el planificador oficial.
documentos: verificar-en-fuente
canal: Troncal Suba de TransMilenio
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app
verificado: 2026-12-12
fuente: Servicios GIS oficiales de TransMilenio (ruta C25) en Datos Abiertos Bogota; detalle maquina en data/transmilenio.json

## tema: matricula-cupos
claves: matricula, matriculas, cupo escolar, cupos, inscribir colegio, colegio oficial
entidad: Secretaría de Educación del Distrito (SED)
pasos:
1. Ten a mano los datos de los documentos de identidad del estudiante y del acudiente, numero de celular y correo electronico.
2. Haz la solicitud de cupo nuevo por la pagina de matriculas de la SED citada en la fuente: es virtual, gratis y sin intermediarios.
3. Si te asignan cupo, formaliza la matricula en las fechas indicadas, virtual o presencial en el colegio asignado; sin formalizar, el cupo se libera.
4. Primera infancia (3 a 5 años): ingreso en cualquier momento del año, segun la fuente.
documentos: Datos de los documentos de identidad del estudiante y del acudiente, numero de celular y correo electronico
canal: Virtual (portal de matriculas de la SED) y formalizacion virtual o presencial en el colegio asignado
ficha: sed-matriculas-cupos
enlace: https://bogota.gov.co/mi-ciudad/educacion/como-matricularse-en-los-colegios-oficiales-de-bogota-2027-paso-paso
verificado: 2026-12-12
fuente: Nota oficial de matriculas 2027 de la SED en Portal Bogota (ficha verificada del repo)

## tema: certificado-estudios
claves: certificado de estudios, constancia de estudios, certificado del colegio
entidad: Secretaría de Educación del Distrito (SED)
pasos:
1. Ingresa a la pagina de la Secretaria de Educacion y entra a Servicio a la Ciudadania.
2. Abre el Formulario Unico de Tramites, entra a Estudiantes y elige Constancias y/o certificados de estudiantes activos.
3. Diligencia el formulario verificando todos los datos para que el certificado se expida correctamente.
documentos: verificar-en-fuente
canal: Virtual (Formulario Unico de Tramites de la SED)
ficha: est-faq-certificado-estudios
enlace: https://bogota.gov.co/mi-ciudad/educacion/como-solicitar-certificado-de-estudios-de-colegio-en-bogota-2024
verificado: 2026-12-12
fuente: Guia oficial en Portal Bogota (ficha FAQ verificada del repo)

## tema: traslados
claves: traslado, cambiar de colegio, cambio de colegio, traslado entre colegios
entidad: Secretaría de Educación del Distrito (SED)
pasos:
1. Solicita el traslado en el portal de matriculas de la SED segun disponibilidad de cupo del nuevo colegio.
2. Formaliza la matricula en el colegio donde se hara el traslado dentro de las fechas indicadas; sin formalizar, el traslado no es efectivo.
3. El traslado esta sujeto a que el estudiante apruebe el grado que cursa y a que haya cupo.
documentos: verificar-en-fuente
canal: Virtual (portal de matriculas) y formalizacion en el colegio
ficha: est-faq-traslado-colegio
enlace: https://bogota.gov.co/mi-ciudad/educacion/como-matricularse-en-los-colegios-oficiales-de-bogota-2027-paso-paso
verificado: 2026-12-12
fuente: Nota oficial de matriculas 2027 en Portal Bogota (ficha FAQ verificada del repo)

## tema: sisben
claves: sisben, encuesta sisben, clasificacion sisben, puntaje sisben
entidad: Secretaría Distrital de Planeación (SDP)
pasos:
1. Registra la solicitud de primera vez en linea (sisbensol.sdp.gov.co) o presencial en un punto de la Red CADE.
2. Ten los documentos de identidad de todos los integrantes del hogar y una copia de un recibo de servicio publico de luz o agua para validar la direccion.
3. La unica manera de estar registrado es la visita en la que se aplica la encuesta.
documentos: Documento de identidad vigente de todos los integrantes del hogar, copia de recibo de servicio publico de luz o agua, datos de contacto
canal: Virtual (sisbensol.sdp.gov.co) o presencial en Red CADE; la encuesta se aplica en visita al hogar
ficha: sisben-sdp-metodologia-4
enlace: https://www.sdp.gov.co/gestion-estudios-estrategicos/sisben/metodologia-4
verificado: 2026-12-12
fuente: Registro verificado de fuentes Bogota (ficha SISBEN IV, SDP)

## tema: salud-afiliacion
claves: afiliacion salud, afiliarme a salud, cita medica, hospital, eps, capital salud
entidad: Secretaría Distrital de Salud / Capital Salud
pasos:
1. Si necesitas afiliacion al sistema de salud, solicita primero la encuesta SISBEN IV como en la ficha de SISBEN.
2. Para citas y servicios como afiliado, entra al portal de tu EPS (por ejemplo Capital Salud) y sigue la opcion que necesitas.
3. El tramite de encuesta SISBEN es gratuito y sin intermediarios, segun la fuente.
documentos: Datos de identificacion de los integrantes del hogar y de la vivienda que habitan
canal: Virtual y presencial segun el servicio, en la fuente
ficha: capital-salud-eps
enlace: https://www.capitalsalud.gov.co/
verificado: 2026-12-12
fuente: Portal Bogota (encuesta SISBEN y afiliacion) y portal de Capital Salud (fichas verificadas del repo)

## tema: subsidios-integracion
claves: subsidio, subsidios, comedor comunitario, comedores, adulto mayor, integracion social, sdis
entidad: Secretaría Distrital de Integración Social (SDIS)
pasos:
1. Entra al portal de la SDIS y ubica el programa que buscas (subsidios y transferencias, comedores comunitarios, adulto mayor).
2. Confirma requisitos vigentes, sede y horarios en la fuente antes de desplazarte: los programas cambian y esta webapp no inscribe a ninguno.
documentos: verificar-en-fuente
canal: Verificar programa, sede y horario en la fuente
ficha: sdis-integracion-social
enlace: https://www.integracionsocial.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de la SDIS (ficha verificada del repo)

## tema: comparendos
claves: comparendo, comparendos, fotomulta, multa de transito, pagar comparendo
entidad: Secretaría Distrital de Movilidad (SDM)
pasos:
1. En la pagina oficial elige consultar con numero de documento o con la placa del vehiculo.
2. Entra al detalle del comparendo para ver el valor actualizado y las opciones de pago.
3. Paga en linea por PSE desde el enlace oficial, o descarga el volante de pago para cancelarlo en los puntos presenciales autorizados que la fuente indica.
documentos: Numero de documento o placa del vehiculo para consultar (segun la ficha: pasos de consulta, no requisitos fijados)
canal: Virtual (consulta y pago en linea) o presencial en puntos autorizados segun la fuente
ficha: sdm-comparendos
enlace: https://www.movilidadbogota.gov.co/consulta-de-comparendos
verificado: 2026-12-12
fuente: Pagina oficial de consulta de comparendos de la SDM (ficha verificada del repo)

## tema: pico-placa
claves: pico y placa, pico placa, restriccion vehicular
entidad: Secretaría Distrital de Movilidad (SDM)
pasos:
1. Consulta en la pagina oficial el calendario vigente de pico y placa y la normativa citada por la SDM.
2. Revisa si tu caso esta entre los vehiculos exceptuados publicados por la SDM antes de asumir que puedes circular.
documentos: verificar-en-fuente
canal: Virtual (consulta en la pagina oficial)
ficha: sdm-pico-y-placa
enlace: https://www.movilidadbogota.gov.co/pico-y-placa
verificado: 2026-12-12
fuente: Pagina oficial de pico y placa de la SDM (ficha verificada del repo)

## tema: tullave
claves: tullave, tu llave, tarjeta transmilenio, personalizar tarjeta
entidad: TransMilenio S.A.
pasos:
1. Para personalizarla presencialmente: acercate a un punto de personalizacion, presenta tu documento de identificacion y completa el formulario.
2. La personalizacion virtual se inicia en tullaveplus.gov.co segun la fuente; al terminar debes acercarte a una taquilla para finalizar el proceso.
3. La tarjeta basica se adquiere en estaciones y portales, sin datos personales.
documentos: Documento de identificacion para personalizarla
canal: Presencial en puntos de personalizacion y virtual para iniciar el proceso, segun la fuente
ficha: transmilenio-tullave
enlace: https://www.transmilenio.gov.co/viaje-en-transmi/tullave/que-es-la-tarjeta-tullave
verificado: 2026-12-12
fuente: Pagina oficial de TuLlave de TransMilenio (ficha verificada del repo)

## tema: rit
claves: rit, registro de informacion tributaria, certificado rit, copia del rit
entidad: Secretaría Distrital de Hacienda (SDH)
pasos:
1. Ten el documento de identidad del solicitante (extranjeros: cedula de extranjeria o pasaporte vigente).
2. Descarga el formato de solicitud de registro y/o novedades RIT de la pagina oficial.
3. Para copia o certificado: desde la Oficina Virtual, opcion Mi RIT / Certificacion RIT. Si actua un tercero, adjunta carta de autorizacion y poder segun corresponda.
documentos: Documento de identidad del solicitante y formato de solicitud de registro/novedades RIT descargado de la pagina oficial
canal: Virtual (Oficina Virtual) y presencial segun el tramite, en la fuente
ficha: sdh-rit
enlace: https://www.haciendabogota.gov.co/es/sdh/requisitos-para-solicitar-o-actualizar-el-rit
verificado: 2026-12-12
fuente: Pagina oficial de requisitos RIT de la SDH (ficha verificada del repo)

## tema: impuestos
claves: impuestos bogota, predial, ica, oficina virtual hacienda, pagar impuestos
entidad: Secretaría Distrital de Hacienda (SDH)
pasos:
1. Entra al portal de la SDH y sigue el impuesto o servicio que necesitas usando solo sus canales oficiales.
2. Ten en cuenta que los tramites con cuenta se hacen solo en la Oficina Virtual oficial; esta webapp no recauda ni paga impuestos.
documentos: verificar-en-fuente
canal: Virtual (Oficina Virtual) y presencial en puntos de atencion, en la fuente
ficha: sdh-hacienda
enlace: https://www.haciendabogota.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de la SDH (ficha verificada del repo)

## tema: cedula
claves: cedula, registro civil, tarjeta de identidad, duplicado cedula
entidad: Registraduria Nacional del Estado Civil
pasos:
1. Entra al portal oficial de servicios de la Registraduria y sigue el tramite exacto que necesitas.
2. Crea tu cuenta solo en ese portal oficial; nunca en enlaces de mensajes.
documentos: verificar-en-fuente
canal: Virtual (portal de servicios, con cuenta oficial) y presencial en registradurias, segun el tramite
ficha: registraduria-cedula
enlace: https://www.registraduria.gov.co/-Servicios-a-la-ciudadania-.html
verificado: 2026-12-12
fuente: Portal oficial de la Registraduria localizado en busqueda oficial (su portal responde 403 a verificacion automatizada; nota visible en la ficha)

## tema: rut-dian
claves: rut, dian, nit, declaracion de renta
entidad: Dirección de Impuestos y Aduanas Nacionales (DIAN)
pasos:
1. Entra al portal oficial de la DIAN y sigue el servicio que necesitas con tu cuenta oficial.
2. Los tramites con cuenta o pago se hacen solo en ese portal; aqui solo te oriento.
documentos: verificar-en-fuente
canal: Virtual (portal y cuenta oficial) y presencial segun el servicio, en la fuente
ficha: dian-colombia
enlace: https://www.dian.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de la DIAN (ficha verificada del repo)

## tema: pensiones
claves: pension, pensiones, colpensiones, historia laboral, jubilacion
entidad: Colpensiones
pasos:
1. Entra al portal oficial de Colpensiones y sigue el servicio que necesitas (afiliacion, historia laboral o pension).
2. Las consultas con cuenta se hacen solo en su portal oficial o puntos de atencion.
documentos: verificar-en-fuente
canal: Virtual y presencial segun el servicio, en la fuente
ficha: colpensiones
enlace: https://www.colpensiones.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de Colpensiones (ficha verificada del repo)

## tema: formacion-empleo-sena
claves: sena, cursos gratis, formacion tecnico, tecnólogo, tecnólogo, empleo sena, agencia de empleo
entidad: SENA
pasos:
1. Consulta la oferta vigente de programas tecnicos, tecnologicos y complementarios en el portal del SENA.
2. Confirma duracion, modalidad y convocatoria de cada oferta en la fuente antes de inscribirte; esta webapp no fija ninguna.
3. Para ofertas laborales, usa la Agencia Publica de Empleo del SENA y el portal oficial enlazado.
documentos: verificar-en-fuente
canal: Virtual y presencial segun la oferta, en la fuente
ficha: est-cursos-cortos-sena
enlace: https://www.sena.edu.co/
verificado: 2026-12-12
fuente: Portal oficial del SENA y Agencia Publica de Empleo (fichas verificadas del repo)

## tema: vivienda-habitat
claves: vivienda, subsidio de vivienda, casa propia, habitat, mejoramiento de vivienda
entidad: Secretaría Distrital del Hábitat
pasos:
1. Entra al portal de la Secretaria del Habitat y confirma si hay programas o convocatorias abiertas para Bogota.
2. Verifica requisitos, fechas y puntos de atencion en la fuente antes de postularte; no pagues a intermediarios por informacion que es publica.
documentos: verificar-en-fuente
canal: Verificar programa y convocatoria en la fuente
ficha: habitat-vivienda
enlace: https://www.habitatbogota.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de la Secretaria del Habitat (ficha verificada del repo)

## tema: catastro-chip
claves: catastro, chip, certificado catastral, avaluo, predio
entidad: Unidad Administrativa Especial Catastro Distrital
pasos:
1. Entra al portal de Catastro Bogota y sigue el tramite o certificado que necesitas con el CHIP o la direccion del predio.
2. Los certificados se expiden en los canales oficiales de Catastro; confirma requisitos en la fuente.
documentos: verificar-en-fuente
canal: Virtual y presencial segun el tramite, en la fuente
ficha: catastro-bogota
enlace: https://www.catastrobogota.gov.co/
verificado: 2026-12-12
fuente: Portal oficial de Catastro Bogota (ficha verificada del repo)

## tema: cade-supercade
claves: cade, supercade, red cade, punto de atencion presencial, hacer un tramite presencial
entidad: Secretaría General de la Alcaldía Mayor de Bogotá (Red CADE)
pasos:
1. Ubica el CADE o SuperCADE mas cercano en la lista oficial y el Geovisor de Portal Bogota (direccion y horarios de cada punto).
2. La Red CADE atiende de lunes a viernes de 7:00 a. m. a 4:30 p. m.; los SuperCADE tambien los sabados de 8:00 a. m. a 12:00 m., segun la fuente.
3. Si tienes preguntas sobre servicios o entidades disponibles, llama a la Linea 195 (orientacion 24 horas segun la fuente).
documentos: verificar-en-fuente
canal: Presencial (Red CADE/SuperCADE) y telefonico (Linea 195)
enlace: https://bogota.gov.co/mi-ciudad/gestion-publica/conoce-la-ubicacion-de-los-cade-y-supercade-de-bogota-para-tramites
verificado: 2026-12-12
fuente: Portal Bogota, nota oficial de ubicacion CADE/SuperCADE (22 puntos: 13 CADE y 9 SuperCADE, julio 2026)

## tema: linea195-sdqs
claves: linea 195, sdqs, bogota te escucha, peticiones, quejas, reclamos, derechos de peticion
entidad: Alcaldía Mayor de Bogotá (Linea 195 / SDQS)
pasos:
1. Para orientacion general de tramites ciudad, llama gratis a la Linea 195 en Bogota.
2. Para peticiones, quejas, reclamos o sugerencias ante entidades distritales, entra al canal oficial Bogota te escucha (SDQS) desde bogota.gov.co.
documentos: verificar-en-fuente
canal: Telefonico (Linea 195) y virtual (SDQS / Bogota te escucha)
enlace: https://bogota.gov.co/servicios/bogota-te-escucha/
verificado: 2026-12-12
fuente: Portal Bogota (servicio Bogota te escucha verificado HTTP 200 en esta corrida) y nota oficial CADE/SuperCADE sobre la Linea 195

## tema: localidades
claves: localidades, alcaldia local, alcaldias locales, que localidades hay
entidad: Alcaldía Mayor de Bogotá (20 localidades)
pasos:
1. Bogota tiene 20 localidades: Usaquen, Chapinero, Santa Fe, San Cristobal, Usme, Tunjuelito, Bosa, Kennedy, Fontibon, Engativa, Suba, Barrios Unidos, Teusaquillo, Los Martires, Antonio Narino, Puente Aranda, La Candelaria, Rafael Uribe Uribe, Ciudad Bolivar y Sumapaz.
2. Cada localidad tiene su alcaldia local; ubicala en Mapas Bogota o en la pagina oficial de localidades de Portal Bogota.
documentos: verificar-en-fuente
canal: Virtual (Portal Bogota) y presencial en alcaldias locales
enlace: https://bogota.gov.co/mi-ciudad/localidades
verificado: 2026-12-12
fuente: Portal Bogota, pagina oficial Localidades de Bogota (20 localidades)

## tema: sitios-seguros
claves: es seguro, sitio seguro, enlace seguro, me pidieron plata, me pidieron dinero, me llego un mensaje, mensaje sospechoso, donde verifico si es oficial, verificar si es oficial, me estafaron, suplantacion, phishing
entidad: Canales oficiales de verificacion (Portal Bogota / Gov.co / Policia Nacional)
pasos:
1. No abras el enlace sospechoso. Escribe a mano la direccion oficial: un sitio oficial colombiano de una entidad termina en .gov.co, sin guiones raros ni terminaciones parecidas (.com/.co que imitan a la entidad).
2. Entra siempre desde bogota.gov.co/servicios o desde gov.co, nunca desde enlaces de mensajes, WhatsApp, redes sociales o acortadores.
3. Desconfia de urgencias falsas (te quito el cupo hoy), de quien cobre por tramites gratuitos o pida claves, codigos, fotos de documentos o pagos por fuera del portal oficial. El pago PSE solo se hace dentro de la pagina oficial.
4. Yo no puedo auditar un enlace concreto ni asegurarte que es seguro: verifica el dominio letra por letra y entra al portal oficial por tu cuenta.
5. Si crees que diste datos o una clave, no uses el enlace sospechoso: cambia tu clave entrando directamente al portal oficial que conozcas, y reporta el incidente en el CAI Virtual de la Policia Nacional.
documentos: verificar-en-fuente
canal: Verificacion en bogota.gov.co/servicios y gov.co; reporte de delitos informaticos en el CAI Virtual de la Policia Nacional (https://www.policia.gov.co/ciberseguridad)
enlace: https://www.policia.gov.co/ciberseguridad
verificado: 2026-12-12
fuente: Policia Nacional de Colombia, Ciberseguridad y CAI Virtual (paginas oficiales verificadas en esta corrida); Portal Bogota y Gov.co como puertas oficiales
