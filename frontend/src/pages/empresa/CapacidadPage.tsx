import { PageHeader } from '@/components/ui/Display';
import { Experiencias } from './Experiencias';
import { Rnp } from './Rnp';

/** Con qué puede postular la empresa: inscripción en el RNP y experiencia acreditada */
export default function CapacidadPage() {
  return (
    <>
      <PageHeader title="RNP y experiencia" subtitle="Con qué puede postular la empresa: categoría y vigencia por especialidad, y los servicios que la acreditan." />
      <div className="space-y-6">
        <Rnp />
        <Experiencias />
      </div>
    </>
  );
}
