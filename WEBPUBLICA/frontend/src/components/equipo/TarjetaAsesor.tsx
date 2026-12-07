import Link from 'next/link';
import { FotoPerfilPublica } from '@/components/comunes/FotoPerfilPublica';
import { construirRutaAsesor } from '@/lib/utils/formato';
import { formatearRolPublicoPorSexo } from '@/lib/utils/roles';
import { MiembroEquipoPublicoResumen } from '@/types/publico.types';

interface TarjetaAsesorProps {
  asesor: MiembroEquipoPublicoResumen;
}

export function TarjetaAsesor({ asesor }: TarjetaAsesorProps) {
  return (
    <article className="persona-card persona-card--asesor">
      <div className="persona-card__cuerpo">
        <div className="persona-card__contenido">
          <span className="persona-card__rol">
            {formatearRolPublicoPorSexo(asesor.rol, asesor.sexo_empleado, {
              inmobiliario: true,
            })}
          </span>
          <h3>{asesor.nombre_completo}</h3>
          {asesor.ciudad_referencia ? <p>{asesor.ciudad_referencia}</p> : null}
          <small>{asesor.total_propiedades_publicas} propiedad(es)</small>
        </div>

        <FotoPerfilPublica
          className="foto-perfil-publica foto-perfil-publica--tarjeta"
          nombreCompleto={asesor.nombre_completo}
          urlFoto={asesor.url_foto_usuario}
        />
      </div>

      <Link
        className="boton boton--secundario persona-card__accion"
        href={construirRutaAsesor(asesor.nombre_usuario)}
      >
        Ver mas
      </Link>
    </article>
  );
}
