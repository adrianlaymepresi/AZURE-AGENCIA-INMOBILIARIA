'use client';

import {
  CheckCircle2,
  CircleX,
  Eye,
  Pencil,
  RotateCcw,
  Trash2,
  UserX,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import {
  construirResumenAsesor,
  construirResumenCliente,
  construirResumenPropiedadVisita,
  formatearEstadoCita,
  formatearRangoHorarioVisita,
  obtenerClaseEstadoCita,
  obtenerFechaLocalDesdeIso,
  puedeCancelarVisita,
  puedeConfirmarVisita,
  puedeEditarVisita,
  puedeMarcarNoAsistioAsesorVisita,
  puedeMarcarNoAsistioClienteVisita,
  puedeMarcarRealizadaVisita,
  puedeReactivarVisita,
  yaInicioVisita,
} from '@/src/lib/utils/visitas';
import { Visita } from '@/src/types/visitas.types';

interface TablaVisitasProps {
  visitas: Visita[];
  alVerDetalle: (visita: Visita) => void;
  alEditar: (visita: Visita) => void;
  alConfirmar: (visita: Visita) => void;
  alCancelar: (visita: Visita) => void;
  alMarcarRealizada: (visita: Visita) => void;
  alMarcarNoAsistioCliente: (visita: Visita) => void;
  alMarcarNoAsistioAsesor: (visita: Visita) => void;
  alReactivar: (visita: Visita) => void;
  alEliminar: (visita: Visita) => void;
}

function renderizarNotaAccion(texto: string) {
  return <span className="tabla__nota">{texto}</span>;
}

export function TablaVisitas({
  visitas,
  alVerDetalle,
  alEditar,
  alConfirmar,
  alCancelar,
  alMarcarRealizada,
  alMarcarNoAsistioCliente,
  alMarcarNoAsistioAsesor,
  alReactivar,
  alEliminar,
}: TablaVisitasProps) {
  if (visitas.length === 0) {
    return <div className="tabla-vacia">No hay citas registradas</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Horario</th>
            <th>Propiedad</th>
            <th>Cliente</th>
            <th>Asesor</th>
            <th>Estado cita</th>
            <th>Registro</th>
            <th>Info</th>
            <th>Confirmar</th>
            <th>Cancelar</th>
            <th>Realizada</th>
            <th>No asistio cliente</th>
            <th>No asistio asesor</th>
            <th>Activar</th>
            <th>Editar</th>
            <th>Eliminar</th>
          </tr>
        </thead>
        <tbody>
          {visitas.map((visita) => {
            const citaYaInicio = yaInicioVisita(visita.fecha_inicio_cita);

            return (
              <tr key={visita.id_cita}>
                <td>{obtenerFechaLocalDesdeIso(visita.fecha_inicio_cita)}</td>
                <td>
                  {formatearRangoHorarioVisita(
                    visita.fecha_inicio_cita,
                    visita.fecha_fin_cita,
                  )}
                </td>
                <td>{construirResumenPropiedadVisita(visita.propiedad)}</td>
                <td>
                  {construirResumenCliente(visita.cliente, {
                    clienteAnonimo: visita.id_cliente === null,
                  })}
                </td>
                <td>{construirResumenAsesor(visita.asesor)}</td>
                <td>
                  <span
                    className={`estado ${obtenerClaseEstadoCita(visita.estado_cita)}`}
                  >
                    {formatearEstadoCita(visita.estado_cita)}
                  </span>
                </td>
                <td>
                  <span
                    className={`estado ${
                      visita.es_activo_cita ? 'estado--activo' : 'estado--inactivo'
                    }`}
                  >
                    {visita.es_activo_cita ? 'Activo' : 'Archivado'}
                  </span>
                </td>
                <td>
                  <Boton
                    variante="fantasma"
                    icono={<Eye size={16} />}
                    onClick={() => alVerDetalle(visita)}
                    type="button"
                  >
                    Ver info
                  </Boton>
                </td>
                <td>
                  {puedeConfirmarVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<CheckCircle2 size={16} />}
                      onClick={() => alConfirmar(visita)}
                      type="button"
                    >
                      Confirmar
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      citaYaInicio && visita.estado_cita === 'pendiente'
                        ? 'Ya inicio'
                        : 'No aplica',
                    )
                  )}
                </td>
                <td>
                  {puedeCancelarVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<CircleX size={16} />}
                      onClick={() => alCancelar(visita)}
                      type="button"
                    >
                      Cancelar
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      citaYaInicio &&
                        ['pendiente', 'confirmada'].includes(visita.estado_cita)
                        ? 'Ya inicio'
                        : 'No aplica',
                    )
                  )}
                </td>
                <td>
                  {puedeMarcarRealizadaVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<CheckCircle2 size={16} />}
                      onClick={() => alMarcarRealizada(visita)}
                      type="button"
                    >
                      Realizada
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      visita.es_activo_cita &&
                        ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
                        !citaYaInicio
                        ? 'Espera horario'
                        : 'No aplica',
                    )
                  )}
                </td>
                <td>
                  {puedeMarcarNoAsistioClienteVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<UserX size={16} />}
                      onClick={() => alMarcarNoAsistioCliente(visita)}
                      type="button"
                    >
                      No asistio
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      visita.es_activo_cita &&
                        ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
                        !citaYaInicio
                        ? 'Espera horario'
                        : 'No aplica',
                    )
                  )}
                </td>
                <td>
                  {puedeMarcarNoAsistioAsesorVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<UserX size={16} />}
                      onClick={() => alMarcarNoAsistioAsesor(visita)}
                      type="button"
                    >
                      No asistio
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      visita.es_activo_cita &&
                        ['pendiente', 'confirmada'].includes(visita.estado_cita) &&
                        !citaYaInicio
                        ? 'Espera horario'
                        : 'No aplica',
                    )
                  )}
                </td>
                <td>
                  {puedeReactivarVisita(visita) ? (
                    <Boton
                      variante="fantasma"
                      icono={<RotateCcw size={16} />}
                      onClick={() => alReactivar(visita)}
                      type="button"
                    >
                      Activar
                    </Boton>
                  ) : (
                    renderizarNotaAccion('No aplica')
                  )}
                </td>
                <td>
                  {puedeEditarVisita(visita) ? (
                    <Boton
                      variante="secundario"
                      icono={<Pencil size={16} />}
                      onClick={() => alEditar(visita)}
                      type="button"
                    >
                      Editar
                    </Boton>
                  ) : (
                    renderizarNotaAccion(
                      citaYaInicio &&
                        visita.es_activo_cita &&
                        ['pendiente', 'confirmada'].includes(visita.estado_cita)
                        ? 'Cita iniciada'
                        : 'No editable',
                    )
                  )}
                </td>
                <td>
                  {visita.estado_cita === 'cancelada' ? (
                    <Boton
                      variante="peligro"
                      icono={<Trash2 size={16} />}
                      onClick={() => alEliminar(visita)}
                      type="button"
                    >
                      Eliminar
                    </Boton>
                  ) : (
                    renderizarNotaAccion('No disponible')
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
