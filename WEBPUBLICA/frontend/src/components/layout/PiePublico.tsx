import Link from 'next/link';
import { EMPRESA } from '@/lib/constants/empresa';

export function PiePublico() {
  return (
    <footer className="footer-publico">
      <div className="contenedor footer-publico__contenido">
        <span className="footer-publico__marca">{EMPRESA.nombre}</span>
        <nav aria-label="Navegación del pie de página">
          <ul className="footer-publico__enlaces" role="list">
            {EMPRESA.navegacion.map((enlace) => (
              <li key={enlace.href}>
                <Link className="footer-publico__enlace" href={enlace.href}>
                  {enlace.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
