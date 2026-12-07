import { beforeEach, describe, expect, it } from '@jest/globals';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import {
  crearArchivoDocumentoPrueba,
  crearDocumentosPropiedadIntegracion,
} from '../../../soporte/integracion-prueba';

describe('Prueba de integracion - HU-13. DocumentosPropiedadService + repository + Storage mockeado', () => {
  let contexto: ReturnType<typeof crearDocumentosPropiedadIntegracion>;

  beforeEach(() => {
    contexto = crearDocumentosPropiedadIntegracion();
    contexto.propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
  });

  it('HU-13-CA-01: debe cargar documento valido y registrar metadatos', async () => {
    let documentoGuardado: Record<string, any> | undefined;

    contexto.documentosPropiedadRepository.crear.mockImplementation(
      (datos: Record<string, any>) => {
        documentoGuardado = datos;
        return Promise.resolve(datos);
      },
    );
    contexto.documentosPropiedadRepository.obtenerPorIdYPropiedad.mockImplementation(
      () => Promise.resolve(documentoGuardado),
    );

    const respuesta = await contexto.documentosPropiedadService.crear(
      idsPrueba.propiedad,
      {
        tipo_documento: 'titulo',
        nombre_archivo_original: 'Titulo de propiedad',
      },
      crearArchivoDocumentoPrueba(),
    );

    expect(contexto.storage.upload).toHaveBeenCalled();
    expect(contexto.documentosPropiedadRepository.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        id_propiedad: idsPrueba.propiedad,
        tipo_documento: 'titulo',
        nombre_bucket: 'documentos-propiedades',
      }),
    );
    expect(respuesta.datos?.tipo_documento).toBe('titulo');
  });

  it('HU-13-CA-02: debe rechazar documento con formato invalido antes de Storage', async () => {
    await esperarFalloApi(
      contexto.documentosPropiedadService.crear(
        idsPrueba.propiedad,
        { tipo_documento: 'otro' },
        crearArchivoDocumentoPrueba({
          mimetype: 'text/plain',
          originalname: 'nota.txt',
        }),
      ),
      400,
      'El formato del documento no esta permitido',
    );
    expect(contexto.storage.upload).not.toHaveBeenCalled();
  });

  it('HU-13-CA-03: debe generar acceso temporal de descarga con Storage mockeado', async () => {
    contexto.documentosPropiedadRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      {
        id_documento: 'doc-1',
        nombre_archivo_original: 'Titulo',
        nombre_bucket: 'documentos-propiedades',
        ruta_archivo_documento: 'propiedades/1/doc-1.pdf',
        tipo_mime_documento: 'application/pdf',
      },
    );

    const respuesta = await contexto.documentosPropiedadService.obtenerDescarga(
      idsPrueba.propiedad,
      'doc-1',
    );

    expect(contexto.storage.createSignedUrl).toHaveBeenCalledWith(
      'propiedades/1/doc-1.pdf',
      120,
      { download: 'Titulo.pdf' },
    );
    expect(respuesta.url_descarga).toBe(
      'https://storage.test/documento-firmado',
    );
  });

  it('HU-13-CA-04: debe eliminar documento y archivo asociado', async () => {
    contexto.documentosPropiedadRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      {
        id_documento: 'doc-1',
        nombre_bucket: 'documentos-propiedades',
        ruta_archivo_documento: 'propiedades/1/doc-1.pdf',
      },
    );
    contexto.documentosPropiedadRepository.eliminarFisico.mockResolvedValue(
      undefined,
    );

    const respuesta = await contexto.documentosPropiedadService.eliminar(
      idsPrueba.propiedad,
      'doc-1',
    );

    expect(contexto.storage.remove).toHaveBeenCalledWith([
      'propiedades/1/doc-1.pdf',
    ]);
    expect(respuesta.datos.id_documento).toBe('doc-1');
  });
});
