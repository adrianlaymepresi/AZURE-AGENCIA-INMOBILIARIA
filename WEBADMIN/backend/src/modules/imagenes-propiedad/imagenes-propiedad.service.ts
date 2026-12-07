import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { SupabaseService } from '../../common/database/supabase.service';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ArchivoSubido,
  LIMITE_IMAGEN_BYTES,
  obtenerExtensionArchivo,
  validarArchivoImagen,
} from '../../common/utils/archivos.util';
import { ActualizarImagenPropiedadDto } from './dto/actualizar-imagen-propiedad.dto';
import { CrearImagenPropiedadDto } from './dto/crear-imagen-propiedad.dto';
import { ReordenarImagenesPropiedadDto } from './dto/reordenar-imagenes-propiedad.dto';
import { ImagenesPropiedadRepository } from './imagenes-propiedad.repository';
import { PropiedadesRepository } from '../propiedades/propiedades.repository';

@Injectable()
export class ImagenesPropiedadService {
  constructor(
    private readonly imagenesPropiedadRepository: ImagenesPropiedadRepository,
    private readonly propiedadesRepository: PropiedadesRepository,
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async listar(idPropiedad: string, paginacion: PaginacionQueryDto) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    return this.imagenesPropiedadRepository.listarPorPropiedad(
      idPropiedad,
      paginacion,
    );
  }

  async obtenerPorId(idPropiedad: string, idImagen: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    return this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
      idPropiedad,
      idImagen,
    );
  }

  async crear(
    idPropiedad: string,
    crearImagenPropiedadDto: CrearImagenPropiedadDto,
    archivo: ArchivoSubido | undefined,
  ) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    validarArchivoImagen(archivo, true);
    const archivoImagen = archivo as ArchivoSubido;

    const imagenesActuales =
      await this.imagenesPropiedadRepository.listarTodasPorPropiedad(
        idPropiedad,
      );
    const idImagen = randomUUID();
    const bucketImagenes = this.obtenerBucketImagenes();
    const rutaArchivo = this.construirRutaArchivo(
      idPropiedad,
      idImagen,
      archivoImagen,
    );
    const urlImagen = await this.subirArchivoStorage(
      bucketImagenes,
      rutaArchivo,
      archivoImagen,
    );

    try {
      await this.imagenesPropiedadRepository.crear({
        id_imagen: idImagen,
        id_propiedad: idPropiedad,
        nombre_bucket: bucketImagenes,
        ruta_archivo: rutaArchivo,
        url_imagen: urlImagen,
        descripcion_imagen: crearImagenPropiedadDto.descripcion_imagen ?? null,
        es_portada_imagen: false,
        orden_imagen: Math.max(imagenesActuales.length, 0) + 1,
        tipo_mime_imagen: archivoImagen.mimetype,
        tamano_bytes_imagen: archivoImagen.size,
      });
    } catch (error) {
      await this.eliminarArchivoStorage(bucketImagenes, rutaArchivo, true);
      throw error;
    }

    await this.normalizarColeccion(idPropiedad, {
      idPortadaPreferida: imagenesActuales.length === 0 ? idImagen : undefined,
    });

    return {
      mensaje: 'Imagen registrada correctamente',
      datos: await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idImagen,
      ),
    };
  }

  async actualizar(
    idPropiedad: string,
    idImagen: string,
    actualizarImagenPropiedadDto: ActualizarImagenPropiedadDto,
    archivo?: ArchivoSubido,
  ) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const imagenActual =
      await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idImagen,
      );

    if (archivo) {
      validarArchivoImagen(archivo, false);
    }

    let rutaArchivoActualizada = imagenActual.ruta_archivo;
    let urlImagenActualizada = imagenActual.url_imagen;
    let tipoMimeActualizado = imagenActual.tipo_mime_imagen;
    let tamanoBytesActualizado = imagenActual.tamano_bytes_imagen;
    let rutaArchivoAnterior: string | null = null;

    if (archivo) {
      const rutaNueva = this.construirRutaArchivo(
        idPropiedad,
        idImagen,
        archivo,
      );
      const urlNueva = await this.subirArchivoStorage(
        imagenActual.nombre_bucket,
        rutaNueva,
        archivo,
      );
      rutaArchivoAnterior = imagenActual.ruta_archivo;
      rutaArchivoActualizada = rutaNueva;
      urlImagenActualizada = urlNueva;
      tipoMimeActualizado = archivo.mimetype;
      tamanoBytesActualizado = archivo.size;
    }

    try {
      await this.imagenesPropiedadRepository.actualizar(idImagen, {
        ...(actualizarImagenPropiedadDto.descripcion_imagen !== undefined && {
          descripcion_imagen:
            actualizarImagenPropiedadDto.descripcion_imagen ?? null,
        }),
        ...(archivo && {
          ruta_archivo: rutaArchivoActualizada,
          url_imagen: urlImagenActualizada,
          tipo_mime_imagen: tipoMimeActualizado,
          tamano_bytes_imagen: tamanoBytesActualizado,
        }),
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      if (archivo) {
        await this.eliminarArchivoStorage(
          imagenActual.nombre_bucket,
          rutaArchivoActualizada,
          true,
        );
      }
      throw error;
    }

    if (rutaArchivoAnterior && rutaArchivoAnterior !== rutaArchivoActualizada) {
      await this.eliminarArchivoStorage(
        imagenActual.nombre_bucket,
        rutaArchivoAnterior,
        true,
      );
    }

    return {
      mensaje: 'Imagen actualizada correctamente',
      datos: await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idImagen,
      ),
    };
  }

  async marcarPortada(idPropiedad: string, idImagen: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
      idPropiedad,
      idImagen,
    );

    await this.normalizarColeccion(idPropiedad, {
      idPortadaPreferida: idImagen,
    });

    return {
      mensaje: 'Portada actualizada correctamente',
      datos: await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idImagen,
      ),
    };
  }

  async reordenar(
    idPropiedad: string,
    reordenarImagenesPropiedadDto: ReordenarImagenesPropiedadDto,
  ) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const imagenes =
      await this.imagenesPropiedadRepository.listarTodasPorPropiedad(
        idPropiedad,
      );

    if (imagenes.length <= 1) {
      return {
        mensaje: 'No hay suficientes imagenes para reordenar',
        datos: imagenes,
      };
    }

    const idPortadaActual =
      imagenes.find((imagen) => imagen.es_portada_imagen)?.id_imagen ??
      imagenes[0].id_imagen;
    const idsNoPortadaActuales = imagenes
      .filter((imagen) => imagen.id_imagen !== idPortadaActual)
      .map((imagen) => imagen.id_imagen);
    const idsSolicitados = reordenarImagenesPropiedadDto.ids_imagenes.filter(
      (idImagenActual) => idImagenActual !== idPortadaActual,
    );

    if (
      idsSolicitados.length !== idsNoPortadaActuales.length ||
      new Set(idsSolicitados).size !== idsSolicitados.length ||
      idsSolicitados.some((id) => !idsNoPortadaActuales.includes(id))
    ) {
      throw ApiException.solicitudInvalida(
        'El orden enviado no coincide con las imagenes registradas',
      );
    }

    await this.normalizarColeccion(idPropiedad, {
      idPortadaPreferida: idPortadaActual,
      ordenNoPortada: idsSolicitados,
    });

    return {
      mensaje: 'Imagenes reordenadas correctamente',
      datos:
        await this.imagenesPropiedadRepository.listarTodasPorPropiedad(
          idPropiedad,
        ),
    };
  }

  async eliminar(idPropiedad: string, idImagen: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const imagenActual =
      await this.imagenesPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idImagen,
      );

    await this.eliminarArchivoStorage(
      imagenActual.nombre_bucket,
      imagenActual.ruta_archivo,
    );
    await this.imagenesPropiedadRepository.eliminarFisico(idImagen);
    await this.normalizarColeccion(idPropiedad);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_imagen: idImagen },
    };
  }

  obtenerLimiteImagenBytes() {
    return LIMITE_IMAGEN_BYTES;
  }

  private async normalizarColeccion(
    idPropiedad: string,
    opciones: {
      idPortadaPreferida?: string;
      ordenNoPortada?: string[];
    } = {},
  ) {
    const imagenes =
      await this.imagenesPropiedadRepository.listarTodasPorPropiedad(
        idPropiedad,
      );

    if (imagenes.length === 0) {
      return;
    }

    const idsValidos = new Set(imagenes.map((imagen) => imagen.id_imagen));
    const idPortada =
      (opciones.idPortadaPreferida &&
      idsValidos.has(opciones.idPortadaPreferida)
        ? opciones.idPortadaPreferida
        : null) ??
      imagenes.find((imagen) => imagen.es_portada_imagen)?.id_imagen ??
      imagenes[0].id_imagen;

    const idsNoPortadaActuales = imagenes
      .filter((imagen) => imagen.id_imagen !== idPortada)
      .map((imagen) => imagen.id_imagen);

    const idsOrdenadosSinPortada = [
      ...(opciones.ordenNoPortada ?? []).filter(
        (idImagen) => idsValidos.has(idImagen) && idImagen !== idPortada,
      ),
      ...idsNoPortadaActuales.filter(
        (idImagen) =>
          !(opciones.ordenNoPortada ?? []).includes(idImagen) &&
          idImagen !== idPortada,
      ),
    ];

    await this.imagenesPropiedadRepository.actualizarOrdenes([
      {
        id_imagen: idPortada,
        es_portada_imagen: true,
        orden_imagen: 0,
      },
      ...idsOrdenadosSinPortada.map((idImagen, indice) => ({
        id_imagen: idImagen,
        es_portada_imagen: false,
        orden_imagen: indice + 1,
      })),
    ]);
  }

  private construirRutaArchivo(
    idPropiedad: string,
    idImagen: string,
    archivo: ArchivoSubido,
  ) {
    const extension = obtenerExtensionArchivo(
      archivo.originalname,
      archivo.mimetype,
    );

    return `propiedades/${idPropiedad}/${idImagen}-${Date.now()}.${extension}`;
  }

  private async subirArchivoStorage(
    bucket: string,
    rutaArchivo: string,
    archivo: ArchivoSubido,
  ) {
    const respuesta =
      this.configService.get<string>('entorno.supabase.url') ?? '';

    const { error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .upload(rutaArchivo, archivo.buffer, {
        contentType: archivo.mimetype,
        upsert: false,
      });

    if (error) {
      throw ApiException.solicitudInvalida(
        'No se pudo guardar la imagen en Supabase Storage',
        error.message,
      );
    }

    const urlPublica = this.supabaseService.cliente.storage
      .from(bucket)
      .getPublicUrl(rutaArchivo);

    return (
      urlPublica.data.publicUrl ||
      `${respuesta}/storage/v1/object/public/${bucket}/${rutaArchivo}`
    );
  }

  private async eliminarArchivoStorage(
    bucket: string,
    rutaArchivo: string,
    ignorarError = false,
  ) {
    const { error } = await this.supabaseService.cliente.storage
      .from(bucket)
      .remove([rutaArchivo]);

    if (error && !ignorarError) {
      throw ApiException.solicitudInvalida(
        'No se pudo eliminar la imagen del almacenamiento',
        error.message,
      );
    }
  }

  private obtenerBucketImagenes() {
    const bucket = this.configService.get<string>(
      'entorno.supabase.bucketImagenes',
    );

    if (!bucket) {
      throw ApiException.solicitudInvalida(
        'No se encontro configurado el bucket de imagenes',
      );
    }

    return bucket;
  }
}
