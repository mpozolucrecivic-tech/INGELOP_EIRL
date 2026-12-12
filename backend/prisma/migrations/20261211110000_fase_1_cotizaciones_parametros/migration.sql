-- CreateEnum
CREATE TYPE "EstadoCotizacion" AS ENUM ('BORRADOR', 'ENVIADA', 'EN_EVALUACION', 'GANADA', 'PERDIDA', 'DESIERTA', 'VENCIDA');

-- CreateEnum
CREATE TYPE "MotivoPerdida" AS ENUM ('PRECIO', 'PUNTAJE_TECNICO', 'NO_ADMITIDA', 'CLIENTE_DESISTIO', 'OTRO');

-- CreateEnum
CREATE TYPE "TipoCobro" AS ENUM ('ADELANTO', 'ENTREGABLE', 'VALORIZACION', 'OTRO');

-- CreateEnum
CREATE TYPE "TipoPartida" AS ENUM ('ENTREGABLE', 'ESPECIALIDAD', 'OTRO');

-- AlterTable
ALTER TABLE "MensajeContacto" ADD COLUMN     "adjuntoNombre" TEXT,
ADD COLUMN     "adjuntoRuta" TEXT,
ADD COLUMN     "adjuntoTamano" INTEGER,
ADD COLUMN     "plazoDeseado" TEXT,
ADD COLUMN     "tipoCliente" "TipoCliente",
ADD COLUMN     "ubicacion" TEXT;

-- AlterTable
ALTER TABLE "Proyecto" ADD COLUMN     "costoPrevisto" DECIMAL(12,2),
ADD COLUMN     "fechaContrato" DATE,
ADD COLUMN     "numeroContrato" TEXT;

-- CreateTable
CREATE TABLE "ParametroNegocio" (
    "clave" TEXT NOT NULL,
    "valor" DECIMAL(12,4) NOT NULL,
    "unidad" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "fuente" TEXT,
    "confirmado" BOOLEAN NOT NULL DEFAULT false,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParametroNegocio_pkey" PRIMARY KEY ("clave")
);

-- CreateTable
CREATE TABLE "Cotizacion" (
    "id" SERIAL NOT NULL,
    "codigo" TEXT NOT NULL,
    "clienteId" INTEGER NOT NULL,
    "mensajeId" INTEGER,
    "objeto" TEXT NOT NULL,
    "tipoServicio" "TipoServicio" NOT NULL,
    "rubro" "RubroObra" NOT NULL,
    "ubicacion" TEXT,
    "plazoDias" INTEGER NOT NULL,
    "validezDias" INTEGER NOT NULL,
    "estado" "EstadoCotizacion" NOT NULL DEFAULT 'BORRADOR',
    "fechaEnvio" DATE,
    "fechaResultado" DATE,
    "motivoPerdida" "MotivoPerdida",
    "detalleResultado" TEXT,
    "montoAdjudicado" DECIMAL(14,2),
    "responsableId" INTEGER NOT NULL,
    "proyectoId" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cotizacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CotizacionVersion" (
    "id" SERIAL NOT NULL,
    "cotizacionId" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "gastosGeneralesPct" DECIMAL(5,2) NOT NULL,
    "utilidadPct" DECIMAL(5,2) NOT NULL,
    "igvPct" DECIMAL(5,2) NOT NULL,
    "nota" TEXT,
    "enviadaEn" TIMESTAMP(3),
    "creadoPorId" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CotizacionVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartidaHonorario" (
    "id" SERIAL NOT NULL,
    "versionId" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "tipo" "TipoPartida" NOT NULL DEFAULT 'ENTREGABLE',
    "descripcion" TEXT NOT NULL,
    "especialidad" "Especialidad",
    "esEntregable" BOOLEAN NOT NULL DEFAULT true,
    "diasDesdeInicio" INTEGER,
    "cantidad" DECIMAL(12,2) NOT NULL DEFAULT 1,
    "unidad" TEXT NOT NULL DEFAULT 'glb',
    "precioUnitario" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "PartidaHonorario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HitoPago" (
    "id" SERIAL NOT NULL,
    "versionId" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "concepto" TEXT NOT NULL,
    "tipo" "TipoCobro" NOT NULL DEFAULT 'ENTREGABLE',
    "porcentaje" DECIMAL(5,2) NOT NULL,
    "partidaId" INTEGER,

    CONSTRAINT "HitoPago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdjuntoCotizacion" (
    "id" SERIAL NOT NULL,
    "cotizacionId" INTEGER NOT NULL,
    "esTdr" BOOLEAN NOT NULL DEFAULT false,
    "nombreArchivo" TEXT NOT NULL,
    "ruta" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "tipoArchivo" TEXT NOT NULL,
    "usuarioId" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdjuntoCotizacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cotizacion_codigo_key" ON "Cotizacion"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Cotizacion_mensajeId_key" ON "Cotizacion"("mensajeId");

-- CreateIndex
CREATE UNIQUE INDEX "Cotizacion_proyectoId_key" ON "Cotizacion"("proyectoId");

-- CreateIndex
CREATE INDEX "Cotizacion_estado_fechaEnvio_idx" ON "Cotizacion"("estado", "fechaEnvio");

-- CreateIndex
CREATE INDEX "Cotizacion_clienteId_idx" ON "Cotizacion"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "CotizacionVersion_cotizacionId_numero_key" ON "CotizacionVersion"("cotizacionId", "numero");

-- CreateIndex
CREATE INDEX "PartidaHonorario_versionId_orden_idx" ON "PartidaHonorario"("versionId", "orden");

-- CreateIndex
CREATE INDEX "HitoPago_versionId_orden_idx" ON "HitoPago"("versionId", "orden");

-- CreateIndex
CREATE INDEX "AdjuntoCotizacion_cotizacionId_idx" ON "AdjuntoCotizacion"("cotizacionId");

-- CreateIndex
CREATE UNIQUE INDEX "MensajeContacto_adjuntoRuta_key" ON "MensajeContacto"("adjuntoRuta");

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_mensajeId_fkey" FOREIGN KEY ("mensajeId") REFERENCES "MensajeContacto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "Proyecto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CotizacionVersion" ADD CONSTRAINT "CotizacionVersion_cotizacionId_fkey" FOREIGN KEY ("cotizacionId") REFERENCES "Cotizacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CotizacionVersion" ADD CONSTRAINT "CotizacionVersion_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartidaHonorario" ADD CONSTRAINT "PartidaHonorario_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "CotizacionVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HitoPago" ADD CONSTRAINT "HitoPago_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "CotizacionVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HitoPago" ADD CONSTRAINT "HitoPago_partidaId_fkey" FOREIGN KEY ("partidaId") REFERENCES "PartidaHonorario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjuntoCotizacion" ADD CONSTRAINT "AdjuntoCotizacion_cotizacionId_fkey" FOREIGN KEY ("cotizacionId") REFERENCES "Cotizacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjuntoCotizacion" ADD CONSTRAINT "AdjuntoCotizacion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Parámetros iniciales: los mismos valores que hasta ahora estaban fijos en el código.
-- Todos quedan sin confirmar; la intranet los muestra como «por confirmar».
INSERT INTO "ParametroNegocio" ("clave", "valor", "unidad", "descripcion", "fuente", "confirmado", "actualizadoEn") VALUES
  ('detraccion_pct', 12, '%', 'Detracción sugerida sobre el monto del comprobante', 'Valor que usaba la intranet (CobroModal). Por confirmar con la tabla vigente de SUNAT', false, CURRENT_TIMESTAMP),
  ('igv_pct', 18, '%', 'IGV de las cotizaciones nuevas', 'Valor por defecto de los presupuestos. Por confirmar con SUNAT', false, CURRENT_TIMESTAMP),
  ('gastos_generales_pct', 10, '%', 'Gastos generales de las cotizaciones nuevas', 'Valor por defecto de los presupuestos. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('utilidad_pct', 5, '%', 'Utilidad de las cotizaciones nuevas', 'Valor por defecto de los presupuestos. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('cotizacion_validez_dias', 30, 'días', 'Validez de una cotización nueva', 'Decisión 3. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('amortizacion_adelanto_modo', 1, 'modo', 'Cómo se descuenta el adelanto en los pagos (1 = proporcional a cada pago)', 'Decisión 5. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('fianza_fiel_cumplimiento_pct', 10, '%', 'Monto sugerido de la carta de fiel cumplimiento', 'Valor que usaba la intranet (CartaModal). Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_factor', 0.10, 'factor', 'Penalidad diaria = factor × monto ÷ (F × plazo)', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_f_corto', 0.40, 'factor', 'F para plazos de hasta el umbral', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_f_largo', 0.25, 'factor', 'F para plazos mayores al umbral (consultorías, bienes y servicios)', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_f_obras', 0.15, 'factor', 'F para plazos mayores al umbral (obras)', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_umbral_dias', 60, 'días', 'Plazo que separa F corto de F largo', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('penalidad_tope_pct', 10, '%', 'Tope de la penalidad sobre el monto vigente', 'Por confirmar con la normativa vigente: Ley 32069 y su reglamento', false, CURRENT_TIMESTAMP),
  ('aviso_fianza_dias', 15, 'días', 'Avisar de una carta fianza que vence dentro de estos días', 'Decisión 15', false, CURRENT_TIMESTAMP),
  ('aviso_observacion_dias', 2, 'días', 'Avisar de una observación de la entidad que vence dentro de estos días', 'Decisión 15', false, CURRENT_TIMESTAMP),
  ('aviso_entregable_dias', 3, 'días', 'Avisar de un entregable que vence dentro de estos días', 'Decisión 15', false, CURRENT_TIMESTAMP),
  ('factura_sin_cobrar_dias', 30, 'días', 'Avisar de una factura emitida que sigue sin cobrar', 'Valor que usaba la intranet', false, CURRENT_TIMESTAMP),
  ('aviso_plazo_proyecto_dias', 15, 'días', 'Avisar cuando el plazo del proyecto termina dentro de estos días', 'Umbral que usaba la pestaña Plazo', false, CURRENT_TIMESTAMP),
  ('aviso_cotizacion_dias', 5, 'días', 'Avisar de una cotización cuya validez termina dentro de estos días', 'Valor nuevo elegido sin consultar. Por confirmar con la empresa', false, CURRENT_TIMESTAMP)
ON CONFLICT ("clave") DO NOTHING;
