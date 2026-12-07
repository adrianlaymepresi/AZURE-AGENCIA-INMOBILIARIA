import { Injectable } from '@nestjs/common';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { ActualizarRolDto } from './dto/actualizar-rol.dto';
import { CrearRolDto } from './dto/crear-rol.dto';
import { RolesRepository } from './roles.repository';

@Injectable()
export class RolesService {
  constructor(private readonly rolesRepository: RolesRepository) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.rolesRepository.listarRoles(paginacion);
  }

  obtenerPorId(idRol: number) {
    return this.rolesRepository.obtenerPorId(idRol);
  }

  async crear(crearRolDto: CrearRolDto) {
    const nombreRol = crearRolDto.nombre_rol.trim();
    const rolExistente = await this.rolesRepository.buscarPorNombre(nombreRol);

    if (rolExistente) {
      throw ApiException.conflicto(
        'Ya existe un rol con ese nombre',
        crearErrorCampo('nombre_rol', 'Ya existe un rol con ese nombre'),
      );
    }

    const rol = await this.rolesRepository.crear({
      nombre_rol: nombreRol,
      descripcion_rol: crearRolDto.descripcion_rol?.trim() || null,
      es_activo_rol: crearRolDto.es_activo_rol ?? true,
    });

    return {
      mensaje: MENSAJES.ROL_CREADO,
      datos: rol,
    };
  }

  async actualizar(idRol: number, actualizarRolDto: ActualizarRolDto) {
    await this.obtenerPorId(idRol);

    if (actualizarRolDto.nombre_rol) {
      const nombreRol = actualizarRolDto.nombre_rol.trim();
      const rolExistente =
        await this.rolesRepository.buscarPorNombre(nombreRol);

      if (rolExistente && rolExistente.id_rol !== idRol) {
        throw ApiException.conflicto(
          'Ya existe un rol con ese nombre',
          crearErrorCampo('nombre_rol', 'Ya existe un rol con ese nombre'),
        );
      }
    }

    const rol = await this.rolesRepository.actualizar(idRol, {
      ...(actualizarRolDto.nombre_rol && {
        nombre_rol: actualizarRolDto.nombre_rol.trim(),
      }),
      ...(actualizarRolDto.descripcion_rol !== undefined && {
        descripcion_rol: actualizarRolDto.descripcion_rol?.trim() || null,
      }),
      ...(actualizarRolDto.es_activo_rol !== undefined && {
        es_activo_rol: actualizarRolDto.es_activo_rol,
      }),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.ROL_ACTUALIZADO,
      datos: rol,
    };
  }

  async desactivar(idRol: number) {
    await this.obtenerPorId(idRol);

    const rol = await this.rolesRepository.actualizar(idRol, {
      es_activo_rol: false,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.ROL_DESACTIVADO,
      datos: rol,
    };
  }
}
