import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';

test.describe('HU-01 HU-02 Autenticacion y sesion WEBADMIN en Chromium', () => {
  test('HU-01 POSITIVO: un administrador activo inicia sesion y ve su identidad y el menu completo', async ({ page, datos }) => {
    const administrador = datos.usuarios.administrador;

    await iniciarSesionUi(page, administrador);

    await expect(page.getByText(administrador.nombre_usuario)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Roles' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Empleados' })).toBeVisible();
    const cookies = await page.context().cookies();
    expect(cookies.find((cookie) => cookie.name === 'token_acceso')).toMatchObject({ httpOnly: true });
  });

  test('HU-01 NEGATIVO: credenciales incorrectas muestran error controlado y no crean sesion', async ({ page, datos }) => {
    await page.goto('/login');
    await page.getByRole('textbox', { name: /^Usuario/ }).fill(datos.usuarios.secretaria.nombre_usuario);
    await page.getByRole('textbox', { name: /^Contraseña/ }).fill('Incorrecta#2026');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText('Usuario o contrasenia incorrectos')).toBeVisible();
    await dialogo.getByRole('button', { name: 'Entendido' }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await page.context().cookies()).some((cookie) => cookie.name === 'token_acceso')).toBe(false);
  });

  test('HU-01 NEGATIVO: un ASESOR con credenciales correctas no accede a WEBADMIN', async ({ page, datos }) => {
    await page.goto('/login');
    await page.getByRole('textbox', { name: /^Usuario/ }).fill(datos.usuarios.asesor.nombre_usuario);
    await page.getByRole('textbox', { name: /^Contraseña/ }).fill(datos.usuarios.asesor.contrasenia);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByRole('dialog').getByText('Tu usuario no tiene acceso a la WEBADMIN')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('HU-01 NEGATIVO: el acceso directo a una ruta protegida sin sesion redirige al inicio de sesion', async ({ page }) => {
    await page.goto('/clientes');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  });

  test('HU-02 POSITIVO: la sesion se restaura al recargar y al abrir una ruta protegida directamente', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.broker);

    await page.reload();
    await expect(page.getByText(datos.usuarios.broker.nombre_usuario)).toBeVisible();
    await page.goto('/propiedades');
    await expect(page).toHaveURL(/\/propiedades$/);
  });

  test('HU-02 POSITIVO: sin cookie de acceso pero con refresco vigente la sesion se renueva sin pedir credenciales', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);
    const cookies = await page.context().cookies();
    await page.context().clearCookies();
    await page.context().addCookies(cookies.filter((cookie) => cookie.name === 'token_refresco'));

    await page.goto('/clientes');

    await expect(page).toHaveURL(/\/clientes$/);
    await expect(page.getByText(datos.usuarios.secretaria.nombre_usuario)).toBeVisible();
    expect((await page.context().cookies()).some((cookie) => cookie.name === 'token_acceso')).toBe(true);
  });

  test('HU-02 POSITIVO: cancelar el cierre de sesion conserva la sesion activa', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);

    await page.getByRole('button', { name: 'Cerrar sesión' }).first().click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText('¿Seguro que deseas cerrar sesión?', { exact: false })).toBeVisible();
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();

    await expect(dialogo).toBeHidden();
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('HU-02 POSITIVO: confirmar el cierre de sesion elimina las cookies y bloquea volver a rutas protegidas', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);

    await page.getByRole('button', { name: 'Cerrar sesión' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Continuar' }).click();

    await expect(page).toHaveURL(/\/login$/);
    expect((await page.context().cookies()).some((cookie) => cookie.name.startsWith('token_'))).toBe(false);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
  });
});
