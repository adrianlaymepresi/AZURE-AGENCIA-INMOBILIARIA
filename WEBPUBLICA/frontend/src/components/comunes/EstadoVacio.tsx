interface EstadoVacioProps {
  titulo: string;
  descripcion: string;
}

export function EstadoVacio({ titulo, descripcion }: EstadoVacioProps) {
  return (
    <div className="estado-vacio">
      <h3>{titulo}</h3>
      <p>{descripcion}</p>
    </div>
  );
}
