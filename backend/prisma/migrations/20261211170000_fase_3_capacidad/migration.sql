-- AlterTable
ALTER TABLE "Cotizacion" ADD COLUMN     "categoriaExigida" TEXT,
ADD COLUMN     "motivoRnp" TEXT;

-- CreateTable
CREATE TABLE "InscripcionRnp" (
    "rubro" "RubroObra" NOT NULL,
    "categoria" TEXT NOT NULL,
    "vigenteHasta" DATE,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InscripcionRnp_pkey" PRIMARY KEY ("rubro")
);

-- CreateTable
CREATE TABLE "ExperienciaAcreditada" (
    "id" SERIAL NOT NULL,
    "proyectoId" INTEGER,
    "cliente" TEXT NOT NULL,
    "objeto" TEXT NOT NULL,
    "rubro" "RubroObra" NOT NULL,
    "especialidad" "Especialidad",
    "monto" DECIMAL(14,2) NOT NULL,
    "fechaConformidad" DATE NOT NULL,
    "tipoDocumento" TEXT NOT NULL,
    "ruta" TEXT,
    "nombreArchivo" TEXT,
    "tamano" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExperienciaAcreditada_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoEmpresa" (
    "id" SERIAL NOT NULL,
    "tipo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "venceEl" DATE,
    "ruta" TEXT NOT NULL,
    "nombreArchivo" TEXT NOT NULL,
    "tamano" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentoEmpresa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExperienciaAcreditada_ruta_key" ON "ExperienciaAcreditada"("ruta");

-- CreateIndex
CREATE INDEX "ExperienciaAcreditada_rubro_fechaConformidad_idx" ON "ExperienciaAcreditada"("rubro", "fechaConformidad");

-- CreateIndex
CREATE INDEX "ExperienciaAcreditada_proyectoId_idx" ON "ExperienciaAcreditada"("proyectoId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoEmpresa_ruta_key" ON "DocumentoEmpresa"("ruta");

-- CreateIndex
CREATE INDEX "DocumentoEmpresa_venceEl_idx" ON "DocumentoEmpresa"("venceEl");

-- AddForeignKey
ALTER TABLE "ExperienciaAcreditada" ADD CONSTRAINT "ExperienciaAcreditada_proyectoId_fkey" FOREIGN KEY ("proyectoId") REFERENCES "Proyecto"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Datos: las especialidades y categorías que la web ya publicaba (web/includes/config.php, ficha RNP de setiembre de 2026).
-- La vigencia queda vacía: la completa la empresa en Empresa › Capacidad.
INSERT INTO "InscripcionRnp" ("rubro", "categoria", "vigenteHasta", "actualizadoEn") VALUES
  ('EDIFICACIONES', 'C', NULL, CURRENT_TIMESTAMP),
  ('SANEAMIENTO', 'C', NULL, CURRENT_TIMESTAMP),
  ('VIALES', 'B', NULL, CURRENT_TIMESTAMP),
  ('ELECTROMECANICAS', 'A', NULL, CURRENT_TIMESTAMP),
  ('REPRESAS_IRRIGACIONES', 'A', NULL, CURRENT_TIMESTAMP)
ON CONFLICT ("rubro") DO NOTHING;

INSERT INTO "ParametroNegocio" ("clave", "valor", "unidad", "descripcion", "fuente", "confirmado", "actualizadoEn") VALUES
  ('aviso_rnp_dias', 30, 'días', 'Avisar de una inscripción del RNP que vence dentro de estos días', 'Valor nuevo elegido sin consultar. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('aviso_documento_dias', 30, 'días', 'Avisar de un documento de la empresa que vence dentro de estos días', 'Valor nuevo elegido sin consultar. Por confirmar con la empresa', false, CURRENT_TIMESTAMP)
ON CONFLICT ("clave") DO NOTHING;
