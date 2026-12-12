-- Fase 5: especialidad de los proyectos que muestra la web y el servicio acreditado del que salieron (ambos opcionales)
-- AlterTable
ALTER TABLE "ProyectoWeb" ADD COLUMN     "experienciaId" INTEGER,
ADD COLUMN     "rubro" "RubroObra";

-- CreateIndex
CREATE UNIQUE INDEX "ProyectoWeb_experienciaId_key" ON "ProyectoWeb"("experienciaId");

-- AddForeignKey
ALTER TABLE "ProyectoWeb" ADD CONSTRAINT "ProyectoWeb_experienciaId_fkey" FOREIGN KEY ("experienciaId") REFERENCES "ExperienciaAcreditada"("id") ON DELETE SET NULL ON UPDATE CASCADE;
