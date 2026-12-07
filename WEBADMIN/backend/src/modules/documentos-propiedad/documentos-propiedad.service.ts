import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { MENSAJES } from '../../common/constants/mensajes.constant';
import { SupabaseService } from '../../common/database/supabase.service';
import { PaginacionQueryDto } from '../../common/dto/paginacion-query.dto';
import { ApiException } from '../../common/exceptions/api.exception';
import {
  ArchivoSubido,
  LIMITE_DOCUMENTO_BYTES,
  obtenerExtensionArchivo,
  obtenerNombreArchivoSinExtension,
  validarArchivoDocumento,
} from '../../common/utils/archivos.util';
import { normalizarTextoEspacios } from '../../common/utils/textos.util';
import { ActualizarDocumentoPropiedadDto } from './dto/actualizar-documento-propiedad.dto';
import { CrearDocumentoPropiedadDto } from './dto/crear-documento-propiedad.dto';
import { DocumentosPropiedadRepository } from './documentos-propiedad.repository';
import { PropiedadesRepository } from '../propiedades/propiedades.repository';

@Injectable()
export class DocumentosPropiedadService {
  constructor(
    private readonly documentosPropiedadRepository: DocumentosPropiedadRepository,
    private readonly propiedadesRepository: PropiedadesRepository,
    private readonly configService: ConfigService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async listar(idPropiedad: string, paginacion: PaginacionQueryDto) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    return this.documentosPropiedadRepository.listarPorPropiedad(
      idPropiedad,
      paginacion,
    );
  }

  async obtenerPorId(idPropiedad: string, idDocumento: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    return this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
      idPropiedad,
      idDocumento,
    );
  }

  async crear(
    idPropiedad: string,
    crearDocumentoPropiedadDto: CrearDocumentoPropiedadDto,
    archivo: ArchivoSubido | undefined,
  ) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    validarArchivoDocumento(archivo, true);
    const archivoDocumento = archivo as ArchivoSubido;
    const idDocumento = randomUUID();
    const bucketDocumentos = this.obtenerBucketDocumentos();
    const rutaArchivoDocumento = this.construirRutaArchivo(
      idPropiedad,
      idDocumento,
      archivoDocumento,
    );
    const urlPublicaDocumento = await this.subirArchivoStorage(
      bucketDocumentos,
      rutaArchivoDocumento,
      archivoDocumento,
    );
    const nombreDocumento = this.normalizarNombreDocumento(
      crearDocumentoPropiedadDto.nombre_archivo_original,
      archivoDocumento.originalname,
    );

    try {
      await this.documentosPropiedadRepository.crear({
        id_documento: idDocumento,
        id_propiedad: idPropiedad,
        nombre_archivo_original: nombreDocumento,
        tipo_documento: crearDocumentoPropiedadDto.tipo_documento,
        nombre_bucket: bucketDocumentos,
        ruta_archivo_documento: rutaArchivoDocumento,
        url_publica_documento: urlPublicaDocumento,
        tipo_mime_documento: archivoDocumento.mimetype,
        tamano_bytes_documento: archivoDocumento.size,
        observaciones_documento:
          crearDocumentoPropiedadDto.observaciones_documento ?? null,
        fecha_subida_documento: new Date().toISOString(),
      });
    } catch (error) {
      await this.eliminarArchivoStorage(
        bucketDocumentos,
        rutaArchivoDocumento,
        true,
      );
      throw error;
    }

    return {
      mensaje: 'Documento registrado correctamente',
      datos: await this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idDocumento,
      ),
    };
  }

  async actualizar(
    idPropiedad: string,
    idDocumento: string,
    actualizarDocumentoPropiedadDto: ActualizarDocumentoPropiedadDto,
    archivo?: ArchivoSubido,
  ) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const documentoActual =
      await this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idDocumento,
      );

    if (archivo) {
      validarArchivoDocumento(archivo, false);
    }

    let rutaArchivoActualizada = documentoActual.ruta_archivo_documento;
    let urlPublicaActualizada = documentoActual.url_publica_documento;
    let tipoMimeActualizado = documentoActual.tipo_mime_documento;
    let tamanoBytesActualizado = documentoActual.tamano_bytes_documento;
    let rutaArchivoAnterior: string | null = null;

    if (archivo) {
      const rutaNueva = this.construirRutaArchivo(
        idPropiedad,
        idDocumento,
        archivo,
      );
      const urlNueva = await this.subirArchivoStorage(
        documentoActual.nombre_bucket,
        rutaNueva,
        archivo,
      );
      rutaArchivoAnterior = documentoActual.ruta_archivo_documento;
      rutaArchivoActualizada = rutaNueva;
      urlPublicaActualizada = urlNueva;
      tipoMimeActualizado = archivo.mimetype;
      tamanoBytesActualizado = archivo.size;
    }

    const nombreDocumento =
      actualizarDocumentoPropiedadDto.nombre_archivo_original !== undefined
        ? this.normalizarNombreDocumento(
            actualizarDocumentoPropiedadDto.nombre_archivo_original,
            archivo?.originalname,
          )
        : documentoActual.nombre_archivo_original;

    try {
      await this.documentosPropiedadRepository.actualizar(idDocumento, {
        ...(actualizarDocumentoPropiedadDto.tipo_documento && {
          tipo_documento: actualizarDocumentoPropiedadDto.tipo_documento,
        }),
        ...(actualizarDocumentoPropiedadDto.nombre_archivo_original !==
          undefined && {
          nombre_archivo_original: nombreDocumento,
        }),
        ...(actualizarDocumentoPropiedadDto.observaciones_documento !==
          undefined && {
          observaciones_documento:
            actualizarDocumentoPropiedadDto.observaciones_documento ?? null,
        }),
        ...(archivo && {
          ruta_archivo_documento: rutaArchivoActualizada,
          url_publica_documento: urlPublicaActualizada,
          tipo_mime_documento: tipoMimeActualizado,
          tamano_bytes_documento: tamanoBytesActualizado,
          fecha_subida_documento: new Date().toISOString(),
        }),
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      if (archivo) {
        await this.eliminarArchivoStorage(
          documentoActual.nombre_bucket,
          rutaArchivoActualizada,
          true,
        );
      }
      throw error;
    }

    if (rutaArchivoAnterior && rutaArchivoAnterior !== rutaArchivoActualizada) {
      await this.eliminarArchivoStorage(
        documentoActual.nombre_bucket,
        rutaArchivoAnterior,
        true,
      );
    }

    return {
      mensaje: 'Documento actualizado correctamente',
      datos: await this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idDocumento,
      ),
    };
  }

  async eliminar(idPropiedad: string, idDocumento: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const documentoActual =
      await this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idDocumento,
      );

    await this.eliminarArchivoStorage(
      documentoActual.nombre_bucket,
      documentoActual.ruta_archivo_documento,
    );
    await this.documentosPropiedadRepository.eliminarFisico(idDocumento);

    return {
      mensaje: MENSAJES.REGISTRO_ELIMINADO,
      datos: { id_documento: idDocumento },
    };
  }

  async obtenerDescarga(idPropiedad: string, idDocumento: string) {
    await this.propiedadesRepository.obtenerCompletaPorId(idPropiedad);
    const documento =
      await this.documentosPropiedadRepository.obtenerPorIdYPropiedad(
        idPropiedad,
        idDocumento,
      );
    const extension = obtenerExtensionArchivo(
      documento.ruta_archivo_documento,
      documento.tipo_mime_documento ?? 'application/octet-stream',
    );
    const nombreDescarga = `${
      documento.nombre_archivo_original || 'documento-propiedad'
    }.${extension}`;

    const { data, error } = await this.supabaseService.cliente.storage
      .from(documento.nombre_bucket)
      .createSignedUrl(documento.ruta_archivo_documento, 120, {
        download: nombreDescarga,
      });

    if (error || !data?.signedUrl) {
      throw ApiException.solicitudInvalida(
        'No se pudo preparar la descarga del documento',
        error?.message,
      );
    }

    return {
      url_descarga: data.signedUrl,
      nombre_descarga: nombreDescarga,
    };
  }

  obtenerLimiteDocumentoBytes() {
    return LIMITE_DOCUMENTO_BYTES;
  }

  private construirRutaArchivo(
    idPropiedad: string,
    idDocumento: string,
    archivo: ArchivoSubido,
  ) {
    const extension = obtenerExtensionArchivo(
      archivo.originalname,
      archivo.mimetype,
    );

    return `propiedades/${idPropiedad}/${idDocumento}-${Date.now()}.${extension}`;
  }

  private async subirArchivoStorage(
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
        'No se pudo guardar el documento en Supabase Storage',
        error.message,
      );
    }

    const urlPublica = this.supabaseService.cliente.storage
      .from(bucket)
      .getPublicUrl(rutaArchivo, {
        download: true,
      });

    return (
      urlPublica.data.publicUrl ||
      `${baseUrl}/storage/v1/object/public/${bucket}/${rutaArchivo}`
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
        'No se pudo eliminar el documento del almacenamiento',
        error.message,
      );
    }
  }

  private obtenerBucketDocumentos() {
    const bucket = this.configService.get<string>(
      'entorno.supabase.bucketDocumentos',
    );

    if (!bucket) {
      throw ApiException.solicitudInvalida(
        'No se encontro configurado el bucket de documentos',
      );
    }

    return bucket;
  }

  private normalizarNombreDocumento(
    valorFormulario?: string | null,
    nombreOriginal?: string | null,
  ) {
    const base =
      normalizarTextoEspacios(valorFormulario ?? '') ||
      obtenerNombreArchivoSinExtension(nombreOriginal ?? '');

    return base || 'documento-propiedad';
  }
}
