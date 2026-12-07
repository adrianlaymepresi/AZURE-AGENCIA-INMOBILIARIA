'use strict';
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const historias = fs.readFileSync(path.resolve(raiz, '../WEBADMIN/HISTORIAS-USUARIO-SISTEMA-GENERAL.md'), 'utf8');
const nombres = ['inicio_sesion','persistencia_sesion','perfil','roles','empleados','usuarios','clientes','propietarios','direcciones','propiedades','detalle_propiedad','imagenes','documentos','contratos','pagos','programacion_visitas','estados_visitas','dashboard','tipo_cambio','busquedas_filtros','inicio_publico','equipo_visible','catalogo','filtros','mapa','detalle_publico','perfil_asesor','whatsapp','precios_tipo_cambio','responsive'];
const casos = new Map();
function agregar(hu, titulo, tipo, criterio, pasos) {
  if (!casos.has(hu)) casos.set(hu, []);
  casos.get(hu).push({ titulo, tipo, criterio, pasos: pasos.trim() });
}
const login = rol => `Given que inicio sesión como "${rol}"\n`;
const abrir = ruta => `When abro la ruta administrativa "${ruta}"\n`;
const publico = ruta => `Given que dispongo de datos QA aislados\nWhen abro la ruta pública "${ruta}"\n`;
const ver = t => `Then veo el texto "${t}"`;
agregar(1, 'Acceso administrativo de <rol>', 'positivo', 1,
`Given que dispongo de datos QA aislados
When intento iniciar sesión como "<rol>" con contraseña "correcta"
Then la ruta actual es "/dashboard"
And existe una cookie de acceso protegida`);
casos.get(1)[0].ejemplos = ['broker', 'secretaria', 'administrador'];
agregar(1, 'Contraseña incorrecta no crea sesión', 'negativo', 3, `Given que dispongo de datos QA aislados
When intento iniciar sesión como "secretaria" con contraseña "incorrecta"
Then veo el texto "Usuario o contrasenia incorrectos"
And no existe una cookie de acceso`);
agregar(1, 'Un asesor no accede a WEBADMIN', 'negativo', 2, `Given que dispongo de datos QA aislados
When intento iniciar sesión como "asesor" con contraseña "correcta"
Then veo el texto "Tu usuario no tiene acceso a la WEBADMIN"
And la ruta actual es "/login"`);
agregar(1, 'Ruta protegida sin sesión', 'negativo', 4, `Given que dispongo de datos QA aislados
When intento abrir la ruta protegida "/clientes" sin sesión
Then la ruta actual es "/login"
And el botón "Iniciar sesión" es visible
And no existe una cookie de acceso`);
agregar(2, 'Recargar conserva la sesión', 'positivo', 1, login('broker') + `When recargo la página
Then la ruta actual es "/dashboard"
And veo el texto "{usuarios.broker.nombre_usuario}"`);
agregar(2, 'La cookie de refresco recupera el acceso', 'alternativo', 2, login('secretaria') + `When elimino la cookie de acceso
And abro la ruta administrativa "/clientes"
Then la ruta actual es "/clientes"
And existe una cookie de acceso protegida`);
agregar(2, 'Cancelar el cierre conserva el acceso', 'alternativo', 4, login('broker') + `When pulso el botón "Cerrar sesión"
And pulso el botón del diálogo "Cancelar"
And recargo la página
Then la ruta actual es "/dashboard"`);
agregar(2, 'Confirmar el cierre impide volver al panel', 'positivo', 5, login('broker') + `When pulso el botón "Cerrar sesión"
And pulso el botón del diálogo "Continuar"
Then la ruta actual es "/login"
And no existe una cookie de acceso
When abro la ruta administrativa "/clientes"
Then la ruta actual es "/login"`);
agregar(3, 'La identidad propia no expone credenciales', 'positivo', 1, login('broker') + `Then veo el texto "{usuarios.broker.nombre_usuario}"
And el perfil no expone contraseña ni hash`);
agregar(3, 'Contraseña actual incorrecta conserva la cuenta', 'negativo', 3, login('broker') + `Given registro la persistencia QA actual
When pulso el botón "Cambiar contraseña"
And completo el campo "Contraseña actual" con "Erronea#2026"
And completo el campo "Nueva contraseña" con "NuevaPrueba#2027"
And completo el campo "Confirmar nueva contraseña" con "NuevaPrueba#2027"
And guardo el formulario activo
Then veo el texto "La contrasenia actual no es correcta"
And la persistencia QA no cambia`);
agregar(4, 'Nombre de rol repetido no altera registros', 'negativo', 2, login('administrador') + abrir('/roles') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo rol"
And completo el campo "Nombre del rol" con "SECRETARIA"
And pulso el botón del diálogo "Crear rol"
Then veo el texto "Ya existe un rol con ese nombre"
And la persistencia QA no cambia`);
for (const rol of ['broker','secretaria']) agregar(4, `${rol} no administra roles`, 'negativo', 4, login(rol) + abrir('/roles') + `Then veo el encabezado "No tienes acceso a este apartado"`);
agregar(4, 'Crear y desactivar un rol sintético', 'positivo', 1, login('administrador') + abrir('/roles') + `When pulso el botón "Nuevo rol"
And completo el campo "Nombre del rol" con "ROL {marcador}"
And pulso el botón del diálogo "Crear rol"
Then el diálogo se cierra
When busco "ROL {marcador}" por ""
And en la fila "ROL {marcador}" pulso "Desactivar"
Then la fila "ROL {marcador}" contiene "Activar"`);
agregar(5, 'Empleado con identificación duplicada', 'negativo', 2, login('broker') + abrir('/empleados') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo empleado"
And completo el campo "CI empleado" con "{usuarios.broker.ci_empleado}"
And completo el campo "Nombres" con "DUPLICADO {marcador}"
And completo el campo "Apellidos" con "PRUEBA"
And completo el campo "Correo" con "{marcador}@legacy-prime-qa.test"
And pulso el botón del diálogo "Crear empleado"
Then veo el texto "Ya existe un empleado con ese CI"
And la persistencia QA no cambia`);
agregar(5, 'Secretaría no accede a empleados', 'negativo', 1, login('secretaria') + abrir('/empleados') + `Then veo el encabezado "No tienes acceso a este apartado"`);
agregar(6, 'Secretaría consulta sin crear usuarios', 'negativo', 1, login('secretaria') + abrir('/usuarios') + `Then veo el encabezado "Usuarios"
And el botón "Nuevo usuario" no está disponible`);
agregar(6, 'Broker dispone del alta de usuario', 'positivo', 1, login('broker') + abrir('/usuarios') + `When pulso el botón "Nuevo usuario"
Then veo el texto "Buscar empleado"`);
for (const [hu, entidad] of [[7,'cliente'],[8,'propietario']]) {
  agregar(hu, `Crear y consultar ${entidad} sintético`, 'positivo', 1, login('secretaria') + abrir(`/${entidad}s`) + `When pulso el botón "Nuevo ${entidad}"
And completo el campo "CI ${entidad}" con "{ci}"
And completo el campo "Nombres" con "PERSONA {marcador}"
And completo el campo "Apellidos" con "PRUEBA"
And pulso el botón del diálogo "Crear ${entidad}"
Then el diálogo se cierra
When recargo la página
And busco "{ci}" por "CI"
Then hay una única fila con "PERSONA {marcador} PRUEBA"`);
  const ci = hu === 7 ? '{clienteExistente.ci_cliente}' : '{propiedades.ventaCasa.propietario.ci_propietario}';
  agregar(hu, `Duplicidad de CI de ${entidad}`, 'negativo', 2, login('secretaria') + abrir(`/${entidad}s`) + `Given registro la persistencia QA actual
When pulso el botón "Nuevo ${entidad}"
And completo el campo "CI ${entidad}" con "${ci}"
And completo el campo "Nombres" con "DUPLICADO {marcador}"
And completo el campo "Apellidos" con "PRUEBA"
And pulso el botón del diálogo "Crear ${entidad}"
Then veo el texto "Ya existe un ${entidad} con ese CI"
And la persistencia QA no cambia`);
}
agregar(9, 'Consultar dirección vinculada a una propiedad QA', 'positivo', 1, login('secretaria') + abrir('/direcciones') + `When busco "{propiedades.ventaCasa.direccion.calle_direccion}" por ""
Then veo el texto "{propiedades.ventaCasa.direccion.calle_direccion}"`);
agregar(9, 'Formulario permite registrar una dirección', 'alternativo', 4, login('secretaria') + abrir('/direcciones') + `When pulso el botón "Nueva direccion"
Then veo el texto "Crear direccion"`);
const buscarPropiedad = clave => abrir('/propiedades') + `When busco "{propiedades.${clave}.codigo_publico_propiedad}" por "Codigo publico"\n`;
agregar(10, 'Consultar información comercial de una propiedad', 'positivo', 1, login('broker') + buscarPropiedad('ventaCasa') + `When en la fila "{propiedades.ventaCasa.codigo_publico_propiedad}" pulso "Ver info"
Then veo el texto "{propiedades.ventaCasa.titulo_propiedad}"`);
agregar(10, 'Porcentajes que exceden el máximo no persisten', 'negativo', 5, login('broker') + buscarPropiedad('paraArchivos') + `Given registro la persistencia QA actual
When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
And completo el campo "Porcentaje captacion" con "20"
And completo el campo "Porcentaje colocacion" con "20"
And completo el campo "Porcentaje ganancia empresa" con "30"
And pulso el botón del diálogo "Guardar propiedad y seguir"
Then veo el texto "no puede superar el 49%"
And la persistencia QA no cambia`);
agregar(11, 'Guardar características de una propiedad', 'positivo', 1, login('broker') + buscarPropiedad('paraArchivos') + `When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
And pulso el botón del diálogo "Guardar propiedad y seguir"
And completo el campo "Numero de dormitorios" con "2"
And completo el campo "Numero de banos" con "1"
And completo el campo "Numero de ambientes" con "5"
And guardo el formulario activo
Then el diálogo se cierra`);
agregar(11, 'Dormitorios no pueden superar ambientes', 'negativo', 3, login('broker') + buscarPropiedad('alquilerDepto') + `When en la fila "{propiedades.alquilerDepto.codigo_publico_propiedad}" pulso "Editar"
And pulso el botón del diálogo "Guardar propiedad y seguir"
And completo el campo "Numero de dormitorios" con "6"
And completo el campo "Numero de ambientes" con "3"
And guardo el formulario activo
Then veo el texto "dormitorios"`);
agregar(12, 'Primera imagen queda como portada', 'positivo', 2, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes') + `When pulso el botón "Nueva imagen"
And adjunto un archivo "png"
And completo el campo "Descripcion de la imagen" con "FACHADA {marcador}"
And pulso el botón del diálogo "Subir imagen"
Then el diálogo se cierra
When recargo la página
Then veo el texto "Portada principal"
And veo el texto "FACHADA {marcador}"`);
agregar(12, 'GIF rechazado sin guardar imagen', 'negativo', 3, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes') + `Given registro la persistencia QA actual
When pulso el botón "Nueva imagen"
And adjunto un archivo "gif"
And pulso el botón del diálogo "Subir imagen"
Then veo el texto "JPG, PNG, WEBP o AVIF"
And la persistencia QA no cambia`);
agregar(13, 'Cargar documento PDF en una propiedad', 'positivo', 1, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos') + `When pulso el botón "Nuevo documento"
And adjunto un archivo "pdf"
And completo el campo "Nombre del documento" con "TITULO {marcador}"
And selecciono "titulo" en "Tipo de documento"
And pulso el botón del diálogo "Subir documento"
Then el diálogo se cierra
When recargo la página
Then veo el texto "TITULO {marcador}"`);
agregar(13, 'No permite documento sin archivo', 'negativo', 2, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo documento"
And completo el campo "Nombre del documento" con "TITULO {marcador}"
And pulso el botón del diálogo "Subir documento"
Then veo el texto "Nuevo documento"
And la persistencia QA no cambia`);
agregar(14, 'Consultar contrato operativo existente', 'positivo', 1, login('secretaria') + abrir('/pagos') + `When busco "{propiedades.paraContrato.codigo_publico_propiedad}" por ""
Then la fila "{propiedades.paraContrato.codigo_publico_propiedad}" contiene "Vigente"`);
agregar(14, 'Una propiedad contratada no se ofrece nuevamente', 'negativo', 2, login('secretaria') + abrir('/pagos') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo contrato"
And pulso el botón del diálogo "Asignar propiedad"
And completo el campo "Buscar propiedad" con "{propiedades.paraContrato.codigo_publico_propiedad}"
And pulso el botón del diálogo "Buscar"
Then veo el texto "No se encontraron propiedades disponibles"
And la persistencia QA no cambia`);
agregar(15, 'Consultar el cronograma de contado', 'positivo', 1, login('secretaria') + abrir('/pagos/{contratoVigente.id_contrato_operacion}') + `Then veo el encabezado "Pagos de {propiedades.paraContrato.codigo_publico_propiedad}"
And veo el texto "Pagar"`);
agregar(15, 'Pago de la cuota habilitada persiste', 'positivo', 2, login('secretaria') + abrir('/pagos/{contratoVigente.id_contrato_operacion}') + `When pulso el botón "Pagar"
And completo el campo "Observaciones del pago" con "PAGO {marcador}"
And pulso el botón del diálogo "Confirmar pago"
Then el diálogo se cierra
When recargo la página
Then la fila "PAGO {marcador}" contiene "Pagado"`);
agregar(16, 'No ofrece horarios sin las asignaciones necesarias', 'negativo', 1, login('secretaria') + abrir('/visitas') + `When pulso el botón "Nueva cita"
Then el campo "Hora de inicio" está deshabilitado`);
agregar(17, 'Visitas permite consultar estados operativos', 'positivo', 1, login('secretaria') + abrir('/visitas') + `Then veo el encabezado "Visitas"`);
agregar(18, 'El panel presenta las secciones operativas', 'positivo', 1, login('secretaria') + `Then veo el encabezado "Visitas programadas para hoy"
And veo el encabezado "Lo que aun queda por atender hoy"`);
agregar(19, 'Editar y recuperar el tipo de cambio', 'positivo', 3, login('broker') + abrir('/configuraciones') + `When pulso el botón "Editar"
And completo el campo "Valor actual" con "6.97"
And pulso el botón del diálogo "Guardar tipo de cambio"
Then el diálogo se cierra
When recargo la página
Then veo el texto "Valor actual: 6.97"`);
agregar(19, 'Tipo de cambio cero es rechazado', 'negativo', 4, login('broker') + abrir('/configuraciones') + `When pulso el botón "Editar"
And completo el campo "Valor actual" con "0"
And pulso el botón del diálogo "Guardar tipo de cambio"
Then veo el texto "El tipo de cambio debe ser un numero mayor a cero"`);
agregar(20, 'La búsqueda por código devuelve una única propiedad', 'positivo', 1, login('secretaria') + buscarPropiedad('ventaCasa') + `Then hay una única fila con "{propiedades.ventaCasa.codigo_publico_propiedad}"`);
agregar(20, 'Una búsqueda inexistente no devuelve propiedades QA', 'negativo', 1, login('secretaria') + abrir('/propiedades') + `When busco "INEXISTENTE{marcador}" por "Codigo publico"
Then no aparece el texto "{propiedades.ventaCasa.titulo_propiedad}"`);
agregar(21, 'Inicio presenta gerencia y asesores', 'positivo', 1, publico('/') + `Then veo el encabezado "Nuestro equipo"
And veo el encabezado "Asesores inmobiliarios"`);
agregar(21, 'Administrador no aparece en el equipo público', 'negativo', 3, publico('/') + `Then no aparece el texto "{usuarios.administrador.nombre_completo}"`);
agregar(22, 'Broker y asesor activos aparecen en el equipo', 'positivo', 1, publico('/') + `Then veo el texto "{usuarios.broker.nombre_completo}"
And veo el texto "{usuarios.asesor.nombre_completo}"`);
agregar(22, 'Asesor inactivo no aparece públicamente', 'negativo', 5, publico('/') + `Then no aparece el texto "{usuarios.asesorInactivo.nombre_completo}"`);
agregar(23, 'El catálogo respeta todas las exclusiones públicas', 'positivo', 1, publico('/propiedades?busqueda={marcador}') + `Then el catálogo muestra solo las propiedades públicas QA`);
agregar(23, 'Búsqueda sin coincidencias presenta estado vacío', 'negativo', 5, publico('/propiedades?busqueda=INEXISTENTE{marcador}') + `Then veo el encabezado "Sin resultados"`);
agregar(24, 'Filtros comerciales combinados conservan sus valores', 'positivo', 4, publico('/propiedades?busqueda={marcador}') + `When selecciono "venta" en "Operacion"
And completo el campo "Precio min." con "150000"
And completo el campo "Dormitorios" con "4"
And marco la casilla "Piscina"
And pulso el botón "Filtrar"
Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
And no aparece el texto "{propiedades.alquilerDepto.titulo_propiedad}"
And el campo "Operacion" conserva "venta"
And el campo "Precio min." conserva "150000"`);
agregar(24, 'Limpiar elimina los filtros previos', 'alternativo', 5, publico('/propiedades?busqueda={marcador}&departamento=COCHABAMBA') + `When pulso el enlace "Limpiar"
Then la ruta actual es "/propiedades"
And el campo "Buscar" conserva ""`);
agregar(25, 'Mapa excluye propiedades sin coordenadas', 'positivo', 2, publico('/propiedades/mapa?busqueda={marcador}') + `Then veo el encabezado "Mapa de propiedades"
And hay 5 marcadores de propiedades`);
agregar(25, 'Marcador filtrado navega a su propiedad', 'positivo', 4, publico('/propiedades/mapa?busqueda={marcador}&departamento=COCHABAMBA') + `Then hay 1 marcadores de propiedades
When pulso el único marcador del mapa
Then la ruta actual es "/propiedades/{propiedades.alquilerDepto.codigo_publico_propiedad}"
And veo el encabezado "{propiedades.alquilerDepto.titulo_propiedad}"`);
agregar(26, 'Detalle presenta descripción y características', 'positivo', 1, publico('/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}') + `Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
And veo el encabezado "Descripcion"
And veo el encabezado "Caracteristicas"`);
for (const clave of ['archivada','vendida']) agregar(26, `Propiedad ${clave} no es pública`, 'negativo', 6, publico(`/propiedades/{propiedades.${clave}.codigo_publico_propiedad}`) + `Then veo el encabezado "Contenido no disponible"`);
agregar(27, 'Perfil muestra al asesor y sus propiedades', 'positivo', 2, publico('/asesores/{usuarios.asesor.nombre_usuario}') + `Then veo el encabezado "{usuarios.asesor.nombre_completo}"
And veo el encabezado "Propiedades asignadas"
And veo el texto "{propiedades.ventaCasa.titulo_propiedad}"`);
for (const rol of ['asesorInactivo','administrador']) agregar(27, `Perfil de ${rol} no disponible`, 'negativo', 4, publico(`/asesores/{usuarios.${rol}.nombre_usuario}`) + `Then veo el encabezado "Contenido no disponible"`);
agregar(28, 'Enlace contextual sin enviar mensajes', 'positivo', 2, publico('/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}') + `Then el enlace WhatsApp corresponde al asesor y a la propiedad`);
agregar(28, 'Sin teléfono no ofrece WhatsApp', 'negativo', 4, publico('/propiedades/{propiedades.sinTelefono.codigo_publico_propiedad}') + `Then no existe enlace WhatsApp`);
agregar(29, 'El precio muestra ambas monedas', 'positivo', 1, publico('/propiedades?busqueda={marcador}&departamento=COCHABAMBA') + `Then la tarjeta de alquiler muestra dólares y bolivianos`);
agregar(29, 'El visitante no puede editar el tipo de cambio', 'negativo', 4, publico('/propiedades?busqueda={marcador}') + `Then el botón "Guardar tipo de cambio" no está disponible`);
agregar(30, 'El menú móvil se abre sin desborde', 'positivo', 3, `Given que dispongo de datos QA aislados
When uso una pantalla de 390 por 844
And abro la ruta pública "/propiedades"
And pulso el botón "Abrir menú"
Then veo el texto "Cerrar menú"
And la página no desborda horizontalmente`);
for (const [ancho, alto] of [[390,844],[768,1024],[1440,1000]]) agregar(30, `Catálogo adaptable a ${ancho} píxeles`, 'alternativo', 5, `Given que dispongo de datos QA aislados
When uso una pantalla de ${ancho} por ${alto}
And abro la ruta pública "/propiedades?busqueda={marcador}"
Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
And la página no desborda horizontalmente`);
agregar(5, 'Crear empleado y comprobar persistencia', 'positivo', 1, login('broker') + abrir('/empleados') + `When pulso el botón "Nuevo empleado"
And completo el campo "CI empleado" con "{ci}"
And completo el campo "Nombres" con "LUCIA {marcador}"
And completo el campo "Apellidos" con "ROJAS"
And completo el campo "Correo" con "{marcador}@legacy-prime-qa.test"
And pulso el botón del diálogo "Crear empleado"
Then el diálogo se cierra
When recargo la página
And busco "{ci}" por "CI"
Then hay una única fila con "LUCIA {marcador} ROJAS"`);
agregar(6, 'Crear usuario con la credencial inicial propuesta por el sistema', 'positivo', 1, login('broker') + abrir('/usuarios') + `When pulso el botón "Nuevo usuario"
And asigno el empleado QA sin usuario
And selecciono "SECRETARIO" en "Rol"
And presento el alta con la credencial ofrecida por el formulario
Then la API acepta el alta desde el formulario
And el usuario creado queda vinculado al empleado y al rol elegidos
When inicio sesión con la credencial ofrecida por el formulario
Then la ruta actual es "/dashboard"
And existe una cookie de acceso protegida`);
agregar(7, 'Archivar y reactivar conserva la identidad del cliente', 'positivo', 3, login('secretaria') + abrir('/clientes') + `When busco "{clienteExistente.ci_cliente}" por "CI"
And en la fila "CLIENTE {marcador}" pulso "Archivar"
And pulso el botón del diálogo "Archivar"
And selecciono "Archivados" en "Mostrar"
And pulso el botón "Buscar"
Then la fila "CLIENTE {marcador}" contiene "Archivado"
When en la fila "CLIENTE {marcador}" pulso "Reactivar"
And pulso el botón del diálogo "Reactivar"
And selecciono "Activos" en "Mostrar"
And pulso el botón "Buscar"
Then la fila "CLIENTE {marcador}" contiene "Activo"`);
for (const [hu,entidad,ci,fila,mensaje] of [
  [7,'cliente','{clienteExistente.ci_cliente}','CLIENTE {marcador}','No se puede eliminar el cliente porque tiene informacion vinculada'],
  [8,'propietario','{propiedades.ventaCasa.propietario.ci_propietario}','PROPIETARIO {marcador}','No se puede eliminar el propietario porque tiene propiedades vinculadas']
]) agregar(hu, `No elimina ${entidad} vinculado`, 'negativo', 4, login('secretaria') + abrir(`/${entidad}s`) + `When busco "${ci}" por "CI"
Given registro la persistencia QA actual
When en la fila "${fila}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then veo el texto "${mensaje}"
And la persistencia QA no cambia`);
agregar(8, 'Actualizar propietario y consultar el cambio', 'positivo', 1, login('secretaria') + abrir('/propietarios') + `When busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
And en la fila "PROPIETARIO {marcador}" pulso "Editar"
And completo el campo "Apellidos" con "EDITADO"
And pulso el botón del diálogo "Guardar propietario"
Then el diálogo se cierra
When recargo la página
And busco "{propiedades.ventaCasa.propietario.ci_propietario}" por "CI"
Then la fila "PROPIETARIO {marcador}" contiene "EDITADO"`);
agregar(9, 'Registrar dirección mediante selección manual sin proveedor externo', 'positivo', 4, login('secretaria') + abrir('/direcciones') + `When pulso el botón "Nueva direccion"
And selecciono el punto manual del mapa
And completo el campo "Zona" con "ZONA {marcador}"
And completo el campo "Calle o referencia" con "CALLE NUEVA {marcador}"
And pulso el botón del diálogo "Crear direccion"
Then el diálogo se cierra
When recargo la página
And busco "CALLE NUEVA {marcador}" por ""
Then veo el texto "CALLE NUEVA {marcador}"`);
agregar(15, 'Anular el pago del día devuelve la cuota a pendiente', 'alternativo', 4, login('secretaria') + abrir('/pagos/{contratoVigente.id_contrato_operacion}') + `When pulso el botón "Pagar"
And completo el campo "Observaciones del pago" con "PAGO {marcador}"
And pulso el botón del diálogo "Confirmar pago"
Then el diálogo se cierra
When en la fila "PAGO {marcador}" pulso "Anular"
And pulso el botón del diálogo "Anular pago"
And recargo la página
Then la fila "PAGO {marcador}" contiene "Anulado"
And el botón "Pagar" es visible`);
agregar(16, 'Registrar visita anónima en un horario disponible', 'positivo', 2, login('secretaria') + abrir('/visitas') + `When preparo una cita anónima para dentro de cuatro días
And pulso el botón del diálogo "Crear cita"
Then el diálogo se cierra
When busco "{fechaNueva}" por ""
Then hay una única fila con "{propiedades.paraVisita.codigo_publico_propiedad}"`);
// La semilla de cada escenario proporciona su propia visita; no depende de HU-16.
casos.set(17, []);
agregar(17, 'Confirmar visita pendiente antes de su inicio', 'positivo', 1, login('secretaria') + `Given que existe una visita futura pendiente QA
When abro la ruta administrativa "/visitas"
And busco "{visita.fecha}" por ""
And en la fila "{propiedades.paraVisita.codigo_publico_propiedad}" pulso "Confirmar"
And pulso el botón del diálogo "Confirmar cita"
Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Confirmada"
When recargo la página
And busco "{visita.fecha}" por ""
Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Confirmada"`);
agregar(17, 'Cancelar conserva la visita archivada', 'positivo', 2, login('secretaria') + `Given que existe una visita futura pendiente QA
When abro la ruta administrativa "/visitas"
And busco "{visita.fecha}" por ""
And en la fila "{propiedades.paraVisita.codigo_publico_propiedad}" pulso "Cancelar"
And pulso el botón del diálogo "Cancelar cita"
And selecciono "todos" en "Mostrar"
And pulso el botón "Buscar"
Then la fila "{propiedades.paraVisita.codigo_publico_propiedad}" contiene "Cancelada"`);
agregar(29, 'La referencia en bolivianos es el producto del precio por el cambio', 'positivo', 2, publico('/propiedades?busqueda={marcador}&departamento=COCHABAMBA') + `Then la conversión pública de alquiler usa el tipo vigente`);
// Sustituye comprobación superficial de formulario por validación nativa observable.
const sinArchivo = casos.get(13).find(c => c.tipo === 'negativo');
sinArchivo.pasos = sinArchivo.pasos.replace('Then veo el texto "Nuevo documento"', 'Then veo el texto "Debes seleccionar un documento antes de continuar"');
casos.get(30)[0].pasos = casos.get(30)[0].pasos.replace('Then veo el texto "Cerrar menú"', 'Then el botón "Cerrar menú" es visible');
const indice = [];
for (const [hu, ruta, ci, fila, criterio] of [
  [5,'/empleados','{usuarios.asesor.ci_empleado}','{usuarios.asesor.ci_empleado}',3],
  [8,'/propietarios','{propiedades.ventaCasa.propietario.ci_propietario}','{propiedades.ventaCasa.propietario.ci_propietario}',4],
]) agregar(hu, 'Archivar y reactivar mueve el registro entre filtros', 'alternativo', criterio,
  login(hu === 5 ? 'broker' : 'secretaria') + abrir(ruta) + `When busco "${ci}" por "CI"
And en la fila "${fila}" pulso "Archivar"
And pulso el botón del diálogo "Archivar"
Then el diálogo se cierra
When selecciono "Archivados" en "Mostrar"
And pulso el botón "Buscar"
Then la fila "${fila}" contiene "Archivado"
When en la fila "${fila}" pulso "Reactivar"
And pulso el botón del diálogo "Reactivar"
Then el diálogo se cierra
When selecciono "Activos" en "Mostrar"
And pulso el botón "Buscar"
Then la fila "${fila}" contiene "Activo"`);
agregar(16, 'El calendario bloquea una cita para el día en curso', 'negativo', 3, login('secretaria') + abrir('/visitas') + `When pulso el botón "Nueva cita"
Then el calendario exige una fecha posterior a hoy en Bolivia`);
agregar(28, 'Gerencia ofrece un enlace de contacto general', 'positivo', 3, publico('/') + `Then el contacto del broker abre un mensaje general de WhatsApp`);
agregar(9, 'Una dirección existente sin coordenadas se puede consultar', 'alternativo', 4, login('secretaria') + abrir('/direcciones') + `When busco "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}" por ""
Then veo el texto "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}"`);
casos.get(9).at(-1).etiqueta = '@direccion_sin_coordenadas';
agregar(18, 'Una visita de la fecha operativa aparece bajo su asesor', 'positivo', 1, `Given que existe una visita QA para hoy en Bolivia
And que inicio sesión como "secretaria"
Then veo el texto "{propiedades.paraVisita.codigo_publico_propiedad}"
And veo el texto "CLIENTE ANONIMO"`);
agregar(23, 'Cada tarjeta muestra portada o alternativa según la propiedad', 'positivo', 3, publico('/propiedades?busqueda={marcador}') + `Then la tarjeta de la propiedad QA "ventaCasa" muestra la portada
And la tarjeta de la propiedad QA "alquilerDepto" muestra la alternativa sin foto`);
casos.get(15)[1].pasos += `
And el registro QA de "contratooperacion" con "id_contrato_operacion" igual a "{contratoVigente.id_contrato_operacion}" tiene "estado_contrato" igual a "cerrado"`;
agregar(10, 'Cambiar la operación genera un código público nuevo', 'positivo', 4, login('broker') + buscarPropiedad('paraArchivos') + `When en la fila "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Editar"
And selecciono "alquiler" en "Tipo de operacion"
And pulso el botón del diálogo "Guardar propiedad y seguir"
And pulso el botón del diálogo "Cambiar y regenerar codigo"
Then el campo "Codigo publico actual" empieza por "ALQUILER-"
Then la propiedad QA "paraArchivos" tiene código público de "alquiler"`);
agregar(18, 'Sin citas en la fecha de La Paz se muestra el estado vacío', 'alternativo', 2, login('secretaria') + `Then veo el texto "No hay visitas registradas para hoy"`);
agregar(24, 'El filtro de texto identifica una propiedad por su código', 'positivo', 1, publico('/propiedades') + `When completo el campo "Buscar" con "{propiedades.ventaCasa.codigo_publico_propiedad}"
And pulso el botón "Filtrar"
Then veo el encabezado "{propiedades.ventaCasa.titulo_propiedad}"
And no aparece el texto "{propiedades.alquilerDepto.titulo_propiedad}"`);
agregar(21, 'El asesor sin foto se identifica con sus iniciales', 'alternativo', 4, publico('/') + `Then el asesor QA sin foto muestra sus iniciales`);
agregar(22, 'Abrir un perfil desde la tarjeta del equipo', 'positivo', 2, publico('/') + `When sigo el enlace del asesor QA en el equipo
Then la ruta actual es "/asesores/{usuarios.asesor.nombre_usuario}"
And veo el encabezado "{usuarios.asesor.nombre_completo}"`);
agregar(26, 'El detalle sin imágenes mantiene la dirección textual', 'alternativo', 3, publico('/propiedades/{propiedades.anticreticoSinCoordenadas.codigo_publico_propiedad}') + `Then veo el texto "Imagenes disponibles pronto"
And veo el texto "{propiedades.anticreticoSinCoordenadas.direccion.calle_direccion}"`);
agregar(12, 'Cambiar la portada deja una única imagen principal', 'alternativo', 2, login('broker') + abrir('/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes') + `When marco la imagen "Imagen 2 de VENTACASA" como portada
And pulso el botón del diálogo "Cambiar portada"
Then el diálogo se cierra
And solo la imagen "Imagen 2 de VENTACASA" es portada de la propiedad QA "ventaCasa"`);
agregar(13, 'Archivo ejecutable rechazado sin alterar los documentos', 'negativo', 2, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo documento"
And adjunto un archivo "exe"
And pulso el botón del diálogo "Subir documento"
Then veo el texto "Solo se permiten archivos PDF, DOC, DOCX, XLS o XLSX"
And la persistencia QA no cambia`);
agregar(14, 'Crear contrato de contado y pasar la propiedad a vendida', 'positivo', 1, login('secretaria') + abrir('/pagos') + `When pulso el botón "Nuevo contrato"
And asigno al contrato la propiedad QA "sinTelefono"
And asigno al contrato el cliente QA
And completo el campo "Precio de cierre" con "29500"
And pulso el botón del diálogo "Crear contrato"
Then el diálogo se cierra
When busco "{propiedades.sinTelefono.codigo_publico_propiedad}" por ""
Then la fila "{propiedades.sinTelefono.codigo_publico_propiedad}" contiene "Vigente"
And el registro QA de "propiedad" con "id_propiedad" igual a "{propiedades.sinTelefono.id_propiedad}" tiene "estado_propiedad" igual a "vendida"`);
agregar(25, 'Los filtros sin coordenadas tienen un estado vacío', 'alternativo', 5, publico('/propiedades/mapa?busqueda={propiedades.anticreticoSinCoordenadas.codigo_publico_propiedad}') + `Then veo el texto "No hay propiedades con coordenadas para esos filtros"`);
agregar(26, 'La galería permite ampliar la portada', 'positivo', 2, publico('/propiedades/{propiedades.ventaCasa.codigo_publico_propiedad}') + `Then veo la imagen "Imagen 1 de VENTACASA"
When pulso el botón "Ampliar"
Then la galería está ampliada`);
agregar(3, 'Cambiar contraseña permite autenticarse con la nueva credencial', 'positivo', 2, login('broker') + `When cambio mi contraseña por una nueva segura
And inicio sesión con la nueva contraseña
Then la ruta actual es "/dashboard"
And existe una cookie de acceso protegida`);
agregar(3, 'Cargar y quitar la fotografía de una cuenta sintética', 'positivo', 4, login('broker') + `When pulso el botón "Editar informacion"
And adjunto un archivo "png"
And pulso el botón del diálogo "Guardar foto"
Then el diálogo se cierra
When recargo la página
And pulso el botón "Editar informacion"
Then el botón "Reemplazar foto" es visible
When pulso el botón "Quitar foto"
And pulso el botón del diálogo "Quitar foto"
Then el diálogo se cierra
When pulso el botón "Editar informacion"
Then veo el texto "Todavia no tienes una foto registrada"`);
casos.get(11)[0].pasos += `
And el registro QA de "detallepropiedad" con "id_propiedad" igual a "{propiedades.paraArchivos.id_propiedad}" tiene "num_dormitorios" igual a "2"
And el registro QA de "detallepropiedad" con "id_propiedad" igual a "{propiedades.paraArchivos.id_propiedad}" tiene "num_ambientes" igual a "5"`;
// Ciclos CRUD sobre registros nuevos sin relaciones; los vinculados se prueban por separado.
for (const [hu,entidad] of [[7,'cliente'],[8,'propietario']]) {
  const caso = casos.get(hu)[0];
  caso.titulo = `Crear, consultar, actualizar y eliminar ${entidad} sin relaciones`;
  caso.pasos += `
When en la fila "PERSONA {marcador} PRUEBA" pulso "Editar"
And completo el campo "Apellidos" con "EDITADO"
And pulso el botón del diálogo "Guardar ${entidad}"
Then el diálogo se cierra
When recargo la página
And busco "{ci}" por "CI"
Then la fila "PERSONA {marcador}" contiene "EDITADO"
When en la fila "PERSONA {marcador}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then el diálogo se cierra
When recargo la página
And busco "{ci}" por "CI"
Then no aparece el texto "PERSONA {marcador}"`;
}
// Ajustar trazabilidad a la posición del criterio original, sin modificar historias.
casos.get(6).find(c=>c.titulo.startsWith('Crear usuario')).criterio = 1;
casos.get(7).find(c=>c.titulo.startsWith('No elimina')).criterio = 5;
casos.get(8).find(c=>c.titulo.startsWith('No elimina')).criterio = 3;
agregar(5, 'El correo de empleado debe ser único aunque el CI sea distinto', 'negativo', 2, login('broker') + abrir('/empleados') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo empleado"
And completo el campo "CI empleado" con "{ci}"
And completo el campo "Nombres" con "DUPLICADO {marcador}"
And completo el campo "Apellidos" con "PRUEBA"
And completo el campo "Correo" con "{usuarios.broker.correo}"
And pulso el botón del diálogo "Crear empleado"
Then veo el texto "Ya existe un empleado con ese correo"
And la persistencia QA no cambia`);
agregar(5, 'El sistema impide eliminar a un empleado con usuario asociado', 'negativo', 5, login('broker') + abrir('/empleados') + `When busco "{usuarios.asesor.ci_empleado}" por "CI"
Given registro la persistencia QA actual
When en la fila "{usuarios.asesor.ci_empleado}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then veo el texto "No se puede eliminar el empleado porque tiene usuarios vinculados"
And la persistencia QA no cambia`);
agregar(6, 'Una cuenta referenciada por propiedades no se puede eliminar', 'negativo', 4, login('broker') + abrir('/usuarios') + `When busco "{usuarios.asesor.ci_empleado}" por ""
Given registro la persistencia QA actual
When en la fila "{usuarios.asesor.nombre_usuario}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then veo el texto "No se puede eliminar el usuario porque tiene informacion vinculada"
And la persistencia QA no cambia`);
casos.get(6).at(-1).etiqueta = '@usuario_vinculado';
agregar(10, 'Crear una propiedad desde una base genera un código y conserva sus vínculos', 'positivo', 1, login('broker') + abrir('/propiedades') + `When pulso el botón "Nueva propiedad"
And pulso el botón del diálogo "Buscar propiedad base"
And completo el campo "Codigo base" con "{propiedades.paraArchivos.codigo_publico_propiedad}"
And pulso el botón del diálogo "Buscar base"
And en la tarjeta "{propiedades.paraArchivos.codigo_publico_propiedad}" pulso "Copiar datos"
And completo el campo "Titulo" con "Casa nueva {marcador}"
And pulso el botón del diálogo "Crear propiedad y seguir"
Then el campo "Codigo publico actual" empieza por "VENTA-"
When completo el campo "Numero de dormitorios" con "1"
And completo el campo "Numero de ambientes" con "2"
And pulso el botón del diálogo "Crear detalle y finalizar"
Then el diálogo se cierra
When busco "Casa nueva {marcador}" por "Titulo"
Then la fila "Casa nueva {marcador}" contiene "Disponible"
And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_propietario" igual a "{propiedades.paraArchivos.propietario.id_propietario}"
And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_direccion" igual a "{propiedades.paraArchivos.direccion.id_direccion}"
And el registro QA de "propiedad" con "titulo_propiedad" igual a "Casa nueva {marcador}" tiene "id_usuario_colocador" igual a "{usuarios.asesor.id_usuario}"`);
agregar(12, 'La galería rechaza una imagen que supera 300 KB', 'negativo', 3, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/imagenes') + `Given registro la persistencia QA actual
When pulso el botón "Nueva imagen"
And adjunto un archivo "png mayor al límite"
And pulso el botón del diálogo "Subir imagen"
Then veo el texto "La imagen supera el limite de 300 KB permitido"
And la persistencia QA no cambia`);
agregar(12, 'Reordenar imágenes secundarias conserva la portada', 'positivo', 4, login('broker') + abrir('/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes') + `When en la tarjeta "Imagen 3 de VENTACASA" pulso "Subir"
And pulso el botón del diálogo "Cambiar posicion"
Then el diálogo se cierra
And el registro QA de "imagenpropiedad" con "descripcion_imagen" igual a "Imagen 3 de VENTACASA" tiene "orden_imagen" igual a "1"
And solo la imagen "Imagen 1 de VENTACASA" es portada de la propiedad QA "ventaCasa"`);
agregar(12, 'Eliminar una imagen secundaria retira su objeto de Storage', 'positivo', 5, login('broker') + abrir('/propiedades/{propiedades.ventaCasa.id_propiedad}/imagenes') + `Given registro el objeto de "imagenpropiedad" identificado por "Imagen 3 de VENTACASA"
When en la tarjeta "Imagen 3 de VENTACASA" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then el diálogo se cierra
When recargo la página
Then veo el texto "Portada principal"
And no aparece el texto "Imagen 3 de VENTACASA"
And el objeto registrado ya no existe en Storage`);
agregar(13, 'El documento que supera 5 MB se rechaza sin crear registros', 'negativo', 2, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos') + `Given registro la persistencia QA actual
When pulso el botón "Nuevo documento"
And adjunto un archivo "pdf mayor al límite"
And pulso el botón del diálogo "Subir documento"
Then veo el texto "El documento supera el limite de 5 MB permitido"
And la persistencia QA no cambia`);
agregar(13, 'Editar, descargar y eliminar un documento de propiedad', 'positivo', 4, login('broker') + abrir('/propiedades/{propiedades.paraArchivos.id_propiedad}/documentos') + `When pulso el botón "Nuevo documento"
And adjunto un archivo "pdf"
And completo el campo "Nombre del documento" con "Titulo {marcador}"
And selecciono "titulo" en "Tipo de documento"
And pulso el botón del diálogo "Subir documento"
Then el diálogo se cierra
When en la tarjeta "Titulo {marcador}" pulso "Editar"
And completo el campo "Observaciones del documento" con "Texto actualizado"
And pulso el botón del diálogo "Guardar documento"
Then el diálogo se cierra
When recargo la página
Then veo el texto "Texto actualizado"
When descargo el documento QA "Titulo {marcador}"
Then el archivo responde mediante una URL temporal de Storage QA
Given registro el objeto de "documentopropiedad" identificado por "Titulo {marcador}"
When en la tarjeta "Titulo {marcador}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar"
Then el diálogo se cierra
When recargo la página
Then no aparece el texto "Titulo {marcador}"
And el objeto registrado ya no existe en Storage`);
agregar(14, 'Eliminar un contrato sin pagos devuelve la propiedad a disponible', 'positivo', 5, login('secretaria') + abrir('/pagos') + `When busco "{propiedades.paraContrato.codigo_publico_propiedad}" por ""
And en la fila "{propiedades.paraContrato.codigo_publico_propiedad}" pulso "Eliminar"
And pulso el botón del diálogo "Eliminar contrato"
Then el diálogo se cierra
And no aparece el texto "{propiedades.paraContrato.codigo_publico_propiedad}"
And el registro QA de "propiedad" con "id_propiedad" igual a "{propiedades.paraContrato.id_propiedad}" tiene "estado_propiedad" igual a "disponible"`);
agregar(15, 'El cronograma habilita solo la siguiente cuota pendiente', 'negativo', 3, login('secretaria') + abrir('/pagos/{contratoVigente.id_contrato_operacion}') + `Then solo se puede pagar la cuota 1 de 12`);
casos.get(15).at(-1).etiqueta = '@contrato_en_cuotas';
const rechazosEsperados = new Set(['HU03-02', 'HU04-01', 'HU05-01', 'HU05-05', 'HU07-02', 'HU08-02', 'HU11-02']);
const hallazgosConocidos = new Set(['HU06-03', 'HU09-04']);
function escribirSiCambio(archivo, contenido) {
  if (!fs.existsSync(archivo)) return fs.writeFileSync(archivo, contenido);
  const anterior = fs.readFileSync(archivo, 'utf8');
  if (anterior.replace(/\r\n/g, '\n') === contenido) return;
  fs.writeFileSync(archivo, anterior.includes('\r\n') ? contenido.replace(/\n/g, '\r\n') : contenido);
}
for (let hu = 1; hu <= 30; hu++) {
  const numero = String(hu).padStart(2,'0');
  const titulo = historias.match(new RegExp(`## HU-${numero}\\. ([^\\r\\n]+)`))[1];
  const archivo = `${numero}_${nombres[hu-1]}.feature`;
  let feature = `@HU${numero} @${hu <= 20 ? 'WEBADMIN' : 'WEBPUBLICA'}\nFeature: HU-${numero}. ${titulo}\n`;
  for (const [i, caso] of casos.get(hu).entries()) {
    const id = `HU${numero}-${String(i+1).padStart(2,'0')}`;
    if (hallazgosConocidos.has(id)) {
      caso.etiqueta = [caso.etiqueta, '@hallazgo_conocido'].filter(Boolean).join(' ');
      caso.hallazgoConocido = true;
    }
    if (rechazosEsperados.has(id)) {
      const envio = /And (?:pulso el botón del diálogo "Crear [^"]+"|guardo el formulario activo)\nThen veo el texto "[^"]+"(?:\nAnd la persistencia QA no cambia)?$/;
      if (!envio.test(caso.pasos)) throw new Error(`Falta el envío en ${id}`);
      caso.pasos = caso.pasos.replace('Given registro la persistencia QA actual\n', '').replace(envio,
        `And envío el formulario para verificar el rechazo esperado
Then la API rechaza la operación y la interfaz muestra el mensaje correspondiente
And puedo corregir y cerrar el formulario sin recargar
And el rechazo conserva todos los registros QA`);
    }
    feature += `\n  @${caso.tipo} @CA${caso.criterio} @${id}${caso.etiqueta ? ` ${caso.etiqueta}` : ''}\n  Scenario${caso.ejemplos ? ' Outline' : ''}: ${id} ${caso.titulo}\n${caso.pasos.split('\n').map(p => '    ' + p).join('\n')}\n`;
    if (caso.ejemplos) feature += `\n    Examples:\n      | rol |\n${caso.ejemplos.map(rol => `      | ${rol} |`).join('\n')}\n`;
    for (const rol of caso.ejemplos || ['']) indice.push({ hu: `HU-${numero}`, archivo, id, ...caso, titulo: caso.titulo.replace('<rol>',rol), ejemplo: rol });
  }
  escribirSiCambio(path.join(raiz, 'cypress/e2e/features', archivo), feature);
}
escribirSiCambio(path.join(raiz, 'cypress/fixtures/indice.json'), JSON.stringify(indice, null, 2));
console.log(`Generados 30 features y ${indice.length} escenarios`);
