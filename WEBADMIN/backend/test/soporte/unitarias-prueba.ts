import { jest } from '@jest/globals';
import { AuthService } from '../../src/modules/auth/auth.service';
import { ImagenesPropiedadService } from '../../src/modules/imagenes-propiedad/imagenes-propiedad.service';
import { PagosService } from '../../src/modules/pagos/pagos.service';
import { PropiedadesService } from '../../src/modules/propiedades/propiedades.service';
import { VisitasService } from '../../src/modules/visitas/visitas.service';
import {
  crearConfigServicePrueba,
  crearRespuestaHttpPrueba,
} from './auth-prueba';
import {
  crearMockAuthRepository,
  crearMockClientesRepository,
  crearMockContratosRepository,
  crearMockPagosRepository,
  crearMockPropiedadesRepository,
  crearMockUsuariosRepository,
  crearMockVisitasRepository,
} from './mocks-prueba';

type FuncionMock = (...argumentos: any[]) => any;

function crearMockConMetodos<T extends string>(metodos: T[]) {
  const mock = {} as Record<T, any>;

  metodos.forEach((metodo) => {
    mock[metodo] = jest.fn<FuncionMock>();
  });

  return mock;
}

export function crearAuthServiceUnitario() {
  const authRepository = crearMockAuthRepository();
  const configService = crearConfigServicePrueba();
  const respuesta = crearRespuestaHttpPrueba();
  const authService = new AuthService(
    authRepository as never,
    configService,
    {} as never,
  );

  return {
    authService,
    authRepository,
    configService,
    respuesta,
  };
}

export function crearPropiedadesServiceUnitario() {
  const propiedadesRepository = crearMockPropiedadesRepository();
  const detallePropiedadRepository = crearMockConMetodos([
    'obtenerPorIdPropiedad',
    'crear',
    'actualizarPorIdPropiedad',
    'buscarDuplicadoPorCatastralUbicacion',
  ]);
  const usuariosRepository = crearMockUsuariosRepository();
  const propiedadesService = new PropiedadesService(
    propiedadesRepository as never,
    detallePropiedadRepository as never,
    usuariosRepository as never,
  );

  return {
    propiedadesService,
    propiedadesRepository,
    detallePropiedadRepository,
    usuariosRepository,
  };
}

export function crearImagenesPropiedadServiceUnitario() {
  const imagenesPropiedadRepository = crearMockConMetodos([
    'listarPorPropiedad',
    'obtenerPorIdYPropiedad',
    'listarTodasPorPropiedad',
    'crear',
    'actualizar',
    'actualizarOrdenes',
    'eliminarFisico',
  ]);
  const propiedadesRepository = crearMockPropiedadesRepository();
  const configService = crearConfigServicePrueba({
    'entorno.supabase.bucketImagenes': 'imagenes-propiedades',
  });
  const supabaseService = {};
  const imagenesPropiedadService = new ImagenesPropiedadService(
    imagenesPropiedadRepository as never,
    propiedadesRepository as never,
    configService,
    supabaseService as never,
  );

  return {
    imagenesPropiedadService,
    imagenesPropiedadRepository,
    propiedadesRepository,
  };
}

export function crearPagosServiceUnitario() {
  const contratosRepository = crearMockContratosRepository();
  const pagosRepository = crearMockPagosRepository();
  const propiedadesRepository = crearMockPropiedadesRepository();
  const clientesRepository = crearMockClientesRepository();
  const usuariosRepository = crearMockUsuariosRepository();
  const pagosService = new PagosService(
    contratosRepository as never,
    pagosRepository as never,
    propiedadesRepository as never,
    clientesRepository as never,
    usuariosRepository as never,
  );

  return {
    pagosService,
    contratosRepository,
    pagosRepository,
    propiedadesRepository,
    clientesRepository,
    usuariosRepository,
  };
}

export function crearVisitasServiceUnitario() {
  const visitasRepository = crearMockVisitasRepository();
  const propiedadesRepository = crearMockPropiedadesRepository();
  const clientesRepository = crearMockClientesRepository();
  const visitasService = new VisitasService(
    visitasRepository as never,
    propiedadesRepository as never,
    clientesRepository as never,
  );

  return {
    visitasService,
    visitasRepository,
    propiedadesRepository,
    clientesRepository,
  };
}

export function formatearFechaHoraLaPaz(fecha: Date) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);
  const valorPorTipo = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  return {
    fecha: `${valorPorTipo.year}-${valorPorTipo.month}-${valorPorTipo.day}`,
    hora: `${valorPorTipo.hour}:${valorPorTipo.minute}`,
  };
}
