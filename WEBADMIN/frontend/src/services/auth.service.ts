import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ActualizarFotoPerfilPayload,
  CambiarContraseniaPayload,
  IniciarSesionPayload,
  RestablecerContraseniaPayload,
  SesionActiva,
} from '@/src/types/auth.types';

function construirFormularioFotoPerfil(datos: ActualizarFotoPerfilPayload) {
  const formulario = new FormData();
  formulario.append('archivo', datos.archivo);
  return formulario;
}

export function iniciarSesion(datos: IniciarSesionPayload) {
  return solicitarApi<SesionActiva, IniciarSesionPayload>(
    '/auth/iniciar-sesion',
    {
      metodo: 'POST',
      cuerpo: datos,
    },
  );
}

export function cerrarSesion() {
  return solicitarApi<{ sesion_cerrada: boolean }>('/auth/cerrar-sesion', {
    metodo: 'POST',
  });
}

export function obtenerPerfilSesion() {
  return solicitarApi<SesionActiva>('/auth/perfil');
}

export function cambiarContraseniaPropia(datos: CambiarContraseniaPayload) {
  return solicitarApi<SesionActiva, CambiarContraseniaPayload>(
    '/auth/cambiar-contrasenia',
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function actualizarFotoPerfil(datos: ActualizarFotoPerfilPayload) {
  return solicitarApi<SesionActiva, FormData>('/auth/perfil/foto', {
    metodo: 'PATCH',
    cuerpo: construirFormularioFotoPerfil(datos),
  });
}

export function eliminarFotoPerfil() {
  return solicitarApi<SesionActiva>('/auth/perfil/foto', {
    metodo: 'DELETE',
  });
}

export function restablecerContraseniaUsuario(
  idUsuario: string,
  datos: RestablecerContraseniaPayload,
) {
  return solicitarApi<SesionActiva, RestablecerContraseniaPayload>(
    `/auth/usuarios/${idUsuario}/restablecer-contrasenia`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}
