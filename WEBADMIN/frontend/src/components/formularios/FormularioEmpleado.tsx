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
  ActualizarEmpleadoPayload,
  CrearEmpleadoPayload,
  Empleado,
} from '@/src/types/empleados.types';

const FECHA_MINIMA_NACIMIENTO = '1900-01-01';

function obtenerFechaMaximaNacimiento() {
  return obtenerFechaActualZonaHoraria();
}

interface FormularioEmpleadoProps {
  empleadoEdicion?: Empleado | null;
  alCrear: (datos: CrearEmpleadoPayload) => Promise<void>;
  alActualizar: (
    idEmpleado: string,
    datos: ActualizarEmpleadoPayload,
  ) => Promise<void>;
  alCancelarEdicion: () => void;
}

function obtenerInicial(empleado?: Empleado | null) {
  const telefono = descomponerTelefonoInternacional(
    empleado?.telefono_empleado,
  );

  return {
    ci_empleado: empleado?.ci_empleado ?? '',
    nombres_completo_empleado: empleado?.nombres_completo_empleado ?? '',
    apellidos_completo_empleado: empleado?.apellidos_completo_empleado ?? '',
    correo_electronico_empleado: empleado?.correo_electronico_empleado ?? '',
    fecha_nacimiento_empleado: empleado?.fecha_nacimiento_empleado ?? '',
    sexo_empleado: empleado?.sexo_empleado ?? '0',
    codigo_pais_telefono: telefono.codigoPais,
    numero_telefono_local: telefono.numeroLocal,
  };
}

export function FormularioEmpleado({
  empleadoEdicion,
  alCrear,
  alActualizar,
  alCancelarEdicion,
}: FormularioEmpleadoProps) {
  const [formulario, setFormulario] = useState(obtenerInicial(empleadoEdicion));
  const [enviando, setEnviando] = useState(false);
  const estaEditando = Boolean(empleadoEdicion);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);

    try {
      const datos = {
        ci_empleado: formulario.ci_empleado,
        nombres_completo_empleado: formulario.nombres_completo_empleado,
        apellidos_completo_empleado: formulario.apellidos_completo_empleado,
        correo_electronico_empleado: formulario.correo_electronico_empleado,
        sexo_empleado: formulario.sexo_empleado as '0' | '1',
        fecha_nacimiento_empleado:
          formulario.fecha_nacimiento_empleado || undefined,
        telefono_empleado:
          construirTelefonoInternacional(
            formulario.codigo_pais_telefono,
            formulario.numero_telefono_local,
          ) || undefined,
      };

      if (empleadoEdicion) {
        await alActualizar(empleadoEdicion.id_empleado, datos);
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
        etiqueta="CI empleado"
        ayuda="Obligatorio. Solo numeros enteros, entre 6 y 10 digitos."
        name="ci_empleado"
        value={formulario.ci_empleado}
        minLength={6}
        maxLength={10}
        placeholder="12345678"
        inputMode="numeric"
        pattern="[0-9]{6,10}"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            ci_empleado: normalizarCi(evento.target.value),
          }))
        }
      />
      <InputTexto
        etiqueta="Nombres"
        ayuda="Obligatorio. Solo letras, minimo 3 caracteres. Se convierte a mayusculas."
        name="nombres_completo_empleado"
        value={formulario.nombres_completo_empleado}
        minLength={3}
        maxLength={120}
        pattern={PATRON_NOMBRE_PERSONA}
        placeholder="JUAN CARLOS"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            nombres_completo_empleado: normalizarNombrePersona(
              evento.target.value,
            ),
          }))
        }
      />
      <InputTexto
        etiqueta="Apellidos"
        ayuda="Obligatorio. Solo letras, minimo 3 caracteres. Se convierte a mayusculas."
        name="apellidos_completo_empleado"
        value={formulario.apellidos_completo_empleado}
        minLength={3}
        maxLength={120}
        pattern={PATRON_NOMBRE_PERSONA}
        placeholder="PEREZ ROJAS"
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            apellidos_completo_empleado: normalizarNombrePersona(
              evento.target.value,
            ),
          }))
        }
      />
      <InputTexto
        etiqueta="Correo"
        ayuda="Obligatorio. Ejemplo: empleado@agencia.com"
        name="correo_electronico_empleado"
        type="email"
        value={formulario.correo_electronico_empleado}
        maxLength={120}
        placeholder="empleado@agencia.com"
        pattern={PATRON_CORREO_ELECTRONICO}
        required
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            correo_electronico_empleado: normalizarCorreo(evento.target.value),
          }))
        }
      />
      <InputTexto
        etiqueta="Fecha nacimiento"
        ayuda="Opcional. Debe estar entre 1900 y la fecha actual."
        name="fecha_nacimiento_empleado"
        type="date"
        value={formulario.fecha_nacimiento_empleado}
        min={FECHA_MINIMA_NACIMIENTO}
        max={obtenerFechaMaximaNacimiento()}
        onChange={(evento) =>
          setFormulario((actual) => ({
            ...actual,
            fecha_nacimiento_empleado: evento.target.value,
          }))
        }
      />
      <label className="campo campo-switch">
        <span className="campo__etiqueta">
          Sexo empleado
          <small>Obligatorio</small>
        </span>
        <button
          aria-pressed={formulario.sexo_empleado === '1'}
          className="campo-switch__control"
          type="button"
          onClick={() =>
            setFormulario((actual) => ({
              ...actual,
              sexo_empleado: actual.sexo_empleado === '1' ? '0' : '1',
            }))
          }
        >
          <span className="campo-switch__texto">Masculino</span>
          <span className="campo-switch__pista">
            <span className="campo-switch__circulo" />
          </span>
          <span className="campo-switch__texto">Femenino</span>
        </button>
        <span className="campo__ayuda">
          Actualmente seleccionado:{' '}
          {formulario.sexo_empleado === '1' ? 'Femenino' : 'Masculino'}.
        </span>
      </label>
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
      <div className="formulario__acciones">
        <Boton
          type="submit"
          icono={estaEditando ? <Pencil size={18} /> : <Plus size={18} />}
          cargando={enviando}
        >
          {estaEditando ? 'Guardar empleado' : 'Crear empleado'}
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
