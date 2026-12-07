'use client';

import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import {
  formatearTamanoDocumento,
  formatearTipoDocumentoPropiedad,
  obtenerPesoBusquedaKb,
} from '@/src/lib/utils/documentos-propiedad';
import { DocumentoPropiedad } from '@/src/types/documentos-propiedad.types';

interface GaleriaDocumentosPropiedadProps {
  documentos: DocumentoPropiedad[];
  idDocumentoDescargando?: string | null;
  alVerDetalle: (documento: DocumentoPropiedad) => void;
  alEditar: (documento: DocumentoPropiedad) => void;
  alDescargar: (documento: DocumentoPropiedad) => void;
  alEliminar: (documento: DocumentoPropiedad) => void;
}

function obtenerIconoDocumento(tipoMime?: string | null) {
  if (tipoMime?.includes('excel') || tipoMime?.includes('spreadsheet')) {
    return <FileSpreadsheet size={22} aria-hidden="true" />;
  }

  return <FileText size={22} aria-hidden="true" />;
}

export function GaleriaDocumentosPropiedad({
  documentos,
  idDocumentoDescargando,
  alVerDetalle,
  alEditar,
  alDescargar,
  alEliminar,
}: GaleriaDocumentosPropiedadProps) {
  if (documentos.length === 0) {
    return (
      <div className="tabla-vacia">
        <strong>No hay documentos registrados</strong>
        <span>Sube el primer documento para organizar el respaldo comercial de esta propiedad.</span>
      </div>
    );
  }

  return (
    <div className="documentos-propiedad">
      {documentos.map((documento) => (
        <article className="documento-card" key={documento.id_documento}>
          <div className="documento-card__icono">
            {obtenerIconoDocumento(documento.tipo_mime_documento)}
          </div>
          <div className="documento-card__contenido">
            <div className="documento-card__cabecera">
              <strong>
                {documento.nombre_archivo_original || 'Documento sin nombre'}
              </strong>
              <span>{formatearTipoDocumentoPropiedad(documento.tipo_documento)}</span>
            </div>
            <p>{documento.observaciones_documento ?? 'Sin observaciones'}</p>
            <div className="documento-card__meta">
              <span>{formatearTamanoDocumento(documento.tamano_bytes_documento)}</span>
              <span>{documento.tipo_mime_documento ?? 'Sin tipo MIME'}</span>
              <span>{obtenerPesoBusquedaKb(documento.tamano_bytes_documento)} KB</span>
            </div>
            <div className="tabla__acciones">
              <Boton
                type="button"
                variante="fantasma"
                icono={<Eye size={16} />}
                onClick={() => alVerDetalle(documento)}
              >
                Ver info
              </Boton>
              <Boton
                type="button"
                variante="secundario"
                icono={<Pencil size={16} />}
                onClick={() => alEditar(documento)}
              >
                Editar
              </Boton>
            </div>
            <div className="tabla__acciones">
              <Boton
                type="button"
                variante="fantasma"
                icono={<Download size={16} />}
                cargando={idDocumentoDescargando === documento.id_documento}
                onClick={() => alDescargar(documento)}
              >
                Descargar
              </Boton>
              <Boton
                type="button"
                variante="peligro"
                icono={<Trash2 size={16} />}
                onClick={() => alEliminar(documento)}
              >
                Eliminar
              </Boton>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
