import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { crearAppModuloCompletoSinPersistencia } from '../../soporte/app-modulo-completo';

describe('E2E API con AppModule completo sin persistencia: salud y politicas globales', () => {
  let app: INestApplication;
  let cerrar: () => Promise<void>;

  beforeAll(async () => {
    ({ app, cerrar } = await crearAppModuloCompletoSinPersistencia());
  });

  afterAll(async () => {
    await cerrar?.();
  });

  it('SALUD POSITIVO: GET /api/salud responde operativo con envoltura estandar sin autenticacion', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/api/salud')
      .expect(200);

    expect(respuesta.body).toMatchObject({
      exito: true,
      mensaje: 'Operacion realizada correctamente',
      datos: { servicio: 'WEBADMIN backend', estado: 'operativo' },
    });
    expect(Number.isNaN(Date.parse(respuesta.body.datos.fecha))).toBe(false);
  });

  it('SEGURIDAD POSITIVO: Helmet agrega cabeceras de proteccion a las respuestas', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/api/salud')
      .expect(200);

    expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
    expect(respuesta.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(respuesta.headers['x-powered-by']).toBeUndefined();
  });

  it('SEGURIDAD POSITIVO: CORS permite credenciales al origen configurado de WEBADMIN', async () => {
    const respuesta = await request(app.getHttpServer())
      .options('/api/salud')
      .set('Origin', 'http://localhost:3100')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(respuesta.headers['access-control-allow-origin']).toBe(
      'http://localhost:3100',
    );
    expect(respuesta.headers['access-control-allow-credentials']).toBe('true');
  });

  it('SEGURIDAD NEGATIVO: CORS no refleja un origen desconocido', async () => {
    const respuesta = await request(app.getHttpServer())
      .options('/api/salud')
      .set('Origin', 'https://sitio-no-autorizado.example')
      .set('Access-Control-Request-Method', 'GET');

    expect(respuesta.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('SEGURIDAD NEGATIVO: las rutas protegidas del modulo completo exigen sesion (401) antes de consultar persistencia', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/api/clientes')
      .expect(401);

    expect(respuesta.body).toEqual({
      exito: false,
      mensaje: 'Debes iniciar sesion para continuar',
    });
  });

  it('API NEGATIVO: una ruta inexistente devuelve 404 con mensaje controlado', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/api/no-existe')
      .expect(404);

    expect(respuesta.body).toEqual({
      exito: false,
      mensaje: 'Cannot GET /api/no-existe',
      errores: 'Cannot GET /api/no-existe',
    });
  });

  it('SEGURIDAD LIMITE: el Throttler global permite 120 solicitudes por minuto y rechaza la 121 con 429', async () => {
    const { app: appLimite, cerrar: cerrarLimite } =
      await crearAppModuloCompletoSinPersistencia();
    try {
      const servidor = appLimite.getHttpServer();
      const estados: number[] = [];
      for (let indice = 0; indice < 121; indice += 1) {
        estados.push((await request(servidor).get('/api/salud')).status);
      }

      expect(estados.slice(0, 120).every((estado) => estado === 200)).toBe(
        true,
      );
      expect(estados[120]).toBe(429);
    } finally {
      await cerrarLimite();
    }
  });
});
