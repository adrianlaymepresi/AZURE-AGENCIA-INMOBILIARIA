import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { EmpleadosService } from '../../../src/modules/empleados/empleados.service';
import { esperarFalloApi } from '../../soporte/assertions-prueba';

describe('Prueba unitaria - HU-05. Gestion de empleados', () => {
  let empleadosRepository: Record<string, any>;
  let empleadosService: EmpleadosService;

  beforeEach(() => {
    empleadosRepository = {
      existeCi: jest.fn(),
      existeCorreo: jest.fn(),
      crear: jest.fn(),
    };
    empleadosService = new EmpleadosService(
      empleadosRepository as never,
      { contarPorCampo: jest.fn() } as never,
    );
  });

  it('HU-05-CA-03 / RF-19: debe bloquear empleado con CI duplicado', async () => {
    empleadosRepository.existeCi.mockResolvedValue(true);

    await esperarFalloApi(
      empleadosService.crear({
        ci_empleado: '12121212',
        nombres_completo_empleado: 'IGNACIO',
        apellidos_completo_empleado: 'LAYME',
        correo_electronico_empleado: 'nuevo@agencia.com',
      }),
      409,
      'Ya existe un empleado con ese CI',
    );
    expect(empleadosRepository.crear).not.toHaveBeenCalled();
  });

  it('HU-05-CA-04 / RF-19: debe bloquear empleado con correo duplicado', async () => {
    empleadosRepository.existeCi.mockResolvedValue(false);
    empleadosRepository.existeCorreo.mockResolvedValue(true);

    await esperarFalloApi(
      empleadosService.crear({
        ci_empleado: '34343434',
        nombres_completo_empleado: 'SOFIA',
        apellidos_completo_empleado: 'DELGADO',
        correo_electronico_empleado: 'repetido@agencia.com',
      }),
      409,
      'Ya existe un empleado con ese correo',
    );
    expect(empleadosRepository.crear).not.toHaveBeenCalled();
  });
});
