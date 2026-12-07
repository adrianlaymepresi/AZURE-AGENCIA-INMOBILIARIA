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
import { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import { CrearClienteDto } from './dto/crear-cliente.dto';
import { ClientesRepository } from './clientes.repository';
import { OrigenCliente } from './interfaces/cliente.interface';

@Injectable()
export class ClientesService {
  constructor(
    private readonly clientesRepository: ClientesRepository,
    private readonly referenciasRepository: ReferenciasRepository,
  ) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.clientesRepository.listarClientes(paginacion);
  }

  obtenerPorId(idCliente: string) {
    return this.clientesRepository.obtenerPorId(idCliente);
  }

  async crear(crearClienteDto: CrearClienteDto) {
    await this.validarCiDisponible(crearClienteDto.ci_cliente);

    const cliente = await this.clientesRepository.crear({
      ci_cliente: crearClienteDto.ci_cliente.trim(),
      nombres_completo_cliente: normalizarNombrePersona(
        crearClienteDto.nombres_completo_cliente,
      ),
      apellidos_completo_cliente: normalizarNombrePersona(
        crearClienteDto.apellidos_completo_cliente,
      ),
      telefono_cliente: crearClienteDto.telefono_cliente?.trim() || null,
      correo_electronico_cliente: crearClienteDto.correo_electronico_cliente
        ? normalizarCorreoElectronico(
            crearClienteDto.correo_electronico_cliente,
          )
        : null,
      preferencia_zona_cliente:
        crearClienteDto.preferencia_zona_cliente?.trim() || null,
      presupuesto_max_cliente: crearClienteDto.presupuesto_max_cliente ?? null,
      origen_cliente: (crearClienteDto.origen_cliente as OrigenCliente) ?? null,
      id_usuario_registrador:
        crearClienteDto.id_usuario_registrador?.trim() || null,
      es_activo_cliente: true,
    });

    return { datos: cliente };
  }

  async actualizar(
    idCliente: string,
    actualizarClienteDto: ActualizarClienteDto,
  ) {
    await this.obtenerPorId(idCliente);

    if (actualizarClienteDto.ci_cliente) {
      await this.validarCiDisponible(
        actualizarClienteDto.ci_cliente,
        idCliente,
      );
    }

    const cliente = await this.clientesRepository.actualizar(idCliente, {
      ...(actualizarClienteDto.ci_cliente && {
        ci_cliente: actualizarClienteDto.ci_cliente.trim(),
      }),
      ...(actualizarClienteDto.nombres_completo_cliente && {
        nombres_completo_cliente: normalizarNombrePersona(
          actualizarClienteDto.nombres_completo_cliente,
        ),
      }),
      ...(actualizarClienteDto.apellidos_completo_cliente && {
        apellidos_completo_cliente: normalizarNombrePersona(
          actualizarClienteDto.apellidos_completo_cliente,
        ),
      }),
      ...(actualizarClienteDto.telefono_cliente !== undefined && {
        telefono_cliente: actualizarClienteDto.telefono_cliente?.trim() || null,
      }),
      ...(actualizarClienteDto.correo_electronico_cliente !== undefined && {
        correo_electronico_cliente:
          actualizarClienteDto.correo_electronico_cliente
            ? normalizarCorreoElectronico(
                actualizarClienteDto.correo_electronico_cliente,
              )
            : null,
      }),
      ...(actualizarClienteDto.preferencia_zona_cliente !== undefined && {
        preferencia_zona_cliente:
          actualizarClienteDto.preferencia_zona_cliente?.trim() || null,
      }),
      ...(actualizarClienteDto.presupuesto_max_cliente !== undefined && {
        presupuesto_max_cliente:
          actualizarClienteDto.presupuesto_max_cliente ?? null,
      }),
      ...(actualizarClienteDto.origen_cliente !== undefined && {
        origen_cliente:
          (actualizarClienteDto.origen_cliente as OrigenCliente) ?? null,
      }),
      ...(actualizarClienteDto.id_usuario_registrador !== undefined && {
        id_usuario_registrador:
          actualizarClienteDto.id_usuario_registrador?.trim() || null,
      }),
      updated_at: new Date().toISOString(),
    });

    return { datos: cliente };
  }

  async archivar(idCliente: string) {
    await this.obtenerPorId(idCliente);

    const cliente = await this.clientesRepository.actualizar(idCliente, {
      es_activo_cliente: false,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_ARCHIVADO,
      datos: cliente,
    };
  }

  async reactivar(idCliente: string) {
    await this.obtenerPorId(idCliente);

    const cliente = await this.clientesRepository.actualizar(idCliente, {
      es_activo_cliente: true,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.REGISTRO_REACTIVADO,
      datos: cliente,
    };
  }

  async eliminar(idCliente: string) {
    await this.obtenerPorId(idCliente);
    await this.validarSinVinculaciones(idCliente);
    await this.clientesRepository.eliminarFisico(idCliente);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_cliente: idCliente },
    };
  }

  private async validarCiDisponible(ciCliente: string, idActual?: string) {
    const existeCi = await this.clientesRepository.existeCi(
      ciCliente.trim(),
      idActual,
    );

    if (existeCi) {
      throw ApiException.conflicto(
        'Ya existe un cliente con ese CI',
        crearErrorCampo('ci_cliente', 'Ya existe un cliente con ese CI'),
      );
    }
  }

  private async validarSinVinculaciones(idCliente: string) {
    const [totalVisitas, totalContratos] = await Promise.all([
      this.referenciasRepository.contarPorCampo(
        'citavisita',
        'id_cliente',
        idCliente,
      ),
      this.referenciasRepository.contarPorCampo(
        'contratooperacion',
        'id_cliente',
        idCliente,
      ),
    ]);

    if (totalVisitas === 0 && totalContratos === 0) {
      return;
    }

    throw ApiException.solicitudInvalida(
      'No se puede eliminar el cliente porque tiene informacion vinculada',
      crearErrorCampo(
        'id_cliente',
        'No puedes eliminar un cliente mientras tenga citas o contratos vinculados',
      ),
    );
  }
}
