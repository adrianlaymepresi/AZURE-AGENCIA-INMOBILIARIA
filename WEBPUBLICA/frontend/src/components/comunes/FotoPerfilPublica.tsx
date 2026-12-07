import { obtenerIniciales } from '@/lib/utils/formato';

interface FotoPerfilPublicaProps {
  nombreCompleto: string;
  urlFoto?: string | null;
  className?: string;
}

export function FotoPerfilPublica({
  nombreCompleto,
  urlFoto,
  className,
}: FotoPerfilPublicaProps) {
  if (urlFoto) {
    return (
      <div className={className}>
        <img
          alt={nombreCompleto}
          className="foto-perfil-publica__imagen"
          src={urlFoto}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={className}>
      <span className="foto-perfil-publica__iniciales">
        {obtenerIniciales(nombreCompleto)}
      </span>
    </div>
  );
}
