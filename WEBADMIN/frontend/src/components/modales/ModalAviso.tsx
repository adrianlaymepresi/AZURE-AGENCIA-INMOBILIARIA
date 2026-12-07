'use client';

import { AlertTriangle } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';

interface ModalAvisoProps {
  abierto: boolean;
  titulo: string;
  mensaje: string;
  alCerrar: () => void;
}

export function ModalAviso({
  abierto,
  titulo,
  mensaje,
  alCerrar,
}: ModalAvisoProps) {
  if (!abierto) {
    return null;
  }

  return (
    <div className="modal-fondo" role="presentation">
      <section className="modal-confirmacion modal-aviso" role="dialog" aria-modal="true">
        <div className="modal-confirmacion__icono">
          <AlertTriangle size={22} aria-hidden="true" />
        </div>
        <div>
          <h3>{titulo}</h3>
          <p>{mensaje}</p>
        </div>
        <div className="modal-confirmacion__acciones">
          <Boton type="button" onClick={alCerrar}>
            Entendido
          </Boton>
        </div>
      </section>
    </div>
  );
}
