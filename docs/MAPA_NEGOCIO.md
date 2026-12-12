# Mapa del negocio frente al código — INGELOP_EIRL

**Fecha:** 2026-12-11 · **Rama:** `mejoras-ux-negocio` · **Modo:** solo lectura (este documento es el único archivo nuevo).
**Fuentes:** `backend/prisma/schema.prisma`, los módulos de `backend/src/modules`, `frontend/src`, `web/` y `web/includes/config.php` (ficha SUNAT/RNP de setiembre de 2026). No se consultó SUNAT, OSCE ni SEACE.
**Cómo se verificó:** cada evidencia se leyó en el archivo y la línea citados. Hubo dos inventarios delegados a Antigravity (web/ y esquema frente a D1–D9); sus datos se comprobaron uno por uno antes de usarlos y se corrigieron dos (ver §11). Los clics se midieron con Playwright headless (Chromium 1248) sobre la intranet local con los datos del seed, a 1440 y 375 px, sin crear ni modificar datos.

Leyenda de estado: **existe** = modelo, API y pantalla; **parcial** = falta una de esas piezas o la regla; **no existe** = no hay nada en el código.
Todo lo que no está en el código ni en la ficha va marcado como **[por confirmar con la empresa]**.

---

## 0. Corrección de la hipótesis en una línea por dominio

| Dominio | Lo que dice el código |
|---|---|
| D1 Captación | Solo existen los mensajes de la web. No hay oportunidades públicas ni regla RNP. |
| D2 Cotización | **No existe.** La cotización vive en la nota libre del mensaje («Se envió la cotización el 20/10», `MensajesPage.tsx:317`). |
| D3 Contrato | El contrato es el `Proyecto` mismo (`montoContrato`, fechas); no tiene número ni fecha de firma. Fianzas y cobros sí cuelgan del proyecto. |
| D4 Ejecución | Es la parte más madura: etapas con revisión interna, planos con versiones, presupuestos con partidas, entregables y documentos. Falta la supervisión (informes y valorizaciones). |
| D5 Relación contractual | Existe casi completa (observaciones, correspondencia, ampliaciones). La penalidad se calcula en el navegador con **constantes fijas**. |
| D6 Cobranza | Existe (cobros y cartas fianza con renovación). El 12 % de detracción está **fijo en el frontend**; el cobro no se enlaza al entregable. |
| D7 Rentabilidad | Parcial: margen = contrato − gastos de obra. No hay costo previsto, así que no hay desviación. |
| D8 Capacidad para postular | **No existe** en la intranet. Las especialidades RNP están fijas en PHP. |
| D9 Web | Existe y es amplia (15 temas, CMS). El formulario no califica la solicitud y los proyectos realizados no tienen especialidad. |

---

## D1. Captación

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Oportunidad pública (convocatoria, entidad, objeto, valor referencial, fechas de consultas/presentación/buena pro, especialidad y categoría exigidas) | no existe | `schema.prisma` no tiene modelo de convocatoria ni de proceso; el único origen comercial es `MensajeContacto` (`schema.prisma:656-676`) | Falta el modelo, su calendario y sus avisos. |
| Oportunidad privada desde la web | existe | `MensajeContacto` con `tipo` CONTACTO / CONSULTA_TECNICA (`schema.prisma:643-646`, `:663`), `entidad` y `servicioSlug` (`:664-665`); alta pública en `contacto.service.ts:15-32` con campo trampa (`:16`) | No guarda tipo de cliente, ubicación, plazo ni adjuntos (ver D9). |
| Seguimiento del mensaje | parcial | `EstadoMensaje` NUEVO → RESPONDIDO → ARCHIVADO (`schema.prisma:649-653`), `nota` interna (`:669`), cambio de estado en `contacto.service.ts:104-118` | El seguimiento comercial se escribe en texto libre; no hay «convertir en cotización». |
| Contacto directo (llamada, referido) | no existe | Solo se crea `Cliente` (`schema.prisma:358-370`) o `Proyecto`; no hay registro de oportunidad sin mensaje | Falta poder registrar una oportunidad a mano. |
| Regla «solo postular si la especialidad y la categoría del RNP alcanzan» | no existe | El RNP vive como constante PHP `ESPECIALIDADES_OSCE` (`web/includes/config.php:54-65`); en la API solo está el enum `RubroObra` sin categoría (`schema.prisma:97-103`) | Falta guardar la categoría (A/B/C) por especialidad en la base y validar contra lo exigido. Los límites de monto por categoría **[por confirmar con la normativa vigente: Ley 32069 y su reglamento]**. |

## D2. Cotización o propuesta

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Entidad Cotización / Propuesta | no existe | Ningún modelo en `schema.prisma`; `grep cotizaci` solo encuentra textos de ayuda (`MensajesPage.tsx:317`, `AyudaPage.tsx:151`) | Falta el modelo completo. |
| Términos de referencia del cliente (archivo) | no existe | El formulario web no acepta archivos (`web/includes/contacto-form.php:17-66`, sin `type="file"`) | Falta adjunto en el mensaje y en la cotización. |
| Propuesta técnica (equipo clave, plan, experiencia) | no existe | No hay modelo de personal ni de experiencia (ver D8) | Depende de D8. |
| Propuesta económica con GG, utilidad e IGV | parcial (reutilizable) | `Presupuesto` ya calcula costo directo + GG + utilidad + IGV con porcentajes por documento (`schema.prisma:555-570`, `:563-565`; `presupuestos.service.ts:37-44`) | Es el presupuesto **de obra** del expediente, no los honorarios de la consultora. El cálculo se puede reutilizar para las partidas de honorarios. |
| Plazo, forma de pago por hitos, validez | no existe | — | Falta. |
| Versiones | no existe (patrón disponible) | `Presupuesto.version` (`schema.prisma:560`) y `PlanoVersion` (`:537-551`) muestran el patrón | Falta para la cotización. |
| Estados borrador → enviada → en evaluación → ganada / perdida / desierta / vencida y motivo de pérdida | no existe | — | Falta la máquina de estados. |
| Tasa de éxito, monto cotizado frente a ganado | no existe | `dashboardGeneral` no tiene datos comerciales (`dashboard.service.ts:124-268`) | Falta. |

## D3. Contrato

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Contrato | parcial | El `Proyecto` hace de contrato: `montoContrato` (`schema.prisma:382`), `fechaInicio` / `fechaFin` (`:380-381`), `clienteId` (`:375`), `tipoServicio` y `rubro` (`:377-378`) | Sin número de contrato, fecha de firma, procedimiento de origen ni cotización de origen. |
| Convertir cotización ganada en proyecto | no existe | `ProyectoForm.tsx:123-174`: el proyecto se crea a mano con 10 campos | Falta copiar cliente, monto, plazo, entregables, cronograma de pagos y equipo. |
| Garantía de fiel cumplimiento y de adelanto | existe | `TipoGarantia` FIEL_CUMPLIMIENTO / ADELANTO / OTRA (`schema.prisma:198-202`), `CartaFianza` → `Proyecto` (`:211-232`) | Sin vínculo con el adelanto que garantiza ni con su amortización. |
| Adelantos | parcial | Solo como un `Cobro` cuyo concepto dice «Adelanto» (seed: `prisma/seed.ts:447`); `CobroModal.tsx:102` lo menciona en el texto | Sin tipo «adelanto», sin amortización en los cobros siguientes. |
| Relación Proyecto – CartaFianza – Cobro | existe | Ambos cuelgan de `Proyecto` con `onDelete: Cascade` (`schema.prisma:180`, `:214`); la API es solo de jefatura (`cobros.routes.ts:18-35`) | La carta y el cobro no se relacionan entre sí. |
| Monto vigente del contrato (adicionales, deductivos) | no existe | `resumir()` marca «sinProgramar negativo: ¿adicionales?» (`cobros.service.ts:71`) | Falta registrar adicionales y deductivos **[por confirmar con la empresa si aplican a consultorías]**. |

## D4. Ejecución por tipo de servicio

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Etapas PREINVERSION → EXPEDIENTE_TECNICO → SUPERVISION → LIQUIDACION | existe | `TipoEtapa` (`schema.prisma:71-76`), `Etapa` única por proyecto y tipo (`:787-808`); para iniciar la siguiente, la anterior debe estar aprobada (`etapas.service.ts:66-77`) | El diseño privado no encaja en estas cuatro etapas (ver abajo). |
| Ciclo de revisión EN_ELABORACION → EN_REVISION → OBSERVADO → APROBADO | existe (interno) | `EstadoEtapa` (`schema.prisma:80-85`); solo el equipo envía a revisión (`etapas.service.ts:106-111`); la jefatura aprueba u observa (`:116-132`) | Es la revisión **de la jefatura**, no de la entidad. La revisión de la entidad va por `ObservacionEntidad` (D5) y no cambia el estado del entregable. |
| Productos por especialidad | parcial | `Especialidad` (`schema.prisma:116-126`) solo en `Plano.especialidad` (`:525`) | `Entregable` no tiene especialidad (`:589-602`); no se pueden pactar honorarios por especialidad. |
| Planos con versiones | existe | `Plano` + `PlanoVersion` con revisión A, B, C (`schema.prisma:519-551`); subir versión lo pasa a EN_REVISION (`planos.service.ts:119`) | — |
| Metrados y presupuesto | existe | `Presupuesto` / `PartidaPresupuesto` con metrado y precio unitario (`schema.prisma:555-585`) | — |
| Cronograma | parcial | `Sprint` / `Actividad` con avance (`schema.prisma:420-443`), pestaña «Cronograma y tareas» (`ProyectoPage.tsx:127`) | Es el cronograma interno del equipo, no el cronograma de obra del expediente (que se sube como documento, `CategoriaDocumento.CRONOGRAMA`, `schema.prisma:92`). |
| Entregables con fecha límite | existe | `Entregable` con `EstadoRevision`, `fechaLimite`, `fechaEntrega`, responsable (`schema.prisma:589-602`); cambio de estado en línea solo para la jefatura (`EntregablesTab.tsx:100-112`) | No guarda la fecha de presentación a la entidad ni la conformidad; no se enlaza con el cobro. |
| Supervisión: informes mensuales y valorizaciones | no existe | Solo como texto de la web: «Control de calidad y valorizaciones», «Informes mensuales a la entidad» (`backend/src/data/serviciosIniciales.ts:26`) | Falta el modelo **[por confirmar con la empresa: formato del informe mensual y si se valoriza la obra o el servicio de supervisión]**. |
| Diseño privado: anteproyecto → proyecto → licencia | no existe | `TipoServicio.DISENO_ARQUITECTONICO` / `DISENO_ESTRUCTURAL` (`schema.prisma:108-109`) sin etapas propias; la web lo ofrece (`config.php:76`) | Falta un juego de etapas para diseño privado **[por confirmar con la empresa]**. |

## D5. Relación contractual

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Observaciones de la entidad con plazo | existe | `ObservacionEntidad` con `fechaLimite`, responsable, etapa y carta de respuesta (`schema.prisma:245-269`); `diasParaVencer` (`contrato.service.ts:48-51`); el equipo solo avanza estado y respuesta (`contrato.service.ts:110-115`) | Solo se listan por proyecto (`contrato.routes.ts:27`): **no hay vista global** (ver tarea 5). No se enlaza al entregable observado. |
| Correspondencia enviada y recibida | existe | `Correspondencia` con archivo, respuesta a otra y correlativo sugerido `NNN-AAAA` (`schema.prisma:277-300`; `contrato.service.ts:175-181`) | — |
| Ampliaciones de plazo | existe | `AmpliacionPlazo` SOLICITADA → APROBADA / DENEGADA (`schema.prisma:302-324`); aprobar corre `fechaFin` en una transacción (`contrato.service.ts:259-277`) | — |
| Penalidad por mora | parcial | Calculadora en el navegador (`PlazoTab.tsx:143-165`) con **constantes fijas**: 0.10, F = 0.40 (≤ 60 días) / 0.25, tope del 10 % (`PlazoTab.tsx:159-163`); el monto descontado se anota en `Cobro.penalidad` (`schema.prisma:184`) | Hay que llevar la fórmula y los porcentajes a parámetros configurables **[por confirmar con la normativa vigente: Ley 32069 y su reglamento]**. |
| Conformidad del servicio | no existe | — | Falta fecha y documento de conformidad por entregable o por contrato (también es la constancia que acredita experiencia, D8). |

## D6. Facturación y cobranza

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Cobro PROGRAMADO → FACTURADO → COBRADO / ANULADO | existe | `EstadoCobro` (`schema.prisma:169-174`), `Cobro` (`:177-196`); exige comprobante y fechas coherentes (`cobros.service.ts:28-38`) | — |
| Cobro por entregable aprobado | parcial | El vínculo es solo el texto del concepto («Primer entregable – 30 %», `schema.prisma:181`) | Falta `entregableId` en `Cobro` y el aviso «entregable aprobado sin facturar». |
| Detracción | parcial | Se guarda como monto (`schema.prisma:183`); el botón calcula **12 % fijo** redondeado (`CobroModal.tsx:40-41`, `:143`); el seed usa 12 % (`seed.ts:447-451`: 4 440 / 37 000) | Llevar el porcentaje a un parámetro configurable **[por confirmar con la empresa y la tabla vigente de SUNAT]**. |
| Vista de toda la empresa | existe | `/cobros` y `/cartas-fianza` con resumen (`cobros.service.ts:118-146`); página Cobranzas (`App.tsx:96`) | El texto dice «Recursos → Cobros y garantías», pero la pestaña se llama «Dinero» (`CobranzasPage.tsx:79` frente a `ProyectoPage.tsx:118`). |
| Cartas fianza: vencimiento, renovación, devolución, ejecución | existe | `EstadoGarantia` (`schema.prisma:204-209`), renovación atómica y enlazada (`cobros.service.ts:197-221`), deshacer renovación (`:224-231`) | Sin filtro por mes; aviso a 15 días fijo (`notificaciones.service.ts:18`). |
| Amortización de adelantos | no existe | — | Falta (ver D3). |
| Avisos de cobranza | existe | Factura sin cobrar > 30 días y programado vencido sin facturar (`notificaciones.service.ts:19`, `:219-248`) | Días fijos en el código. |

## D7. Rentabilidad

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Gastos por proyecto y de la empresa | existe | `Gasto` con `proyectoId` opcional (`schema.prisma:469-482`), importación desde Excel reversible (`:485-500`) | — |
| Margen por proyecto | parcial | `margen = montoContratado − gastoTotal` y `sobrepresupuesto` (`dashboard.service.ts:232`, `:260`) | Mide contra el contrato, no contra lo cobrado ni contra un costo previsto. Las horas y el costo por hora del personal se **quitaron a propósito** (`migrations/20261204230000_quitar_costo_hora_personal`, `20261124220000_quitar_honorarios_gastos`). |
| Desviación (previsto frente a real) | no existe | No hay costo previsto por proyecto | Falta el costo previsto (puede venir de la cotización ganada). |
| Prorrateo de gastos de la empresa | no existe | Se suman aparte y «no se restan del margen» (`dashboard.service.ts:239`) | **[por confirmar con la empresa]** si quieren margen neto con prorrateo. |

## D8. Capacidad para postular

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| Experiencia acreditada (conformidades, constancias por especialidad y monto) | no existe | `ProyectoWeb` es solo vitrina: título, cliente, año, servicio en texto libre, sin monto ni especialidad ni enlace a `Proyecto` (`schema.prisma:692-708`) | Falta el registro de experiencia con su documento. |
| Personal clave con colegiatura y habilitación | no existe (**se quitó a propósito**) | `Usuario` solo tiene nombre, correo y rol (`schema.prisma:136-164`). Hubo `Trabajador`, `Asignacion` y `RegistroHoras`; se borraron con el comentario «El personal (profesionales, su asignación a proyectos y sus horas) se gestiona fuera de la intranet» (`backend/prisma/migrations/20261205030000_quitar_personal/migration.sql:1-4`; commit `0791367`). La web habla de «Arquitectos colegiados» CAP / CIP (`web/temas/corporativo-pro/inicio.php:91`) | Volver a guardar profesionales contradice esa decisión. Solo cabría un registro mínimo de habilitaciones para las propuestas, sin horas ni asignaciones **[por confirmar con la empresa]**. |
| Vigencia del RNP por especialidad y categoría | no existe en la base | Constante PHP con 5 especialidades y categorías C, C, B, A, A (`web/includes/config.php:54-65`) | Pasarla a la base para usarla en la intranet, en la regla de D1 y en la web. Fecha de vigencia del RNP **[por confirmar con la empresa]**. |
| Documentos de la empresa (ficha RUC, vigencia de poder, constancias) | no existe | `Documento` exige proyecto y etapa (`schema.prisma:820-840`) | Falta un archivo de documentos de la empresa con vencimiento. |
| Alertas de vencimiento | no existe | El mantenimiento de avisos solo cubre entregables, fianzas, cobros y observaciones (`notificaciones.service.ts:136-139`) | Falta sumar habilitaciones, RNP y documentos. |

## D9. Web pública como canal comercial

| Concepto | Estado | Evidencia archivo:línea | Brecha |
|---|---|---|---|
| CTA «Solicitar cotización» | parcial | En la cabecera de un tema (`web/temas/corporativo-pro/cabecera.php:43`) y en la portada base («Solicitar una cotización», `web/temas/base/inicio.php:17`), ambos a `contacto.php` | Lleva al formulario genérico. |
| Formulario calificado | parcial | Campos: nombre, entidad, correo, teléfono, tipo de consulta, servicio, mensaje y campo trampa (`web/includes/contacto-form.php:17-66`); mismas reglas en la API (`contacto.schema.ts:10-35`) | Sin tipo de cliente, ubicación, plazo ni adjunto de TDR. El placeholder pide esos datos en texto libre (`contacto-form.php:66`). |
| Páginas de servicio con entregables | parcial | Los servicios tienen `items` (`schema.prisma:632`) y se muestran como lista desplegable en una sola página con anclas (`web/temas/base/servicios.php:46-81`) | No hay página por servicio. |
| Proyectos realizados filtrables por especialidad | parcial | Filtro solo en el tema `portafolio` (`web/temas/portafolio/partes/obras.php:12-28`) y por palabras clave del título (`config.php:200-214`), porque `ProyectoWeb` no tiene especialidad (`schema.prisma:692-708`) | Falta el campo y el filtro en el tema base. |
| Bloque de credibilidad (RNP, categorías, RUC) | parcial | RUC en el pie de todas las páginas (`web/temas/base/pie.php:19`) y en Nosotros (`nosotros.php:76`); especialidades RNP en la portada (`inicio.php:79-100`) | No hay bloque CMS de credibilidad (`web/includes/cms.php:150` solo admite texto, servicios, portafolio y contacto). |
| Cifras de la web | **riesgo** | «90 % conformidad en entregables» (`web/temas/base/nosotros.php:37`) y «17+ expedientes y estudios» (`web/temas/base/inicio.php:36`) están fijas en el código | No salen de datos. **[por confirmar con la empresa]**; propuesta: derivarlas del registro de experiencia (D8). No se tocan sin aprobación. |

---

## 10. Costo en clics de cinco tareas (jefatura, intranet local, datos del seed)

Medido desde Inicio con la sesión iniciada. A 375 px, abrir el menú cuenta como un clic. «Campos» son datos que se escriben a mano. Recorrido: `scratchpad/clics.cjs` (fuera del proyecto).

| # | Tarea | Recorrido actual | Clics 1440 / 375 | Campos a mano | Observaciones |
|---|---|---|---|---|---|
| 1 | Convertir un mensaje de la web en una cotización | No existe la cotización. Hoy: panel **Página web** → Mensajes → abrir mensaje → anotar «cotización enviada» en la nota → panel **Gestión** → Clientes → Nuevo cliente → Guardar | 3 / 4 hasta leer el mensaje; ~10 / 12 con el cliente | 7 del cliente (`ClientesPage.tsx:234-252`) + la nota | Mensajes y Clientes están en paneles distintos (`AppLayout.tsx:99`, `:104`). Los datos del mensaje se copian a mano. |
| 2 | Pasar de cotización a proyecto | No existe. Hoy: Proyectos → Nuevo proyecto → 10 campos → Guardar; luego cargar entregables y cada cobro por separado | 3 + 4 por entregable + 4 por cobro | 10 (`ProyectoForm.tsx:123-174`) + 4 por cobro | Nada se copia de la cotización. |
| 3 | Registrar un entregable aprobado y su cobro | Proyectos → proyecto → Expediente → Entregables → cambiar estado → Dinero → Cobros y garantías → editar el cobro → Guardar | 9 / 10 | 4 (estado, comprobante, fecha de emisión, detracción) | El cobro se busca por su concepto: no está enlazado al entregable. |
| 4 | Saber qué cartas fianza vencen este mes | Cobranzas | 1 / 2 | 0 | No hay filtro por mes: la lista está ordenada por vencimiento y resalta las de ≤ 15 días (`CobranzasPage.tsx:52`). El conteo de Inicio usa 15 días, no el mes. |
| 5 | Saber qué observaciones vencen esta semana | Proyectos → proyecto → Contrato, **repetido por cada proyecto** | 3 / 4 por proyecto; con los 4 proyectos del seed, 1 + 2 × 4 = 9 / 13 | 0 | No hay vista global (`contrato.routes.ts:27`). La campana solo avisa a 2 días (`notificaciones.service.ts:20`). |

Capturas (fuera del proyecto): `/private/tmp/claude-501/s/407155456174/scratchpad/capturas/` (`1440-T*.png`, `375-T*.png`).
Límites de la medición: el seed local no tiene mensajes ni entregables en el primer proyecto, así que los pasos «abrir mensaje», «cambiar estado» y «editar el cobro» se contaron desde el código (`MensajesPage.tsx:156`, `EntregablesTab.tsx:100-112`, `Tablas.tsx` de cobros) **[no verificado en pantalla]**.

## 11. Correcciones a los inventarios delegados

- El inventario de web/ decía que el RUC falta en la portada. Es cierto en el cuerpo, pero el RUC está en el pie de **todas** las páginas (`web/temas/base/pie.php:19`).
- El inventario de web/ no mencionaba las cifras fijas «90 %» y «17+». Se añadieron arriba (D9).
- El inventario del esquema proponía estados comerciales con «EN_NEGOCIACION» y «RECHAZADA»; no están en el código ni en la hipótesis, así que no se usan.
- El inventario del esquema aportó cuatro datos que se verificaron y se añadieron: la eliminación del personal (D8), la sugerencia del 10 % para la carta de fiel cumplimiento, la opción F = 0.15 para obras y los umbrales repetidos en la interfaz (§12).

## 12. Constantes de negocio fijas en el código (candidatas a parámetros)

| Constante | Valor | Dónde |
|---|---|---|
| Detracción sugerida | 12 % | `frontend/src/components/cobros/CobroModal.tsx:41` |
| Penalidad: factor | 0.10 | `frontend/src/pages/proyecto/contrato/PlazoTab.tsx:162` |
| Penalidad: F | 0.40 si el plazo ≤ 60 días, si no 0.25; opción manual 0.15 «obras» | `PlazoTab.tsx:159`, `:175-180` |
| Penalidad: tope | 10 % del monto | `PlazoTab.tsx:163` |
| GG / utilidad / IGV por defecto del presupuesto | 10 % / 5 % / 18 % | `backend/prisma/schema.prisma:563-565` |
| Aviso de entregable | 3 días | `backend/src/modules/notificaciones/notificaciones.service.ts:17` |
| Aviso de carta fianza | 15 días | `notificaciones.service.ts:18` (y `dashboard.service.ts:223`, `CobranzasPage.tsx:52`) |
| Factura sin cobrar | 30 días | `notificaciones.service.ts:19` (y `cobros.service.ts:138`) |
| Aviso de observación | 2 días | `notificaciones.service.ts:20` |
| Retención de avisos | 90 días | `notificaciones.service.ts:16` |
| Carta de fiel cumplimiento sugerida | 10 % del contrato | `frontend/src/components/cobros/CartaModal.tsx:100-102`, `frontend/src/pages/proyecto/CobrosTab.tsx:98` |
| Umbral «por vencer» repetido en la interfaz | 15 días (plazo del proyecto), 2 días (observaciones) | `PlazoTab.tsx:45`, `ObservacionesTab.tsx:26` |
| Plantilla de entregables del expediente | 14 nombres fijos | `backend/src/modules/entregables/entregables.service.ts:7-22` |

Todas las cifras legales (detracción, penalidad, IGV) quedan **[por confirmar con la normativa vigente: Ley 32069 y su reglamento, y SUNAT]**. Este mapa no las da por buenas.
