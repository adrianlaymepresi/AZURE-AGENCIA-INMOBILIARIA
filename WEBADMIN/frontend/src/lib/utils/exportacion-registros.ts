interface ItemDetalle {
  etiqueta: string;
  valor: string;
}

interface SeccionDetalle {
  titulo: string;
  items: ItemDetalle[];
}

function escaparHtml(valor: string) {
  return valor
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function serializarDetalleRegistro(
  titulo: string,
  secciones: SeccionDetalle[],
) {
  const bloques = secciones
    .map((seccion) => {
      const items = seccion.items
        .map((item) => `${item.etiqueta}: ${item.valor}`)
        .join('\n');

      return `${seccion.titulo}\n${items}`;
    })
    .join('\n\n');

  return `${titulo}\n\n${bloques}`.trim();
}

export async function copiarDetalleRegistro(texto: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  const area = document.createElement('textarea');
  area.value = texto;
  document.body.append(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

export function exportarDetalleTxt(nombreArchivo: string, texto: string) {
  const archivo = new Blob([texto], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `${nombreArchivo}.txt`;
  enlace.click();
  URL.revokeObjectURL(url);
}

export function exportarDetallePdf(
  titulo: string,
  secciones: SeccionDetalle[],
  nombreArchivo: string,
) {
  const ventana = window.open('', '_blank', 'width=900,height=700');

  if (!ventana) {
    return;
  }

  const contenido = secciones
    .map(
      (seccion) => `
        <section>
          <h2>${escaparHtml(seccion.titulo)}</h2>
          <dl>
            ${seccion.items
              .map(
                (item) => `
                  <div class="fila">
                    <dt>${escaparHtml(item.etiqueta)}</dt>
                    <dd>${escaparHtml(item.valor)}</dd>
                  </div>
                `,
              )
              .join('')}
          </dl>
        </section>
      `,
    )
    .join('');

  ventana.document.write(`
    <html>
      <head>
        <title>${escaparHtml(nombreArchivo)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 32px; color: #17352a; }
          h1 { margin-bottom: 24px; }
          h2 { margin: 24px 0 12px; font-size: 18px; }
          dl { margin: 0; }
          .fila { display: grid; grid-template-columns: 220px 1fr; gap: 12px; padding: 8px 0; border-bottom: 1px solid #d8e0db; }
          dt { font-weight: 700; }
          dd { margin: 0; }
        </style>
      </head>
      <body>
        <h1>${escaparHtml(titulo)}</h1>
        ${contenido}
      </body>
    </html>
  `);
  ventana.document.close();
  ventana.focus();
  ventana.print();
}
