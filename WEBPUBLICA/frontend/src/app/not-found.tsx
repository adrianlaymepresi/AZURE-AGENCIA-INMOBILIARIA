import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="pagina-no-encontrada">
      <div className="contenedor pagina-no-encontrada__contenido">
        <h1>Contenido no disponible</h1>
        <Link className="boton boton--primario" href="/">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
