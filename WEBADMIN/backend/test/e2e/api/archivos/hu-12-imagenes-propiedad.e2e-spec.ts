import type { INestApplication } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { SupabaseService } from '../../../../src/common/database/supabase.service';
import { ImagenesPropiedadController } from '../../../../src/modules/imagenes-propiedad/imagenes-propiedad.controller';
import { ImagenesPropiedadRepository } from '../../../../src/modules/imagenes-propiedad/imagenes-propiedad.repository';
import { ImagenesPropiedadService } from '../../../../src/modules/imagenes-propiedad/imagenes-propiedad.service';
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
  idsE2E,
  imagenRegistroE2E,
} from '../../../soporte/e2e-datos-prueba';
import { crearSupabaseStorageMock } from '../../../soporte/integracion-prueba';

describe('Prueba E2E - HU-12. Gestion de imagenes de propiedad', () => {
  let app: INestApplication;
  let imagenesRepository: ReturnType<typeof crearMockE2E>;
  let propiedadesRepository: ReturnType<typeof crearMockE2E>;

  beforeEach(async () => {
    imagenesRepository = crearMockE2E([
      'listarPorPropiedad',
      'obtenerPorIdYPropiedad',
      'listarTodasPorPropiedad',
      'crear',
      'actualizar',
      'actualizarOrdenes',
      'eliminarFisico',
    ]);
    propiedadesRepository = crearMockE2E(['obtenerCompletaPorId']);
    const { supabaseService } = crearSupabaseStorageMock();
    app = await crearAppE2EPrueba({
      controllers: [ImagenesPropiedadController],
      providers: [
        ImagenesPropiedadService,
        { provide: ImagenesPropiedadRepository, useValue: imagenesRepository },
        { provide: PropiedadesRepository, useValue: propiedadesRepository },
        { provide: SupabaseService, useValue: supabaseService },
      ],
      configSobreescritura: {
        'entorno.supabase.bucketImagenes': 'imagenes-propiedades',
      },
    });
  });

  afterEach(async () => {
    await cerrarAppE2E(app);
  });

  it('HU-12-CA-01: POST /propiedades/:id/imagenes debe cargar imagen valida con multipart', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    imagenesRepository.listarTodasPorPropiedad.mockResolvedValue([]);
    imagenesRepository.crear.mockResolvedValue(undefined);
    imagenesRepository.obtenerPorIdYPropiedad.mockImplementation(
      (_idPropiedad: string, idImagen: string) =>
        Promise.resolve(imagenRegistroE2E({ id_imagen: idImagen })),
    );

    const respuesta = await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/imagenes`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .field('descripcion_imagen', 'Portada principal')
      .attach('archivo', Buffer.from('imagen-prueba'), {
        filename: 'portada.webp',
        contentType: 'image/webp',
      })
      .expect(201);

    expect(respuesta.body.datos.id_propiedad).toBe(idsPrueba.propiedad);
    expect(imagenesRepository.crear).toHaveBeenCalled();
  });

  it('HU-12-CA-02: POST /propiedades/:id/imagenes debe rechazar tipo de archivo invalido', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );

    await request(app.getHttpServer())
      .post(`/api/propiedades/${idsPrueba.propiedad}/imagenes`)
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .attach('archivo', Buffer.from('archivo'), {
        filename: 'archivo.txt',
        contentType: 'text/plain',
      })
      .expect(400);
  });

  it('HU-12-CA-04: PATCH /propiedades/:id/imagenes/:idImagen/portada debe mantener una sola portada', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    imagenesRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      imagenRegistroE2E({ id_imagen: idsE2E.imagen }),
    );
    imagenesRepository.listarTodasPorPropiedad.mockResolvedValue([
      imagenRegistroE2E({ id_imagen: 'img-1', es_portada_imagen: true }),
      imagenRegistroE2E({ id_imagen: idsE2E.imagen, es_portada_imagen: false }),
    ]);
    imagenesRepository.actualizarOrdenes.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .patch(
        `/api/propiedades/${idsPrueba.propiedad}/imagenes/${idsE2E.imagen}/portada`,
      )
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(imagenesRepository.actualizarOrdenes).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          id_imagen: idsE2E.imagen,
          es_portada_imagen: true,
        }),
      ]),
    );
  });

  it('HU-12-CA-05: DELETE /propiedades/:id/imagenes/:idImagen debe eliminar imagen y archivo asociado', async () => {
    propiedadesRepository.obtenerCompletaPorId.mockResolvedValue(
      propiedadDisponiblePrueba(),
    );
    imagenesRepository.obtenerPorIdYPropiedad.mockResolvedValue(
      imagenRegistroE2E({ id_imagen: idsE2E.imagen }),
    );
    imagenesRepository.eliminarFisico.mockResolvedValue(undefined);
    imagenesRepository.listarTodasPorPropiedad.mockResolvedValue([]);

    const respuesta = await request(app.getHttpServer())
      .delete(
        `/api/propiedades/${idsPrueba.propiedad}/imagenes/${idsE2E.imagen}`,
      )
      .set('Cookie', crearCookieAccesoE2E('ADMINISTRADOR'))
      .expect(200);

    expect(respuesta.body.datos.id_imagen).toBe(idsE2E.imagen);
    expect(imagenesRepository.eliminarFisico).toHaveBeenCalledWith(
      idsE2E.imagen,
    );
  });
});
