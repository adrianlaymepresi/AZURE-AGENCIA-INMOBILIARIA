import { LockKeyhole } from 'lucide-react';

interface PanelNoAutorizadoProps {
  rutaIntentada?: string;
}

export function PanelNoAutorizado({
  rutaIntentada,
}: PanelNoAutorizadoProps) {
  return (
    <section className="modulo-pendiente panel-no-autorizado">
      <div className="panel-no-autorizado__icono">
        <LockKeyhole size={24} aria-hidden="true" />
      </div>
      <div>
        <span className="panel-informativo__eyebrow">No autorizado</span>
        <h3>No tienes acceso a este apartado</h3>
        <p>
          Tu rol no cuenta con permisos para ingresar a esta seccion. Si
          necesitas acceso, solicita la revision con un usuario administrador.
        </p>
        {rutaIntentada ? (
          <p className="panel-no-autorizado__ruta">
            Ruta solicitada: <strong>{rutaIntentada}</strong>
          </p>
        ) : null}
      </div>
    </section>
  );
}
