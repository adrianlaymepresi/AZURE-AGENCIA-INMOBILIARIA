import { jest } from '@jest/globals';
import { ConfiguracionesService } from '../../src/modules/configuraciones/configuraciones.service';
import { DocumentosPropiedadService } from '../../src/modules/documentos-propiedad/documentos-propiedad.service';
import { ImagenesPropiedadService } from '../../src/modules/imagenes-propiedad/imagenes-propiedad.service';
import { PublicoService } from '../../src/modules/publico/publico.service';
import { crearConfigServicePrueba } from './auth-prueba';
import {
  crearMockConfiguracionesRepository,
  crearMockPropiedadesRepository,
  crearMockPublicoRepository,
} from './mocks-prueba';

type FuncionMock = (...argumentos: any[]) => any;

export function crearMockConMetodosIntegracion<T extends string>(metodos: T[]) {
  const mock = {} as Record<T, any>;

  metodos.forEach((metodo) => {
    mock[metodo] = jest.fn<FuncionMock>();
  });

  return mock;
}

export function crearArchivoImagenPrueba(
  sobreescritura: Partial<{
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }> = {},
) {
  return {
    originalname: 'portada.webp',
    mimetype: 'image/webp',
    size: 120 * 1024,
    buffer: Buffer.from('imagen-prueba'),
    ...sobreescritura,
  };
}

export function crearArchivoDocumentoPrueba(
  sobreescritura: Partial<{
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
  }> = {},
) {
  return {
    originalname: 'documento.pdf',
    mimetype: 'application/pdf',
    size: 300 * 1024,
    buffer: Buffer.from('documento-prueba'),
    ...sobreescritura,
  };
}

export function crearSupabaseStorageMock() {
  const upload = jest.fn<FuncionMock>().mockResolvedValue({ error: null });
  const remove = jest.fn<FuncionMock>().mockResolvedValue({ error: null });
  const getPublicUrl = jest.fn<FuncionMock>().mockReturnValue({
    data: {
      publicUrl: 'https://storage.test/archivo-prueba',
    },
  });
  const createSignedUrl = jest.fn<FuncionMock>().mockResolvedValue({
    data: {
      signedUrl: 'https://storage.test/documento-firmado',
    },
    error: null,
  });
  const from = jest.fn<FuncionMock>().mockReturnValue({
    upload,
    remove,
    getPublicUrl,
    createSignedUrl,
  });

  return {
    supabaseService: {
      cliente: {
        storage: {
          from,
        },
      },
    },
    storage: {
      from,
      upload,
      remove,
      getPublicUrl,
      createSignedUrl,
    },
  };
}

export function crearImagenesPropiedadIntegracion() {
  const imagenesPropiedadRepository = crearMockConMetodosIntegracion([
    'listarPorPropiedad',
    'obtenerPorIdYPropiedad',
    'listarTodasPorPropiedad',
    'crear',
    'actualizar',
    'actualizarOrdenes',
    'eliminarFisico',
  ]);
  const propiedadesRepository = crearMockPropiedadesRepository();
  const configService = crearConfigServicePrueba({
    'entorno.supabase.bucketImagenes': 'imagenes-propiedades',
  });
  const { supabaseService, storage } = crearSupabaseStorageMock();
  const imagenesPropiedadService = new ImagenesPropiedadService(
    imagenesPropiedadRepository as never,
    propiedadesRepository as never,
    configService,
    supabaseService as never,
  );

  return {
    imagenesPropiedadService,
    imagenesPropiedadRepository,
    propiedadesRepository,
    storage,
  };
}

export function crearDocumentosPropiedadIntegracion() {
  const documentosPropiedadRepository = crearMockConMetodosIntegracion([
    'listarPorPropiedad',
    'obtenerPorIdYPropiedad',
    'crear',
    'actualizar',
    'eliminarFisico',
  ]);
  const propiedadesRepository = crearMockPropiedadesRepository();
  const configService = crearConfigServicePrueba({
    'entorno.supabase.bucketDocumentos': 'documentos-propiedades',
  });
  const { supabaseService, storage } = crearSupabaseStorageMock();
  const documentosPropiedadService = new DocumentosPropiedadService(
    documentosPropiedadRepository as never,
    propiedadesRepository as never,
    configService,
    supabaseService as never,
  );

  return {
    documentosPropiedadService,
    documentosPropiedadRepository,
    propiedadesRepository,
    storage,
  };
}

export function crearPublicoIntegracion() {
  const publicoRepository = crearMockPublicoRepository();
  const configuracionesRepository = crearMockConfiguracionesRepository();
  const publicoService = new PublicoService(
    publicoRepository as never,
    configuracionesRepository as never,
  );

  return {
    publicoService,
    publicoRepository,
    configuracionesRepository,
  };
}

export function crearConfiguracionesIntegracion() {
  const configuracionesRepository = crearMockConfiguracionesRepository();
  const configuracionesService = new ConfiguracionesService(
    configuracionesRepository as never,
  );

  return {
    configuracionesService,
    configuracionesRepository,
  };
}
