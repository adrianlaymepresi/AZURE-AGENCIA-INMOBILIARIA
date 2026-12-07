import Image from 'next/image';
import Link from 'next/link';
import { EMPRESA } from '@/lib/constants/empresa';

export function PresentacionInicio() {
  return (
    <section
      aria-labelledby="presentacion-titulo"
      className="presentacion-inicio"
      id="inicio"
    >
      <div className="contenedor presentacion-inicio__contenido">
        <div className="presentacion-inicio__mensaje">
          <span className="presentacion-inicio__etiqueta">{EMPRESA.nombre}</span>
          <h1 id="presentacion-titulo">
            Encuentra un lugar para tu próxima etapa.
          </h1>
          <p>
            Explora inmuebles en venta, alquiler y anticrético. Revisa sus
            características, ubícalos en el mapa y conoce al asesor responsable.
          </p>
          <div className="presentacion-inicio__acciones">
            <Link className="boton boton--primario" href="/propiedades">
              Explorar propiedades
            </Link>
            <Link className="boton boton--secundario" href="/propiedades/mapa">
              Ver en el mapa
            </Link>
          </div>
          <a className="presentacion-inicio__equipo" href="#equipo">
            Conocer al equipo <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="presentacion-inicio__marca">
          <Image
            alt=""
            aria-hidden="true"
            height={180}
            src="/legacy-prime-responsive-logo.svg"
            width={180}
          />
          <p className="presentacion-inicio__operaciones">
            Venta · Alquiler · Anticrético
          </p>
          <p>Inmuebles, ubicaciones y asesores en un solo lugar.</p>
        </div>
      </div>
    </section>
  );
}
