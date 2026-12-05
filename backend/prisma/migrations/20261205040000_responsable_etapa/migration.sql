-- Cada etapa del proyecto puede tener una persona a cargo (con acceso al proyecto)
ALTER TABLE "Etapa" ADD COLUMN "responsableId" INTEGER;
ALTER TABLE "Etapa" ADD CONSTRAINT "Etapa_responsableId_fkey" FOREIGN KEY ("responsableId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
