import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Card, Table, td, th } from './Display';

/** Bloque gris que ocupa el sitio del contenido mientras carga (sin animación si el sistema pide menos movimiento) */
export function Skeleton({ className }: { className?: string }) {
  return <span className={clsx('block rounded bg-slate-200 motion-safe:animate-pulse', className)} aria-hidden />;
}

/** Envuelve los bloques y se lo dice una sola vez a los lectores de pantalla */
function Cargando({ children, label = 'Cargando…', className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Fila de tarjetas de cifras, con el mismo alto que StatCard para que nada salte al cargar */
export function SkeletonCifras({ cantidad = 4, className }: { cantidad?: number; className?: string }) {
  return (
    <Cargando className={clsx('grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4', className)}>
      {Array.from({ length: cantidad }, (_, i) => (
        <Card key={i} className="p-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-2 h-7 w-40 max-w-full" />
          <Skeleton className="mt-3 h-3 w-48 max-w-full" />
        </Card>
      ))}
    </Cargando>
  );
}

/** Tabla con su cabecera real: las columnas no cambian de ancho ni de nombre al llegar los datos */
export function SkeletonTabla({ columnas, filas = 5, className }: { columnas: string[]; filas?: number; className?: string }) {
  return (
    <Cargando>
      <Table className={className}>
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th key={i} className={th}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: filas }, (_, f) => (
            <tr key={f}>
              {columnas.map((_, c) => (
                <td key={c} className={td}>
                  <Skeleton className={clsx('h-4', c === 0 ? 'w-48 max-w-full' : 'w-20')} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </Cargando>
  );
}

/** Contenido de una pestaña o formulario mientras llega su código o sus datos */
export function SkeletonBloque({ lineas = 4, className }: { lineas?: number; className?: string }) {
  return (
    <Cargando className={className}>
      <Card className="space-y-3 p-5">
        <Skeleton className="h-5 w-56 max-w-full" />
        {Array.from({ length: lineas }, (_, i) => (
          <Skeleton key={i} className={clsx('h-4', i % 3 === 2 ? 'w-2/3' : 'w-full')} />
        ))}
      </Card>
    </Cargando>
  );
}
