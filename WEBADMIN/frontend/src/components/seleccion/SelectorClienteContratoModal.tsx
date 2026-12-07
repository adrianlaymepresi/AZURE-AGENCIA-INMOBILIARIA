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
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { listarClientes } from '@/src/services/clientes.service';
import { Cliente } from '@/src/types/clientes.types';

interface SelectorClienteContratoModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (cliente: Cliente) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorClienteContratoModal(
  props: SelectorClienteContratoModalProps,
) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorClienteContratoModalContenido {...props} />;
}

function SelectorClienteContratoModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorClienteContratoModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'ci_cliente' | 'nombres' | 'apellidos' | 'telefono'
  >('ci_cliente');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoAplicado, setCampoAplicado] = useState<
    'ci_cliente' | 'nombres' | 'apellidos' | 'telefono'
  >('ci_cliente');
  const [resultados, setResultados] = useState<Cliente[]>([]);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);

  async function cargarClientes(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarClientes({
        pagina,
        limite: LIMITE_SELECTOR,
        busqueda: termino || undefined,
        campoBusqueda: campo,
        estadoRegistro: 'activos',
      });
      setResultados(respuesta.registros);
      setPaginacion(respuesta.paginacion);
      setBusquedaRealizada(true);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo buscar clientes disponibles',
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
    void cargarClientes(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarClientes({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'ci_cliente',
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
            'No se pudo buscar clientes disponibles',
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
      titulo="Asignar cliente al contrato"
      descripcion="Se listan clientes activos. Puedes buscar por CI, nombres, apellidos o telefono."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar cliente"
            ayuda="Opcional. Si buscas vacio, veras los primeros 10 clientes activos."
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
                  | 'ci_cliente'
                  | 'nombres'
                  | 'apellidos'
                  | 'telefono',
              )
            }
          >
            <option value="ci_cliente">CI</option>
            <option value="nombres">Nombres</option>
            <option value="apellidos">Apellidos</option>
            <option value="telefono">Telefono</option>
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
          {resultados.map((cliente) => (
            <article className="selector-relacion__item" key={cliente.id_cliente}>
              <div>
                <strong>
                  {cliente.ci_cliente} - {cliente.nombres_completo_cliente}{' '}
                  {cliente.apellidos_completo_cliente}
                </strong>
                <span>
                  {cliente.telefono_cliente ?? 'Sin telefono'} /{' '}
                  {cliente.correo_electronico_cliente ?? 'Sin correo'}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(cliente)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron clientes</div>
          ) : null}
        </div>

        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarClientes(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
