'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { obtenerTipoCambioSistema } from '@/src/services/configuraciones.service';

interface ConfiguracionSistemaContextValue {
  tipoCambioUsdBob: number;
  updatedAt: string | null;
  cargando: boolean;
  refrescarTipoCambio: () => Promise<void>;
  aplicarTipoCambioLocal: (valor: number, updatedAt?: string | null) => void;
}

const TIPO_CAMBIO_DEFECTO = 7;

const ConfiguracionSistemaContext =
  createContext<ConfiguracionSistemaContextValue | null>(null);

export function ConfiguracionSistemaProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [tipoCambioUsdBob, setTipoCambioUsdBob] =
    useState<number>(TIPO_CAMBIO_DEFECTO);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const refrescarTipoCambio = useCallback(async () => {
    setCargando(true);

    try {
      const respuesta = await obtenerTipoCambioSistema();
      setTipoCambioUsdBob(respuesta.valor);
      setUpdatedAt(respuesta.updated_at);
    } catch {
      setTipoCambioUsdBob(TIPO_CAMBIO_DEFECTO);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await obtenerTipoCambioSistema();

        if (!activo) {
          return;
        }

        setTipoCambioUsdBob(respuesta.valor);
        setUpdatedAt(respuesta.updated_at);
      } catch {
        if (!activo) {
          return;
        }

        setTipoCambioUsdBob(TIPO_CAMBIO_DEFECTO);
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      activo = false;
    };
  }, []);

  const aplicarTipoCambioLocal = useCallback(
    (valor: number, updatedAtNuevo?: string | null) => {
      setTipoCambioUsdBob(valor);
      setUpdatedAt(updatedAtNuevo ?? new Date().toISOString());
    },
    [],
  );

  const value = useMemo(
    () => ({
      tipoCambioUsdBob,
      updatedAt,
      cargando,
      refrescarTipoCambio,
      aplicarTipoCambioLocal,
    }),
    [
      aplicarTipoCambioLocal,
      cargando,
      refrescarTipoCambio,
      tipoCambioUsdBob,
      updatedAt,
    ],
  );

  return (
    <ConfiguracionSistemaContext.Provider value={value}>
      {children}
    </ConfiguracionSistemaContext.Provider>
  );
}

export function useConfiguracionSistema() {
  const contexto = useContext(ConfiguracionSistemaContext);

  if (!contexto) {
    throw new Error(
      'useConfiguracionSistema debe utilizarse dentro de ConfiguracionSistemaProvider',
    );
  }

  return contexto;
}
