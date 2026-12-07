import Link from 'next/link';
import { EstadoVacio } from '@/components/comunes/EstadoVacio';
import { EstadoNoDisponible } from '@/components/comunes/EstadoNoDisponible';
import { cargarDatosPublicos } from '@/lib/api/cargar-datos-publicos';
import { FiltrosPropiedades } from '@/components/propiedades/FiltrosPropiedades';
import { MapaPropiedadesPublicas } from '@/components/propiedades/MapaPropiedadesPublicas';
import {
  construirQueryStringPropiedades,
  obtenerFiltrosPropiedades,
} from '@/lib/utils/filtros-propiedades';
import { obtenerPropiedadesMapaPublicas } from '@/services/publico.service';

export const dynamic = 'force-dynamic';

interface PropiedadesMapaPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PropiedadesMapaPage({
  searchParams,
}: PropiedadesMapaPageProps) {
  const filtros = obtenerFiltrosPropiedades(await searchParams);
  const resultado = await cargarDatosPublicos(() =>
    obtenerPropiedadesMapaPublicas(filtros),
  );
  const respuesta = resultado.disponible ? resultado.datos : null;
  const queryString = construirQueryStringPropiedades(filtros);
  const consulta = queryString ? `?${queryString}` : '';

  return (
    <main className="pagina-propiedades">
      <section className="pagina-bloque">
        <div className="contenedor pagina-propiedades__contenido">
          <div className="bloque-encabezado bloque-encabezado--fila">
            <h1>Mapa de propiedades</h1>
            <Link className="boton boton--terciario" href={`/propiedades${consulta}`}>
              Volver al catalogo
            </Link>
          </div>

          <div className="catalogo-layout catalogo-layout--mapa">
            <FiltrosPropiedades action="/propiedades/mapa" filtros={filtros} />

            <div className="catalogo-layout__resultado catalogo-layout__resultado--mapa">
              {!respuesta ? (
                <EstadoNoDisponible
                  titulo="Mapa temporalmente no disponible"
                  hrefReintentar={`/propiedades/mapa${consulta}`}
                />
              ) : respuesta.propiedades.length ? (
                <MapaPropiedadesPublicas
                  propiedades={respuesta.propiedades}
                  tipoCambio={respuesta.tipo_cambio}
                />
              ) : (
                <EstadoVacio
                  descripcion="No hay propiedades con coordenadas para esos filtros."
                  titulo="Sin puntos en el mapa"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
