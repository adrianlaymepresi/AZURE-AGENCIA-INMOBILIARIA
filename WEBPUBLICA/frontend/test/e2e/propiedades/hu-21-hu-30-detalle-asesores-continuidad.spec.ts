import { cambiarModoApi, expect, test } from '../../soporte/fixtures';

test.describe('HU-21 HU-22 HU-26 HU-27 HU-28 Inicio, equipo, detalle, asesores y contacto', () => {
  test('HU-21 HU-22 POSITIVO: el inicio muestra el equipo visible y excluye administradores y asesores inactivos', async ({ page, datos }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Nuestro equipo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Asesores inmobiliarios' })).toBeVisible();
    await expect(page.getByText(datos.usuarios.asesor.nombre_completo).first()).toBeVisible();
    await expect(page.getByText(datos.usuarios.broker.nombre_completo).first()).toBeVisible();
    await expect(page.getByText(datos.usuarios.administrador.nombre_completo)).toHaveCount(0);
    await expect(page.getByText(datos.usuarios.asesorInactivo.nombre_completo)).toHaveCount(0);
  });

  test('HU-26 POSITIVO: el detalle publico muestra descripcion, caracteristicas y galeria con imagenes', async ({ page, datos }) => {
    const propiedad = datos.propiedades.ventaCasa;
    await page.goto(`/propiedades/${propiedad.codigo_publico_propiedad}`);

    await expect(page.getByRole('heading', { level: 1, name: propiedad.titulo_propiedad })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Descripcion' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Caracteristicas' })).toBeVisible();
    await expect(page.getByRole('img', { name: /Imagen 1 de VENTACASA/ }).first()).toBeVisible();
  });

  test('HU-26 NEGATIVO: una propiedad archivada o inexistente muestra contenido no disponible', async ({ page, datos }) => {
    for (const codigo of [datos.propiedades.archivada.codigo_publico_propiedad, 'NO-EXISTE-999']) {
      await page.goto(`/propiedades/${codigo}`);
      await expect(page.getByRole('heading', { name: 'Contenido no disponible' })).toBeVisible();
    }
  });

  test('HU-28 POSITIVO: el detalle ofrece contacto por WhatsApp con numero y mensaje contextual sin abrir el servicio', async ({ page, datos }) => {
    const propiedad = datos.propiedades.ventaCasa;
    await page.goto(`/propiedades/${propiedad.codigo_publico_propiedad}`);

    const enlace = page.getByRole('link', { name: 'WhatsApp' }).first();
    const href = (await enlace.getAttribute('href')) ?? '';
    const url = new URL(href);

    expect(url.hostname).toBe('wa.me');
    expect(url.pathname).toBe(`/${(datos.usuarios.asesor.telefono ?? '').replace(/\D/g, '')}`);
    expect(url.searchParams.get('text')).toContain(propiedad.codigo_publico_propiedad);
    await expect(enlace).toHaveAttribute('target', '_blank');
  });

  test('HU-28 NEGATIVO: si el asesor no tiene telefono no se ofrece el enlace de WhatsApp', async ({ page, datos }) => {
    await page.goto(`/propiedades/${datos.propiedades.sinTelefono.codigo_publico_propiedad}`);

    await expect(page.getByRole('link', { name: 'Ver asesor' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveCount(0);
  });

  test('HU-27 POSITIVO: desde el detalle navega al perfil publico del asesor con sus propiedades', async ({ page, datos }) => {
    await page.goto(`/propiedades/${datos.propiedades.ventaCasa.codigo_publico_propiedad}`);

    await page.getByRole('link', { name: 'Ver asesor' }).first().click();

    await expect(page).toHaveURL(new RegExp(`/asesores/${datos.usuarios.asesor.nombre_usuario}$`, 'i'));
    await expect(page.getByRole('heading', { level: 1, name: datos.usuarios.asesor.nombre_completo })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Propiedades asignadas' })).toBeVisible();
    await expect(page.getByText(datos.propiedades.ventaCasa.titulo_propiedad).first()).toBeVisible();
  });

  test('HU-27 NEGATIVO: el perfil de un asesor inactivo o inexistente no esta disponible', async ({ page, datos }) => {
    for (const nombre of [datos.usuarios.asesorInactivo.nombre_usuario, 'ASESOR-INEXISTENTE']) {
      await page.goto(`/asesores/${nombre}`);
      await expect(page.getByRole('heading', { name: 'Contenido no disponible' })).toBeVisible();
    }
  });

  test('NEGATIVO: una ruta publica inexistente muestra la pagina de contenido no disponible', async ({ page }) => {
    const respuesta = await page.goto('/ruta-que-no-existe');

    expect(respuesta?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Contenido no disponible' })).toBeVisible();
  });
});

test.describe('Continuidad publica ante fallos controlados de la API (SSR via proxy de pruebas)', () => {
  test('NEGATIVO y RECUPERACION: con la API en 503 el catalogo muestra un estado no disponible sin filtrar detalles internos y se recupera al reintentar', async ({ page, datos }) => {
    await cambiarModoApi('503');
    await page.goto(`/propiedades?busqueda=${datos.marcador}`);

    await expect(page.getByRole('heading', { name: 'Catálogo temporalmente no disponible' })).toBeVisible();
    await expect(page.getByText('DETALLE_INTERNO_NO_PUBLICAR')).toHaveCount(0);

    await cambiarModoApi('normal');
    await page.getByRole('link', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', { level: 3, name: datos.propiedades.ventaCasa.titulo_propiedad })).toBeVisible();
  });

  test('NEGATIVO: una caida de red al consultar el detalle muestra un estado temporal, no un 404', async ({ page, datos }) => {
    await cambiarModoApi('red');
    await page.goto(`/propiedades/${datos.propiedades.ventaCasa.codigo_publico_propiedad}`);

    await expect(page.getByRole('heading', { name: 'Propiedad temporalmente no disponible' })).toBeVisible();
  });

  test('NEGATIVO: una respuesta no JSON del proveedor en el perfil del asesor se presenta como no disponible temporal', async ({ page, datos }) => {
    await cambiarModoApi('json-invalido');
    await page.goto(`/asesores/${datos.usuarios.asesor.nombre_usuario}`);

    await expect(page.getByRole('heading', { name: 'Asesor temporalmente no disponible' })).toBeVisible();
  });

  test('NEGATIVO: el mapa con la API caida informa que no esta disponible', async ({ page }) => {
    await cambiarModoApi('503');
    await page.goto('/propiedades/mapa');

    await expect(page.getByRole('heading', { name: 'Mapa temporalmente no disponible' })).toBeVisible();
  });
});

test.describe('HU-30 Experiencia responsive y accesibilidad basica', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('HU-30 POSITIVO: en movil el menu se abre con un boton accesible y la pagina no desborda horizontalmente', async ({ page }) => {
    await page.goto('/propiedades');

    const botonMenu = page.getByRole('button', { name: 'Abrir menú' });
    await expect(botonMenu).toBeVisible();
    await botonMenu.click();
    await expect(page.getByRole('button', { name: 'Cerrar menú' })).toBeVisible();
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(desborde).toBeLessThanOrEqual(1);
  });

  test('HU-30 POSITIVO: los filtros del catalogo tienen etiquetas accesibles en pantalla movil', async ({ page }) => {
    await page.goto('/propiedades');

    for (const etiqueta of ['Buscar', 'Departamento', 'Operacion', 'Precio min.', 'Precio max.']) {
      await expect(page.getByLabel(etiqueta)).toBeVisible();
    }
  });
});
