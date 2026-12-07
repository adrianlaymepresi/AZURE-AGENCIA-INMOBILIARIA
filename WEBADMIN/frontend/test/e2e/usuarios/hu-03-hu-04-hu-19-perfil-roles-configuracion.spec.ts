import { expect, iniciarSesionUi, test } from '../../soporte/fixtures';
import { buscar, campo, cerrarErrores, dialogoCon, filaCon, letrasAleatorias } from '../../soporte/paginas';

test.describe('HU-03 HU-04 HU-19 Perfil, roles y configuracion desde la interfaz', () => {
  test('HU-04 POSITIVO: el ADMINISTRADOR crea un rol, lo encuentra y al desactivarlo deja de listarse como activo', async ({ page, datos }) => {
    const nombreRol = `ROL ${datos.marcador} ${letrasAleatorias(4)}`;
    await iniciarSesionUi(page, datos.usuarios.administrador);
    await page.getByRole('link', { name: 'Roles' }).click();

    await page.getByRole('button', { name: 'Nuevo rol' }).click();
    const formulario = dialogoCon(page, 'Nuevo rol');
    await campo(formulario, 'Nombre del rol').fill(nombreRol);
    await campo(formulario, 'Descripcion').fill('Rol creado desde Playwright');
    await formulario.getByRole('button', { name: 'Crear rol' }).click();
    await expect(formulario).toBeHidden();

    await buscar(page, nombreRol);
    const fila = filaCon(page, nombreRol);
    await expect(fila).toBeVisible();
    await fila.getByRole('button', { name: 'Desactivar' }).click();
    await expect(fila.getByRole('button', { name: 'Activar' })).toBeVisible();
    await page.reload();
    await buscar(page, nombreRol);
    await expect(filaCon(page, nombreRol)).toHaveCount(0);
    await expect(page.getByText('No hay roles registrados')).toBeVisible();
  });

  test('HU-04 NEGATIVO: rechaza un nombre de rol duplicado', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);
    await page.goto('/roles');

    await page.getByRole('button', { name: 'Nuevo rol' }).click();
    const formulario = dialogoCon(page, 'Nuevo rol');
    await campo(formulario, 'Nombre del rol').fill('SECRETARIA');
    await formulario.getByRole('button', { name: 'Crear rol' }).click();

    await expect(dialogoCon(page, 'Corrige el formulario').getByText('Ya existe un rol con ese nombre').first()).toBeVisible();
    await cerrarErrores(page);
  });

  test('HU-04 NEGATIVO: la SECRETARIA no ve Roles ni Empleados en el menu y el acceso directo muestra acceso denegado', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.secretaria);

    const menu = page.getByRole('navigation', { name: 'Menu principal' });
    await expect(menu.getByRole('link', { name: 'Roles' })).toHaveCount(0);
    await expect(menu.getByRole('link', { name: 'Empleados' })).toHaveCount(0);
    await page.goto('/roles');
    await expect(page.getByRole('heading', { name: 'No tienes acceso a este apartado' })).toBeVisible();
    await page.goto('/empleados');
    await expect(page.getByRole('heading', { name: 'No tienes acceso a este apartado' })).toBeVisible();
  });

  test('HU-04 POSITIVO: el BROKER accede a Empleados pero no a Roles', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.broker);

    const menu = page.getByRole('navigation', { name: 'Menu principal' });
    await expect(menu.getByRole('link', { name: 'Empleados' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Roles' })).toHaveCount(0);
  });

  test('HU-03 NEGATIVO: el cambio de contrasenia con la contrasenia actual incorrecta se rechaza', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.broker);

    await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
    const formulario = dialogoCon(page, 'Actualizar mi contraseña');
    await campo(formulario, 'Contraseña actual').fill('Equivocada#2026');
    await campo(formulario, 'Nueva contraseña').fill('NuevaE2E#2027');
    await campo(formulario, 'Confirmar nueva contraseña').fill('NuevaE2E#2027');
    await formulario.locator('button[type="submit"]').click();

    await expect(dialogoCon(page, 'Corrige el formulario').getByText('La contrasenia actual no es correcta').first()).toBeVisible();
  });

  test('HU-03 POSITIVO: cambia la contrasenia propia, la nueva permite volver a entrar y luego se restaura', async ({ page, datos }) => {
    const usuario = datos.usuarios.broker;
    const nueva = 'NuevaE2E#2027';
    const cambiar = async (actual: string, siguiente: string) => {
      await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
      const formulario = dialogoCon(page, 'Actualizar mi contraseña');
      await campo(formulario, 'Contraseña actual').fill(actual);
      await campo(formulario, 'Nueva contraseña').fill(siguiente);
      await campo(formulario, 'Confirmar nueva contraseña').fill(siguiente);
      await formulario.locator('button[type="submit"]').click();
      await expect(formulario).toBeHidden();
    };

    await iniciarSesionUi(page, usuario);
    await cambiar(usuario.contrasenia, nueva);
    await page.context().clearCookies();
    await iniciarSesionUi(page, { ...usuario, contrasenia: nueva });
    await cambiar(nueva, usuario.contrasenia);

    await page.context().clearCookies();
    await iniciarSesionUi(page, usuario);
  });

  test('HU-19 POSITIVO: edita el tipo de cambio y el valor persiste tras recargar; luego se restaura', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);
    await page.goto('/configuraciones');
    const valorOriginal = ((await page.getByText(/Valor actual: \d/).textContent()) ?? '').replace('Valor actual: ', '').trim();

    const editar = async (valor: string) => {
      await page.getByRole('button', { name: 'Editar', exact: true }).first().click();
      const formulario = dialogoCon(page, 'Editar tipo de cambio');
      await campo(formulario, 'Valor actual').fill(valor);
      await formulario.getByRole('button', { name: 'Guardar tipo de cambio' }).click();
      await expect(formulario).toBeHidden();
    };

    await editar('6.97');
    await page.reload();
    await expect(page.getByText('Valor actual: 6.97')).toBeVisible();
    await editar(valorOriginal);
    await expect(page.getByText(`Valor actual: ${valorOriginal}`)).toBeVisible();
  });

  test('HU-19 NEGATIVO: rechaza un tipo de cambio cero sin modificar el valor guardado', async ({ page, datos }) => {
    await iniciarSesionUi(page, datos.usuarios.administrador);
    await page.goto('/configuraciones');
    const textoAntes = await page.getByText(/Valor actual: \d/).textContent();

    await page.getByRole('button', { name: 'Editar', exact: true }).first().click();
    const formulario = dialogoCon(page, 'Editar tipo de cambio');
    await campo(formulario, 'Valor actual').fill('0');
    await formulario.getByRole('button', { name: 'Guardar tipo de cambio' }).click();

    await expect(page.getByText('El tipo de cambio debe ser un numero mayor a cero').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Valor actual: \d/)).toHaveText(textoAntes ?? '');
  });
});
