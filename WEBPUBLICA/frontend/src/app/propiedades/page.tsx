import Link from 'next/link';
import { EstadoVacio } from '@/components/comunes/EstadoVacio';
import { EstadoNoDisponible } from '@/components/comunes/EstadoNoDisponible';
import { cargarDatosPublicos } from '@/lib/api/cargar-datos-publicos';
import { FiltrosPropiedades } from '@/components/propiedades/FiltrosPropiedades';
import { TarjetaPropiedadPublica } from '@/components/propiedades/TarjetaPropiedadPublica';
import {
  construirQueryStringPropiedades,
  obtenerFiltrosPropiedades,
} from '@/lib/utils/filtros-propiedades';
import { obtenerPropiedadesPublicas } from '@/services/publico.service';

export const dynamic = 'force-dynamic';

interface PropiedadesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PropiedadesPage({
  searchParams,
}: PropiedadesPageProps) {
  const filtros = obtenerFiltrosPropiedades(await searchParams);
  const resultado = await cargarDatosPublicos(() =>
    obtenerPropiedadesPublicas(filtros),
  );
  const respuesta = resultado.disponible ? resultado.datos : null;
  const rutaMapa = construirQueryStringPropiedades(filtros);
  const rutaReintentar = `/propiedades${rutaMapa ? `?${rutaMapa}` : ''}`;

  return (
    <main className="pagina-propiedades">
      <section className="pagina-bloque">
        <div className="contenedor pagina-propiedades__contenido">
          <div className="bloque-encabezado bloque-encabezado--fila">
            <h1>Propiedades</h1>
            <Link
              className="boton boton--terciario"
              href={`/propiedades/mapa${rutaMapa ? `?${rutaMapa}` : ''}`}
            >
              Ver mapa
            </Link>
          </div>

          <div className="catalogo-layout">
            <FiltrosPropiedades action="/propiedades" filtros={filtros} />

            <div className="catalogo-layout__resultado">
              {respuesta ? (
                <div className="catalogo-resumen">
                  <span>{respuesta.paginacion.total} propiedad(es)</span>
                </div>
              ) : null}

              {!respuesta ? (
                <EstadoNoDisponible
                  titulo="Catálogo temporalmente no disponible"
                  hrefReintentar={rutaReintentar}
                />
              ) : respuesta.registros.length ? (
                <div className="propiedades-grid">
                  {respuesta.registros.map((propiedad) => (
                    <TarjetaPropiedadPublica
                      key={propiedad.codigo_publico_propiedad}
                      propiedad={propiedad}
                      tipoCambio={respuesta.tipo_cambio}
                    />
                  ))}
                </div>
              ) : (
                <EstadoVacio
                  descripcion="No se encontraron propiedades con esos filtros."
                  titulo="Sin resultados"
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
