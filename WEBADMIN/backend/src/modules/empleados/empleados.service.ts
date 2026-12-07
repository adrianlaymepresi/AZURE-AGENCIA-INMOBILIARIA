import { Injectable } from '@nestjs/common';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { ReferenciasRepository } from '../../common/database/referencias.repository';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  normalizarCorreoElectronico,
  normalizarNombrePersona,
} from '../../common/utils/textos.util';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { ActualizarEmpleadoDto } from './dto/actualizar-empleado.dto';
import { CrearEmpleadoDto } from './dto/crear-empleado.dto';
import { EmpleadosRepository } from './empleados.repository';

@Injectable()
export class EmpleadosService {
  constructor(
    private readonly empleadosRepository: EmpleadosRepository,
    private readonly referenciasRepository: ReferenciasRepository,
  ) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.empleadosRepository.listarEmpleados(paginacion);
  }

  obtenerPorId(idEmpleado: string) {
    return this.empleadosRepository.obtenerPorId(idEmpleado);
  }

  async crear(crearEmpleadoDto: CrearEmpleadoDto) {
    await this.validarDuplicados(
      crearEmpleadoDto.ci_empleado,
      crearEmpleadoDto.correo_electronico_empleado,
    );

    const empleado = await this.empleadosRepository.crear({
      ci_empleado: crearEmpleadoDto.ci_empleado.trim(),
      nombres_completo_empleado: normalizarNombrePersona(
        crearEmpleadoDto.nombres_completo_empleado,
      ),
      apellidos_completo_empleado: normalizarNombrePersona(
        crearEmpleadoDto.apellidos_completo_empleado,
      ),
      correo_electronico_empleado: normalizarCorreoElectronico(
        crearEmpleadoDto.correo_electronico_empleado,
      ),
      fecha_nacimiento_empleado:
        crearEmpleadoDto.fecha_nacimiento_empleado || null,
      sexo_empleado: crearEmpleadoDto.sexo_empleado ?? '0',
      telefono_empleado: crearEmpleadoDto.telefono_empleado?.trim() || null,
      es_activo_empleado: true,
    });

    return { datos: empleado };
  }

  async actualizar(
    idEmpleado: string,
    actualizarEmpleadoDto: ActualizarEmpleadoDto,
  ) {
    await this.obtenerPorId(idEmpleado);

    if (actualizarEmpleadoDto.ci_empleado) {
      await this.validarCiDisponible(
        actualizarEmpleadoDto.ci_empleado,
        idEmpleado,
      );
    }

    if (actualizarEmpleadoDto.correo_electronico_empleado) {
      await this.validarCorreoDisponible(
        actualizarEmpleadoDto.correo_electronico_empleado,
        idEmpleado,
      );
    }

    const empleado = await this.empleadosRepository.actualizar(idEmpleado, {
      ...(actualizarEmpleadoDto.ci_empleado && {
        ci_empleado: actualizarEmpleadoDto.ci_empleado.trim(),
      }),
      ...(actualizarEmpleadoDto.nombres_completo_empleado && {
        nombres_completo_empleado: normalizarNombrePersona(
          actualizarEmpleadoDto.nombres_completo_empleado,
        ),
      }),
      ...(actualizarEmpleadoDto.apellidos_completo_empleado && {
        apellidos_completo_empleado: normalizarNombrePersona(
          actualizarEmpleadoDto.apellidos_completo_empleado,
        ),
      }),
      ...(actualizarEmpleadoDto.correo_electronico_empleado && {
        correo_electronico_empleado: normalizarCorreoElectronico(
          actualizarEmpleadoDto.correo_electronico_empleado,
        ),
      }),
      ...(actualizarEmpleadoDto.fecha_nacimiento_empleado !== undefined && {
        fecha_nacimiento_empleado:
          actualizarEmpleadoDto.fecha_nacimiento_empleado || null,
      }),
      ...(actualizarEmpleadoDto.sexo_empleado !== undefined && {
        sexo_empleado: actualizarEmpleadoDto.sexo_empleado,
      }),
      ...(actualizarEmpleadoDto.telefono_empleado !== undefined && {
        telefono_empleado:
          actualizarEmpleadoDto.telefono_empleado?.trim() || null,
      }),
      updated_at: new Date().toISOString(),
    });

    return { datos: empleado };
  }

  async archivar(idEmpleado: string) {
    await this.obtenerPorId(idEmpleado);

    const empleado = await this.empleadosRepository.actualizar(idEmpleado, {
      es_activo_empleado: false,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_ARCHIVADO,
      datos: empleado,
    };
  }

  async reactivar(idEmpleado: string) {
    await this.obtenerPorId(idEmpleado);

    const empleado = await this.empleadosRepository.actualizar(idEmpleado, {
      es_activo_empleado: true,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_REACTIVADO,
      datos: empleado,
    };
  }

  async eliminar(idEmpleado: string) {
    await this.obtenerPorId(idEmpleado);
    await this.validarSinUsuariosVinculados(idEmpleado);
    await this.empleadosRepository.eliminarFisico(idEmpleado);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_empleado: idEmpleado },
    };
  }

  private async validarDuplicados(ciEmpleado: string, correo: string) {
    await this.validarCiDisponible(ciEmpleado);
    await this.validarCorreoDisponible(correo);
  }

  private async validarCiDisponible(ciEmpleado: string, idActual?: string) {
    const existeCi = await this.empleadosRepository.existeCi(
      ciEmpleado.trim(),
      idActual,
    );

    if (existeCi) {
      throw ApiException.conflicto(
        'Ya existe un empleado con ese CI',
        crearErrorCampo('ci_empleado', 'Ya existe un empleado con ese CI'),
      );
    }
  }

  private async validarCorreoDisponible(correo: string, idActual?: string) {
    const existeCorreo = await this.empleadosRepository.existeCorreo(
      normalizarCorreoElectronico(correo),
      idActual,
    );

    if (existeCorreo) {
      throw ApiException.conflicto(
        'Ya existe un empleado con ese correo',
        crearErrorCampo(
          'correo_electronico_empleado',
          'Ya existe un empleado con ese correo',
        ),
      );
    }
  }

  private async validarSinUsuariosVinculados(idEmpleado: string) {
    const totalUsuarios = await this.referenciasRepository.contarPorCampo(
      'usuario',
      'id_empleado',
      idEmpleado,
    );

    if (totalUsuarios === 0) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'No se puede eliminar el empleado porque tiene usuarios vinculados',
      crearErrorCampo(
        'id_empleado',
        'No puedes eliminar un empleado mientras tenga usuarios vinculados',
      ),
    );
  }
}
