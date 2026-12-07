import { OrientacionVisitante } from '@/components/inicio/OrientacionVisitante';
import { Suspense } from 'react';
import {
  CargandoVistaPreviaCatalogo,
  VistaPreviaCatalogo,
} from '@/components/inicio/VistaPreviaCatalogo';
import { EstadoVacio } from '@/components/comunes/EstadoVacio';
import { EstadoNoDisponible } from '@/components/comunes/EstadoNoDisponible';
import { TarjetaAsesor } from '@/components/equipo/TarjetaAsesor';
import { TarjetaGerencial } from '@/components/equipo/TarjetaGerencial';
import { EMPRESA } from '@/lib/constants/empresa';
import { PresentacionInicio } from '@/components/inicio/PresentacionInicio';
import { obtenerInicioPublico } from '@/services/publico.service';
import { cargarDatosPublicos } from '@/lib/api/cargar-datos-publicos';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const resultado = await cargarDatosPublicos(obtenerInicioPublico);
  const inicio = resultado.disponible ? resultado.datos : null;

  return (
    <main className="pagina-inicio">
      <PresentacionInicio />
      <section className="bloque-equipo" id="equipo">
        <div className="contenedor pagina-inicio__contenido">
          <div className="bloque-equipo__encabezado">
            <span>{EMPRESA.nombre}</span>
            <h2>Nuestro equipo</h2>
          </div>

          {!inicio ? (
            <EstadoNoDisponible
              titulo="Equipo temporalmente no disponible"
              hrefReintentar="/"
            />
          ) : (
            <>
              <div className="bloque-equipo__seccion">
                <h2>Equipo gerencial</h2>
              </div>

              {inicio.gerencia.length ? (
                <div className="equipo-grid equipo-grid--gerencia">
                  {inicio.gerencia.map((miembro) => (
                    <TarjetaGerencial key={miembro.nombre_usuario} miembro={miembro} />
                  ))}
                </div>
              ) : (
                <EstadoVacio
                  descripcion="No hay gerencia publica disponible por ahora."
                  titulo="Gerencia no disponible"
                />
              )}

              <div className="bloque-equipo__seccion">
                <h2>Asesores inmobiliarios</h2>
              </div>

              {inicio.asesores.length ? (
                <div className="equipo-grid equipo-grid--asesores">
                  {inicio.asesores.map((asesor) => (
                    <TarjetaAsesor asesor={asesor} key={asesor.nombre_usuario} />
                  ))}
                </div>
              ) : (
                <EstadoVacio
                  descripcion="No hay asesores publicos visibles en este momento."
                  titulo="Asesores no disponibles"
                />
              )}
            </>
          )}
        </div>
      </section>
      <Suspense fallback={<CargandoVistaPreviaCatalogo />}>
        <VistaPreviaCatalogo />
      </Suspense>
      <OrientacionVisitante />
    </main>
  );
}
