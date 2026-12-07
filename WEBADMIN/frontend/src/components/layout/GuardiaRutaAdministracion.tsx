'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAutenticacion } from '@/src/hooks/useAutenticacion';
import { puedeAccederRuta } from '@/src/lib/auth/permisos';
import { PanelNoAutorizado } from '@/src/components/layout/PanelNoAutorizado';

export function GuardiaRutaAdministracion({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { sesion } = useAutenticacion();

  if (!puedeAccederRuta(sesion.rol, pathname)) {
    return <PanelNoAutorizado rutaIntentada={pathname} />;
  }

  return <>{children}</>;
}
