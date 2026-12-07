import Link from 'next/link';
import type { ReactNode } from 'react';
import { EstadoVacio } from '@/components/comunes/EstadoVacio';
import { TarjetaPropiedadPublica } from '@/components/propiedades/TarjetaPropiedadPublica';
import { obtenerFiltrosPropiedades } from '@/lib/utils/filtros-propiedades';
import { obtenerPropiedadesPublicas } from '@/services/publico.service';
import type { ListadoPropiedadesPublicas } from '@/types/publico.types';

function SeccionCatalogo({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="catalogo-inicio-titulo" className="vista-catalogo">
      <div className="contenedor vista-catalogo__contenido">
        <div className="vista-catalogo__encabezado">
          <div>
            <h2 id="catalogo-inicio-titulo">Explora propiedades</h2>
            <p>Conoce algunas opciones y visita el catálogo para encontrar más.</p>
          </div>
          <Link className="boton boton--primario" href="/propiedades">
            Ver todas las propiedades
          </Link>
        </div>
        {children}
      </div>
    </section>
  );
}

export function CargandoVistaPreviaCatalogo() {
  return (
    <SeccionCatalogo>
      <div aria-busy="true" className="estado-vacio" role="status">
        <p>Cargando propiedades...</p>
      </div>
    </SeccionCatalogo>
  );
}

export async function VistaPreviaCatalogo() {
  let respuesta: ListadoPropiedadesPublicas | null = null;

  try {
    respuesta = await obtenerPropiedadesPublicas(obtenerFiltrosPropiedades({}), 1, 3);
  } catch {
    // La vista previa puede fallar sin interrumpir las otras secciones del inicio.
  }

  return (
    <SeccionCatalogo>
      {respuesta === null ? (
        <EstadoVacio
          descripcion="No pudimos cargar las propiedades. Intenta nuevamente en unos minutos."
          titulo="Propiedades temporalmente no disponibles"
        />
      ) : respuesta.registros.length ? (
        <div className="propiedades-grid vista-catalogo__tarjetas">
          {respuesta.registros.slice(0, 3).map((propiedad) => (
            <TarjetaPropiedadPublica
              key={propiedad.codigo_publico_propiedad}
              propiedad={propiedad}
              tipoCambio={respuesta.tipo_cambio}
            />
          ))}
        </div>
      ) : (
        <EstadoVacio
          descripcion="Todavía no hay propiedades publicadas. Puedes volver a consultar el catálogo más adelante."
          titulo="Sin propiedades publicadas"
        />
      )}
    </SeccionCatalogo>
  );
}
