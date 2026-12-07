import { expect, test } from '../../soporte/fixtures';

test.describe('HU-23 HU-24 HU-25 Catalogo publico, filtros y mapa', () => {
  test('HU-23 POSITIVO: el catalogo muestra solo propiedades disponibles, activas y con asesor activo', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}`);

    const tarjetas = page.getByRole('heading', { level: 3 });
    const titulos = (await tarjetas.allTextContents()).filter((titulo) => titulo.includes(datos.marcador));
    expect(titulos.sort()).toEqual(
      [
        datos.propiedades.ventaCasa.titulo_propiedad,
        datos.propiedades.alquilerDepto.titulo_propiedad,
        datos.propiedades.anticreticoSinCoordenadas.titulo_propiedad,
        datos.propiedades.sinTelefono.titulo_propiedad,
        datos.propiedades.paraVisita.titulo_propiedad,
        datos.propiedades.paraArchivos.titulo_propiedad,
      ].sort(),
    );
    for (const oculta of ['archivada', 'vendida', 'colocadorInactivo', 'paraContrato']) {
      await expect(page.getByText(datos.propiedades[oculta].titulo_propiedad)).toHaveCount(0);
    }
  });

  test('HU-24 POSITIVO: aplica filtros combinados desde el formulario y conserva los valores tras filtrar', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}`);

    await page.getByLabel('Operacion').selectOption('venta');
    await page.getByLabel('Precio min.').fill('150000');
    await page.getByLabel('Dormitorios').fill('4');
    await page.getByRole('checkbox', { name: /Piscina/ }).check();
    await page.getByRole('button', { name: 'Filtrar' }).click();

    await expect(page).toHaveURL(/tipoOperacion=venta/);
    await expect(page.getByRole('heading', { level: 3, name: datos.propiedades.ventaCasa.titulo_propiedad })).toBeVisible();
    await expect(page.getByText(datos.propiedades.alquilerDepto.titulo_propiedad)).toHaveCount(0);
    await expect(page.getByLabel('Operacion')).toHaveValue('venta');
    await expect(page.getByLabel('Precio min.')).toHaveValue('150000');
  });

  test('HU-24 POSITIVO: filtra por departamento individual y limpiar restaura el catalogo sin filtros', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}&departamento=COCHABAMBA`);

    await expect(page.getByRole('heading', { level: 3, name: datos.propiedades.alquilerDepto.titulo_propiedad })).toBeVisible();
    await expect(page.getByText(datos.propiedades.ventaCasa.titulo_propiedad)).toHaveCount(0);
    await page.getByRole('link', { name: 'Limpiar' }).click();

    await expect(page).toHaveURL(/\/propiedades$/);
    await expect(page.getByLabel('Buscar')).toHaveValue('');
  });

  test('HU-24 NEGATIVO: una busqueda sin coincidencias muestra un estado vacio controlado', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}&precioMax=1`);

    await expect(page.getByRole('heading', { name: 'Sin resultados' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(1);
  });

  test('HU-25 POSITIVO: navega del catalogo al mapa conservando filtros y solo dibuja marcadores con coordenadas', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}`);

    await page.getByRole('link', { name: 'Ver mapa' }).first().click();

    await expect(page).toHaveURL(new RegExp(`/propiedades/mapa\\?.*busqueda=${datos.marcador}`));
    await expect(page.getByRole('heading', { name: 'Mapa de propiedades' })).toBeVisible();
    await expect(page.locator('.mapa-propiedades__pin')).toHaveCount(5);
  });

  test('HU-25 HU-26 POSITIVO: al pulsar un marcador abre el detalle de esa propiedad', async ({ page, datos }) => {
    const propiedad = datos.propiedades.alquilerDepto;
    await page.goto(`/propiedades/mapa?busqueda=${datos.marcador}&departamento=COCHABAMBA`);

    const marcador = page.locator('.mapa-propiedades__pin');
    await expect(marcador).toHaveCount(1);
    await marcador.click();

    await expect(page).toHaveURL(new RegExp(`/propiedades/${propiedad.codigo_publico_propiedad}$`, 'i'));
    await expect(page.getByRole('heading', { level: 1, name: propiedad.titulo_propiedad })).toBeVisible();
  });

  test('HU-29 POSITIVO: las tarjetas muestran el precio en USD y su referencia en bolivianos', async ({ page, datos }) => {
    await page.goto(`/propiedades?busqueda=${datos.marcador}&departamento=COCHABAMBA`);

    const tarjeta = page.locator('article').filter({ hasText: datos.propiedades.alquilerDepto.titulo_propiedad });
    await expect(tarjeta.getByText(/650/).first()).toBeVisible();
    await expect(tarjeta.getByText(/Bs/).first()).toBeVisible();
  });
});
