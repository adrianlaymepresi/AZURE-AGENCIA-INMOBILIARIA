'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { ModalCierreSesion } from '@/src/components/layout/ModalCierreSesion';
import { useAutenticacion } from '@/src/hooks/useAutenticacion';
import { useCierreSesionConfirmado } from '@/src/hooks/useCierreSesionConfirmado';
import { puedeAccederRuta } from '@/src/lib/auth/permisos';
import { rutasAdministracion } from '@/src/lib/constants/rutas';

export function Sidebar() {
  const pathname = usePathname();
  const { sesion } = useAutenticacion();
  const {
    modalCierreSesionAbierto,
    cerrandoSesion,
    solicitarCierreSesion,
    cancelarCierreSesion,
    confirmarCierreSesion,
  } = useCierreSesionConfirmado();

  return (
    <>
      <input
        className="sidebar-control"
        id="sidebar-control"
        type="checkbox"
        defaultChecked
        aria-label="Mostrar u ocultar menu"
      />
      <label className="sidebar-boton-movil" htmlFor="sidebar-control">
        <Menu size={20} aria-hidden="true" />
      </label>
      <aside className="sidebar">
        <div className="sidebar__cabecera">
          <div className="marca">
            <span className="marca__simbolo">SI</span>
            <div>
              <strong>Sistema Inmobiliario</strong>
              <span>WEBADMIN</span>
            </div>
          </div>
          <label className="sidebar__cerrar" htmlFor="sidebar-control">
            <X size={18} aria-hidden="true" />
          </label>
        </div>

        <nav className="sidebar__nav" aria-label="Menu principal">
          {rutasAdministracion
            .filter((ruta) => puedeAccederRuta(sesion.rol, ruta.href))
            .map((ruta) => {
            const Icono = ruta.icono;
            const estaActivo =
              pathname === ruta.href || pathname.startsWith(`${ruta.href}/`);

            return (
              <Link
                className={`sidebar__enlace ${
                  estaActivo ? 'sidebar__enlace--activo' : ''
                }`}
                href={ruta.href}
                key={ruta.href}
              >
                <Icono size={18} aria-hidden="true" />
                <span>{ruta.etiqueta}</span>
              </Link>
            );
            })}
        </nav>

        <button
          className="sidebar__salir"
          disabled={cerrandoSesion}
          onClick={solicitarCierreSesion}
          type="button"
        >
          <LogOut size={18} aria-hidden="true" />
          <span>{cerrandoSesion ? 'CERRANDO...' : 'CERRAR SESIÓN'}</span>
        </button>
      </aside>
      <label className="sidebar-fondo" htmlFor="sidebar-control" />
      <ModalCierreSesion
        abierto={modalCierreSesionAbierto}
        cargando={cerrandoSesion}
        alCancelar={cancelarCierreSesion}
        alConfirmar={() => void confirmarCierreSesion()}
      />
    </>
  );
}
