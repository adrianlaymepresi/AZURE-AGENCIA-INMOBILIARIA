'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GuardiaRutaAdministracion } from '@/src/components/layout/GuardiaRutaAdministracion';
import { Encabezado } from '@/src/components/layout/Encabezado';
import { PersistenciaSesionWeb } from '@/src/components/layout/PersistenciaSesionWeb';
import { Sidebar } from '@/src/components/layout/Sidebar';
import { AutenticacionProvider } from '@/src/context/AutenticacionContext';
import { ConfiguracionSistemaProvider } from '@/src/context/ConfiguracionSistemaContext';
import { obtenerPerfilSesion } from '@/src/services/auth.service';
import { SesionActiva } from '@/src/types/auth.types';

export function ShellAdministracion({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionActiva | null>(null);
  const [verificandoSesion, setVerificandoSesion] = useState(true);

  useEffect(() => {
    let componenteMontado = true;

    async function restaurarSesion() {
      try {
        const sesionActual = await obtenerPerfilSesion();

        if (componenteMontado) {
          setSesion(sesionActual);
        }
      } catch {
        if (componenteMontado) {
          router.replace('/login');
        }
      } finally {
        if (componenteMontado) {
          setVerificandoSesion(false);
        }
      }
    }

    void restaurarSesion();

    return () => {
      componenteMontado = false;
    };
  }, [router]);

  if (verificandoSesion || !sesion) {
    return (
      <main className="admin-cargando">
        <section className="admin-cargando__tarjeta">
          <strong>Verificando sesión</strong>
          <span>Estamos restaurando tu acceso seguro.</span>
        </section>
      </main>
    );
  }

  return (
    <AutenticacionProvider sesionInicial={sesion}>
      <PersistenciaSesionWeb />
      <ConfiguracionSistemaProvider>
        <div className="admin">
          <Sidebar />
          <div className="admin__contenido">
            <Encabezado />
            <main className="admin__main">
              <GuardiaRutaAdministracion>{children}</GuardiaRutaAdministracion>
            </main>
          </div>
        </div>
      </ConfiguracionSistemaProvider>
    </AutenticacionProvider>
  );
}
