interface EstadoNoDisponibleProps {
  titulo: string;
  hrefReintentar: string;
}

export function EstadoNoDisponible({
  titulo,
  hrefReintentar,
}: EstadoNoDisponibleProps) {
  return (
    <div className="estado-vacio estado-no-disponible" role="status">
      <h2>{titulo}</h2>
      <p>
        No pudimos cargar esta información. Puedes seguir navegando e intentar
        nuevamente en unos minutos.
      </p>
      <a className="boton boton--secundario" href={hrefReintentar}>
        Reintentar
      </a>
    </div>
  );
}
