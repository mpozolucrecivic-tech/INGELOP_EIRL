import { useState } from 'react';
import { Link } from 'react-router';
import { PorConfirmar } from '@/components/PorConfirmar';
import { CostoPrevistoModal } from '@/components/rentabilidad/CostoPrevistoModal';
import { EstadoCosto, MedidorCosto } from '@/components/rentabilidad/MedidorCosto';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Display';
import { formatPorcentaje, formatSoles } from '@/lib/format';
import type { DashboardGeneral } from '@/types/api';

const MAXIMO = 8;
type Fila = DashboardGeneral['resumenProyectos'][number];

/** ¿Qué proyecto pierde plata? Un medidor por fila, primero los que más se acercan (o pasaron) a su costo previsto */
export function RentabilidadProyectos({ proyectos, umbrales, finanzas }: { proyectos: Fila[]; umbrales: DashboardGeneral['umbralesCosto']; finanzas: DashboardGeneral['finanzas'] }) {
  const [todos, setTodos] = useState(false);
  const [editar, setEditar] = useState<Fila | null>(null);
  if (!proyectos.length) return null;
  // Sin costo previsto van al final: no hay contra qué comparar
  const orden = [...proyectos].sort((a, b) => (b.porcentajeCosto ?? -1) - (a.porcentajeCosto ?? -1) || b.gastado - a.gastado);
  const visibles = todos ? orden : orden.slice(0, MAXIMO);
  const excedidos = proyectos.filter((p) => p.nivel === 'EXCEDIDO').length;
  const sinCosto = proyectos.filter((p) => p.nivel === null).length;

  return (
    <Card>
      <CardHeader
        title="Margen por proyecto"
        subtitle={
          <>
            Contratado {formatSoles(finanzas.montoContratado)} · gastado {formatSoles(finanzas.gastoTotal)} · margen {formatSoles(finanzas.margen)}
            {excedidos > 0 && ` · ${excedidos} ${excedidos === 1 ? 'proyecto pasó' : 'proyectos pasaron'} su costo previsto`}
          </>
        }
        action={<PorConfirmar claves={['costo_aviso_pct', 'costo_limite_pct']} />}
      />
      <ul className="divide-y divide-slate-200">
        {visibles.map((p) => (
          <li key={p.id} className="grid gap-x-6 gap-y-2 px-5 py-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_9rem] lg:items-center">
            <div className="min-w-0">
              <Link to={`/proyectos/${p.id}/recursos/gastos`} className="text-sm font-semibold text-slate-900 hover:text-brand-700 max-sm:flex max-sm:min-h-11 max-sm:items-center">
                {p.nombre}
              </Link>
              <p className="text-sm text-slate-600">{p.cliente.nombre}</p>
            </div>
            {p.nivel !== null && p.porcentajeCosto !== null && p.costoPrevisto !== null ? (
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <EstadoCosto nivel={p.nivel} />
                  <span className="cifra text-sm font-semibold text-slate-900">{formatPorcentaje(p.porcentajeCosto)}</span>
                </div>
                <MedidorCosto r={p} umbrales={umbrales} etiqueta={`Costo de ${p.nombre}`} />
                <p className="cifra text-xs text-slate-600">
                  {formatSoles(p.gastado)} de {formatSoles(p.costoPrevisto)}
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <p className="text-sm text-slate-600">
                  Gastado <span className="cifra text-slate-900">{formatSoles(p.gastado)}</span>, sin costo previsto
                </p>
                <Button size="sm" variant="secondary" aria-label={`Definir el costo previsto de ${p.nombre}`} onClick={() => setEditar(p)}>
                  Definir costo
                </Button>
              </div>
            )}
            <div className="max-lg:flex max-lg:items-baseline max-lg:gap-2 lg:text-right">
              <p className="text-xs text-slate-600">Margen</p>
              <p className={`cifra text-sm font-semibold ${p.margen < 0 ? 'text-vencido' : 'text-slate-900'}`}>{formatSoles(p.margen)}</p>
            </div>
          </li>
        ))}
      </ul>
      {(orden.length > MAXIMO || sinCosto > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
          <span>{sinCosto > 0 ? `${sinCosto} ${sinCosto === 1 ? 'proyecto no tiene' : 'proyectos no tienen'} costo previsto.` : ''}</span>
          {orden.length > MAXIMO && (
            <Button size="sm" variant="secondary" onClick={() => setTodos((t) => !t)}>
              {todos ? 'Ver menos' : `Ver los ${orden.length}`}
            </Button>
          )}
        </div>
      )}
      {editar && <CostoPrevistoModal proyecto={editar} onClose={() => setEditar(null)} />}
    </Card>
  );
}
