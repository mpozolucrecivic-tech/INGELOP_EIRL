-- CreateEnum
CREATE TYPE "OrigenOportunidad" AS ENUM ('WEB', 'CONVOCATORIA', 'DIRECTO');

-- CreateEnum
CREATE TYPE "EstadoOportunidad" AS ENUM ('NUEVA', 'EN_EVALUACION', 'DESCARTADA', 'COTIZADA');

-- AlterTable
ALTER TABLE "Cotizacion" ADD COLUMN     "oportunidadId" INTEGER;

-- CreateTable
CREATE TABLE "Oportunidad" (
    "id" SERIAL NOT NULL,
    "origen" "OrigenOportunidad" NOT NULL,
    "estado" "EstadoOportunidad" NOT NULL DEFAULT 'NUEVA',
    "clienteId" INTEGER,
    "entidad" TEXT,
    "objeto" TEXT NOT NULL,
    "tipoProcedimiento" TEXT,
    "nomenclatura" TEXT,
    "valorReferencial" DECIMAL(14,2),
    "rubro" "RubroObra",
    "categoriaExigida" TEXT,
    "fechaConsultas" DATE,
    "fechaPresentacion" DATE,
    "fechaBuenaPro" DATE,
    "motivoDescarte" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Oportunidad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Oportunidad_estado_fechaPresentacion_idx" ON "Oportunidad"("estado", "fechaPresentacion");

-- CreateIndex
CREATE INDEX "Cotizacion_oportunidadId_idx" ON "Cotizacion"("oportunidadId");

-- AddForeignKey
ALTER TABLE "Cotizacion" ADD CONSTRAINT "Cotizacion_oportunidadId_fkey" FOREIGN KEY ("oportunidadId") REFERENCES "Oportunidad"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Oportunidad" ADD CONSTRAINT "Oportunidad_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Días de anticipación con que se avisa de las consultas y de la presentación de propuestas
INSERT INTO "ParametroNegocio" ("clave", "valor", "unidad", "descripcion", "fuente", "confirmado", "actualizadoEn") VALUES
  ('aviso_oportunidad_dias', 5, 'días', 'Avisar de las consultas o la presentación de propuestas de una oportunidad que vencen dentro de estos días', 'Valor nuevo elegido sin consultar. Por confirmar con la empresa', false, CURRENT_TIMESTAMP)
ON CONFLICT ("clave") DO NOTHING;
