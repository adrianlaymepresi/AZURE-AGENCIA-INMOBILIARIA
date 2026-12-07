'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ImagePlus, RefreshCcw, Star } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioImagenPropiedad } from '@/src/components/formularios/FormularioImagenPropiedad';
import { GaleriaImagenesPropiedad } from '@/src/components/galerias/GaleriaImagenesPropiedad';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  formatearFechaDetalle,
  formatearFechaSimpleDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import {
  construirNombreArchivoImagen,
  formatearTamanoImagen,
} from '@/src/lib/utils/imagenes-propiedad';
import {
  construirResumenDireccion,
  construirResumenPropietario,
} from '@/src/lib/utils/propiedades';
import {
  actualizarImagenPropiedad,
  crearImagenPropiedad,
  eliminarImagenPropiedad,
  listarImagenesPropiedad,
  marcarImagenPortada,
  reordenarImagenesPropiedad,
} from '@/src/services/imagenes-propiedad.service';
import { obtenerPropiedad } from '@/src/services/propiedades.service';
import { MetadatosPaginacion } from '@/src/types/api.types';
import {
  ActualizarImagenPropiedadPayload,
  CrearImagenPropiedadPayload,
  ImagenPropiedad,
} from '@/src/types/imagenes-propiedad.types';
import { Propiedad } from '@/src/types/propiedades.types';

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 12,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

interface MovimientoImagenPendiente {
  idsNoPortada: string[];
  imagen: ImagenPropiedad;
  posicionActual: number;
  posicionNueva: number;
}

function construirSeccionesDetalleImagen(
  propiedad: Propiedad,
  imagen: ImagenPropiedad,
) {
  return [
    {
      titulo: 'Propiedad vinculada',
      items: [
        {
          etiqueta: 'Codigo publico',
          valor: propiedad.codigo_publico_propiedad,
        },
        {
          etiqueta: 'Titulo',
          valor: propiedad.titulo_propiedad,
        },
        {
          etiqueta: 'Propietario',
          valor: construirResumenPropietario(propiedad.propietario),
        },
        {
          etiqueta: 'Direccion',
          valor: construirResumenDireccion(propiedad.direccion),
        },
      ],
    },
    {
      titulo: 'Imagen',
      items: [
        {
          etiqueta: 'Descripcion',
          valor: imagen.descripcion_imagen ?? 'Sin descripcion',
        },
        {
          etiqueta: 'Es portada',
          valor: imagen.es_portada_imagen ? 'Si' : 'No',
        },
        {
          etiqueta: 'Orden',
          valor: String(imagen.orden_imagen),
        },
        {
          etiqueta: 'Peso',
          valor: formatearTamanoImagen(imagen.tamano_bytes_imagen),
        },
        {
          etiqueta: 'Tipo MIME',
          valor: imagen.tipo_mime_imagen ?? 'Sin dato',
        },
        {
          etiqueta: 'Bucket',
          valor: imagen.nombre_bucket,
        },
        {
          etiqueta: 'Ruta archivo',
          valor: imagen.ruta_archivo,
        },
        {
          etiqueta: 'URL imagen',
          valor: imagen.url_imagen ?? 'Sin dato',
        },
      ],
    },
    {
      titulo: 'Auditoria',
      items: [
        {
          etiqueta: 'Creado',
          valor: formatearFechaDetalle(imagen.created_at),
        },
        {
          etiqueta: 'Actualizado',
          valor: formatearFechaDetalle(imagen.updated_at),
        },
        {
          etiqueta: 'Fecha publicacion propiedad',
          valor: formatearFechaSimpleDetalle(
            propiedad.fecha_publicacion_propiedad,
          ),
        },
      ],
    },
  ];
}

export default function ImagenesPropiedadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const idPropiedad = Array.isArray(params.id) ? params.id[0] : params.id;
  const [propiedad, setPropiedad] = useState<Propiedad | null>(null);
  const [imagenes, setImagenes] = useState<ImagenPropiedad[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('descripcion');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [imagenEdicion, setImagenEdicion] = useState<ImagenPropiedad | null>(
    null,
  );
  const [imagenDetalle, setImagenDetalle] = useState<ImagenPropiedad | null>(
    null,
  );
  const [imagenEliminar, setImagenEliminar] = useState<ImagenPropiedad | null>(
    null,
  );
  const [imagenPortadaPendiente, setImagenPortadaPendiente] =
    useState<ImagenPropiedad | null>(null);
  const [movimientoPendiente, setMovimientoPendiente] =
    useState<MovimientoImagenPendiente | null>(null);
  const erroresFormulario = useErroresFormulario();

  function aplicarOrdenLocalImagenes(idsNoPortada: string[]) {
    setImagenes((actuales) => {
      const imagenPortadaActual =
        actuales.find((imagen) => imagen.es_portada_imagen) ?? null;
      const mapaImagenes = new Map(
        actuales.map((imagen) => [imagen.id_imagen, imagen]),
      );
      const reorganizadas: ImagenPropiedad[] = [];

      if (imagenPortadaActual) {
        reorganizadas.push({
          ...imagenPortadaActual,
          es_portada_imagen: true,
          orden_imagen: 0,
        });
      }

      idsNoPortada.forEach((idImagen, indice) => {
        const imagen = mapaImagenes.get(idImagen);

        if (imagen) {
          reorganizadas.push({
            ...imagen,
            es_portada_imagen: false,
            orden_imagen: indice + 1,
          });
        }
      });

      return reorganizadas;
    });
  }

  async function cargarImagenes(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    mostrarCarga = true,
  ) {
    if (!idPropiedad) {
      return;
    }

    if (mostrarCarga) {
      setCargando(true);
    }
    setError(null);

    try {
      const respuesta = await listarImagenesPropiedad(idPropiedad, {
        pagina,
        limite: 12,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
      });
      setImagenes(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la galeria de imagenes',
        ),
      );
    } finally {
      if (mostrarCarga) {
        setCargando(false);
      }
    }
  }

  async function manejarCrear(datos: CrearImagenPropiedadPayload) {
    if (!idPropiedad) {
      return;
    }

    try {
      await crearImagenPropiedad(idPropiedad, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setImagenEdicion(null);
      await cargarImagenes(1, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo subir la imagen de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idImagen: string,
    datos: ActualizarImagenPropiedadPayload,
  ) {
    if (!idPropiedad) {
      return;
    }

    try {
      await actualizarImagenPropiedad(idPropiedad, idImagen, datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      setImagenEdicion(null);
      await cargarImagenes(paginacion.pagina, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la imagen de la propiedad',
      );
      throw errorDesconocido;
    }
  }

  async function confirmarEliminar() {
    if (!idPropiedad || !imagenEliminar) {
      return;
    }

    setProcesando(true);

    try {
      await eliminarImagenPropiedad(idPropiedad, imagenEliminar.id_imagen);
      setImagenEliminar(null);
      await cargarImagenes(paginacion.pagina, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo eliminar la imagen seleccionada',
        ),
      );
    } finally {
      setProcesando(false);
    }
  }

  async function confirmarPortada() {
    if (!idPropiedad || !imagenPortadaPendiente) {
      return;
    }

    setProcesando(true);

    try {
      await marcarImagenPortada(idPropiedad, imagenPortadaPendiente.id_imagen);
      setImagenPortadaPendiente(null);
      await cargarImagenes(paginacion.pagina, busqueda, campoBusqueda);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo actualizar la imagen de portada',
        ),
      );
    } finally {
      setProcesando(false);
    }
  }

  async function manejarReordenar(idsNoPortada: string[]) {
    if (!idPropiedad || idsNoPortada.length === 0) {
      return;
    }
    setMovimientoPendiente(null);
    setProcesando(true);
    const imagenesAntes = imagenes;
    aplicarOrdenLocalImagenes(idsNoPortada);

    try {
      await reordenarImagenesPropiedad(idPropiedad, {
        ids_imagenes: idsNoPortada,
      });
      await cargarImagenes(paginacion.pagina, busqueda, campoBusqueda, false);
    } catch (errorDesconocido) {
      setImagenes(imagenesAntes);
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo actualizar el orden de las imagenes',
        ),
      );
    } finally {
      setProcesando(false);
    }
  }

  async function confirmarMovimientoImagen() {
    if (!movimientoPendiente) {
      return;
    }

    await manejarReordenar(movimientoPendiente.idsNoPortada);
  }

  useEffect(() => {
    let activo = true;

    async function cargarInicial() {
      if (!idPropiedad) {
        return;
      }

      setCargando(true);
      setError(null);

      try {
        const [propiedadActual, respuestaImagenes] = await Promise.all([
          obtenerPropiedad(idPropiedad),
          listarImagenesPropiedad(idPropiedad, {
            pagina: 1,
            limite: 12,
            campoBusqueda: 'descripcion',
          }),
        ]);

        if (!activo) {
          return;
        }

        setPropiedad(propiedadActual);
        setImagenes(respuestaImagenes.registros);
        setPaginacion(respuestaImagenes.paginacion);
      } catch (errorDesconocido) {
        if (!activo) {
          return;
        }

        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo cargar la galeria de imagenes',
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
  }, [idPropiedad]);

  return (
    <ContenedorPagina
      titulo={
        propiedad
          ? `Imagenes de ${propiedad.codigo_publico_propiedad}`
          : 'Imagenes de propiedad'
      }
      descripcion={
        propiedad
          ? `${propiedad.titulo_propiedad}. La portada siempre queda en orden 0 y las demas se pueden reorganizar con arrastre o con los botones.`
          : 'Galeria de imagenes vinculadas a una propiedad.'
      }
      acciones={
        <>
          <Boton
            type="button"
            variante="fantasma"
            icono={<ArrowLeft size={17} />}
            onClick={() => router.push('/propiedades')}
          >
            Volver a propiedades
          </Boton>
          <Boton
            type="button"
            icono={<ImagePlus size={17} />}
            onClick={() => {
              erroresFormulario.limpiar();
              setImagenEdicion(null);
              setModalFormularioAbierto(true);
            }}
          >
            Nueva imagen
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => void cargarImagenes(paginacion.pagina)}
          >
            Actualizar
          </Boton>
        </>
      }
    >
      {propiedad ? (
        <section className="panel-tabla">
          <div className="selector-relacion__resumen">
            <strong>{propiedad.codigo_publico_propiedad}</strong>
            <span>{propiedad.titulo_propiedad}</span>
            <span>{construirResumenPropietario(propiedad.propietario)}</span>
            <span>{construirResumenDireccion(propiedad.direccion)}</span>
          </div>
        </section>
      ) : null}

      <BarraBusqueda
        opciones={[
          { valor: 'descripcion', etiqueta: 'Descripcion' },
          { valor: 'peso', etiqueta: 'Peso en KB' },
        ]}
        campoInicial="descripcion"
        placeholder="Buscar imagen"
        alBuscar={(valor, campo) => {
          setBusqueda(valor);
          setCampoBusqueda(campo);
          void cargarImagenes(1, valor, campo);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('descripcion');
          void cargarImagenes(1, '', 'descripcion');
        }}
      />

      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando galeria de imagenes" />
        ) : (
          <>
            <div className="mensaje-validacion">
              <strong>
                <Star size={16} aria-hidden="true" /> Reglas de la galeria
              </strong>
              <ul>
                <li>La portada siempre queda como orden 0.</li>
                <li>Si eliges una nueva portada, la anterior deja de serlo.</li>
                <li>El peso maximo permitido por imagen es de 300 KB.</li>
              </ul>
            </div>
            <GaleriaImagenesPropiedad
              imagenes={imagenes}
              alVerDetalle={setImagenDetalle}
              alEditar={(imagen) => {
                erroresFormulario.limpiar();
                setImagenEdicion(imagen);
                setModalFormularioAbierto(true);
              }}
              alEliminar={setImagenEliminar}
              alMarcarPortada={(imagen) => {
                if (imagen.es_portada_imagen) {
                  return;
                }

                setImagenPortadaPendiente(imagen);
              }}
              alSolicitarReordenamiento={setMovimientoPendiente}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarImagenes(pagina, busqueda, campoBusqueda)
              }
            />
          </>
        )}
      </section>

      <ModalFormulario
        abierto={modalFormularioAbierto}
        titulo={imagenEdicion ? 'Editar imagen' : 'Nueva imagen'}
        descripcion="Sube una imagen liviana y describe brevemente que muestra para facilitar la gestion."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setImagenEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioImagenPropiedad
          imagenEdicion={imagenEdicion}
          alCrear={async (datos) => {
            await manejarCrear(datos);
          }}
          alActualizar={async (idImagen, datos) => {
            await manejarActualizar(idImagen, datos);
          }}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setImagenEdicion(null);
            setModalFormularioAbierto(false);
          }}
        />
      </ModalFormulario>

      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={erroresFormulario.limpiar}
      />

      <ModalDetalleRegistro
        abierto={Boolean(imagenDetalle && propiedad)}
        titulo={
          imagenDetalle && propiedad
            ? `Imagen ${imagenDetalle.orden_imagen} de ${propiedad.codigo_publico_propiedad}`
            : 'Detalle imagen'
        }
        nombreArchivo={
          imagenDetalle && propiedad
            ? construirNombreArchivoImagen(
                propiedad.codigo_publico_propiedad,
                imagenDetalle,
              )
            : 'imagen-propiedad'
        }
        secciones={
          imagenDetalle && propiedad
            ? construirSeccionesDetalleImagen(propiedad, imagenDetalle)
            : []
        }
        alCerrar={() => setImagenDetalle(null)}
      />

      <ModalConfirmacion
        abierto={Boolean(imagenPortadaPendiente)}
        titulo="Cambiar imagen de portada"
        mensaje="La imagen de portada actual dejara de ser portada y sera reemplazada por la imagen seleccionada. Seguro que deseas continuar?"
        textoConfirmar="Cambiar portada"
        variante="secundario"
        cargando={procesando}
        alCancelar={() => setImagenPortadaPendiente(null)}
        alConfirmar={() => void confirmarPortada()}
      />

      <ModalConfirmacion
        abierto={Boolean(imagenEliminar)}
        titulo="Eliminar imagen"
        mensaje="Seguro que deseas eliminar este registro de forma permanente? Esta accion no se puede deshacer y podrias perder informacion relacionada."
        textoConfirmar="Eliminar"
        variante="peligro"
        cargando={procesando}
        alCancelar={() => setImagenEliminar(null)}
        alConfirmar={() => void confirmarEliminar()}
      />

      <ModalConfirmacion
        abierto={Boolean(movimientoPendiente)}
        titulo="Cambiar posicion de imagen"
        mensaje={
          movimientoPendiente
            ? `Seguro que deseas cambiar la imagen que actualmente esta en la posicion ${movimientoPendiente.posicionActual} a la posicion ${movimientoPendiente.posicionNueva}? Las demas imagenes se reordenaran automaticamente.`
            : ''
        }
        textoConfirmar="Cambiar posicion"
        variante="secundario"
        cargando={procesando}
        alCancelar={() => setMovimientoPendiente(null)}
        alConfirmar={() => void confirmarMovimientoImagen()}
      />
    </ContenedorPagina>
  );
}
