import { Injectable } from '@nestjs/common';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import { crearErrorCampo } from '../../common/utils/validacion.util';
import { ActualizarDireccionDto } from './dto/actualizar-direccion.dto';
import { BuscarDireccionMapaDto } from './dto/buscar-direccion-mapa.dto';
import { BuscarDireccionReversaDto } from './dto/buscar-direccion-reversa.dto';
import { CrearDireccionDto } from './dto/crear-direccion.dto';
import { ListarReferenciasDireccionDto } from './dto/listar-referencias-direccion.dto';
import { DireccionesMapaService } from './direcciones-mapa.service';
import { DireccionesRepository } from './direcciones.repository';

@Injectable()
export class DireccionesService {
  constructor(
    private readonly direccionesRepository: DireccionesRepository,
    private readonly direccionesMapaService: DireccionesMapaService,
  ) {}

  listar(paginacion: PaginacionQueryDto) {
    return this.direccionesRepository.listarDirecciones(paginacion);
  }

  obtenerPorId(idDireccion: string) {
    return this.direccionesRepository.obtenerPorId(idDireccion);
  }

  async crear(crearDireccionDto: CrearDireccionDto) {
    const latitud = this.normalizarCoordenada(
      crearDireccionDto.latitud_direccion,
    );
    const longitud = this.normalizarCoordenada(
      crearDireccionDto.longitud_direccion,
    );

    await this.validarDireccionTextoDisponible(
      crearDireccionDto.departamento_direccion,
      crearDireccionDto.ciudad_direccion,
      crearDireccionDto.zona_direccion?.trim() || null,
      crearDireccionDto.calle_direccion,
    );
    await this.validarCoordenadasDisponibles(latitud, longitud);

    const direccion = await this.direccionesRepository.crear({
      departamento_direccion: crearDireccionDto.departamento_direccion as never,
      ciudad_direccion: crearDireccionDto.ciudad_direccion,
      zona_direccion: crearDireccionDto.zona_direccion?.trim() || null,
      calle_direccion: crearDireccionDto.calle_direccion,
      latitud_direccion: latitud,
      longitud_direccion: longitud,
    });

    return {
      mensaje: MENSAJES.DIRECCION_CREADA,
      datos: direccion,
    };
  }

  async actualizar(
    idDireccion: string,
    actualizarDireccionDto: ActualizarDireccionDto,
  ) {
    const direccionActual = await this.obtenerPorId(idDireccion);
    const latitud =
      actualizarDireccionDto.latitud_direccion !== undefined
        ? this.normalizarCoordenada(actualizarDireccionDto.latitud_direccion)
        : direccionActual.latitud_direccion;
    const longitud =
      actualizarDireccionDto.longitud_direccion !== undefined
        ? this.normalizarCoordenada(actualizarDireccionDto.longitud_direccion)
        : direccionActual.longitud_direccion;

    if (
      actualizarDireccionDto.latitud_direccion !== undefined ||
      actualizarDireccionDto.longitud_direccion !== undefined
    ) {
      await this.validarCoordenadasDisponibles(latitud, longitud, idDireccion);
    }

    const departamentoDireccion =
      actualizarDireccionDto.departamento_direccion ??
      direccionActual.departamento_direccion;
    const ciudadDireccion =
      actualizarDireccionDto.ciudad_direccion ??
      direccionActual.ciudad_direccion;
    const zonaDireccion =
      actualizarDireccionDto.zona_direccion !== undefined
        ? actualizarDireccionDto.zona_direccion?.trim() || null
        : direccionActual.zona_direccion;
    const calleDireccion =
      actualizarDireccionDto.calle_direccion ?? direccionActual.calle_direccion;

    await this.validarDireccionTextoDisponible(
      departamentoDireccion,
      ciudadDireccion,
      zonaDireccion,
      calleDireccion,
      idDireccion,
    );

    const direccion = await this.direccionesRepository.actualizar(idDireccion, {
      ...(actualizarDireccionDto.departamento_direccion && {
        departamento_direccion:
          actualizarDireccionDto.departamento_direccion as never,
      }),
      ...(actualizarDireccionDto.ciudad_direccion && {
        ciudad_direccion: actualizarDireccionDto.ciudad_direccion,
      }),
      ...(actualizarDireccionDto.zona_direccion !== undefined && {
        zona_direccion: actualizarDireccionDto.zona_direccion?.trim() || null,
      }),
      ...(actualizarDireccionDto.calle_direccion && {
        calle_direccion: actualizarDireccionDto.calle_direccion,
      }),
      ...(actualizarDireccionDto.latitud_direccion !== undefined && {
        latitud_direccion: latitud,
      }),
      ...(actualizarDireccionDto.longitud_direccion !== undefined && {
        longitud_direccion: longitud,
      }),
      updated_at: new Date().toISOString(),
    });

    return {
      mensaje: MENSAJES.DIRECCION_ACTUALIZADA,
      datos: direccion,
    };
  }

  async buscarEnMapa(consulta: BuscarDireccionMapaDto) {
    return {
      resultados: await this.direccionesMapaService.buscarPorTexto(consulta),
    };
  }

  async buscarPorCoordenadas(consulta: BuscarDireccionReversaDto) {
    return {
      resultado:
        await this.direccionesMapaService.buscarPorCoordenadas(consulta),
    };
  }

  async listarReferenciasMapa(consulta: ListarReferenciasDireccionDto) {
    return this.direccionesRepository.listarReferenciasMapa(
      consulta.excluirIdDireccion,
    );
  }

  private async validarCoordenadasDisponibles(
    latitudDireccion: number,
    longitudDireccion: number,
    idActual?: string,
  ) {
    const direccionExistente =
      await this.direccionesRepository.buscarPorCoordenadas(
        latitudDireccion,
        longitudDireccion,
        idActual,
      );

    if (direccionExistente) {
      const mensaje =
        'Ya existe una direccion registrada en esa ubicacion del mapa';

      throw ApiException.conflicto(mensaje, [
        crearErrorCampo('latitud_direccion', mensaje)[0],
        crearErrorCampo('longitud_direccion', mensaje)[0],
      ]);
    }
  }

  private async validarDireccionTextoDisponible(
    departamentoDireccion: string,
    ciudadDireccion: string,
    zonaDireccion: string | null,
    calleDireccion: string,
    idActual?: string,
  ) {
    const direccionExistente =
      await this.direccionesRepository.buscarDireccionSimilar(
        departamentoDireccion,
        ciudadDireccion,
        zonaDireccion,
        calleDireccion,
        idActual,
      );

    if (direccionExistente) {
      const mensaje =
        'Ya existe una direccion registrada con esos mismos datos';

      throw ApiException.conflicto(mensaje, [
        crearErrorCampo('departamento_direccion', mensaje)[0],
        crearErrorCampo('ciudad_direccion', mensaje)[0],
        crearErrorCampo('calle_direccion', mensaje)[0],
      ]);
    }
  }

  private normalizarCoordenada(valor: number) {
    return Number(valor.toFixed(8));
  }
}
