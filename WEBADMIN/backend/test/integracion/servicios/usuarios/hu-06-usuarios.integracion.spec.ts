import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { compararContrasenia } from '../../../../src/common/utils/bcrypt.util';
import { UsuariosService } from '../../../../src/modules/usuarios/usuarios.service';
import { esperarFalloApi } from '../../../soporte/assertions-prueba';
import { idsPrueba } from '../../../soporte/datos-prueba';
import { contieneDatoSensible } from '../../../soporte/seguridad-prueba';

describe('Prueba de integracion - HU-06. UsuariosService + empleado + rol + usuario', () => {
  let usuariosRepository: Record<string, any>;
  let empleadosRepository: Record<string, any>;
  let rolesRepository: Record<string, any>;
  let usuariosService: UsuariosService;

  beforeEach(() => {
    usuariosRepository = {
      existeNombreUsuario: jest.fn(),
      existeUsuarioPorEmpleadoYRol: jest.fn(),
      crear: jest.fn(),
    };
    empleadosRepository = {
      buscarPorCi: jest.fn(),
    };
    rolesRepository = {
      obtenerPorId: jest.fn(),
    };
    usuariosService = new UsuariosService(
      usuariosRepository as never,
      empleadosRepository as never,
      rolesRepository as never,
      { contarPorCampo: jest.fn() } as never,
    );
  });

  it('HU-06-CA-01: debe crear usuario vinculado a empleado y rol con credenciales iniciales', async () => {
    empleadosRepository.buscarPorCi.mockResolvedValue({
      id_empleado: idsPrueba.empleadoAsesor,
      ci_empleado: '20202020',
      nombres_completo_empleado: 'JESUS WILFREDO',
      apellidos_completo_empleado: 'ARANCIBIA ALFARO',
    });
    rolesRepository.obtenerPorId.mockResolvedValue({
      id_rol: 4,
      nombre_rol: 'ASESOR',
    });
    usuariosRepository.existeUsuarioPorEmpleadoYRol.mockResolvedValue(false);
    usuariosRepository.existeNombreUsuario.mockResolvedValue(false);
    usuariosRepository.crear.mockImplementation(
      (datos: Record<string, unknown>) =>
        Promise.resolve({
          id_usuario: idsPrueba.usuarioAsesor,
          ...datos,
        }),
    );

    const respuesta = await usuariosService.crear({
      ci_empleado: '20202020',
      id_rol: 4,
    });
    const datosGuardados = usuariosRepository.crear.mock.calls[0][0];

    expect(datosGuardados).toMatchObject({
      id_empleado: idsPrueba.empleadoAsesor,
      id_rol: 4,
      nombre_usuario: 'JESUSARANCIBIA20202020',
      es_activo_usuario: true,
    });
    expect(
      await compararContrasenia(
        '20202020ASESOR',
        datosGuardados.contrasenia_usuario,
      ),
    ).toBe(true);
    expect(contieneDatoSensible(respuesta.datos)).toBe(false);
  });

  it('HU-06-CA-04: debe bloquear usuario con nombre generado duplicado', async () => {
    empleadosRepository.buscarPorCi.mockResolvedValue({
      id_empleado: idsPrueba.empleadoAsesor,
      ci_empleado: '20202020',
      nombres_completo_empleado: 'JESUS',
      apellidos_completo_empleado: 'ARANCIBIA',
    });
    rolesRepository.obtenerPorId.mockResolvedValue({
      id_rol: 4,
      nombre_rol: 'ASESOR',
    });
    usuariosRepository.existeUsuarioPorEmpleadoYRol.mockResolvedValue(false);
    usuariosRepository.existeNombreUsuario.mockResolvedValue(true);

    await esperarFalloApi(
      usuariosService.crear({ ci_empleado: '20202020', id_rol: 4 }),
      409,
      'Ya existe un usuario con ese nombre',
    );
    expect(usuariosRepository.crear).not.toHaveBeenCalled();
  });
});
