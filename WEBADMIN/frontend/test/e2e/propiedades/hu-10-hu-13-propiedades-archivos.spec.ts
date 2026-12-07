import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { buscar, campo, cerrarErrores, dialogoCon, filaCon } from '../../soporte/paginas';

const PNG_MINIMO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==',
  'base64',
);

test.describe('HU-10 a HU-13 Propiedades, detalle, imagenes y documentos desde la interfaz', () => {
  test.beforeEach(async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.broker);
  });

  test('HU-10 HU-20 POSITIVO: busca una propiedad por codigo publico y muestra su informacion completa', async ({ page, datos }) => {
    const propiedad = datos.propiedades.ventaCasa;
    await page.goto('/propiedades');

    await buscar(page, propiedad.codigo_publico_propiedad, { campo: 'Codigo publico' });
    const fila = filaCon(page, propiedad.codigo_publico_propiedad);
    await expect(fila).toHaveCount(1);
    await fila.getByRole('button', { name: 'Ver info' }).click();

    const detalle = page.getByRole('dialog').filter({ hasText: propiedad.codigo_publico_propiedad });
    await expect(detalle.getByText(propiedad.titulo_propiedad).first()).toBeVisible();
    await expect(detalle.getByText(/185[.,]000/).first()).toBeVisible();
  });

  test('HU-10 NEGATIVO: al editar, porcentajes cuya suma supera 49% se rechazan antes de guardar', async ({ page, datos }) => {
    const propiedad = datos.propiedades.paraArchivos;
    await page.goto('/propiedades');
    await buscar(page, propiedad.codigo_publico_propiedad, { campo: 'Codigo publico' });

    await filaCon(page, propiedad.codigo_publico_propiedad).getByRole('button', { name: 'Editar' }).click();
    const formulario = dialogoCon(page, 'Editar propiedad');
    await campo(formulario, 'Porcentaje captacion').fill('20');
    await campo(formulario, 'Porcentaje colocacion').fill('20');
    await campo(formulario, 'Porcentaje ganancia empresa').fill('30');
    await formulario.getByRole('button', { name: 'Guardar propiedad y seguir' }).click();

    await expect(dialogoCon(page, 'Corrige el formulario').getByText('no puede superar el 49%').first()).toBeVisible();
    await cerrarErrores(page);
  });

  test('HU-10 HU-11 POSITIVO: edita el titulo y registra el detalle de la propiedad; persiste tras recargar', async ({ page, datos }) => {
    const propiedad = datos.propiedades.paraArchivos;
    const nuevoTitulo = `Casa galeria editada ${datos.marcador}`;
    await page.goto('/propiedades');
    await buscar(page, propiedad.codigo_publico_propiedad, { campo: 'Codigo publico' });

    await filaCon(page, propiedad.codigo_publico_propiedad).getByRole('button', { name: 'Editar' }).click();
    const formulario = dialogoCon(page, 'Editar propiedad');
    await campo(formulario, 'Titulo').fill(nuevoTitulo);
    await formulario.getByRole('button', { name: 'Guardar propiedad y seguir' }).click();
    await campo(formulario, 'Numero de dormitorios').fill('2');
    await campo(formulario, 'Numero de banos').fill('1');
    await campo(formulario, 'Numero de ambientes').fill('5');
    await formulario.getByRole('button', { name: /detalle y finalizar/ }).click();
    await expect(formulario).toBeHidden();

    await page.reload();
    await buscar(page, propiedad.codigo_publico_propiedad, { campo: 'Codigo publico' });
    await expect(filaCon(page, nuevoTitulo)).toBeVisible();
  });

  test('HU-11 NEGATIVO: el detalle rechaza mas dormitorios que ambientes', async ({ page, datos }) => {
    const propiedad = datos.propiedades.alquilerDepto;
    await page.goto('/propiedades');
    await buscar(page, propiedad.codigo_publico_propiedad, { campo: 'Codigo publico' });

    await filaCon(page, propiedad.codigo_publico_propiedad).getByRole('button', { name: 'Editar' }).click();
    const formulario = dialogoCon(page, 'Editar propiedad');
    await formulario.getByRole('button', { name: 'Guardar propiedad y seguir' }).click();
    await campo(formulario, 'Numero de dormitorios').fill('6');
    await campo(formulario, 'Numero de ambientes').fill('3');
    await formulario.getByRole('button', { name: /detalle y finalizar/ }).click();

    await expect(dialogoCon(page, 'Corrige el formulario').getByText(/dormitorios/).first()).toBeVisible();
  });

  test('HU-12 POSITIVO: sube una imagen desde la galeria y queda como portada; HU-12 NEGATIVO: rechaza un GIF', async ({ page, datos }) => {
    const propiedad = datos.propiedades.paraArchivos;
    await page.goto(`/propiedades/${propiedad.id_propiedad}/imagenes`);

    await page.getByRole('button', { name: 'Nueva imagen' }).click();
    let formulario = dialogoCon(page, 'Nueva imagen');
    await formulario.locator('input[type="file"]').setInputFiles({ name: 'fachada.png', mimeType: 'image/png', buffer: PNG_MINIMO });
    await campo(formulario, 'Descripcion de la imagen').fill('Fachada E2E');
    await formulario.getByRole('button', { name: 'Subir imagen' }).click();
    await expect(formulario).toBeHidden();
    await page.reload();
    await expect(page.getByText('Portada principal')).toBeVisible();
    await expect(page.getByText('Fachada E2E').first()).toBeVisible();

    await page.getByRole('button', { name: 'Nueva imagen' }).click();
    formulario = dialogoCon(page, 'Nueva imagen');
    await formulario.locator('input[type="file"]').setInputFiles({ name: 'animacion.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
    await formulario.getByRole('button', { name: 'Subir imagen' }).click();
    await expect(page.getByRole('dialog').getByText(/JPG, PNG, WEBP o AVIF|formato/i).first()).toBeVisible();
  });

  test('HU-13 POSITIVO: sube un documento PDF y queda listado con su tipo', async ({ page, datos }) => {
    const propiedad = datos.propiedades.paraArchivos;
    await page.goto(`/propiedades/${propiedad.id_propiedad}/documentos`);

    await page.getByRole('button', { name: 'Nuevo documento' }).click();
    const formulario = dialogoCon(page, 'Nuevo documento');
    await formulario.locator('input[type="file"]').setInputFiles({
      name: 'titulo-propiedad.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%%EOF\n'),
    });
    await campo(formulario, 'Nombre del documento').fill(`Titulo ${datos.marcador}`);
    await formulario.getByRole('combobox', { name: /^Tipo de documento/ }).selectOption('titulo');
    await formulario.getByRole('button', { name: 'Subir documento' }).click();
    await expect(formulario).toBeHidden();

    await page.reload();
    await expect(page.getByText(`Titulo ${datos.marcador}`).first()).toBeVisible();
  });
});
