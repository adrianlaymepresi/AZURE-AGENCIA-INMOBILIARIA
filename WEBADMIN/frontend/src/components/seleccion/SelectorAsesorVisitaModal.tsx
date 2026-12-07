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
import { buscarAsesoresVisita } from '@/src/services/visitas.service';
import { AsesorVisita } from '@/src/types/visitas.types';

interface SelectorAsesorVisitaModalProps {
  abierto: boolean;
  alCerrar: () => void;
  alSeleccionar: (asesor: AsesorVisita) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorAsesorVisitaModal(
  props: SelectorAsesorVisitaModalProps,
) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorAsesorVisitaModalContenido {...props} />;
}

function SelectorAsesorVisitaModalContenido({
  abierto,
  alCerrar,
  alSeleccionar,
}: SelectorAsesorVisitaModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<'ci' | 'nombre'>('ci');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'ci' | 'nombre'
  >('ci');
  const [resultados, setResultados] = useState<AsesorVisita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarAsesores(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await buscarAsesoresVisita({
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
        obtenerMensajeError(errorDesconocido, 'No se pudo buscar asesores'),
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
    void cargarAsesores(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await buscarAsesoresVisita({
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
          obtenerMensajeError(errorDesconocido, 'No se pudo buscar asesores'),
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
      titulo="Asignar usuario asesor"
      descripcion="Se listan asesores activos. Puedes buscar por una parte del carnet o del nombre."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar asesor"
            ayuda="Opcional. Si buscas vacio, veras los primeros 10 asesores."
            value={busqueda}
            maxLength={80}
            placeholder="12 o CARLOS"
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
          {resultados.map((asesor) => (
            <article className="selector-relacion__item" key={asesor.id_usuario}>
              <div>
                <strong>{asesor.nombre_usuario}</strong>
                <span>
                  {asesor.empleado
                    ? `${asesor.empleado.ci_empleado} - ${asesor.empleado.nombres_completo_empleado} ${asesor.empleado.apellidos_completo_empleado}`
                    : 'Sin empleado vinculado'}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(asesor)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">No se encontraron asesores</div>
          ) : null}
        </div>
        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarAsesores(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
