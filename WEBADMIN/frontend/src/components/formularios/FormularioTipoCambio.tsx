'use client';

import { FormEvent, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { normalizarDecimalNoNegativo } from '@/src/lib/utils/formularios';
import { ApiError } from '@/src/types/api.types';

interface FormularioTipoCambioProps {
  valorActual: number;
  alGuardar: (valor: number) => Promise<void>;
  alCancelar: () => void;
}

export function FormularioTipoCambio({
  valorActual,
  alGuardar,
  alCancelar,
}: FormularioTipoCambioProps) {
  const [valor, setValor] = useState(String(valorActual));
  const [enviando, setEnviando] = useState(false);
  const erroresLocales = useErroresFormulario();

  function mostrarErrorLocal(mensaje: string) {
    erroresLocales.mostrar(
      new ApiError(mensaje, 400, [
        {
          campo: 'valor',
          mensajes: [mensaje],
        },
      ]),
      mensaje,
    );
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const numero = Number(valor);

    if (!valor || Number.isNaN(numero) || numero <= 0) {
      mostrarErrorLocal('El tipo de cambio debe ser un numero mayor a cero');
      return;
    }

    setEnviando(true);

    try {
      await alGuardar(Number(numero.toFixed(2)));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <form className="formulario" onSubmit={manejarEnvio}>
        <div className="formulario__bloque">
          <div className="formulario__bloque-cabecera">
            <div>
              <h4>Tipo de cambio USD a BOB</h4>
              <p>
                El sistema guarda los montos en dolares y usa este valor para
                mostrar su equivalente en bolivianos dentro de la interfaz.
              </p>
            </div>
          </div>

          <InputTexto
            etiqueta="Valor actual"
            ayuda="Obligatorio. Ejemplo: 7.00"
            value={valor}
            required
            inputMode="decimal"
            maxLength={10}
            placeholder="7.00"
            onChange={(evento) =>
              setValor(normalizarDecimalNoNegativo(evento.target.value, 7))
            }
          />
        </div>

        <div className="formulario__acciones">
          <Boton
            type="submit"
            icono={<Pencil size={18} />}
            cargando={enviando}
          >
            Guardar tipo de cambio
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<X size={18} />}
            onClick={alCancelar}
          >
            Cancelar
          </Boton>
        </div>
      </form>

      <ModalErroresFormulario
        abierto={erroresLocales.abierto}
        mensaje={erroresLocales.mensaje}
        errores={erroresLocales.errores}
        alCerrar={erroresLocales.limpiar}
      />
    </>
  );
}
