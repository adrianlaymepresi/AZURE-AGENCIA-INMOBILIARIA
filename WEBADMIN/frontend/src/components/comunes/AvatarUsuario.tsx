'use client';

import Image from 'next/image';
import { UserRound } from 'lucide-react';

interface AvatarUsuarioProps {
  url?: string | null;
  nombre: string;
  tamano?: number;
  className?: string;
}

function obtenerIniciales(nombre: string) {
  const partes = nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (partes.length === 0) {
    return 'US';
  }

  return partes.map((parte) => parte.charAt(0)).join('').toUpperCase();
}

export function AvatarUsuario({
  url,
  nombre,
  tamano = 112,
  className = '',
}: AvatarUsuarioProps) {
  const iniciales = obtenerIniciales(nombre);

  return (
    <div
      className={`avatar-usuario ${className}`.trim()}
      style={{ width: tamano, height: tamano }}
    >
      {url ? (
        <Image
          className="avatar-usuario__imagen"
          loader={({ src }) => src}
          src={url}
          alt={`Foto de perfil de ${nombre}`}
          width={tamano}
          height={tamano}
          unoptimized
        />
      ) : (
        <div
          className="avatar-usuario__placeholder"
          role="img"
          aria-label={`Foto no registrada de ${nombre}`}
        >
          <UserRound size={32} aria-hidden="true" />
          <span className="avatar-usuario__iniciales">{iniciales}</span>
        </div>
      )}
    </div>
  );
}
