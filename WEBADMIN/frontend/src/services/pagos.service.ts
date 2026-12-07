import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarContratoPayload,
  ContratoPago,
  CronogramaPagosContrato,
  CrearContratoPayload,
  PropiedadContrato,
  RegistrarPagoPayload,
} from '@/src/types/pagos.types';

export function listarContratosPago(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<ContratoPago>>('/pagos', {
    parametros,
  });
}

export function buscarPropiedadesContrato(parametros: {
  pagina: number;
  limite?: number;
  busqueda?: string;
  campoBusqueda?: 'codigo_publico' | 'codigo_catastral' | 'titulo' | 'propietario';
}) {
  return solicitarApi<RespuestaPaginada<PropiedadContrato>>(
    '/pagos/opciones/propiedades',
    {
      parametros,
    },
  );
}

export function obtenerContratoPago(idContrato: string) {
  return solicitarApi<ContratoPago>(`/pagos/${idContrato}`);
}

export function crearContratoPago(datos: CrearContratoPayload) {
  return solicitarApi<ContratoPago, CrearContratoPayload>('/pagos', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarContratoPago(
  idContrato: string,
  datos: ActualizarContratoPayload,
) {
  return solicitarApi<ContratoPago, ActualizarContratoPayload>(
    `/pagos/${idContrato}`,
    {
      metodo: 'PATCH',
      cuerpo: datos,
    },
  );
}

export function eliminarContratoPago(idContrato: string) {
  return solicitarApi<{ id_contrato_operacion: string }>(`/pagos/${idContrato}`, {
    metodo: 'DELETE',
  });
}

export function obtenerCronogramaPagosContrato(idContrato: string) {
  return solicitarApi<CronogramaPagosContrato>(`/pagos/${idContrato}/cuotas`);
}

export function registrarPagoContrato(
  idContrato: string,
  datos: RegistrarPagoPayload,
) {
  return solicitarApi<CronogramaPagosContrato, RegistrarPagoPayload>(
    `/pagos/${idContrato}/cuotas`,
    {
      metodo: 'POST',
      cuerpo: datos,
    },
  );
}

export function anularPagoContrato(idContrato: string, idPago: string) {
  return solicitarApi<CronogramaPagosContrato>(
    `/pagos/${idContrato}/cuotas/${idPago}/anular`,
    {
      metodo: 'PATCH',
    },
  );
}
