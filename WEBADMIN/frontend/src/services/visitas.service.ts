import { solicitarApi } from '@/src/lib/api/cliente-api';
import {
  ParametrosPaginacion,
  RespuestaPaginada,
} from '@/src/types/api.types';
import {
  ActualizarVisitaPayload,
  AsesorVisita,
  ClienteVisita,
  CrearVisitaPayload,
  DisponibilidadVisita,
  PropiedadVisita,
  ResumenDashboardVisitas,
  ResultadoAyudaNoAsistioAsesorDashboard,
  Visita,
} from '@/src/types/visitas.types';

export function listarVisitas(parametros: ParametrosPaginacion) {
  return solicitarApi<RespuestaPaginada<Visita>>('/visitas', {
    parametros,
  });
}

export function obtenerVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}`);
}

export function crearVisita(datos: CrearVisitaPayload) {
  return solicitarApi<Visita, CrearVisitaPayload>('/visitas', {
    metodo: 'POST',
    cuerpo: datos,
  });
}

export function actualizarVisita(
  idCita: string,
  datos: ActualizarVisitaPayload,
) {
  return solicitarApi<Visita, ActualizarVisitaPayload>(`/visitas/${idCita}`, {
    metodo: 'PATCH',
    cuerpo: datos,
  });
}

export function eliminarVisita(idCita: string) {
  return solicitarApi<{ id_cita: string }>(`/visitas/${idCita}`, {
    metodo: 'DELETE',
  });
}

export function confirmarVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/confirmar`, {
    metodo: 'PATCH',
  });
}

export function cancelarVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/cancelar`, {
    metodo: 'PATCH',
  });
}

export function realizarVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/realizar`, {
    metodo: 'PATCH',
  });
}

export function marcarNoAsistioClienteVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/no-asistio-cliente`, {
    metodo: 'PATCH',
  });
}

export function marcarNoAsistioAsesorVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/no-asistio-asesor`, {
    metodo: 'PATCH',
  });
}

export function reactivarVisita(idCita: string) {
  return solicitarApi<Visita>(`/visitas/${idCita}/reactivar`, {
    metodo: 'PATCH',
  });
}

export function obtenerResumenDashboardVisitas() {
  return solicitarApi<ResumenDashboardVisitas>('/visitas/dashboard');
}

export function marcarConfirmadasVencidasComoNoAsistioAsesor() {
  return solicitarApi<ResultadoAyudaNoAsistioAsesorDashboard>(
    '/visitas/dashboard/confirmadas-vencidas/no-asistio-asesor',
    {
      metodo: 'PATCH',
    },
  );
}

export function buscarAsesoresVisita(parametros: {
  pagina: number;
  limite?: number;
  busqueda?: string;
  campoBusqueda?: 'ci' | 'nombre';
}) {
  return solicitarApi<RespuestaPaginada<AsesorVisita>>(
    '/visitas/opciones/asesores',
    {
      parametros,
    },
  );
}

export function buscarClientesVisita(parametros: {
  pagina: number;
  limite?: number;
  busqueda?: string;
  campoBusqueda?: 'ci' | 'nombre';
}) {
  return solicitarApi<RespuestaPaginada<ClienteVisita>>(
    '/visitas/opciones/clientes',
    {
      parametros,
    },
  );
}

export function buscarPropiedadesAsesorVisita(parametros: {
  pagina: number;
  limite?: number;
  id_usuario_asesor: string;
  busqueda?: string;
  campoBusqueda?: 'titulo' | 'codigo';
}) {
  return solicitarApi<RespuestaPaginada<PropiedadVisita>>(
    '/visitas/opciones/propiedades',
    {
      parametros,
    },
  );
}

export function consultarDisponibilidadVisita(parametros: {
  id_propiedad?: string;
  id_usuario_asesor: string;
  fecha_cita: string;
  id_cita_excluir?: string;
}) {
  return solicitarApi<DisponibilidadVisita>('/visitas/disponibilidad', {
    parametros,
  });
}
