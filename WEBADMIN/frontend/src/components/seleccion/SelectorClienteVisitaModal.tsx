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
import { buscarClientesVisita } from '@/src/services/visitas.service';
import { ClienteVisita } from '@/src/types/visitas.types';

interface SelectorClienteVisitaModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (cliente: ClienteVisita | null) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorClienteVisitaModal(
  props: SelectorClienteVisitaModalProps,
) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorClienteVisitaModalContenido {...props} />;
}

function SelectorClienteVisitaModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorClienteVisitaModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<'ci' | 'nombre'>('ci');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'ci' | 'nombre'
  >('ci');
  const [resultados, setResultados] = useState<ClienteVisita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarClientes(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await buscarClientesVisita({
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
        obtenerMensajeError(errorDesconocido, 'No se pudo buscar clientes'),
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
    void cargarClientes(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await buscarClientesVisita({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'ci',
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
          obtenerMensajeError(errorDesconocido, 'No se pudo buscar clientes'),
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
      titulo="Asignar cliente"
      descripcion="Se listan clientes activos. Tambien puedes continuar con CLIENTE ANONIMO si aun no tienes los datos del visitante."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="selector-relacion__resumen selector-relacion__resumen--accion">
          <strong>CLIENTE ANONIMO</strong>
          <span>
            Usa esta opcion cuando todavia no tengas registrado al cliente y
            necesites agendar la visita de todos modos.
          </span>
          <div className="formulario__acciones">
            <Boton
              type="button"
              variante="secundario"
              onClick={() => alSeleccionar(null)}
            >
              Usar cliente anonimo
            </Boton>
          </div>
        </div>
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar cliente"
            ayuda="Opcional. Si buscas vacio, veras los primeros 10 clientes."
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
              setCampoBusqueda(evento.target.value as 'ci' | 'nombre')
            }
          >
            <option value="ci">CI</option>
            <option value="nombre">Nombre</option>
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
