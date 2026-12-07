'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { cerrarSesion } from '@/src/services/auth.service';

export function useCierreSesionConfirmado() {
  const router = useRouter();
  const [modalCierreSesionAbierto, setModalCierreSesionAbierto] =
    useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);

  function solicitarCierreSesion() {
    setModalCierreSesionAbierto(true);
  }

  function cancelarCierreSesion() {
    if (cerrandoSesion) {
      return;
    }

    setModalCierreSesionAbierto(false);
  }

  async function confirmarCierreSesion() {
    setCerrandoSesion(true);

    try {
      await cerrarSesion();
    } finally {
      setModalCierreSesionAbierto(false);
      router.replace('/login');
      router.refresh();
      setCerrandoSesion(false);
    }
  }

  return {
    modalCierreSesionAbierto,
    cerrandoSesion,
    solicitarCierreSesion,
    cancelarCierreSesion,
    confirmarCierreSesion,
  };
}
