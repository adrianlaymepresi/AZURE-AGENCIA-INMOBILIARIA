import Link from 'next/link';
import { FotoPerfilPublica } from '@/components/comunes/FotoPerfilPublica';
import { construirEnlaceWhatsappPropiedad } from '@/lib/utils/contacto';
import { construirRutaAsesor } from '@/lib/utils/formato';
import { formatearRolPublicoPorSexo } from '@/lib/utils/roles';
import { PropiedadPublicaDetalle } from '@/types/publico.types';

interface TarjetaAsesorResponsableProps {
  asesor: PropiedadPublicaDetalle['asesor_responsable'];
  codigoPublico: string;
  tituloPropiedad: string;
}

export function TarjetaAsesorResponsable({
  asesor,
  codigoPublico,
  tituloPropiedad,
}: TarjetaAsesorResponsableProps) {
  if (!asesor) {
    return (
      <section className="asesor-responsable">
        <div className="asesor-responsable__contenido">
          <small>Asesor responsable</small>
          <strong>Sin asesor asignado</strong>
        </div>
      </section>
    );
  }

  const enlaceWhatsapp = asesor.telefono
    ? construirEnlaceWhatsappPropiedad(
        asesor.telefono,
        asesor.nombre_completo,
        tituloPropiedad,
        codigoPublico,
      )
    : null;
  const rolVisible = formatearRolPublicoPorSexo(
    'ASESOR',
    asesor.sexo_empleado,
  );

  return (
    <section className="asesor-responsable">
      <div className="asesor-responsable__cabecera">
        <div className="asesor-responsable__contenido">
          <small>{rolVisible} responsable</small>
          <strong>{asesor.nombre_completo}</strong>
          {asesor.correo_electronico ? <p>{asesor.correo_electronico}</p> : null}
          {asesor.telefono ? <span>{asesor.telefono}</span> : null}
        </div>

        <FotoPerfilPublica
          className="foto-perfil-publica foto-perfil-publica--asesor-propiedad"
          nombreCompleto={asesor.nombre_completo}
          urlFoto={asesor.url_foto_usuario}
        />
      </div>

      <div className="asesor-responsable__acciones">
        <Link
          className="boton boton--secundario"
          href={construirRutaAsesor(asesor.nombre_usuario)}
        >
          Ver asesor
        </Link>

        {enlaceWhatsapp ? (
          <Link
            className="boton boton--primario"
            href={enlaceWhatsapp}
            rel="noreferrer"
            target="_blank"
          >
            WhatsApp
          </Link>
        ) : null}
      </div>
    </section>
  );
}
