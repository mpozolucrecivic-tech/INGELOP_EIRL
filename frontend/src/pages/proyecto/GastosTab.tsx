import { useState } from 'react';
import { FileSpreadsheet, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import { useEliminarGasto, useGastos, useResumenGastos } from '@/api/recursos';
import { GastoModal } from '@/components/gastos/GastoModal';
import { HistorialImportaciones } from '@/components/gastos/HistorialImportaciones';
import { ImportarGastosModal } from '@/components/gastos/ImportarGastosModal';
import { PanelRentabilidad } from '@/components/rentabilidad/PanelRentabilidad';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, CardHeader, EmptyState, ErrorState, Spinner, Table, td, th } from '@/components/ui/Display';
import { Input, Select } from '@/components/ui/Field';
import { useConfirm } from '@/components/ui/Modal';
import { CATEGORIA_GASTO, CATEGORIAS_PROYECTO, COLORES_CATEGORIA, formatFecha, formatPorcentaje, formatSoles } from '@/lib/format';
import type { CategoriaGasto, Gasto } from '@/types/api';

const CATEGORIAS = CATEGORIAS_PROYECTO;

export default function GastosTab({ proyecto }: { proyecto: { id: number; nombre: string } }) {
  const proyectoId = proyecto.id;
  const [categoria, setCategoria] = useState<CategoriaGasto | ''>('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [modal, setModal] = useState<{ gasto?: Gasto } | null>(null);
  const [importando, setImportando] = useState(false);
  const { data: resumen } = useResumenGastos(proyectoId);
  const { data: gastos, isLoading, error, refetch } = useGastos(proyectoId, {
    ...(categoria && { categoria }),
    ...(desde && { desde }),
    ...(hasta && { hasta }),
  });
  const eliminar = useEliminarGasto(proyectoId);
  const { confirm, dialog } = useConfirm();

  const totalFiltrado = gastos?.reduce((s, g) => s + g.monto, 0) ?? 0;

  return (
    <div className="space-y-6">
      <PanelRentabilidad proyecto={proyecto} />
      {resumen && resumen.totalGastado > 0 && (
        <Card>
          <CardHeader title="En qué se gastó" subtitle={`${resumen.cantidadGastos} ${resumen.cantidadGastos === 1 ? 'gasto registrado' : 'gastos registrados'}`} />
          <ul className="space-y-1 px-5 py-3">
            {resumen.porCategoria
              .filter((c) => c.monto > 0)
              .sort((x, y) => y.monto - x.monto)
              .map((c) => (
                <li key={c.categoria} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-1.5 text-sm sm:grid-cols-[13rem_minmax(0,1fr)_8rem]">
                  <span className="text-slate-700">{CATEGORIA_GASTO[c.categoria]}</span>
                  <span className="flex items-center gap-2 max-sm:order-last max-sm:col-span-2">
                    <span aria-hidden className="h-2.5 rounded-r bg-brand-600" style={{ width: `max(4px, ${c.porcentaje * 0.8}%)` }} />
                    <span className="cifra text-xs text-slate-600">{formatPorcentaje(c.porcentaje)}</span>
                  </span>
                  <span className="cifra text-right font-semibold text-slate-900">{formatSoles(c.monto)}</span>
                </li>
              ))}
          </ul>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Gastos"
          subtitle={gastos ? `${gastos.length} registros · ${formatSoles(totalFiltrado)}` : undefined}
          action={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon={<FileSpreadsheet className="size-4" />} onClick={() => setImportando(true)}>
                Importar desde Excel
              </Button>
              <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setModal({})}>
                Gasto
              </Button>
            </div>
          }
        />
        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 px-5 py-3 sm:grid-cols-3">
          <Select value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaGasto | '')} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {CATEGORIA_GASTO[c]}
              </option>
            ))}
          </Select>
          <Input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} aria-label="Desde" />
          <Input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta" />
        </div>
        {isLoading ? (
          <Spinner />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={refetch} />
          </div>
        ) : !gastos?.length ? (
          <EmptyState icon={<Receipt className="size-6" />} title="Sin gastos" description="Registra estudios, viáticos, impresiones y lo que pagas a especialistas por este servicio." />
        ) : (
          <Table>
            <thead>
              <tr>
                <th className={th}>Fecha</th>
                <th className={th}>Descripción</th>
                <th className={th}>Categoría</th>
                <th className={`${th} text-right`}>Monto</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {gastos.map((g) => (
                <tr key={g.id} className="hover:bg-slate-50">
                  <td className={`${td} whitespace-nowrap text-slate-600`}>{formatFecha(g.fecha)}</td>
                  <td className={`${td} font-medium text-slate-900`}>
                    {g.descripcion}
                    {g.importacionId && (
                      <FileSpreadsheet className="ml-1.5 inline size-3.5 align-[-2px] text-emerald-700" aria-label="Importado desde Excel">
                        <title>Importado desde Excel</title>
                      </FileSpreadsheet>
                    )}
                  </td>
                  <td className={td}>
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <span className="size-2 rounded-full" style={{ background: COLORES_CATEGORIA[g.categoria] }} />
                      {CATEGORIA_GASTO[g.categoria]}
                    </span>
                  </td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{formatSoles(g.monto)}</td>
                  <td className={td}>
                    <div className="flex justify-end">
                      <IconButton label="Editar gasto" onClick={() => setModal({ gasto: g })}>
                        <Pencil className="size-4" />
                      </IconButton>
                      <IconButton
                        label="Eliminar gasto"
                        className="hover:text-red-600"
                        onClick={() =>
                          confirm({
                            title: 'Eliminar gasto',
                            message: `¿Eliminar "${g.descripcion}" por ${formatSoles(g.monto)}?`,
                            onConfirm: () => eliminar.mutateAsync(g.id),
                          })
                        }
                      >
                        <Trash2 className="size-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <HistorialImportaciones proyectoId={proyectoId} />

      <GastoModal proyectoId={proyectoId} state={modal} onClose={() => setModal(null)} />
      <ImportarGastosModal open={importando} onClose={() => setImportando(false)} proyectoId={proyectoId} />
      {dialog}
    </div>
  );
}

