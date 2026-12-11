import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { Rol } from '../../generated/prisma/client';
import { prisma } from '../../config/prisma';
import { validate } from '../../middlewares/validate';
import { filtroProyectosVisibles } from '../../utils/access';

/**
 * Búsqueda global (⌘K / Ctrl+K). Cada persona solo encuentra lo que puede abrir:
 * el equipo técnico, sus proyectos; la jefatura, además clientes, oportunidades y cotizaciones.
 */
const router = Router();
const buscarQuery = z.object({ q: z.string().trim().min(2, 'Escribe al menos 2 letras').max(100) });

router.get('/buscar', validate({ query: buscarQuery }), async (req: Request, res: Response) => {
  res.locals.sinAuditoria = true; // se dispara al escribir: no es una acción que auditar
  const { q } = req.query as unknown as z.infer<typeof buscarQuery>;
  const contiene = { contains: q, mode: 'insensitive' as const };
  const esAdmin = req.usuario.rol === Rol.ADMIN;
  const [proyectos, clientes, cotizaciones, oportunidades] = await Promise.all([
    prisma.proyecto.findMany({
      where: { AND: [filtroProyectosVisibles(req.usuario), { OR: [{ nombre: contiene }, { ubicacion: contiene }, { cliente: { nombre: contiene } }] }] },
      select: { id: true, nombre: true, archivadoEn: true, cliente: { select: { nombre: true } } },
      orderBy: { creadoEn: 'desc' },
      take: 6,
    }),
    esAdmin
      ? prisma.cliente.findMany({ where: { OR: [{ nombre: contiene }, { documento: contiene }] }, select: { id: true, nombre: true, documento: true }, take: 5 })
      : [],
    esAdmin
      ? prisma.cotizacion.findMany({
          where: { OR: [{ codigo: contiene }, { objeto: contiene }, { cliente: { nombre: contiene } }] },
          select: { id: true, codigo: true, objeto: true, estado: true },
          orderBy: { actualizadoEn: 'desc' },
          take: 5,
        })
      : [],
    esAdmin
      ? prisma.oportunidad.findMany({
          where: { OR: [{ objeto: contiene }, { nomenclatura: contiene }, { entidad: contiene }, { cliente: { nombre: contiene } }] },
          select: { id: true, objeto: true, nomenclatura: true, estado: true },
          orderBy: { actualizadoEn: 'desc' },
          take: 5,
        })
      : [],
  ]);
  res.json({ proyectos, clientes, cotizaciones, oportunidades });
});

export default router;
