'use client';

import {
  Archive,
  Eye,
  FileText,
  ImagePlus,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import {
  construirResumenDireccion,
  construirResumenPropietario,
  formatearEstadoPropiedad,
  formatearTipoOperacionPropiedad,
} from '@/src/lib/utils/propiedades';
import { Propiedad } from '@/src/types/propiedades.types';

interface TablaPropiedadesProps {
  propiedades: Propiedad[];
  alVerDetalle: (propiedad: Propiedad) => void;
  alEditar: (propiedad: Propiedad) => void;
  alCambiarEstado: (propiedad: Propiedad) => void;
  alGestionarImagenes: (propiedad: Propiedad) => void;
  alGestionarDocumentos: (propiedad: Propiedad) => void;
}

function resumirUnidad(propiedad: Propiedad) {
  const detalle = propiedad.detallepropiedad;

  if (!detalle) {
    return propiedad.titulo_propiedad;
  }

  const partes = [
    propiedad.titulo_propiedad,
    detalle.piso_propiedad,
    detalle.numero_unidad_propiedad,
  ].filter(Boolean);

  return partes.join(' / ');
}

export function TablaPropiedades({
  propiedades,
  alVerDetalle,
  alEditar,
  alCambiarEstado,
  alGestionarImagenes,
  alGestionarDocumentos,
}: TablaPropiedadesProps) {
  if (propiedades.length === 0) {
    return <div className="tabla-vacia">No hay propiedades registradas</div>;
  }

  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Codigo publico</th>
            <th>Codigo Catastral</th>
            <th>Titulo Propiedad</th>
            <th>Tipo Operacion</th>
            <th>Propietario</th>
            <th>Direccion</th>
            <th>Disponibilidad</th>
            <th>Registro</th>
            <th>Info</th>
            <th>Imagenes</th>
            <th>Documentos</th>
            <th>Editar</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {propiedades.map((propiedad) => (
            <tr key={propiedad.id_propiedad}>
              <td>
                <strong>{propiedad.codigo_publico_propiedad}</strong>
              </td>
              <td>{propiedad.codigo_catastral_propiedad ?? 'Sin dato'}</td>
              <td>{resumirUnidad(propiedad)}</td>
              <td>
                {formatearTipoOperacionPropiedad(
                  propiedad.tipo_operacion_propiedad,
                )}
              </td>
              <td>{construirResumenPropietario(propiedad.propietario)}</td>
              <td>{construirResumenDireccion(propiedad.direccion)}</td>
              <td>
                <span className="estado estado--reservado">
                  {formatearEstadoPropiedad(propiedad.estado_propiedad)}
                </span>
              </td>
              <td>
                <span
                  className={`estado ${
                    propiedad.es_activo_propiedad
                      ? 'estado--activo'
                      : 'estado--inactivo'
                  }`}
                >
                  {propiedad.es_activo_propiedad ? 'Activo' : 'Archivado'}
                </span>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<Eye size={16} />}
                  onClick={() => alVerDetalle(propiedad)}
                  type="button"
                >
                  Ver info
                </Boton>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<ImagePlus size={16} />}
                  onClick={() => alGestionarImagenes(propiedad)}
                  type="button"
                >
                  Imagenes
                </Boton>
              </td>
              <td>
                <Boton
                  variante="fantasma"
                  icono={<FileText size={16} />}
                  onClick={() => alGestionarDocumentos(propiedad)}
                  type="button"
                >
                  Documentos
                </Boton>
              </td>
              <td>
                <Boton
                  variante="secundario"
                  icono={<Pencil size={16} />}
                  onClick={() => alEditar(propiedad)}
                  type="button"
                >
                  Editar
                </Boton>
              </td>
              <td>
                <Boton
                  variante={
                    propiedad.es_activo_propiedad ? 'fantasma' : 'secundario'
                  }
                  icono={
                    propiedad.es_activo_propiedad ? (
                      <Archive size={16} />
                    ) : (
                      <RotateCcw size={16} />
                    )
                  }
                  onClick={() => alCambiarEstado(propiedad)}
                  type="button"
                >
                  {propiedad.es_activo_propiedad ? 'Archivar' : 'Reactivar'}
                </Boton>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
