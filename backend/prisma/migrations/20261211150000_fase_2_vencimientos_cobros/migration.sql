-- CreateEnum
CREATE TYPE "EstadoEntidad" AS ENUM ('PRESENTADO', 'OBSERVADO', 'CONFORME');

-- AlterTable
ALTER TABLE "CartaFianza" ADD COLUMN     "cobroAdelantoId" INTEGER;

-- AlterTable
ALTER TABLE "Cobro" ADD COLUMN     "amortizacion" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "entregableId" INTEGER,
ADD COLUMN     "tipo" "TipoCobro" NOT NULL DEFAULT 'ENTREGABLE';

-- AlterTable
ALTER TABLE "Entregable" ADD COLUMN     "documentoConformidad" TEXT,
ADD COLUMN     "especialidad" "Especialidad",
ADD COLUMN     "estadoEntidad" "EstadoEntidad",
ADD COLUMN     "fechaConformidad" DATE,
ADD COLUMN     "fechaPresentacion" DATE;

-- AlterTable
ALTER TABLE "ObservacionEntidad" ADD COLUMN     "entregableId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "CartaFianza_cobroAdelantoId_key" ON "CartaFianza"("cobroAdelantoId");

-- CreateIndex
CREATE UNIQUE INDEX "Cobro_entregableId_key" ON "Cobro"("entregableId");

-- CreateIndex
CREATE INDEX "Entregable_estadoEntidad_idx" ON "Entregable"("estadoEntidad");

-- CreateIndex
CREATE INDEX "ObservacionEntidad_entregableId_idx" ON "ObservacionEntidad"("entregableId");

-- AddForeignKey
ALTER TABLE "Cobro" ADD CONSTRAINT "Cobro_entregableId_fkey" FOREIGN KEY ("entregableId") REFERENCES "Entregable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartaFianza" ADD CONSTRAINT "CartaFianza_cobroAdelantoId_fkey" FOREIGN KEY ("cobroAdelantoId") REFERENCES "Cobro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObservacionEntidad" ADD CONSTRAINT "ObservacionEntidad_entregableId_fkey" FOREIGN KEY ("entregableId") REFERENCES "Entregable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

