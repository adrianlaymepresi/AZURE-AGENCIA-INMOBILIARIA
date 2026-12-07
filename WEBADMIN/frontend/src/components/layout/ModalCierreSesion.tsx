'use client';

import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';

interface ModalCierreSesionProps {
  abierto: boolean;
  cargando: boolean;
  alCancelar: () => void;
  alConfirmar: () => void;
}

export function ModalCierreSesion({
  abierto,
  cargando,
  alCancelar,
  alConfirmar,
}: ModalCierreSesionProps) {
  return (
    <ModalConfirmacion
      abierto={abierto}
      titulo="Cerrar sesión"
      mensaje="¿Seguro que deseas cerrar sesión? Tendrás que volver a iniciar sesión para continuar usando el sistema."
      textoCancelar="Cancelar"
      textoConfirmar="Continuar"
      variante="peligro"
      cargando={cargando}
      alCancelar={alCancelar}
      alConfirmar={alConfirmar}
    />
  );
}
