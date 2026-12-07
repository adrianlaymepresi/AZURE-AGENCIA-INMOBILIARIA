import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
import { FiltroGlobalExcepciones } from '../../../src/common/filters/filtro-global-excepciones';
import { ApiException } from '../../../src/common/exceptions/api.exception';
import { crearErrorCampo } from '../../../src/common/utils/validacion.util';
import { contieneDatoSensible } from '../../soporte/seguridad-prueba';

function crearHostHttpPrueba() {
  const respuesta = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => respuesta,
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    respuesta,
  };
}

describe('Prueba no funcional de usabilidad desde API - RNF-21/RNF-22/RNF-23/RNF-24 / HU-01-HU-40-HU-44', () => {
  it('RNF-21/RNF-23 / HU-01: debe entregar mensaje controlado ante credenciales invalidas', () => {
    const payload = ApiException.obtenerPayload(
      ApiException.noAutorizado('Usuario o contrasenia incorrectos'),
    );

    expect(payload).toMatchObject({
      mensaje: 'Usuario o contrasenia incorrectos',
    });
    expect(contieneDatoSensible(payload)).toBe(false);
  });

  it('RNF-21/RNF-24 / HU-40: debe asociar errores funcionales a campos comprensibles', () => {
    const payload = ApiException.obtenerPayload(
      ApiException.solicitudInvalida(
        'La cita debe quedar dentro del horario permitido',
        [
          crearErrorCampo(
            'hora_inicio_cita',
            'La cita debe iniciar desde las 06:00 y terminar como maximo a las 22:00',
          )[0],
          crearErrorCampo(
            'duracion_minutos_cita',
            'La duracion elegida no puede hacer que la cita termine despues de las 22:00',
          )[0],
        ],
      ),
    );

    expect(payload).toMatchObject({
      mensaje: 'La cita debe quedar dentro del horario permitido',
      errores: [
        {
          campo: 'hora_inicio_cita',
        },
        {
          campo: 'duracion_minutos_cita',
        },
      ],
    });
  });

  it('RNF-22: debe ocultar detalles tecnicos crudos cuando ocurre un error no controlado', () => {
    const filtro = new FiltroGlobalExcepciones();
    const { host, respuesta } = crearHostHttpPrueba();

    filtro.catch(
      new Error(
        'SUPABASE_SECRET_KEY=secreto stack trace SQL select * from usuario',
      ),
      host,
    );

    expect(respuesta.status).toHaveBeenCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    expect(respuesta.json).toHaveBeenCalledWith(
      expect.objectContaining({
        exito: false,
      }),
    );
    expect(contieneDatoSensible(respuesta.json.mock.calls[0][0])).toBe(false);
  });
});
