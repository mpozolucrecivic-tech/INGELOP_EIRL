-- Varias webs desde la misma intranet («Mis webs»).
-- La web actual pasa a ser el sitio "ingelop" (id 1) y se queda con TODO el contenido que ya existe:
-- páginas y su historial, diseño, servicios, proyectos realizados, datos de contacto y mensajes.
-- La biblioteca de fotos (MedioCms) sigue siendo una sola, compartida por todas las webs.

-- 1) Tabla de sitios y la web actual
CREATE TABLE "Sitio" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "url" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sitio_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Sitio_slug_key" ON "Sitio"("slug");

-- url vacía: la web principal sigue usando CMS_WEB_URL, como hasta ahora
INSERT INTO "Sitio" ("id", "slug", "nombre", "url", "activo", "actualizadoEn")
VALUES (1, 'ingelop', 'INGELOP', NULL, true, CURRENT_TIMESTAMP);
SELECT setval(pg_get_serial_sequence('"Sitio"', 'id'), 1);

-- 2) Todo lo existente pertenece a la web 1 (el DEFAULT solo sirve para rellenar y se quita enseguida)
ALTER TABLE "RevisionCms" DROP CONSTRAINT "RevisionCms_documentoClave_fkey";

DROP INDEX "ProyectoWeb_activo_orden_idx";
DROP INDEX "RevisionCms_documentoClave_fecha_idx";
DROP INDEX "Servicio_activo_orden_idx";
DROP INDEX "Servicio_slug_key";

ALTER TABLE "DatoSitio" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "DocumentoCms" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "MensajeContacto" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "ProyectoWeb" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "RevisionCms" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Servicio" ADD COLUMN "sitioId" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "DatoSitio" ALTER COLUMN "sitioId" DROP DEFAULT;
ALTER TABLE "DocumentoCms" ALTER COLUMN "sitioId" DROP DEFAULT;
ALTER TABLE "MensajeContacto" ALTER COLUMN "sitioId" DROP DEFAULT;
ALTER TABLE "ProyectoWeb" ALTER COLUMN "sitioId" DROP DEFAULT;
ALTER TABLE "RevisionCms" ALTER COLUMN "sitioId" DROP DEFAULT;
ALTER TABLE "Servicio" ALTER COLUMN "sitioId" DROP DEFAULT;

-- 3) Claves por web: la misma clave (p. ej. "configuracion" o el slug de un servicio) puede repetirse en otra web
ALTER TABLE "DatoSitio" DROP CONSTRAINT "DatoSitio_pkey", ADD CONSTRAINT "DatoSitio_pkey" PRIMARY KEY ("sitioId", "clave");
ALTER TABLE "DocumentoCms" DROP CONSTRAINT "DocumentoCms_pkey", ADD CONSTRAINT "DocumentoCms_pkey" PRIMARY KEY ("sitioId", "clave");

CREATE INDEX "ProyectoWeb_sitioId_activo_orden_idx" ON "ProyectoWeb"("sitioId", "activo", "orden");
CREATE INDEX "RevisionCms_sitioId_documentoClave_fecha_idx" ON "RevisionCms"("sitioId", "documentoClave", "fecha");
CREATE INDEX "Servicio_sitioId_activo_orden_idx" ON "Servicio"("sitioId", "activo", "orden");
CREATE UNIQUE INDEX "Servicio_sitioId_slug_key" ON "Servicio"("sitioId", "slug");

-- 4) Claves foráneas (una web con contenido no se puede borrar: se pausa)
ALTER TABLE "Servicio" ADD CONSTRAINT "Servicio_sitioId_fkey" FOREIGN KEY ("sitioId") REFERENCES "Sitio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MensajeContacto" ADD CONSTRAINT "MensajeContacto_sitioId_fkey" FOREIGN KEY ("sitioId") REFERENCES "Sitio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DatoSitio" ADD CONSTRAINT "DatoSitio_sitioId_fkey" FOREIGN KEY ("sitioId") REFERENCES "Sitio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProyectoWeb" ADD CONSTRAINT "ProyectoWeb_sitioId_fkey" FOREIGN KEY ("sitioId") REFERENCES "Sitio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DocumentoCms" ADD CONSTRAINT "DocumentoCms_sitioId_fkey" FOREIGN KEY ("sitioId") REFERENCES "Sitio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RevisionCms" ADD CONSTRAINT "RevisionCms_sitioId_documentoClave_fkey" FOREIGN KEY ("sitioId", "documentoClave") REFERENCES "DocumentoCms"("sitioId", "clave") ON DELETE CASCADE ON UPDATE CASCADE;
