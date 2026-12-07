import { ContextoQa, crearContextoQa } from '../../soporte/qa/app-qa';
import { iniciarSesionWeb } from '../../soporte/qa/sesion-qa';

function fechaLaPaz(desplazamientoDias: number) {
  const fecha = new Date(Date.now() + desplazamientoDias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
  }).format(fecha);
}

describe('Integracion real: invariante de agenda sin cruces ante solicitudes simultaneas (HU-16, HU-40, HU-43)', () => {
  let qa: ContextoQa;

  beforeAll(async () => {
    qa = await crearContextoQa();
  });

  afterAll(async () => {
    await qa?.cerrar();
  });

  it('HU-16 INVARIANTE: dos visitas simultaneas en el mismo horario del mismo asesor dejan una sola cita activa', async () => {
    const secretaria = await qa.datos.crearUsuario('SECRETARIA');
    const asesor = await qa.datos.crearUsuario('ASESOR');
    const cookies = await iniciarSesionWeb(qa, secretaria);
    const { propiedad: propiedadA } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const { propiedad: propiedadB } = await qa.datos.crearPropiedad({
      captador: asesor,
      colocador: asesor,
    });
    const cuerpo = (idPropiedad: string) => ({
      id_propiedad: idPropiedad,
      id_usuario_asesor: asesor.id_usuario,
      fecha_cita: fechaLaPaz(4),
      hora_inicio_cita: '10:00',
      duracion_minutos_cita: 180,
    });

    const respuestas = await Promise.all([
      qa
        .http()
        .post('/api/visitas')
        .set('Cookie', cookies)
        .send(cuerpo(propiedadA.id_propiedad)),
      qa
        .http()
        .post('/api/visitas')
        .set('Cookie', cookies)
        .send(cuerpo(propiedadB.id_propiedad)),
    ]);

    const estados = respuestas.map((respuesta) => respuesta.status).sort();
    expect(estados).toEqual([201, 409]);
    expect(
      await qa.datos.contar('citavisita', {
        id_usuario_asesor: asesor.id_usuario,
        es_activo_cita: true,
      }),
    ).toBe(1);
  });
});
