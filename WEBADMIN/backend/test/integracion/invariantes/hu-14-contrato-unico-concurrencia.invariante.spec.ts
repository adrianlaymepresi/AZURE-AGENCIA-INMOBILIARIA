import { ContextoQa, crearContextoQa } from '../../soporte/qa/app-qa';
import { iniciarSesionWeb } from '../../soporte/qa/sesion-qa';

function fechaHoyLaPaz() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(new Date());
}

describe('Integracion real: invariante de contrato unico por propiedad ante solicitudes simultaneas (HU-14)', () => {
  let qa: ContextoQa;

  beforeAll(async () => {
    qa = await crearContextoQa();
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-14 INVARIANTE: dos altas simultaneas sobre la misma propiedad dejan un solo contrato operativo', async () => {
    const secretaria = await qa.datos.crearUsuario('SECRETARIA');
    const asesor = await qa.datos.crearUsuario('ASESOR');
    const cookies = await iniciarSesionWeb(qa, secretaria);
    const { propiedad } = await qa.datos.crearPropiedad({
      tipo: 'venta',
      colocador: asesor,
    });
    const clienteA = await qa.datos.crearCliente();
    const clienteB = await qa.datos.crearCliente();
    const cuerpo = (idCliente: string) => ({
      id_propiedad: propiedad.id_propiedad,
      id_cliente: idCliente,
      modalidad_pago_contrato: 'contado',
      precio_cierre_contrato: 100000,
      fecha_inicio_contrato: fechaHoyLaPaz(),
    });

    const respuestas = await Promise.all([
      qa
        .http()
        .post('/api/pagos')
        .set('Cookie', cookies)
        .send(cuerpo(clienteA.id_cliente)),
      qa
        .http()
        .post('/api/pagos')
        .set('Cookie', cookies)
        .send(cuerpo(clienteB.id_cliente)),
    ]);

    const estados = respuestas.map((respuesta) => respuesta.status).sort();
    expect(estados).toEqual([201, 409]);
    expect(
      await qa.datos.contar('contratooperacion', {
        id_propiedad: propiedad.id_propiedad,
      }),
    ).toBe(1);
  });
});
