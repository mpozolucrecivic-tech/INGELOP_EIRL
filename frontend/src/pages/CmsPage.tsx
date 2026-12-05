import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  BookOpen, ChevronDown, LayoutTemplate, Contact, ExternalLink, FilePlus2, FileText, FolderKanban, Home, Images, Mail, Palette, Users, Wrench,
} from 'lucide-react';
import { useDocumentosCms, useGuardarCms, type DocumentoCms } from '@/api/cms';
import { Button } from '@/components/ui/Button';
import { Badge, Card, ErrorState, PageHeader, Spinner } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { MuestraTema } from '@/components/cms/MuestraTema';
import { useAuth } from '@/context/AuthContext';
import { aDireccion, bloqueNuevo, DISENOS, enlacePagina, ESTADOS, estadoDocumento, esPagina, nombreDocumento, ORDEN_PAGINAS, PAGINAS_FIJAS, WEB_URL } from '@/lib/cms';

const ICONOS: Record<string, typeof Home> = { inicio: Home, nosotros: Users, servicios: Wrench, proyectos: FolderKanban, contacto: Mail };

/** Explicación para quien nunca usó un editor de páginas web */
function ComoFunciona() {
  const [abierto, setAbierto] = useState(false);
  return (
    <Card className="mb-6 overflow-hidden">
      <button type="button" onClick={() => setAbierto(!abierto)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
        <BookOpen className="size-5 shrink-0 text-brand-600" />
        <span className="flex-1">
          <span className="block font-semibold text-slate-900">¿Cómo funciona? Léelo si es tu primera vez</span>
          <span className="block text-sm text-slate-500">En 1 minuto: qué puedes cambiar y cómo llegan tus cambios a la web.</span>
        </span>
        <ChevronDown className={`size-5 text-slate-400 transition-transform ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div className="space-y-5 border-t border-slate-100 px-5 py-5 text-sm leading-relaxed text-slate-700">
          <div>
            <h3 className="mb-1 font-semibold text-slate-900">¿Qué es esto?</h3>
            <p>
              Es el panel para cambiar la página web de INGELOP <b>sin saber programar</b>. Funciona como un documento de Word: escribes los
              textos, eliges las fotos y el sistema se encarga del diseño. Los colores, letras y la forma de la web no cambian; tú solo cambias
              el contenido.
            </p>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-slate-900">Qué puedes cambiar</h3>
            <ul className="space-y-1.5">
              <li><b>Páginas:</b> cada página de la web (Inicio, Nosotros, Servicios…) está hecha de <b>bloques</b> que van uno debajo del otro. Un bloque puede ser un texto con foto, la lista de servicios, los proyectos o el formulario de contacto.</li>
              <li><b>Fotos:</b> se suben una vez y luego se eligen donde quieras usarlas.</li>
              <li><b>Diseño, colores y menú:</b> el estilo de la web (3 diseños), sus colores (6 paletas), el logo y los enlaces de arriba.</li>
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-semibold text-slate-900">Cómo llegan tus cambios a la web</h3>
            <ol className="grid gap-3 sm:grid-cols-4">
              {[
                ['Cambia', 'Escribe o cambia los textos y las fotos.'],
                ['Guarda', 'Pulsa «Guardar cambios». Todavía nadie más los ve.'],
                ['Revisa', 'A la derecha verás cómo queda la página de verdad.'],
                ['Publica', 'La jefatura pulsa «Publicar en la web» y todos lo ven.'],
              ].map(([titulo, texto], i) => (
                <li key={titulo} className="rounded-lg bg-slate-50 p-3">
                  <span className="mb-1 flex size-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                  <b className="block text-slate-900">{titulo}</b>
                  <span className="text-slate-600">{texto}</span>
                </li>
              ))}
            </ol>
          </div>
          <p className="rounded-lg bg-brand-50 p-3 text-brand-800">
            <b>No tengas miedo de equivocarte:</b> mientras no publiques, la web sigue igual. Y cada versión queda guardada, así que siempre
            puedes volver a una anterior.
          </p>
        </div>
      )}
    </Card>
  );
}

function TarjetaPagina({ doc }: { doc: DocumentoCms }) {
  const estado = ESTADOS[estadoDocumento(doc)];
  const slug = esPagina(doc) ? doc.borrador.slug : '';
  const Icono = ICONOS[slug] ?? (doc.borrador.tipo === 'configuracion' ? Palette : FileText);
  const descripcion = doc.borrador.tipo === 'configuracion' ? 'El estilo de la web, sus colores, el logo y el menú.' : PAGINAS_FIJAS[slug]?.donde ?? 'Página que creaste tú.';
  return (
    <Link to={`/cms/${doc.clave}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-400 hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-2">
        <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icono className="size-5" /></span>
        <Badge color={estado.color}>{estado.texto}</Badge>
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{nombreDocumento(doc)}</h3>
      <p className="mt-1 flex-1 text-sm text-slate-500">{descripcion}</p>
      <span className="mt-4 text-sm font-semibold text-brand-700 group-hover:underline">Editar →</span>
    </Link>
  );
}

function TarjetaAtajo({ to, icono: Icono, titulo, texto }: { to: string; icono: typeof Home; titulo: string; texto: string }) {
  return (
    <Link to={to} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-400 hover:shadow-md">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"><Icono className="size-5" /></span>
      <span>
        <b className="block text-slate-900">{titulo}</b>
        <span className="text-sm text-slate-500">{texto}</span>
      </span>
    </Link>
  );
}

/** Crea una página nueva a partir de su nombre y abre el editor */
function NuevaPagina({ abierto, onClose, existentes }: { abierto: boolean; onClose: () => void; existentes: string[] }) {
  const [nombre, setNombre] = useState('');
  const guardar = useGuardarCms();
  const navigate = useNavigate();
  const direccion = aDireccion(nombre);
  const repetida = existentes.includes(direccion);
  const crear = async () => {
    if (!direccion || repetida) return;
    const doc = await guardar.mutateAsync({
      clave: `pagina.${direccion}`,
      version: 0,
      contenido: { tipo: 'pagina', slug: direccion, titulo: nombre.trim(), descripcion: '', imagenSocialId: null, bloques: [{ ...bloqueNuevo('texto'), titulo: nombre.trim() }] },
    });
    toast.success('Página creada. Ahora escribe su contenido.');
    setNombre('');
    onClose();
    navigate(`/cms/${doc.clave}`);
  };
  return (
    <Modal
      open={abierto}
      onClose={onClose}
      title="Crear una página nueva"
      description="Por ejemplo: «Preguntas frecuentes» o «Nuestro equipo»."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button disabled={!direccion || repetida} loading={guardar.isPending} onClick={crear}>Crear página</Button>
        </>
      }
    >
      <Input
        label="Nombre de la página"
        autoFocus
        maxLength={120}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && crear()}
        error={repetida ? 'Ya existe una página con ese nombre' : undefined}
        hint={direccion ? `Su dirección será: ${enlacePagina(direccion)}` : undefined}
      />
      <p className="mt-3 text-xs text-slate-500">Después de publicarla, agrégala al menú desde «Diseño, colores y menú» para que los visitantes la encuentren.</p>
    </Modal>
  );
}

export default function CmsPage() {
  const docs = useDocumentosCms();
  const { esAdmin } = useAuth();
  const [nueva, setNueva] = useState(false);
  if (docs.isLoading) return <Spinner />;
  if (docs.error) return <ErrorState error={docs.error} onRetry={docs.refetch} />;

  const lista = docs.data ?? [];
  const paginas = lista.filter(esPagina).sort((a, b) => {
    const ia = ORDEN_PAGINAS.indexOf(a.borrador.slug);
    const ib = ORDEN_PAGINAS.indexOf(b.borrador.slug);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.borrador.titulo.localeCompare(b.borrador.titulo);
  });
  const configuracion = lista.find((d) => d.borrador.tipo === 'configuracion');
  const pendientes = lista.filter((d) => ['pendiente', 'sin-publicar'].includes(estadoDocumento(d))).length;

  return (
    <>
      <PageHeader
        title="Mi página web"
        subtitle="Elige qué quieres cambiar. Nada se ve en la web hasta que se publica."
        actions={
          <a href={WEB_URL} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary" icon={<ExternalLink className="size-4" />}>Ver mi web</Button>
          </a>
        }
      />
      <ComoFunciona />

      {pendientes > 0 && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {pendientes === 1 ? 'Hay 1 página con cambios guardados' : `Hay ${pendientes} páginas con cambios guardados`} que todavía no se ven en la web.
          {esAdmin ? ' Ábrelas y pulsa «Publicar en la web» cuando estén listas.' : ' La jefatura las revisará y publicará.'}
        </p>
      )}

      <Link to="/cms/plantillas" className="group mb-8 grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-brand-400 hover:shadow-md md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col justify-center gap-2 p-6">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><LayoutTemplate className="size-5" /></span>
          <h2 className="text-xl font-bold text-slate-900">Plantillas</h2>
          <p className="text-sm text-slate-600">Cambia el diseño completo de tu web: {DISENOS.length} plantillas listas, con tus propios textos y fotos. Elige una, revísala y publícala.</p>
          <span className="mt-1 text-sm font-semibold text-brand-700 group-hover:underline">Ver las plantillas →</span>
        </div>
        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3">
          {DISENOS.slice(0, 3).map((d) => (
            <div key={d.valor} className="overflow-hidden rounded-lg ring-1 ring-slate-200"><MuestraTema tema={d.valor} paleta={d.paleta} alto={150} /></div>
          ))}
        </div>
      </Link>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Páginas</h2>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {paginas.map((d) => <TarjetaPagina key={d.clave} doc={d} />)}
        <button
          type="button"
          onClick={() => setNueva(true)}
          className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-5 text-slate-500 transition hover:border-brand-400 hover:text-brand-700"
        >
          <FilePlus2 className="size-7" />
          <b>Crear una página nueva</b>
        </button>
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">También puedes cambiar</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {configuracion && <TarjetaAtajo to={`/cms/${configuracion.clave}`} icono={Palette} titulo="Diseño, colores y menú" texto="Elige el estilo de la web, sus colores, el logo y el menú." />}
        <TarjetaAtajo to="/biblioteca" icono={Images} titulo="Fotos" texto="Sube las fotos que usarás en la web." />
        {esAdmin && (
          <>
            <TarjetaAtajo to="/servicios" icono={Wrench} titulo="Lista de servicios" texto="Los servicios que se muestran en la web." />
            <TarjetaAtajo to="/proyectos-realizados" icono={FolderKanban} titulo="Proyectos realizados" texto="Las obras del portafolio, con su foto." />
            <TarjetaAtajo to="/datos-empresa" icono={Contact} titulo="Teléfono, correo y redes" texto="Datos de contacto que aparecen en la web." />
          </>
        )}
      </div>

      <NuevaPagina abierto={nueva} onClose={() => setNueva(false)} existentes={paginas.map((p) => p.borrador.slug)} />
    </>
  );
}
