import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Award, Building2, Download, FileSpreadsheet, FileStack, FolderOpen, Inbox, KeyRound, Landmark, Layers, Lightbulb, MessageSquareWarning, Target, Wallet } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/Display';
import { useAuth } from '@/context/AuthContext';

interface Guia {
  icono: ReactNode;
  titulo: string;
  /** Solo la ven las jefaturas */
  admin: boolean;
  editor?: boolean;
  pasos: ReactNode[];
  consejo?: ReactNode;
}

const enlace = 'font-medium text-brand-700 hover:underline';

const guias: Guia[] = [
  {
    icono: <Download className="size-5" />,
    titulo: 'Instalar la intranet como app',
    admin: false,
    pasos: [
      <>En la computadora (Chrome o Edge) o en un celular Android, abre el menú de la izquierda y pulsa <b>Instalar la app</b>. Confirma con <b>Instalar</b>.</>,
      <>En iPhone o iPad, ábrela en <b>Safari</b>, toca <b>Compartir</b> y elige <b>Agregar a inicio</b>.</>,
      <>Aparecerá el ícono de INGELOP en el escritorio o la pantalla de inicio. Se abre en su propia ventana y se actualiza sola.</>,
    ],
    consejo: <>Es la misma intranet: tus datos y permisos son los mismos. Necesita internet para ver la información.</>,
  },
  {
    icono: <Layers className="size-5" />,
    titulo: 'Cambiar la página web',
    admin: false,
    editor: true,
    pasos: [
      <>Abre <Link to="/cms" className={enlace}>Mi página web</Link> y pulsa la página que quieres cambiar (Inicio, Nosotros, Servicios…).</>,
      <>Cada página está hecha de <b>bloques</b>, uno debajo del otro. Pulsa un bloque para abrirlo y cambia su título, su texto o su foto.</>,
      <>Pulsa <b>Guardar cambios</b>. A la derecha verás cómo queda la página de verdad; todavía nadie más la ve.</>,
      <>Cuando esté lista, la jefatura pulsa <b>Publicar en la web</b> y todos los visitantes la ven.</>,
      <>¿Te equivocaste? En <b>Versiones anteriores</b> puedes recuperar cualquier versión guardada.</>,
    ],
    consejo: <>Las fotos se suben una vez en <Link to="/biblioteca" className={enlace}>Fotos</Link> y luego se eligen con «Poner una foto». Los servicios, proyectos realizados y datos de contacto se cambian desde sus tarjetas en Mi página web.</>,
  },
  {
    icono: <Target className="size-5" />,
    titulo: 'Seguir una convocatoria hasta cotizarla',
    admin: true,
    pasos: [
      <>En <Link to="/oportunidades" className={enlace}>Oportunidades</Link>, pulsa <b>Nueva oportunidad</b> y copia de las bases el objeto, la especialidad, la categoría y las fechas.</>,
      <>Al abrirla verás si tu RNP alcanza para postular. La campana avisa antes de las consultas y de la presentación.</>,
      <>Si vas a postular, pulsa <b>Cotizar</b>: la cotización se crea con esos datos. Si no, pulsa <b>Descartar</b> y escribe el motivo.</>,
    ],
    consejo: <>También sirve para los pedidos que llegan por teléfono: elige «Contacto directo».</>,
  },
  {
    icono: <Building2 className="size-5" />,
    titulo: 'Crear un proyecto',
    admin: true,
    pasos: [
      <>Si el cliente es nuevo, regístralo primero en <Link to="/clientes" className={enlace}>Clientes</Link>.</>,
      <>En <Link to="/proyectos" className={enlace}>Proyectos</Link>, pulsa <b>Nuevo proyecto</b> y completa el cliente, el tipo de servicio, las fechas y el monto del contrato.</>,
      <>Entra al proyecto y, en <b>Ajustes</b>, da acceso a los arquitectos e ingenieros que trabajarán en él.</>,
      <>En <b>Resumen</b> verás siempre <b>¿Qué falta?</b>: lo pendiente del proyecto, con un botón para ir a cada cosa.</>,
    ],
    consejo: <>Los pagos y horas del personal se gestionan fuera de la intranet.</>,
  },
  {
    icono: <MessageSquareWarning className="size-5" />,
    titulo: 'Observaciones de la entidad, cartas y plazos',
    admin: false,
    pasos: [
      <>En el proyecto, abre <b>Contrato</b>. En <b>Observaciones de la entidad</b>, la jefatura registra cada observación con su oficio, el plazo y el responsable.</>,
      <>El responsable la marca <b>En proceso</b> y redacta la respuesta. La campana avisa unos días antes de que venza (la jefatura elige cuántos en Ajustes).</>,
      <>En <b>Correspondencia</b> se guardan las cartas enviadas y los oficios recibidos, con su PDF. Al presentar la respuesta, la jefatura marca la observación como <b>Levantada</b> y elige la carta.</>,
      <>En <b>Plazo</b> se registran las ampliaciones. Al aprobar una, la fecha de término del proyecto se corre los días aprobados.</>,
    ],
    consejo: <>La jefatura tiene además una calculadora de penalidad por mora en <b>Plazo y penalidades</b>.</>,
  },
  {
    icono: <Landmark className="size-5" />,
    titulo: 'Registrar cobros y cartas fianza',
    admin: true,
    pasos: [
      <>Entra al proyecto, abre <b>Cobros y gastos</b> y luego <b>Cobros y cartas fianza</b>.</>,
      <>Pulsa <b>Cobro</b> por cada pago pactado en el contrato (ej. «Primer entregable – 30 %»), con su monto y la fecha en que esperas facturar.</>,
      <>Al emitir la factura, pulsa <b>Facturar</b> y escribe el número de comprobante. La detracción y la parte del adelanto que se descuenta ya vienen calculadas.</>,
      <>Cuando llegue el dinero, cámbialo a <b>Cobrado</b> con la fecha de pago y, si la entidad descontó alguna, la penalidad.</>,
      <>Registra la carta fianza con su banco y vencimiento. Antes de que venza, pulsa <b>Renovar</b> y anota la carta nueva.</>,
    ],
    consejo: <>En <Link to="/cobros" className={enlace}>Cobros</Link> ves todo lo pendiente de cobrar, y en <Link to="/vencimientos" className={enlace}>Vencimientos</Link>, las cartas fianza y los demás plazos por fecha. La campana avisa unos días antes (se elige en Ajustes).</>,
  },
  {
    icono: <Award className="size-5" />,
    titulo: 'Tener al día el RNP, la experiencia y los documentos',
    admin: true,
    pasos: [
      <>En <Link to="/empresa/capacidad" className={enlace}>RNP y experiencia</Link>, pulsa el lápiz de cada especialidad y escribe la categoría y hasta cuándo está vigente.</>,
      <>Al terminar un proyecto aparece ahí mismo como «sin registrar». Pulsa <b>Registrar</b>, revisa los datos y adjunta la conformidad.</>,
      <>En <Link to="/empresa/documentos" className={enlace}>Documentos de la empresa</Link> sube los que siempre te piden, con su fecha de vencimiento. Para renovar uno, edítalo y sube el archivo nuevo.</>,
      <>Si las bases de un procedimiento exigen una categoría, indícala en <b>Datos</b> de la cotización. Si el RNP no alcanza, al enviarla te pedirá un motivo.</>,
    ],
    consejo: <>La campana y <Link to="/vencimientos?tipo=empresa" className={enlace}>Vencimientos</Link> avisan antes de que algo venza.</>,
  },
  {
    icono: <Wallet className="size-5" />,
    titulo: 'Saber si un proyecto gana o pierde plata',
    admin: true,
    pasos: [
      <>Si el proyecto viene de una cotización, su costo previsto ya está puesto: son los honorarios que cotizaste.</>,
      <>Si no, entra a <b>Cobros y gastos</b> → <b>Gastos</b> y pulsa <b>Definir costo previsto</b>.</>,
      <>Registra cada gasto del proyecto, también lo que pagas a especialistas.</>,
      <>En <Link to="/" className={enlace}>Inicio</Link>, <b>Margen por proyecto</b> muestra primero los que más se acercan a su límite.</>,
    ],
    consejo: <>El ámbar y el rojo aparecen con los porcentajes de <Link to="/ajustes" className={enlace}>Ajustes</Link>. Los gastos de la oficina no se reparten entre proyectos.</>,
  },
  {
    icono: <FileSpreadsheet className="size-5" />,
    titulo: 'Importar gastos desde un Excel',
    admin: true,
    pasos: [
      <>Los gastos de una obra se importan desde el proyecto (<b>Cobros y gastos</b> → <b>Gastos</b>). Los de la oficina, o un Excel que mezcla obras y oficina, desde <Link to="/gastos-empresa" className={enlace}>Gastos de la empresa</Link>.</>,
      <>Pulsa <b>Importar desde Excel</b> y elige el archivo (.xlsx o .csv). El sistema detecta solo la fila de títulos; si no acierta, haz clic en la fila correcta.</>,
      <>Indica qué columna es la fecha, la descripción y el monto (y, si las tienes, la categoría y la obra). La próxima vez lo recordará.</>,
      <>Revisa: las filas con error dicen por qué, los totales y filas vacías se ignoran, y los posibles duplicados vienen desmarcados. Pulsa <b>Importar</b>.</>,
      <>Si algo salió mal, en <b>Importaciones desde Excel</b> pulsa <b>Deshacer</b>: se borran los gastos de esa importación.</>,
    ],
    consejo: <>¿No tienes un formato? Usa <b>Descargar plantilla de Excel</b> dentro del asistente: trae las columnas y la lista de categorías.</>,
  },
  {
    icono: <KeyRound className="size-5" />,
    titulo: 'Dar acceso a un arquitecto o ingeniero',
    admin: true,
    pasos: [
      <>En <Link to="/usuarios" className={enlace}>Usuarios</Link>, pulsa <b>Nuevo usuario</b>.</>,
      <>Escribe su nombre, correo y una contraseña inicial, y elige el rol <b>Arquitecto o ingeniero</b>.</>,
      <>Entra al proyecto, abre <b>Configuración</b> y en <b>Usuarios con acceso</b> agrégalo. Solo verá los proyectos donde lo agregues.</>,
      <>Envíale su correo y su contraseña para que inicie sesión, y pídele que la cambie en <b>Mi cuenta</b>.</>,
    ],
    consejo: <>Si alguien deja la empresa, desactiva su acceso: no se borra nada de lo que subió.</>,
  },
  {
    icono: <FolderOpen className="size-5" />,
    titulo: 'Etapas del proyecto y sus documentos',
    admin: false,
    pasos: [
      <>En el proyecto, abre <b>Expediente</b> y luego <b>Etapas y documentos</b>. La jefatura pulsa <b>Iniciar primera etapa</b> (preinversión, expediente técnico, supervisión o liquidación).</>,
      <>Dentro de la etapa, pulsa <b>Subir documento</b>, elige la categoría (memoria, planos, metrados, presupuesto, cronograma o informe) y el archivo.</>,
      <>Cuando la etapa esté lista, el responsable pulsa <b>Enviar a revisión</b>.</>,
      <>La jefatura la <b>aprueba</b> o la <b>observa</b> con un comentario. Si está observada, corrige y pulsa <b>Reenviar a revisión</b>.</>,
      <>Con la etapa aprobada, la jefatura puede iniciar la siguiente. Una etapa aprobada ya no admite documentos nuevos.</>,
    ],
    consejo: <>Cada arquitecto o ingeniero ve solo los documentos que él subió; su historial está en <Link to="/mis-documentos" className={enlace}>Mis documentos</Link>. La jefatura ve todos en <b>Expedientes</b>.</>,
  },
  {
    icono: <FileStack className="size-5" />,
    titulo: 'Subir, aprobar u observar un plano',
    admin: false,
    pasos: [
      <>En el proyecto, abre <b>Expediente</b> y luego <b>Planos</b>. Pulsa <b>Nuevo plano</b>: código de lámina (ej. A-01), título, especialidad y el archivo.</>,
      <>Al subir el archivo, el plano queda <b>En revisión</b> y aparece en el <b>Inicio</b> de las jefaturas.</>,
      <>La jefatura pulsa <b>Aprobar</b>, o <b>Observar</b> y escribe qué hay que corregir.</>,
      <>Para corregir un plano observado, usa <b>Subir nueva revisión</b>: queda guardado como Rev. B, C… y vuelve a revisión. Las versiones anteriores no se pierden.</>,
    ],
  },
  {
    icono: <Layers className="size-5" />,
    titulo: 'Publicar o editar un servicio en la página web',
    admin: true,
    pasos: [
      <>En <Link to="/cms" className={enlace}>Mi página web</Link>, abre <Link to="/servicios" className={enlace}>Lista de servicios</Link>. La lista aparece en la web en ese mismo orden; cámbialo con las flechas.</>,
      <>Pulsa el lápiz para editar el nombre, la descripción o lo que incluye el servicio (un punto por línea).</>,
      <>Si eliges una foto (JPG, PNG o WEBP), la web la muestra en lugar del ícono.</>,
      <>Para quitar un servicio de la web, pulsa el ojo tachado (<b>Ocultar</b>). Puedes volver a mostrarlo cuando quieras.</>,
    ],
    consejo: <>Los cambios se ven en la web al recargar la página.</>,
  },
  {
    icono: <Inbox className="size-5" />,
    titulo: 'Leer y responder los mensajes de la web',
    admin: true,
    pasos: [
      <>En el menú, <Link to="/mensajes" className={enlace}>Mensajes</Link> muestra cuántos mensajes hay sin leer. Si el correo está configurado, cada mensaje nuevo también llega a la bandeja de la empresa.</>,
      <>Haz clic en un mensaje para ver el detalle: queda marcado como leído.</>,
      <>Pulsa <b>Responder por correo</b> para escribirle a la persona desde tu correo, y luego <b>Marcar como respondido</b>.</>,
      <>Anota en la <b>Nota interna</b> lo que se hizo (ej. «se envió la cotización»). Solo la ve la jefatura.</>,
      <>Cuando ya no necesites verlo en la bandeja, pulsa <b>Archivar</b>. Lo encuentras luego en la pestaña <b>Archivados</b>.</>,
    ],
    consejo: <>Usa <b>Eliminar</b> solo para el spam: archivar conserva el mensaje.</>,
  },
  {
    icono: <KeyRound className="size-5" />,
    titulo: 'Cambiar o recuperar tu contraseña',
    admin: false,
    pasos: [
      <>Haz clic en tu nombre, abajo en el menú, para abrir <Link to="/mi-cuenta" className={enlace}>Mi cuenta</Link>.</>,
      <>Escribe tu contraseña actual y la nueva dos veces. Al guardar, se cierran tus sesiones abiertas en otros equipos.</>,
      <>Si la olvidaste, en la pantalla de inicio pulsa <b>¿Olvidaste tu contraseña?</b>: te llegará un enlace al correo que vence en 30 minutos.</>,
    ],
    consejo: <>Si no te llega el correo, revisa la carpeta de spam o pide a la jefatura que te asigne una contraseña nueva.</>,
  },
];

export default function AyudaPage() {
  const { esAdmin, puedeEditarWeb } = useAuth();
  const visibles = guias.filter((g) => (!g.admin || esAdmin) && (!g.editor || puedeEditarWeb));

  return (
    <>
      <PageHeader title="Ayuda" subtitle="Guías cortas para las tareas más comunes de la intranet." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {visibles.map((g) => (
          <Card key={g.titulo} className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">{g.icono}</span>
              {g.titulo}
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 marker:font-semibold marker:text-slate-500">
              {g.pasos.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ol>
            {g.consejo && (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-600" />
                <span>{g.consejo}</span>
              </p>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
