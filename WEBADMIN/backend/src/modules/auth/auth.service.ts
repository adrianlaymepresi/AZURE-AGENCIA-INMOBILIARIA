import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { Response } from 'express';
import { SupabaseService } from '../../common/database/supabase.service';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import {
  ROLES_SISTEMA,
  ROLES_WEBADMIN,
  RolSistema,
} from '../../common/constants/roles.constant';
import { ApiException } from '../../common/exceptions/api.exception';
import { UsuarioJwt } from '../../common/interfaces/usuario-jwt.interface';
import {
  compararContrasenia,
  hashearContrasenia,
} from '../../common/utils/bcrypt.util';
import {
  ArchivoSubido,
  LIMITE_IMAGEN_PERFIL_MOVIL_BYTES,
  obtenerExtensionArchivo,
  validarArchivoImagen,
} from '../../common/utils/archivos.util';
import {
  escribirCookiesAutenticacion,
  limpiarCookiesAutenticacion,
} from '../../common/utils/cookies.util';
import { crearJwtHs256, verificarJwtHs256 } from '../../common/utils/jwt.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { AuthRepository } from './auth.repository';
import { CambiarContraseniaDto } from './dto/cambiar-contrasenia.dto';
import { IniciarSesionDto } from './dto/iniciar-sesion.dto';
import { RefrescarSesionMovilDto } from './dto/refrescar-sesion-movil.dto';
import { RestablecerContraseniaDto } from './dto/restablecer-contrasenia.dto';
import {
  RefreshTokenPayload,
  SesionActiva,
  SesionMovilActiva,
  TokensAutenticacion,
  UsuarioAutenticacion,
} from './interfaces/sesion-activa.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async iniciarSesion(iniciarSesionDto: IniciarSesionDto, respuesta: Response) {
    const usuario = await this.autenticarUsuario(iniciarSesionDto);
    this.validarAccesoWebadmin(usuario);
    const usuarioActualizado = await this.registrarSesionActiva(usuario);
    const tokens = this.generarTokensAutenticacion(usuarioActualizado);

    escribirCookiesAutenticacion(
      respuesta,
      this.configService,
      tokens,
    );

    return {
      mensaje: MENSAJES.SESION_INICIADA,
      datos: this.construirUsuarioRespuesta(usuarioActualizado),
    };
  }

  async iniciarSesionMovil(
    iniciarSesionDto: IniciarSesionDto,
  ): Promise<{ mensaje: string; datos: SesionMovilActiva }> {
    const usuario = await this.autenticarUsuario(iniciarSesionDto);
    this.validarAccesoMovil(usuario);
    const usuarioActualizado = await this.registrarSesionActiva(usuario);
    const tokens = this.generarTokensAutenticacion(usuarioActualizado);

    return {
      mensaje: MENSAJES.SESION_INICIADA,
      datos: {
        ...tokens,
        usuario: this.construirUsuarioRespuesta(usuarioActualizado),
      },
    };
  }

  cerrarSesion(respuesta: Response) {
    limpiarCookiesAutenticacion(respuesta, this.configService);

    return {
      mensaje: MENSAJES.SESION_CERRADA,
      datos: { sesion_cerrada: true },
    };
  }

  async refrescarSesionWeb(respuesta: Response, tokenRefresco?: string) {
    const usuario = await this.obtenerUsuarioDesdeTokenRefresco(tokenRefresco);
    this.validarAccesoWebadmin(usuario);
    const tokens = this.generarTokensAutenticacion(usuario);

    escribirCookiesAutenticacion(respuesta, this.configService, tokens);

    return {
      mensaje: MENSAJES.SESION_RENOVADA,
      datos: this.construirUsuarioRespuesta(usuario),
    };
  }

  async refrescarSesionMovil(
    refrescarSesionMovilDto: RefrescarSesionMovilDto,
  ): Promise<{ mensaje: string; datos: SesionMovilActiva }> {
    const usuario = await this.obtenerUsuarioDesdeTokenRefresco(
      refrescarSesionMovilDto.token_refresco,
    );
    this.validarAccesoMovil(usuario);
    const tokens = this.generarTokensAutenticacion(usuario);

    return {
      mensaje: MENSAJES.SESION_RENOVADA,
      datos: {
        ...tokens,
        usuario: this.construirUsuarioRespuesta(usuario),
      },
    };
  }

  async obtenerPerfil(usuarioJwt: UsuarioJwt) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoWebadmin(usuario);
    return { datos: this.construirUsuarioRespuesta(usuario) };
  }

  async obtenerPerfilMovil(usuarioJwt: UsuarioJwt) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoMovil(usuario);
    return { datos: this.construirUsuarioRespuesta(usuario) };
  }

  async cambiarContraseniaPropia(
    usuarioJwt: UsuarioJwt,
    cambiarContraseniaDto: CambiarContraseniaDto,
  ) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoWebadmin(usuario);
    return this.actualizarContraseniaUsuario(usuario, cambiarContraseniaDto);
  }

  async cambiarContraseniaMovil(
    usuarioJwt: UsuarioJwt,
    cambiarContraseniaDto: CambiarContraseniaDto,
  ) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoMovil(usuario);
    return this.actualizarContraseniaUsuario(usuario, cambiarContraseniaDto);
  }

  async actualizarFotoPerfil(usuarioJwt: UsuarioJwt, archivo?: ArchivoSubido) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoWebadmin(usuario);
    return this.actualizarFotoPerfilUsuario(usuario, archivo);
  }

  async actualizarFotoPerfilMovil(
    usuarioJwt: UsuarioJwt,
    archivo?: ArchivoSubido,
  ) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoMovil(usuario);
    return this.actualizarFotoPerfilUsuario(
      usuario,
      archivo,
      LIMITE_IMAGEN_PERFIL_MOVIL_BYTES,
    );
  }

  private async actualizarContraseniaUsuario(
    usuario: UsuarioAutenticacion,
    cambiarContraseniaDto: CambiarContraseniaDto,
  ) {
    this.validarCoincidenciaContrasenias(
      cambiarContraseniaDto.contrasenia_nueva,
      cambiarContraseniaDto.confirmar_contrasenia_nueva,
      'confirmar_contrasenia_nueva',
    );

    const contraseniaActualValida = await compararContrasenia(
      cambiarContraseniaDto.contrasenia_actual,
      usuario.contrasenia_usuario,
    );

    if (!contraseniaActualValida) {
      throw ApiException.solicitudInvalida(
        'La contrasenia actual no es correcta',
        crearErrorCampo(
          'contrasenia_actual',
          'La contrasenia actual no es correcta',
        ),
      );
    }

    await this.validarContraseniaNuevaDiferente(
      cambiarContraseniaDto.contrasenia_nueva,
      usuario.contrasenia_usuario,
    );

    await this.authRepository.actualizarDatosSesion(usuario.id_usuario, {
      contrasenia_usuario: await hashearContrasenia(
        cambiarContraseniaDto.contrasenia_nueva,
      ),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.CONTRASENIA_ACTUALIZADA,
      datos: this.construirUsuarioRespuesta(
        await this.authRepository.obtenerParaSesion(usuario.id_usuario),
      ),
    };
  }

  private async actualizarFotoPerfilUsuario(
    usuario: UsuarioAutenticacion,
    archivo?: ArchivoSubido,
    limiteBytes?: number,
  ) {
    validarArchivoImagen(archivo, true, limiteBytes);

    const archivoFoto = archivo as ArchivoSubido;
    const bucket = this.obtenerBucketImagenesUsuarios();
    const rutaArchivo = this.construirRutaFotoPerfil(
      usuario.id_usuario,
      archivoFoto,
    );
    const urlFoto = await this.subirFotoPerfil(
      bucket,
      rutaArchivo,
      archivoFoto,
    );
    const ahora = new Date().toISOString();

    try {
      await this.authRepository.actualizarDatosSesion(usuario.id_usuario, {
        nombre_bucket_foto_usuario: bucket,
        ruta_foto_usuario: rutaArchivo,
        url_foto_usuario: urlFoto,
        tipo_mime_foto_usuario: archivoFoto.mimetype,
        tamano_bytes_foto_usuario: archivoFoto.size,
        fecha_actualizacion_foto_usuario: ahora,
        updated_at: ahora,
      });
    } catch (error) {
      await this.eliminarFotoPerfilStorage(bucket, rutaArchivo, true);
      throw error;
    }

    if (usuario.nombre_bucket_foto_usuario && usuario.ruta_foto_usuario) {
      await this.eliminarFotoPerfilStorage(
        usuario.nombre_bucket_foto_usuario,
        usuario.ruta_foto_usuario,
        true,
      );
    }

    return {
      mensaje: 'Foto de perfil actualizada correctamente',
      datos: this.construirUsuarioRespuesta(
        await this.authRepository.obtenerParaSesion(usuario.id_usuario),
      ),
    };
  }

  async eliminarFotoPerfil(usuarioJwt: UsuarioJwt) {
    const usuario = await this.authRepository.obtenerParaSesion(usuarioJwt.sub);
    this.validarAccesoWebadmin(usuario);

    if (usuario.nombre_bucket_foto_usuario && usuario.ruta_foto_usuario) {
      await this.eliminarFotoPerfilStorage(
        usuario.nombre_bucket_foto_usuario,
        usuario.ruta_foto_usuario,
      );
    }

    await this.authRepository.actualizarDatosSesion(usuario.id_usuario, {
      nombre_bucket_foto_usuario: null,
      ruta_foto_usuario: null,
      url_foto_usuario: null,
      tipo_mime_foto_usuario: null,
      tamano_bytes_foto_usuario: null,
      fecha_actualizacion_foto_usuario: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: 'Foto de perfil eliminada correctamente',
      datos: this.construirUsuarioRespuesta(
        await this.authRepository.obtenerParaSesion(usuario.id_usuario),
      ),
    };
  }

  async restablecerContraseniaUsuario(
    actor: UsuarioJwt,
    idUsuarioObjetivo: string,
    restablecerContraseniaDto: RestablecerContraseniaDto,
  ) {
    const usuarioActor = await this.authRepository.obtenerParaSesion(actor.sub);
    this.validarAccesoWebadmin(usuarioActor);

    const usuarioObjetivo =
      await this.authRepository.obtenerParaSesion(idUsuarioObjetivo);

    this.validarPermisoRestablecerContrasenia(
      usuarioActor.rol?.nombre_rol,
      usuarioObjetivo.rol?.nombre_rol,
    );
    this.validarCoincidenciaContrasenias(
      restablecerContraseniaDto.contrasenia_nueva,
      restablecerContraseniaDto.confirmar_contrasenia_nueva,
      'confirmar_contrasenia_nueva',
    );
    await this.validarContraseniaNuevaDiferente(
      restablecerContraseniaDto.contrasenia_nueva,
      usuarioObjetivo.contrasenia_usuario,
    );

    await this.authRepository.actualizarDatosSesion(idUsuarioObjetivo, {
      contrasenia_usuario: await hashearContrasenia(
        restablecerContraseniaDto.contrasenia_nueva,
      ),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.CONTRASENIA_ACTUALIZADA,
      datos: this.construirUsuarioRespuesta(
        await this.authRepository.obtenerParaSesion(idUsuarioObjetivo),
      ),
    };
  }

  private async registrarSesionActiva(usuario: UsuarioAutenticacion) {
    const ahora = new Date().toISOString();

    await this.authRepository.actualizarUltimaSesion(usuario.id_usuario, ahora);

    return {
      ...usuario,
      ultima_sesion_usuario: ahora,
    };
  }

  private construirUsuarioRespuesta(
    usuario: UsuarioAutenticacion,
  ): SesionActiva {
    const rol = usuario.rol?.nombre_rol ?? ROLES_SISTEMA.ASESOR;
    const nombreCompleto = [
      usuario.empleado?.nombres_completo_empleado ?? '',
      usuario.empleado?.apellidos_completo_empleado ?? '',
    ]
      .join(' ')
      .trim();

    return {
      id_usuario: usuario.id_usuario,
      nombre_usuario: usuario.nombre_usuario,
      nombre_completo: nombreCompleto,
      ci_empleado: usuario.empleado?.ci_empleado ?? '',
      sexo_empleado: usuario.empleado?.sexo_empleado ?? '0',
      rol,
      ultima_sesion_usuario: usuario.ultima_sesion_usuario,
      url_foto_usuario: usuario.url_foto_usuario,
      tipo_mime_foto_usuario: usuario.tipo_mime_foto_usuario,
      tamano_bytes_foto_usuario: usuario.tamano_bytes_foto_usuario,
      fecha_actualizacion_foto_usuario:
        usuario.fecha_actualizacion_foto_usuario,
      telefono_empleado: usuario.empleado?.telefono_empleado ?? null,
      correo_electronico_empleado:
        usuario.empleado?.correo_electronico_empleado ?? null,
      permisos: {
        puede_ver_roles: rol === ROLES_SISTEMA.ADMINISTRADOR,
        puede_ver_empleados:
          rol === ROLES_SISTEMA.ADMINISTRADOR || rol === ROLES_SISTEMA.BROKER,
        puede_crear_usuarios:
          rol === ROLES_SISTEMA.ADMINISTRADOR || rol === ROLES_SISTEMA.BROKER,
        puede_editar_usuarios:
          rol === ROLES_SISTEMA.ADMINISTRADOR || rol === ROLES_SISTEMA.BROKER,
        puede_cambiar_contrasenias:
          rol === ROLES_SISTEMA.ADMINISTRADOR ||
          rol === ROLES_SISTEMA.BROKER ||
          rol === ROLES_SISTEMA.SECRETARIA,
        solo_cambiar_contrasenias_asesor: rol === ROLES_SISTEMA.SECRETARIA,
      },
    };
  }

  private async autenticarUsuario(iniciarSesionDto: IniciarSesionDto) {
    const nombreUsuario = iniciarSesionDto.nombre_usuario.trim().toUpperCase();
    const usuario =
      await this.authRepository.buscarUsuarioPorNombreUsuario(nombreUsuario);

    if (!usuario) {
      throw ApiException.noAutorizado('Usuario o contrasenia incorrectos');
    }

    const contraseniaValida = await compararContrasenia(
      iniciarSesionDto.contrasenia,
      usuario.contrasenia_usuario,
    );

    if (!contraseniaValida) {
      throw ApiException.noAutorizado('Usuario o contrasenia incorrectos');
    }

    return usuario;
  }

  private generarTokensAutenticacion(
    usuario: UsuarioAutenticacion,
  ): TokensAutenticacion {
    return {
      token_acceso: this.generarTokenAcceso(usuario),
      token_refresco: this.generarTokenRefresco(usuario),
    };
  }

  private generarTokenAcceso(usuario: UsuarioAutenticacion) {
    const secreto = this.configService.get<string>('entorno.jwt.accessSecret');
    const expiresIn =
      this.configService.get<string>('entorno.jwt.accessExpiresIn') ?? '30m';

    if (!secreto) {
      throw ApiException.solicitudInvalida(
        'La configuracion de autenticacion esta incompleta',
      );
    }

    const empleado = usuario.empleado;
    const rol = usuario.rol;

    if (!empleado || !rol?.nombre_rol) {
      throw ApiException.noAutorizado(MENSAJES.NO_AUTORIZADO);
    }

    return crearJwtHs256<UsuarioJwt>(
      {
        sub: usuario.id_usuario,
        id_usuario: usuario.id_usuario,
        id_empleado: empleado.id_empleado,
        nombre_usuario: usuario.nombre_usuario,
        id_rol: rol.id_rol,
        nombre_rol: rol.nombre_rol,
      },
      secreto,
      expiresIn,
    );
  }

  private generarTokenRefresco(usuario: UsuarioAutenticacion) {
    const secreto = this.configService.get<string>('entorno.jwt.refreshSecret');
    const expiresIn =
      this.configService.get<string>('entorno.jwt.refreshExpiresIn') ?? '1d';

    if (!secreto) {
      throw ApiException.solicitudInvalida(
        'La configuracion de autenticacion esta incompleta',
      );
    }

    return crearJwtHs256<RefreshTokenPayload>(
      {
        sub: usuario.id_usuario,
        tipo: 'refresh',
      },
      secreto,
      expiresIn,
    );
  }

  private validarRefreshToken(tokenRefresco?: string) {
    const secreto = this.configService.get<string>('entorno.jwt.refreshSecret');

    if (!tokenRefresco || !secreto) {
      throw ApiException.noAutorizado(
        'La sesion expiro. Inicia sesion nuevamente',
      );
    }

    const payload = verificarJwtHs256<RefreshTokenPayload>(
      tokenRefresco,
      secreto,
    );

    if (!payload || payload.tipo !== 'refresh' || !payload.sub) {
      throw ApiException.noAutorizado(
        'La sesion expiro. Inicia sesion nuevamente',
      );
    }

    return payload;
  }

  private async obtenerUsuarioDesdeTokenRefresco(tokenRefresco?: string) {
    const payload = this.validarRefreshToken(tokenRefresco);
    const usuario = await this.authRepository.buscarUsuarioPorId(payload.sub);

    if (!usuario) {
      throw ApiException.noAutorizado(
        'La sesion expiro. Inicia sesion nuevamente',
      );
    }

    return usuario;
  }

  private validarAccesoWebadmin(usuario: UsuarioAutenticacion) {
    if (
      !usuario.es_activo_usuario ||
      usuario.deleted_at ||
      !usuario.empleado?.es_activo_empleado ||
      usuario.empleado.deleted_at ||
      !usuario.rol?.es_activo_rol ||
      !usuario.rol?.nombre_rol ||
      !ROLES_WEBADMIN.includes(
        usuario.rol.nombre_rol as (typeof ROLES_WEBADMIN)[number],
      )
    ) {
      throw ApiException.noAutorizado(
        'Tu usuario no tiene acceso a la WEBADMIN',
      );
    }
  }

  private validarAccesoMovil(usuario: UsuarioAutenticacion) {
    if (
      !usuario.es_activo_usuario ||
      usuario.deleted_at ||
      !usuario.empleado?.es_activo_empleado ||
      usuario.empleado.deleted_at ||
      !usuario.rol?.es_activo_rol ||
      usuario.rol?.nombre_rol !== ROLES_SISTEMA.ASESOR
    ) {
      throw ApiException.noAutorizado(
        'Tu usuario no tiene acceso a la aplicacion movil',
      );
    }
  }

  private validarCoincidenciaContrasenias(
    contraseniaNueva: string,
    confirmacion: string,
    campo: string,
  ) {
    if (contraseniaNueva === confirmacion) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'La confirmacion de la contrasenia no coincide',
      crearErrorCampo(campo, 'La confirmacion de la contrasenia no coincide'),
    );
  }

  private async validarContraseniaNuevaDiferente(
    contraseniaNueva: string,
    contraseniaActualHasheada: string,
  ) {
    const esLaMisma = await compararContrasenia(
      contraseniaNueva,
      contraseniaActualHasheada,
    );

    if (!esLaMisma) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'La nueva contrasenia debe ser diferente a la actual',
      crearErrorCampo(
        'contrasenia_nueva',
        'La nueva contrasenia debe ser diferente a la actual',
      ),
    );
  }

  private validarPermisoRestablecerContrasenia(
    rolActor?: RolSistema,
    rolObjetivo?: RolSistema,
  ) {
    if (
      rolActor === ROLES_SISTEMA.ADMINISTRADOR ||
      rolActor === ROLES_SISTEMA.BROKER
    ) {
      return;
    }

    if (
      rolActor === ROLES_SISTEMA.SECRETARIA &&
      rolObjetivo === ROLES_SISTEMA.ASESOR
    ) {
      return;
    }

    throw ApiException.prohibido(
      'No tienes permisos para cambiar la contrasenia de este usuario',
    );
  }

  private construirRutaFotoPerfil(idUsuario: string, archivo: ArchivoSubido) {
    const extension = obtenerExtensionArchivo(
      archivo.originalname,
      archivo.mimetype,
    );

    return `usuarios/${idUsuario}/perfil-${Date.now()}-${randomUUID()}.${extension}`;
  }

  private async subirFotoPerfil(
    bucket: string,
    rutaArchivo: string,
    archivo: ArchivoSubido,
  ) {
    const baseUrl =
      this.configService.get<string>('entorno.supabase.url') ?? '';
    const { error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .upload(rutaArchivo, archivo.buffer, {
        contentType: archivo.mimetype,
        upsert: false,
      });

    if (error) {
      throw ApiException.solicitudInvalida(
        'No se pudo guardar la foto del usuario en Supabase Storage',
        error.message,
      );
    }

    const urlPublica = this.supabaseService.cliente.storage
      .from(bucket)
      .getPublicUrl(rutaArchivo);

    return (
      urlPublica.data.publicUrl ||
      `${baseUrl}/storage/v1/object/public/${bucket}/${rutaArchivo}`
    );
  }

  private async eliminarFotoPerfilStorage(
    bucket: string,
    rutaArchivo: string,
    ignorarError = false,
  ) {
    const { error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .remove([rutaArchivo]);

    if (error && !ignorarError) {
      throw ApiException.solicitudInvalida(
        'No se pudo eliminar la foto del usuario del almacenamiento',
        error.message,
      );
    }
  }

  private obtenerBucketImagenesUsuarios() {
    const bucket = this.configService.get<string>(
      'entorno.supabase.bucketImagenesUsuarios',
    );

    if (!bucket) {
      throw ApiException.solicitudInvalida(
        'No se encontro configurado el bucket de imagenes de usuarios',
      );
    }

    return bucket;
  }
}
