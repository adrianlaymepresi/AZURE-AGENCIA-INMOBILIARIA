'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { EMPRESA } from '@/lib/constants/empresa';

export function EncabezadoPublico() {
  const pathname = usePathname();
  const [menuAbierto, setMenuAbierto] = useState(false);

  function esRutaActiva(href: string) {
    if (href === '/') {
      return pathname === '/';
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="header-publico">
      <div className="contenedor header-publico__barra">
        <Link
          className="header-publico__marca"
          href="/"
          onClick={() => setMenuAbierto(false)}
        >
          <span className="header-publico__marca-texto">
            <span className="header-publico__marca-etiqueta">{EMPRESA.etiqueta}</span>
            <strong>{EMPRESA.nombre}</strong>
          </span>
          <Image
            alt="Logo compacto de Legacy Prime"
            className="header-publico__marca-logo"
            height={56}
            priority
            src="/legacy-prime-responsive-logo.svg"
            width={56}
          />
        </Link>

        <nav
          className={`header-publico__nav ${menuAbierto ? 'header-publico__nav--abierto' : ''}`}
        >
          {EMPRESA.navegacion.map((enlace) => (
            <Link
              className={`header-publico__enlace ${esRutaActiva(enlace.href) ? 'header-publico__enlace--activo' : ''}`}
              href={enlace.href}
              key={enlace.href}
              onClick={() => setMenuAbierto(false)}
            >
              {enlace.etiqueta}
            </Link>
          ))}
        </nav>

        <Link className="boton boton--primario header-publico__cta" href="/propiedades">
          Propiedades
        </Link>

        <button
          aria-expanded={menuAbierto}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          className="header-publico__menu"
          onClick={() => setMenuAbierto((actual) => !actual)}
          type="button"
        >
          <span className="header-publico__menu-icono" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="header-publico__menu-texto">Menú</span>
        </button>
      </div>
    </header>
  );
}
