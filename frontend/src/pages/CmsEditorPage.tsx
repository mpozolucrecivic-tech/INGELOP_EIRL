import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import {
  ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, ChevronDown, Eye, EyeOff, ExternalLink, History, Laptop, Plus, RefreshCw,
  Smartphone, Trash2,
} from 'lucide-react';
import {
  useAccionCms, useDocumentosCms, useGuardarCms, useHistorialCms,
  type BloqueCms, type ConfiguracionCms, type ContenidoCms, type DocumentoCms, type FondoBloqueCms, type PaginaCms, type PlantillaCms, type TarjetaCms,
  useTemasWeb,
} from '@/api/cms';
import { api, mensajeError } from '@/api/client';
import { EditorTarjetas } from '@/components/cms/EditorTarjetas';
import { ElegirFoto } from '@/components/cms/Fotos';
import { MuestraTema } from '@/components/cms/MuestraTema';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, ErrorState, Spinner } from '@/components/ui/Display';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Modal, useConfirm } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { formatFechaHora } from '@/lib/format';
import {
  ACCIONES_HISTORIAL, bloqueNuevo, direccionLegible, enlacePagina, ESTADOS, estadoDocumento, esPagina, FONDOS_BLOQUE, nombreDocumento, ORDEN_PAGINAS, PAGINAS_FIJAS, slugsDelMenu, TIPOS_BLOQUE,
  PALETAS, VARIANTES_BLOQUE,
} from '@/lib/cms';
import { useOrigenWeb, useSitioActual } from '@/api/sitios';

type Destino = { valor: string; nombre: string };

// ---------- Botón de un bloque: a qué página lleva ----------

function CampoBoton({ bloque, destinos, onChange }: { bloque: BloqueCms; destinos: Destino[]; onChange: (p: Partial<BloqueCms>) => void }) {
  const tieneBoton = bloque.botonTexto !== '' || bloque.botonUrl !== '';
  const [otra, setOtra] = useState(() => bloque.botonUrl !== '' && !destinos.some((d) => d.valor === bloque.botonUrl));
  if (!tieneBoton) {
    return (
      <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => onChange({ botonTexto: 'Contáctanos', botonUrl: 'contacto.php' })}>
        Añadir un botón
      </Button>
    );
  }
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700">Botón</p>
        <Button size="sm" variant="ghost" onClick={() => { setOtra(false); onChange({ botonTexto: '', botonUrl: '' }); }}>Quitar botón</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Qué dice el botón" maxLength={80} value={bloque.botonTexto} placeholder="Ej.: Pide una cotización" onChange={(e) => onChange({ botonTexto: e.target.value })} />
        <Select
          label="A dónde lleva"
          value={otra ? '__otra' : bloque.botonUrl}
          onChange={(e) => {
            if (e.target.value === '__otra') { setOtra(true); onChange({ botonUrl: '' }); } else { setOtra(false); onChange({ botonUrl: e.target.value }); }
          }}
        >
          {!otra && !bloque.botonUrl && <option value="">Elige una página…</option>}
          {destinos.map((d) => <option key={d.valor} value={d.valor}>A la página {d.nombre}</option>)}
          <option value="__otra">A otra dirección de internet…</option>
        </Select>
      </div>
      {otra && (
        <div className="mt-3">
          <Input label="Dirección de internet" placeholder="https://…" value={bloque.botonUrl} onChange={(e) => onChange({ botonUrl: e.target.value.trim() })}
            hint="Copia la dirección completa desde el navegador. Debe empezar con https://" />
        </div>
      )}
    </div>
  );
}

// ---------- Un bloque de la página ----------

function TarjetaBloque({
  bloque, numero, total, abierto, resaltado, onAbrir, onChange, onMover, onQuitar, destinos, esFormularioObligatorio,
}: {
  bloque: BloqueCms; numero: number; total: number; abierto: boolean; resaltado: boolean; onAbrir: () => void;
  onChange: (p: Partial<BloqueCms>) => void; onMover: (delta: number) => void; onQuitar: () => void;
  destinos: Destino[]; esFormularioObligatorio: boolean;
}) {
  const tipo = TIPOS_BLOQUE[bloque.tipo];
  const automatico = bloque.tipo === 'servicios' || bloque.tipo === 'portafolio' || bloque.tipo === 'credibilidad' || bloque.tipo === 'contacto';
  const esLista = bloque.tipo === 'tarjetas' || bloque.tipo === 'galeria' || bloque.tipo === 'preguntas';
  const esPortadaOCta = bloque.tipo === 'portada' || bloque.tipo === 'cta';
  const tieneFondo = bloque.tipo !== 'portada' && bloque.tipo !== 'cta' && bloque.tipo !== 'contacto';
  return (
    <div id={`bloque-${bloque.id}`} className={`scroll-mt-40 rounded-xl transition-shadow duration-500 ${resaltado ? 'ring-4 ring-brand-400' : ''}`}>
    <Card className={`overflow-hidden ${bloque.visible ? '' : 'opacity-70'}`}>
      <div className="flex items-center gap-2 px-4 py-3">
        <button type="button" onClick={onAbrir} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{numero}</span>
          <span className="min-w-0">
            <span className="block text-xs font-medium text-slate-600">{tipo.nombre}</span>
            <span className="block truncate font-semibold text-slate-900">{bloque.titulo || <i className="font-normal text-slate-500">Sin título</i>}</span>
          </span>
          {!bloque.visible && <Badge>Oculto</Badge>}
          <ChevronDown className={`ml-auto size-5 shrink-0 text-slate-400 transition-transform ${abierto ? 'rotate-180' : ''}`} />
        </button>
        <div className="flex shrink-0">
          <IconButton label="Subir este bloque" disabled={numero === 1} onClick={() => onMover(-1)}><ArrowUp className="size-4" /></IconButton>
          <IconButton label="Bajar este bloque" disabled={numero === total} onClick={() => onMover(1)}><ArrowDown className="size-4" /></IconButton>
          {!esFormularioObligatorio && (
            <>
              <IconButton label={bloque.visible ? 'Ocultar en la web' : 'Mostrar en la web'} onClick={() => onChange({ visible: !bloque.visible })}>
                {bloque.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </IconButton>
              <IconButton label="Borrar este bloque" className="hover:text-red-600" onClick={onQuitar}><Trash2 className="size-4" /></IconButton>
            </>
          )}
        </div>
      </div>
      {abierto && (
        <div className="space-y-4 border-t border-slate-100 px-4 py-4">
          {automatico && <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">{tipo.descripcion}</p>}
          {esFormularioObligatorio && <p className="text-xs text-slate-500">Este bloque no se puede borrar ni ocultar: sin él, los clientes no podrían escribirte.</p>}
          <Input label={numero === 1 ? 'Título grande' : 'Título'} maxLength={200} value={bloque.titulo} onChange={(e) => onChange({ titulo: e.target.value })} hint="Lo que pongas *entre asteriscos* sale en color." />
          <Textarea
            label={automatico || esLista ? 'Texto de presentación (opcional)' : 'Texto'}
            rows={automatico || esLista ? 3 : 6}
            maxLength={10000}
            value={bloque.texto}
            onChange={(e) => onChange({ texto: e.target.value })}
            hint="Para empezar otro párrafo, deja una línea en blanco (pulsa Enter dos veces)."
          />
          {VARIANTES_BLOQUE[bloque.tipo] && (
            <ElegirVariante tipo={bloque.tipo} valor={bloque.variante} onChange={(variante) => onChange({ variante })} />
          )}
          {bloque.tipo === 'texto' && (
            <>
              <ElegirFoto label="Foto (opcional)" value={bloque.medioId} onChange={(medioId) => onChange({ medioId })} />
              <CampoBoton bloque={bloque} destinos={destinos} onChange={onChange} />
            </>
          )}
          {esPortadaOCta && (
            <>
              <ElegirFoto label="Foto de fondo (opcional)" value={bloque.medioId} onChange={(medioId) => onChange({ medioId })} />
              <CampoBoton bloque={bloque} destinos={destinos} onChange={onChange} />
            </>
          )}
          {(bloque.tipo === 'tarjetas' || bloque.tipo === 'galeria' || bloque.tipo === 'preguntas') && (
            <>
              <EditorTarjetas tarjetas={bloque.tarjetas ?? []} modo={bloque.tipo} onChange={(tarjetas) => onChange({ tarjetas })} />
              <CampoBoton bloque={bloque} destinos={destinos} onChange={onChange} />
            </>
          )}
          {tieneFondo && (
            <ElegirFondo valor={bloque.fondo ?? 'blanco'} onChange={(fondo) => onChange({ fondo })} />
          )}
        </div>
      )}
    </Card>
    </div>
  );
}

// ---------- Cómo se ve un bloque (variantes) ----------

/** Miniatura de una variante, dibujada con cajas (sin imágenes): gris = texto, color = foto o tarjeta */
function MiniaturaVariante({ tipo, valor }: { tipo: BloqueCms['tipo']; valor?: string }) {
  const t = 'rounded-sm bg-slate-300';
  const f = 'rounded-sm bg-brand-300';
  const lineas = (ancho = 'w-full') => <span className="flex flex-col gap-0.5"><span className={`h-1.5 w-3/4 ${t}`} /><span className={`h-1 ${ancho} ${t}`} /><span className={`h-1 ${ancho} ${t}`} /></span>;
  let dibujo: ReactNode;
  if (!valor) dibujo = <span className="flex h-full items-center justify-center text-[10px] font-semibold text-slate-500">Plantilla</span>;
  else if (tipo === 'texto' && (valor === 'foto-derecha' || valor === 'foto-izquierda'))
    dibujo = <span className={`grid h-full grid-cols-2 items-center gap-1.5 ${valor === 'foto-izquierda' ? '[&>*:first-child]:order-2' : ''}`}>{lineas()}<span className={`h-full ${f}`} /></span>;
  else if (tipo === 'texto' && valor === 'foto-fondo')
    dibujo = <span className="flex h-full items-center rounded-sm bg-slate-700 px-1.5"><span className="flex w-2/3 flex-col gap-0.5"><span className="h-1.5 w-3/4 rounded-sm bg-white/80" /><span className="h-1 rounded-sm bg-white/50" /><span className="h-1 rounded-sm bg-white/50" /></span></span>;
  else if (tipo === 'texto') dibujo = <span className="flex h-full flex-col items-center gap-0.5"><span className={`h-1.5 w-1/2 ${t}`} /><span className={`h-1 w-3/4 ${t}`} /><span className={`mt-0.5 w-full flex-1 ${f}`} /></span>;
  else if (valor === 'lista') dibujo = <span className="flex h-full flex-col justify-center gap-1">{[0, 1, 2].map((i) => <span key={i} className="flex items-center gap-1"><span className={`size-2 ${f}`} /><span className={`h-1 flex-1 ${t}`} /></span>)}</span>;
  else if (valor === 'carrusel') dibujo = <span className="flex h-full gap-1 overflow-hidden">{[0, 1, 2].map((i) => <span key={i} className={`h-full w-2/5 shrink-0 ${f}`} />)}</span>;
  else if (valor === 'mosaico') dibujo = <span className="grid h-full grid-cols-3 grid-rows-2 gap-0.5"><span className={`col-span-2 row-span-2 ${f}`} /><span className={f} /><span className={f} /></span>;
  else dibujo = <span className="grid h-full grid-cols-3 gap-1">{[0, 1, 2].map((i) => <span key={i} className={f} />)}</span>;
  return <span className="block h-12 w-full rounded border border-slate-200 bg-white p-1.5">{dibujo}</span>;
}

function ElegirVariante({ tipo, valor, onChange }: { tipo: BloqueCms['tipo']; valor?: string; onChange: (v: string | undefined) => void }) {
  const opciones = [{ valor: undefined as string | undefined, nombre: 'Como la plantilla' }, ...(VARIANTES_BLOQUE[tipo] ?? [])];
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Cómo se ve</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {opciones.map((o) => {
          const elegida = valor === o.valor;
          return (
            <button key={o.valor ?? 'plantilla'} type="button" aria-pressed={elegida} onClick={() => onChange(o.valor)}
              className={`rounded-lg border-2 p-1.5 text-left transition ${elegida ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-400'}`}>
              <MiniaturaVariante tipo={tipo} valor={o.valor} />
              <span className="mt-1 block text-[11px] font-medium leading-tight text-slate-700">{o.nombre}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-slate-500">«Como la plantilla» usa el diseño que trae la plantilla elegida para la web.</p>
    </fieldset>
  );
}

const CLASES_FONDO: Record<FondoBloqueCms, string> = {
  blanco: 'bg-white',
  suave: 'bg-brand-50',
  marca: 'bg-brand-800',
};

function ElegirFondo({ valor, onChange }: { valor: FondoBloqueCms; onChange: (f: FondoBloqueCms) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Fondo</legend>
      <div className="grid grid-cols-3 gap-2">
        {FONDOS_BLOQUE.map((o) => {
          const elegida = valor === o.valor;
          return (
            <button key={o.valor} type="button" aria-pressed={elegida} onClick={() => onChange(o.valor)}
              className={`rounded-lg border-2 p-1.5 text-left transition ${elegida ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-400'}`}>
              <span className={`block h-8 w-full rounded border border-slate-200 ${CLASES_FONDO[o.valor]}`} />
              <span className="mt-1 block text-[11px] font-medium leading-tight text-slate-700">{o.nombre}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-slate-500">El color de fondo de este bloque. Usa los colores de la plantilla elegida.</p>
    </fieldset>
  );
}

// ---------- Elegir el tipo de un bloque nuevo ----------

function ElegirTipoBloque({ abierto, onClose, onElegir, esContacto }: { abierto: boolean; onClose: () => void; onElegir: (t: BloqueCms['tipo']) => void; esContacto: boolean }) {
  return (
    <Modal open={abierto} onClose={onClose} title="¿Qué quieres añadir?" description="El bloque nuevo aparecerá al final de la página. Luego puedes subirlo o bajarlo.">
      <div className="grid gap-3">
        {(Object.keys(TIPOS_BLOQUE) as BloqueCms['tipo'][]).filter((t) => t !== 'contacto' || esContacto).map((t) => (
          <button key={t} type="button" onClick={() => onElegir(t)} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-brand-500 hover:bg-brand-50">
            <b className="block text-slate-900">{TIPOS_BLOQUE[t].nombre}</b>
            <span className="text-sm text-slate-600">{TIPOS_BLOQUE[t].descripcion}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

// ---------- Editor de una página ----------

function EditorPagina({ contenido, onChange, destinos }: { contenido: PaginaCms; onChange: (c: PaginaCms) => void; destinos: Destino[] }) {
  const origenWeb = useOrigenWeb();
  const [abierto, setAbierto] = useState<string | null>(contenido.bloques[0]?.id ?? null);
  const [resaltado, setResaltado] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  // Clic en un bloque de la vista de la derecha → se abre aquí, se muestra y se pone el cursor en su título
  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== origenWeb || e.data?.tipo !== 'ingelop-editar-bloque' || typeof e.data.bloque !== 'string') return;
      const id = e.data.bloque as string;
      if (!contenido.bloques.some((b) => b.id === id)) return;
      setAbierto(id);
      setResaltado(id);
      window.setTimeout(() => {
        const tarjeta = document.getElementById(`bloque-${id}`);
        tarjeta?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        tarjeta?.querySelector<HTMLInputElement>('input[type="text"], input:not([type])')?.focus({ preventScroll: true });
      }, 50);
      window.setTimeout(() => setResaltado((r) => (r === id ? null : r)), 1800);
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
  }, [contenido.bloques, origenWeb]);
  const { confirm, dialog } = useConfirm();
  const esContacto = contenido.slug === 'contacto';
  const cambiarBloque = (i: number, p: Partial<BloqueCms>) => onChange({ ...contenido, bloques: contenido.bloques.map((b, j) => (j === i ? { ...b, ...p } : b)) });
  const mover = (i: number, delta: number) => {
    const bloques = [...contenido.bloques];
    [bloques[i], bloques[i + delta]] = [bloques[i + delta], bloques[i]];
    onChange({ ...contenido, bloques });
  };
  return (
    <div className="space-y-3">
      {contenido.bloques.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Esta página está vacía. Añade el primer bloque.</p>}
      {contenido.bloques.map((b, i) => (
        <TarjetaBloque
          key={b.id}
          bloque={b}
          numero={i + 1}
          total={contenido.bloques.length}
          abierto={abierto === b.id}
          resaltado={resaltado === b.id}
          onAbrir={() => setAbierto(abierto === b.id ? null : b.id)}
          onChange={(p) => cambiarBloque(i, p)}
          onMover={(d) => mover(i, d)}
          onQuitar={() => confirm({
            title: 'Borrar este bloque',
            message: `Se quitará «${b.titulo || TIPOS_BLOQUE[b.tipo].nombre}» de la página. Si solo quieres esconderlo un tiempo, usa el ojo para ocultarlo.`,
            confirmText: 'Borrar bloque',
            onConfirm: () => onChange({ ...contenido, bloques: contenido.bloques.filter((_, j) => j !== i) }),
          })}
          destinos={destinos}
          esFormularioObligatorio={esContacto && b.tipo === 'contacto'}
        />
      ))}
      <Button variant="secondary" className="w-full" icon={<Plus className="size-4" />} disabled={contenido.bloques.length >= 40} onClick={() => setEligiendo(true)}>
        Añadir un bloque
      </Button>
      <ElegirTipoBloque
        abierto={eligiendo}
        esContacto={esContacto && !contenido.bloques.some((b) => b.tipo === 'contacto')}
        onClose={() => setEligiendo(false)}
        onElegir={(t) => {
          const nuevo = bloqueNuevo(t);
          onChange({ ...contenido, bloques: [...contenido.bloques, nuevo] });
          setAbierto(nuevo.id);
          setEligiendo(false);
        }}
      />

      <TarjetaGoogle titulo={contenido.titulo} descripcion={contenido.descripcion} imagenSocialId={contenido.imagenSocialId}
        onChange={(p) => onChange({ ...contenido, ...p })} />
      {dialog}
    </div>
  );
}

// ---------- Editor de una página original (sobre su plantilla real) ----------

export interface InventarioPagina {
  secciones: { id: string; nombre: string; oculta?: boolean }[];
  campos: { clave: string; etiqueta: string; defecto: string; valor: string; largo: boolean; seccion: string }[];
  fotos: { clave: string; etiqueta: string; url: string; defecto: string; seccion: string }[];
  listas?: { clave: string; etiqueta: string; defecto: TarjetaCms[]; seccion: string }[];
}

/** Partes que se llenan solas: qué explicar y a dónde ir a cambiarlas */
const AUTOMATICAS: Record<string, { texto: string; enlace?: { to: string; texto: string } }> = {
  servicios: { texto: 'Las tarjetas de servicios se llenan solas con tu lista de servicios.', enlace: { to: '/servicios', texto: 'Cambiar la lista de servicios' } },
  lista: { texto: 'Esta lista se llena sola (servicios o proyectos realizados).' },
  osce: { texto: 'Las especialidades y categorías del OSCE vienen de los datos de la empresa.' },
  formulario: { texto: 'El formulario de contacto no se cambia aquí: así nunca se rompe. Los datos de contacto se cambian en «Teléfono, correo y redes».', enlace: { to: '/datos-empresa', texto: 'Cambiar teléfono, correo y redes' } },
};

function EditorPlantilla({ contenido, onChange, inventario, enviar, destinos }: {
  contenido: PlantillaCms; onChange: (c: PlantillaCms) => void; inventario: InventarioPagina | null; enviar: (m: object) => void; destinos: Destino[];
}) {
  const { esAdmin } = useAuth();
  const origenWeb = useOrigenWeb();
  const [abierta, setAbierta] = useState<string | null>('portada');
  const [resaltada, setResaltada] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const { confirm, dialog } = useConfirm();
  const actual = useRef(contenido);
  actual.current = contenido;

  const ponerCampo = (clave: string, valor: string, defecto: string, avisarPagina = true) => {
    const c = actual.current;
    const campos = { ...c.campos };
    if (valor === defecto) delete campos[clave]; else campos[clave] = valor;
    actual.current = { ...c, campos };
    onChange(actual.current);
    if (avisarPagina) enviar({ tipo: 'ingelop-campo', clave, valor });
  };
  const ponerFoto = (clave: string, id: number | null) => {
    const c = actual.current;
    const fotos = { ...c.fotos };
    if (id === null) delete fotos[clave]; else fotos[clave] = id;
    onChange({ ...c, fotos });
  };
  const ponerLista = (clave: string, tarjetas: TarjetaCms[]) => {
    const c = actual.current;
    const listas = { ...(c.listas ?? {}), [clave]: tarjetas };
    onChange({ ...c, listas });
  };
  const quitarLista = (clave: string) => {
    const c = actual.current;
    const listas = { ...(c.listas ?? {}) };
    delete listas[clave];
    onChange({ ...c, listas });
  };

  // La página siempre muestra los textos actuales: también al deshacer o al recuperar una versión
  const enPagina = useRef<Record<string, string>>({});
  const inventarioVisto = useRef<InventarioPagina | null>(null);
  useEffect(() => {
    if (!inventario) return;
    if (inventarioVisto.current !== inventario) { inventarioVisto.current = inventario; enPagina.current = {}; }
    for (const c of inventario.campos) {
      const deseado = contenido.campos[c.clave] ?? c.defecto;
      if ((enPagina.current[c.clave] ?? c.valor) !== deseado) enviar({ tipo: 'ingelop-campo', clave: c.clave, valor: deseado });
      enPagina.current[c.clave] = deseado;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contenido.campos, inventario]);

  // Lo que pasa en la página de la derecha: clic en una parte/bloque, o texto escrito directamente sobre ella
  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== origenWeb || !e.data) return;
      if (e.data.tipo === 'ingelop-campo-editado' && typeof e.data.clave === 'string' && typeof e.data.valor === 'string') {
        const campo = inventario?.campos.find((x) => x.clave === e.data.clave);
        if (campo) ponerCampo(campo.clave, e.data.valor, campo.defecto, false);
      }
      if (e.data.tipo === 'ingelop-editar-seccion' && typeof e.data.seccion === 'string') {
        const id = e.data.seccion as string;
        setAbierta(id);
        setResaltada(id);
        window.setTimeout(() => document.getElementById(`parte-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
        window.setTimeout(() => setResaltada((r) => (r === id ? null : r)), 1800);
      }
      if (e.data.tipo === 'ingelop-editar-bloque' && typeof e.data.bloque === 'string') {
        const id = e.data.bloque as string;
        if (!(actual.current.bloques ?? []).some((b) => b.id === id)) return;
        setAbierta(id);
        setResaltada(id);
        window.setTimeout(() => document.getElementById(`bloque-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
        window.setTimeout(() => setResaltada((r) => (r === id ? null : r)), 1800);
      }
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventario, origenWeb]);

  if (!inventario) return <Card className="p-6"><Spinner label="Leyendo las partes de la página…" /></Card>;

  // Orden combinado: partes fijas de la plantilla + bloques nuevos añadidos
  const bloques = contenido.bloques ?? [];
  const idsFijos = inventario.secciones.map((x) => x.id);
  const idsBloques = bloques.map((b) => b.id);
  const todosIds = [...idsFijos, ...idsBloques];
  const elegido = (contenido.orden ?? []).filter((id) => todosIds.includes(id));
  const orden = [...elegido, ...todosIds.filter((id) => !elegido.includes(id))];
  const ocultas = contenido.ocultas ?? [];

  const mover = (i: number, delta: number) => {
    const nuevo = [...orden];
    [nuevo[i], nuevo[i + delta]] = [nuevo[i + delta], nuevo[i]];
    onChange({ ...actual.current, orden: nuevo });
  };
  const alternarOculta = (id: string) =>
    onChange({ ...actual.current, ocultas: ocultas.includes(id) ? ocultas.filter((x) => x !== id) : [...ocultas, id] });

  const cambiarBloque = (id: string, p: Partial<BloqueCms>) => {
    const c = actual.current;
    onChange({ ...c, bloques: (c.bloques ?? []).map((b) => (b.id === id ? { ...b, ...p } : b)) });
  };
  const quitarBloque = (id: string) => {
    const c = actual.current;
    onChange({
      ...c,
      bloques: (c.bloques ?? []).filter((b) => b.id !== id),
      orden: (c.orden ?? []).filter((x) => x !== id),
    });
  };

  return (
    <div className="space-y-3">
      <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
        Puedes escribir aquí o <b>directamente sobre la página</b> de la derecha: haz clic en cualquier texto y cámbialo.
        Con las flechas cambias el orden de las partes y con el ojo las ocultas.
      </p>
      {orden.map((id, n) => {
        const bloque = bloques.find((b) => b.id === id);
        if (bloque) {
          return (
            <TarjetaBloque
              key={bloque.id}
              bloque={bloque}
              numero={n + 1}
              total={orden.length}
              abierto={abierta === bloque.id}
              resaltado={resaltada === bloque.id}
              onAbrir={() => setAbierta(abierta === bloque.id ? null : bloque.id)}
              onChange={(p) => cambiarBloque(bloque.id, p)}
              onMover={(d) => mover(n, d)}
              onQuitar={() => confirm({
                title: 'Borrar este bloque',
                message: `Se quitará «${bloque.titulo || TIPOS_BLOQUE[bloque.tipo].nombre}» de la página. Si solo quieres esconderlo un tiempo, usa el ojo para ocultarlo.`,
                confirmText: 'Borrar bloque',
                onConfirm: () => quitarBloque(bloque.id),
              })}
              destinos={destinos}
              esFormularioObligatorio={false}
            />
          );
        }

        const sec = inventario.secciones.find((x) => x.id === id)!;
        const oculta = ocultas.includes(id);
        const campos = inventario.campos.filter((c) => c.seccion === sec.id);
        const fotos = inventario.fotos.filter((f) => f.seccion === sec.id);
        const listas = (inventario.listas ?? []).filter((l) => l.seccion === sec.id);
        const auto = AUTOMATICAS[sec.id];
        const cambios = campos.filter((c) => c.clave in contenido.campos).length
          + fotos.filter((f) => f.clave in contenido.fotos).length
          + listas.filter((l) => !!contenido.listas?.[l.clave]).length;
        const abiertaEsta = abierta === sec.id;
        return (
          <div key={sec.id} id={`parte-${sec.id}`} className={`scroll-mt-40 rounded-xl transition-shadow duration-500 ${resaltada === sec.id ? 'ring-4 ring-brand-400' : ''}`}>
            <Card className={`overflow-hidden ${oculta ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-2 px-4 py-3">
                <button type="button" onClick={() => setAbierta(abiertaEsta ? null : sec.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{n + 1}</span>
                  <span className="truncate font-semibold text-slate-900">{sec.nombre}</span>
                  {oculta && <Badge>Oculta</Badge>}
                  {cambios > 0 && <Badge color="amber">{cambios === 1 ? '1 cambio' : `${cambios} cambios`}</Badge>}
                  <ChevronDown className={`ml-auto size-5 shrink-0 text-slate-400 transition-transform ${abiertaEsta ? 'rotate-180' : ''}`} />
                </button>
                <div className="flex shrink-0">
                  <IconButton label="Subir esta parte" disabled={n === 0} onClick={() => mover(n, -1)}><ArrowUp className="size-4" /></IconButton>
                  <IconButton label="Bajar esta parte" disabled={n === orden.length - 1} onClick={() => mover(n, 1)}><ArrowDown className="size-4" /></IconButton>
                  {id !== 'formulario' && (
                    <IconButton label={oculta ? 'Mostrar en la web' : 'Ocultar en la web'} onClick={() => alternarOculta(id)}>
                      {oculta ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </IconButton>
                  )}
                </div>
              </div>
              {abiertaEsta && (
                <div className="space-y-4 border-t border-slate-100 px-4 py-4">
                  {auto && (
                    <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
                      {auto.texto}{' '}
                      {auto.enlace && esAdmin && <Link to={auto.enlace.to} className="font-semibold underline">{auto.enlace.texto}</Link>}
                    </p>
                  )}
                  {fotos.map((f) => (
                    <ElegirFoto key={f.clave} label={f.etiqueta} value={contenido.fotos[f.clave] ?? null} porDefecto={f.defecto} onChange={(id) => ponerFoto(f.clave, id)} />
                  ))}
                  {campos.map((c) => {
                    const valor = contenido.campos[c.clave] ?? c.defecto;
                    const cambiado = c.clave in contenido.campos;
                    const comun = { label: c.etiqueta, value: valor, hint: c.defecto.includes('*') ? 'Lo que pongas *entre asteriscos* sale en color.' : undefined };
                    return (
                      <div key={c.clave}>
                        {c.largo ? (
                          <Textarea {...comun} rows={3} maxLength={3000} onChange={(e) => ponerCampo(c.clave, e.target.value, c.defecto)} />
                        ) : (
                          <Input {...comun} maxLength={300} onChange={(e) => ponerCampo(c.clave, e.target.value, c.defecto)} />
                        )}
                        {cambiado && (
                          <button type="button" className="mt-1 text-xs font-medium text-slate-500 hover:text-brand-700 hover:underline" onClick={() => ponerCampo(c.clave, c.defecto, c.defecto)}>
                            Volver al texto original
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {listas.map((l) => (
                    <EditorTarjetas
                      key={l.clave}
                      etiqueta={l.etiqueta}
                      tarjetas={contenido.listas?.[l.clave] ?? l.defecto}
                      cambiado={!!contenido.listas?.[l.clave]}
                      onChange={(t) => ponerLista(l.clave, t)}
                      onRestaurar={() => quitarLista(l.clave)}
                    />
                  ))}
                  {!campos.length && !fotos.length && !listas.length && !auto && <p className="text-sm text-slate-500">Esta parte no tiene textos para cambiar.</p>}
                </div>
              )}
            </Card>
          </div>
        );
      })}

      <Button variant="secondary" className="w-full" icon={<Plus className="size-4" />} disabled={bloques.length >= 40} onClick={() => setEligiendo(true)}>
        Añadir un bloque
      </Button>
      <ElegirTipoBloque
        abierto={eligiendo}
        esContacto={false}
        onClose={() => setEligiendo(false)}
        onElegir={(t) => {
          const nuevo = bloqueNuevo(t);
          const c = actual.current;
          onChange({
            ...c,
            bloques: [...(c.bloques ?? []), nuevo],
            orden: [...orden, nuevo.id],
          });
          setAbierta(nuevo.id);
          setEligiendo(false);
        }}
      />

      <TarjetaGoogle titulo={contenido.titulo} descripcion={contenido.descripcion} imagenSocialId={contenido.imagenSocialId}
        onChange={(p) => onChange({ ...actual.current, ...p })} />
      {dialog}
    </div>
  );
}

// ---------- Cómo aparece en Google y redes (todas las páginas) ----------

function TarjetaGoogle({ titulo, descripcion, imagenSocialId, onChange }: {
  titulo: string; descripcion: string; imagenSocialId: number | null;
  onChange: (p: { titulo?: string; descripcion?: string; imagenSocialId?: number | null }) => void;
}) {
  const [avanzado, setAvanzado] = useState(false);
  return (
    <Card className="mt-6 overflow-hidden">
      <button type="button" onClick={() => setAvanzado(!avanzado)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
        <span className="flex-1">
          <b className="block text-sm text-slate-900">Cómo aparece en Google y al compartir en redes (opcional)</b>
          <span className="text-xs text-slate-500">Si no sabes qué es, puedes dejarlo como está.</span>
        </span>
        <ChevronDown className={`size-5 text-slate-400 transition-transform ${avanzado ? 'rotate-180' : ''}`} />
      </button>
      {avanzado && (
        <div className="space-y-4 border-t border-slate-100 px-4 py-4">
          <Input label="Título en Google y en la pestaña del navegador" maxLength={200} value={titulo} onChange={(e) => onChange({ titulo: e.target.value })} />
          <Textarea label="Descripción en Google" rows={3} maxLength={300} value={descripcion} onChange={(e) => onChange({ descripcion: e.target.value })}
            hint="Una o dos frases que expliquen la página. Google las muestra debajo del título." />
          <ElegirFoto label="Foto al compartir en WhatsApp o Facebook" value={imagenSocialId} onChange={(id) => onChange({ imagenSocialId: id })} />
        </div>
      )}
    </Card>
  );
}

// ---------- Editor de diseño, logo y menú ----------

function EditorConfiguracion({ contenido, onChange, paginas }: { contenido: ConfiguracionCms; onChange: (c: ConfiguracionCms) => void; paginas: { slug: string; nombre: string; publicada: boolean }[] }) {
  const menu = contenido.menu;
  const cambiarMenu = (nuevo: ConfiguracionCms['menu']) => onChange({ ...contenido, menu: nuevo });
  const diseno = contenido.diseno ?? 'fotografico';
  const paleta = contenido.paleta ?? 'verde';
  const { temas } = useTemasWeb();
  return (
    <div className="space-y-4">
      <Card className="space-y-3 p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">Plantilla de la web</h3>
            <Link to="/cms/plantillas" className="text-sm font-semibold text-brand-700 hover:underline">Ver galería en grande →</Link>
          </div>
          <p className="text-sm text-slate-500">Cambia cómo se ven todas las páginas: portadas, menú, tarjetas y letras. Tus textos y fotos se mantienen.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {temas.map((d) => (
            <button key={d.valor} type="button" onClick={() => onChange({ ...contenido, diseno: d.valor })}
              className={`rounded-lg border-2 p-2 text-left transition ${diseno === d.valor ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-400'}`}>
              <div className="overflow-hidden rounded-md ring-1 ring-slate-200">
                {d.captura
                  ? <img src={d.captura} alt="" loading="lazy" className="block h-24 w-full object-cover object-top" />
                  : <MuestraTema tema={d.valor} paleta={paleta} alto={96} />}
              </div>
              <b className="mt-2 flex items-center gap-1 text-sm text-slate-900">{diseno === d.valor && <CheckCircle2 className="size-4 text-brand-600" />}{d.nombre}</b>
              <span className="block text-xs text-slate-500">{d.descripcion}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card className="space-y-3 p-4">
        <div>
          <h3 className="font-semibold text-slate-900">Colores</h3>
          <p className="text-sm text-slate-500">Paletas probadas para que los textos siempre se lean bien.</p>
        </div>
        {/* Colores arriba y nombre debajo: en tarjetas angostas el nombre al costado se salía del borde */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
          {PALETAS.map((p) => (
            <button key={p.valor} type="button" aria-pressed={paleta === p.valor} onClick={() => onChange({ ...contenido, paleta: p.valor })}
              className={`flex min-w-0 flex-col items-start gap-2 rounded-lg border-2 px-3 py-2.5 text-left text-sm transition ${paleta === p.valor ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-400'}`}>
              <span className="flex w-full items-center justify-between gap-2">
                <span className="flex shrink-0 -space-x-1.5">
                  {p.colores.map((c) => <span key={c} className="size-5 rounded-full ring-2 ring-white" style={{ background: c }} />)}
                </span>
                {paleta === p.valor && <CheckCircle2 className="size-4 shrink-0 text-brand-600" aria-hidden />}
              </span>
              <span className="min-w-0 font-medium leading-snug text-slate-800 [overflow-wrap:anywhere]">{p.nombre}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card className="space-y-4 p-4">
        <h3 className="font-semibold text-slate-900">Nombre y logo</h3>
        <Input label="Nombre de la empresa" maxLength={100} value={contenido.nombre} onChange={(e) => onChange({ ...contenido, nombre: e.target.value })} />
        <Input label="Frase debajo del nombre" maxLength={120} value={contenido.subtitulo} onChange={(e) => onChange({ ...contenido, subtitulo: e.target.value })} />
        <Textarea label="Descripción corta de la empresa" rows={3} maxLength={500} value={contenido.descripcion} onChange={(e) => onChange({ ...contenido, descripcion: e.target.value })}
          hint="Aparece al pie de la web." />
        <ElegirFoto label="Logo" ayuda="Mejor una imagen con fondo transparente (PNG)." value={contenido.logoId} onChange={(logoId) => onChange({ ...contenido, logoId })} />
      </Card>
      <Card className="space-y-3 p-4">
        <div>
          <h3 className="font-semibold text-slate-900">Menú de arriba</h3>
          <p className="text-sm text-slate-500">Los enlaces que ven los visitantes en la parte superior, en este orden.</p>
        </div>
        {menu.map((item, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3">
            <span className="mb-2.5 flex size-6 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200">{i + 1}</span>
            <div className="min-w-36 flex-1">
              <Input label="Texto del enlace" maxLength={60} value={item.etiqueta} onChange={(e) => cambiarMenu(menu.map((m, j) => (j === i ? { ...m, etiqueta: e.target.value } : m)))} />
            </div>
            <div className="min-w-40 flex-1">
              <Select label="Lleva a la página" value={item.slug} onChange={(e) => cambiarMenu(menu.map((m, j) => (j === i ? { ...m, slug: e.target.value } : m)))}>
                {paginas.map((p) => <option key={p.slug} value={p.slug}>{p.nombre}{p.publicada ? '' : ' (aún no publicada)'}</option>)}
              </Select>
            </div>
            <div className="flex">
              <IconButton label="Mover a la izquierda" disabled={i === 0} onClick={() => { const m = [...menu]; [m[i - 1], m[i]] = [m[i], m[i - 1]]; cambiarMenu(m); }}><ArrowUp className="size-4" /></IconButton>
              <IconButton label="Mover a la derecha" disabled={i === menu.length - 1} onClick={() => { const m = [...menu]; [m[i + 1], m[i]] = [m[i], m[i + 1]]; cambiarMenu(m); }}><ArrowDown className="size-4" /></IconButton>
              <IconButton label="Quitar del menú" className="hover:text-red-600" onClick={() => cambiarMenu(menu.filter((_, j) => j !== i))}><Trash2 className="size-4" /></IconButton>
            </div>
          </div>
        ))}
        <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} disabled={menu.length >= 20}
          onClick={() => cambiarMenu([...menu, { etiqueta: paginas[0]?.nombre ?? 'Inicio', slug: paginas[0]?.slug ?? 'inicio' }])}>
          Añadir un enlace al menú
        </Button>
        <p className="text-xs text-slate-500">Las páginas aún no publicadas no aparecen en el menú de la web hasta que se publiquen.</p>
      </Card>
    </div>
  );
}

// ---------- Vista previa: la web real, al lado ----------

const ANCHO_COMPUTADORA = 1280;

/**
 * Vista EN VIVO: muestra la web real con lo que se está editando, sin guardar.
 * Cada cambio pide una vista temporal a la API (no crea versiones) y se carga en un segundo marco oculto;
 * cuando está lista se muestra en el mismo punto de la página, para que no parpadee.
 * El diseño y la paleta se aplican al instante sobre la vista actual.
 */
function VistaEnVivo({ clave, contenido, aviso, canal, onInventario }: {
  clave: string; contenido: ContenidoCms; aviso: string | null;
  /** Para mandar mensajes a la página (los textos de las páginas originales cambian sin recargar) */
  canal: { current: ((m: object) => void) | null };
  onInventario: (i: InventarioPagina) => void;
}) {
  const [celular, setCelular] = useState(false);
  const [marcos, setMarcos] = useState<[string | null, string | null]>([null, null]);
  const [activo, setActivo] = useState<0 | 1>(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refs = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)];
  const scrollY = useRef(0);
  const activoRef = useRef<0 | 1>(0);
  activoRef.current = activo;
  const origenWeb = useOrigenWeb();
  // Los textos de una página original se cambian en la página al instante: no hace falta recargarla
  const texto = JSON.stringify(contenido.tipo === 'plantilla' ? { ...contenido, campos: null } : contenido);
  const ultimo = useRef(contenido);
  ultimo.current = contenido;
  const primera = useRef(true);

  // Pide la vista temporal: al abrir, enseguida; después, medio segundo después del último cambio
  useEffect(() => {
    const control = new AbortController();
    const espera = window.setTimeout(async () => {
      setCargando(true);
      try {
        const { data } = await api.post<{ url: string }>(`/cms/documentos/${clave}/vista-en-vivo`, { contenido: ultimo.current }, { signal: control.signal });
        setError(null);
        const libre = (1 - activoRef.current) as 0 | 1;
        setMarcos((m) => { const n = [...m] as [string | null, string | null]; n[primera.current ? activoRef.current : libre] = data.url; return n; });
      } catch (e) {
        if (!control.signal.aborted) { setError(mensajeError(e, 'No se pudo actualizar la vista')); setCargando(false); }
      }
    }, primera.current ? 0 : 500);
    return () => { control.abort(); window.clearTimeout(espera); };
  }, [clave, texto]);

  // Diseño y colores: al instante, sin esperar a que se recargue
  const diseno = contenido.tipo === 'configuracion' ? contenido.diseno ?? 'fotografico' : null;
  const paleta = contenido.tipo === 'configuracion' ? contenido.paleta ?? 'verde' : null;
  useEffect(() => {
    if (!diseno) return;
    refs.forEach((r) => r.current?.contentWindow?.postMessage({ tipo: 'ingelop-tema', diseno, paleta }, origenWeb));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diseno, paleta]);

  canal.current = (m) => refs.forEach((r) => r.current?.contentWindow?.postMessage(m, origenWeb));

  // Recuerda dónde está mirando la persona en la vista visible, y qué partes tiene la página
  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.origin !== origenWeb) return;
      const deEstaVista = refs.some((r) => r.current?.contentWindow === e.source);
      if (e.data?.tipo === 'ingelop-inventario' && deEstaVista) onInventario(e.data as InventarioPagina);
      if (e.data?.tipo !== 'ingelop-scroll' || typeof e.data.y !== 'number') return;
      if (e.source === refs[activoRef.current].current?.contentWindow) scrollY.current = e.data.y;
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origenWeb]);

  // Un marco terminó de cargar: lo lleva al mismo punto y lo muestra
  const alCargar = (i: 0 | 1) => {
    const w = refs[i].current?.contentWindow;
    if (!w || !marcos[i]) return;
    w.postMessage({ tipo: 'ingelop-ir', y: scrollY.current }, origenWeb);
    if (diseno) w.postMessage({ tipo: 'ingelop-tema', diseno, paleta }, origenWeb);
    window.setTimeout(() => { setActivo(i); setCargando(false); primera.current = false; }, 60);
  };

  // En modo computadora la web se dibuja a 1280 px y se reduce para entrar en el panel
  const marco = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ ancho: 0, alto: 0 });
  useEffect(() => {
    const el = marco.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setTam({ ancho: e.contentRect.width, alto: e.contentRect.height }));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const escala = tam.ancho ? Math.min(1, tam.ancho / ANCHO_COMPUTADORA) : 1;

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
        <span className="flex flex-1 items-center gap-2 text-sm font-semibold text-slate-800">
          Página actual
          {cargando && <RefreshCw className="size-3.5 animate-spin text-slate-400" />}
        </span>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
          <button type="button" onClick={() => setCelular(false)} className={`flex items-center gap-1 rounded-md px-2 py-1 ${!celular ? 'bg-white shadow-sm' : 'text-slate-500'}`}><Laptop className="size-3.5" />Computadora</button>
          <button type="button" onClick={() => setCelular(true)} className={`flex items-center gap-1 rounded-md px-2 py-1 ${celular ? 'bg-white shadow-sm' : 'text-slate-500'}`}><Smartphone className="size-3.5" />Celular</button>
        </div>
        {marcos[activo] && <a href={marcos[activo]!} target="_blank" rel="noopener noreferrer" title="Abrir la vista previa (con tus cambios) en una pestaña nueva" className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><ExternalLink className="size-4" /></a>}
      </div>
      {error ? (
        <p className="border-b border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>
      ) : aviso ? (
        <p className="border-b border-brand-100 bg-brand-50 px-3 py-2 text-xs text-brand-800">{aviso}</p>
      ) : null}
      <div ref={marco} className="relative flex-1 overflow-hidden bg-slate-100">
        {([0, 1] as const).map((i) => marcos[i] && (
          <iframe
            key={marcos[i]}
            ref={refs[i]}
            src={marcos[i]!}
            onLoad={() => alCargar(i)}
            title="Página actual"
            aria-hidden={i !== activo}
            className={`absolute border-0 bg-white transition-opacity duration-150 ${i === activo ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'} ${
              celular ? 'left-1/2 top-3 h-[calc(100%-1.5rem)] w-[390px] -translate-x-1/2 rounded-xl shadow-lg ring-1 ring-slate-300' : 'left-0 top-0 origin-top-left'}`}
            style={celular ? undefined : { width: ANCHO_COMPUTADORA, height: tam.alto / escala, transform: `scale(${escala})` }}
          />
        ))}
        {!marcos[0] && !marcos[1] && <div className="flex h-full items-center justify-center"><Spinner label="Preparando la vista…" /></div>}
      </div>
    </Card>
  );
}

// ---------- Versiones anteriores ----------

function Historial({ clave, abierto, onClose, onRestaurar, bloqueado }: { clave: string; abierto: boolean; onClose: () => void; onRestaurar: (id: number) => Promise<void>; bloqueado: boolean }) {
  const historial = useHistorialCms(abierto ? clave : '');
  return (
    <Modal open={abierto} onClose={onClose} title="Versiones anteriores" description="Cada vez que alguien guarda o publica, queda una copia. Puedes recuperar cualquiera: vuelve como cambios guardados, sin publicarse sola." size="lg">
      {bloqueado && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Primero guarda o deshaz tus cambios actuales.</p>}
      {historial.isLoading ? <Spinner /> : historial.error ? <ErrorState error={historial.error} onRetry={historial.refetch} /> : !historial.data?.length ? (
        <p className="text-sm text-slate-500">Todavía no hay versiones guardadas.</p>
      ) : (
        <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
          {historial.data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span>
                <b className="text-slate-900">{ACCIONES_HISTORIAL[r.accion] ?? r.accion}</b>
                <span className="block text-xs text-slate-500">{r.autorNombre} · {formatFechaHora(r.fecha)}</span>
              </span>
              <Button size="sm" variant="secondary" disabled={bloqueado} onClick={() => onRestaurar(r.id)}>Recuperar esta versión</Button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

// ---------- Página ----------

export default function CmsEditorPage() {
  const { clave = '' } = useParams();
  const navigate = useNavigate();
  const docs = useDocumentosCms();
  const { esAdmin } = useAuth();
  const { confirm, dialog } = useConfirm();
  const guardar = useGuardarCms();
  const accion = useAccionCms();
  const { webUrl } = useSitioActual();
  const [base, setBase] = useState<DocumentoCms | null>(null);
  const [contenido, setContenido] = useState<ContenidoCms | null>(null);
  const [verHistorial, setVerHistorial] = useState(false);
  const [inventario, setInventario] = useState<InventarioPagina | null>(null);
  const canal = useRef<((m: object) => void) | null>(null);
  // Otra página: sus partes se vuelven a leer de su propia vista
  useEffect(() => setInventario(null), [clave]);

  // Viene de la galería con una plantilla elegida: se aplica (sin guardar) para revisarla en vivo
  const location = useLocation();
  const plantillaElegida = (location.state as { aplicarTema?: ConfiguracionCms['diseno']; aplicarPaleta?: ConfiguracionCms['paleta'] } | null);
  useEffect(() => {
    if (!plantillaElegida?.aplicarTema || contenido?.tipo !== 'configuracion') return;
    setContenido({ ...contenido, diseno: plantillaElegida.aplicarTema, paleta: plantillaElegida.aplicarPaleta ?? contenido.paleta });
    navigate(location.pathname, { replace: true, state: null });
    toast.success('Plantilla aplicada: ya la ves a la derecha. Pulsa «Guardar cambios» y luego publica para que se vea en la web.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plantillaElegida?.aplicarTema, contenido?.tipo]);

  const documento = docs.data?.find((d) => d.clave === clave) ?? null;
  const sucio = !!contenido && !!base && JSON.stringify(contenido) !== JSON.stringify(base.borrador);
  const ocupado = guardar.isPending || accion.isPending;

  // Carga el documento; no pisa lo que se está editando cuando la lista se refresca sola
  useEffect(() => {
    if (documento && (!base || base.clave !== clave || (!sucio && documento.version !== base.version))) {
      setBase(documento);
      setContenido(structuredClone(documento.borrador));
    }
  }, [documento, clave, base, sucio]);

  // Avisa antes de cerrar la pestaña con cambios sin guardar
  useEffect(() => {
    if (!sucio) return;
    const aviso = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, [sucio]);

  if (docs.isLoading) return <Spinner className="h-full" />;
  if (docs.error) return <div className="p-6"><ErrorState error={docs.error} onRetry={docs.refetch} /></div>;
  if (!documento) {
    return (
      <div className="p-6">
        <Card className="mx-auto max-w-xl p-8 text-center">
          <p className="mb-4 text-slate-600">No encontramos esta página.</p>
          <Link to="/cms"><Button variant="secondary">Volver a Mi página web</Button></Link>
        </Card>
      </div>
    );
  }
  if (!contenido || !base) return <Spinner className="h-full" />;

  const aceptar = (d: DocumentoCms) => { setBase(d); setContenido(structuredClone(d.borrador)); };
  const estado = ESTADOS[estadoDocumento(base)];
  const hayAlgoQuePublicar = ['pendiente', 'sin-publicar'].includes(estadoDocumento(base));
  // Lo que ven los visitantes (no la vista previa): la página, o la portada para el diseño y las plantillas
  const urlEnLaWeb = `${webUrl}/${esPagina(base) ? enlacePagina(base.borrador.slug) : ''}`;
  const fueraDelMenu = esPagina(base) && !slugsDelMenu(docs.data ?? []).has(base.borrador.slug);
  const paginas = (docs.data ?? []).filter(esPagina)
    .map((d) => ({ slug: d.borrador.slug, nombre: PAGINAS_FIJAS[d.borrador.slug]?.nombre ?? d.borrador.titulo, publicada: !!d.publicado || ORDEN_PAGINAS.includes(d.borrador.slug) }))
    .sort((a, b) => (ORDEN_PAGINAS.indexOf(a.slug) + 100) % 100 - (ORDEN_PAGINAS.indexOf(b.slug) + 100) % 100);
  const destinos: Destino[] = paginas.map((p) => ({ valor: enlacePagina(p.slug), nombre: p.nombre }));

  const volver = () => {
    if (sucio) confirm({ title: 'Tienes cambios sin guardar', message: 'Si sales ahora, se perderán. ¿Salir sin guardar?', confirmText: 'Salir sin guardar', onConfirm: () => navigate('/cms') });
    else navigate('/cms');
  };
  const onGuardar = async () => {
    const d = await guardar.mutateAsync({ clave, version: base.version, contenido });
    aceptar(d);
    toast.success(esAdmin ? 'Cambios guardados. Revisa la vista y pulsa «Publicar en la web».' : 'Cambios guardados. La jefatura los revisará y publicará.');
  };
  const onPublicar = () => confirm({
    title: 'Publicar en la web',
    message: `Todos los visitantes verán «${nombreDocumento(base)}» tal como aparece a la derecha.`,
    confirmText: 'Publicar',
    tone: 'primary',
    onConfirm: async () => { aceptar(await accion.mutateAsync({ clave, version: base.version, accion: 'publicar' })); toast.success('¡Listo! Ya se ve en la web.', { action: { label: 'Ver en la web', onClick: () => window.open(urlEnLaWeb, '_blank', 'noopener') } }); },
  });
  const onRetirar = () => confirm({
    title: 'Quitar de la web',
    message: ORDEN_PAGINAS.includes(esPagina(base) ? base.borrador.slug : '') || base.borrador.tipo === 'configuracion'
      ? 'La web volverá a mostrar la versión original de esta parte. Tus cambios quedan guardados aquí.'
      : 'Esta página dejará de verse en la web. Tus cambios quedan guardados aquí y puedes volver a publicarla.',
    confirmText: 'Quitar de la web',
    onConfirm: async () => { aceptar(await accion.mutateAsync({ clave, version: base.version, accion: 'retirar' })); toast.success('Se quitó de la web.'); },
  });

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 lg:h-screen">
      {/* Una sola barra: volver, qué página es, en qué estado está y el siguiente paso */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur sm:px-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button variant="ghost" size="sm" icon={<ArrowLeft className="size-4" />} onClick={volver}>Volver</Button>
          <img src="/logo.svg?v=2" alt="" className="size-7 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">{nombreDocumento(base)}</h1>
              {!sucio && <Badge color={estado.color}>{estado.texto}</Badge>}
            </div>
            <p className="truncate text-xs text-slate-500">
              {sucio ? <span className="font-medium text-amber-700">Tienes cambios sin guardar</span> : estado.ayuda}
              {!sucio && base.publicadoEn && ` Publicada el ${formatFechaHora(base.publicadoEn)}.`}
            </p>
            {/* Dónde la ven los visitantes: evita editar una página creyendo que es otra */}
            <p className="truncate text-xs text-slate-500">
              {esPagina(base) ? (base.publicado ? 'Se ve en ' : 'Se verá en ') : 'Cambia toda la web: '}
              <a href={urlEnLaWeb} target="_blank" rel="noopener noreferrer" className="font-medium text-slate-700 underline underline-offset-2 hover:text-brand-700">{direccionLegible(urlEnLaWeb)}</a>
              {fueraDelMenu && <span className="font-medium text-amber-700"> · No está en el menú de la web</span>}
            </p>
          </div>
          <Button size="sm" variant="ghost" icon={<History className="size-4" />} onClick={() => setVerHistorial(true)}>Versiones anteriores</Button>
          {sucio ? (
            <>
              <Button variant="secondary" disabled={ocupado} onClick={() => setContenido(structuredClone(base.borrador))}>Deshacer cambios</Button>
              <Button loading={guardar.isPending} disabled={accion.isPending} onClick={onGuardar}>Guardar cambios</Button>
            </>
          ) : hayAlgoQuePublicar ? (
            esAdmin ? (
              <Button
                loading={accion.isPending}
                onClick={onPublicar}
                className="border-brand-600! bg-brand-600! hover:border-brand-700! hover:bg-brand-700!"
              >
                Publicar en la web
              </Button>
            ) : (
              <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">Guardado. La jefatura lo publicará.</span>
            )
          ) : base.version === 0 ? (
            <span className="text-sm text-slate-500">Haz un cambio para empezar</span>
          ) : (
            <span className="flex items-center gap-3 text-sm font-medium text-green-700">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="size-4" />Al día con la web</span>
              <a href={urlEnLaWeb} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand-700 underline underline-offset-2 sm:min-h-0">
                Ver en la web<ExternalLink className="size-3.5" />
              </a>
            </span>
          )}
        </div>
      </header>

      {/* Bloques a la izquierda y la web en vivo a la derecha; en el celular, uno debajo del otro */}
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] lg:min-h-0 lg:grid-cols-[440px_minmax(0,1fr)]">
        <aside className="border-b border-slate-200 bg-white p-4 lg:min-h-0 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          {contenido.tipo === 'pagina' ? (
            <EditorPagina contenido={contenido} onChange={setContenido} destinos={destinos} />
          ) : contenido.tipo === 'plantilla' ? (
            <EditorPlantilla contenido={contenido} onChange={setContenido} inventario={inventario} enviar={(m) => canal.current?.(m)} destinos={destinos} />
          ) : (
            <EditorConfiguracion contenido={contenido} onChange={setContenido} paginas={paginas} />
          )}
          {esAdmin && base.publicado && (
            <div className="mt-8 border-t border-slate-200 pt-4">
              <Button size="sm" variant="ghost" className="text-red-700" disabled={ocupado || sucio} onClick={onRetirar}>Quitar de la web…</Button>
            </div>
          )}
        </aside>
        <div className="h-[70vh] p-3 lg:h-auto lg:min-h-0">
          <VistaEnVivo
            key={clave}
            clave={clave}
            contenido={contenido}
            canal={canal}
            onInventario={setInventario}
            aviso={
              sucio || hayAlgoQuePublicar
                ? contenido.tipo !== 'configuracion' ? 'Así quedará. Haz clic en cualquier texto para cambiarlo. Los visitantes lo verán cuando se publique.' : 'Así quedará la web. Los visitantes la verán cuando se publique.'
                : contenido.tipo !== 'configuracion' ? 'Haz clic en cualquier texto de la página para cambiarlo ahí mismo.' : null
            }
          />
        </div>
      </div>

      <Historial
        clave={clave}
        abierto={verHistorial}
        bloqueado={sucio || ocupado}
        onClose={() => setVerHistorial(false)}
        onRestaurar={async (revisionId) => {
          aceptar(await accion.mutateAsync({ clave, version: base.version, accion: 'restaurar', revisionId }));
          setVerHistorial(false);
          toast.success('Versión recuperada. Revísala y publícala si está bien.');
        }}
      />
      {dialog}
    </div>
  );
}
