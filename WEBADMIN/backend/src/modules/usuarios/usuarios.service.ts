import { Injectable } from '@nestjs/common';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { ReferenciasRepository } from '../../common/database/referencias.repository';
import { ApiException } from '../../common/exceptions/api.exception';
import { hashearContrasenia } from '../../common/utils/bcrypt.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import {
  construirContraseniaInicial,
  construirNombreUsuario,
  construirRolVisiblePorSexo,
} from '../../common/utils/usuario.util';
import { EmpleadosRepository } from '../empleados/empleados.repository';
import { RolesRepository } from '../roles/roles.repository';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ListarUsuariosQueryDto } from './dto/listar-usuarios-query.dto';
import { UsuarioRegistro } from './interfaces/usuario.interface';
import { UsuariosRepository } from './usuarios.repository';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly usuariosRepository: UsuariosRepository,
    private readonly empleadosRepository: EmpleadosRepository,
    private readonly rolesRepository: RolesRepository,
    private readonly referenciasRepository: ReferenciasRepository,
  ) {}

  async listar(paginacion: ListarUsuariosQueryDto) {
    const respuesta = await this.usuariosRepository.listarUsuarios(paginacion);

    return {
      ...respuesta,
      registros: respuesta.registros.map((usuario) =>
        this.quitarContrasenia(usuario),
      ),
    };
  }

  async obtenerPorId(idUsuario: string) {
    const usuario = await this.usuariosRepository.obtenerPorId(idUsuario);
    return this.quitarContrasenia(usuario);
  }

  async crear(crearUsuarioDto: CrearUsuarioDto) {
    const empleado = await this.obtenerEmpleadoPorCi(
      crearUsuarioDto.ci_empleado,
    );
    const rol = await this.obtenerRol(crearUsuarioDto.id_rol);
    await this.validarRolEmpleadoDisponible(empleado.id_empleado, rol.id_rol);
    const nombreUsuario = await this.construirNombreUsuarioDisponible(
      empleado,
      rol,
    );

    const usuario = await this.usuariosRepository.crear({
      id_empleado: empleado.id_empleado,
      id_rol: rol.id_rol,
      nombre_usuario: nombreUsuario,
      contrasenia_usuario: await hashearContrasenia(
        construirContraseniaInicial(
          empleado.ci_empleado,
          rol.nombre_rol,
          empleado.sexo_empleado,
        ),
      ),
      es_activo_usuario: true,
    });

    return { datos: this.quitarContrasenia(usuario) };
  }

  async actualizar(
    idUsuario: string,
    actualizarUsuarioDto: ActualizarUsuarioDto,
  ) {
    const usuarioActual = await this.usuariosRepository.obtenerPorId(idUsuario);

    let empleadoActualizado:
      | Awaited<ReturnType<UsuariosService['obtenerEmpleadoPorCi']>>
      | undefined;
    let rolActualizado:
      | Awaited<ReturnType<UsuariosService['obtenerRol']>>
      | undefined;
    let nombreUsuarioActualizado: string | undefined;

    if (actualizarUsuarioDto.ci_empleado) {
      empleadoActualizado = await this.obtenerEmpleadoPorCi(
        actualizarUsuarioDto.ci_empleado,
      );
    }

    if (actualizarUsuarioDto.id_rol !== undefined) {
      rolActualizado = await this.obtenerRol(actualizarUsuarioDto.id_rol);
    }

    await this.validarRolEmpleadoDisponible(
      empleadoActualizado?.id_empleado ?? usuarioActual.id_empleado,
      rolActualizado?.id_rol ?? usuarioActual.id_rol,
      idUsuario,
    );

    if (empleadoActualizado || rolActualizado) {
      nombreUsuarioActualizado =
        await this.construirNombreUsuarioDisponible(
          empleadoActualizado ?? {
            ci_empleado: usuarioActual.empleado?.ci_empleado ?? '',
            nombres_completo_empleado:
              usuarioActual.empleado?.nombres_completo_empleado ?? '',
            apellidos_completo_empleado:
              usuarioActual.empleado?.apellidos_completo_empleado ?? '',
            sexo_empleado: usuarioActual.empleado?.sexo_empleado ?? '0',
          },
          rolActualizado ?? {
            nombre_rol: usuarioActual.rol?.nombre_rol ?? '',
          },
          idUsuario,
        );
    }

    const usuario = await this.usuariosRepository.actualizar(idUsuario, {
      ...(empleadoActualizado && {
        id_empleado: empleadoActualizado.id_empleado,
      }),
      ...(actualizarUsuarioDto.id_rol !== undefined && {
        id_rol: actualizarUsuarioDto.id_rol,
      }),
      ...(nombreUsuarioActualizado && {
        nombre_usuario: nombreUsuarioActualizado,
      }),
      ...(actualizarUsuarioDto.contrasenia_usuario && {
        contrasenia_usuario: await hashearContrasenia(
          actualizarUsuarioDto.contrasenia_usuario,
        ),
      }),
      updated_at: new Date().toISOString(),
    });

    return { datos: this.quitarContrasenia(usuario) };
  }

  async archivar(idUsuario: string) {
    await this.usuariosRepository.obtenerPorId(idUsuario);

    const usuario = await this.usuariosRepository.actualizar(idUsuario, {
      es_activo_usuario: false,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_ARCHIVADO,
      datos: this.quitarContrasenia(usuario),
    };
  }

  async reactivar(idUsuario: string) {
    await this.usuariosRepository.obtenerPorId(idUsuario);

    const usuario = await this.usuariosRepository.actualizar(idUsuario, {
      es_activo_usuario: true,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_REACTIVADO,
      datos: this.quitarContrasenia(usuario),
    };
  }

  async eliminar(idUsuario: string) {
    await this.usuariosRepository.obtenerPorId(idUsuario);
    await this.validarSinVinculaciones(idUsuario);
    await this.usuariosRepository.eliminarFisico(idUsuario);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_usuario: idUsuario },
    };
  }

  private async validarRelaciones(idEmpleado?: string, idRol?: number) {
    if (idEmpleado) {
      await this.empleadosRepository.obtenerPorId(idEmpleado);
    }

    if (idRol !== undefined) {
      await this.rolesRepository.obtenerPorId(idRol);
    }
  }

  private async obtenerRol(idRol: number) {
    return this.rolesRepository.obtenerPorId(idRol);
  }

  private async validarNombreDisponible(
    nombreUsuario: string,
    idUsuarioActual?: string,
  ) {
    const existeNombre = await this.usuariosRepository.existeNombreUsuario(
      nombreUsuario.trim(),
      idUsuarioActual,
    );

    if (existeNombre) {
      throw ApiException.conflicto(
        'Ya existe un usuario con ese nombre',
        crearErrorCampo(
          'ci_empleado',
          'Ya existe un usuario asociado al CI seleccionado',
        ),
      );
    }
  }

  private async construirNombreUsuarioDisponible(
    empleado: {
      ci_empleado: string;
      nombres_completo_empleado: string;
      apellidos_completo_empleado: string;
      sexo_empleado?: string | number | boolean | null;
    },
    rol: {
      nombre_rol: string;
    },
    idUsuarioActual?: string,
  ) {
    const nombreBase = construirNombreUsuario(
      empleado.nombres_completo_empleado,
      empleado.apellidos_completo_empleado,
      empleado.ci_empleado,
    );
    const existeNombreBase = await this.usuariosRepository.existeNombreUsuario(
      nombreBase,
      idUsuarioActual,
    );

    if (!existeNombreBase) {
      return nombreBase;
    }

    const nombreConRol = `${nombreBase}${construirRolVisiblePorSexo(
      rol.nombre_rol,
      empleado.sexo_empleado,
    )}`;

    await this.validarNombreDisponible(nombreConRol, idUsuarioActual);

    return nombreConRol;
  }

  private async validarRolEmpleadoDisponible(
    idEmpleado: string,
    idRol: number,
    idUsuarioActual?: string,
  ) {
    const existeUsuarioRol =
      await this.usuariosRepository.existeUsuarioPorEmpleadoYRol(
        idEmpleado,
        idRol,
        idUsuarioActual,
      );

    if (!existeUsuarioRol) {
      return;
    }

    throw ApiException.conflicto(
      'El empleado ya tiene un usuario con ese rol',
      crearErrorCampo(
        'id_rol',
        'Este empleado ya tiene una cuenta registrada con el rol seleccionado',
      ),
    );
  }

  private quitarContrasenia(usuario: UsuarioRegistro) {
    const { contrasenia_usuario: contraseniaUsuario, ...usuarioSeguro } =
      usuario;
    void contraseniaUsuario;

    return usuarioSeguro;
  }

  private async obtenerEmpleadoPorCi(ciEmpleado: string) {
    const empleado = await this.empleadosRepository.buscarPorCi(
      ciEmpleado.trim(),
    );

    if (!empleado) {
      throw ApiException.solicitudInvalida(
        'No existe un empleado con ese CI',
        crearErrorCampo('ci_empleado', 'No existe un empleado con ese CI'),
      );
    }

    return empleado;
  }

  private async validarSinVinculaciones(idUsuario: string) {
    const [
      totalClientesRegistrados,
      totalPropiedadesCaptadas,
      totalPropiedadesColocadas,
      totalVisitas,
      totalContratos,
    ] = await Promise.all([
      this.referenciasRepository.contarPorCampo(
        'cliente',
        'id_usuario_registrador',
        idUsuario,
      ),
      this.referenciasRepository.contarPorCampo(
        'propiedad',
        'id_usuario_captador',
        idUsuario,
      ),
      this.referenciasRepository.contarPorCampo(
        'propiedad',
        'id_usuario_colocador',
        idUsuario,
      ),
      this.referenciasRepository.contarPorCampo(
        'citavisita',
        'id_usuario_asesor',
        idUsuario,
      ),
      this.referenciasRepository.contarPorCampo(
        'contratooperacion',
        'id_usuario_colocador',
        idUsuario,
      ),
    ]);

    if (
      totalClientesRegistrados === 0 &&
      totalPropiedadesCaptadas === 0 &&
      totalPropiedadesColocadas === 0 &&
      totalVisitas === 0 &&
      totalContratos === 0
    ) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'No se puede eliminar el usuario porque tiene informacion vinculada',
      crearErrorCampo(
        'id_usuario',
        'No puedes eliminar un usuario mientras tenga clientes, propiedades, visitas o contratos vinculados',
      ),
    );
  }
}
