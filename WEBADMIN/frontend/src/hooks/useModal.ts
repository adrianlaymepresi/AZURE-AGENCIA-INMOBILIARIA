'use client';

import { useCallback, useState } from 'react';

export function useModal(estadoInicial = false) {
  const [estaAbierto, setEstaAbierto] = useState(estadoInicial);

  const abrir = useCallback(() => setEstaAbierto(true), []);
  const cerrar = useCallback(() => setEstaAbierto(false), []);
  const alternar = useCallback(() => setEstaAbierto((estado) => !estado), []);

  return {
    estaAbierto,
    abrir,
    cerrar,
    alternar,
  };
}
