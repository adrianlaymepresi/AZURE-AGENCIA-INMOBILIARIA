'use client';

import { FormEvent, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { IndicadorFortalezaContrasenia } from '@/src/components/comunes/IndicadorFortalezaContrasenia';
import { InputContrasenia } from '@/src/components/comunes/InputContrasenia';
import {
  CambiarContraseniaPayload,
  RestablecerContraseniaPayload,
} from '@/src/types/auth.types';

interface FormularioCambioContraseniaProps {
  modo: 'propia' | 'usuario';
  cargando?: boolean;
  alCancelar: () => void;
  alGuardar: (
    datos: CambiarContraseniaPayload | RestablecerContraseniaPayload,
  ) => Promise<void>;
}

export function FormularioCambioContrasenia({
  modo,
  cargando = false,
  alCancelar,
  alGuardar,
}: FormularioCambioContraseniaProps) {
  const [contraseniaActual, setContraseniaActual] = useState('');
  const [contraseniaNueva, setContraseniaNueva] = useState('');
  const [confirmarContraseniaNueva, setConfirmarContraseniaNueva] =
    useState('');

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (modo === 'propia') {
      await alGuardar({
        contrasenia_actual: contraseniaActual,
        contrasenia_nueva: contraseniaNueva,
        confirmar_contrasenia_nueva: confirmarContraseniaNueva,
      });
      return;
    }

    await alGuardar({
      contrasenia_nueva: contraseniaNueva,
      confirmar_contrasenia_nueva: confirmarContraseniaNueva,
    });
  }

  return (
    <form className="formulario-grid" onSubmit={manejarEnvio}>
      {modo === 'propia' ? (
        <InputContrasenia
          etiqueta="Contraseña actual"
          name="contrasenia_actual"
          required
          value={contraseniaActual}
          onChange={(evento) => setContraseniaActual(evento.target.value)}
          autoComplete="current-password"
          placeholder="Tu contraseña actual"
          ayuda="Obligatorio. Debe coincidir con la contraseña vigente."
        />
      ) : null}
      <InputContrasenia
        etiqueta="Nueva contraseña"
        name="contrasenia_nueva"
        required
        value={contraseniaNueva}
        onChange={(evento) => setContraseniaNueva(evento.target.value)}
        autoComplete="new-password"
        maxLength={72}
        placeholder="Nueva contraseña segura"
        ayuda="Obligatorio. Minimo 8 caracteres con mayuscula, minuscula, numero y caracter especial."
      />
      <div className="formulario__campo-completo">
        <IndicadorFortalezaContrasenia contrasenia={contraseniaNueva} />
      </div>
      <InputContrasenia
        etiqueta="Confirmar nueva contraseña"
        name="confirmar_contrasenia_nueva"
        required
        value={confirmarContraseniaNueva}
        onChange={(evento) =>
          setConfirmarContraseniaNueva(evento.target.value)
        }
        autoComplete="new-password"
        maxLength={72}
        placeholder="Repite la nueva contraseña"
        ayuda="Obligatorio. Debe coincidir exactamente con la nueva contraseña."
      />
      <div className="formulario-acciones">
        <Boton
          type="button"
          variante="fantasma"
          onClick={alCancelar}
          disabled={cargando}
        >
          Cancelar
        </Boton>
        <Boton
          type="submit"
          icono={<ShieldCheck size={18} />}
          cargando={cargando}
        >
          Guardar contraseña
        </Boton>
      </div>
    </form>
  );
}
