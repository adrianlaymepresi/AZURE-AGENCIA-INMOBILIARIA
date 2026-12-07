import { describe, expect, it } from '@jest/globals';
import { HttpException } from '@nestjs/common';
import { ReferenciasRepository } from '../../../src/common/database/referencias.repository';
import { AuthRepository } from '../../../src/modules/auth/auth.repository';
import { ClientesRepository } from '../../../src/modules/clientes/clientes.repository';
import { DireccionesRepository } from '../../../src/modules/direcciones/direcciones.repository';
import { DocumentosPropiedadRepository } from '../../../src/modules/documentos-propiedad/documentos-propiedad.repository';
import { EmpleadosRepository } from '../../../src/modules/empleados/empleados.repository';
import { ImagenesPropiedadRepository } from '../../../src/modules/imagenes-propiedad/imagenes-propiedad.repository';
import { ContratosRepository } from '../../../src/modules/pagos/contratos.repository';
import { PagosRepository } from '../../../src/modules/pagos/pagos.repository';
import { DetallePropiedadRepository } from '../../../src/modules/propiedades/detalle-propiedad.repository';
import { PropiedadesRepository } from '../../../src/modules/propiedades/propiedades.repository';
import { PropietariosRepository } from '../../../src/modules/propietarios/propietarios.repository';
import { PublicoRepository } from '../../../src/modules/publico/publico.repository';
import { ReportesRepository } from '../../../src/modules/reportes/reportes.repository';
import { RolesRepository } from '../../../src/modules/roles/roles.repository';
import { UsuariosRepository } from '../../../src/modules/usuarios/usuarios.repository';
import { VisitasRepository } from '../../../src/modules/visitas/visitas.repository';
import {
  crearSupabaseFalso,
  ERROR_SUPABASE_SIMULADO,
} from '../../soporte/supabase-falso';

type Fabrica = (
  supabaseService: never,
) => Record<string, (...argumentos: unknown[]) => Promise<unknown>>;

const PAGINACION = { pagina: 1, limite: 10, busqueda: 'texto' };

const CASOS: Array<[string, Fabrica, string, unknown[]]> = [
  [
    'ReferenciasRepository',
    (s) => new ReferenciasRepository(s) as never,
    'contarPorCampo',
    ['cliente', 'id', 'x'],
  ],
  [
    'AuthRepository',
    (s) => new AuthRepository(s) as never,
    'buscarPorNombreUsuario',
    ['ADMIN'],
  ],
  [
    'AuthRepository',
    (s) => new AuthRepository(s) as never,
    'buscarUsuarioPorId',
    ['id'],
  ],
  [
    'AuthRepository',
    (s) => new AuthRepository(s) as never,
    'obtenerParaSesion',
    ['id'],
  ],
  [
    'AuthRepository',
    (s) => new AuthRepository(s) as never,
    'actualizarDatosSesion',
    ['id', {}],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'listarClientes',
    [PAGINACION],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'existeCi',
    ['123456', 'id'],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'listar',
    [{ filtros: { activo: true } }],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'obtenerPorId',
    ['id'],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'crear',
    [{}],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'actualizar',
    ['id', {}],
  ],
  [
    'ClientesRepository',
    (s) => new ClientesRepository(s) as never,
    'eliminarFisico',
    ['id'],
  ],
  [
    'DireccionesRepository',
    (s) => new DireccionesRepository(s) as never,
    'listarDirecciones',
    [PAGINACION],
  ],
  [
    'DireccionesRepository',
    (s) => new DireccionesRepository(s) as never,
    'buscarPorCoordenadas',
    [1, 2, 'id'],
  ],
  [
    'DireccionesRepository',
    (s) => new DireccionesRepository(s) as never,
    'listarReferenciasMapa',
    ['id'],
  ],
  [
    'DireccionesRepository',
    (s) => new DireccionesRepository(s) as never,
    'buscarDireccionSimilar',
    ['LA PAZ', 'La Paz', null, 'Calle', 'id'],
  ],
  [
    'DocumentosPropiedadRepository',
    (s) => new DocumentosPropiedadRepository(s) as never,
    'listarPorPropiedad',
    ['id', PAGINACION],
  ],
  [
    'DocumentosPropiedadRepository',
    (s) => new DocumentosPropiedadRepository(s) as never,
    'obtenerPorIdYPropiedad',
    ['id', 'doc'],
  ],
  [
    'EmpleadosRepository',
    (s) => new EmpleadosRepository(s) as never,
    'listarEmpleados',
    [PAGINACION],
  ],
  [
    'EmpleadosRepository',
    (s) => new EmpleadosRepository(s) as never,
    'existeCorreo',
    ['a@b.co', 'id'],
  ],
  [
    'EmpleadosRepository',
    (s) => new EmpleadosRepository(s) as never,
    'buscarPorCi',
    ['123456'],
  ],
  [
    'ImagenesPropiedadRepository',
    (s) => new ImagenesPropiedadRepository(s) as never,
    'listarPorPropiedad',
    ['id', PAGINACION],
  ],
  [
    'ImagenesPropiedadRepository',
    (s) => new ImagenesPropiedadRepository(s) as never,
    'listarTodasPorPropiedad',
    ['id'],
  ],
  [
    'ImagenesPropiedadRepository',
    (s) => new ImagenesPropiedadRepository(s) as never,
    'obtenerPorIdYPropiedad',
    ['id', 'img'],
  ],
  [
    'ImagenesPropiedadRepository',
    (s) => new ImagenesPropiedadRepository(s) as never,
    'actualizarOrdenes',
    [[{ id_imagen: 'a', es_portada_imagen: true, orden_imagen: 0 }]],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'listarContratos',
    [{ pagina: 1, limite: 10 }],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'listarContratos',
    [{ pagina: 1, limite: 10, busqueda: 'VENTA' }],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'obtenerCompletoPorId',
    ['id'],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'existeContratoPorPropiedad',
    ['id', 'excluir'],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'obtenerContratoPorPropiedad',
    ['id'],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'listarResumenPagosPorContratos',
    [['a']],
  ],
  [
    'ContratosRepository',
    (s) => new ContratosRepository(s) as never,
    'buscarPropiedadesDisponibles',
    [{}],
  ],
  [
    'PagosRepository',
    (s) => new PagosRepository(s) as never,
    'listarPorContrato',
    ['id'],
  ],
  [
    'PagosRepository',
    (s) => new PagosRepository(s) as never,
    'obtenerPorIdYContrato',
    ['id', 'pago'],
  ],
  [
    'PagosRepository',
    (s) => new PagosRepository(s) as never,
    'obtenerPorContratoYCuota',
    ['id', 1],
  ],
  [
    'DetallePropiedadRepository',
    (s) => new DetallePropiedadRepository(s) as never,
    'obtenerPorIdPropiedad',
    ['id'],
  ],
  [
    'DetallePropiedadRepository',
    (s) => new DetallePropiedadRepository(s) as never,
    'actualizarPorIdPropiedad',
    ['id', {}],
  ],
  [
    'DetallePropiedadRepository',
    (s) => new DetallePropiedadRepository(s) as never,
    'buscarDuplicadoPorCatastralUbicacion',
    ['CAT', '1', 'A', 'id'],
  ],
  [
    'PropiedadesRepository',
    (s) => new PropiedadesRepository(s) as never,
    'listarPropiedades',
    [PAGINACION],
  ],
  [
    'PropiedadesRepository',
    (s) => new PropiedadesRepository(s) as never,
    'obtenerCompletaPorId',
    ['id'],
  ],
  [
    'PropiedadesRepository',
    (s) => new PropiedadesRepository(s) as never,
    'listarPropiedadesMovil',
    ['id', {}],
  ],
  [
    'PropiedadesRepository',
    (s) => new PropiedadesRepository(s) as never,
    'buscarParaCopiar',
    ['VENTA'],
  ],
  [
    'PropietariosRepository',
    (s) => new PropietariosRepository(s) as never,
    'listarPropietarios',
    [PAGINACION],
  ],
  [
    'PropietariosRepository',
    (s) => new PropietariosRepository(s) as never,
    'existeCi',
    ['123456'],
  ],
  [
    'PublicoRepository',
    (s) => new PublicoRepository(s) as never,
    'listarEquipoPublico',
    [],
  ],
  [
    'PublicoRepository',
    (s) => new PublicoRepository(s) as never,
    'listarPropiedadesPublicas',
    [],
  ],
  [
    'PublicoRepository',
    (s) => new PublicoRepository(s) as never,
    'obtenerPropiedadPublicaPorCodigo',
    ['VENTA-1'],
  ],
  [
    'PublicoRepository',
    (s) => new PublicoRepository(s) as never,
    'listarGaleriaPropiedad',
    ['id'],
  ],
  [
    'ReportesRepository',
    (s) => new ReportesRepository(s) as never,
    'listarPagosPagadosParaVentas',
    [],
  ],
  [
    'RolesRepository',
    (s) => new RolesRepository(s) as never,
    'listarRoles',
    [PAGINACION],
  ],
  [
    'RolesRepository',
    (s) => new RolesRepository(s) as never,
    'buscarPorNombre',
    ['ASESOR'],
  ],
  [
    'UsuariosRepository',
    (s) => new UsuariosRepository(s) as never,
    'listarUsuarios',
    [{}],
  ],
  [
    'UsuariosRepository',
    (s) => new UsuariosRepository(s) as never,
    'obtenerUsuarioConRelacionesPorId',
    ['id'],
  ],
  [
    'UsuariosRepository',
    (s) => new UsuariosRepository(s) as never,
    'existeUsuarioPorEmpleadoYRol',
    ['emp', 1, 'id'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarVisitas',
    [{}, {}],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'obtenerCompletaPorId',
    ['id'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarVisitasDashboardDia',
    ['a', 'b'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarVisitasHoyAsesorColocador',
    ['id', 'a', 'b'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarConfirmadasVencidasAsesorColocadorAntesDe',
    ['id', 'a'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarVisitasAsesorColocador',
    ['id', {}],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'listarConfirmadasVencidasAntesDe',
    ['a'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarAsesores',
    [{}],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'obtenerAsesorPorId',
    ['id'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarIdsClientes',
    ['x', 'ci'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarClientes',
    [{}],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarIdsPropiedades',
    ['x', 'titulo'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarPropiedadesAsesor',
    [{ id_usuario_asesor: 'id' }],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarPropiedadesColocadorMovil',
    ['id', {}],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarDisponibilidadDia',
    ['prop', 'id', 'a', 'b', 'cita'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'buscarCrucesActivos',
    ['prop', 'id', 'a', 'b', 'cita'],
  ],
  [
    'VisitasRepository',
    (s) => new VisitasRepository(s) as never,
    'marcarNoAsistioAsesorMasivo',
    [['a'], 'fecha', 'obs'],
  ],
];

describe('Repositorios - propagacion controlada de errores de persistencia Supabase', () => {
  it.each(CASOS)(
    'NEGATIVO: %s.%s convierte un error de Supabase en ApiException 500 con el mensaje del proveedor',
    async (_nombre, fabrica, metodo, argumentos) => {
      const { supabaseService } = crearSupabaseFalso(() => ({
        error: ERROR_SUPABASE_SIMULADO,
      }));
      const repositorio = fabrica(supabaseService);

      const promesa = repositorio[metodo](...argumentos);

      await expect(promesa).rejects.toBeInstanceOf(HttpException);
      await promesa.catch((error: HttpException) => {
        expect(error.getStatus()).toBe(500);
        expect(error.getResponse()).toMatchObject({
          mensaje: 'Fallo de persistencia simulado',
          errores: 'detalle tecnico simulado',
        });
      });
    },
  );
});
