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
import { ActualizarPropietarioDto } from './dto/actualizar-propietario.dto';
import { CrearPropietarioDto } from './dto/crear-propietario.dto';
import { PropietariosRepository } from './propietarios.repository';

@Injectable()
export class PropietariosService {
  constructor(
    private readonly propietariosRepository: PropietariosRepository,
    private readonly referenciasRepository: ReferenciasRepository,
  ) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.propietariosRepository.listarPropietarios(paginacion);
  }

  obtenerPorId(idPropietario: string) {
    return this.propietariosRepository.obtenerPorId(idPropietario);
  }

  async crear(crearPropietarioDto: CrearPropietarioDto) {
    await this.validarCiDisponible(crearPropietarioDto.ci_propietario);

    const propietario = await this.propietariosRepository.crear({
      ci_propietario: crearPropietarioDto.ci_propietario.trim(),
      nombres_completo_propietario: normalizarNombrePersona(
        crearPropietarioDto.nombres_completo_propietario,
      ),
      apellidos_completo_propietario: normalizarNombrePersona(
        crearPropietarioDto.apellidos_completo_propietario,
      ),
      fecha_nacimiento_propietario:
        crearPropietarioDto.fecha_nacimiento_propietario || null,
      telefono_propietario:
        crearPropietarioDto.telefono_propietario?.trim() || null,
      correo_electronico_propietario:
        crearPropietarioDto.correo_electronico_propietario
          ? normalizarCorreoElectronico(
              crearPropietarioDto.correo_electronico_propietario,
            )
          : null,
      es_activo_propietario: true,
    });

    return { datos: propietario };
  }

  async actualizar(
    idPropietario: string,
    actualizarPropietarioDto: ActualizarPropietarioDto,
  ) {
    await this.obtenerPorId(idPropietario);

    if (actualizarPropietarioDto.ci_propietario) {
      await this.validarCiDisponible(
        actualizarPropietarioDto.ci_propietario,
        idPropietario,
      );
    }

    const propietario = await this.propietariosRepository.actualizar(
      idPropietario,
      {
        ...(actualizarPropietarioDto.ci_propietario && {
          ci_propietario: actualizarPropietarioDto.ci_propietario.trim(),
        }),
        ...(actualizarPropietarioDto.nombres_completo_propietario && {
          nombres_completo_propietario: normalizarNombrePersona(
            actualizarPropietarioDto.nombres_completo_propietario,
          ),
        }),
        ...(actualizarPropietarioDto.apellidos_completo_propietario && {
          apellidos_completo_propietario: normalizarNombrePersona(
            actualizarPropietarioDto.apellidos_completo_propietario,
          ),
        }),
        ...(actualizarPropietarioDto.fecha_nacimiento_propietario !==
          undefined && {
          fecha_nacimiento_propietario:
            actualizarPropietarioDto.fecha_nacimiento_propietario || null,
        }),
        ...(actualizarPropietarioDto.telefono_propietario !== undefined && {
          telefono_propietario:
            actualizarPropietarioDto.telefono_propietario?.trim() || null,
        }),
        ...(actualizarPropietarioDto.correo_electronico_propietario !==
          undefined && {
          correo_electronico_propietario:
            actualizarPropietarioDto.correo_electronico_propietario
              ? normalizarCorreoElectronico(
                  actualizarPropietarioDto.correo_electronico_propietario,
                )
              : null,
        }),
        updated_at: new Date().toISOString(),
      },
    );

    return { datos: propietario };
  }

  async archivar(idPropietario: string) {
    await this.obtenerPorId(idPropietario);

    const propietario = await this.propietariosRepository.actualizar(
      idPropietario,
      {
        es_activo_propietario: false,
        deleted_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    );

    return {
      mensaje: MENSAJES.REGISTRO_ARCHIVADO,
      datos: propietario,
    };
  }

  async reactivar(idPropietario: string) {
    await this.obtenerPorId(idPropietario);

    const propietario = await this.propietariosRepository.actualizar(
      idPropietario,
      {
        es_activo_propietario: true,
        deleted_at: null,
        updated_at: new Date().toISOString(),
      },
    );

    return {
      mensaje: MENSAJES.REGISTRO_REACTIVADO,
      datos: propietario,
    };
  }

  async eliminar(idPropietario: string) {
    await this.obtenerPorId(idPropietario);
    await this.validarSinPropiedadesVinculadas(idPropietario);
    await this.propietariosRepository.eliminarFisico(idPropietario);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_propietario: idPropietario },
    };
  }

  private async validarCiDisponible(ciPropietario: string, idActual?: string) {
    const existeCi = await this.propietariosRepository.existeCi(
      ciPropietario.trim(),
      idActual,
    );

    if (existeCi) {
      throw ApiException.conflicto(
        'Ya existe un propietario con ese CI',
        crearErrorCampo(
          'ci_propietario',
          'Ya existe un propietario con ese CI',
        ),
      );
    }
  }

  private async validarSinPropiedadesVinculadas(idPropietario: string) {
    const totalPropiedades = await this.referenciasRepository.contarPorCampo(
      'propiedad',
      'id_propietario',
      idPropietario,
    );

    if (totalPropiedades === 0) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'No se puede eliminar el propietario porque tiene propiedades vinculadas',
      crearErrorCampo(
        'id_propietario',
        'No puedes eliminar un propietario mientras tenga propiedades vinculadas',
      ),
    );
  }
}
