'use client';

import { useState } from 'react';
import {
  KeyRound,
  LogOut,
  Maximize2,
  Minimize2,
  PencilLine,
} from 'lucide-react';
import { AvatarUsuario } from '@/src/components/comunes/AvatarUsuario';
import { Boton } from '@/src/components/comunes/Boton';
import { FormularioCambioContrasenia } from '@/src/components/formularios/FormularioCambioContrasenia';
import { FormularioPerfilUsuario } from '@/src/components/formularios/FormularioPerfilUsuario';
import { ModalCierreSesion } from '@/src/components/layout/ModalCierreSesion';
import { ModalConfirmacion } from '@/src/components/modales/ModalConfirmacion';
import { ModalDetalleRegistro } from '@/src/components/modales/ModalDetalleRegistro';
import { ModalErroresFormulario } from '@/src/components/modales/ModalErroresFormulario';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import { useAutenticacion } from '@/src/hooks/useAutenticacion';
import { useCierreSesionConfirmado } from '@/src/hooks/useCierreSesionConfirmado';
import { useErroresFormulario } from '@/src/hooks/useErroresFormulario';
import {
  construirEntregaContraseniaPropia,
  EntregaCredenciales,
  ReporteCredenciales,
} from '@/src/lib/utils/credenciales';
import { formatearRolPorSexo } from '@/src/lib/utils/roles';
import { abrirChatWhatsapp } from '@/src/lib/utils/whatsapp';
import {
  actualizarFotoPerfil,
  cambiarContraseniaPropia,
  eliminarFotoPerfil,
} from '@/src/services/auth.service';
import {
  ActualizarFotoPerfilPayload,
  CambiarContraseniaPayload,
} from '@/src/types/auth.types';

export function Encabezado() {
  const { sesion, actualizarSesion } = useAutenticacion();
  const erroresFormulario = useErroresFormulario();
  const {
    modalCierreSesionAbierto,
    cerrandoSesion,
    solicitarCierreSesion,
    cancelarCierreSesion,
    confirmarCierreSesion,
  } = useCierreSesionConfirmado();
  const [perfilCompacto, setPerfilCompacto] = useState(false);
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);
  const [modalContraseniaAbierto, setModalContraseniaAbierto] = useState(false);
  const [confirmarEliminarFoto, setConfirmarEliminarFoto] = useState(false);
  const [guardandoContrasenia, setGuardandoContrasenia] = useState(false);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [eliminandoFoto, setEliminandoFoto] = useState(false);
  const [reporte, setReporte] = useState<ReporteCredenciales | null>(null);
  const [entregaPendiente, setEntregaPendiente] =
    useState<EntregaCredenciales | null>(null);
  const [reportePendiente, setReportePendiente] =
    useState<ReporteCredenciales | null>(null);
  const fechaActual = new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: process.env.NEXT_PUBLIC_ZONA_HORARIA ?? 'America/La_Paz',
  }).format(new Date());
  const rolVisible = formatearRolPorSexo(sesion.rol, sesion.sexo_empleado);

  async function manejarGuardarContrasenia(
    datos: CambiarContraseniaPayload,
  ) {
    setGuardandoContrasenia(true);

    try {
      const sesionActualizada = await cambiarContraseniaPropia(datos);
      actualizarSesion(sesionActualizada);
      setModalContraseniaAbierto(false);
      erroresFormulario.limpiar();
      setEntregaPendiente(
        construirEntregaContraseniaPropia(
          sesionActualizada,
          datos.contrasenia_actual,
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
      setGuardandoContrasenia(false);
    }
  }

  async function manejarGuardarFoto(
    datos: ActualizarFotoPerfilPayload,
  ) {
    setGuardandoFoto(true);

    try {
      const sesionActualizada = await actualizarFotoPerfil(datos);
      actualizarSesion(sesionActualizada);
      erroresFormulario.limpiar();
      setModalPerfilAbierto(false);
    } catch (errorDesconocido) {
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo actualizar la foto del perfil',
      );
      throw errorDesconocido;
    } finally {
      setGuardandoFoto(false);
    }
  }

  async function manejarEliminarFoto() {
    setEliminandoFoto(true);

    try {
      const sesionActualizada = await eliminarFotoPerfil();
      actualizarSesion(sesionActualizada);
      setConfirmarEliminarFoto(false);
      setModalPerfilAbierto(false);
      erroresFormulario.limpiar();
    } catch (errorDesconocido) {
      setConfirmarEliminarFoto(false);
      erroresFormulario.mostrar(
        errorDesconocido,
        'No se pudo quitar la foto del perfil',
      );
    } finally {
      setEliminandoFoto(false);
    }
  }

  function cerrarErrores() {
    erroresFormulario.limpiar();

    if (reportePendiente) {
      setReporte(reportePendiente);
      setReportePendiente(null);
    }
  }

  function omitirWhatsapp() {
    if (!entregaPendiente) {
      return;
    }

    setReporte(entregaPendiente.reporte);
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
          'No se pudo abrir WhatsApp porque no existe un numero valido con codigo de pais o el navegador bloqueo la ventana.',
        ),
        'No se pudo abrir WhatsApp',
      );
      return;
    }

    setReporte(reporteActual);
  }

  return (
    <>
      <header className="encabezado">
        <div>
          <span className="encabezado__eyebrow">Panel administrativo</span>
          <h1>Agencia inmobiliaria</h1>
        </div>
        <div
          className={`encabezado__usuario ${
            perfilCompacto ? 'encabezado__usuario--compacto' : ''
          }`}
        >
          <button
            className="encabezado__usuario-toggle"
            type="button"
            aria-label={perfilCompacto ? 'Expandir perfil' : 'Compactar perfil'}
            title={perfilCompacto ? 'Expandir perfil' : 'Compactar perfil'}
            onClick={() => setPerfilCompacto((actual) => !actual)}
          >
            {perfilCompacto ? (
              <Maximize2 size={16} aria-hidden="true" />
            ) : (
              <Minimize2 size={16} aria-hidden="true" />
            )}
          </button>
          <AvatarUsuario
            nombre={sesion.nombre_completo}
            url={sesion.url_foto_usuario}
            tamano={perfilCompacto ? 76 : 108}
          />
          <div className="encabezado__usuario-contenido">
            <span className="encabezado__usuario-fecha">{fechaActual}</span>
            <strong>{sesion.nombre_completo}</strong>
            <small>
              {rolVisible} / {sesion.nombre_usuario}
            </small>
            <div className="encabezado__usuario-meta">
              <span>CI {sesion.ci_empleado}</span>
              <span>{sesion.correo_electronico_empleado ?? 'Sin correo'}</span>
            </div>
            <div className="encabezado__usuario-acciones">
              <Boton
                type="button"
                variante="secundario"
                icono={<PencilLine size={16} />}
                onClick={() => {
                  erroresFormulario.limpiar();
                  setModalPerfilAbierto(true);
                }}
              >
                Editar informacion
              </Boton>
              <Boton
                type="button"
                variante="fantasma"
                icono={<KeyRound size={16} />}
                onClick={() => {
                  erroresFormulario.limpiar();
                  setModalContraseniaAbierto(true);
                }}
              >
                Cambiar contraseña
              </Boton>
              <Boton
                type="button"
                variante="peligro"
                icono={<LogOut size={16} />}
                cargando={cerrandoSesion}
                onClick={solicitarCierreSesion}
              >
                Cerrar sesión
              </Boton>
            </div>
          </div>
        </div>
      </header>
      <ModalFormulario
        abierto={modalPerfilAbierto}
        titulo="Mi perfil administrativo"
        descripcion="Administra tu foto publica y revisa la informacion principal de tu cuenta activa."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setModalPerfilAbierto(false);
        }}
      >
        <FormularioPerfilUsuario
          sesion={sesion}
          cargando={guardandoFoto}
          quitandoFoto={eliminandoFoto}
          alGuardar={manejarGuardarFoto}
          alSolicitarEliminarFoto={() => setConfirmarEliminarFoto(true)}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setModalPerfilAbierto(false);
          }}
        />
      </ModalFormulario>
      <ModalFormulario
        abierto={modalContraseniaAbierto}
        titulo="Actualizar mi contraseña"
        descripcion="Ingresa tu contraseña actual y define una nueva credencial segura."
        alCerrar={() => {
          erroresFormulario.limpiar();
          setModalContraseniaAbierto(false);
        }}
      >
        <FormularioCambioContrasenia
          modo="propia"
          cargando={guardandoContrasenia}
          alCancelar={() => {
            erroresFormulario.limpiar();
            setModalContraseniaAbierto(false);
          }}
          alGuardar={async (datos) =>
            manejarGuardarContrasenia(datos as CambiarContraseniaPayload)
          }
        />
      </ModalFormulario>
      <ModalErroresFormulario
        abierto={erroresFormulario.abierto}
        mensaje={erroresFormulario.mensaje}
        errores={erroresFormulario.errores}
        alCerrar={cerrarErrores}
      />
      <ModalCierreSesion
        abierto={modalCierreSesionAbierto}
        cargando={cerrandoSesion}
        alCancelar={cancelarCierreSesion}
        alConfirmar={() => void confirmarCierreSesion()}
      />
      <ModalConfirmacion
        abierto={confirmarEliminarFoto}
        titulo="Quitar foto de perfil"
        mensaje="Seguro que deseas quitar tu foto de perfil? El sistema volvera a mostrar el avatar predeterminado hasta que subas una nueva imagen."
        textoCancelar="Conservar foto"
        textoConfirmar="Quitar foto"
        variante="peligro"
        cargando={eliminandoFoto}
        alCancelar={() => setConfirmarEliminarFoto(false)}
        alConfirmar={() => void manejarEliminarFoto()}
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
        abierto={Boolean(reporte)}
        titulo={reporte?.titulo ?? 'Credenciales actualizadas'}
        nombreArchivo={reporte?.nombreArchivo ?? 'credenciales'}
        secciones={reporte?.secciones ?? []}
        alCerrar={() => setReporte(null)}
      />
    </>
  );
}
