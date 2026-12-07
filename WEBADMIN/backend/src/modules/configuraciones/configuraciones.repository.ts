import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import { ArchivoConfiguracionSistema } from './interfaces/configuracion.interface';

const RUTA_CONFIGURACION_SISTEMA = 'configuraciones/sistema.json';
const TIPO_CAMBIO_DEFECTO = 7;

@Injectable()
export class ConfiguracionesRepository {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {}

  async obtenerConfiguracionSistema() {
    const bucket = this.obtenerBucketConfiguraciones();
    const { data, error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .download(RUTA_CONFIGURACION_SISTEMA);

    if (error || !data) {
      if (this.esArchivoNoEncontrado(error?.message)) {
        const configuracionDefecto = this.crearConfiguracionDefecto();
        await this.guardarConfiguracionSistema(configuracionDefecto);
        return configuracionDefecto;
      }

      throw ApiException.solicitudInvalida(
        'No se pudo leer la configuracion del sistema',
        error?.message ?? 'No se encontro el archivo de configuracion',
      );
    }

    try {
      const contenido = await data.text();
      const archivo = JSON.parse(
        contenido,
      ) as Partial<ArchivoConfiguracionSistema>;

      if (
        typeof archivo.tipo_cambio_usd_bob !== 'number' ||
        !Number.isFinite(archivo.tipo_cambio_usd_bob)
      ) {
        throw new Error('Formato de tipo de cambio invalido');
      }

      return {
        tipo_cambio_usd_bob: archivo.tipo_cambio_usd_bob,
        updated_at: archivo.updated_at ?? new Date().toISOString(),
      } satisfies ArchivoConfiguracionSistema;
    } catch (error) {
      throw ApiException.solicitudInvalida(
        'El archivo de configuracion del sistema no tiene un formato valido',
        error instanceof Error ? error.message : 'Contenido invalido',
      );
    }
  }

  async guardarConfiguracionSistema(
    configuracion: ArchivoConfiguracionSistema,
  ) {
    const bucket = this.obtenerBucketConfiguraciones();
    const contenido = Buffer.from(
      JSON.stringify(configuracion, null, 2),
      'utf8',
    );
    const { error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .upload(RUTA_CONFIGURACION_SISTEMA, contenido, {
        contentType: 'application/json',
        upsert: true,
      });

    if (error) {
      throw ApiException.solicitudInvalida(
        'No se pudo guardar la configuracion del sistema',
        error.message,
      );
    }

    return configuracion;
  }

  private obtenerBucketConfiguraciones() {
    const bucketConfiguraciones = this.configService.get<string>(
      'entorno.supabase.bucketConfiguraciones',
    );

    if (!bucketConfiguraciones) {
      throw ApiException.solicitudInvalida(
        'No se encontro configurado el bucket de configuraciones',
      );
    }

    return bucketConfiguraciones;
  }

  private crearConfiguracionDefecto(): ArchivoConfiguracionSistema {
    return {
      tipo_cambio_usd_bob: TIPO_CAMBIO_DEFECTO,
      updated_at: new Date().toISOString(),
    };
  }

  private esArchivoNoEncontrado(mensaje?: string) {
    const texto = (mensaje ?? '').toLowerCase();
    return (
      !texto ||
      texto.includes('not found') ||
      texto.includes('not exist') ||
      texto.includes('no such') ||
      texto.includes('object')
    );
  }
}
