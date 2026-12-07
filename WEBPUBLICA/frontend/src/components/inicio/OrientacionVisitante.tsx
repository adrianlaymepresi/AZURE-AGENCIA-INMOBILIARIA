import Link from 'next/link';

export function OrientacionVisitante() {
  return (
    <section
      aria-labelledby="orientacion-titulo"
      className="orientacion-visitante"
    >
      <div className="contenedor">
        <div className="orientacion-visitante__encabezado">
          <span>Tu próximo paso</span>
          <h2 id="orientacion-titulo">Del catálogo a tu asesor</h2>
          <p>Conoce cómo explorar las propiedades y consultar por la que te interesa.</p>
        </div>

        <ol className="orientacion-visitante__pasos" role="list">
          <li className="orientacion-visitante__paso">
            <span aria-hidden="true" className="orientacion-visitante__numero">01</span>
            <h3>Explora el catálogo</h3>
            <p>
              Revisa las propiedades publicadas y usa los filtros para acotar tu
              búsqueda. También puedes explorar su ubicación en el mapa.
            </p>
            <div className="orientacion-visitante__acciones">
              <Link className="boton boton--primario" href="/propiedades">
                Explorar propiedades
              </Link>
              <Link className="boton boton--secundario" href="/propiedades/mapa">
                Ver mapa
              </Link>
            </div>
          </li>
          <li className="orientacion-visitante__paso">
            <span aria-hidden="true" className="orientacion-visitante__numero">02</span>
            <h3>Abre una ficha</h3>
            <p>
              Selecciona una propiedad del catálogo para consultar sus fotografías,
              precio y características disponibles.
            </p>
          </li>
          <li className="orientacion-visitante__paso">
            <span aria-hidden="true" className="orientacion-visitante__numero">03</span>
            <h3>Consulta al asesor</h3>
            <p>
              En la ficha encontrarás al asesor responsable, si está asignado.
              Abre su perfil con «Ver asesor» o usa WhatsApp cuando ese contacto
              esté disponible.
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
