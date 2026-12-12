# Implementación de la propuesta de negocio y UX

Rama `mejoras-ux-negocio` (solo local) · 11 de diciembre de 2026 · parte de `docs/PROPUESTA_NEGOCIO_UX.md`.

## 1. Resumen

1. Las seis fases quedaron implementadas, en verde y con un commit cada una. No hay fases fallidas ni cambios guardados en `git stash`.
2. Un trabajo se sigue de principio a fin sin volver a escribir datos: oportunidad o mensaje → cotización → proyecto → entregables ante la entidad → cobros.
3. Ningún porcentaje ni plazo legal quedó fijo en el código nuevo: hay 24 parámetros en **Ajustes**, todos marcados «por confirmar».
4. Las pruebas de la API pasaron de 454 a 734, sin fallos. Las pantallas se recorrieron a 375 y 1440 px como jefatura y como equipo técnico.
5. No se subió nada a internet (ni `push` ni PR). Antes de usarlo en producción, la empresa debe responder las preguntas de la sección 6.

## 2. Decisiones tomadas sin consultar

«Revertir» dice qué cambiar si la empresa prefiere otra cosa. Los parámetros se cambian en la intranet, sin tocar código.

### Datos y reglas

| Decisión | Motivo | Cómo revertirla |
|---|---|---|
| Migraciones con `migrate diff` + `migrate deploy`, en vez de `migrate dev --create-only` | `migrate dev` puede proponer un reinicio de la base si detecta diferencias | No hace falta: el SQL es el mismo y solo agrega |
| Los anexos de cotización van en su propia tabla (`AdjuntoCotizacion`) | Decisión 1: mismo formato para todos, con anexos | — |
| El tipo de partida es una lista cerrada (`TipoPartida`) | Evita textos distintos para lo mismo | Cambiar el enum con una migración |
| Los avisos de cotización (5 días), plazo del proyecto (15), RNP y documentos (30) y oportunidades (5) son valores nuevos | No existía ningún valor previo | Ajustes › Avisos |
| Desde un mensaje, el cliente se busca por correo o nombre, y se crea si no existe | Evita escribir dos veces | `crearDesdeMensaje` en `cotizaciones.service.ts` |
| En ese caso la especialidad propuesta es Edificaciones | El formulario web no la pregunta | Se corrige en «Datos» de la cotización |
| El responsable de una cotización tiene que ser de la jefatura | Decisión 10: el equipo técnico no ve cotizaciones | `assertResponsableJefatura` |
| «Enviar al cliente» solo registra el envío; no manda correo | La intranet no tiene una plantilla aprobada para enviar propuestas | Función nueva |
| La fecha de envío se renueva con cada versión enviada | La validez cuenta desde la última oferta | `enviar` en `cotizaciones.service.ts` |
| Solo se elimina una cotización que nunca se envió | Lo enviado es historial | `eliminar` |
| Un cliente con cotizaciones u oportunidades no se elimina: se desactiva | Se perdería el historial | `clientes.service.ts` |
| El costo previsto de un proyecto es el costo directo de la versión ganada | Es lo que cuesta hacer el trabajo, sin gastos generales ni utilidad | Editarlo en el proyecto |
| El adelanto se descuenta en proporción a cada pago y no se sugiere si los cobros ya suman el contrato con el adelanto incluido | Decisión 5 | Pregunta 4 |
| Los cobros que ya existían quedaron como «Conformidad de entregable» | Es el caso más común | Editar cada cobro |
| Se puede facturar sin conformidad registrada | Bloquearlo podría frenar un cobro real | `cobros.service.ts` |
| Pasar un entregable a «Pendiente» anula su registro ante la entidad | Permite corregir un error | `entregables.service.ts` |
| El retraso de la penalidad se cuenta hasta la última presentación, no hasta la conformidad | El tiempo de revisión de la entidad no depende de INGELOP [por confirmar con la normativa vigente] | `contrato.service.ts` |
| El RNP se revisa en todas las cotizaciones, también las privadas | Regla única y simple: con un motivo se puede enviar igual | Pregunta 3 |
| Orden de categorías A < B < C < D | Decisión 16 [por confirmar] | `CATEGORIAS_RNP` en `empresa.schema.ts` |
| Sin fecha de vigencia del RNP solo se advierte, no se bloquea | Decisión 12: la fecha está vacía | Completar las fechas |
| La experiencia se puede registrar sin documento; un documento de la empresa exige archivo | La constancia suele llegar después | `empresa.schema.ts` |
| El margen es contrato − gastos registrados del proyecto | Es la fórmula que ya usaba la intranet (decisión 14) | Preguntas 5 y 6 |
| No hay aviso en la campana cuando un proyecto supera su costo | Ya se ve en Inicio; evitar ruido | Función nueva |
| Una oportunidad tiene una sola cotización a la vez; si se borra el borrador, vuelve a evaluación | Evita propuestas duplicadas al mismo proceso | `crearDesdeOportunidad` |
| Con la oportunidad ya cotizada no se cambian ahí el cliente, la especialidad ni la categoría; las fechas sí | Ya están en la cotización: habría dos versiones distintas | `actualizar` en `oportunidades.service.ts` |
| El tipo de procedimiento es texto libre | Los tipos dependen de la Ley 32069 [por confirmar] | Convertirlo en lista cuando se confirme |
| Se avisa de la presentación hasta que la cotización se envía | Mientras sea borrador, la propuesta no salió | `SIN_PRESENTAR` en `oportunidades.service.ts` |

### Pantallas y permisos

| Decisión | Motivo | Cómo revertirla |
|---|---|---|
| El equipo técnico no ve oportunidades, cotizaciones, RNP, documentos de la empresa, costo previsto ni margen | Decisión 10, aplicada a todo lo comercial | `requireRole` en cada ruta |
| El equipo sí ve en Vencimientos las observaciones sin responsable de sus proyectos | Alguien tiene que atenderlas | `vencimientos.service.ts` |
| Cualquier usuario puede consultar los parámetros; solo la jefatura los edita | Las pantallas los necesitan para mostrar «por confirmar» | `parametros.routes.ts` |
| Nombres del menú: «RNP y experiencia», «Documentos de la empresa», «Ajustes» | Se entienden sin explicación | `navegacion.ts` |
| Redirecciones: `/configuracion` → `/ajustes`, `/proyectos/:id/configuracion` → `/ajustes`, `/cobranzas` → `/cobros` | Pedido expreso: no romper enlaces guardados | `App.tsx` |
| Inicio muestra las cuatro cifras de la propuesta; se quitaron tarjetas repetidas | §3.1 | `CifrasInicio.tsx` |
| La tarjeta de cartas fianza usa `aviso_fianza_dias` (15), no 30 días fijos | Un solo umbral en toda la intranet | Ajustes |
| El aviso de cambios sin guardar no cubre el botón Atrás del navegador | Requiere otro tipo de enrutador | Cambio técnico mayor |
| VALORIZACION sigue en la base pero no se ofrece en los formularios | Decisión 8 | `lib/format.ts` |

### Web pública

| Decisión | Motivo | Cómo revertirla |
|---|---|---|
| Todos los botones principales dicen «Solicitar cotización» | Una sola acción en toda la web. Los textos ya editados en el CMS se respetan | CMS |
| El tipo de mensaje «Contacto» se muestra como «Cotización» en la web; el valor guardado no cambia | No romper los mensajes existentes | `contacto-envio.php`, `lib/format.ts` |
| La web solo muestra inscripciones del RNP vigentes o sin fecha, y solo en la web principal | Publicar una vencida sería engañoso | `rnpPublico` en `empresa.service.ts` |
| Si la API no responde y no hay copia guardada, la web muestra las categorías que ya traía escritas | Es lo que hacía antes | `config.php` |
| Un servicio acreditado se publica una sola vez entre todas las webs | Evita duplicados | Quitar `@unique` de `experienciaId` |
| Los proyectos sin especialidad salen en «Todos», sin adivinar la suya | No inventar datos | Elegirla en «Proyectos realizados» |
| Si la API falla, el PDF de hasta 2 MB (límite de PHP) se guarda en `web/storage/adjuntos`, carpeta privada. Si pesa más, el mensaje llega igual y se le avisa al cliente | No perder la solicitud | `upload_max_filesize` del servidor |
| El verde de los botones es un tono más oscuro | El texto blanco no llegaba al contraste mínimo (3,3:1) | `estilos.css` |

## 3. Cambios por fase

| Fase | Cambio | Archivos principales | Migración | Tests añadidos | Verificación |
|---|---|---|---|---|---|
| 1 `53a927b` | Cotización con versiones, partidas e hitos; envío, resultado y paso a proyecto. Parámetros. Menú por etapas, migas y buscador ⌘K | `modules/cotizaciones`, `modules/parametros`, `modules/buscar`, `pages/cotizacion`, `layout/` | `20261211110000_fase_1_cotizaciones_parametros` | 85 (454 → 539) | De mensaje a cotización: de 10–12 clics y 7 campos a 3 clics y 0 campos. De ganada a proyecto: 2 clics y 3 campos |
| 2 `679be31` | Página Vencimientos. Conformidad de la entidad ligada al cobro. Detracción, adelanto y penalidad calculados en la API | `modules/vencimientos`, `modules/cobros`, `modules/entregables`, `modules/contrato` | `20261211150000_fase_2_vencimientos_cobros` | 69 (539 → 608) | Registrar conformidad: 3 clics y 2 campos. Ver lo que vence: 1 clic (2 en el celular) |
| 3 `1adf537` | RNP, experiencia acreditada y documentos de la empresa. Revisión del RNP al enviar | `modules/empresa`, `pages/empresa` | `20261211170000_fase_3_capacidad` | 48 (608 → 656) | El RNP real se restauró después de las pruebas |
| 4 `cd088bd` | Costo previsto frente a gasto real y margen por proyecto | `dashboard/rentabilidad.service.ts`, `components/rentabilidad`, `components/inicio` | `20261211190000_fase_4_rentabilidad` | 21 (656 → 677) | El equipo técnico no ve costos en ninguna pantalla |
| 5 `b9308b5` | Página por servicio, bloque «Empresa y RNP», filtro por especialidad y solicitud de cotización con TDR | `web/servicio.php`, `web/temas/base`, `web/includes/contacto-*`, `PortafolioPage.tsx` | `20261211210000_fase_5_web` | 13 (677 → 690) | Envío real con un PDF de 3 MB. Siete casos del respaldo PHP. Los 15 temas a 375 y 1440 px |
| 6 `dcc2e44` | Oportunidades: convocatorias y contactos directos, con avisos y botón «Cotizar» | `modules/oportunidades`, `pages/oportunidad` | `20261211230000_fase_6_oportunidades` | 44 (690 → 734) | De la oportunidad a la cotización: 2 clics y 1 o 2 campos |

En todas: verificación de tipos sin errores, `npm run build` correcto sin paquetes nuevos de más de 500 kB (`exceljs`, de 929 kB, ya existía) y `test:cms` 4 de 4.

Cada fase tuvo una revisión de código antes del commit. La de la fase 6 la hizo un agente Sonnet, porque Antigravity no respondió (sin cuota y tiempo agotado). Encontró tres problemas, ya corregidos.

Los datos que crearon las pruebas se borraron: la base conserva los clientes, proyectos, usuarios y webs que tenía al empezar. Los respaldos previos a cada migración están en una carpeta temporal del equipo y pueden perderse al reiniciarlo: `/private/tmp/claude-501/s/017598795601/scratchpad/backup_fase_1.sql` a `backup_fase_6.sql`.

Después de las seis fases se corrigió el contraste de los 15 temas de la web, también los que hoy no se usan. Se midió el color real detrás de cada letra en 8 páginas, a 375 y 1440 px: había 207 textos por debajo del mínimo y ahora no queda ninguno. El tema base se comprobó también con las cinco paletas. Además, las migas de pan de la página de servicio, que eran blancas en los temas de portada clara, toman ahora el color de la portada.

Avisos conocidos, anteriores a este trabajo:
- `/cms` muestra un error de consola al abrir la intranet en el puerto 5174: la web solo permite mostrarse dentro del puerto 5173.
- El botón de cerrar los mensajes emergentes mide 20 px. Se cierran solos.

## 4. Parámetros creados

Se editan en **Ajustes**. Todos están «por confirmar».

| Parámetro | Valor | De dónde sale |
|---|---|---|
| `detraccion_pct` | 12 % | Valor anterior. Confirmar con la tabla vigente de SUNAT |
| `igv_pct` | 18 % | Valor anterior. Confirmar con SUNAT |
| `gastos_generales_pct` | 10 % | Valor anterior de los presupuestos |
| `utilidad_pct` | 5 % | Valor anterior de los presupuestos |
| `cotizacion_validez_dias` | 30 días | Decisión 3 |
| `amortizacion_adelanto_modo` | 1 (proporcional) | Decisión 5 |
| `fianza_fiel_cumplimiento_pct` | 10 % | Valor anterior [por confirmar con la normativa vigente: Ley 32069 y su reglamento] |
| `penalidad_factor` | 0,10 | Valor anterior [por confirmar: ídem] |
| `penalidad_f_corto` | 0,40 | Valor anterior [por confirmar: ídem] |
| `penalidad_f_largo` | 0,25 | Valor anterior [por confirmar: ídem] |
| `penalidad_f_obras` | 0,15 | Valor anterior [por confirmar: ídem] |
| `penalidad_umbral_dias` | 60 días | Valor anterior [por confirmar: ídem] |
| `penalidad_tope_pct` | 10 % | Valor anterior [por confirmar: ídem] |
| `aviso_fianza_dias` | 15 días | Decisión 15 |
| `aviso_observacion_dias` | 2 días | Decisión 15 |
| `aviso_entregable_dias` | 3 días | Decisión 15 |
| `factura_sin_cobrar_dias` | 30 días | Valor anterior |
| `aviso_plazo_proyecto_dias` | 15 días | Umbral que usaba la pestaña Plazo |
| `aviso_cotizacion_dias` | 5 días | **Nuevo, sin consultar** |
| `aviso_rnp_dias` | 30 días | **Nuevo, sin consultar** |
| `aviso_documento_dias` | 30 días | **Nuevo, sin consultar** |
| `aviso_oportunidad_dias` | 5 días | **Nuevo, sin consultar** |
| `costo_aviso_pct` | 80 % | Propuesta |
| `costo_limite_pct` | 100 % | Propuesta |

## 5. Pendiente

| Qué | Por qué |
|---|---|
| Valorizaciones de supervisión (decisión 8) | Indicaste no implementarlas. El tipo VALORIZACION ya existe en los cobros, sin mostrarse |
| Etapas de diseño para clientes privados (decisión 9) | Indicaste no implementarlas |
| Profesionales y equipo propuesto (decisión 11) | Se respeta la migración que quitó al personal |
| Vigencia del RNP (decisión 12) | Está vacía en las cinco especialidades. La intranet recuerda completarla |
| Pasar a producción | No se desplegó. Las migraciones solo agregan tablas y columnas; aun así, respalda la base antes |
| Correo del respaldo PHP [no verificado] | El contenedor local no envía correo. Se comprobó el archivo `mensajes.csv`, no la llegada del correo |
| Celular real y lectores de pantalla [no verificado] | Se probó con un navegador automático a 375 px, no con equipos reales |
| Un mensaje puede llegar dos veces | Si la API lo guarda pero se corta la respuesta, la web lo reenvía por PHP. Ya pasaba antes; se prefirió duplicar a perder |

## 6. Preguntas para la empresa

1. **RNP:** ¿hasta cuándo está vigente cada especialidad? ¿El orden de categorías A < B < C < D es correcto?
2. **Normativa:** ¿los factores de penalidad, la carta fianza y la detracción coinciden con la Ley 32069, su reglamento y la tabla vigente de SUNAT? Conviene que lo revise el contador o un abogado.
3. **Clientes privados:** ¿también se debe revisar el RNP al cotizarles? Hoy se revisa siempre.
4. **Adelanto:** ¿se descuenta en proporción en cada pago, o de otra forma?
5. **Margen:** el contrato incluye IGV y el costo previsto no. ¿Quieren ver el margen sin IGV?
6. **Sueldos:** los del equipo son gasto de oficina y no entran en el margen del proyecto. ¿Deben entrar?
7. **Avisos:** ¿están bien los plazos nuevos (cotización 5 días, RNP y documentos 30, oportunidades 5)?
8. **Política de privacidad:** el formulario ahora pide tipo de cliente, ubicación de la obra, plazo y un PDF. La política no los menciona y no la toqué, como pediste. ¿Quién la actualiza?
9. **Textos de la web:** varios dicen «cinco especialidades». Si una inscripción vence, la lista mostrará menos y el texto quedará distinto. ¿Lo cambiamos?
10. **Proyectos realizados:** la web no tiene ninguno publicado. ¿Cuáles quieren mostrar, con qué especialidad y con permiso del cliente?
11. **Cifras de la web:** «90 %» y «17+» siguen como estaban, sin sustento en el sistema. ¿De dónde salen?
