# Propuesta de negocio y UX — INGELOP_EIRL

**Fecha:** 2026-12-11 · **Rama:** `mejoras-ux-negocio` · **Estado:** propuesta, **nada aplicado**.
**Se apoya en:** `docs/MAPA_NEGOCIO.md` (evidencia archivo:línea de todo lo que existe), `docs/AUDITORIA_UX_UI.md` (sección 3 y pendientes N2, N3, C1, R1, R2, R3), `web/includes/config.php` y `backend/prisma/schema.prisma`.
**Regla de esta propuesta:** no se inventan datos de la empresa, montos ni normativa. Todo porcentaje legal es un **parámetro editable** con su fuente y una marca «por confirmar»; ninguno queda fijo en el código.

---

## Resumen

El código ya cubre bien la **ejecución** (etapas, planos, presupuestos, entregables) y la **relación contractual** (observaciones, correspondencia, ampliaciones, fianzas, cobros). Lo que falta es el **principio del negocio**: no hay cotización, así que una solicitud de la web se convierte en proyecto copiando datos a mano (unos 13 clics y 17 campos entre cliente y proyecto, antes de cargar entregables y cobros) y nada enlaza lo que se ofertó con lo que se cobra y se gasta.

La propuesta hace tres cosas, en este orden:

1. **Cotización → proyecto en un clic**, con partidas de honorarios, versiones e hitos de pago que se convierten en entregables y cobros programados.
2. **Vencimientos en una sola pantalla** (fianzas, observaciones, plazos, cobros), con el entregable enlazado a su cobro y los porcentajes legales como parámetros.
3. **Capacidad para postular** (RNP, profesionales, experiencia) como datos de la intranet, que luego alimentan la propuesta técnica y la web.

---

## 1. Modelo de negocio final

### 1.1 Entidades nuevas o cambiadas

| Entidad | Nueva / cambia | Para qué | Fase |
|---|---|---|---|
| `ParametroNegocio` | nueva | Porcentajes y días configurables (detracción, penalidad, IGV, GG, utilidad, días de aviso) con su fuente y la marca «confirmado». | 1 |
| `Cotizacion` | nueva | La propuesta a un cliente: objeto, servicio, rubro, plazo, validez, estado, motivo de pérdida, TDR adjunto, mensaje de origen y proyecto resultante. | 1 |
| `CotizacionVersion` | nueva | Cada versión con sus % de GG, utilidad e IGV. Al enviarla queda congelada; cambiarla crea otra versión. | 1 |
| `PartidaHonorario` | nueva | Línea de honorarios (por entregable o especialidad). Las marcadas como entregable se convierten en `Entregable`. | 1 |
| `HitoPago` | nueva | Forma de pago en %; al convertir se vuelve `Cobro` PROGRAMADO. | 1 |
| `Proyecto` | cambia | + número y fecha de contrato, + costo previsto (base de la desviación de D7), + cotización de origen. | 1 |
| `MensajeContacto` | cambia | + tipo de cliente, ubicación, plazo deseado y TDR adjunto (formulario calificado), + cotización creada desde él. | 1 (API) / 5 (web) |
| `Entregable` | cambia | + especialidad, + estado ante la entidad (presentado / observado / conforme), fechas de presentación y conformidad, + cobro enlazado. | 2 |
| `Cobro` | cambia | + tipo (adelanto, entregable, valorización, otro), + entregable enlazado, + amortización del adelanto. | 2 |
| `CartaFianza` | cambia | + cobro de adelanto que garantiza. | 2 |
| `ObservacionEntidad` | cambia | + entregable observado. | 2 |
| `Profesional`, `EquipoPropuesto` | nuevas, **condicionadas** | Registro mínimo de colegiatura y habilitación del personal clave y equipo propuesto en cada versión. Sin horas, costos ni asignación a proyectos. **Choca con una decisión previa:** el personal se quitó de la intranet a propósito (`migrations/20261205030000_quitar_personal`). Solo entra si la empresa lo confirma (pregunta 11). | 3 |
| `InscripcionRnp` | nueva | Especialidad, categoría y vigencia del RNP en la base (hoy es una constante PHP). | 3 |
| `ExperienciaAcreditada` | nueva | Conformidades y constancias por especialidad y monto. | 3 |
| `DocumentoEmpresa` | nueva | Ficha RUC, vigencia de poder, constancias, con vencimiento. | 3 |
| `ProyectoWeb` | cambia | + rubro (filtro en la web), + experiencia de origen. | 5 |
| `Oportunidad` | nueva | Convocatorias públicas y contactos directos, con fechas del proceso y especialidad/categoría exigidas. | 6 |

### 1.2 Diff propuesto de `schema.prisma` (no aplicado)

Se presenta por fase. Cada fase es una migración aparte y **no se crea ni ejecuta ninguna sin tu OK**.

```diff
// ===================== FASE 1 — Cotización → proyecto y parámetros =====================

+// Porcentajes y plazos que cambian por norma o por acuerdo: nunca fijos en el código.
+// Incluye también fianza_fiel_cumplimiento_pct (hoy 10 % en CartaModal.tsx:100) y penalidad_f_obras (0.15, PlazoTab.tsx:179).
+// confirmado = false se muestra en la intranet como «por confirmar».
+model ParametroNegocio {
+  clave         String   @id // detraccion_pct, igv_pct, gg_pct, utilidad_pct, penalidad_factor,
+                               // penalidad_f_corto, penalidad_f_largo, penalidad_umbral_dias, penalidad_tope_pct,
+                               // aviso_fianza_dias, aviso_observacion_dias, aviso_entregable_dias,
+                               // factura_sin_cobrar_dias, aviso_cotizacion_dias…
+  valor         Decimal  @db.Decimal(12, 4)
+  unidad        String // "%", "días", "factor"
+  descripcion   String
+  fuente        String? // norma o acuerdo del que sale el valor
+  confirmado    Boolean  @default(false)
+  actualizadoEn DateTime @updatedAt
+}
+
+// Borrador -> Enviada -> En evaluación -> Ganada | Perdida | Desierta; Vencida si pasa la validez sin resultado
+enum EstadoCotizacion {
+  BORRADOR
+  ENVIADA
+  EN_EVALUACION
+  GANADA
+  PERDIDA
+  DESIERTA
+  VENCIDA
+}
+
+enum MotivoPerdida {
+  PRECIO
+  PUNTAJE_TECNICO
+  NO_ADMITIDA
+  CLIENTE_DESISTIO
+  OTRO
+}
+
+// Adelanto, pago por entregable, valorización de supervisión u otro
+enum TipoCobro {
+  ADELANTO
+  ENTREGABLE
+  VALORIZACION
+  OTRO
+}
+
+model Cotizacion {
+  id               Int                 @id @default(autoincrement())
+  codigo           String              @unique // COT-NNN-AAAA, correlativo anual como las cartas
+  clienteId        Int
+  cliente          Cliente             @relation(fields: [clienteId], references: [id])
+  mensajeId        Int?                @unique // solicitud de la web que la originó
+  mensaje          MensajeContacto?    @relation(fields: [mensajeId], references: [id], onDelete: SetNull)
+  objeto           String
+  tipoServicio     TipoServicio
+  rubro            RubroObra
+  ubicacion        String?
+  plazoDias        Int
+  validezDias      Int
+  estado           EstadoCotizacion    @default(BORRADOR)
+  fechaEnvio       DateTime?           @db.Date
+  fechaResultado   DateTime?           @db.Date
+  motivoPerdida    MotivoPerdida?
+  detalleResultado String?
+  montoAdjudicado  Decimal?            @db.Decimal(14, 2) // si la entidad adjudica un monto distinto
+  tdrRuta          String?             @unique // términos de referencia del cliente
+  tdrNombre        String?
+  tdrTamano        Int?
+  responsableId    Int
+  responsable      Usuario             @relation("CotizacionResponsable", fields: [responsableId], references: [id])
+  proyectoId       Int?                @unique // proyecto creado al ganarla (una sola vez)
+  proyecto         Proyecto?           @relation(fields: [proyectoId], references: [id], onDelete: SetNull)
+  versiones        CotizacionVersion[]
+  creadoEn         DateTime            @default(now())
+  actualizadoEn    DateTime            @updatedAt
+
+  @@index([estado, fechaEnvio])
+  @@index([clienteId])
+}
+
+model CotizacionVersion {
+  id                 Int                @id @default(autoincrement())
+  cotizacionId       Int
+  cotizacion         Cotizacion         @relation(fields: [cotizacionId], references: [id], onDelete: Cascade)
+  numero             Int
+  // Se copian de ParametroNegocio al crear la versión; luego son propios de la versión
+  gastosGeneralesPct Decimal            @db.Decimal(5, 2)
+  utilidadPct        Decimal            @db.Decimal(5, 2)
+  igvPct             Decimal            @db.Decimal(5, 2)
+  nota               String? // qué cambió respecto de la anterior
+  enviadaEn          DateTime? // con fecha = congelada
+  creadoPorId        Int
+  creadoPor          Usuario            @relation("CotizacionVersionAutor", fields: [creadoPorId], references: [id])
+  creadoEn           DateTime           @default(now())
+  partidas           PartidaHonorario[]
+  hitos              HitoPago[]
+
+  @@unique([cotizacionId, numero])
+}
+
+model PartidaHonorario {
+  id              Int               @id @default(autoincrement())
+  versionId       Int
+  version         CotizacionVersion @relation(fields: [versionId], references: [id], onDelete: Cascade)
+  orden           Int
+  descripcion     String // ej. "Estudio de mecánica de suelos", "Planos de estructuras"
+  especialidad    Especialidad?
+  esEntregable    Boolean           @default(true) // al convertir, crea un Entregable
+  diasDesdeInicio Int? // plazo del entregable contado desde el inicio del contrato
+  cantidad        Decimal           @default(1) @db.Decimal(12, 2)
+  unidad          String            @default("glb")
+  precioUnitario  Decimal           @db.Decimal(12, 2) // honorario sin GG, utilidad ni IGV
+  hitos           HitoPago[]
+
+  @@index([versionId, orden])
+}
+
+model HitoPago {
+  id              Int               @id @default(autoincrement())
+  versionId       Int
+  version         CotizacionVersion @relation(fields: [versionId], references: [id], onDelete: Cascade)
+  orden           Int
+  concepto        String // ej. "Adelanto", "Conformidad del primer entregable"
+  tipo            TipoCobro         @default(ENTREGABLE)
+  porcentaje      Decimal           @db.Decimal(5, 2) // del total con IGV; la suma debe ser 100
+  partidaId       Int? // entregable cuya conformidad dispara el pago
+  partida         PartidaHonorario? @relation(fields: [partidaId], references: [id], onDelete: SetNull)
+
+  @@index([versionId, orden])
+}

 model Proyecto {
   …
   responsableId Int
   responsable   Usuario        @relation("ProyectoResponsable", fields: [responsableId], references: [id])
+  numeroContrato String? // ej. "Contrato N.° 012-2026-MDP" [formato por confirmar con la empresa]
+  fechaContrato  DateTime?     @db.Date
+  costoPrevisto  Decimal?      @db.Decimal(12, 2) // costo directo de la versión ganada; base de la desviación
   creadoEn      DateTime       @default(now())
+  cotizacion    Cotizacion?
   …
 }

 model MensajeContacto {
   …
   servicioSlug String?
+  // Formulario calificado («Solicitar cotización»)
+  tipoCliente   TipoCliente?
+  ubicacion     String?
+  plazoDeseado  String? // texto corto: "3 meses", "antes de marzo"
+  adjuntoRuta   String?   @unique // TDR del cliente (PDF)
+  adjuntoNombre String?
+  adjuntoTamano Int?
   mensaje      String
   …
+  cotizacion    Cotizacion?
 }

 model Cliente {
   …
   proyectos Proyecto[]
+  cotizaciones Cotizacion[]
 }

 model Usuario {
   …
+  cotizaciones         Cotizacion[]        @relation("CotizacionResponsable")
+  versionesCotizacion  CotizacionVersion[] @relation("CotizacionVersionAutor")
 }

// ===================== FASE 2 — Entregable ↔ cobro, conformidad y adelantos =====================

+// Lo que pasa con el entregable ante la entidad (la revisión interna sigue en EstadoRevision)
+enum EstadoEntidad {
+  PRESENTADO
+  OBSERVADO
+  CONFORME
+}

 model Entregable {
   …
   responsable   Usuario?       @relation("EntregableResponsable", …)
+  especialidad         Especialidad?
+  estadoEntidad        EstadoEntidad?
+  fechaPresentacion    DateTime?            @db.Date
+  fechaConformidad     DateTime?            @db.Date
+  documentoConformidad String? // ej. "Informe N.° 045-2026-MDP/GDU"
+  cobro                Cobro?
+  observaciones        ObservacionEntidad[]
   creadoEn      DateTime       @default(now())
 }

 model Cobro {
   …
   concepto        String
+  tipo            TipoCobro   @default(ENTREGABLE)
+  entregableId    Int?        @unique
+  entregable      Entregable? @relation(fields: [entregableId], references: [id], onDelete: SetNull)
   monto           Decimal     @db.Decimal(12, 2)
   detraccion      Decimal     @default(0) @db.Decimal(12, 2)
   penalidad       Decimal     @default(0) @db.Decimal(12, 2)
+  amortizacion    Decimal     @default(0) @db.Decimal(12, 2) // parte del adelanto que se descuenta en este pago
+  cartaAdelanto   CartaFianza? @relation("CartaDelAdelanto")
   …
 }

 model CartaFianza {
   …
+  cobroAdelantoId Int?   @unique // el adelanto que garantiza (tipo ADELANTO)
+  cobroAdelanto   Cobro? @relation("CartaDelAdelanto", fields: [cobroAdelantoId], references: [id], onDelete: SetNull)
   …
 }

 model ObservacionEntidad {
   …
+  entregableId Int?
+  entregable   Entregable? @relation(fields: [entregableId], references: [id], onDelete: SetNull)
   …
 }

// ===================== FASE 3 — Capacidad para postular =====================

+enum CategoriaRnp { // [por confirmar con la normativa vigente: categorías del RNP para consultores de obra]
+  A
+  B
+  C
+  D
+}
+
+model InscripcionRnp {
+  rubro         RubroObra    @id // una fila por especialidad inscrita
+  categoria     CategoriaRnp
+  vigenteHasta  DateTime?    @db.Date // [por confirmar con la empresa]
+  actualizadoEn DateTime     @updatedAt
+}
+
+// CONDICIONADO a la pregunta 11: la intranet dejó de gestionar personal en 20261205030000_quitar_personal.
+// Este modelo NO guarda horas, costos ni asignaciones: solo lo que se acredita en una propuesta.
+model Profesional {
+  id                Int               @id @default(autoincrement())
+  nombre            String
+  profesion         String // "Ingeniero civil", "Arquitecto"…
+  colegio           String // "CIP", "CAP" [por confirmar con la empresa]
+  numeroColegiatura String
+  habilitadoHasta   DateTime?         @db.Date
+  especialidades    Especialidad[]
+  usuarioId         Int?              @unique // si además usa la intranet
+  usuario           Usuario?          @relation(fields: [usuarioId], references: [id], onDelete: SetNull)
+  cvRuta            String?           @unique
+  activo            Boolean           @default(true)
+  propuestas        EquipoPropuesto[]
+
+  @@index([habilitadoHasta])
+}
+
+model EquipoPropuesto {
+  versionId     Int
+  version       CotizacionVersion @relation(fields: [versionId], references: [id], onDelete: Cascade)
+  profesionalId Int
+  profesional   Profesional       @relation(fields: [profesionalId], references: [id], onDelete: Restrict)
+  cargo         String // "Jefe de proyecto", "Especialista en estructuras"
+
+  @@id([versionId, profesionalId])
+}
+
+model ExperienciaAcreditada {
+  id               Int           @id @default(autoincrement())
+  proyectoId       Int? // si salió de un proyecto de la intranet
+  proyecto         Proyecto?     @relation(fields: [proyectoId], references: [id], onDelete: SetNull)
+  cliente          String
+  objeto           String
+  rubro            RubroObra
+  especialidad     Especialidad?
+  monto            Decimal       @db.Decimal(14, 2)
+  fechaConformidad DateTime      @db.Date
+  tipoDocumento    String // "Conformidad", "Constancia", "Contrato + conformidad"
+  ruta             String?       @unique
+  nombreArchivo    String?
+  proyectoWeb      ProyectoWeb?
+  creadoEn         DateTime      @default(now())
+
+  @@index([rubro, fechaConformidad])
+}
+
+model DocumentoEmpresa {
+  id            Int       @id @default(autoincrement())
+  tipo          String // "Ficha RUC", "Vigencia de poder", "Constancia RNP"… (lista editable)
+  nombre        String
+  venceEl       DateTime? @db.Date
+  ruta          String    @unique
+  nombreArchivo String
+  tamano        Int
+  creadoEn      DateTime  @default(now())
+
+  @@index([venceEl])
+}
+// Relaciones inversas: CotizacionVersion.equipo EquipoPropuesto[], Usuario.profesional Profesional?,
+// Proyecto.experiencias ExperienciaAcreditada[]

// ===================== FASE 5 — Web =====================

 model ProyectoWeb {
   …
   servicio      String?
+  rubro         RubroObra? // filtro por especialidad en la web
+  experienciaId Int?                   @unique
+  experiencia   ExperienciaAcreditada? @relation(fields: [experienciaId], references: [id], onDelete: SetNull)
   …
 }

// ===================== FASE 6 — Oportunidades =====================

+enum OrigenOportunidad { WEB CONVOCATORIA DIRECTO }
+enum EstadoOportunidad { NUEVA EN_EVALUACION DESCARTADA COTIZADA }
+
+model Oportunidad {
+  id                Int               @id @default(autoincrement())
+  origen            OrigenOportunidad
+  estado            EstadoOportunidad @default(NUEVA)
+  clienteId         Int?
+  cliente           Cliente?          @relation(fields: [clienteId], references: [id])
+  entidad           String? // si aún no es cliente
+  objeto            String
+  tipoProcedimiento String? // [por confirmar con la normativa vigente: Ley 32069 y su reglamento]
+  nomenclatura      String? // código del proceso
+  valorReferencial  Decimal?          @db.Decimal(14, 2)
+  rubro             RubroObra?
+  categoriaExigida  CategoriaRnp?
+  fechaConsultas    DateTime?         @db.Date
+  fechaPresentacion DateTime?         @db.Date
+  fechaBuenaPro     DateTime?         @db.Date
+  motivoDescarte    String?
+  cotizaciones      Cotizacion[] // Cotizacion gana oportunidadId Int? (SetNull)
+  creadoEn          DateTime          @default(now())
+
+  @@index([estado, fechaPresentacion])
+}
```

Notas del diff:
- Todo campo nuevo es opcional o tiene valor por defecto: la migración no toca los datos actuales.
- `ParametroNegocio` se llena con una migración de datos que copia los valores que **hoy** están en el código (12 % de detracción, 0.10 / 0.40 / 0.25 / 10 % de penalidad, 18 % de IGV, 10 % de GG, 5 % de utilidad, 15 / 2 / 3 / 30 días de aviso; ver `MAPA_NEGOCIO.md` §12), todos con `confirmado = false`. No se introduce ningún valor nuevo.
- `PartidaHonorario` repite el cálculo de `Presupuesto` (costo directo + GG + utilidad + IGV, `presupuestos.service.ts:37-44`): se extrae a una función común en lugar de copiarlo.

### 1.3 Máquinas de estado

**Cotización** (`EstadoCotizacion`)

```
            editar = misma versión            editar = versión nueva
           ┌─────────┐                       ┌──────────────────────┐
           ▼         │                       ▼                      │
      ┌──────────┐ enviar  ┌─────────┐ el cliente evalúa ┌───────────────┐
      │ BORRADOR │───────▶│ ENVIADA │──────────────────▶│ EN_EVALUACION │
      └──────────┘         └─────────┘                   └───────────────┘
                              │   │                         │   │   │
            pasa la validez   │   └──────────┬──────────────┘   │   │
            sin resultado     ▼              ▼                  ▼   ▼
                         ┌─────────┐   ┌─────────┐      ┌─────────┐ ┌──────────┐
                         │ VENCIDA │   │ GANADA  │      │ PERDIDA │ │ DESIERTA │
                         └─────────┘   └─────────┘      └─────────┘ └──────────┘
                              │             │ convertir (una vez)
                 reabrir con  │             ▼
                 versión nueva└──▶ BORRADOR  Proyecto
```

**Entregable ante la entidad** (`EstadoEntidad`, nuevo; la revisión interna `EstadoRevision` no cambia)

```
 (revisión interna APROBADO) ──presentar──▶ PRESENTADO ──observa──▶ OBSERVADO ──levantar──▶ PRESENTADO
                                                 │
                                                 └──conformidad──▶ CONFORME ──▶ aviso «facturar cobro enlazado»
```

**Cobro** (sin cambios de estados; se suma la regla de origen)

```
 HitoPago ──convertir──▶ PROGRAMADO ──facturar──▶ FACTURADO ──pago──▶ COBRADO
                             └──────────── anular ────────────▶ ANULADO
```

Cartas fianza, observaciones de la entidad y ampliaciones de plazo conservan sus máquinas actuales (`schema.prisma:204-209`, `:237-242`, `:302-306`).

### 1.4 Reglas y validaciones (zod en la API; el formulario repite las mismas)

| Regla | Dónde se aplica |
|---|---|
| Solo una versión en BORRADOR por cotización; una versión enviada no se edita (409) y «Editar» crea la siguiente versión copiando partidas e hitos. | `cotizaciones.service` |
| Enviar exige al menos una partida, plazo > 0, validez > 0 e hitos que sumen exactamente 100 %. | zod + servicio |
| GANADA exige una versión enviada; PERDIDA exige `motivoPerdida`; DESIERTA no exige motivo. | zod (`discriminatedUnion` por estado) |
| VENCIDA la marca el mantenimiento cuando `fechaEnvio + validezDias < hoy` en ENVIADA o EN_EVALUACION. Se puede reabrir creando una versión nueva. | `mantenimiento()` |
| Convertir: solo GANADA, solo una vez (`proyectoId @unique` + `updateMany` condicionado, como `renovarCarta`), en una transacción que crea `Proyecto`, `Entregable` por cada partida con `esEntregable`, `Cobro` PROGRAMADO por cada hito (monto = total × %), y copia `costoPrevisto` = costo directo. | `cotizaciones.service` |
| La conversión pide solo lo que la cotización no tiene: fecha de inicio, responsable, número y fecha de contrato. El fin = inicio + plazo. | modal «Crear proyecto» |
| `Cobro.entregableId` solo del mismo proyecto. Detracción + penalidad + amortización ≤ monto (amplía `cobros.service.ts:29`). | `cobros.service` |
| Al pasar un entregable a CONFORME se exige `fechaConformidad`; si tiene cobro PROGRAMADO, se avisa «facturar». | `entregables.service` |
| La detracción sugerida y la penalidad se calculan **en la API** con `ParametroNegocio`; el navegador solo muestra. | nuevo `parametros.service` |
| (Fase 3) Al enviar una cotización de un rubro sin `InscripcionRnp` vigente, o con categoría menor a la exigida, se bloquea con 409 salvo que la jefatura confirme con un motivo (queda en auditoría). | `cotizaciones.service` |

### 1.5 Permisos por rol

| Recurso | ADMIN (jefatura) | USUARIO (equipo técnico) |
|---|---|---|
| Cotizaciones, versiones, conversión | todo | no ve montos; [por confirmar con la empresa] si el equipo debe ver las partidas técnicas sin precios |
| Parámetros de negocio | ver y editar | ver (solo los que afectan sus plazos) |
| Mensajes de la web | todo | no |
| Entregables: estado interno | aprobar / observar | enviar a revisión (como hoy) |
| Entregables: estado ante la entidad y conformidad | registrar | ver |
| Cobros, fianzas, amortización | todo (como hoy, `cobros.routes.ts:18-35`) | no |
| Vencimientos | todo | solo lo suyo: sus entregables, sus observaciones, sus etapas |
| Profesionales | todo | ver su ficha y subir su habilitación [por confirmar con la empresa] |
| RNP, experiencia, documentos de la empresa | todo | no |
| Oportunidades | todo | no |

### 1.6 Avisos automáticos (reutilizan `mantenimiento()` y `notificarLote()`)

Se suman a `mantenimiento()` (`notificaciones.service.ts:132-149`) con la misma clave de deduplicación por fecha. Los días salen de `ParametroNegocio`, no de constantes.

| Tipo | Cuándo | A quién | Enlace |
|---|---|---|---|
| `COTIZACION_POR_VENCER` | validez vence en `aviso_cotizacion_dias` | responsable de la cotización | `/cotizaciones/:id` |
| `COTIZACION_VENCIDA` | pasó la validez sin resultado (y cambia a VENCIDA) | responsable y jefatura | `/cotizaciones/:id` |
| `ENTREGABLE_CONFORME_SIN_FACTURAR` | conforme y su cobro sigue PROGRAMADO | jefatura | `/proyectos/:id/cobros` |
| `FIANZA_POR_VENCER` / `VENCIDA` | ya existe; los días pasan a parámetro | jefatura | `/vencimientos?tipo=fianzas` |
| `OBSERVACION_POR_VENCER` / `VENCIDA` | ya existe; los días pasan a parámetro | responsable o equipo + jefatura | `/vencimientos?tipo=observaciones` |
| `PLAZO_PROYECTO_POR_VENCER` | `fechaFin` en N días con entregables sin conformidad | responsable y jefatura | `/proyectos/:id/contrato/plazo` |
| `HABILITACION_POR_VENCER` (fase 3) | `Profesional.habilitadoHasta` en N días | jefatura y el propio profesional si es usuario | `/empresa/profesionales` |
| `RNP_POR_VENCER` (fase 3) | `InscripcionRnp.vigenteHasta` en N días | jefatura | `/empresa/capacidad` |
| `DOCUMENTO_EMPRESA_POR_VENCER` (fase 3) | `DocumentoEmpresa.venceEl` en N días | jefatura | `/empresa/documentos` |
| `CONVOCATORIA_PLAZO` (fase 6) | consultas o presentación en N días | jefatura | `/oportunidades/:id` |

Tiempo real (R2): el evento SSE pasa de `{ tipo }` a `{ tipo: 'cambio', entidad: 'cotizacion' | 'cobro' | …, proyectoId? }` y `useTiempoReal` invalida solo esa clave (hoy invalida todo: `tiempoReal.ts:20`).

---

## 2. Arquitectura de la información

### 2.1 Menú agrupado por etapa del negocio

Hoy el menú tiene dos paneles y los mensajes de clientes viven en «Página web» (`AppLayout.tsx:99`), lejos de Clientes. Propuesta: un solo menú, agrupado por el orden en que avanza un trabajo. El panel «Página web» se conserva solo para quien edita la web.

```
Inicio
Comercial            Mensajes (contador) · Cotizaciones · Clientes · Oportunidades (fase 6)
Proyectos            Proyectos · Expedientes  (equipo: Mis documentos)
Contrato y cobros    Vencimientos · Cobros · Gastos de la empresa
Empresa              Capacidad (RNP, profesionales, experiencia, documentos) · Usuarios · Ajustes · Auditoría
Página web           Mis webs · Páginas · Plantillas · Diseño · Fotos · Servicios · Proyectos realizados · Datos de contacto
Ayuda
```

El equipo técnico ve: Inicio · Proyectos · Mis documentos · Vencimientos (solo lo suyo) · Ayuda.

### 2.2 Un nombre por concepto (continúa N4)

| Concepto | Nombre único | Hoy también se llama | Dónde se corrige |
|---|---|---|---|
| Pago pactado con el cliente | **Cobro** | Cobranzas (menú), «Dinero» (pestaña), «Recursos» (texto de ayuda) | `AppLayout.tsx:69`, `ProyectoPage.tsx:118`, `CobranzasPage.tsx:79` |
| Garantía bancaria | **Carta fianza** | garantía | pestaña «Cobros y garantías» → «Cobros y cartas fianza» |
| Ajustes del proyecto | **Ajustes** | Configuración (URL `/configuracion`) | ruta `/ajustes` con redirección de la antigua |
| Personas con acceso | **Usuarios** | Accesos | `AppLayout.tsx:71` |
| Devolución de la jefatura | **Revisión interna: observada** | Observado | etiquetas de `EstadoEtapa` y `EstadoRevision` |
| Observación del cliente | **Observación de la entidad** | Observación | ya se usa en la pestaña (`ProyectoPage.tsx:130`) |
| Propuesta al cliente | **Cotización** | nota libre «se envió la cotización» | nueva sección |
| Documentos de un proyecto | **Expediente** | Documentos | `DocumentosPage` |

Pestañas del proyecto: **Resumen · Expediente · Contrato · Cobros y gastos · Ajustes**.

### 2.3 Migas (N2) y búsqueda ⌘K (N3)

- La franja superior (`AppLayout.tsx:333-336` según la auditoría) deja la etiqueta fija y muestra migas: `Proyectos › Expediente técnico: Ampliación de redes… › Expediente › Planos`. En 375 px solo el nivel anterior como enlace «‹ Proyecto».
- ⌘K / Ctrl+K abre un diálogo con resultados agrupados: Proyectos, Cotizaciones, Clientes, Secciones del menú. API `GET /buscar?q=` que filtra por rol (el equipo solo ve sus proyectos, sin cotizaciones). En el celular, un ícono de lupa en la franja abre el mismo diálogo a pantalla completa.

---

## 3. Inicio por rol

Formas elegidas con la skill `dataviz` (primero la forma, después el color; el color solo comunica estado).

### 3.1 Jefatura

| Bloque | Pregunta que responde | Forma | Por qué |
|---|---|---|---|
| Fila de cifras | ¿Cómo va el año? | **4 stat tiles**: Por cobrar · Cotizado / ganado en el año · Tasa de éxito · Fianzas que vencen en 30 días | Son valores únicos; un gráfico de una barra sería peor. |
| Embudo comercial | ¿Dónde se quedan las cotizaciones? | **Barras horizontales en el orden del proceso** (Borrador → Enviada → En evaluación → Ganada), un solo tono, cantidad y monto en el rótulo | Etapas con orden natural; las barras en una base común se comparan mejor que un embudo dibujado. |
| Vencimientos de la semana | ¿Qué se me vence? | **Lista** ordenada por fecha con ícono + texto de estado (al día / por vence / vencido) | Son pocos elementos de tipos mezclados; una lista accionable vale más que un gráfico. |
| Margen por proyecto | ¿Qué proyecto pierde plata? | **Lista de medidores**: por fila, nombre, barra «gastado / costo previsto» y cifra; la barra pasa a ámbar y luego a rojo con ícono cuando supera el 80 % / 100 % [umbrales por confirmar con la empresa] | Cada proyecto tiene su propio límite; un medidor por fila alineado se lee de un vistazo. |
| Cobros por mes | ¿Cuánto entra? | **Columnas** de lo cobrado por mes (12 meses), un tono; lo programado como contorno sin relleno | Una sola serie en el tiempo; nunca doble eje. |

Todos los gráficos tienen tooltip al pasar el cursor y una vista de tabla («Ver como tabla»). En 375 px las cifras van en una columna y los gráficos se convierten en listas.

### 3.2 Equipo técnico

Sin gráficos: el equipo necesita saber qué hacer hoy.

| Bloque | Contenido |
|---|---|
| Fila de cifras | Mis entregables pendientes · Observaciones abiertas · Vencen esta semana |
| Mis entregables | Nombre, proyecto, fecha límite, estado interno y ante la entidad; ordenados por fecha. |
| Mis observaciones | Número, documento de la entidad, plazo con estado; acción «Redactar respuesta». |
| Mis plazos | Etapas en las que estoy, con la barra de plazo del proyecto. |

### 3.3 Paleta de estado (validada con `dataviz/scripts/validate_palette.js`)

| Estado | Relleno / ícono | Texto | Resultado del validador (superficie blanca) |
|---|---|---|---|
| Al día | `#3f821c` (brand-600) | `#326719` | pasa banda, croma, CVD y visión normal |
| Por vencer | `#e3a008` | `#92400e` (texto, no el relleno) | contraste del relleno 2.26:1 → **siempre con ícono y texto** |
| Vencido | `#c2261c` | `#c2261c` | pasa |

La primera combinación probada (`#3f821c, #b45309, #c2261c`) **falló**: ámbar y rojo eran indistinguibles con deuteranopía (ΔE 2.5). Se cambió el ámbar por uno más claro.

---

## 4. Pantallas clave (wireframes en texto)

### 4.1 Cotización con partidas de honorarios y versiones

**1440 px**

```
┌ Comercial › Cotizaciones › COT-014-2026 ─────────────────────────────────────────────── ⌘K  🔔 ┐
│ COT-014-2026  Expediente técnico: Mejoramiento de I.E. N.° 10125          [Borrador]          │
│ Municipalidad Distrital de Pimentel · Edificaciones · Pimentel, Chiclayo                       │
│ Versión: [v2 ▾]  v1 enviada el 02/12  ·  validez 30 días      [Duplicar] [Enviar al cliente]  │
├──────────────────────────────────────────────────────────────┬─────────────────────────────────┤
│ Partidas de honorarios                        [+ Partida]    │ Resumen v2                      │
│ #  Descripción              Especialidad  Entreg. Día  Monto │ Honorarios        S/  84 000.00 │
│ 1  Estudio de topografía    Topografía     ☑     15  6 000.00│ Gastos generales  10 %  8 400.00│
│ 2  Planos de arquitectura   Arquitectura   ☑     45 18 000.00│ Utilidad           5 %  4 200.00│
│ 3  Planos de estructuras    Estructuras    ☑     60 22 000.00│ Subtotal              96 600.00 │
│ 4  Metrados y presupuesto   —              ☑     75 14 000.00│ IGV               18 % 17 388.00│
│ …                                                            │ Total             S/ 113 988.00 │
├──────────────────────────────────────────────────────────────┤ % por confirmar ⓘ              │
│ Forma de pago                                 [+ Hito]       ├─────────────────────────────────┤
│ Adelanto                        20 %   S/ 22 797.60          │ Términos de referencia          │
│ Conformidad partida 2           30 %   S/ 34 196.40          │ TDR-IE10125.pdf  1.2 MB  [Ver]  │
│ Conformidad partida 4           50 %   S/ 56 994.00          │ Desde el mensaje del 28/11 ›    │
│ Suma                           100 % ✓                       ├─────────────────────────────────┤
├──────────────────────────────────────────────────────────────┤ Historial                       │
│ Plazo 90 días · Validez 30 días                              │ v2 borrador · hoy               │
└──────────────────────────────────────────────────────────────┴ v1 enviada · 02/12 · S/ 108 300 ┘
```

Montos, porcentajes y fechas en monoespaciada tabular, alineados a la derecha. El panel derecho queda fijo al desplazar.

**375 px**

```
┌───────────────────────────────┐
│ ‹ Cotizaciones          ⌘ 🔔 │
│ COT-014-2026      [Borrador]  │
│ Expediente técnico: I.E. 10125│
│ v2 ▾ · validez 30 días        │
│ Total        S/ 113 988.00    │
├───────────────────────────────┤
│ [Partidas] [Pago] [TDR] [Hist]│
├───────────────────────────────┤
│ 1 Estudio de topografía       │
│   Topografía · día 15         │
│   Entregable          6 000.00│
├───────────────────────────────┤
│ 2 Planos de arquitectura      │
│   Arquitectura · día 45       │
│   Entregable         18 000.00│
├───────────────────────────────┤
│ [+ Partida]                   │
└───────────────────────────────┘
│ [Enviar al cliente]  (fija)   │
```

### 4.2 Conversión a proyecto

Diálogo que muestra qué se va a crear antes de hacerlo. Un clic desde la cotización ganada.

**1440 px**

```
┌ Crear el proyecto de COT-014-2026 ────────────────────────────────────────┐
│ Se creará con los datos de la versión v2 ganada:                          │
│                                                                           │
│ Cliente      Municipalidad Distrital de Pimentel                          │
│ Monto        S/ 113 988.00   [usar monto adjudicado: ______ ]             │
│ Plazo        90 días                                                      │
│ Entregables  4  (Topografía, Arquitectura, Estructuras, Metrados)        │
│ Cobros       3 programados (20 % · 30 % · 50 %)                           │
│ Costo previsto S/ 84 000.00 (honorarios, base del margen)                │
│                                                                           │
│ Completa lo que la cotización no tiene:                                   │
│ Fecha de inicio [__/__/____]  Fin: calculado                              │
│ Responsable     [Arq. Carlos Rivera ▾]                                    │
│ N.° de contrato [______________]  Fecha del contrato [__/__/____]         │
│                                                                           │
│                                   [Cancelar]  [Crear proyecto]            │
└───────────────────────────────────────────────────────────────────────────┘
```

**375 px:** el mismo contenido como hoja a pantalla completa, con el resumen plegable («Ver lo que se crea») y el botón fijo abajo. Después de crear, va al Resumen del proyecto con un aviso: «Proyecto creado con 4 entregables y 3 cobros».

### 4.3 Cronograma de pagos (Proyecto › Cobros y gastos › Cobros)

**1440 px**

```
┌ Cobros ───────────────────────────────────────────────────────────────────────────┐
│ Contrato S/ 113 988.00 │ Facturado 22 797.60 │ Cobrado 22 797.60 │ Por facturar …  │
│ ▕██████░░░░░░░░░░░░░░░░░░░░░░▏ 20 % cobrado                                       │
├───────────────────────────────────────────────────────────────────────────────────┤
│ Hito                     Entregable        Estado ent.  Cobro       Monto     Neto │
│ Adelanto                 —                 —            ● Cobrado  22 797.60  …   │
│ Conformidad partida 2    Planos de arq.    Presentado   ○ Program. 34 196.40  …   │
│ Conformidad partida 4    Metrados y pres.  —            ○ Program. 56 994.00  …   │
│                                                         [Facturar] en cada fila   │
├───────────────────────────────────────────────────────────────────────────────────┤
│ Amortización del adelanto: 22 797.60 · amortizado 0.00 · saldo 22 797.60          │
│ Cartas fianza: Fiel cumplimiento N.° 0123 · vence 15/01/2027  ▲ por vencer (35 d) │
└───────────────────────────────────────────────────────────────────────────────────┘
```

«Facturar» abre el cobro con la detracción ya calculada con el parámetro vigente y la amortización sugerida [regla de amortización por confirmar con la empresa].

**375 px:** cada hito es una tarjeta: concepto, entregable, estado con ícono y texto, monto en monoespaciada y un botón «Facturar» de 44 px.

### 4.4 Vencimientos (Contrato y cobros › Vencimientos)

Resuelve las tareas 4 y 5 en un clic.

**1440 px**

```
┌ Vencimientos ──────────────────────────────────────────────────────────────────────┐
│ [Esta semana] [Este mes] [30 días] [Vencidos]      Tipo: [Todos ▾]  Proyecto: [▾] │
├────────────────────────────────────────────────────────────────────────────────────┤
│ ✕ Vencido   Observación N.° 3   Oficio 123-2026-MDP     I.E. 10125   venció 09/12 │
│ ▲ 2 días    Carta fianza 0123   Fiel cumplimiento       Redes Pimentel  13/12     │
│ ▲ 4 días    Entregable          Planos de estructuras   I.E. 10125      15/12     │
│ ● 12 días   Cobro programado    Conformidad partida 2   I.E. 10125      23/12     │
│ ● 20 días   Habilitación CIP    Ing. María Torres       —               31/12     │
└────────────────────────────────────────────────────────────────────────────────────┘
```

Fecha en monoespaciada; el estado siempre con ícono y texto (✕ vencido, ▲ por vencer, ● al día); el umbral de «por vencer» sale del parámetro de cada tipo. Los filtros viven en la URL (como P1 de la auditoría).

**375 px:** filtros como fila desplazable de chips; cada vencimiento es una tarjeta con la fecha en grande a la izquierda y el tipo y el proyecto a la derecha.

---

## 5. Web pública

| Cambio | Detalle |
|---|---|
| CTA «Solicitar cotización» | Un solo texto en cabecera, portada y cada servicio. Lleva a `contacto.php?servicio=<slug>` con el servicio ya elegido. |
| Formulario calificado | Servicio · Tipo de cliente (municipalidad, gobierno regional, empresa, persona — el enum `TipoCliente`) · Ubicación de la obra · Plazo deseado · Adjuntar TDR (PDF, tope = `MAX_UPLOAD_MB` actual, firma verificada con `verificarFirmaArchivo`) · Mensaje. El tipo de consulta queda como «Cotización» o «Consulta técnica». Campo trampa y límite de envíos se mantienen. |
| De mensaje a cotización en un clic | En Mensajes, «Crear cotización» abre la cotización con cliente (lo crea si no existe, con tipo y entidad del mensaje), servicio, ubicación, plazo y TDR ya cargados. El mensaje pasa a RESPONDIDO y enlaza a la cotización. |
| Páginas de servicio con entregables | `servicio.php?slug=` (o ruta CMS) por servicio: qué entrega (los `items`, que hoy están ocultos tras «Ver más»), para quién, proyectos de ese servicio y el CTA. JSON-LD `Service`. |
| Proyectos realizados filtrables | Filtro por rubro (`ProyectoWeb.rubro`) en el tema base, sin deducirlo de palabras del título (`config.php:200-214`). |
| Bloque de credibilidad | Nuevo bloque CMS «credibilidad»: razón social, RUC 20610231676, especialidades y categorías del RNP leídas de `InscripcionRnp` (las mismas que hoy están en `config.php:54-65`: edificaciones C, saneamiento C, viales B, electromecánicas A, represas e irrigaciones A). |
| Cifras fijas | «90 % conformidad en entregables» y «17+ expedientes» no salen de datos (`nosotros.php:37`, `inicio.php:36`). Propuesta: calcularlas desde `ExperienciaAcreditada` o quitarlas. **No se tocan sin aprobación** [por confirmar con la empresa]. |

No se modifican los textos legales (`privacidad.php`) ni los datos de contacto. Si el TDR adjunto cambia lo que dice la política de privacidad sobre el formulario, se te consultará antes.

---

## 6. Dirección visual (auditoría §3, aplicada con `frontend-design`)

**Idea:** la intranet como un expediente técnico. La pantalla se lee como un cuadro de metrados: cifras alineadas, color solo cuando algo pide atención.

| Token | Valor | Uso |
|---|---|---|
| Grafito | `#202625` (slate-900) | menú lateral y texto principal |
| Papel | `#f7f8f7` (slate-50) / blanco | fondo y tarjetas |
| Verde de acción | `#3f821c` (brand-600, 5.2:1 sobre blanco) | **botón primario** y la acción principal de cada pantalla; hoy el primario es grafito (`Button.tsx:16`) |
| Al día / Por vencer / Vencido | `#3f821c` / `#e3a008` / `#c2261c` | solo estado, siempre con ícono y texto (§3.3) |
| Texto secundario | `#4a5450` (slate-600) | etiquetas en minúscula, 12–13 px |

| Tipografía | Rol |
|---|---|
| Plus Jakarta Sans (la actual) | interfaz, títulos y texto |
| IBM Plex Mono con `font-variant-numeric: tabular-nums` | **solo** montos, metrados, porcentajes y fechas en tablas, resúmenes y cronogramas; se carga desde Google Fonts igual que la actual (`frontend/index.html:17`), sin dependencias npm |
| Escala | 12 / 14 / 16 / 20 / 28 px; etiquetas en minúscula, sin MAYÚSCULAS espaciadas (`Display.tsx:107`, `AppLayout.tsx:214`) |

| Se quita | Por qué |
|---|---|
| Borde verde en todas las tarjetas de cifras (`Display.tsx:103`) | El borde aparece solo cuando la cifra está en alerta, con el color del estado. |
| Mancha difuminada del detalle del proyecto | No informa. |
| Etiqueta fija «Gestión de proyectos y documentos» | La franja pasa a ser migas + ⌘K. |

**Elemento memorable (uno solo):** la **barra de plazo** en la cabecera de cada proyecto: inicio, hoy, fin original y fin vigente (ampliaciones aprobadas), con los entregables como marcas sobre la barra y su estado. Reemplaza la mancha decorativa y es lo primero que mira el ingeniero.

---

## 7. Plan por fases

Orden ajustado con la evidencia del mapa: se mantiene el orden sugerido, con dos cambios. (a) Los **parámetros** entran en la fase 1, porque la cotización necesita IGV, GG y utilidad configurables desde el primer día. (b) La parte de la web que alimenta la cotización (campos y adjunto en `MensajeContacto` y la API) entra en la fase 1; el formulario PHP queda en la fase 5.

| Fase | Contenido | Severidad | Esfuerzo | Impacto medible |
|---|---|---|---|---|
| **1. Cotización → proyecto (D2 + D3)** | `ParametroNegocio` (+ pantalla Ajustes › Parámetros); `Cotizacion`, versiones, partidas, hitos; «Crear cotización» desde un mensaje; conversión en un clic; número y fecha de contrato; menú por etapas + N4 + migas (N2) + ⌘K (N3); tokens visuales (verde de acción, monoespaciada, paleta de estado) | **Alta** | L | Tarea 1: ~10 clics y 7 campos → 3 clics; tarea 2: 3 + 4 por entregable + 4 por cobro → 2 clics + 4 campos |
| **2. Vencimientos y cobros (D6 + D5)** | Entregable ↔ cobro, estado ante la entidad y conformidad, amortización de adelantos, carta ↔ adelanto, observación ↔ entregable; pantalla **Vencimientos**; penalidad y detracción calculadas en la API con parámetros; avisos nuevos; R2 en las entidades nuevas | **Alta** | M | Tarea 3: 9 clics → 4; tarea 4: sin filtro por mes → 1 clic con filtro; tarea 5: 9–13 clics → 1 |
| **3. Capacidad para postular (D8)** | RNP en la base, experiencia acreditada, documentos de la empresa, regla RNP, avisos de vencimiento; profesionales y equipo propuesto **solo si se responde que sí a la pregunta 11** | Media | M | La propuesta técnica sale de datos; avisos antes de que venza una habilitación |
| **4. Rentabilidad (D7)** | Costo previsto (viene de la fase 1) frente a gasto real; lista de medidores en Inicio; desviación por proyecto | Media | S | Margen y desviación visibles por proyecto |
| **5. Web (D9)** | Formulario calificado con TDR, páginas de servicio, filtro por rubro, bloque de credibilidad, cifras derivadas de datos (si se aprueba) | Media | M | Solicitudes con tipo de cliente, ubicación y TDR; menos idas y vueltas |
| **6. Oportunidades públicas (D1)** | `Oportunidad` con fechas del proceso, especialidad y categoría exigidas, avisos de plazos, «Cotizar» desde la oportunidad | Baja | M | Calendario de convocatorias en un solo lugar |

**Transversal en cada fase** (pendientes de la auditoría): skeletons de tabla y cifras en las pantallas nuevas (C1); pestañas del proyecto con `lazy()` (R1, en la fase 1, porque se tocan las pestañas); invalidación selectiva (R2) en cada entidad nueva; componentes por partes, sin monolitos (R3): la cotización se arma como `CotizacionProvider` + `Partidas`, `Hitos`, `Resumen`, `Historial`. `PlanosTab`, `CmsEditorPage` e `ImportarGastosModal` se dividen solo si una fase los toca.

Cada fase sigue el orden: esquema y migración (te enseño el diff y espero tu OK) → reglas y API con zod, permisos y pruebas en `backend/scripts/e2e.ts` → pantallas → web. Un commit local por fase.

---

## 8. Supuestos y preguntas para la empresa

Todas **[por confirmar con la empresa]**:

1. ¿Las cotizaciones privadas y las propuestas a entidades públicas usan el mismo formato, o la pública necesita los anexos del procedimiento?
2. ¿El correlativo `COT-NNN-AAAA` les sirve, o ya usan otra numeración?
3. ¿Qué validez suelen dar a una cotización (días)?
4. ¿Los honorarios se pactan por entregable, por especialidad o ambos?
5. ¿La forma de pago típica es adelanto + pagos por conformidad? ¿Cómo se amortiza el adelanto (proporcional a cada pago o en los primeros)?
6. ¿Qué porcentaje de detracción aplican hoy a sus servicios? (el código sugiere 12 %; se deja como parámetro)
7. ¿Con qué factor F y tope calculan la penalidad por mora? (el código usa 0.40 / 0.25 y 10 %, con referencia al D.S. 009-2025-EF; se deja como parámetro) [por confirmar con la normativa vigente: Ley 32069 y su reglamento]
8. En supervisión: ¿el informe mensual lleva valorización de la obra, del servicio de supervisión o de ambos? ¿Qué campos tiene?
9. En diseño privado: ¿las etapas son anteproyecto → proyecto → licencia? ¿Quién tramita la licencia?
10. ¿Debe el equipo técnico ver las cotizaciones (sin montos)?
11. El personal se sacó de la intranet a propósito («se gestiona fuera de la intranet», migración `20261205030000_quitar_personal`). ¿Quieren un registro **mínimo** de colegiatura y habilitación del personal clave solo para las propuestas y sus avisos de vencimiento, o eso también queda fuera? ¿Participan profesionales externos?
12. ¿Hasta cuándo está vigente su inscripción en el RNP y qué documentos de la empresa vencen?
13. ¿De dónde salen las cifras «90 % de conformidad» y «17+ expedientes» de la web? ¿Se mantienen, se calculan o se quitan?
14. ¿Quieren el margen neto con prorrateo de los gastos de la oficina, o solo el margen por proyecto?
15. ¿Qué umbrales usan para «por vencer»: 15 días para fianzas, 2 para observaciones, 3 para entregables (los actuales) u otros?
16. Categorías del RNP para consultores de obra: ¿A–D? [por confirmar con la normativa vigente]
