import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { DocumentosPropiedadService } from '../../../src/modules/documentos-propiedad/documentos-propiedad.service';
import { ImagenesPropiedadService } from '../../../src/modules/imagenes-propiedad/imagenes-propiedad.service';
import { crearConfigServicePrueba } from '../../soporte/auth-prueba';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import { crearSupabaseFalso } from '../../soporte/supabase-falso';

type Mock = jest.Mock<(...argumentos: any[]) => any>;
const fabricaMocks = (metodos: string[]) =>
  Object.fromEntries(
    metodos.map((m) => [m, jest.fn<(...a: any[]) => any>()]),
  ) as Record<string, Mock>;

const PDF = {
  originalname: 'contrato.final.pdf',
  mimetype: 'application/pdf',
  size: 100,
  buffer: Buffer.from('%PDF'),
};
const JPG = {
  originalname: 'foto',
  mimetype: 'image/jpeg',
  size: 100,
  buffer: Buffer.from('jpg'),
};

describe('DocumentosPropiedadService - Storage privado, reemplazo y compensacion (HU-13)', () => {
  let documentos: Record<string, Mock>;
  let propiedades: Record<string, Mock>;
  const documentoActual = {
    id_documento: 'd1',
    nombre_bucket: 'docs',
    ruta_archivo_documento: 'propiedades/p1/d1-1.pdf',
    url_publica_documento: 'u',
    tipo_mime_documento: 'application/pdf',
    tamano_bytes_documento: 10,
    nombre_archivo_original: 'Original',
  };

  const crear = (
    config: Record<string, string | undefined> = {},
    storage: Parameters<typeof crearSupabaseFalso>[1] = {},
  ) => {
    const falso = crearSupabaseFalso(undefined, storage);
    const servicio = new DocumentosPropiedadService(
      documentos as never,
      propiedades as never,
      crearConfigServicePrueba({
        'entorno.supabase.bucketDocumentos': 'docs',
        ...config,
      }),
      falso.supabaseService,
    );
    return { servicio, ...falso };
  };

  beforeEach(() => {
    documentos = fabricaMocks([
      'listarPorPropiedad',
      'obtenerPorIdYPropiedad',
      'crear',
      'actualizar',
      'eliminarFisico',
    ]);
    propiedades = fabricaMocks(['obtenerCompletaPorId']);
    documentos.obtenerPorIdYPropiedad.mockResolvedValue(documentoActual);
  });

  it('POSITIVO: crea el documento usando el nombre del archivo sin extension si el formulario viene vacio', async () => {
    const { servicio, almacenamiento } = crear();

    await servicio.crear(
      'p1',
      { nombre_archivo_original: '', tipo_documento: 'contrato' },
      PDF,
    );

    expect(almacenamiento.getPublicUrl).toHaveBeenCalledWith(
      expect.stringMatching(/\.pdf$/),
      { download: true },
    );
    expect(documentos.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre_archivo_original: 'contrato.final',
        observaciones_documento: null,
        tipo_documento: 'contrato',
      }),
    );
  });

  it('POSITIVO: si no hay nombre de formulario ni de archivo usa "documento-propiedad"', async () => {
    const { servicio } = crear(
      {},
      { getPublicUrl: () => ({ data: { publicUrl: '' } }) },
    );

    await servicio.crear(
      'p1',
      { nombre_archivo_original: '   ', tipo_documento: 'otro' },
      { ...PDF, originalname: '' },
    );

    expect(documentos.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre_archivo_original: 'documento-propiedad',
        url_publica_documento: expect.stringContaining(
          'http://localhost:54321/storage/v1/object/public/docs/propiedades/p1/',
        ),
      }),
    );
  });

  it('NEGATIVO: si falla el registro en base elimina el archivo subido y propaga el error', async () => {
    documentos.crear.mockRejectedValue(new Error('fallo de insercion'));
    const { servicio, almacenamiento } = crear();

    await expect(
      servicio.crear(
        'p1',
        { nombre_archivo_original: 'x', tipo_documento: 'otro' },
        PDF,
      ),
    ).rejects.toThrow('fallo de insercion');
    expect(almacenamiento.remove).toHaveBeenCalledWith([
      almacenamiento.upload.mock.calls[0][0],
    ]);
  });

  it('NEGATIVO: bucket no configurado, error de subida y documento excedido se rechazan sin registrar', async () => {
    await esperarFalloApi(
      crear({ 'entorno.supabase.bucketDocumentos': undefined }).servicio.crear(
        'p1',
        { nombre_archivo_original: 'x', tipo_documento: 'otro' },
        PDF,
      ),
      400,
      'No se encontro configurado el bucket de documentos',
    );
    await esperarFalloApi(
      crear(
        {},
        { upload: async () => ({ data: null, error: { message: 'x' } }) },
      ).servicio.crear(
        'p1',
        { nombre_archivo_original: 'x', tipo_documento: 'otro' },
        PDF,
      ),
      400,
      'No se pudo guardar el documento en Supabase Storage',
    );
    await esperarFalloApi(
      crear().servicio.crear(
        'p1',
        { nombre_archivo_original: 'x', tipo_documento: 'otro' },
        { ...PDF, size: 5 * 1024 * 1024 + 1 },
      ),
      400,
      'El documento supera el limite de 5 MB',
    );
    expect(documentos.crear).not.toHaveBeenCalled();
  });

  it('POSITIVO: reemplaza el archivo, actualiza metadatos y elimina el archivo anterior', async () => {
    const { servicio, almacenamiento } = crear();

    await servicio.actualizar(
      'p1',
      'd1',
      {
        nombre_archivo_original: '',
        tipo_documento: 'titulo',
        observaciones_documento: undefined,
      },
      {
        ...PDF,
        originalname: 'nuevo.docx',
        mimetype:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
    );

    expect(documentos.actualizar).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({
        tipo_documento: 'titulo',
        nombre_archivo_original: 'nuevo',
        ruta_archivo_documento: expect.stringMatching(/\.docx$/),
        tipo_mime_documento:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
    );
    expect(almacenamiento.remove).toHaveBeenCalledWith([
      'propiedades/p1/d1-1.pdf',
    ]);
  });

  it('POSITIVO: actualiza solo metadatos conservando nombre y archivo actuales', async () => {
    const { servicio, almacenamiento } = crear();

    await servicio.actualizar('p1', 'd1', {
      observaciones_documento: 'Revisado',
    });

    expect(documentos.actualizar).toHaveBeenCalledWith(
      'd1',
      expect.not.objectContaining({
        nombre_archivo_original: expect.anything(),
        ruta_archivo_documento: expect.anything(),
      }),
    );
    expect(almacenamiento.upload).not.toHaveBeenCalled();
  });

  it('NEGATIVO: si falla la actualizacion con archivo nuevo elimina el nuevo archivo; sin archivo no toca Storage', async () => {
    documentos.actualizar.mockRejectedValue(new Error('fallo'));
    const conArchivo = crear();
    const sinArchivo = crear();

    await expect(
      conArchivo.servicio.actualizar('p1', 'd1', {}, PDF),
    ).rejects.toThrow('fallo');
    await expect(
      sinArchivo.servicio.actualizar('p1', 'd1', {}),
    ).rejects.toThrow('fallo');

    expect(conArchivo.almacenamiento.remove).toHaveBeenCalledWith([
      conArchivo.almacenamiento.upload.mock.calls[0][0],
    ]);
    expect(sinArchivo.almacenamiento.remove).not.toHaveBeenCalled();
  });

  it('NEGATIVO: no reemplaza con un formato no permitido', async () => {
    await esperarFalloApi(
      crear().servicio.actualizar(
        'p1',
        'd1',
        {},
        { ...PDF, mimetype: 'image/png' },
      ),
      400,
      'El formato del documento no esta permitido',
    );
  });

  it('POSITIVO: la descarga usa URL firmada de 120 segundos con nombre y extension; usa valores por defecto si faltan', async () => {
    const { servicio, almacenamiento } = crear();
    documentos.obtenerPorIdYPropiedad.mockResolvedValueOnce({
      ...documentoActual,
      ruta_archivo_documento: 'sin-extension',
      tipo_mime_documento: null,
      nombre_archivo_original: '',
    });

    const conDefectos = await servicio.obtenerDescarga('p1', 'd1');
    const normal = await servicio.obtenerDescarga('p1', 'd1');

    expect(conDefectos.nombre_descarga).toBe('documento-propiedad.bin');
    expect(normal).toEqual({
      url_descarga: 'https://storage.falso/firmada',
      nombre_descarga: 'Original.pdf',
    });
    expect(almacenamiento.createSignedUrl).toHaveBeenLastCalledWith(
      'propiedades/p1/d1-1.pdf',
      120,
      { download: 'Original.pdf' },
    );
  });

  it.each([
    [{ data: null, error: { message: 'Object not found' } }],
    [{ data: { signedUrl: '' }, error: null }],
  ])(
    'NEGATIVO: informa error controlado si no se puede firmar la descarga %#',
    async (resultado) => {
      await esperarFalloApi(
        crear(
          {},
          { createSignedUrl: async () => resultado },
        ).servicio.obtenerDescarga('p1', 'd1'),
        400,
        'No se pudo preparar la descarga del documento',
      );
    },
  );

  it('NEGATIVO: no elimina el registro si Storage no pudo borrar el archivo; POSITIVO: limite de 5 MB y listado', async () => {
    const servicio = crear(
      {},
      { remove: async () => ({ data: null, error: { message: 'x' } }) },
    ).servicio;
    documentos.listarPorPropiedad.mockResolvedValue({ registros: [] });

    await esperarFalloApi(
      servicio.eliminar('p1', 'd1'),
      400,
      'No se pudo eliminar el documento del almacenamiento',
    );
    await servicio.listar('p1', {});
    await servicio.obtenerPorId('p1', 'd1');

    expect(documentos.eliminarFisico).not.toHaveBeenCalled();
    expect(servicio.obtenerLimiteDocumentoBytes()).toBe(5 * 1024 * 1024);
  });
});

describe('ImagenesPropiedadService - portada, orden y compensacion (HU-12)', () => {
  let imagenes: Record<string, Mock>;
  let propiedades: Record<string, Mock>;
  const imagen = (id: string, portada = false, orden = 1) => ({
    id_imagen: id,
    es_portada_imagen: portada,
    orden_imagen: orden,
    nombre_bucket: 'img',
    ruta_archivo: `r-${id}.jpg`,
    url_imagen: 'u',
    tipo_mime_imagen: 'image/jpeg',
    tamano_bytes_imagen: 1,
  });

  const crear = (
    config: Record<string, string | undefined> = {},
    storage: Parameters<typeof crearSupabaseFalso>[1] = {},
  ) => {
    const falso = crearSupabaseFalso(undefined, storage);
    const servicio = new ImagenesPropiedadService(
      imagenes as never,
      propiedades as never,
      crearConfigServicePrueba({
        'entorno.supabase.bucketImagenes': 'img',
        ...config,
      }),
      falso.supabaseService,
    );
    return { servicio, ...falso };
  };

  beforeEach(() => {
    imagenes = fabricaMocks([
      'listarPorPropiedad',
      'obtenerPorIdYPropiedad',
      'listarTodasPorPropiedad',
      'crear',
      'actualizar',
      'actualizarOrdenes',
      'eliminarFisico',
    ]);
    propiedades = fabricaMocks(['obtenerCompletaPorId']);
    imagenes.obtenerPorIdYPropiedad.mockResolvedValue(imagen('i1', true, 0));
  });

  it('POSITIVO: la segunda imagen se agrega al final sin cambiar la portada existente', async () => {
    imagenes.listarTodasPorPropiedad
      .mockResolvedValueOnce([imagen('i1', true, 0)])
      .mockResolvedValueOnce([imagen('i1', true, 0), imagen('i2', false, 2)]);
    const { servicio } = crear(
      {},
      { getPublicUrl: () => ({ data: { publicUrl: '' } }) },
    );

    await servicio.crear('p1', {}, JPG);

    expect(imagenes.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        orden_imagen: 2,
        descripcion_imagen: null,
        url_imagen: expect.stringContaining('/storage/v1/object/public/img/'),
        ruta_archivo: expect.stringMatching(/\.jpg$/),
      }),
    );
    expect(imagenes.actualizarOrdenes).toHaveBeenCalledWith([
      { id_imagen: 'i1', es_portada_imagen: true, orden_imagen: 0 },
      { id_imagen: 'i2', es_portada_imagen: false, orden_imagen: 1 },
    ]);
  });

  it('NEGATIVO: si falla el registro elimina el archivo subido; bucket faltante y error de subida se rechazan', async () => {
    imagenes.listarTodasPorPropiedad.mockResolvedValue([]);
    imagenes.crear.mockRejectedValue(new Error('fallo'));
    const conFallo = crear();

    await expect(conFallo.servicio.crear('p1', {}, JPG)).rejects.toThrow(
      'fallo',
    );
    await esperarFalloApi(
      crear({ 'entorno.supabase.bucketImagenes': undefined }).servicio.crear(
        'p1',
        {},
        JPG,
      ),
      400,
      'No se encontro configurado el bucket de imagenes',
    );
    await esperarFalloApi(
      crear(
        {},
        { upload: async () => ({ data: null, error: { message: 'x' } }) },
      ).servicio.crear('p1', {}, JPG),
      400,
      'No se pudo guardar la imagen en Supabase Storage',
    );

    expect(conFallo.almacenamiento.remove).toHaveBeenCalledWith([
      conFallo.almacenamiento.upload.mock.calls[0][0],
    ]);
  });

  it('POSITIVO: reemplaza el archivo de una imagen y borra el anterior; solo descripcion no toca Storage', async () => {
    const conArchivo = crear();
    const sinArchivo = crear();

    await conArchivo.servicio.actualizar(
      'p1',
      'i1',
      { descripcion_imagen: undefined },
      JPG,
    );
    await sinArchivo.servicio.actualizar('p1', 'i1', {
      descripcion_imagen: 'Nueva',
    });

    expect(conArchivo.almacenamiento.remove).toHaveBeenCalledWith(['r-i1.jpg']);
    expect(imagenes.actualizar).toHaveBeenNthCalledWith(
      2,
      'i1',
      expect.objectContaining({ descripcion_imagen: 'Nueva' }),
    );
    expect(sinArchivo.almacenamiento.upload).not.toHaveBeenCalled();
  });

  it('NEGATIVO: si falla la actualizacion con archivo nuevo borra el nuevo; sin archivo propaga sin tocar Storage', async () => {
    imagenes.actualizar.mockRejectedValue(new Error('fallo'));
    const conArchivo = crear();
    const sinArchivo = crear();

    await expect(
      conArchivo.servicio.actualizar('p1', 'i1', {}, JPG),
    ).rejects.toThrow('fallo');
    await expect(
      sinArchivo.servicio.actualizar('p1', 'i1', {}),
    ).rejects.toThrow('fallo');

    expect(conArchivo.almacenamiento.remove).toHaveBeenCalledTimes(1);
    expect(sinArchivo.almacenamiento.remove).not.toHaveBeenCalled();
  });

  it('LIMITE: reordenar con una sola imagen no cambia nada; sin portada marcada toma la primera', async () => {
    imagenes.listarTodasPorPropiedad.mockResolvedValueOnce([imagen('i1')]);
    const unica = await crear().servicio.reordenar('p1', {
      ids_imagenes: ['i1'],
    });
    imagenes.listarTodasPorPropiedad.mockResolvedValue([
      imagen('i1'),
      imagen('i2'),
      imagen('i3'),
    ]);
    await crear().servicio.reordenar('p1', {
      ids_imagenes: ['i1', 'i3', 'i2'],
    });

    expect(unica.mensaje).toBe('No hay suficientes imagenes para reordenar');
    expect(imagenes.actualizarOrdenes).toHaveBeenCalledWith([
      { id_imagen: 'i1', es_portada_imagen: true, orden_imagen: 0 },
      { id_imagen: 'i3', es_portada_imagen: false, orden_imagen: 1 },
      { id_imagen: 'i2', es_portada_imagen: false, orden_imagen: 2 },
    ]);
  });

  it('NEGATIVO: reordenar con ids repetidos o faltantes se rechaza', async () => {
    imagenes.listarTodasPorPropiedad.mockResolvedValue([
      imagen('i1', true, 0),
      imagen('i2'),
      imagen('i3'),
    ]);

    await esperarFalloApi(
      crear().servicio.reordenar('p1', { ids_imagenes: ['i2', 'i2'] }),
      400,
      'El orden enviado no coincide con las imagenes registradas',
    );
  });

  it('POSITIVO: al eliminar la ultima imagen no hay coleccion que normalizar; elimina solo si Storage borra', async () => {
    imagenes.listarTodasPorPropiedad.mockResolvedValue([]);
    await crear().servicio.eliminar('p1', 'i1');
    await esperarFalloApi(
      crear(
        {},
        { remove: async () => ({ data: null, error: { message: 'x' } }) },
      ).servicio.eliminar('p1', 'i1'),
      400,
      'No se pudo eliminar la imagen del almacenamiento',
    );

    expect(imagenes.eliminarFisico).toHaveBeenCalledTimes(1);
    expect(imagenes.actualizarOrdenes).not.toHaveBeenCalled();
  });

  it('POSITIVO: marcar portada con id inexistente en la coleccion conserva la portada actual; listar y limite', async () => {
    imagenes.listarTodasPorPropiedad.mockResolvedValue([
      imagen('i1'),
      imagen('i2', true, 0),
    ]);
    imagenes.listarPorPropiedad.mockResolvedValue({ registros: [] });
    const servicio = crear().servicio;

    await servicio.marcarPortada('p1', 'i9');
    await servicio.listar('p1', {});
    await servicio.obtenerPorId('p1', 'i1');

    expect(imagenes.actualizarOrdenes).toHaveBeenCalledWith([
      { id_imagen: 'i2', es_portada_imagen: true, orden_imagen: 0 },
      { id_imagen: 'i1', es_portada_imagen: false, orden_imagen: 1 },
    ]);
    expect(servicio.obtenerLimiteImagenBytes()).toBe(300 * 1024);
  });
});
