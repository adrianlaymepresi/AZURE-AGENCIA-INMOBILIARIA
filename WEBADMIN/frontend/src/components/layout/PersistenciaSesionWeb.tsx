'use client';

import { useEffect } from 'react';
import { useAutenticacion } from '@/src/hooks/useAutenticacion';
import { obtenerPerfilSesion } from '@/src/services/auth.service';

export function PersistenciaSesionWeb() {
  const { actualizarSesion } = useAutenticacion();

  useEffect(() => {
    let estaMontado = true;

    async function restaurarSesionCliente() {
      try {
        const sesionActualizada = await obtenerPerfilSesion();

        if (estaMontado) {
          actualizarSesion(sesionActualizada);
        }
      } catch {
        return;
      }
    }

    void restaurarSesionCliente();

    return () => {
      estaMontado = false;
    };
  }, [actualizarSesion]);

  return null;
}
