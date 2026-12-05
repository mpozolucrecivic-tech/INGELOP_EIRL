import { useState } from 'react';
import { useEditarMedioCms, useMediosCms, type MedioCms } from '@/api/cms';
import { Miniatura, SubirFotos } from '@/components/cms/Fotos';
import { VolverWeb } from '@/components/cms/VolverWeb';
import { Button } from '@/components/ui/Button';
import { Card, ErrorState, PageHeader, Spinner } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { formatBytes } from '@/lib/format';

function FotoCard({ medio }: { medio: MedioCms }) {
  const [alt, setAlt] = useState(medio.textoAlternativo);
  const guardar = useEditarMedioCms();
  return (
    <Card className="space-y-3 p-3">
      <Miniatura medio={medio} className="h-44" />
      <p className="truncate text-xs text-slate-500" title={medio.nombre}>{medio.nombre} · {formatBytes(medio.tamano)}</p>
      <Input
        label="¿Qué se ve en la foto?"
        placeholder="Ej.: Fachada del colegio terminado"
        maxLength={300}
        value={alt}
        onChange={(e) => setAlt(e.target.value)}
        hint="Ayuda a personas con discapacidad visual y a Google."
      />
      {alt !== medio.textoAlternativo && (
        <Button size="sm" loading={guardar.isPending} onClick={() => guardar.mutate({ id: medio.id, textoAlternativo: alt })}>Guardar descripción</Button>
      )}
    </Card>
  );
}

export default function MediosPage() {
  const medios = useMediosCms();
  return (
    <>
      <VolverWeb />
      <PageHeader title="Fotos de la web" subtitle="Sube aquí las fotos una sola vez. Después las eliges en cualquier página con «Poner una foto»." />
      <div className="mb-6">
        <SubirFotos />
      </div>
      {medios.isLoading ? (
        <Spinner />
      ) : medios.error ? (
        <ErrorState error={medios.error} onRetry={medios.refetch} />
      ) : !medios.data?.length ? (
        <p className="text-slate-500">Aún no hay fotos. Sube la primera aquí arriba.</p>
      ) : (
        <>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Tus fotos ({medios.data.length})</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {medios.data.map((m) => <FotoCard key={m.id} medio={m} />)}
          </div>
        </>
      )}
    </>
  );
}
