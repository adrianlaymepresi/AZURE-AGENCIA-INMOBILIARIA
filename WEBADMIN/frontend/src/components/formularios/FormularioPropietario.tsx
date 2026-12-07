'use client';

import { FormEvent, useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { CampoTelefonoInternacional } from '@/src/components/comunes/CampoTelefonoInternacional';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { obtenerFechaActualZonaHoraria } from '@/src/lib/utils/fechas';
import {
  construirTelefonoInternacional,
  descomponerTelefonoInternacional,
  normalizarCi,
  normalizarCorreo,
  normalizarNombrePersona,
  PATRON_CORREO_ELECTRONICO,
  PATRON_NOMBRE_PERSONA,
} from '@/src/lib/utils/formularios';
import {
  ActualizarPropietarioPayload,
  CrearPropietarioPayload,
  Propietario,
} from '@/src/types/propietarios.types';

const FECHA_MINIMA_NACIMIENTO = '1900-01-01';

function obtenerFechaMaximaNacimiento() {
  return obtenerFechaActualZonaHoraria();
}

interface FormularioPropietarioProps {
  propietarioEdicion?: Propietario | null;
  alCrear: (datos: CrearPropietarioPayload) => Promise<void>;
  alActualizar: (
    idPropietario: string,
    datos: ActualizarPropietarioPayload,
  ) => Promise<void>;
  alCancelarEdicion: () => void;
}

function obtenerInicial(propietario?: Propietario | null) {
  const telefono = descomponerTelefonoInternacional(
    propietario?.telefono_propietario,
  );

  return {
    ci_propietario: propietario?.ci_propietario ?? '',
    nombres_completo_propietario:
      propietario?.nombres_completo_propietario ?? '',
    apellidos_completo_propietario:
      propietario?.apellidos_completo_propietario ?? '',
    fecha_nacimiento_propietario:
      propietario?.fecha_nacimiento_propietario ?? '',
    codigo_pais_telefono: telefono.codigoPais,
    numero_telefono_local: telefono.numeroLocal,
    correo_electronico_propietario:
      propietario?.correo_electronico_propietario ?? '',
  };
}

export function FormularioPropietario({
  propietarioEdicion,
  alCrear,
  alActualizar,
  alCancelarEdicion,
}: FormularioPropietarioProps) {
  const [formulario, setFormulario] = useState(
    obtenerInicial(propietarioEdicion),
  );
  const [enviando, setEnviando] = useState(false);
  const estaEditando = Boolean(propietarioEdicion);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);

    try {
      const datos = {
        ci_propietario: formulario.ci_propietario,
        nombres_completo_propietario: formulario.nombres_completo_propietario,
        apellidos_completo_propietario:
          formulario.apellidos_completo_propietario,
        fecha_nacimiento_propietario:
          formulario.fecha_nacimiento_propietario || undefined,
        telefono_propietario:
          construirTelefonoInternacional(
            formulario.codigo_pais_telefono,
            formulario.numero_telefono_local,
          ) || undefined,
        correo_electronico_propietario:
          formulario.correo_electronico_propietario || undefined,
      };

      if (propietarioEdicion) {
        await alActualizar(propietarioEdicion.id_propietario, datos);
        alCancelarEdicion();
      } else {
        await alCrear(datos);
        setFormulario(obtenerInicial());
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="formulario formulario-grid" onSubmit={manejarEnvio}>
      <InputTexto
        etiqueta="CI propietario"
        ayuda="Obligatorio. Solo numeros enteros, entre 6 y 10 digitos."
        name="ci_propietario"
        value={formulario.ci_propietario}
        minLength={6}
        maxLength={10}
        placeholder="12345678"
        inputMode="numeric"
        pattern="[0-9]{6,10}"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            ci_propietario: normalizarCi(evento.target.value),
          }))
        }
      />
      <InputTexto
        etiqueta="Nombres"
        ayuda="Obligatorio. Solo letras, minimo 3 caracteres. Se convierte a mayusculas."
        name="nombres_completo_propietario"
        value={formulario.nombres_completo_propietario}
        minLength={3}
        maxLength={120}
        pattern={PATRON_NOMBRE_PERSONA}
        placeholder="CARLA SOFIA"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            nombres_completo_propietario: normalizarNombrePersona(
              evento.target.value,
            ),
          }))
        }
      />
      <InputTexto
        etiqueta="Apellidos"
        ayuda="Obligatorio. Solo letras, minimo 3 caracteres. Se convierte a mayusculas."
        name="apellidos_completo_propietario"
        value={formulario.apellidos_completo_propietario}
        minLength={3}
        maxLength={120}
        pattern={PATRON_NOMBRE_PERSONA}
        placeholder="RODRIGUEZ SUAREZ"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            apellidos_completo_propietario: normalizarNombrePersona(
              evento.target.value,
            ),
          }))
        }
      />
      <InputTexto
        etiqueta="Fecha nacimiento"
        ayuda="Opcional. Debe estar entre 1900 y la fecha actual."
        name="fecha_nacimiento_propietario"
        type="date"
        value={formulario.fecha_nacimiento_propietario}
        min={FECHA_MINIMA_NACIMIENTO}
        max={obtenerFechaMaximaNacimiento()}
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            fecha_nacimiento_propietario: evento.target.value,
          }))
        }
      />
      <CampoTelefonoInternacional
        codigoPais={formulario.codigo_pais_telefono}
        numeroLocal={formulario.numero_telefono_local}
        alCambiarCodigoPais={(codigoPais) =>
          setFormulario((actual) => ({
            ...actual,
            codigo_pais_telefono: codigoPais,
          }))
        }
        alCambiarNumeroLocal={(numeroLocal) =>
          setFormulario((actual) => ({
            ...actual,
            numero_telefono_local: numeroLocal,
          }))
        }
      />
      <InputTexto
        etiqueta="Correo"
        ayuda="Opcional. Ejemplo: propietario@correo.com"
        name="correo_electronico_propietario"
        type="email"
        value={formulario.correo_electronico_propietario}
        maxLength={120}
        placeholder="propietario@correo.com"
        pattern={PATRON_CORREO_ELECTRONICO}
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            correo_electronico_propietario: normalizarCorreo(
              evento.target.value,
            ),
          }))
        }
      />
      <div className="formulario__acciones">
        <Boton
          type="submit"
          icono={estaEditando ? <Pencil size={18} /> : <Plus size={18} />}
          cargando={enviando}
        >
          {estaEditando ? 'Guardar propietario' : 'Crear propietario'}
        </Boton>
        {estaEditando ? (
          <Boton
            variante="fantasma"
            type="button"
            icono={<X size={18} />}
            onClick={alCancelarEdicion}
          >
            Cancelar
          </Boton>
        ) : null}
      </div>
    </form>
  );
}
