import { jest } from '@jest/globals';

type FuncionMockGenerica = (...argumentos: any[]) => any;

function crearMockConMetodos<T extends string>(metodos: T[]) {
  const mock = {} as Record<T, any>;

  metodos.forEach((metodo) => {
    mock[metodo] = jest.fn<FuncionMockGenerica>();
  });

  return mock;
}

export function crearMockVisitasRepository() {
  return crearMockConMetodos([
    'obtenerAsesorPorId',
    'buscarCrucesActivos',
    'crear',
    'actualizar',
    'eliminarFisico',
    'obtenerCompletaPorId',
    'buscarDisponibilidadDia',
    'buscarAsesores',
    'buscarClientes',
    'buscarPropiedadesAsesor',
    'buscarPropiedadesColocadorMovil',
    'listarVisitasDashboardDia',
    'listarConfirmadasVencidasAntesDe',
    'listarVisitasAsesorColocador',
    'listarVisitasHoyAsesorColocador',
    'listarConfirmadasVencidasAsesorColocadorAntesDe',
    'marcarNoAsistioAsesorMasivo',
    'listarVisitas',
    'buscarIdsAsesores',
    'buscarIdsClientes',
    'buscarIdsPropiedades',
  ]);
}

export function crearMockPropiedadesRepository() {
  return crearMockConMetodos([
    'listarPropiedades',
    'listarPropiedadesMovil',
    'obtenerCompletaPorId',
    'buscarParaCopiar',
    'generarCodigoPublico',
    'crear',
    'actualizar',
  ]);
}

export function crearMockClientesRepository() {
  return crearMockConMetodos(['obtenerPorId']);
}

export function crearMockContratosRepository() {
  return crearMockConMetodos([
    'listarContratos',
    'listarResumenPagosPorContratos',
    'obtenerCompletoPorId',
    'existeContratoPorPropiedad',
    'crear',
    'actualizar',
    'eliminarFisico',
    'buscarPropiedadesDisponibles',
  ]);
}

export function crearMockPagosRepository() {
  return crearMockConMetodos([
    'listarPorContrato',
    'obtenerPorIdYContrato',
    'obtenerPorContratoYCuota',
    'crear',
    'actualizar',
  ]);
}

export function crearMockUsuariosRepository() {
  return crearMockConMetodos([
    'obtenerPorId',
    'obtenerUsuarioConRelacionesPorId',
    'existeNombreUsuario',
    'crear',
  ]);
}

export function crearMockAuthRepository() {
  return crearMockConMetodos([
    'buscarUsuarioPorNombreUsuario',
    'buscarUsuarioPorId',
    'obtenerParaSesion',
    'actualizarUltimaSesion',
    'actualizarDatosSesion',
  ]);
}

export function crearMockPublicoRepository() {
  return crearMockConMetodos([
    'listarEquipoPublico',
    'listarPropiedadesPublicas',
    'obtenerPropiedadPublicaPorCodigo',
    'listarGaleriaPropiedad',
  ]);
}

export function crearMockConfiguracionesRepository() {
  return crearMockConMetodos([
    'obtenerConfiguracionSistema',
    'guardarConfiguracionSistema',
  ]);
}
