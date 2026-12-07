'use client';

import { useEffect, useState } from 'react';
import { CircleHelp, Plus, RefreshCcw } from 'lucide-react';
import { BarraBusqueda } from '@/src/components/comunes/BarraBusqueda';
import { Boton } from '@/src/components/comunes/Boton';
import { MensajeError } from '@/src/components/comunes/MensajeError';
import { SpinnerCarga } from '@/src/components/comunes/SpinnerCarga';
import { FormularioCambioContrasenia } from '@/src/components/formularios/FormularioCambioContrasenia';
import { FormularioUsuario } from '@/src/components/formularios/FormularioUsuario';
import { ContenedorPagina } from '@/src/components/layout/ContenedorPagina';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { Paginacion } from '@/src/components/paginacion/Paginacion';
import { TablaUsuarios } from '@/src/components/tablas/TablaUsuarios';
import { useAutenticacion } from '@/src/hooks/useAutenticacion';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import { puedeCambiarContraseniaUsuario } from '@/src/lib/auth/permisos';
import {
  construirEntregaRestablecimientoContrasenia,
  EntregaCredenciales,
  ReporteCredenciales,
} from '@/src/lib/utils/credenciales';
import {
  formatearEstadoRegistro,
  formatearFechaDetalle,
} from '@/src/lib/utils/detalle-registro';
import { obtenerMensajeError } from '@/src/lib/utils/errores';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';
import { abrirChatWhatsapp } from '@/src/lib/utils/whatsapp';
import {
  restablecerContraseniaUsuario,
} from '@/src/services/auth.service';
import { listarRoles } from '@/src/services/roles.service';
import {
  actualizarUsuario,
  archivarUsuario,
  crearUsuario,
  eliminarUsuario,
  listarUsuarios,
  reactivarUsuario,
} from '@/src/services/usuarios.service';
import { EstadoRegistro, MetadatosPaginacion } from '@/src/types/api.types';
import {
  RestablecerContraseniaPayload,
  RolSistema,
} from '@/src/types/auth.types';
import { Rol } from '@/src/types/roles.types';
import {
  ActualizarUsuarioPayload,
  CrearUsuarioPayload,
  Usuario,
} from '@/src/types/usuarios.types';

type AccionConfirmacion = 'archivar' | 'reactivar' | 'eliminar';

interface ConfirmacionPendiente {
  accion: AccionConfirmacion;
  usuario: Usuario;
}

const paginacionInicial: MetadatosPaginacion = {
  pagina: 1,
  limite: 10,
  total: 0,
  totalPaginas: 1,
  tieneAnterior: false,
  tieneSiguiente: false,
};

export default function UsuariosPage() {
  const { sesion } = useAutenticacion();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [paginacion, setPaginacion] =
    useState<MetadatosPaginacion>(paginacionInicial);
  const [usuarioEdicion, setUsuarioEdicion] = useState<Usuario | null>(null);
  const [usuarioDetalle, setUsuarioDetalle] = useState<Usuario | null>(null);
  const [usuarioContrasenia, setUsuarioContrasenia] = useState<Usuario | null>(
    null,
  );
  const [reporteCredenciales, setReporteCredenciales] =
    useState<ReporteCredenciales | null>(null);
  const [entregaPendiente, setEntregaPendiente] =
    useState<EntregaCredenciales | null>(null);
  const [reportePendiente, setReportePendiente] =
    useState<ReporteCredenciales | null>(null);
  const [confirmacion, setConfirmacion] =
    useState<ConfirmacionPendiente | null>(null);
  const [modalFormularioAbierto, setModalFormularioAbierto] = useState(false);
  const [ayudaCredencialesAbierta, setAyudaCredencialesAbierta] =
    useState(false);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [campoBusqueda, setCampoBusqueda] = useState('ci_empleado');
  const [estadoRegistro, setEstadoRegistro] =
    useState<EstadoRegistro>('activos');
  const erroresFormulario = useErroresFormulario();
  const puedeCrear = sesion.permisos.puede_crear_usuarios;
  const puedeEditar = sesion.permisos.puede_editar_usuarios;
  const puedeEliminar = sesion.permisos.puede_editar_usuarios;
  const puedeCambiarEstado = sesion.permisos.puede_editar_usuarios;

  async function cargarRolesDisponibles() {
    if (!puedeCrear) {
      setRoles([]);
      return true;
    }

    try {
      const respuesta = await listarRoles({
        pagina: 1,
        limite: 10,
        soloActivos: true,
      });
      setRoles(respuesta.registros);
      return true;
    } catch {
      setRoles([]);
      return false;
    }
  }

  async function cargarUsuarios(
    pagina = paginacion.pagina,
    busquedaActual = busqueda,
    campoBusquedaActual = campoBusqueda,
    estadoActual = estadoRegistro,
  ) {
    setCargando(true);
    setError(null);

    try {
      const respuesta = await listarUsuarios({
        pagina,
        limite: 10,
        busqueda: busquedaActual || undefined,
        campoBusqueda: campoBusquedaActual,
        estadoRegistro: estadoActual,
      });
      setUsuarios(respuesta.registros);
      setPaginacion(respuesta.paginacion);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(
          errorDesconocido,
          'No se pudo obtener la lista de usuarios',
        ),
      );
    } finally {
      setCargando(false);
    }
  }

  async function manejarCrear(datos: CrearUsuarioPayload) {
    try {
      await crearUsuario(datos);
      erroresFormulario.limpiar();
      setModalFormularioAbierto(false);
      await cargarUsuarios(1);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo crear el usuario',
      );
      throw errorDesconocido;
    }
  }

  async function manejarActualizar(
    idUsuario: string,
    datos: ActualizarUsuarioPayload,
  ) {
    try {
      await actualizarUsuario(idUsuario, datos);
      erroresFormulario.limpiar();
      setUsuarioEdicion(null);
      setModalFormularioAbierto(false);
      await cargarUsuarios(paginacion.pagina);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar el usuario',
      );
      throw errorDesconocido;
    }
  }

  async function manejarRestablecerContrasenia(
    datos: RestablecerContraseniaPayload,
  ) {
    if (!usuarioContrasenia) {
      return;
    }

    setProcesando(true);

    try {
      const sesionObjetivo = await restablecerContraseniaUsuario(
        usuarioContrasenia.id_usuario,
        datos,
      );
      erroresFormulario.limpiar();
      setUsuarioContrasenia(null);
      setEntregaPendiente(
        construirEntregaRestablecimientoContrasenia(
          sesion,
          sesionObjetivo,
          datos.contrasenia_nueva,
        ),
      );
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la contraseña',
      );
      throw errorDesconocido;
    } finally {
      setProcesando(false);
    }
  }

  function cerrarErrores() {
    erroresFormulario.limpiar();

    if (reportePendiente) {
      setReporteCredenciales(reportePendiente);
      setReportePendiente(null);
    }
  }

  function omitirWhatsapp() {
    if (!entregaPendiente) {
      return;
    }

    setReporteCredenciales(entregaPendiente.reporte);
    setEntregaPendiente(null);
  }

  function enviarWhatsapp() {
    if (!entregaPendiente) {
      return;
    }

    const seAbrio = abrirChatWhatsapp(
      entregaPendiente.telefonoDestino,
      entregaPendiente.mensajeWhatsapp,
    );
    const reporteActual = entregaPendiente.reporte;

    setEntregaPendiente(null);

    if (!seAbrio) {
      setReportePendiente(reporteActual);
      erroresFormulario.mostrar(
        new Error(
          'No se pudo abrir WhatsApp porque el usuario no tiene un numero valido con codigo de pais o el navegador bloqueo la ventana.',
        ),
        'No se pudo abrir WhatsApp',
      );
      return;
    }

    setReporteCredenciales(reporteActual);
  }

  async function confirmarAccion() {
    if (!confirmacion) {
      return;
    }

    setProcesando(true);

    try {
      if (confirmacion.accion === 'archivar') {
        await archivarUsuario(confirmacion.usuario.id_usuario);
      }

      if (confirmacion.accion === 'reactivar') {
        await reactivarUsuario(confirmacion.usuario.id_usuario);
      }

      if (confirmacion.accion === 'eliminar') {
        await eliminarUsuario(confirmacion.usuario.id_usuario);
      }

      setConfirmacion(null);
      await cargarUsuarios(paginacion.pagina);
    } catch (errorDesconocido) {
      setError(
        obtenerMensajeError(errorDesconocido, 'No se pudo completar la accion'),
      );
    } finally {
      setProcesando(false);
    }
  }

  async function abrirFormularioUsuario(usuario?: Usuario) {
    erroresFormulario.limpiar();

    if (!roles.length) {
      const rolesCargados = await cargarRolesDisponibles();

      if (!rolesCargados) {
        erroresFormulario.mostrar(
          new Error(
            'No se pudieron cargar los roles disponibles para gestionar usuarios',
          ),
          'No se pudieron cargar los roles disponibles',
        );
        return;
      }
    }

    setUsuarioEdicion(usuario ?? null);
    setModalFormularioAbierto(true);
  }

  useEffect(() => {
    async function cargarInicial() {
      try {
        await cargarUsuarios(1, '', 'ci_empleado', 'activos');

        if (puedeCrear) {
          await cargarRolesDisponibles();
        }
      } catch (errorDesconocido) {
        setError(
          obtenerMensajeError(
            errorDesconocido,
            'No se pudo obtener la informacion inicial de usuarios',
          ),
        );
        setCargando(false);
      }
    }

    void cargarInicial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puedeCrear]);

  return (
    <ContenedorPagina
      titulo="Usuarios"
      descripcion="Usuarios internos con generacion guiada de credenciales y filtros por estado."
      acciones={
        <>
          <Boton
            variante="fantasma"
            icono={<CircleHelp size={17} />}
            onClick={() => setAyudaCredencialesAbierta(true)}
            type="button"
          >
            Ayuda credenciales
          </Boton>
          {puedeCrear ? (
            <Boton
              icono={<Plus size={17} />}
              onClick={() => void abrirFormularioUsuario()}
              type="button"
            >
              Nuevo usuario
            </Boton>
          ) : null}
          <Boton
            variante="secundario"
            icono={<RefreshCcw size={17} />}
            onClick={() => {
              void (async () => {
                await cargarUsuarios(paginacion.pagina);

                if (puedeCrear) {
                  await cargarRolesDisponibles();
                }
              })();
            }}
            type="button"
          >
            Actualizar
          </Boton>
        </>
      }
    >
      <BarraBusqueda
        opciones={[
          { valor: 'ci_empleado', etiqueta: 'CI empleado' },
          { valor: 'usuario', etiqueta: 'Usuario' },
          { valor: 'id_rol', etiqueta: 'ID rol' },
          { valor: 'id_empleado', etiqueta: 'ID empleado' },
        ]}
        campoInicial="ci_empleado"
        estadoInicial="activos"
        mostrarFiltroEstado
        placeholder="Buscar usuario"
        alBuscar={(valor, campo, estado) => {
          const estadoActual = estado ?? 'activos';
          setBusqueda(valor);
          setCampoBusqueda(campo);
          setEstadoRegistro(estadoActual);
          void cargarUsuarios(1, valor, campo, estadoActual);
        }}
        alLimpiar={() => {
          setBusqueda('');
          setCampoBusqueda('ci_empleado');
          setEstadoRegistro('activos');
          void cargarUsuarios(1, '', 'ci_empleado', 'activos');
        }}
      />
      <section className="panel-informativo">
        <div>
          <span className="panel-informativo__eyebrow">Reglas de negocio</span>
          <h3>Gestion de usuarios y credenciales</h3>
          <p>
            Administrador o administradora puede acceder a todo el modulo. Broker puede gestionar
            usuarios y credenciales, pero no ingresa al apartado de roles.
            Secretaria o secretario puede revisar usuarios y solo restablecer contraseñas de
            cuentas con rol asesor o asesora. Cada cambio de contraseña genera un reporte
            exportable en PDF o TXT y puede abrir WhatsApp con un mensaje listo
            para enviar al numero registrado.
          </p>
        </div>
      </section>
      <section className="panel-tabla">
        {error ? <MensajeError mensaje={error} /> : null}
        {cargando ? (
          <SpinnerCarga texto="Cargando usuarios" />
        ) : (
          <>
            <TablaUsuarios
              usuarios={usuarios}
              puedeEditar={puedeEditar}
              puedeCambiarEstado={puedeCambiarEstado}
              puedeEliminar={puedeEliminar}
              puedeCambiarContrasenia={(usuario) =>
                puedeCambiarContraseniaUsuario(
                  sesion.rol,
                  usuario.rol?.nombre_rol as RolSistema | undefined,
                )
              }
              alVerDetalle={setUsuarioDetalle}
              alEditar={(usuario) => void abrirFormularioUsuario(usuario)}
              alCambiarEstado={(usuario) =>
                setConfirmacion({
                  accion: usuario.es_activo_usuario ? 'archivar' : 'reactivar',
                  usuario,
                })
              }
              alEliminar={(usuario) =>
                setConfirmacion({ accion: 'eliminar', usuario })
              }
              alCambiarContrasenia={(usuario) => {
                erroresFormulario.limpiar();
                setUsuarioContrasenia(usuario);
              }}
            />
            <Paginacion
              paginacion={paginacion}
              alCambiarPagina={(pagina) =>
                void cargarUsuarios(
                  pagina,
                  busqueda,
                  campoBusqueda,
                  estadoRegistro,
                )
              }
            />
          </>
        )}
      </section>
      <ModalFormulario
        abierto={modalFormularioAbierto && puedeCrear}
        titulo={usuarioEdicion ? 'Editar usuario' : 'Nuevo usuario'}
        descripcion="Asigna el empleado, selecciona el rol y revisa las credenciales generadas."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setUsuarioEdicion(null);
          setModalFormularioAbierto(false);
        }}
      >
        <FormularioUsuario
          key={usuarioEdicion?.id_usuario ?? 'nuevo'}
          usuarioEdicion={usuarioEdicion}
          roles={roles}
          alCrear={manejarCrear}
          alActualizar={manejarActualizar}
          alCancelarEdicion={() => {
            erroresFormulario.limpiar();
            setUsuarioEdicion(null);
            setModalFormularioAbierto(false);
          }}
        />
      </ModalFormulario>
      <ModalFormulario
        abierto={Boolean(usuarioContrasenia)}
        titulo={
          usuarioContrasenia
            ? `Actualizar contraseña de ${usuarioContrasenia.nombre_usuario}`
            : 'Actualizar contraseña'
        }
        descripcion="Define una nueva contraseña segura y luego descarga el reporte de credenciales."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setUsuarioContrasenia(null);
        }}
      >
        <FormularioCambioContrasenia
          modo="usuario"
          cargando={procesando}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setUsuarioContrasenia(null);
          }}
          alGuardar={async (datos) =>
            manejarRestablecerContrasenia(
              datos as RestablecerContraseniaPayload,
            )
          }
        />
      </ModalFormulario>
      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={cerrarErrores}
      />
      <ModalConfirmacion
        abierto={Boolean(entregaPendiente)}
        titulo="Enviar por WhatsApp"
        mensaje="Deseas abrir WhatsApp con el mensaje listo para enviar al numero registrado del usuario? Si prefieres, puedes continuar solo con el reporte exportable."
        textoCancelar="Solo reporte"
        textoConfirmar="Abrir WhatsApp"
        variante="secundario"
        alCancelar={omitirWhatsapp}
        alConfirmar={enviarWhatsapp}
      />
      <ModalDetalleRegistro
        abierto={ayudaCredencialesAbierta}
        titulo="Como se generan las credenciales"
        nombreArchivo="ayuda-credenciales-usuario"
        secciones={[
          {
            titulo: 'Usuario generado',
            items: [
              {
                etiqueta: 'Formula',
                valor:
                  'Primer nombre + primer apellido + CI del empleado, todo en mayusculas y sin espacios. Si el empleado ya tiene otra cuenta, se agrega el rol visible al final para mantener el usuario unico.',
              },
              {
                etiqueta: 'Ejemplo',
                valor:
                  'ADRIAN TORRES TANGO con CI 21212121 genera ADRIANTORRES21212121. Si luego se crea otra cuenta para otro rol, puede generarse ADRIANTORRES21212121BROKER.',
              },
              {
                etiqueta: 'Edicion',
                valor:
                  'El nombre de usuario se genera automaticamente y no se escribe manualmente al crear la cuenta.',
              },
            ],
          },
          {
            titulo: 'Contraseña inicial',
            items: [
              {
                etiqueta: 'Formula',
                valor:
                  'CI del empleado + nombre visible del rol en mayusculas. Si corresponde, el rol se adapta al sexo del empleado.',
              },
              {
                etiqueta: 'Ejemplo',
                valor:
                  'CI 21212121 con rol BROKER genera 21212121BROKER. CI 30303030 con rol SECRETARIO genera 30303030SECRETARIO.',
              },
              {
                etiqueta: 'Seguridad',
                valor:
                  'La contraseña se entrega como dato inicial, pero el backend guarda solo el hash protegido.',
              },
            ],
          },
          {
            titulo: 'Cambio posterior',
            items: [
              {
                etiqueta: 'Botón Contraseña',
                valor:
                  'La contraseña se cambia desde el botón separado Contraseña, no desde el formulario general.',
              },
              {
                etiqueta: 'Reporte',
                valor:
                  'Al restablecer una contraseña se genera un reporte para copiar, exportar o enviar por WhatsApp.',
              },
            ],
          },
        ]}
        alCerrar={() => setAyudaCredencialesAbierta(false)}
      />
      <ModalDetalleRegistro
        abierto={Boolean(reporteCredenciales)}
        titulo={reporteCredenciales?.titulo ?? 'Credenciales actualizadas'}
        nombreArchivo={reporteCredenciales?.nombreArchivo ?? 'credenciales'}
        secciones={reporteCredenciales?.secciones ?? []}
        alCerrar={() => setReporteCredenciales(null)}
      />
      <ModalDetalleRegistro
        abierto={Boolean(usuarioDetalle)}
        titulo={
          usuarioDetalle
            ? `Usuario ${usuarioDetalle.nombre_usuario}`
            : 'Detalle usuario'
        }
        nombreArchivo={
          usuarioDetalle
            ? `usuario-${usuarioDetalle.nombre_usuario.toLowerCase()}`
            : 'usuario'
        }
        secciones={
          usuarioDetalle
            ? [
                {
                  titulo: 'Datos principales',
                  items: [
                    {
                      etiqueta: 'Usuario',
                      valor: usuarioDetalle.nombre_usuario,
                    },
                    {
                      etiqueta: 'Empleado',
                      valor: usuarioDetalle.empleado
                        ? `${usuarioDetalle.empleado.ci_empleado} - ${usuarioDetalle.empleado.nombres_completo_empleado} ${usuarioDetalle.empleado.apellidos_completo_empleado}`
                        : 'Sin dato',
                    },
                    {
                      etiqueta: 'Rol',
                      valor: formatearRolPorSexo(
                        usuarioDetalle.rol?.nombre_rol ??
                          `Rol ${usuarioDetalle.id_rol}`,
                        usuarioDetalle.empleado?.sexo_empleado,
                      ),
                    },
                    {
                      etiqueta: 'Ultima sesion',
                      valor: formatearFechaDetalle(
                        usuarioDetalle.ultima_sesion_usuario,
                      ),
                    },
                  ],
                },
                {
                  titulo: 'Estado y auditoria',
                  items: [
                    {
                      etiqueta: 'Estado',
                      valor: formatearEstadoRegistro(
                        usuarioDetalle.es_activo_usuario,
                      ),
                    },
                    {
                      etiqueta: 'Creado',
                      valor: formatearFechaDetalle(usuarioDetalle.created_at),
                    },
                    {
                      etiqueta: 'Actualizado',
                      valor: formatearFechaDetalle(usuarioDetalle.updated_at),
                    },
                    {
                      etiqueta: 'Archivado',
                      valor: formatearFechaDetalle(usuarioDetalle.deleted_at),
                    },
                  ],
                },
              ]
            : []
        }
        alCerrar={() => setUsuarioDetalle(null)}
      />
      <ModalConfirmacion
        abierto={Boolean(confirmacion)}
        titulo={
          confirmacion?.accion === 'archivar'
            ? 'Archivar usuario'
            : confirmacion?.accion === 'reactivar'
              ? 'Reactivar usuario'
              : 'Eliminar usuario'
        }
        mensaje={
          confirmacion?.accion === 'archivar'
            ? 'Seguro que deseas archivar este registro? Dejara de estar disponible en las listas activas, pero se conservara el historial.'
            : confirmacion?.accion === 'reactivar'
              ? 'Seguro que deseas reactivar este registro? Volvera a mostrarse en las listas activas.'
              : 'Seguro que deseas eliminar este registro de forma permanente? Esta accion no se puede deshacer y podrias perder informacion relacionada.'
        }
        textoConfirmar={
          confirmacion?.accion === 'archivar'
            ? 'Archivar'
            : confirmacion?.accion === 'reactivar'
              ? 'Reactivar'
              : 'Eliminar'
        }
        variante={
          confirmacion?.accion === 'eliminar' ? 'peligro' : 'secundario'
        }
        cargando={procesando}
        alCancelar={() => setConfirmacion(null)}
        alConfirmar={confirmarAccion}
      />
    </ContenedorPagina>
  );
}
