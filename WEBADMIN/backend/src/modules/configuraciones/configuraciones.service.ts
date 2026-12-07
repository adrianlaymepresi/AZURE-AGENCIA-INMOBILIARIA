import { Injectable } from '@nestjs/common';
import { ConfiguracionesRepository } from './configuraciones.repository';
import { ActualizarTipoCambioDto } from './dto/actualizar-tipo-cambio.dto';

@Injectable()
export class ConfiguracionesService {
  constructor(
    private readonly configuracionesRepository: ConfiguracionesRepository,
  ) {}

  async listar() {
    const configuracion =
      await this.configuracionesRepository.obtenerConfiguracionSistema();

    return [
      {
        id: 'tipo_cambio_usd_bob' as const,
        nombre: 'Tipo de cambio USD a BOB',
        descripcion:
          'Convierte montos guardados en dolares para mostrarlos en bolivianos dentro de la interfaz.',
        valor_numerico: configuracion.tipo_cambio_usd_bob,
        unidad: 'Bs por USD',
        ayuda:
          'El sistema mantiene los montos en dolares en la base de datos y usa este valor para calcular su equivalente en bolivianos.',
        updated_at: configuracion.updated_at,
      },
    ];
  }

  async obtenerTipoCambio() {
    const configuracion =
      await this.configuracionesRepository.obtenerConfiguracionSistema();

    return {
      valor: configuracion.tipo_cambio_usd_bob,
      updated_at: configuracion.updated_at,
    };
  }

  async actualizarTipoCambio(actualizarTipoCambioDto: ActualizarTipoCambioDto) {
    const configuracion =
      await this.configuracionesRepository.obtenerConfiguracionSistema();
    const actualizado =
      await this.configuracionesRepository.guardarConfiguracionSistema({
        ...configuracion,
        tipo_cambio_usd_bob: actualizarTipoCambioDto.valor,
        updated_at: new Date().toISOString(),
      });

    return {
      mensaje: 'Tipo de cambio actualizado correctamente',
      datos: {
        valor: actualizado.tipo_cambio_usd_bob,
        updated_at: actualizado.updated_at,
      },
    };
  }
}
