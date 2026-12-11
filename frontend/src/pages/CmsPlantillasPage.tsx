import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, Maximize2 } from 'lucide-react';
import { useDocumentosCms, useTemasWeb, type DisenoWeb, type PaletaWeb } from '@/api/cms';
import { MuestraTema } from '@/components/cms/MuestraTema';
import { VolverWeb } from '@/components/cms/VolverWeb';
import { Button } from '@/components/ui/Button';
import { Badge, Card, PageHeader } from '@/components/ui/Display';
import { Modal } from '@/components/ui/Modal';
import { PALETAS } from '@/lib/cms';

const PAGINAS_MUESTRA = [
  { pagina: 'index.php', nombre: 'Inicio' },
  { pagina: 'nosotros.php', nombre: 'Nosotros' },
  { pagina: 'servicios.php', nombre: 'Servicios' },
  { pagina: 'contacto.php', nombre: 'Contacto' },
];

/** Galería de plantillas: se ven con tu propia web y se aplican con un clic (luego se guarda y publica) */
export default function CmsPlantillasPage() {
  const navigate = useNavigate();
  const docs = useDocumentosCms();
  const { temas, isLoading: cargandoTemas } = useTemasWeb();
  const config = docs.data?.find((d) => d.clave === 'configuracion');
  const enUso = (config?.publicado?.tipo === 'configuracion' ? config.publicado.diseno : undefined) ?? 'fotografico';
  const estilos = ['Todas', ...new Set(temas.map((d) => d.estilo))];
  const [estilo, setEstilo] = useState('Todas');
  const [paleta, setPaleta] = useState<PaletaWeb | 'sugerida'>('sugerida');
  const [grande, setGrande] = useState<DisenoWeb | null>(null);
  const [paginaGrande, setPaginaGrande] = useState('index.php');

  const paletaDe = (tema: DisenoWeb) => (paleta === 'sugerida' ? (temas.find((d) => d.valor === tema)?.paleta ?? 'verde') : paleta);
  const usar = (tema: DisenoWeb) => navigate('/cms/configuracion', { state: { aplicarTema: tema, aplicarPaleta: paletaDe(tema) } });
  const elegida = temas.find((d) => d.valor === grande);

  return (
    <>
      <VolverWeb />
      <PageHeader title="Plantillas" subtitle="Elige cómo se ve toda tu web. Cada muestra usa tus propios textos y fotos. Nada cambia hasta que se publica." />

      <Card className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {estilos.map((e) => (
            <button key={e} type="button" onClick={() => setEstilo(e)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${estilo === e ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {e}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-500">Probar con los colores:</span>
          <button type="button" onClick={() => setPaleta('sugerida')}
            className={`rounded-full px-3 py-1 ${paleta === 'sugerida' ? 'bg-brand-50 font-semibold text-brand-800 ring-2 ring-brand-500' : 'bg-slate-100 text-slate-600'}`}>
            Los de cada plantilla
          </button>
          {PALETAS.map((p) => (
            <button key={p.valor} type="button" title={p.nombre} onClick={() => setPaleta(p.valor)}
              className={`flex -space-x-1 rounded-full p-1 ${paleta === p.valor ? 'ring-2 ring-brand-500' : 'hover:bg-slate-100'}`}>
              {p.colores.map((c) => <span key={c} className="size-4 rounded-full ring-2 ring-white" style={{ background: c }} />)}
            </button>
          ))}
        </div>
      </Card>

      {cargandoTemas && <p className="mb-4 text-sm text-slate-500">Cargando las plantillas instaladas en la web…</p>}
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {temas.filter((d) => estilo === 'Todas' || d.estilo === estilo).map((d) => (
          <Card key={d.valor} className="group overflow-hidden">
            <button type="button" onClick={() => { setPaginaGrande('index.php'); setGrande(d.valor); }} className="relative block w-full text-left" title="Ver en grande">
              {d.captura && paleta === 'sugerida'
                ? <img src={d.captura} alt={`Captura de la plantilla ${d.nombre}`} loading="lazy" className="block h-[230px] w-full object-cover object-top" />
                : <MuestraTema tema={d.valor} paleta={paletaDe(d.valor)} alto={230} />}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-sm font-semibold text-white opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100">
                <Maximize2 className="mr-2 size-4" /> Ver en grande
              </span>
            </button>
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{d.nombre}</h3>
                  <p className="text-xs text-slate-500">{d.estilo}</p>
                </div>
                {enUso === d.valor && <Badge color="green">En uso</Badge>}
              </div>
              <p className="text-sm text-slate-600">{d.descripcion}</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => usar(d.valor)}>Usar esta plantilla</Button>
                <Button size="sm" variant="secondary" onClick={() => { setPaginaGrande('index.php'); setGrande(d.valor); }}>Ver en grande</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={!!grande}
        onClose={() => setGrande(null)}
        title={elegida ? `Plantilla ${elegida.nombre}` : ''}
        description="Así se vería tu web. Puedes desplazarte y cambiar de página."
        size="lg"
        footer={grande && (
          <>
            <Button variant="secondary" onClick={() => setGrande(null)}>Cerrar</Button>
            <Button icon={<CheckCircle2 className="size-4" />} onClick={() => usar(grande)}>Usar esta plantilla</Button>
          </>
        )}
      >
        {grande && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {PAGINAS_MUESTRA.map((p) => (
                <button key={p.pagina} type="button" onClick={() => setPaginaGrande(p.pagina)}
                  className={`rounded-full px-3 py-1 text-sm ${paginaGrande === p.pagina ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {p.nombre}
                </button>
              ))}
            </div>
            <div className="overflow-hidden rounded-lg ring-1 ring-slate-200">
              <MuestraTema key={`${grande}-${paginaGrande}`} tema={grande} paleta={paletaDe(grande)} alto={Math.round(window.innerHeight * 0.6)} pagina={paginaGrande} interactiva />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
