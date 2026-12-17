-- AlterTable
ALTER TABLE "ProyectoWeb" ADD COLUMN "detalle" TEXT;

-- Proyectos iniciales por especialidad en cada web que todavía no tiene proyectos realizados
INSERT INTO "ProyectoWeb" ("sitioId", "titulo", "rubro", "detalle", "orden", "activo", "creadoEn", "actualizadoEn")
SELECT
    s."id",
    v."titulo",
    v."rubro",
    v."detalle",
    v."orden",
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Sitio" s
CROSS JOIN (
    VALUES
        (
            'Edificaciones',
            'EDIFICACIONES'::"RubroObra",
            E'Instituciones educativas\nEstablecimientos de salud\nLocales municipales y comunales\nViviendas y edificios multifamiliares',
            0
        ),
        (
            'Saneamiento',
            'SANEAMIENTO'::"RubroObra",
            E'Agua potable\nAlcantarillado sanitario\nPlantas de tratamiento\nDrenaje pluvial',
            1
        ),
        (
            'Vías',
            'VIALES'::"RubroObra",
            E'Pistas y veredas\nPavimentos\nCaminos vecinales\nSeñalización',
            2
        ),
        (
            'Electromecánicas',
            'ELECTROMECANICAS'::"RubroObra",
            E'Redes de distribución\nAlumbrado público\nSubsistemas de utilización',
            3
        ),
        (
            'Riego',
            'REPRESAS_IRRIGACIONES'::"RubroObra",
            E'Canales\nBocatomas\nReservorios\nDefensas ribereñas',
            4
        )
) AS v("titulo", "rubro", "detalle", "orden")
WHERE NOT EXISTS (
    SELECT 1 FROM "ProyectoWeb" p WHERE p."sitioId" = s."id"
);
