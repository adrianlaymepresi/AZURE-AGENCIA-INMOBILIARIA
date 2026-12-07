'use client';

import { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { InputTexto } from '@/src/components/comunes/InputTexto';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SelectCampo } from '@/src/components/comunes/SelectCampo';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import {
  construirResumenDireccion,
  construirResumenPropietario,
} from '@/src/lib/utils/propiedades';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { crearPaginacionVacia } from '@/src/lib/utils/paginacion';
import { buscarPropiedadesAsesorVisita } from '@/src/services/visitas.service';
import { PropiedadVisita } from '@/src/types/visitas.types';

interface SelectorPropiedadVisitaModalProps {
  abierto: boolean;
  idUsuarioAsesor: string | null;
  alCerrar: () => void;
  alSeleccionar: (propiedad: PropiedadVisita) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorPropiedadVisitaModal(
  props: SelectorPropiedadVisitaModalProps,
) {
  if (!props.abierto) {
    return null;
  }

  return (
    <SelectorPropiedadVisitaModalContenido
      key={props.idUsuarioAsesor ?? 'sin-asesor'}
      {...props}
    />
  );
}

function SelectorPropiedadVisitaModalContenido({
  abierto,
  idUsuarioAsesor,
  alCerrar,
  alSeleccionar,
}: SelectorPropiedadVisitaModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<'titulo' | 'codigo'>(
    'titulo',
  );
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'titulo' | 'codigo'
  >('titulo');
  const [resultados, setResultados] = useState<PropiedadVisita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarPropiedades(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    if (!idUsuarioAsesor) {
      setError('Primero debes asignar un asesor antes de buscar propiedades');
      setResultados([]);
      setPaginacion(crearPaginacionVacia());
      setBusquedaRealizada(false);
      return;
    }

    setCargando(true);
    setError(null);

    try {
      const respuesta = await buscarPropiedadesAsesorVisita({
        pagina,
        limite: LIMITE_SELECTOR,
        id_usuario_asesor: idUsuarioAsesor,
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
          'No se pudieron buscar las propiedades del asesor',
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
    void cargarPropiedades(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      if (!idUsuarioAsesor) {
        setCargando(false);
        return;
      }

      try {
        const respuesta = await buscarPropiedadesAsesorVisita({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          id_usuario_asesor: idUsuarioAsesor,
          campoBusqueda: 'titulo',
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
            'No se pudieron buscar las propiedades del asesor',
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
  }, [idUsuarioAsesor]);

  return (
    <ModalFormulario
      abierto={abierto}
      titulo="Asignar propiedad"
      descripcion="Solo se mostraran propiedades disponibles donde el asesor sea captador o colocador."
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar propiedad"
            ayuda="Opcional. Si buscas vacio, veras las primeras 10 propiedades disponibles vinculadas."
            value={busqueda}
            maxLength={80}
            placeholder="Casa o 12"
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
              setCampoBusqueda(evento.target.value as 'titulo' | 'codigo')
            }
          >
            <option value="titulo">Titulo</option>
            <option value="codigo">Codigo</option>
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
            <article
              className="selector-relacion__item selector-relacion__item--alto"
              key={propiedad.id_propiedad}
            >
              <div>
                <strong>{propiedad.codigo_publico_propiedad}</strong>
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
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">
              No se encontraron propiedades disponibles para ese asesor
            </div>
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
