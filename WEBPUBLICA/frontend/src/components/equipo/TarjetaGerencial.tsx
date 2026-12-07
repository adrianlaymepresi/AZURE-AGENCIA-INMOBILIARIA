import Link from 'next/link';
import { FotoPerfilPublica } from '@/components/comunes/FotoPerfilPublica';
import { construirEnlaceWhatsappGenerico } from '@/lib/utils/contacto';
import { formatearRolPublicoPorSexo } from '@/lib/utils/roles';
import { MiembroEquipoPublicoResumen } from '@/types/publico.types';

interface TarjetaGerencialProps {
  miembro: MiembroEquipoPublicoResumen;
}

export function TarjetaGerencial({ miembro }: TarjetaGerencialProps) {
  const etiqueta = formatearRolPublicoPorSexo(
    miembro.rol,
    miembro.sexo_empleado,
  );
  const enlaceWhatsapp = miembro.telefono
    ? construirEnlaceWhatsappGenerico(miembro.telefono, miembro.nombre_completo)
    : null;

  return (
    <article className="persona-card persona-card--gerencia">
      <div className="persona-card__cuerpo">
        <div className="persona-card__contenido">
          <span className="persona-card__rol">{etiqueta}</span>
          <h3>{miembro.nombre_completo}</h3>
          {miembro.correo_electronico ? <p>{miembro.correo_electronico}</p> : null}
          {miembro.telefono ? <small>{miembro.telefono}</small> : null}
        </div>

        <FotoPerfilPublica
          className="foto-perfil-publica foto-perfil-publica--tarjeta"
          nombreCompleto={miembro.nombre_completo}
          urlFoto={miembro.url_foto_usuario}
        />
      </div>

      {enlaceWhatsapp ? (
        <Link
          className="boton boton--primario persona-card__accion"
          href={enlaceWhatsapp}
          rel="noreferrer"
          target="_blank"
        >
          WhatsApp
        </Link>
      ) : null}
    </article>
  );
}
