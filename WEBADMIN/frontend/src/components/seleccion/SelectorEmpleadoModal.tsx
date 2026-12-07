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
import { listarEmpleados } from '@/src/services/empleados.service';
import { Empleado } from '@/src/types/empleados.types';

interface SelectorEmpleadoModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (empleado: Empleado) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorEmpleadoModal(props: SelectorEmpleadoModalProps) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorEmpleadoModalContenido {...props} />;
}

function SelectorEmpleadoModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorEmpleadoModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'ci_empleado' | 'nombres' | 'apellidos'
  >('ci_empleado');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'ci_empleado' | 'nombres' | 'apellidos'
  >('ci_empleado');
  const [resultados, setResultados] = useState<Empleado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarEmpleados(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarEmpleados({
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
        obtenerMensajeError(errorDesconocido, 'No se pudo buscar empleados'),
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
    void cargarEmpleados(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarEmpleados({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'ci_empleado',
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
            'No se pudo buscar empleados',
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
      titulo="Asignar empleado"
      descripcion="Se listan empleados activos. Puedes buscar por una parte del CI, nombres o apellidos."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar empleado"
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
                evento.target.value as 'ci_empleado' | 'nombres' | 'apellidos',
              )
            }
          >
            <option value="ci_empleado">CI</option>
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
          {resultados.map((empleado) => (
            <article
              className="selector-relacion__item"
              key={empleado.id_empleado}
            >
              <div>
                <strong>{empleado.ci_empleado}</strong>
                <span>
                  {empleado.nombres_completo_empleado}{' '}
                  {empleado.apellidos_completo_empleado}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(empleado)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron empleados</div>
          ) : null}
        </div>
        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarEmpleados(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
