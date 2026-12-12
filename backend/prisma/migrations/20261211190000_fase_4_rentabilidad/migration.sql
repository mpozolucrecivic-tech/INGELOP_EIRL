-- Fase 4: umbrales del costo de un proyecto. Solo datos: el costo previsto ya existe desde la fase 1.
INSERT INTO "ParametroNegocio" ("clave", "valor", "unidad", "descripcion", "fuente", "confirmado", "actualizadoEn") VALUES
  ('costo_aviso_pct', 80, '%', 'Avisar cuando un proyecto supera este porcentaje de su costo previsto', 'Valor de la propuesta de 2026. Por confirmar con la empresa', false, CURRENT_TIMESTAMP),
  ('costo_limite_pct', 100, '%', 'Marcar en rojo un proyecto que supera este porcentaje de su costo previsto', 'Valor de la propuesta de 2026. Por confirmar con la empresa', false, CURRENT_TIMESTAMP)
ON CONFLICT ("clave") DO NOTHING;
