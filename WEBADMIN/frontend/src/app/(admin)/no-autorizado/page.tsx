import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { PanelNoAutorizado } from '@/src/components/layout/PanelNoAutorizado';

export default function NoAutorizadoPage({
  searchParams,
}: {
  searchParams?: { desde?: string };
}) {
  return (
    <ContenedorPagina
      titulo="No autorizado"
      descripcion="Control de acceso por rol para la WEBADMIN."
    >
      <PanelNoAutorizado rutaIntentada={searchParams?.desde} />
    </ContenedorPagina>
  );
}
