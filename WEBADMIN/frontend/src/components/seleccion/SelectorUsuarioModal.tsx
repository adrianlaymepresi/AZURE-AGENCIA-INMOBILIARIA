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
import { listarUsuarios } from '@/src/services/usuarios.service';
import { Usuario } from '@/src/types/usuarios.types';

interface SelectorUsuarioModalProps {
  abierto: boolean;
  titulo: string;
  descripcion: string;
  nombreRol?: 'ADMINISTRADOR' | 'BROKER' | 'SECRETARIA' | 'ASESOR';
  alCerrar: () => void;
  alSeleccionar: (usuario: Usuario) => void;
}

const LIMITE_SELECTOR = 10;

export function SelectorUsuarioModal(props: SelectorUsuarioModalProps) {
  if (!props.abierto) {
    return null;
  }

  return <SelectorUsuarioModalContenido {...props} />;
}

function SelectorUsuarioModalContenido({
  abierto,
  titulo,
  descripcion,
  nombreRol,
  alCerrar,
  alSeleccionar,
}: SelectorUsuarioModalProps) {
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState<
    'ci_empleado' | 'empleado' | 'usuario'
  >('ci_empleado');
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoBusquedaAplicado, setCampoBusquedaAplicado] = useState<
    'ci_empleado' | 'empleado' | 'usuario'
  >('ci_empleado');
  const [resultados, setResultados] = useState<Usuario[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [paginacion, setPaginacion] = useState(crearPaginacionVacia());

  async function cargarUsuarios(
    pagina: number,
    termino = busquedaAplicada,
    campo = campoBusquedaAplicado,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarUsuarios({
        pagina,
        limite: LIMITE_SELECTOR,
        campoBusqueda: campo,
        busqueda: termino || undefined,
        estadoRegistro: 'activos',
        nombre_rol: nombreRol,
      });
      setResultados(respuesta.registros);
      setPaginacion(respuesta.paginacion);
      setBusquedaRealizada(true);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(errorDesconocido, 'No se pudo buscar usuarios'),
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
    void cargarUsuarios(1, termino, campoBusqueda);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarUsuarios({
          pagina: 1,
          limite: LIMITE_SELECTOR,
          campoBusqueda: 'ci_empleado',
          estadoRegistro: 'activos',
          nombre_rol: nombreRol,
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
          obtenerMensajeError(errorDesconocido, 'No se pudo buscar usuarios'),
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
  }, [nombreRol]);

  return (
    <ModalFormulario
      abierto={abierto}
      titulo={titulo}
      descripcion={descripcion}
      alCerrar={alCerrar}
    >
      <div className="selector-relacion">
        {error ? <MensajeError mensaje={error} /> : null}
        <div className="formulario__fila formulario__fila--selector">
          <InputTexto
            className="formulario__campo-flexible"
            etiqueta="Buscar usuario"
            ayuda={
              nombreRol === 'ASESOR'
                ? 'Opcional. Si buscas vacio, veras los primeros 10 usuarios asesores o asesoras activos.'
                : 'Opcional. Si buscas vacio, veras los primeros 10 usuarios activos.'
            }
            value={busqueda}
            maxLength={80}
            placeholder="12 o JUAN"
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
                evento.target.value as 'ci_empleado' | 'empleado' | 'usuario',
              )
            }
          >
            <option value="ci_empleado">CI empleado</option>
            <option value="empleado">Empleado</option>
            <option value="usuario">Usuario</option>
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
          {resultados.map((usuario) => (
            <article className="selector-relacion__item" key={usuario.id_usuario}>
              <div>
                <strong>{usuario.nombre_usuario}</strong>
                <span>
                  {usuario.empleado
                    ? `${usuario.empleado.ci_empleado} - ${usuario.empleado.nombres_completo_empleado} ${usuario.empleado.apellidos_completo_empleado}`
                    : 'Sin empleado'}
                </span>
              </div>
              <Boton
                type="button"
                variante="secundario"
                icono={<Check size={17} />}
                onClick={() => alSeleccionar(usuario)}
              >
                Asignar
              </Boton>
            </article>
          ))}
          {busquedaRealizada && resultados.length === 0 ? (
            <div className="tabla-vacia">
              {nombreRol === 'ASESOR'
                ? 'No se encontraron usuarios asesores o asesoras'
                : 'No se encontraron usuarios'}
            </div>
          ) : null}
        </div>
        <Paginacion
          paginacion={paginacion}
          alCambiarPagina={(pagina) => {
            void cargarUsuarios(pagina);
          }}
        />
      </div>
    </ModalFormulario>
  );
}
