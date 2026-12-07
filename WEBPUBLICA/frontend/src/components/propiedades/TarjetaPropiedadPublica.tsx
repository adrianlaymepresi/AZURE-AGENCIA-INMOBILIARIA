import Link from 'next/link';
import {
  construirRutaPropiedad,
  formatearMontoBob,
  formatearMontoUsd,
  formatearTipoOperacion,
} from '@/lib/utils/formato';
import { PropiedadPublicaResumen, TipoCambioPublico } from '@/types/publico.types';

interface TarjetaPropiedadPublicaProps {
  propiedad: PropiedadPublicaResumen;
  tipoCambio: TipoCambioPublico | null;
}

export function TarjetaPropiedadPublica({
  propiedad,
  tipoCambio,
}: TarjetaPropiedadPublicaProps) {
  const ubicacion = [propiedad.zona_direccion, propiedad.ciudad_direccion]
    .filter(Boolean)
    .join(', ');

  return (
    <article className="propiedad-card">
      <div className="propiedad-card__media">
        {propiedad.url_portada ? (
          <img
            alt={propiedad.descripcion_portada ?? propiedad.titulo_propiedad}
            className="propiedad-card__imagen"
            src={propiedad.url_portada}
          />
        ) : (
          <div className="propiedad-card__placeholder">
            {formatearTipoOperacion(propiedad.tipo_operacion_propiedad)}
          </div>
        )}

        <span className="propiedad-card__tipo">
          {formatearTipoOperacion(propiedad.tipo_operacion_propiedad)}
        </span>
        <span className="propiedad-card__codigo">
          {propiedad.codigo_publico_propiedad}
        </span>
      </div>

      <div className="propiedad-card__contenido">
        <div className="propiedad-card__encabezado">
          <strong className="propiedad-card__precio">
            {formatearMontoUsd(propiedad.precio_publicado_propiedad)}
          </strong>
          {tipoCambio ? (
            <span className="propiedad-card__precio-secundario">
              {formatearMontoBob(propiedad.precio_publicado_propiedad, tipoCambio)}
            </span>
          ) : null}
        </div>

        <h3>{propiedad.titulo_propiedad}</h3>
        {ubicacion ? <p className="propiedad-card__ubicacion">{ubicacion}</p> : null}

        <div className="propiedad-card__datos">
          <span>{propiedad.num_dormitorios ?? 0} dorm.</span>
          <span>{propiedad.num_banos ?? 0} banos</span>
          {propiedad.superficie_propiedad ? (
            <span>{propiedad.superficie_propiedad} m2</span>
          ) : null}
        </div>

        {propiedad.asesor_responsable ? (
          <div className="propiedad-card__asesor-linea">
            <strong>{propiedad.asesor_responsable.nombre_completo}</strong>
            {propiedad.asesor_responsable.telefono ? (
              <span>{propiedad.asesor_responsable.telefono}</span>
            ) : null}
          </div>
        ) : null}

        <div className="propiedad-card__pie">
          <Link
            className="boton boton--secundario propiedad-card__accion"
            href={construirRutaPropiedad(propiedad.codigo_publico_propiedad)}
          >
            Ver mas
          </Link>
        </div>
      </div>
    </article>
  );
}
