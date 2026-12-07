'use client';

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SesionActiva } from '@/src/types/auth.types';

interface AutenticacionContextValue {
  sesion: SesionActiva;
  actualizarSesion: (sesion: SesionActiva) => void;
}

const AutenticacionContext =
  createContext<AutenticacionContextValue | null>(null);

export function AutenticacionProvider({
  children,
  sesionInicial,
}: {
  children: ReactNode;
  sesionInicial: SesionActiva;
}) {
  const [sesion, setSesion] = useState<SesionActiva>(sesionInicial);

  const value = useMemo(
    () => ({
      sesion,
      actualizarSesion: setSesion,
    }),
    [sesion],
  );

  return (
    <AutenticacionContext.Provider value={value}>
      {children}
    </AutenticacionContext.Provider>
  );
}

export function useAutenticacion() {
  const contexto = useContext(AutenticacionContext);

  if (!contexto) {
    throw new Error(
      'useAutenticacion debe utilizarse dentro de AutenticacionProvider',
    );
  }

  return contexto;
}
