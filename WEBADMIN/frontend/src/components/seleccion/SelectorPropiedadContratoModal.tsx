'use client';

import { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { crearPaginacionVacia } from '@/src/lib/utils/paginacion';
import {
  construirResumenPropietario,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { buscarPropiedadesContrato } from '@/src/services/pagos.service';
import { PropiedadContrato } from '@/src/types/pagos.types';

interface SelectorPropiedadContratoModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (propiedad: PropiedadContrato) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorPropiedadContratoModal(
  props: SelectorPropiedadContratoModalProps,
) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorPropiedadContratoModalContenido {...props} />;
}

function SelectorPropiedadContratoModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorPropiedadContratoModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'codigo_publico' | 'codigo_catastral' | 'titulo' | 'propietario'
  >('codigo_publico');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoAplicado, setCampoAplicado] = useState<
    'codigo_publico' | 'codigo_catastral' | 'titulo' | 'propietario'
  >('codigo_publico');
  const [resultados, setResultados] = useState<PropiedadContrato[]>([]);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);

  async function cargarPropiedades(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await buscarPropiedadesContrato({
        pagina,
        limite: LIMITE_SELECTOR,
        busqueda: termino || undefined,
        campoBusqueda: campo,
      });
      setResultados(respuesta.registros);
      setPaginacion(respuesta.paginacion);
      setBusquedaRealizada(true);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudieron buscar propiedades disponibles para contrato',
        ),
      );
      setResultados([]);
      setPaginacion(crearPaginacionVacia());
    } finally {
      setCargando(false);
    }
  }

  function manejarBuscar() {
    const termino = busqueda.trim();
    setBusquedaAplicada(termino);
    setCampoAplicado(campoBusqueda);
    void cargarPropiedades(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await buscarPropiedadesContrato({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'codigo_publico',
        });

        if (!activo) {
          return;
        }

        setResultados(respuesta.registros);
        setPaginacion(respuesta.paginacion);
        setBusquedaRealizada(true);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudieron buscar propiedades disponibles para contrato',
          ),
        );
        setResultados([]);
        setPaginacion(crearPaginacionVacia());
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    void cargarInicial();

    return () => {
      activo = false;
    };
  }, []);

  return (
    <ModalFormulario
      abierto={abierto}
      titulo="Asignar propiedad al contrato"
      descripcion="Solo se listan propiedades activas con usuario colocador y sin contrato previo."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar propiedad"
            ayuda="Opcional. Si buscas vacio, veras las primeras 10 propiedades disponibles."
            value={busqueda}
            maxLength={80}
            placeholder="VENTA-1 o CENTRAL"
            onKeyDown={(evento) => {
              if (evento.key === 'Enter') {
                evento.preventDefault();
                manejarBuscar();
              }
            }}
            onChange={(evento) => setBusqueda(evento.target.value)}
          />
          <SelectCampo
            etiqueta="Filtrar por"
            ayuda="Obligatorio."
            value={campoBusqueda}
            required
            onChange={(evento) =>
              setCampoBusqueda(
                evento.target.value as
                  | 'codigo_publico'
                  | 'codigo_catastral'
                  | 'titulo'
                  | 'propietario',
              )
            }
          >
            <option value="codigo_publico">Codigo publico</option>
            <option value="codigo_catastral">Codigo catastral</option>
            <option value="titulo">Titulo</option>
            <option value="propietario">Propietario</option>
          </SelectCampo>
          <div className="formulario__accion-campo">
            <Boton
              type="button"
              icono={<Search size={17} />}
              cargando={cargando}
              onClick={manejarBuscar}
            >
              Buscar
            </Boton>
          </div>
        </div>

        <div className="selector-relacion__resultados">
          {resultados.map((propiedad) => (
            <article className="selector-relacion__item" key={propiedad.id_propiedad}>
              <div>
                <strong>
                  {propiedad.codigo_publico_propiedad} /{' '}
                  {propiedad.codigo_catastral_propiedad ?? 'Sin catastral'}
                </strong>
                <span>{propiedad.titulo_propiedad}</span>
                <span>
                  {construirResumenPropietario(propiedad.propietario)} /{' '}
                  {formatearTipoOperacionPropiedad(
                    propiedad.tipo_operacion_propiedad,
                  )}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(propiedad)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron propiedades disponibles</div>
          ) : null}
        </div>

        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarPropiedades(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
