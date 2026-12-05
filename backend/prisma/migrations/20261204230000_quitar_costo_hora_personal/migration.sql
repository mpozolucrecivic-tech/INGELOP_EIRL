-- Los pagos y tarifas del personal se gestionan fuera de la intranet: solo se registran nombres, cargos y horas.
ALTER TABLE "Trabajador" DROP COLUMN "costoHora";
