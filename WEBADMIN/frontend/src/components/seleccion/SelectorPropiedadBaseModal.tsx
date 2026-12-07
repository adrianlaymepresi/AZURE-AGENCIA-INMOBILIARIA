'use client';

import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  construirResumenDireccion,
  construirResumenPropietario,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { buscarPropiedadesParaCopiar } from '@/src/services/propiedades.service';
import { Propiedad } from '@/src/types/propiedades.types';

interface SelectorPropiedadBaseModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (propiedad: Propiedad) => void;
}

export function SelectorPropiedadBaseModal({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorPropiedadBaseModalProps) {
  const [codigo, setCodigo] = useState('');
  const [resultados, setResultados] = useState<Propiedad[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);

  async function buscar() {
    const termino = codigo.trim();

    if (termino.length < 3) {
      setError('Ingresa al menos 3 caracteres del codigo a copiar');
      setResultados([]);
      setBusquedaRealizada(false);
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const respuesta = await buscarPropiedadesParaCopiar(termino);
      setResultados(respuesta);
      setBusquedaRealizada(true);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudieron buscar propiedades base',
        ),
      );
      setResultados([]);
    } finally {
      setCargando(false);
    }
  }

  return (
    <ModalFormulario
      abierto={abierto}
      titulo="Copiar datos de otra propiedad"
      descripcion="Busca por codigo publico o catastral y usa una propiedad base para rellenar el formulario."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Codigo base"
            ayuda="Obligatorio. Ejemplo: VENTA-12 o CAT-001-ABC"
            value={codigo}
            minLength={3}
            maxLength={50}
            placeholder="VENTA-12"
            onKeyDown={(evento) => {
              if (evento.key === 'Enter') {
                evento.preventDefault();
                void buscar();
              }
            }}
            onChange={(evento) => setCodigo(evento.target.value)}
          />
          <div className="formulario__accion-campo">
            <Boton
              type="button"
              icono={<Search size={17} />}
              cargando={cargando}
              onClick={() => void buscar()}
            >
              Buscar base
            </Boton>
          </div>
        </div>
        <div className="selector-relacion__resultados">
          {resultados.map((propiedad) => (
            <article
              className="selector-relacion__item selector-relacion__item--alto"
              key={propiedad.id_propiedad}
            >
              <div>
                <strong>{propiedad.codigo_publico_propiedad}</strong>
                <span>
                  {propiedad.codigo_catastral_propiedad ?? 'Sin catastral'} /{' '}
                  {formatearTipoOperacionPropiedad(
                    propiedad.tipo_operacion_propiedad,
                  )}
                </span>
                <span>{propiedad.titulo_propiedad}</span>
                <span>{construirResumenPropietario(propiedad.propietario)}</span>
                <span>{construirResumenDireccion(propiedad.direccion)}</span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(propiedad)}
              >
                Copiar datos
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron propiedades</div>
          ) : null}
        </div>
      </div>
    </ModalFormulario>
  );
}
