import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EstadoNoDisponible } from '@/components/comunes/EstadoNoDisponible';
import { cargarDatosPublicos } from '@/lib/api/cargar-datos-publicos';
import { GaleriaPropiedad } from '@/components/propiedades/GaleriaPropiedad';
import { MapaUbicacionPropiedad } from '@/components/propiedades/MapaUbicacionPropiedad';
import { TarjetaAsesorResponsable } from '@/components/propiedades/TarjetaAsesorResponsable';
import {
  construirAmenidades,
  construirUbicacionPropiedad,
  formatearMontoBob,
  formatearMontoUsd,
  formatearSuperficie,
  formatearTipoOperacion,
} from '@/lib/utils/formato';
import { obtenerPropiedadPublicaPorCodigo } from '@/services/publico.service';

export const dynamic = 'force-dynamic';

interface PropiedadDetallePageProps {
  params: Promise<{
    codigoPublico: string;
  }>;
}

export default async function PropiedadDetallePage({
  params,
}: PropiedadDetallePageProps) {
  const { codigoPublico } = await params;

  const resultado = await cargarDatosPublicos(() =>
    obtenerPropiedadPublicaPorCodigo(codigoPublico),
  );

  if (!resultado.disponible) {
    if (resultado.status === 404) {
      notFound();
    }

    return (
      <main className="pagina-propiedad">
        <section className="pagina-bloque">
          <div className="contenedor pagina-propiedad__contenido">
            <Link className="link-volver" href="/propiedades">
              Volver a propiedades
            </Link>
            <div className="bloque-encabezado"><h1>Propiedad</h1></div>
            <EstadoNoDisponible
              titulo="Propiedad temporalmente no disponible"
              hrefReintentar={`/propiedades/${encodeURIComponent(codigoPublico)}`}
            />
          </div>
        </section>
      </main>
    );
  }

  const { propiedad, tipo_cambio: tipoCambio } = resultado.datos;
  const amenidades = construirAmenidades(propiedad.detallepropiedad);
  const direccionPropiedad = construirUbicacionPropiedad(propiedad);
  const precioUsdFormateado = formatearMontoUsd(
    propiedad.precio_publicado_propiedad,
  );
  const precioBobFormateado = formatearMontoBob(
    propiedad.precio_publicado_propiedad,
    tipoCambio,
  );

  return (
    <main className="pagina-propiedad">
      <section className="pagina-bloque">
        <div className="contenedor pagina-propiedad__contenido">
          <Link className="link-volver" href="/propiedades">
            Volver a propiedades
          </Link>

          <div className="propiedad-detalle">
            <div className="propiedad-detalle__principal">
              <GaleriaPropiedad
                imagenes={propiedad.galeria}
                titulo={propiedad.titulo_propiedad}
              />

              <div className="propiedad-detalle__resumen">
                <div className="propiedad-detalle__encabezado">
                  <div className="propiedad-detalle__etiquetas">
                    <span className="propiedad-detalle__codigo">
                      {propiedad.codigo_publico_propiedad}
                    </span>
                    <span className="propiedad-detalle__tipo">
                      {formatearTipoOperacion(propiedad.tipo_operacion_propiedad)}
                    </span>
                  </div>
                  <h1>{propiedad.titulo_propiedad}</h1>
                  <p>{direccionPropiedad}</p>
                </div>

                <div className="propiedad-detalle__precios">
                  <strong>{precioUsdFormateado}</strong>
                  <span>{precioBobFormateado}</span>
                </div>

                <div className="propiedad-detalle__datos">
                  <span>{propiedad.detallepropiedad?.num_dormitorios ?? 0} dorm.</span>
                  <span>{propiedad.detallepropiedad?.num_banos ?? 0} banos</span>
                  <span>{formatearSuperficie(propiedad.superficie_propiedad)}</span>
                  <span>
                    {propiedad.detallepropiedad?.capacidad_estacionamiento ?? 0}{' '}
                    parqueos
                  </span>
                </div>

                <div className="propiedad-detalle__tabla">
                  <div>
                    <span>Ambientes</span>
                    <strong>{propiedad.detallepropiedad?.num_ambientes ?? 0}</strong>
                  </div>
                  {propiedad.detallepropiedad?.superficie_construida ? (
                    <div>
                      <span>Construida</span>
                      <strong>
                        {formatearSuperficie(
                          propiedad.detallepropiedad.superficie_construida,
                        )}
                      </strong>
                    </div>
                  ) : null}
                  {propiedad.detallepropiedad?.num_pisos ? (
                    <div>
                      <span>Pisos</span>
                      <strong>{propiedad.detallepropiedad.num_pisos}</strong>
                    </div>
                  ) : null}
                  {propiedad.detallepropiedad?.antiguedad_anios !== null &&
                  propiedad.detallepropiedad?.antiguedad_anios !== undefined ? (
                    <div>
                      <span>Antiguedad</span>
                      <strong>
                        {propiedad.detallepropiedad.antiguedad_anios} anios
                      </strong>
                    </div>
                  ) : null}
                </div>

                {propiedad.descripcion_propiedad ? (
                  <div className="propiedad-detalle__bloque">
                    <h2>Descripcion</h2>
                    <p>{propiedad.descripcion_propiedad}</p>
                  </div>
                ) : null}

                {amenidades.length ? (
                  <div className="propiedad-detalle__bloque">
                    <h2>Caracteristicas</h2>
                    <div className="propiedad-detalle__amenidades">
                      {amenidades.map((amenidad) => (
                        <span key={amenidad}>{amenidad}</span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <aside className="propiedad-detalle__lateral">
              {direccionPropiedad ? (
                <MapaUbicacionPropiedad
                  direccion={direccionPropiedad}
                  latitud={propiedad.direccion?.latitud_direccion}
                  longitud={propiedad.direccion?.longitud_direccion}
                  precioBob={precioBobFormateado}
                  precioUsd={precioUsdFormateado}
                  tipoOperacion={propiedad.tipo_operacion_propiedad}
                />
              ) : null}

              <TarjetaAsesorResponsable
                asesor={propiedad.asesor_responsable}
                codigoPublico={propiedad.codigo_publico_propiedad}
                tituloPropiedad={propiedad.titulo_propiedad}
              />
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
