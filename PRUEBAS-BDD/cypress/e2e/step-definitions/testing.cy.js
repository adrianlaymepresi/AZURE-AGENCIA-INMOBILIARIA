const { Given, When, Then, Before, After } = require('@badeball/cypress-cucumber-preprocessor');
let datos;
let instantanea;
let objetoRegistrado;
let escenario;
let rechazo;
const rechazosEsperados = {
  'HU03-02': ['PATCH', '/api/auth/cambiar-contrasenia', 400, 'La contrasenia actual no es correcta', 'Nueva contraseña', 'Revision#2026'],
  'HU04-01': ['POST', '/api/roles', 409, 'Ya existe un rol con ese nombre', 'Nombre del rol', 'REVISION'],
  'HU05-01': ['POST', '/api/empleados', 409, 'Ya existe un empleado con ese CI', 'Nombres', 'REVISION'],
  'HU05-05': ['POST', '/api/empleados', 409, 'Ya existe un empleado con ese correo', 'Nombres', 'REVISION'],
  'HU07-02': ['POST', '/api/clientes', 409, 'Ya existe un cliente con ese CI', 'Nombres', 'REVISION'],
  'HU08-02': ['POST', '/api/propietarios', 409, 'Ya existe un propietario con ese CI', 'Nombres', 'REVISION'],
  'HU11-02': ['PATCH', '/api/propiedades/{propiedades.alquilerDepto.id_propiedad}/detalle', 400, 'El numero de dormitorios no puede ser mayor al numero de ambientes', 'Numero de dormitorios', '2'],
};
const texto = valor => valor.replace(/\{([^}]+)\}/g, (_, clave) => {
  const resultado = clave.split('.').reduce((obj, parte) => obj?.[parte], datos);
  if (resultado === undefined) throw new Error(`Dato QA desconocido: ${clave}`);
  return String(resultado);
});
const exacto = valor => new RegExp(`^${valor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
function campo(etiqueta) {
  return cy.contains('label', new RegExp(`^\\s*${etiqueta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    .then($etiqueta => {
      const control = $etiqueta[0].control;
      expect(control, `control asociado al label ${etiqueta}`).to.exist;
      return cy.wrap(control);
    });
}
function boton(nombre) {
  const coincide = elemento => elemento.textContent.trim() === nombre || elemento.getAttribute('aria-label') === nombre;
  return cy.get('button:visible').should(botones => {
    expect([...botones].some(coincide), `botón visible «${nombre}»`).to.eq(true);
  }).then(botones => cy.wrap([...botones].find(coincide)));
}
function modal() { return cy.get('[role="dialog"]').filter(':visible').last(); }
function iniciar(rol, correcta = true) {
  const usuario = datos.usuarios[rol];
  expect(usuario, `cuenta sintética ${rol}`).to.exist;
  cy.visit('/login');
  // Next.js puede mostrar el HTML antes de hidratar. No enviar el formulario nativo GET.
  cy.get('form').should(formularios => {
    const formulario = formularios[0];
    const hidratado = Object.keys(formulario).some(clave => clave.startsWith('__reactProps$') && typeof formulario[clave]?.onSubmit === 'function');
    expect(hidratado, 'formulario de acceso hidratado').to.eq(true);
  });
  campo('Usuario').type(usuario.nombre_usuario, { log: false });
  campo('Contraseña').type(correcta ? usuario.contrasenia : datos.contrasenia + 'incorrecta', { log: false });
  boton('Iniciar sesión').click();
}
Before(({ pickle }) => {
  datos = undefined;
  instantanea = undefined;
  objetoRegistrado = undefined;
  escenario = pickle.tags.find(tag => /^@HU\d{2}-\d{2}$/.test(tag.name))?.name.slice(1);
  rechazo = undefined;
  const numero = Number(Cypress.spec.name.slice(0, 2));
  const requiereDireccionSinCoordenadas = pickle.tags.some(tag => tag.name === '@direccion_sin_coordenadas');
  const usuarioVinculado = pickle.tags.some(tag => tag.name === '@usuario_vinculado');
  const contratoEnCuotas = pickle.tags.some(tag => tag.name === '@contrato_en_cuotas');
  cy.task('qa:preparar', { numero, requiereDireccionSinCoordenadas, usuarioVinculado, contratoEnCuotas }, { timeout: 160000, log: false }).then(resultado => {
    datos = resultado;
    datos.ci = String(80000000 + Math.floor(Math.random()*9000000));
  });
});
After(() => {
  if (!rechazo) cy.task('qa:limpiar', null, { timeout: 120000, log: false });
});
afterEach(() => {
  // Los hooks Gherkin posteriores a un paso fallido se omiten. Estos casos también
  // dejan evidencia y verifican la limpieza cuando falla alguna aserción funcional.
  if (!rechazo) return;
  rechazo.observar = false;
  const { evidencia } = rechazo;
  cy.task('qa:cerrarRechazo', evidencia, { timeout: 120000, log: false }).then(limpieza => {
    expect(limpieza.integridad, 'la limpieza del escenario restaura QA').to.eq('CERO RESIDUOS');
  });
});
Given('que inicio sesión como {string}', rol => {
  iniciar(rol);
  cy.location('pathname').should('eq', '/dashboard');
  cy.contains(datos.usuarios[rol].nombre_usuario).should('be.visible');
});
Given('que dispongo de datos QA aislados', () => { expect(datos.marcador).to.match(/^QA[A-Z]+$/); });
Given('que existe una visita futura pendiente QA', () => cy.task('qa:visita', null, { log: false }).then(visita => { datos.visita = visita; }));
Given('que existe una visita QA para hoy en Bolivia', () => cy.task('qa:visita', 0, { log: false }));
When('intento iniciar sesión como {string} con contraseña {string}', (rol, tipo) => iniciar(rol, tipo === 'correcta'));
When('abro la ruta administrativa {string}', ruta => cy.visit(texto(ruta)));
When('intento abrir la ruta protegida {string} sin sesión', ruta => {
  const objetivo = texto(ruta);
  let documentoInicial;
  cy.visit('/login');
  cy.getCookie('token_acceso').should('be.null');
  cy.intercept('GET', objetivo).as('rutaProtegidaQA');
  cy.window().then(ventana => {
    documentoInicial = ventana.document;
    ventana.location.assign(objetivo);
  });
  cy.wait('@rutaProtegidaQA').its('response.statusCode').should('be.oneOf', [200, 302, 303, 307, 308]);
  cy.document().should(documento => expect(documento, 'navegación efectiva a la ruta solicitada').not.to.eq(documentoInicial));
});
When('abro la ruta pública {string}', ruta => cy.visit(`http://localhost:3102${texto(ruta)}`, { failOnStatusCode: false }));
Then('la ruta actual es {string}', ruta => cy.location('pathname').should(actual => expect(actual.toLowerCase()).to.eq(texto(ruta).toLowerCase())));
Then('veo el texto {string}', contenido => cy.contains(texto(contenido)).should('be.visible'));
Then('no aparece el texto {string}', contenido => cy.contains(texto(contenido)).should('not.exist'));
Then('veo el encabezado {string}', contenido => cy.contains('h1,h2,h3', exacto(texto(contenido))).should('be.visible'));
When('pulso el botón {string}', nombre => boton(texto(nombre)).click());
When('pulso el botón del diálogo {string}', nombre => modal().within(() => boton(texto(nombre)).click()));
When('pulso el enlace {string}', nombre => cy.contains('a', exacto(texto(nombre))).click());
When('completo el campo {string} con {string}', (etiqueta, valor) => campo(etiqueta).clear().type(texto(valor), { log: false }));
When('selecciono {string} en {string}', (valor, etiqueta) => campo(etiqueta).select(texto(valor)));
When('marco la casilla {string}', etiqueta => campo(etiqueta).check());
When('recargo la página', () => cy.reload());
When('elimino la cookie de acceso', () => cy.clearCookie('token_acceso'));
When('elimino todas las cookies de sesión', () => cy.clearCookies());
Then('existe una cookie de acceso protegida', () => cy.getCookie('token_acceso').should('have.property', 'httpOnly', true));
Then('no existe una cookie de acceso', () => cy.getCookie('token_acceso').should('be.null'));
Then('el botón {string} no está disponible', nombre => cy.contains('button', exacto(nombre)).should('not.exist'));
Then('el campo {string} está deshabilitado', etiqueta => campo(etiqueta).should('be.disabled'));
Then('el campo {string} conserva {string}', (etiqueta, valor) => campo(etiqueta).should('have.value', texto(valor)));
Then('el campo {string} empieza por {string}', (etiqueta, prefijo) => {
  campo(etiqueta).should(control => expect((control[0] ?? control).value).to.match(new RegExp(`^${prefijo}\\d+$`)));
});
When('busco {string} por {string}', (valor, filtro) => {
  cy.get('form.barra-busqueda').within(() => {
    campo('Buscar').clear().type(texto(valor));
    if (filtro) campo('Filtrar por').select(filtro);
    boton('Buscar').click();
  });
});
When('en la fila {string} pulso {string}', (contenido, accion) => cy.contains('tbody tr', texto(contenido)).within(() => boton(accion).click()));
When('en la tarjeta {string} pulso {string}', (contenido, accion) => cy.contains('article', texto(contenido)).within(() => boton(accion).click()));
Then('la fila {string} contiene {string}', (contenido, esperado) => cy.contains('tbody tr', texto(contenido)).should('contain.text', texto(esperado)));
Then('hay una única fila con {string}', contenido => cy.get('tbody tr').should(filas => {
  expect([...filas].filter(fila => fila.textContent.includes(texto(contenido)))).to.have.length(1);
}));
Given('registro la persistencia QA actual', () => cy.task('qa:integridad', null, { log: false }).then(valor => { instantanea = valor; }));
Then('la persistencia QA no cambia', () => {
  expect(instantanea, 'instantánea previa requerida').to.exist;
  cy.task('qa:integridad', null, { log: false }).should('deep.equal', instantanea);
});
When('guardo el formulario activo', () => modal().find('button[type="submit"]').click());
When('envío el formulario para verificar el rechazo esperado', () => {
  const esperado = rechazosEsperados[escenario];
  expect(esperado, `rechazo autorizado para ${escenario}`).to.exist;
  const [metodo, ruta, estado, mensaje] = esperado;
  const evidencia = { escenario, metodo, ruta: texto(ruta), estadoEsperado: estado, mensaje, excepciones: 0 };
  rechazo = { evidencia, observar: true };
  cy.document().then(documento => { rechazo.documento = documento; });
  cy.task('qa:huellaRegistros', null, { log: false }).then(huella => { rechazo.huellaInicial = huella; });
  cy.intercept({ method: metodo, pathname: evidencia.ruta }, solicitud => {
    evidencia.solicitudes = (evidencia.solicitudes ?? 0) + 1;
    solicitud.on('response', respuesta => {
      evidencia.estadoObservado = respuesta.statusCode;
      rechazo.respuestaEsperada = respuesta.statusCode === estado && respuesta.body?.mensaje === mensaje;
    });
  }).as('rechazoQa');
  cy.on('uncaught:exception', (error, _prueba, promesa) => {
    // Cypress 16 añade un encabezado y sus notas antes de entregar el error al listener.
    const encabezado = 'The following error originated from your application code, not from Cypress. It was caused by an unhandled promise rejection.\n\n  > ';
    const nota = '\n\nWhen Cypress detects uncaught errors originating from your application';
    const finMensaje = error.message.indexOf(nota, encabezado.length);
    const mensajeAplicacion = error.message.startsWith(encabezado) && finMensaje !== -1
      ? error.message.slice(encabezado.length, finMensaje)
      : error.message;
    if (rechazo.observar && rechazo.respuestaEsperada && promesa && mensajeAplicacion === mensaje && evidencia.excepciones === 0) {
      evidencia.excepciones++;
      return false;
    }
  });
  modal().find('button[type="submit"]').should('have.length', 1).click();
});
Then('la API rechaza la operación y la interfaz muestra el mensaje correspondiente', () => {
  const { evidencia } = rechazo;
  cy.wait('@rechazoQa', { log: false }).then(({ request, response }) => {
    expect(request.method).to.eq(evidencia.metodo);
    expect(new URL(request.url).pathname).to.eq(evidencia.ruta);
    expect(response?.statusCode).to.eq(evidencia.estadoEsperado);
    expect(response.body).to.include({ exito: false, mensaje: evidencia.mensaje });
  });
  cy.get('.modal-errores-formulario[role="dialog"]:visible')
    .contains('p', exacto(evidencia.mensaje)).should('be.visible').then(() => {
      evidencia.mensajeVisible = true;
      rechazo.observar = false;
    });
});
Then('puedo corregir y cerrar el formulario sin recargar', () => {
  const [, , , , etiqueta, valor] = rechazosEsperados[escenario];
  modal().within(() => boton('Entendido').click());
  cy.get('.modal-errores-formulario').should('not.exist');
  modal().within(() => {
    campo(etiqueta).clear({ log: false }).type(valor, { log: false }).should('have.value', valor);
    cy.get('button[type="submit"]').should('be.enabled');
    boton('Cerrar').click();
  });
  cy.get('[role="dialog"]').should('not.exist');
  cy.getCookie('token_acceso', { log: false }).should('have.property', 'httpOnly', true);
  cy.document().then(documento => {
    expect(documento, 'se conserva el documento de la aplicación').to.equal(rechazo.documento);
    rechazo.evidencia.formularioUtilizable = true;
  });
});
Then('el rechazo conserva todos los registros QA', () => {
  cy.task('qa:huellaRegistros', null, { log: false }).then(huella => {
    expect(huella, 'filas QA y credenciales protegidas sin cambios').to.eq(rechazo.huellaInicial);
    expect(rechazo.evidencia.solicitudes, 'un único envío observado').to.eq(1);
    rechazo.evidencia.persistenciaIntacta = true;
  });
});
Then('el diálogo se cierra', () => cy.get('[role="dialog"]').should('not.exist'));
When('presento el alta con la credencial ofrecida por el formulario', () => {
  cy.intercept('POST', '**/api/usuarios', { log: false }).as('altaUsuarioQA');
  modal().within(() => {
    campo('Usuario').then(control => { datos.usuarios.altaQA = { nombre_usuario: (control[0] ?? control).value }; });
    campo('Contraseña inicial').then(control => {
      const { value, readOnly } = control[0] ?? control;
      const cumplePolitica = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,72}$/.test(value);
      datos.usuarios.altaQA.contrasenia = value;
      cy.log(`Credencial inicial de solo lectura: ${readOnly}. Cumple la política: ${cumplePolitica}.`);
    });
    campo('Rol').then(control => { datos.usuarios.altaQA.idRol = Number((control[0] ?? control).value); });
    boton('Crear usuario').click();
  });
});
Then('la API acepta el alta desde el formulario', () => {
  cy.wait('@altaUsuarioQA', { log: false }).then(({ response }) => {
    expect(response?.statusCode, 'estado real de POST /api/usuarios').to.eq(201);
  });
});
Then('el usuario creado queda vinculado al empleado y al rol elegidos', () => {
  cy.task('qa:integridad', null, { log: false }).then(({ usuario }) => {
    const alta = datos.usuarios.altaQA;
    const filas = usuario.filter(fila => fila.nombre_usuario === alta.nombre_usuario);
    expect(filas, 'usuario persistido único').to.have.length(1);
    expect(filas[0].id_empleado).to.eq(datos.empleadoSinUsuario.id_empleado);
    expect(filas[0].id_rol).to.eq(alta.idRol);
  });
});
When('inicio sesión con la credencial ofrecida por el formulario', () => {
  cy.clearCookies();
  iniciar('altaQA');
});
Given('registro el objeto de {string} identificado por {string}', (tabla, descripcion) => {
  const campos = {
    imagenpropiedad: { nombre: 'descripcion_imagen', ruta: 'ruta_archivo', id: 'id_imagen' },
    documentopropiedad: { nombre: 'nombre_archivo_original', ruta: 'ruta_archivo_documento', id: 'id_documento' },
  };
  const campoObjeto = campos[tabla];
  expect(campoObjeto, 'tabla de adjuntos soportada').to.exist;
  cy.task('qa:integridad', null, { log: false }).then(registros => {
    const coincidencias = registros[tabla].filter(fila => fila[campoObjeto.nombre] === texto(descripcion));
    expect(coincidencias, 'adjunto único antes de borrar').to.have.length(1);
    const adjunto = coincidencias[0];
    const objeto = { bucket: adjunto.nombre_bucket, ruta: adjunto[campoObjeto.ruta] };
    objetoRegistrado = { objeto, tabla, campoId: campoObjeto.id, id: adjunto[campoObjeto.id] };
    cy.task('qa:objeto', objeto, { log: false }).should('eq', true);
  });
});
Then('el objeto registrado ya no existe en Storage', () => {
  expect(objetoRegistrado).to.exist;
  const { objeto, tabla, campoId, id } = objetoRegistrado;
  cy.task('qa:objeto', objeto, { log: false }).should('eq', false);
  cy.task('qa:integridad', null, { log: false }).then(registros => {
    expect(registros[tabla].some(fila => fila[campoId] === id), 'registro asociado eliminado').to.eq(false);
  });
});
When('descargo el documento QA {string}', nombre => {
  cy.intercept('GET', '**/api/propiedades/*/documentos/*/descarga', { log: false }).as('descargaDocumentoQA');
  cy.contains('article', texto(nombre)).within(() => boton('Descargar').click());
});
Then('el archivo responde mediante una URL temporal de Storage QA', () => {
  cy.wait('@descargaDocumentoQA', { log: false }).then(({ response }) => {
    expect(response?.statusCode).to.eq(200);
    const enlace = response.body?.datos?.url_descarga;
    expect(typeof enlace, 'la API devuelve una URL de descarga').to.eq('string');
    const url = new URL(enlace);
    expect(url.origin).to.eq(new URL(datos.supabaseUrl).origin);
    expect(url.pathname).to.match(/^\/storage\/v1\/object\/sign\/qa-documentos-propiedades\//);
    expect(url.searchParams.has('token'), 'firma temporal presente').to.eq(true);
    cy.request({ url: url.href, log: false, encoding: 'binary' }).then(archivo => {
      expect(archivo.status).to.eq(200);
      expect(archivo.body.startsWith('%PDF-1.4'), 'se descargó el PDF').to.eq(true);
    });
  });
});
Then('solo se puede pagar la cuota {int} de {int}', (habilitada, total) => {
  cy.contains('table', 'Fecha programada').find('tbody tr').should(filas => {
    expect(filas).to.have.length(total);
    Array.from(filas).forEach((fila, indice) => {
      const numero = indice + 1;
      expect(fila.cells[0].textContent.trim()).to.eq(`Cuota ${numero}`);
      const accion = fila.cells[6];
      if (numero === habilitada) expect(accion.querySelector('button')?.textContent.trim()).to.eq('Pagar');
      else expect(accion.textContent.trim()).to.eq('No habilitado');
    });
  });
});
When('adjunto un archivo {string}', tipo => {
  const archivos = {
    png: { contents: Cypress.Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==', 'base64'), fileName: 'fachada.png', mimeType: 'image/png' },
    gif: { contents: Cypress.Buffer.from('GIF89a'), fileName: 'rechazado.gif', mimeType: 'image/gif' },
    pdf: { contents: Cypress.Buffer.from('%PDF-1.4\n%%EOF\n'), fileName: 'titulo.pdf', mimeType: 'application/pdf' },
    exe: { contents: Cypress.Buffer.from('MZ'), fileName: 'rechazado.exe', mimeType: 'application/octet-stream' },
  };
  if (tipo === 'png mayor al límite' || tipo === 'pdf mayor al límite') {
    const esImagen = tipo.startsWith('png');
    const original = archivos[esImagen ? 'png' : 'pdf'];
    const contents = Cypress.Buffer.alloc(esImagen ? 300 * 1024 + 1 : 5 * 1024 * 1024 + 1);
    original.contents.copy(contents);
    archivos[tipo] = { ...original, contents };
  }
  expect(archivos[tipo], 'tipo de fixture').to.exist;
  // Input file oculto es un control nativo; selectFile sobre label mantiene la interacción UI.
  modal().find('input[type="file"]').selectFile(archivos[tipo], { force: true });
});
Then('el catálogo muestra solo las propiedades públicas QA', () => {
  const visibles = ['ventaCasa','alquilerDepto','anticreticoSinCoordenadas','sinTelefono','paraVisita','paraArchivos'];
  cy.get('h3').then(titulos => {
    const actuales = [...titulos].map(t => t.textContent.trim()).filter(t => t.includes(datos.marcador)).sort();
    expect(actuales).to.deep.equal(visibles.map(k => datos.propiedades[k].titulo_propiedad).sort());
  });
  for (const k of ['archivada','vendida','colocadorInactivo','paraContrato']) cy.contains(datos.propiedades[k].titulo_propiedad).should('not.exist');
});
Then('hay {int} marcadores de propiedades', cantidad => cy.get('.mapa-propiedades__pin').should('have.length', cantidad));
When('pulso el único marcador del mapa', () => cy.get('.mapa-propiedades__pin').should('have.length', 1).click());
Then('el enlace WhatsApp corresponde al asesor y a la propiedad', () => {
  cy.contains('a', exacto('WhatsApp')).should('have.attr', 'target', '_blank').invoke('attr', 'href').then(href => {
    const url = new URL(href);
    expect(url.hostname).to.eq('wa.me');
    expect(url.pathname).to.eq('/' + datos.usuarios.asesor.telefono.replace(/\D/g, ''));
    expect(url.searchParams.get('text')).to.contain(datos.propiedades.ventaCasa.codigo_publico_propiedad);
  });
});
Then('no existe enlace WhatsApp', () => cy.contains('a', exacto('WhatsApp')).should('not.exist'));
When('uso una pantalla de {int} por {int}', (ancho, alto) => cy.viewport(ancho, alto));
Then('la página no desborda horizontalmente', () => cy.document().should(doc => {
  expect(doc.documentElement.scrollWidth - doc.documentElement.clientWidth).to.be.at.most(1);
}));
Then('la tarjeta de alquiler muestra dólares y bolivianos', () => {
  cy.contains('article', datos.propiedades.alquilerDepto.titulo_propiedad).should('contain.text', '650').and('contain.text', 'Bs');
});
Then('el perfil no expone contraseña ni hash', () => {
  cy.get('body').invoke('text').should('not.contain', datos.contrasenia).and('not.match', /\$2[aby]\$\d{2}\$/);
});
When('cambio mi contraseña por una nueva segura', () => {
  datos.nuevaContrasenia = datos.contrasenia + 'Nueva2!';
  boton('Cambiar contraseña').click();
  campo('Contraseña actual').type(datos.usuarios.broker.contrasenia, { log: false });
  campo('Nueva contraseña').type(datos.nuevaContrasenia, { log: false });
  campo('Confirmar nueva contraseña').type(datos.nuevaContrasenia, { log: false });
  modal().find('button[type="submit"]').click();
  // Confirma la actualización sin abrir WhatsApp ni generar el reporte de credenciales.
  modal().should('contain.text', 'Enviar por WhatsApp');
});
When('inicio sesión con la nueva contraseña', () => {
  cy.clearCookies();
  datos.usuarios.broker.contrasenia = datos.nuevaContrasenia;
  iniciar('broker');
});
Then('el registro QA de {string} con {string} igual a {string} tiene {string} igual a {string}', (tabla, clave, id, campoRegistro, valor) => {
  cy.task('qa:integridad', null, { log: false }).then(registros => {
    const filas = registros[tabla].filter(f => String(f[clave]) === texto(id));
    expect(filas, 'registro persistido único').to.have.length(1);
    expect(String(filas[0][campoRegistro])).to.eq(texto(valor));
  });
});
Then('la propiedad QA {string} tiene código público de {string}', (clave, operacion) => {
  cy.task('qa:integridad', null, { log: false }).then(({ propiedad }) => {
    const original = datos.propiedades[clave];
    const actual = propiedad.find(p => p.id_propiedad === original.id_propiedad);
    expect(actual, 'propiedad persistida').to.exist;
    expect(actual.tipo_operacion_propiedad).to.eq(operacion);
    expect(actual.codigo_publico_propiedad).to.match(new RegExp(`^${operacion.toUpperCase()}-\\d+$`));
    expect(actual.codigo_publico_propiedad).not.to.eq(original.codigo_publico_propiedad);
  });
});
Then('el botón {string} es visible', nombre => boton(nombre).should('be.visible'));
Then('el calendario exige una fecha posterior a hoy en Bolivia', () => {
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
  campo('Fecha de la cita').should(control => expect((control[0] ?? control).min > hoy).to.eq(true));
});
When('selecciono el punto manual del mapa', () => {
  // QA no usa una clave externa. El flujo real ofrece cerrar este aviso y elegir otro mapa.
  modal().should('contain.text', 'Aviso de Google Maps').within(() => boton('Entendido').click());
  modal().within(() => {
    boton('OpenStreetMap').click();
    cy.get('[aria-label="Mapa de OpenStreetMap para seleccionar direccion"]').should('be.visible').click('center');
  });
  modal().should('contain.text', 'OpenStreetMap no disponible').within(() => boton('Entendido').click());
  modal().within(() => {
    campo('Latitud').should('not.have.value', '');
    campo('Longitud').should('not.have.value', '');
  });
});
When('asigno el empleado QA sin usuario', () => {
  const ci = datos.empleadoSinUsuario.ci_empleado;
  boton('Buscar empleado').click();
  modal().within(() => {
    campo('Buscar empleado').clear().type(ci);
    boton('Buscar').click();
    cy.contains('article', ci).within(() => boton('Asignar').click());
  });
});
When('preparo una cita anónima para dentro de cuatro días', () => {
  datos.fechaNueva = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date(Date.now()+4*86400000));
  boton('Nueva cita').click();
  modal().within(() => boton('Asignar asesor').click());
  modal().within(() => {
    campo('Buscar asesor').type(datos.usuarios.asesor.ci_empleado);
    boton('Buscar').click();
    cy.contains('article', datos.usuarios.asesor.ci_empleado).within(() => boton('Asignar').click());
  });
  modal().within(() => boton('Asignar propiedad').click());
  modal().within(() => {
    campo('Buscar propiedad').type(datos.propiedades.paraVisita.codigo_publico_propiedad);
    campo('Filtrar por').select('codigo');
    boton('Buscar').click();
    cy.contains('article', datos.propiedades.paraVisita.codigo_publico_propiedad).within(() => boton('Asignar').click());
  });
  modal().within(() => boton('Asignar cliente').click());
  modal().within(() => boton('Usar cliente anonimo').click());
  campo('Fecha de la cita').type(datos.fechaNueva);
  campo('Hora de inicio').should('be.enabled').find('option').then(opciones => {
    const disponible = [...opciones].find(o => o.value && !o.disabled);
    expect(disponible, 'horario realmente disponible').to.exist;
    campo('Hora de inicio').select(disponible.value);
  });
});
Then('la conversión pública de alquiler usa el tipo vigente', () => {
  cy.request('http://localhost:3101/api/publico/propiedades?busqueda=' + datos.marcador).then(respuesta => {
    expect(respuesta.status).to.eq(200);
    const valor = respuesta.body.datos?.tipo_cambio?.valor;
    expect(valor, 'tipo de cambio de la API').to.be.a('number').and.be.greaterThan(0);
    const esperado = (650*valor).toLocaleString('es-BO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    cy.contains('article', datos.propiedades.alquilerDepto.titulo_propiedad).should('contain.text', esperado);
  });
});
When('asigno al contrato la propiedad QA {string}', clave => {
  const codigo = datos.propiedades[clave].codigo_publico_propiedad;
  modal().within(() => boton('Asignar propiedad').click());
  modal().within(() => {
    campo('Buscar propiedad').type(codigo);
    boton('Buscar').click();
    cy.contains('article', codigo).within(() => boton('Asignar').click());
  });
});
When('asigno al contrato el cliente QA', () => {
  const ci = datos.clienteExistente.ci_cliente;
  modal().within(() => boton('Asignar cliente').click());
  modal().within(() => {
    campo('Buscar cliente').type(ci);
    boton('Buscar').click();
    cy.contains('article', ci).within(() => boton('Asignar').click());
  });
});
When('marco la imagen {string} como portada', descripcion => {
  cy.contains('article', descripcion).find('button[aria-label="Marcar como portada"]').click();
});
Then('solo la imagen {string} es portada de la propiedad QA {string}', (descripcion, clave) => {
  cy.task('qa:integridad', null, { log: false }).then(({ imagenpropiedad }) => {
    const id = datos.propiedades[clave].id_propiedad;
    const portadas = imagenpropiedad.filter(r => r.id_propiedad === id && r.es_portada_imagen);
    expect(portadas, 'portada persistida única').to.have.length(1);
    expect(portadas[0].descripcion_imagen).to.eq(descripcion);
  });
});
Then('veo la imagen {string}', descripcion => cy.get(`img[alt="${texto(descripcion)}"]`).filter(':visible').first().should('be.visible'));
Then('la galería está ampliada', () => cy.get('.galeria-propiedad__modal-imagen').should('be.visible'));
Then('el asesor QA sin foto muestra sus iniciales', () => {
  const nombre = datos.usuarios.asesor.nombre_completo;
  const iniciales = nombre.split(/\s+/).slice(0, 2).map(s => s[0].toUpperCase()).join('');
  cy.contains('article.persona-card', nombre).find('.foto-perfil-publica__iniciales').should('have.text', iniciales);
});
When('sigo el enlace del asesor QA en el equipo', () => {
  cy.contains('article.persona-card', datos.usuarios.asesor.nombre_completo).contains('a', exacto('Ver mas')).click();
});
Then('la tarjeta de la propiedad QA {string} muestra la portada', clave => {
  cy.contains('article.propiedad-card', datos.propiedades[clave].titulo_propiedad)
    .find('img.propiedad-card__imagen').should('have.attr', 'alt', 'Imagen 1 de VENTACASA');
});
Then('la tarjeta de la propiedad QA {string} muestra la alternativa sin foto', clave => {
  cy.contains('article.propiedad-card', datos.propiedades[clave].titulo_propiedad)
    .find('.propiedad-card__placeholder').should('contain.text', 'Alquiler');
});
Then('el contacto del broker abre un mensaje general de WhatsApp', () => {
  const broker = datos.usuarios.broker;
  cy.contains('article.persona-card--gerencia', broker.nombre_completo).contains('a', exacto('WhatsApp'))
    .should('have.attr', 'target', '_blank').invoke('attr', 'href').then(href => {
      const url = new URL(href);
      expect(url.hostname).to.eq('wa.me');
      expect(url.pathname).to.eq(`/${broker.telefono.replace(/\D/g, '')}`);
      expect(url.searchParams.get('text')).to.contain(`Hola ${broker.nombre_completo}`).and.to.contain('quiero recibir mas informacion');
    });
});
