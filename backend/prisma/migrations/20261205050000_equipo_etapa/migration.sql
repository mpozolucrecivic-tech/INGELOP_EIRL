-- Una etapa puede tener varias personas a cargo (su equipo). Se conserva quien ya estaba asignado.
CREATE TABLE "EtapaEncargado" (
    "etapaId" INTEGER NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    CONSTRAINT "EtapaEncargado_pkey" PRIMARY KEY ("etapaId","usuarioId")
);
CREATE INDEX "EtapaEncargado_usuarioId_idx" ON "EtapaEncargado"("usuarioId");
ALTER TABLE "EtapaEncargado" ADD CONSTRAINT "EtapaEncargado_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "Etapa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EtapaEncargado" ADD CONSTRAINT "EtapaEncargado_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "EtapaEncargado" ("etapaId", "usuarioId")
SELECT "id", "responsableId" FROM "Etapa" WHERE "responsableId" IS NOT NULL;

ALTER TABLE "Etapa" DROP CONSTRAINT "Etapa_responsableId_fkey";
ALTER TABLE "Etapa" DROP COLUMN "responsableId";
