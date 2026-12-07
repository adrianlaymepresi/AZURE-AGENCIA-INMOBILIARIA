'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, RefreshCcw, Settings2 } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioTipoCambio } from '@/src/components/formularios/FormularioTipoCambio';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { useConfiguracionSistema } from '@/src/context/ConfiguracionSistemaContext';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { formatearFechaDetalle } from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { listarConfiguraciones, actualizarTipoCambioSistema } from '@/src/services/configuraciones.service';
import { ConfiguracionSistema } from '@/src/types/configuraciones.types';

export default function ConfiguracionesPage() {
  const {
    aplicarTipoCambioLocal,
    refrescarTipoCambio,
    tipoCambioUsdBob,
  } = useConfiguracionSistema();
  const [configuraciones, setConfiguraciones] = useState<ConfiguracionSistema[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busquedaAplicada, setBusquedaAplicada] = useState('');
  const [campoAplicado, setCampoAplicado] = useState<'nombre' | 'descripcion'>(
    'nombre',
  );
  const [configuracionEdicion, setConfiguracionEdicion] =
    useState<ConfiguracionSistema | null>(null);
  const erroresFormulario = useErroresFormulario();

  async function cargarConfiguraciones() {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarConfiguraciones();
      setConfiguraciones(respuesta);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo cargar la configuracion del sistema',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      try {
        const respuesta = await listarConfiguraciones();

        if (!activo) {
          return;
        }

        setConfiguraciones(respuesta);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo cargar la configuracion del sistema',
          ),
        );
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

  const configuracionesFiltradas = useMemo(() => {
    const patron = busquedaAplicada.trim().toUpperCase();

    return configuraciones.filter((configuracion) => {
      if (!patron) {
        return true;
      }

      const texto =
        campoAplicado === 'descripcion'
          ? configuracion.descripcion
          : configuracion.nombre;

      return texto.toUpperCase().includes(patron);
    });
  }, [busquedaAplicada, campoAplicado, configuraciones]);

  async function manejarGuardarTipoCambio(valor: number) {
    try {
      const respuesta = await actualizarTipoCambioSistema({ valor });
      aplicarTipoCambioLocal(respuesta.valor, respuesta.updated_at);
      setConfiguraciones((actual) =>
        actual.map((configuracion) =>
          configuracion.id === 'tipo_cambio_usd_bob'
            ? {
                ...configuracion,
                valor_numerico: respuesta.valor,
                updated_at: respuesta.updated_at,
              }
            : configuracion,
        ),
      );
      setConfiguracionEdicion(null);
      erroresFormulario.limpiar();
      await refrescarTipoCambio();
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el tipo de cambio',
      );
      throw errorDesconocido;
    }
  }

  return (
    <ContenedorPagina
      titulo="Configuraciones"
      descripcion="Parametros globales del sistema que influyen en como se muestra la informacion."
      acciones={
        <Boton
          type="button"
          variante="secundario"
          icono={<RefreshCcw size={17} />}
          onClick={() => void cargarConfiguraciones()}
        >
          Actualizar
        </Boton>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'nombre', etiqueta: 'Nombre' },
          { valor: 'descripcion', etiqueta: 'Descripcion' },
        ]}
        campoInicial="nombre"
        placeholder="Buscar configuracion"
        alBuscar={(valor, campo) => {
          setBusquedaAplicada(valor);
          setCampoAplicado(campo as 'nombre' | 'descripcion');
        }}
        alLimpiar={() => {
          setBusquedaAplicada('');
          setCampoAplicado('nombre');
        }}
      />

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando configuraciones del sistema" />
        ) : (
          <div className="configuraciones-grid">
            {configuracionesFiltradas.map((configuracion) => (
              <article className="configuracion-card" key={configuracion.id}>
                <div className="configuracion-card__icono">
                  <Settings2 size={20} aria-hidden="true" />
                </div>
                <div className="configuracion-card__contenido">
                  <div className="configuracion-card__cabecera">
                    <strong>{configuracion.nombre}</strong>
                    <span>{configuracion.unidad}</span>
                  </div>
                  <p>{configuracion.descripcion}</p>
                  <div className="configuracion-card__meta">
                    <span>
                      Valor actual: {configuracion.valor_numerico.toFixed(2)}
                    </span>
                    <span>
                      Ultima actualizacion:{' '}
                      {formatearFechaDetalle(configuracion.updated_at)}
                    </span>
                  </div>
                  <div className="mensaje-validacion">
                    <strong>Como funciona</strong>
                    <span>{configuracion.ayuda}</span>
                  </div>
                  <div className="tabla__acciones">
                    <Boton
                      type="button"
                      variante="secundario"
                      icono={<Pencil size={16} />}
                      onClick={() => setConfiguracionEdicion(configuracion)}
                    >
                      Editar
                    </Boton>
                  </div>
                </div>
              </article>
            ))}
            {!configuracionesFiltradas.length ? (
              <div className="tabla-vacia">
                No se encontraron configuraciones con ese criterio
              </div>
            ) : null}
          </div>
        )}
      </section>

      <ModalFormulario
        abierto={Boolean(configuracionEdicion)}
        titulo="Editar tipo de cambio"
        descripcion="El valor afecta las conversiones auxiliares a bolivianos que se muestran en el panel."
        alCerrar={() => setConfiguracionEdicion(null)}
      >
        <FormularioTipoCambio
          valorActual={configuracionEdicion?.valor_numerico ?? tipoCambioUsdBob}
          alGuardar={manejarGuardarTipoCambio}
          alCancelar={() => setConfiguracionEdicion(null)}
        />
      </ModalFormulario>

      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />
    </ContenedorPagina>
  );
}
