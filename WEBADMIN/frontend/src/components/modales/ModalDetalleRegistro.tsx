'use client';

import { Copy, Download, FileText } from 'lucide-react';
import { Boton } from '@/src/components/comunes/Boton';
import { ModalFormulario } from '@/src/components/modales/ModalFormulario';
import {
  copiarDetalleRegistro,
  exportarDetallePdf,
  exportarDetalleTxt,
  serializarDetalleRegistro,
} from '@/src/lib/utils/exportacion-registros';

export interface ItemDetalleRegistro {
  etiqueta: string;
  valor: string;
}

export interface SeccionDetalleRegistro {
  titulo: string;
  items: ItemDetalleRegistro[];
}

interface ModalDetalleRegistroProps {
  abierto: boolean;
  titulo: string;
  nombreArchivo: string;
  secciones: SeccionDetalleRegistro[];
  alCerrar: () => void;
}

export function ModalDetalleRegistro({
  abierto,
  titulo,
  nombreArchivo,
  secciones,
  alCerrar,
}: ModalDetalleRegistroProps) {
  async function copiar() {
    await copiarDetalleRegistro(serializarDetalleRegistro(titulo, secciones));
  }

  function exportarTxt() {
    exportarDetalleTxt(
      nombreArchivo,
      serializarDetalleRegistro(titulo, secciones),
    );
  }

  function exportarPdf() {
    exportarDetallePdf(titulo, secciones, nombreArchivo);
  }

  return (
    <ModalFormulario
      abierto={abierto}
      titulo={titulo}
      descripcion="Mini reporte del registro seleccionado."
      alCerrar={alCerrar}
    >
      <div className="detalle-registro">
        <div className="detalle-registro__acciones">
          <Boton
            type="button"
            variante="secundario"
            icono={<Copy size={17} />}
            onClick={copiar}
          >
            Copiar
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<FileText size={17} />}
            onClick={exportarTxt}
          >
            Exportar TXT
          </Boton>
          <Boton
            type="button"
            variante="fantasma"
            icono={<Download size={17} />}
            onClick={exportarPdf}
          >
            Exportar PDF
          </Boton>
        </div>
        <div className="detalle-registro__contenido">
          {secciones.map((seccion) => (
            <section className="detalle-registro__seccion" key={seccion.titulo}>
              <h4>{seccion.titulo}</h4>
              <dl className="detalle-registro__lista">
                {seccion.items.map((item) => (
                  <div className="detalle-registro__fila" key={item.etiqueta}>
                    <dt>{item.etiqueta}</dt>
                    <dd>{item.valor}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </ModalFormulario>
  );
}
