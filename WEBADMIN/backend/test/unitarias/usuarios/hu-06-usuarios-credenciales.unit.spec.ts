import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { compararContrasenia } from '../../../src/common/utils/bcrypt.util';
import {
  construirContraseniaInicial,
  construirNombreUsuario,
} from '../../../src/common/utils/usuario.util';
import { UsuariosService } from '../../../src/modules/usuarios/usuarios.service';
import { idsPrueba } from '../../soporte/datos-prueba';

describe('Prueba unitaria - HU-06. Gestion de usuarios internos', () => {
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

  it('HU-06-CA-01 / RF-11: debe generar nombre de usuario e inicial de contrasenia segun empleado y rol', () => {
    expect(
      construirNombreUsuario('Juan Carlos', 'Perez Lopez', '1234567'),
    ).toBe('JUANPEREZ1234567');
    expect(construirContraseniaInicial('1234567', 'asesor')).toBe(
      '1234567ASESOR',
    );
  });

  it('HU-06-CA-02 / RF-10: debe crear usuario con hash y responder sin contrasenia protegida', async () => {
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

    expect(datosGuardados.nombre_usuario).toBe('JESUSARANCIBIA20202020');
    expect(
      await compararContrasenia(
        '20202020ASESOR',
        datosGuardados.contrasenia_usuario,
      ),
    ).toBe(true);
    expect(JSON.stringify(respuesta.datos)).not.toContain(
      'contrasenia_usuario',
    );
  });
});
