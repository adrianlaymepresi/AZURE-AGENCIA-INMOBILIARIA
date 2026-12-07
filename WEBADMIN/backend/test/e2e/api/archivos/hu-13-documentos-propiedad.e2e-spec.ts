import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { SupabaseService } from '../../../../src/common/database/supabase.service';
import { DocumentosPropiedadController } from '../../../../src/modules/documentos-propiedad/documentos-propiedad.controller';
import { DocumentosPropiedadRepository } from '../../../../src/modules/documentos-propiedad/documentos-propiedad.repository';
import { DocumentosPropiedadService } from '../../../../src/modules/documentos-propiedad/documentos-propiedad.service';
import { PropiedadesRepository } from '../../../../src/modules/propiedades/propiedades.repository';
import {
  cerrarAppE2E,
  crearAppE2EPrueba,
  crearCookieAccesoE2E,
} from '../../../soporte/app-e2e-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
} from '../../../soporte/datos-prueba';
import {
  crearMockE2E,
  documentoRegistroE2E,
  idsE2E,
} from '../../../soporte/e2e-datos-prueba';
import { crearSupabaseStorageMock } from '../../../soporte/integracion-prueba';

describe('Prueba E2E - HU-13. Gestion de documentos de propiedad', () => {
  let app: INestApplication;
  let documentosRepository: ReturnType<typeof crearMockE2E>;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    documentosRepository = crearMockE2E([
      'listarPorPropiedad',
      'obtenerPorIdYPropiedad',
      'crear',
      'actualizar',
      'eliminarFisico',
    ]);
    propiedadesRepository = crearMockE2E(['obtenerCompletaPorId']);
    const { supabaseService } = crearSupabaseStorageMock();
    app = await crearAppE2EPrueba({
      controllers: [DocumentosPropiedadController],
      providers: [
        DocumentosPropiedadService,
        {
          provide: DocumentosPropiedadRepository,
          useValue: documentosRepository,
        },
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        { provide: SupabaseService, useValue: supabaseService },
      ],
      configSobreescritura: {
        'entorno.supabase.bucketDocumentos': 'documentos-propiedades',
      },
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-13-CA-01: POST /propiedades/:id/documentos debe cargar documento valido', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    documentosRepository.crear.mockResolvedValue(undefined);
    documentosRepository.obtenerPorIdYPropiedad.mockImplementation(
      (_idPropiedad: string, idDocumento: string) =>
        Promise.resolve(documentoRegistroE2E({ id_documento: idDocumento })),
    );

    const respuesta = await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/documentos`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .field('nombre_archivo_original', 'Contrato firmado')
      .field('tipo_documento', 'contrato')
      .attach('archivo', Buffer.from('documento-prueba'), {
        filename: 'contrato.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    expect(respuesta.body.datos.id_propiedad).toBe(idsPrueba.propiedad);
    expect(documentosRepository.crear).toHaveBeenCalled();
  });

  it('HU-13-CA-02: POST /propiedades/:id/documentos debe rechazar formato invalido', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );

    await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/documentos`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .field('nombre_archivo_original', 'Archivo invalido')
      .field('tipo_documento', 'contrato')
      .attach('archivo', Buffer.from('archivo'), {
        filename: 'archivo.txt',
        contentType: 'text/plain',
      })
      .expect(400);
  });

  it('HU-13-CA-03: GET /propiedades/:id/documentos/:idDocumento/descarga debe generar acceso temporal seguro', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    documentosRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      documentoRegistroE2E({ id_documento: idsE2E.documento }),
    );

    const respuesta = await request(app.getHttpServer())
      .get(
        `/api/propiedades/${idsPrueba.propiedad}/documentos/${idsE2E.documento}/descarga`,
      )
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(respuesta.body.datos.url_descarga).toContain('https://storage.test');
  });

  it('HU-13-CA-04: DELETE /propiedades/:id/documentos/:idDocumento debe eliminar documento y archivo asociado', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    documentosRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      documentoRegistroE2E({ id_documento: idsE2E.documento }),
    );
    documentosRepository.eliminarFisico.mockResolvedValue(undefined);

    const respuesta = await request(app.getHttpServer())
      .delete(
        `/api/propiedades/${idsPrueba.propiedad}/documentos/${idsE2E.documento}`,
      )
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(respuesta.body.datos.id_documento).toBe(idsE2E.documento);
    expect(documentosRepository.eliminarFisico).toHaveBeenCalledWith(
      idsE2E.documento,
    );
  });
});
