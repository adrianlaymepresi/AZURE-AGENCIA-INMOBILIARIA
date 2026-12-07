import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { esperarFalloApi } from '../../soporte/assertions-prueba';
import {
  idsPrueba,
  propiedadDisponiblePrueba,
  usuarioJwtPrueba,
  visitaPrueba,
} from '../../soporte/datos-prueba';
import { crearVisitasServiceUnitario } from '../../soporte/unitarias-prueba';

describe('Prueba unitaria - HU-44. Marcado de asistencia con geolocalizacion', () => {
  let contexto: ReturnType<typeof crearVisitasServiceUnitario>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-16T20:00:00.000Z'));
    contexto = crearVisitasServiceUnitario();
    contexto.visitasRepository.actualizar.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function visitaConfirmadaDentroVentana() {
    return visitaPrueba({
      estado_cita: 'confirmada',
      es_activo_cita: true,
      id_usuario_asesor: idsPrueba.usuarioAsesor,
      fecha_inicio_cita: '2026-05-16T19:45:00.000Z',
      fecha_fin_cita: '2026-05-16T22:45:00.000Z',
      propiedad: propiedadDisponiblePrueba({
        id_usuario_colocador: idsPrueba.usuarioAsesor,
      }),
    });
  }

  it('HU-44-CA-01 / RF-67: debe marcar asistencia cuando el asesor esta dentro del radio permitido', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaConfirmadaDentroVentana(),
    );

    await contexto.visitasService.marcarAsistenciaMovil(
      usuarioJwtPrueba('ASESOR'),
      idsPrueba.cita,
      {
        latitud_usuario: -19.0473,
        longitud_usuario: -65.2592,
      },
    );

    expect(contexto.visitasRepository.actualizar).toHaveBeenCalledWith(
      idsPrueba.cita,
      expect.objectContaining({
        estado_cita: 'realizada',
        es_activo_cita: false,
      }),
    );
  });

  it('HU-44-CA-02 / RF-67: debe rechazar asistencia fuera del radio permitido', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaConfirmadaDentroVentana(),
    );

    await esperarFalloApi(
      contexto.visitasService.marcarAsistenciaMovil(
        usuarioJwtPrueba('ASESOR'),
        idsPrueba.cita,
        {
          latitud_usuario: -19.0473,
          longitud_usuario: -66.2592,
        },
      ),
      400,
      'Aun no estas dentro de la zona permitida para marcar asistencia',
    );
    expect(contexto.visitasRepository.actualizar).not.toHaveBeenCalled();
  });

  it('HU-44-CA-03 / RF-67: debe rechazar asistencia fuera de la ventana horaria', async () => {
    contexto.visitasRepository.obtenerCompletaPorId.mockResolvedValue(
      visitaPrueba({
        estado_cita: 'confirmada',
        es_activo_cita: true,
        id_usuario_asesor: idsPrueba.usuarioAsesor,
        fecha_inicio_cita: '2026-05-17T20:00:00.000Z',
        fecha_fin_cita: '2026-05-17T23:00:00.000Z',
        propiedad: propiedadDisponiblePrueba({
          id_usuario_colocador: idsPrueba.usuarioAsesor,
        }),
      }),
    );

    await esperarFalloApi(
      contexto.visitasService.marcarAsistenciaMovil(
        usuarioJwtPrueba('ASESOR'),
        idsPrueba.cita,
        {
          latitud_usuario: -19.0473,
          longitud_usuario: -65.2592,
        },
      ),
      400,
      'La asistencia aun no se puede marcar',
    );
  });
});
