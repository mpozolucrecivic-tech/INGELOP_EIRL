-- Las 5 páginas originales de la web se editan ahora sobre su plantilla PHP (tipo "plantilla"):
-- se guardan solo los textos y fotos cambiados. Los borradores hechos con bloques en esas páginas
-- se convierten (conservan título y descripción) y dejan de publicarse; el historial se mantiene.
UPDATE "DocumentoCms"
SET "borrador" = jsonb_build_object(
      'tipo', 'plantilla',
      'slug', "borrador"->>'slug',
      'titulo', COALESCE(NULLIF("borrador"->>'titulo', ''), initcap("borrador"->>'slug')),
      'descripcion', COALESCE("borrador"->>'descripcion', ''),
      'imagenSocialId', "borrador"->'imagenSocialId',
      'campos', '{}'::jsonb,
      'fotos', '{}'::jsonb),
    "publicado" = NULL,
    "publicadoEn" = NULL,
    "version" = "version" + 1
WHERE "clave" IN ('pagina.inicio', 'pagina.nosotros', 'pagina.servicios', 'pagina.proyectos', 'pagina.contacto')
  AND "borrador"->>'tipo' = 'pagina';
