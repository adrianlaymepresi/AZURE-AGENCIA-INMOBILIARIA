'use client';

import { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { crearPaginacionVacia } from '@/src/lib/utils/paginacion';
import { listarPropietarios } from '@/src/services/propietarios.service';
import { Propietario } from '@/src/types/propietarios.types';

interface SelectorPropietarioModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (propietario: Propietario) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorPropietarioModal(props: SelectorPropietarioModalProps) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorPropietarioModalContenido {...props} />;
}

function SelectorPropietarioModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorPropietarioModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'ci_propietario' | 'nombres' | 'apellidos'
  >('ci_propietario');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'ci_propietario' | 'nombres' | 'apellidos'
  >('ci_propietario');
  const [resultados, setResultados] = useState<Propietario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarPropietarios(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarPropietarios({
        pagina,
        limite: LIMITE_SELECTOR,
        campoBusqueda: campo,
        busqueda: termino || undefined,
        estadoRegistro: 'activos',
      });
      setResultados(respuesta.registros);
      setPaginacion(respuesta.paginacion);
      setBusquedaRealizada(true);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo buscar propietarios',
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
    setCampoBusquedaAplicado(campoBusqueda);
    void cargarPropietarios(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarPropietarios({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'ci_propietario',
          estadoRegistro: 'activos',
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
            'No se pudo buscar propietarios',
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
      titulo="Asignar propietario"
      descripcion="Se listan propietarios activos. Puedes buscar por una parte del CI, nombres o apellidos."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar propietario"
            ayuda="Opcional. Si buscas vacio, veras los primeros 10 registros."
            value={busqueda}
            maxLength={80}
            placeholder="12 o MARIA"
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
                  | 'ci_propietario'
                  | 'nombres'
                  | 'apellidos',
              )
            }
          >
            <option value="ci_propietario">CI</option>
            <option value="nombres">Nombres</option>
            <option value="apellidos">Apellidos</option>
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
          {resultados.map((propietario) => (
            <article
              className="selector-relacion__item"
              key={propietario.id_propietario}
            >
              <div>
                <strong>
                  {propietario.ci_propietario} -{' '}
                  {propietario.nombres_completo_propietario}{' '}
                  {propietario.apellidos_completo_propietario}
                </strong>
                <span>
                  {propietario.telefono_propietario ?? 'Sin telefono'} /{' '}
                  {propietario.correo_electronico_propietario ?? 'Sin correo'}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(propietario)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron propietarios</div>
          ) : null}
        </div>
        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarPropietarios(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
