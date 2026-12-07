import { ErrorCampo } from '@/src/types/api.types';
import { formatearCampoError } from '@/src/lib/utils/errores';

interface MensajeValidacionProps {
  errores: ErrorCampo[];
}

export function MensajeValidacion({ errores }: MensajeValidacionProps) {
  if (errores.length === 0) {
    return null;
  }

  return (
    <div className="mensaje-validacion" role="alert">
      <strong>Revisa estos campos</strong>
      <ul>
        {errores.map((error) => (
          <li key={error.campo}>
            <span>{formatearCampoError(error.campo)}</span>
            {error.mensajes.join('. ')}
          </li>
        ))}
      </ul>
    </div>
  );
}
