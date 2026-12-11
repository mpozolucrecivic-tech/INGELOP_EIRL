import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { ExternalLink, Globe2, Pause, Pencil, Play, Plus } from 'lucide-react';
import { useCambiarSitio, useCrearSitio, useEditarSitio, useSitioActual, useSitios, type Sitio } from '@/api/sitios';
import { TextoAyuda } from '@/components/Common';
import { Button } from '@/components/ui/Button';
import { Badge, Card, ErrorState, PageHeader, Spinner } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { Modal, useConfirm } from '@/components/ui/Modal';

/** "Obras y Proyectos" -> "obras-y-proyectos" (el identificador se puede corregir antes de crear la web) */
const aIdentificador = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Pasos para poner en línea una web nueva: se hacen fuera del sistema, en el hosting */
function PasosEnLinea({ slug }: { slug: string }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
      <li>En el panel de tu dominio, crea el subdominio (por ejemplo <b>{slug}.ingelop.pe</b>). Viene gratis con el dominio.</li>
      <li>Sube a ese subdominio una copia de la carpeta <code className="rounded bg-slate-100 px-1">web/</code>, la misma de la web principal.</li>
      <li>
        En esa copia, configura <code className="rounded bg-slate-100 px-1">SITIO={slug}</code> y la dirección de la API (<code className="rounded bg-slate-100 px-1">API_URL</code>).
        Si el hosting no permite variables de entorno, se cambian en <code className="rounded bg-slate-100 px-1">includes/api.php</code>.
      </li>
      <li>Activa el certificado HTTPS en el hosting. Suele ser un clic.</li>
      <li>Escribe aquí su dirección (https://…), llena su contenido en «Página web» y publícalo cuando esté listo.</li>
    </ol>
  );
}

function FormularioWeb({ sitio, abierto, onClose, onCreada }: { sitio?: Sitio; abierto: boolean; onClose: () => void; onCreada: (s: Sitio) => void }) {
  const crear = useCrearSitio();
  const editar = useEditarSitio();
  const [nombre, setNombre] = useState(sitio?.nombre ?? '');
  const [slug, setSlug] = useState(sitio?.slug ?? '');
  const [slugTocado, setSlugTocado] = useState(!!sitio);
  const [url, setUrl] = useState(sitio?.url ?? '');
  const guardando = crear.isPending || editar.isPending;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (sitio) {
      await editar.mutateAsync({ id: sitio.id, nombre: nombre.trim(), url: url.trim() || null });
      onClose();
    } else {
      onCreada(await crear.mutateAsync({ nombre: nombre.trim(), slug, url: url.trim() || null }));
    }
  };

  return (
    <Modal
      open={abierto}
      onClose={() => !guardando && onClose()}
      title={sitio ? `Nombre y dirección de «${sitio.nombre}»` : 'Crear una web'}
      description={sitio ? undefined : 'Empieza vacía: la llenas desde «Página web» y la publicas cuando esté lista.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-web" loading={guardando} disabled={nombre.trim().length < 2 || slug.length < 2}>
            {sitio ? 'Guardar' : 'Crear web'}
          </Button>
        </>
      }
    >
      <form id="form-web" onSubmit={(e) => void guardar(e).catch(() => {})} className="space-y-4">
        <Input
          label="Nombre"
          value={nombre}
          maxLength={80}
          placeholder="Obras INGELOP"
          hint="Solo se ve en la intranet. El nombre que muestra la web se cambia en «Diseño, colores y menú»."
          onChange={(e) => {
            setNombre(e.target.value);
            if (!slugTocado) setSlug(aIdentificador(e.target.value));
          }}
          autoFocus
        />
        {sitio ? (
          <p className="text-sm text-slate-600">
            Identificador: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold">{sitio.slug}</code> (no se puede cambiar: es la variable SITIO de su copia de la web).
          </p>
        ) : (
          <Input
            label="Identificador"
            value={slug}
            maxLength={40}
            placeholder="obras"
            hint="Minúsculas, números y guiones. Es la variable SITIO de su copia de la web y no se puede cambiar después."
            onChange={(e) => {
              setSlugTocado(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
            }}
          />
        )}
        <Input
          label="Dirección (opcional)"
          value={url}
          maxLength={200}
          placeholder="https://obras.ingelop.pe"
          hint={
            sitio?.principal
              ? 'Vacía: se usa la dirección de siempre.'
              : 'Escríbela cuando la web ya esté en línea. Se usa en «Ver mi web», la vista previa, Google y el formulario de contacto.'
          }
          onChange={(e) => setUrl(e.target.value)}
        />
      </form>
    </Modal>
  );
}

function TarjetaWeb({ sitio, editando, onEditar }: { sitio: Sitio; editando: boolean; onEditar: () => void }) {
  const navigate = useNavigate();
  const cambiar = useCambiarSitio();
  const editar = useEditarSitio();
  const { confirm, dialog } = useConfirm();
  const r = sitio.resumen;

  const pausar = () =>
    confirm({
      title: `¿Pausar «${sitio.nombre}»?`,
      message: 'Su web deja de recibir contenido nuevo y muestra la última copia guardada. Puedes seguir editándola aquí y activarla otra vez cuando quieras.',
      confirmText: 'Pausar',
      tone: 'primary',
      onConfirm: () => editar.mutateAsync({ id: sitio.id, activo: false }),
    });

  return (
    <Card className="p-5">
      {dialog}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">{sitio.nombre}</h2>
            {sitio.principal && <Badge color="blue">Principal</Badge>}
            {sitio.activo ? <Badge color="green">Activa</Badge> : <Badge color="amber">Pausada</Badge>}
            {editando && <Badge color="violet">La estás editando</Badge>}
          </div>
          <p className="text-sm text-slate-600">
            {sitio.urlPublica ? (
              <a href={sitio.urlPublica} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                {sitio.urlPublica.replace(/^https?:\/\//, '')}
                <ExternalLink className="size-3.5" />
              </a>
            ) : (
              <span className="text-slate-500">Sin dirección todavía</span>
            )}
            <span className="mx-2 text-slate-300">·</span>
            SITIO=<code className="rounded bg-slate-100 px-1 font-semibold">{sitio.slug}</code>
          </p>
          <p className="text-sm text-slate-500">
            {plural(r.publicados, 'página o ajuste publicado', 'páginas o ajustes publicados')} · {plural(r.servicios, 'servicio', 'servicios')} ·{' '}
            {plural(r.proyectos, 'proyecto realizado', 'proyectos realizados')}
            {r.mensajesNuevos > 0 && <> · <b className="text-slate-700">{plural(r.mensajesNuevos, 'mensaje por atender', 'mensajes por atender')}</b></>}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            size="sm"
            icon={<Pencil className="size-4" />}
            onClick={() => {
              cambiar(sitio.principal ? null : sitio.id);
              navigate('/cms');
            }}
          >
            Editar esta web
          </Button>
          <Button size="sm" variant="secondary" onClick={onEditar}>
            Nombre y dirección
          </Button>
          {!sitio.principal &&
            (sitio.activo ? (
              <Button size="sm" variant="secondary" icon={<Pause className="size-4" />} onClick={pausar}>
                Pausar
              </Button>
            ) : (
              <Button size="sm" variant="secondary" icon={<Play className="size-4" />} loading={editar.isPending} onClick={() => editar.mutate({ id: sitio.id, activo: true })}>
                Activar
              </Button>
            ))}
        </div>
      </div>
    </Card>
  );
}

export default function WebsPage() {
  const { data: sitios, isLoading, error, refetch } = useSitios();
  const { sitio: actual } = useSitioActual();
  const [formulario, setFormulario] = useState<{ sitio?: Sitio } | null>(null);
  const [creada, setCreada] = useState<Sitio | null>(null);

  if (isLoading) return <Spinner />;
  if (error || !sitios) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Mis webs"
        subtitle="Las páginas web que manejas desde esta intranet. Todas usan las mismas plantillas; cada una tiene sus propias páginas, diseño, servicios, proyectos y datos de contacto."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setFormulario({})}>
            Crear una web
          </Button>
        }
      />
      <TextoAyuda>
        Las <b>fotos</b> y la bandeja de <b>mensajes</b> son compartidas por todas las webs: cada mensaje dice de qué web llegó. Para cambiar qué web editas, usa el
        selector «Web que editas» del menú o el botón <b>Editar esta web</b>.
      </TextoAyuda>

      <div className="space-y-4">
        {sitios.map((s) => (
          <TarjetaWeb key={s.id} sitio={s} editando={sitios.length > 1 && actual?.id === s.id} onEditar={() => setFormulario({ sitio: s })} />
        ))}
      </div>

      <details className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <summary className="cursor-pointer font-semibold text-slate-900">
          <Globe2 className="mr-2 inline size-4 text-slate-500" />
          Cómo poner una web nueva en línea
        </summary>
        <div className="mt-4 space-y-3">
          <PasosEnLinea slug="obras" />
          <p className="text-sm text-slate-500">
            Mientras no publiques nada en ella, una web nueva muestra los textos de ejemplo de la plantilla, que son los de INGELOP. Cámbialos antes de darle la dirección a
            alguien.
          </p>
        </div>
      </details>

      {formulario && (
        <FormularioWeb
          key={formulario.sitio?.id ?? 'nueva'}
          sitio={formulario.sitio}
          abierto
          onClose={() => setFormulario(null)}
          onCreada={(s) => {
            setFormulario(null);
            setCreada(s);
          }}
        />
      )}

      <Modal
        open={!!creada}
        onClose={() => setCreada(null)}
        title={`«${creada?.nombre ?? ''}» está lista para llenarse`}
        description="Ya puedes editarla desde «Página web». Para que se vea en internet, faltan estos pasos en tu hosting:"
        footer={<Button onClick={() => setCreada(null)}>Entendido</Button>}
      >
        {creada && (
          <div className="space-y-3">
            <PasosEnLinea slug={creada.slug} />
            <p className="text-sm text-slate-500">
              Mientras no publiques nada en ella, muestra los textos de ejemplo de la plantilla (los de INGELOP).
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
