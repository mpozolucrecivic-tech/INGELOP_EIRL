import { Link } from 'react-router';
import { Pencil, ReceiptText, RefreshCw, Trash2 } from 'lucide-react';
import { useEliminarCarta, useEliminarCobro } from '@/api/cobros';
import { useParametro } from '@/api/parametros';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Table, td, th } from '@/components/ui/Display';
import { EstadoPlazo, nivelDe, textoDias } from '@/components/ui/EstadoPlazo';
import { useConfirm } from '@/components/ui/Modal';
import { ESTADO_COBRO, ESTADO_ENTIDAD, ESTADO_GARANTIA, formatFecha, formatSoles, TIPO_GARANTIA } from '@/lib/format';
import type { CartaFianza, Cobro } from '@/types/api';

function Proyecto({ p }: { p?: { id: number; nombre: string; cliente: { nombre: string } } }) {
  if (!p) return null;
  return (
    <td className={`${td} min-w-52`}>
      <Link to={`/proyectos/${p.id}/recursos/cobros`} className="line-clamp-2 font-medium text-slate-900 hover:underline">
        {p.nombre}
      </Link>
      <p className="text-xs text-slate-500">{p.cliente.nombre}</p>
    </td>
  );
}

/** Cobros de un proyecto, o de toda la empresa (conProyecto) */
export function TablaCobros({ cobros, conProyecto = false, onEditar, onFacturar }: { cobros: Cobro[]; conProyecto?: boolean; onEditar: (c: Cobro) => void; onFacturar: (c: Cobro) => void }) {
  const eliminar = useEliminarCobro();
  const diasSinCobrar = useParametro('factura_sin_cobrar_dias')?.valor ?? Infinity;
  const { confirm, dialog } = useConfirm();
  return (
    <>
      <Table>
        <thead>
          <tr>
            {conProyecto && <th className={th}>Proyecto</th>}
            <th className={th}>Concepto y entregable</th>
            <th className={th}>Estado</th>
            <th className={th}>Comprobante</th>
            <th className={`${th} text-right`}>Monto</th>
            <th className={`${th} text-right`}>Neto</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody>
          {cobros.map((c) => (
            <tr key={c.id} className={c.estado === 'ANULADO' ? 'text-slate-500' : 'hover:bg-slate-50'}>
              {conProyecto && <Proyecto p={c.proyecto} />}
              <td className={`${td} min-w-52`}>
                <p className={c.estado === 'ANULADO' ? 'line-through' : 'font-medium text-slate-900'}>{c.concepto}</p>
                {c.estado === 'PROGRAMADO' && c.fechaProgramada && <p className="text-xs text-slate-500">Programado: {formatFecha(c.fechaProgramada)}</p>}
                {c.entregable ? (
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    {c.entregable.nombre}
                    {c.entregable.estadoEntidad ? <Badge color={ESTADO_ENTIDAD[c.entregable.estadoEntidad].color}>{ESTADO_ENTIDAD[c.entregable.estadoEntidad].label}</Badge> : <span>· sin presentar</span>}
                  </div>
                ) : (
                  c.tipo === 'ADELANTO' && <p className="mt-0.5 text-xs text-slate-600">Adelanto{c.cartaAdelanto && ` · carta fianza N.° ${c.cartaAdelanto.numero}`}</p>
                )}
                {c.observacion && <p className="line-clamp-1 text-xs text-slate-500">{c.observacion}</p>}
              </td>
              <td className={td}>
                <Badge color={ESTADO_COBRO[c.estado].color}>{ESTADO_COBRO[c.estado].label}</Badge>
                {c.diasPorCobrar !== null && (
                  <p className={`mt-1 text-xs ${c.diasPorCobrar > diasSinCobrar ? 'font-semibold text-vencido' : 'text-slate-600'}`}>{c.diasPorCobrar === 0 ? 'emitida hoy' : `hace ${c.diasPorCobrar === 1 ? '1 día' : `${c.diasPorCobrar} días`}`}</p>
                )}
              </td>
              <td className={`${td} whitespace-nowrap`}>
                {c.comprobante ? (
                  <>
                    <p className="font-mono text-xs text-slate-800">{c.comprobante}</p>
                    {c.fechaEmision && <p className="text-xs text-slate-500">{formatFecha(c.fechaEmision)}</p>}
                  </>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </td>
              <td className={`${td} cifra text-right font-semibold`}>{formatSoles(c.monto)}</td>
              <td className={`${td} cifra text-right`}>
                {c.estado === 'COBRADO' || c.estado === 'FACTURADO' ? (
                  <>
                    <p className={c.estado === 'COBRADO' ? 'font-semibold text-emerald-700' : 'text-slate-700'}>{formatSoles(c.neto)}</p>
                    {c.fechaCobro && <p className="text-xs text-slate-500">{formatFecha(c.fechaCobro)}</p>}
                    {c.detraccion > 0 && <p className="text-xs text-slate-600">Detracción {formatSoles(c.detraccion)}</p>}
                    {c.amortizacion > 0 && <p className="text-xs text-slate-600">Adelanto {formatSoles(c.amortizacion)}</p>}
                    {c.penalidad > 0 && <p className="text-xs text-vencido">Penalidad {formatSoles(c.penalidad)}</p>}
                  </>
                ) : (
                  <span className="text-slate-500">—</span>
                )}
              </td>
              <td className={td}>
                <div className="flex items-center justify-end">
                  {c.estado === 'PROGRAMADO' && (
                    <Button size="sm" variant={c.entregable?.estadoEntidad === 'CONFORME' ? 'primary' : 'secondary'} className="mr-1" icon={<ReceiptText className="size-4" />} onClick={() => onFacturar(c)}>
                      Facturar
                    </Button>
                  )}
                  <IconButton label="Editar cobro" onClick={() => onEditar(c)}>
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Eliminar cobro"
                    className="hover:text-red-600"
                    onClick={() =>
                      confirm({
                        title: 'Eliminar cobro',
                        message: `¿Eliminar «${c.concepto}»? Si el comprobante se anuló, mejor cambia el estado a «Anulado» para conservar el registro.`,
                        onConfirm: () => eliminar.mutateAsync(c.id),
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
      {dialog}
    </>
  );
}

export function TablaCartas({
  cartas,
  conProyecto = false,
  onEditar,
  onRenovar,
}: {
  cartas: CartaFianza[];
  conProyecto?: boolean;
  onEditar: (c: CartaFianza) => void;
  onRenovar: (c: CartaFianza) => void;
}) {
  const eliminar = useEliminarCarta();
  const avisoDias = useParametro('aviso_fianza_dias')?.valor ?? 0;
  const { confirm, dialog } = useConfirm();
  return (
    <>
      <Table>
        <thead>
          <tr>
            {conProyecto && <th className={th}>Proyecto</th>}
            <th className={th}>Carta</th>
            <th className={th}>Estado</th>
            <th className={th}>Vigencia</th>
            <th className={`${th} text-right`}>Monto</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody>
          {cartas.map((c) => {
            return (
              <tr key={c.id} className={c.estado === 'VIGENTE' ? 'hover:bg-slate-50' : 'text-slate-500'}>
                {conProyecto && <Proyecto p={c.proyecto} />}
                <td className={td}>
                  <p className="font-medium text-slate-900">N.° {c.numero}</p>
                  <p className="text-xs text-slate-500">
                    {TIPO_GARANTIA[c.tipo]} · {c.entidadFinanciera}
                  </p>
                  {c.cobroAdelanto && <p className="text-xs text-slate-600">Garantiza: {c.cobroAdelanto.concepto}</p>}
                  {c.renovadaDe && <p className="text-xs text-slate-500">Renueva la N.° {c.renovadaDe.numero}</p>}
                </td>
                <td className={td}>
                  <Badge color={ESTADO_GARANTIA[c.estado].color}>{ESTADO_GARANTIA[c.estado].label}</Badge>
                  {c.renovadaPor && <p className="mt-1 text-xs text-slate-500">por la N.° {c.renovadaPor.numero}</p>}
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  <p className="cifra text-xs text-slate-700">
                    {formatFecha(c.fechaEmision)} → {formatFecha(c.fechaVencimiento)}
                  </p>
                  {c.diasParaVencer !== null && <EstadoPlazo className="mt-1" nivel={nivelDe(c.diasParaVencer, avisoDias)}>{textoDias(c.diasParaVencer)}</EstadoPlazo>}
                </td>
                <td className={`${td} cifra text-right font-semibold`}>{formatSoles(c.monto)}</td>
                <td className={td}>
                  <div className="flex justify-end">
                    {c.estado === 'VIGENTE' && (
                      <IconButton label="Renovar" onClick={() => onRenovar(c)}>
                        <RefreshCw className="size-4" />
                      </IconButton>
                    )}
                    <IconButton label="Editar carta" onClick={() => onEditar(c)}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton
                      label="Eliminar carta"
                      className="hover:text-red-600"
                      onClick={() =>
                        confirm({
                          title: 'Eliminar carta fianza',
                          message: c.renovadaDe
                            ? `¿Eliminar la carta N.° ${c.numero}? La carta N.° ${c.renovadaDe.numero} volverá a quedar vigente.`
                            : `¿Eliminar la carta N.° ${c.numero}? Si la entidad la devolvió, mejor cambia su estado a «Devuelta».`,
                          onConfirm: () => eliminar.mutateAsync(c.id),
                        })
                      }
                    >
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      {dialog}
    </>
  );
}
