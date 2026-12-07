------------------------------------------------------------------------------------------------------
------------------------------------------------------------------------------------------------------
WEB ADMINISTRATIVA 

# HISTORIAS DE USUARIO - WEBADMIN

## HU-01. Inicio de sesión administrativo y control de acceso

- EPICA: WEBADMIN
- MODULO: Autenticación
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-01, RF-03, RF-04, RF-05, RF-07, RNF-01, RNF-02, RNF-12, RNF-13

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO iniciar sesión con mis credenciales y acceder solo a las funciones permitidas según mi rol  
PARA trabajar en el panel administrativo de forma segura y controlada.

CRITERIOS DE ACEPTACION

- GIVEN un usuario interno activo con empleado activo y rol permitido para WEBADMIN  
  WHEN ingresa credenciales válidas  
  THEN el sistema permite el acceso al panel administrativo y muestra su identidad básica, rol y perfil disponible.

- GIVEN un usuario con rol ASESOR INMOBILIARIO  
  WHEN intenta iniciar sesión en WEBADMIN  
  THEN el sistema rechaza el acceso porque ese rol corresponde al módulo móvil.

- GIVEN un usuario inexistente, inactivo o con contraseña incorrecta  
  WHEN intenta iniciar sesión  
  THEN el sistema bloquea el acceso y muestra un mensaje controlado sin revelar datos sensibles.

- GIVEN un usuario autenticado intenta ingresar a una opción no permitida para su rol  
  WHEN solicita esa funcionalidad  
  THEN el sistema impide la acción y muestra una respuesta o vista de acceso no autorizado.

---

## HU-02. Persistencia, renovación y cierre de sesión administrativa

- EPICA: WEBADMIN
- MODULO: Autenticación
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-02, RNF-03, RNF-04, RNF-05, RNF-06, RNF-08, RNF-09

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO que mi sesión se mantenga activa mientras sea segura y que se cierre correctamente cuando lo solicite  
PARA evitar pérdidas innecesarias de acceso y proteger mi cuenta administrativa.

CRITERIOS DE ACEPTACION

- GIVEN un ADMINISTRADOR, BROKER o SECRETARIA inició sesión correctamente en WEBADMIN  
  WHEN cierra la pestaña o el navegador y vuelve dentro del tiempo permitido de sesión  
  THEN el sistema restaura la sesión sin pedir nuevamente sus credenciales.

- GIVEN el token de acceso expiró pero el token de refresco todavía está vigente  
  WHEN el usuario continúa usando el sistema  
  THEN el sistema renueva la sesión y permite continuar trabajando.

- GIVEN la sesión superó la duración máxima configurada por seguridad  
  WHEN el usuario intenta volver al sistema  
  THEN el sistema exige iniciar sesión nuevamente con credenciales.

- GIVEN un ADMINISTRADOR, BROKER o SECRETARIA presiona cerrar sesión desde el sidebar o desde el perfil  
  WHEN el sistema muestra la confirmación y el usuario cancela la acción  
  THEN el sistema conserva la sesión activa y mantiene al usuario en la vista actual.

- GIVEN un ADMINISTRADOR, BROKER o SECRETARIA presiona cerrar sesión desde el sidebar o desde el perfil  
  WHEN el sistema muestra la confirmación y el usuario acepta continuar  
  THEN el sistema limpia la sesión activa y redirige al inicio de sesión.

---

## HU-03. Gestión del perfil del usuario administrativo

- EPICA: WEBADMIN
- MODULO: Perfil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-03, RF-12, RF-14, RNF-18, RNF-19, RNF-21, RNF-30

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO consultar y actualizar la información disponible de mi perfil, contraseña y foto  
PARA mantener mis datos personales actualizados dentro del sistema.

CRITERIOS DE ACEPTACION

- GIVEN un usuario autenticado accede al panel administrativo  
  WHEN visualiza su perfil  
  THEN el sistema muestra su nombre, usuario, rol, CI, correo, teléfono y foto disponible sin exponer contraseña ni hash.

- GIVEN un usuario desea cambiar su contraseña  
  WHEN ingresa su contraseña actual y una nueva contraseña válida  
  THEN el sistema actualiza la contraseña y conserva únicamente su versión protegida.

- GIVEN un usuario ingresa una contraseña actual incorrecta o una nueva contraseña débil  
  WHEN intenta guardar el cambio  
  THEN el sistema rechaza la operación e informa el motivo de forma controlada.

- GIVEN un usuario carga, reemplaza o elimina su foto de perfil  
  WHEN el archivo cumple las reglas permitidas  
  THEN el sistema actualiza la foto asociada al perfil y mantiene la información del usuario consistente.

---

## HU-04. Administración de roles operativos

- EPICA: WEBADMIN
- MODULO: Roles
- PUNTOS DE HISTORIA: 3
- TIEMPO ESTIMADO: 12 horas
- DEPENDE DE: HU-01, RF-04, RF-06, RF-08, RNF-12, RNF-16

COMO ADMINISTRADOR  
QUIERO administrar los roles operativos disponibles  
PARA controlar la clasificación de usuarios internos según las responsabilidades del sistema.

CRITERIOS DE ACEPTACION

- GIVEN un usuario con rol ADMINISTRADOR  
  WHEN registra un nuevo rol con nombre válido y no repetido  
  THEN el sistema guarda el rol y lo deja disponible para la administración de usuarios.

- GIVEN existe un rol con el mismo nombre  
  WHEN el administrador intenta registrar o actualizar otro rol con ese nombre  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN un rol operativo ya no debe utilizarse  
  WHEN el administrador lo desactiva  
  THEN el sistema cambia su estado sin eliminar físicamente el registro.

- GIVEN un usuario sin permiso administrativo intenta gestionar roles  
  WHEN accede a esa funcionalidad  
  THEN el sistema bloquea la acción por autorización insuficiente.

---

## HU-05. Gestión de empleados

- EPICA: WEBADMIN
- MODULO: Empleados
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-09, RF-19, RF-48, RNF-19, RNF-21, RNF-24, RNF-25

COMO ADMINISTRADOR o BROKER  
QUIERO registrar y mantener la información de empleados  
PARA contar con datos internos correctos antes de asignar usuarios y responsabilidades.

CRITERIOS DE ACEPTACION

- GIVEN se ingresan datos válidos de un empleado nuevo  
  WHEN el usuario autorizado guarda el registro  
  THEN el sistema registra al empleado con su información personal y de contacto.

- GIVEN ya existe un empleado con la misma identificación o correo registrado  
  WHEN se intenta guardar otro empleado con esos datos  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN un empleado ya no debe estar disponible operativamente  
  WHEN el usuario autorizado lo archiva  
  THEN el sistema conserva su historial y lo excluye de los registros activos.

- GIVEN un empleado archivado debe volver a estar disponible  
  WHEN el usuario autorizado lo reactiva  
  THEN el sistema lo habilita nuevamente como registro activo.

- GIVEN un empleado tiene usuarios vinculados  
  WHEN se intenta eliminar físicamente  
  THEN el sistema impide la eliminación para proteger la trazabilidad de la información.

---

## HU-06. Gestión de usuarios internos

- EPICA: WEBADMIN
- MODULO: Usuarios
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-04, HU-05, RF-10, RF-11, RF-13, RF-19, RNF-12, RNF-16, RNF-18

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO crear y administrar usuarios internos asociados a empleados y roles según mis permisos  
PARA controlar quién puede usar el sistema y qué funciones puede ejecutar.

CRITERIOS DE ACEPTACION

- GIVEN existe un empleado registrado y un rol operativo válido  
  WHEN se crea un usuario interno para ese empleado  
  THEN el sistema genera las credenciales iniciales y vincula el usuario con el empleado y rol correspondiente.

- GIVEN se crea o actualiza un usuario  
  WHEN el sistema devuelve la información del usuario  
  THEN la respuesta no expone la contraseña ni su versión protegida.

- GIVEN ya existe un nombre de usuario igual  
  WHEN se intenta crear o actualizar otro usuario con ese mismo identificador  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN un usuario tiene referencias en clientes, propiedades, visitas o contratos  
  WHEN se intenta eliminar físicamente  
  THEN el sistema impide la eliminación para conservar la trazabilidad.

- GIVEN un usuario autorizado necesita restablecer la contraseña de otro usuario  
  WHEN cumple las reglas de permiso establecidas  
  THEN el sistema actualiza la credencial y mantiene protegida la contraseña almacenada.

---

## HU-07. Gestión de clientes

- EPICA: WEBADMIN
- MODULO: Clientes
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-15, RF-19, RF-40, RF-48, RNF-19, RNF-24, RNF-25

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO gestionar clientes de la inmobiliaria  
PARA registrar interesados, relacionarlos con contratos o visitas y mantener su información actualizada.

CRITERIOS DE ACEPTACION

- GIVEN se ingresan datos válidos de un cliente nuevo  
  WHEN el usuario autorizado guarda el registro  
  THEN el sistema registra al cliente y lo deja disponible para búsquedas, contratos o visitas.

- GIVEN ya existe un cliente con la misma identificación  
  WHEN se intenta registrar otro cliente con ese dato  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN un cliente ya no debe aparecer como activo  
  WHEN el usuario autorizado lo archiva  
  THEN el sistema conserva su historial y lo excluye de los listados activos.

- GIVEN un cliente archivado debe volver a utilizarse  
  WHEN el usuario autorizado lo reactiva  
  THEN el sistema lo habilita nuevamente como cliente activo.

- GIVEN un cliente tiene visitas o contratos asociados  
  WHEN se intenta eliminar físicamente  
  THEN el sistema impide la eliminación para no romper relaciones del negocio.

---

## HU-08. Gestión de propietarios

- EPICA: WEBADMIN
- MODULO: Propietarios
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-16, RF-19, RF-20, RF-48, RNF-19, RNF-24, RNF-25

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO gestionar propietarios de inmuebles  
PARA asociar correctamente las propiedades con sus dueños.

CRITERIOS DE ACEPTACION

- GIVEN se ingresan datos válidos de un propietario nuevo  
  WHEN el usuario autorizado guarda el registro  
  THEN el sistema registra al propietario y lo deja disponible para asociarlo a propiedades.

- GIVEN ya existe un propietario con la misma identificación  
  WHEN se intenta registrar otro propietario con ese dato  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN un propietario tiene propiedades vinculadas  
  WHEN se intenta eliminar físicamente  
  THEN el sistema impide la eliminación para proteger la relación con sus inmuebles.

- GIVEN un propietario ya no debe aparecer como activo  
  WHEN el usuario autorizado lo archiva  
  THEN el sistema conserva el registro y lo excluye de selecciones activas.

- GIVEN un propietario archivado debe volver a utilizarse  
  WHEN el usuario autorizado lo reactiva  
  THEN el sistema lo habilita nuevamente como registro activo.

---

## HU-09. Gestión de direcciones inmobiliarias

- EPICA: WEBADMIN
- MODULO: Direcciones
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-01, RF-17, RF-18, RF-19, RF-20, RNF-19, RNF-21, RNF-29

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO registrar direcciones con datos textuales y coordenadas  
PARA ubicar correctamente las propiedades dentro de la gestión inmobiliaria.

CRITERIOS DE ACEPTACION

- GIVEN se ingresan departamento, ciudad, zona, calle y coordenadas válidas  
  WHEN el usuario autorizado guarda la dirección  
  THEN el sistema registra la dirección y permite usarla como referencia para propiedades.

- GIVEN ya existe una dirección con el mismo contenido textual  
  WHEN se intenta registrar otra dirección equivalente  
  THEN el sistema bloquea la operación por duplicidad.

- GIVEN ya existe una dirección con las mismas coordenadas exactas  
  WHEN se intenta registrar otra dirección con esa ubicación  
  THEN el sistema bloquea la operación por duplicidad geográfica.

- GIVEN el servicio externo de ubicación no responde o no está disponible  
  WHEN el usuario trabaja con selección manual en el mapa  
  THEN el sistema permite continuar el registro usando las coordenadas ingresadas manualmente.

---

## HU-10. Registro y administración de propiedades

- EPICA: WEBADMIN
- MODULO: Propiedades
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-05, HU-08, HU-09, RF-20, RF-22, RF-23, RF-24, RF-25, RF-26, RF-48

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO registrar y administrar propiedades inmobiliarias  
PARA publicar y operar inmuebles con datos comerciales, propietario, dirección y asesores responsables.

CRITERIOS DE ACEPTACION

- GIVEN existen una dirección, un propietario y usuarios asesores disponibles  
  WHEN se registra una propiedad con datos comerciales válidos  
  THEN el sistema guarda la propiedad en estado disponible y la asocia con su dirección, propietario, captador y colocador.

- GIVEN se intenta asignar como captador o colocador a un usuario que no corresponde al rol de asesor  
  WHEN se guarda la propiedad  
  THEN el sistema bloquea la operación para mantener la regla de asignación.

- GIVEN se registra una propiedad con tipo de operación válido  
  WHEN el sistema completa el registro  
  THEN genera un código público conforme al tipo de operación.

- GIVEN una propiedad cambia su tipo de operación  
  WHEN se guarda la actualización  
  THEN el sistema actualiza el código público según la regla del negocio.

- GIVEN los porcentajes de ganancia no cumplen las reglas establecidas  
  WHEN se intenta guardar la propiedad  
  THEN el sistema rechaza la operación e informa la regla incumplida.

---

## HU-11. Gestión del detalle de propiedad

- EPICA: WEBADMIN
- MODULO: Detalle de propiedad
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-10, RF-21, RF-29, RNF-19, RNF-24

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO registrar y actualizar las características físicas y constructivas de una propiedad  
PARA describir correctamente el inmueble dentro del sistema.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad registrada  
  WHEN el usuario ingresa características habitacionales, constructivas y comerciales válidas  
  THEN el sistema guarda el detalle asociado a la propiedad.

- GIVEN el usuario ingresa cantidades negativas o valores físicos inválidos  
  WHEN intenta guardar el detalle  
  THEN el sistema rechaza la operación e informa el dato incorrecto.

- GIVEN el número de dormitorios supera la cantidad total de ambientes  
  WHEN se intenta guardar el detalle  
  THEN el sistema bloquea la operación por inconsistencia.

- GIVEN ya existe una ubicación interna equivalente para otra unidad cuando aplica  
  WHEN se intenta registrar un detalle duplicado  
  THEN el sistema rechaza la operación para evitar duplicidad interna.

---

## HU-12. Gestión de imágenes de propiedad

- EPICA: WEBADMIN
- MODULO: Imágenes de propiedad
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-10, RF-27, RF-29, RNF-29, RNF-30, RNF-31, RNF-32

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO gestionar la galería de imágenes de una propiedad  
PARA mostrar visualmente el inmueble con portada, orden y descripción.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad registrada  
  WHEN el usuario carga una imagen válida con descripción opcional  
  THEN el sistema guarda la imagen y la asocia a la propiedad.

- GIVEN se carga la primera imagen o se marca una imagen como portada  
  WHEN el sistema actualiza la galería  
  THEN mantiene una sola imagen como portada de la propiedad.

- GIVEN el usuario intenta cargar un archivo con tipo no permitido o peso mayor al límite  
  WHEN guarda la imagen  
  THEN el sistema rechaza la carga con un mensaje controlado.

- GIVEN el usuario cambia el orden de las imágenes  
  WHEN confirma el reordenamiento  
  THEN el sistema conserva la portada y actualiza el orden de las demás imágenes.

- GIVEN el usuario elimina una imagen  
  WHEN confirma la acción  
  THEN el sistema elimina el registro y el archivo asociado.

---

## HU-13. Gestión de documentos de propiedad

- EPICA: WEBADMIN
- MODULO: Documentos de propiedad
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-10, RF-28, RNF-29, RNF-30, RNF-31, RNF-32

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO gestionar documentos asociados a una propiedad  
PARA conservar archivos importantes del inmueble dentro del sistema.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad registrada  
  WHEN el usuario carga un documento válido con nombre, tipo y descripción  
  THEN el sistema guarda el documento y lo asocia a la propiedad.

- GIVEN el archivo supera el tamaño permitido o tiene un formato no admitido  
  WHEN el usuario intenta cargarlo  
  THEN el sistema rechaza la operación con un mensaje controlado.

- GIVEN un documento fue registrado correctamente  
  WHEN el usuario solicita su descarga  
  THEN el sistema genera un acceso temporal seguro al archivo.

- GIVEN el usuario actualiza un documento con nuevos datos o archivo válido  
  WHEN confirma los cambios  
  THEN el sistema actualiza la información asociada al documento.

- GIVEN el usuario elimina un documento  
  WHEN confirma la acción  
  THEN el sistema elimina el registro y el archivo asociado.

---

## HU-14. Registro y administración de contratos de operación

- EPICA: WEBADMIN
- MODULO: Contratos
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-07, HU-10, RF-31, RF-32, RF-33, RF-34, RF-38, RNF-24, RNF-48, RNF-51

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO registrar y administrar contratos de operación inmobiliaria  
PARA formalizar ventas, alquileres o anticréticos y actualizar el estado operativo de la propiedad.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad activa, disponible, sin contrato operativo bloqueante y con usuario colocador válido  
  WHEN se registra un contrato con cliente, modalidad, precio y fecha válidos  
  THEN el sistema crea el contrato y actualiza el estado de la propiedad según el tipo de operación.

- GIVEN una propiedad ya tiene un contrato operativo que impide una nueva operación  
  WHEN se intenta registrar otro contrato sobre la misma propiedad  
  THEN el sistema bloquea la operación.

- GIVEN el tipo de operación de la propiedad tiene una modalidad permitida específica  
  WHEN el usuario selecciona una modalidad incompatible  
  THEN el sistema rechaza el contrato por regla de negocio.

- GIVEN un contrato ya tiene al menos un pago registrado como pagado  
  WHEN se intenta cambiar su modalidad de pago  
  THEN el sistema impide el cambio para conservar la consistencia del cronograma.

- GIVEN un contrato no tiene pagos pagados  
  WHEN el usuario autorizado elimina el contrato  
  THEN el sistema restituye la propiedad a disponible cuando corresponde.

---

## HU-15. Gestión de pagos de contrato

- EPICA: WEBADMIN
- MODULO: Pagos
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-14, RF-35, RF-36, RF-37, RF-38, RNF-24, RNF-48, RNF-49, RNF-51

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO registrar, consultar y anular pagos vinculados a contratos  
PARA controlar el cumplimiento económico de cada operación inmobiliaria.

CRITERIOS DE ACEPTACION

- GIVEN existe un contrato vigente con cuotas pendientes  
  WHEN el usuario consulta sus pagos  
  THEN el sistema muestra el cronograma con cuotas, estados informativos y montos correspondientes.

- GIVEN existe una cuota pendiente habilitada  
  WHEN el usuario registra el pago correspondiente  
  THEN el sistema marca la cuota como pagada y actualiza el historial del contrato.

- GIVEN el usuario intenta pagar una cuota que no corresponde a la siguiente habilitada  
  WHEN registra el pago  
  THEN el sistema bloquea la operación para mantener el orden del cronograma.

- GIVEN el último pago registrado como pagado pertenece al día operativo actual de Bolivia  
  WHEN el usuario autorizado solicita anularlo  
  THEN el sistema anula ese pago y recalcula el estado del contrato.

- GIVEN todas las cuotas de un contrato quedan pagadas  
  WHEN el sistema actualiza el contrato  
  THEN el contrato se cierra y se registra la finalización correspondiente.

---

## HU-16. Programación de visitas administrativas

- EPICA: WEBADMIN
- MODULO: Visitas
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-07, HU-10, RF-40, RF-41, RF-42, RF-43, RF-44, RNF-24, RNF-48, RNF-49, RNF-51

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO programar visitas comerciales entre asesores, propiedades y clientes  
PARA coordinar la agenda inmobiliaria sin cruces ni asignaciones incorrectas.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad disponible vinculada al asesor correspondiente  
  WHEN el usuario programa una visita con fecha, horario, duración, lugar y datos válidos  
  THEN el sistema registra la visita y la asocia con el asesor, propiedad y cliente si corresponde.

- GIVEN el cliente aún no está registrado o no se desea asociarlo todavía  
  WHEN el usuario programa la visita como cliente anónimo  
  THEN el sistema permite registrar la visita sin cliente asociado.

- GIVEN la fecha y hora seleccionadas no cumplen la anticipación mínima de 24 horas  
  WHEN el usuario intenta guardar la visita  
  THEN el sistema bloquea la programación.

- GIVEN el asesor ya tiene una visita activa en el mismo rango horario  
  WHEN se intenta registrar otra visita para ese asesor  
  THEN el sistema bloquea la operación por cruce de agenda.

- GIVEN la propiedad ya tiene una visita activa en el mismo rango horario  
  WHEN se intenta registrar otra visita para esa propiedad  
  THEN el sistema bloquea la operación por cruce de disponibilidad.

---

## HU-17. Gestión de estados de visitas

- EPICA: WEBADMIN
- MODULO: Visitas
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-16, RF-45, RF-47, RNF-24, RNF-48, RNF-49, RNF-51

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO cambiar el estado operativo de las visitas según su momento y resultado  
PARA mantener la agenda actualizada y cerrar correctamente cada atención.

CRITERIOS DE ACEPTACION

- GIVEN una visita pendiente  
  WHEN el usuario autorizado confirma la cita antes de su inicio  
  THEN el sistema cambia la visita a confirmada.

- GIVEN una visita aún no inició  
  WHEN el usuario autorizado cancela la cita con motivo válido  
  THEN el sistema registra la cancelación y conserva la trazabilidad de la visita.

- GIVEN una visita ya alcanzó su hora programada  
  WHEN el usuario autorizado registra que fue realizada  
  THEN el sistema cierra la visita como realizada.

- GIVEN una visita ya alcanzó su hora programada y no asistió el cliente o el asesor  
  WHEN el usuario registra la inasistencia correspondiente  
  THEN el sistema actualiza el estado de la visita según el caso.

- GIVEN una visita fue cancelada o registrada con inasistencia  
  WHEN el usuario autorizado la reactiva  
  THEN el sistema devuelve la visita a estado pendiente cuando la regla operativa lo permite.

---

## HU-18. Dashboard administrativo de visitas

- EPICA: WEBADMIN
- MODULO: Dashboard
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-16, HU-17, RF-46, RF-47, RNF-33, RNF-35, RNF-48, RNF-49, RNF-50

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO visualizar el resumen operativo de visitas del día  
PARA controlar la agenda actual y detectar citas pendientes de cierre.

CRITERIOS DE ACEPTACION

- GIVEN existen visitas programadas para el día operativo actual  
  WHEN el usuario ingresa al dashboard  
  THEN el sistema muestra las visitas del día considerando la zona horaria de Bolivia.

- GIVEN no existen visitas programadas para el día operativo actual  
  WHEN el usuario consulta el dashboard  
  THEN el sistema muestra un estado vacío comprensible.

- GIVEN existen citas confirmadas de días anteriores que no fueron cerradas  
  WHEN el usuario revisa el dashboard  
  THEN el sistema las identifica como pendientes de tratamiento operativo.

- GIVEN el usuario autorizado decide tratar citas confirmadas vencidas  
  WHEN confirma la acción masiva permitida  
  THEN el sistema actualiza esas citas según la regla operativa definida.

---

## HU-19. Configuración del tipo de cambio

- EPICA: WEBADMIN
- MODULO: Configuraciones
- PUNTOS DE HISTORIA: 3
- TIEMPO ESTIMADO: 12 horas
- DEPENDE DE: HU-01, RF-39, RF-56, RNF-29, RNF-31, RNF-32

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO consultar y actualizar el tipo de cambio operativo  
PARA mostrar montos de referencia en bolivianos en los módulos que lo necesiten.

CRITERIOS DE ACEPTACION

- GIVEN existe una configuración vigente de tipo de cambio  
  WHEN el usuario consulta el módulo de configuración  
  THEN el sistema muestra el valor actual usado como referencia operativa.

- GIVEN no existe todavía el archivo de configuración  
  WHEN el sistema necesita consultar el tipo de cambio  
  THEN crea o recupera una configuración inicial válida.

- GIVEN el usuario ingresa un valor de tipo de cambio dentro del rango permitido  
  WHEN guarda la configuración  
  THEN el sistema actualiza el valor vigente.

- GIVEN el usuario ingresa un valor fuera del rango permitido  
  WHEN intenta guardar la configuración  
  THEN el sistema rechaza la operación con un mensaje controlado.

---

## HU-20. Búsqueda, filtrado, paginación y visualización administrativa

- EPICA: WEBADMIN
- MODULO: Funcionalidad transversal administrativa
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-29, RF-30, RF-48, RNF-21, RNF-23, RNF-33, RNF-34, RNF-38

COMO ADMINISTRADOR, BROKER o SECRETARIA  
QUIERO buscar, filtrar, paginar y revisar información detallada en los módulos administrativos  
PARA encontrar registros de forma ordenada y obtener información útil sin cargar datos innecesarios.

CRITERIOS DE ACEPTACION

- GIVEN existen varios registros en un módulo administrativo  
  WHEN el usuario realiza una búsqueda por un dato relevante  
  THEN el sistema muestra solo los registros relacionados con el criterio ingresado.

- GIVEN existen registros activos y archivados  
  WHEN el usuario aplica un filtro de estado  
  THEN el sistema muestra los resultados según la condición seleccionada.

- GIVEN la cantidad de registros supera el límite por página  
  WHEN el usuario navega entre páginas  
  THEN el sistema entrega resultados paginados sin cargar todos los registros a la vez.

- GIVEN el usuario abre la información completa de un registro  
  WHEN solicita ver detalle  
  THEN el sistema muestra la información relevante de forma ordenada.

- GIVEN el módulo permite copiar o exportar información  
  WHEN el usuario ejecuta esa acción  
  THEN el sistema entrega la información seleccionada en el formato disponible.

------------------------------------------------------------------------------------------------------
------------------------------------------------------------------------------------------------------
WEB PUBLICA

# HISTORIAS DE USUARIO - WEBPUBLICA

## HU-21. Visualización del inicio público de la inmobiliaria

- EPICA: WEBPUBLICA
- MODULO: Inicio público
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-49, RF-51, RF-56, RNF-15, RNF-33, RNF-39, RNF-40

COMO VISITANTE  
QUIERO ver la página inicial pública de la inmobiliaria  
PARA conocer el equipo visible, los asesores disponibles y la información general de la empresa sin iniciar sesión.

CRITERIOS DE ACEPTACION

- GIVEN existen usuarios activos con roles públicos permitidos  
  WHEN el visitante ingresa al inicio público  
  THEN el sistema muestra el equipo gerencial y los asesores inmobiliarios visibles.

- GIVEN no existen miembros visibles para una sección pública  
  WHEN el visitante ingresa al inicio  
  THEN el sistema muestra un estado vacío comprensible sin generar error.

- GIVEN existen usuarios internos con rol ADMINISTRADOR  
  WHEN el sistema carga el equipo público  
  THEN no muestra al administrador como parte del equipo visible.

- GIVEN un miembro visible no tiene foto de perfil  
  WHEN el visitante visualiza su tarjeta  
  THEN el sistema muestra una representación alternativa con iniciales.

---

## HU-22. Visualización del equipo visible y contacto público

- EPICA: WEBPUBLICA
- MODULO: Equipo visible
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-49, RF-50, RF-55, RNF-15, RNF-18, RNF-39, RNF-40

COMO VISITANTE  
QUIERO visualizar al equipo gerencial y a los asesores inmobiliarios disponibles  
PARA identificar a las personas de contacto de la inmobiliaria y acceder a su información pública.

CRITERIOS DE ACEPTACION

- GIVEN existen usuarios activos con rol BROKER o SECRETARIA  
  WHEN el visitante revisa la sección de equipo gerencial  
  THEN el sistema muestra sus datos públicos disponibles.

- GIVEN existen usuarios activos con rol ASESOR INMOBILIARIO  
  WHEN el visitante revisa la sección de asesores  
  THEN el sistema muestra sus tarjetas públicas y permite acceder a su perfil.

- GIVEN un miembro visible tiene teléfono registrado  
  WHEN el visitante revisa su tarjeta  
  THEN el sistema permite iniciar contacto por WhatsApp.

- GIVEN un miembro visible no tiene teléfono registrado  
  WHEN el visitante revisa su tarjeta  
  THEN el sistema oculta la acción de WhatsApp para evitar un enlace inválido.

- GIVEN un usuario está inactivo o eliminado lógicamente  
  WHEN el sistema construye el equipo público  
  THEN ese usuario no aparece en la vista pública.

---

## HU-23. Consulta del catálogo público de propiedades

- EPICA: WEBPUBLICA
- MODULO: Catálogo público
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: RF-51, RF-52, RF-54, RF-56, RNF-15, RNF-33, RNF-34, RNF-35, RNF-38

COMO VISITANTE  
QUIERO consultar el catálogo público de propiedades disponibles  
PARA revisar inmuebles ofertados por la inmobiliaria sin necesidad de iniciar sesión.

CRITERIOS DE ACEPTACION

- GIVEN existen propiedades activas, disponibles y con asesor colocador válido  
  WHEN el visitante ingresa al catálogo público  
  THEN el sistema muestra las propiedades disponibles con su información comercial principal.

- GIVEN una propiedad está vendida, alquilada, anticretada, archivada o sin asesor colocador válido  
  WHEN el visitante consulta el catálogo  
  THEN el sistema no muestra esa propiedad públicamente.

- GIVEN una propiedad tiene imagen de portada  
  WHEN el visitante visualiza su tarjeta  
  THEN el sistema muestra la portada correspondiente.

- GIVEN una propiedad no tiene imagen disponible  
  WHEN el visitante visualiza su tarjeta  
  THEN el sistema muestra una imagen o estado alternativo sin romper la presentación.

- GIVEN no existen propiedades que cumplan los criterios públicos  
  WHEN el visitante consulta el catálogo  
  THEN el sistema muestra un estado vacío comprensible.

---

## HU-24. Filtrado de propiedades públicas

- EPICA: WEBPUBLICA
- MODULO: Filtros del catálogo
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-23, RF-52, RF-51, RNF-19, RNF-21, RNF-33, RNF-34, RNF-35

COMO VISITANTE  
QUIERO filtrar el catálogo público por criterios comerciales y de ubicación  
PARA encontrar propiedades que se ajusten a mis necesidades.

CRITERIOS DE ACEPTACION

- GIVEN el visitante ingresa un texto de búsqueda válido  
  WHEN aplica el filtro  
  THEN el sistema muestra propiedades relacionadas con título, código o ubicación coincidente.

- GIVEN el visitante selecciona un tipo de operación  
  WHEN aplica el filtro  
  THEN el sistema muestra solo propiedades disponibles de ese tipo de operación.

- GIVEN el visitante define ubicación, precio, superficie o características específicas  
  WHEN aplica los filtros  
  THEN el sistema devuelve solo propiedades que cumplen esas condiciones.

- GIVEN el visitante combina varios filtros  
  WHEN consulta el catálogo  
  THEN el sistema aplica todos los criterios de forma conjunta.

- GIVEN el visitante limpia los filtros  
  WHEN vuelve a consultar el catálogo  
  THEN el sistema muestra nuevamente las propiedades públicas disponibles sin restricciones adicionales.

---

## HU-25. Visualización del mapa público de propiedades

- EPICA: WEBPUBLICA
- MODULO: Mapa público
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-23, HU-24, RF-53, RF-54, RNF-33, RNF-34, RNF-35, RNF-39, RNF-40

COMO VISITANTE  
QUIERO visualizar propiedades disponibles en un mapa público  
PARA ubicar geográficamente los inmuebles ofertados por la inmobiliaria.

CRITERIOS DE ACEPTACION

- GIVEN existen propiedades disponibles con coordenadas registradas  
  WHEN el visitante abre el mapa público  
  THEN el sistema muestra marcadores correspondientes a esas propiedades.

- GIVEN una propiedad disponible no tiene coordenadas registradas  
  WHEN el visitante consulta el mapa público  
  THEN el sistema no la muestra como marcador.

- GIVEN el visitante aplica filtros desde el mapa  
  WHEN el sistema actualiza los resultados  
  THEN el mapa muestra solo propiedades que cumplen los filtros y tienen coordenadas.

- GIVEN el visitante selecciona un marcador  
  WHEN revisa la información mostrada  
  THEN el sistema presenta datos públicos básicos de la propiedad y permite ir a su detalle.

- GIVEN no existen propiedades con coordenadas para los filtros aplicados  
  WHEN el visitante consulta el mapa  
  THEN el sistema muestra un estado vacío comprensible.

---

## HU-26. Consulta del detalle público de una propiedad

- EPICA: WEBPUBLICA
- MODULO: Detalle público de propiedad
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-23, RF-54, RF-55, RF-56, RNF-15, RNF-18, RNF-21, RNF-35

COMO VISITANTE  
QUIERO abrir el detalle público de una propiedad disponible  
PARA revisar su galería, datos comerciales, características, ubicación y asesor responsable.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad activa, disponible y pública  
  WHEN el visitante abre su detalle  
  THEN el sistema muestra la información pública completa de la propiedad.

- GIVEN la propiedad tiene imágenes registradas  
  WHEN el visitante revisa la galería  
  THEN el sistema muestra las imágenes ordenadas y permite ampliarlas visualmente.

- GIVEN la propiedad no tiene imágenes públicas  
  WHEN el visitante abre el detalle  
  THEN el sistema muestra un estado alternativo para la galería sin generar error.

- GIVEN la propiedad tiene coordenadas registradas  
  WHEN el visitante revisa su ubicación  
  THEN el sistema muestra el mapa de ubicación correspondiente.

- GIVEN la propiedad no tiene coordenadas registradas  
  WHEN el visitante revisa su ubicación  
  THEN el sistema muestra la dirección textual disponible.

- GIVEN la propiedad no existe o dejó de estar disponible públicamente  
  WHEN el visitante intenta abrir su detalle  
  THEN el sistema muestra una página de contenido no disponible.

---

## HU-27. Visualización del perfil público de asesor

- EPICA: WEBPUBLICA
- MODULO: Perfil público de asesor
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-50, RF-51, RF-55, RF-56, RNF-15, RNF-18, RNF-35

COMO VISITANTE  
QUIERO abrir el perfil público de un asesor inmobiliario  
PARA conocer su información de contacto y las propiedades disponibles que tiene asignadas.

CRITERIOS DE ACEPTACION

- GIVEN existe un usuario activo con rol ASESOR INMOBILIARIO  
  WHEN el visitante abre su perfil público  
  THEN el sistema muestra sus datos públicos disponibles.

- GIVEN el asesor tiene propiedades disponibles asociadas como colocador  
  WHEN el visitante revisa su perfil  
  THEN el sistema muestra las propiedades públicas correspondientes.

- GIVEN el asesor no tiene propiedades visibles  
  WHEN el visitante revisa su perfil  
  THEN el sistema muestra su información y un estado vacío para propiedades.

- GIVEN el usuario solicitado no existe, está inactivo o no corresponde al rol de asesor  
  WHEN el visitante intenta abrir el perfil  
  THEN el sistema muestra una página de contenido no disponible.

- GIVEN el asesor tiene teléfono disponible  
  WHEN el visitante revisa su perfil  
  THEN el sistema permite iniciar contacto por WhatsApp.

---

## HU-28. Contacto público por WhatsApp

- EPICA: WEBPUBLICA
- MODULO: Contacto por WhatsApp
- PUNTOS DE HISTORIA: 3
- TIEMPO ESTIMADO: 12 horas
- DEPENDE DE: RF-55, RF-50, RF-54, RNF-15, RNF-39, RNF-40

COMO VISITANTE  
QUIERO contactar por WhatsApp a un asesor o miembro visible de la inmobiliaria  
PARA solicitar información de una propiedad o realizar una consulta directa.

CRITERIOS DE ACEPTACION

- GIVEN un miembro visible del equipo tiene teléfono registrado  
  WHEN el visitante presiona la opción de WhatsApp  
  THEN el sistema abre un enlace externo de contacto con el número correspondiente.

- GIVEN el visitante contacta desde el detalle de una propiedad  
  WHEN abre WhatsApp  
  THEN el sistema prepara un mensaje relacionado con la propiedad consultada.

- GIVEN el visitante contacta desde una tarjeta de equipo o perfil de asesor  
  WHEN abre WhatsApp  
  THEN el sistema prepara un mensaje general de consulta.

- GIVEN un miembro visible no tiene teléfono registrado  
  WHEN el visitante revisa sus opciones de contacto  
  THEN el sistema no muestra la opción de WhatsApp para ese miembro.

---

## HU-29. Visualización de montos de referencia con tipo de cambio

- EPICA: WEBPUBLICA
- MODULO: Tipo de cambio público
- PUNTOS DE HISTORIA: 3
- TIEMPO ESTIMADO: 12 horas
- DEPENDE DE: RF-56, RF-39, RNF-29, RNF-31, RNF-32

COMO VISITANTE  
QUIERO ver los precios de las propiedades en dólares y su referencia en bolivianos  
PARA comprender mejor los montos publicados según el tipo de cambio vigente.

CRITERIOS DE ACEPTACION

- GIVEN una propiedad tiene precio publicado en dólares  
  WHEN el visitante visualiza la propiedad en catálogo, mapa o detalle  
  THEN el sistema muestra el monto principal en dólares y una referencia en bolivianos.

- GIVEN existe una configuración vigente de tipo de cambio  
  WHEN el sistema prepara la información pública de propiedades  
  THEN utiliza ese valor para calcular la referencia en bolivianos.

- GIVEN no existe todavía una configuración de tipo de cambio  
  WHEN el sistema necesita mostrar montos de referencia  
  THEN utiliza una configuración inicial válida sin impedir la visualización pública.

- GIVEN el visitante navega por WEBPUBLICA  
  WHEN visualiza montos de referencia  
  THEN no puede modificar el tipo de cambio desde el sitio público.

---

## HU-30. Experiencia responsive del sitio público

- EPICA: WEBPUBLICA
- MODULO: Responsive público
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RNF-39, RNF-40, RNF-46

COMO VISITANTE  
QUIERO navegar el sitio público desde computadora, tablet o teléfono móvil  
PARA consultar propiedades, mapa, detalle y asesores con una presentación clara en cualquier tamaño de pantalla.

CRITERIOS DE ACEPTACION

- GIVEN el visitante ingresa desde una computadora o laptop  
  WHEN navega por inicio, catálogo, mapa, detalle o perfil de asesor  
  THEN el sistema muestra una distribución amplia y ordenada de la información.

- GIVEN el visitante ingresa desde una pantalla pequeña  
  WHEN navega por el sitio público  
  THEN el sistema reorganiza menús, filtros, tarjetas, imágenes y secciones en una distribución legible.

- GIVEN el visitante abre el menú público desde un dispositivo móvil  
  WHEN utiliza la navegación responsive  
  THEN el sistema permite acceder a las secciones principales del sitio.

- GIVEN el visitante consulta el mapa desde una pantalla reducida  
  WHEN visualiza filtros y resultados  
  THEN el sistema evita una distribución fija que dificulte el uso y presenta el contenido en una sola columna.

- GIVEN el visitante visualiza tarjetas de propiedades o asesores en distintos tamaños de pantalla  
  WHEN cambia el ancho disponible  
  THEN el sistema conserva la información principal sin perder legibilidad.

------------------------------------------------------------------------------------------------------
------------------------------------------------------------------------------------------------------
MOVIL

# HISTORIAS DE USUARIO - MOVIL

## HU-31. Inicio de sesión móvil del asesor

- EPICA: MOVIL
- MODULO: Autenticación móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RF-01, RF-03, RF-04, RF-05, RF-57, RNF-01, RNF-02, RNF-12, RNF-14

COMO ASESOR INMOBILIARIO  
QUIERO iniciar sesión en la aplicación móvil con mis credenciales  
PARA acceder a mis visitas, propiedades y funciones de campo.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO activo con empleado activo y rol permitido para MOVIL  
  WHEN ingresa credenciales válidas  
  THEN el sistema permite el acceso a la aplicación móvil y muestra su información básica de sesión.

- GIVEN un usuario con rol ADMINISTRADOR, BROKER o SECRETARIA  
  WHEN intenta iniciar sesión en MOVIL  
  THEN el sistema rechaza el acceso porque esos roles corresponden al sistema web administrativo.

- GIVEN un usuario inexistente, inactivo o con contraseña incorrecta  
  WHEN intenta iniciar sesión en MOVIL  
  THEN el sistema bloquea el acceso y muestra un mensaje controlado sin revelar datos sensibles.

- GIVEN el asesor inicia sesión correctamente  
  WHEN la aplicación guarda la sesión  
  THEN el sistema conserva la información necesaria para consumir funciones protegidas sin exponer la contraseña.

---

## HU-32. Persistencia, renovación y cierre de sesión móvil

- EPICA: MOVIL
- MODULO: Autenticación móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, RF-57, RNF-02, RNF-07, RNF-08, RNF-10, RNF-14

COMO ASESOR INMOBILIARIO  
QUIERO que mi sesión móvil se mantenga activa mientras sea segura y se cierre cuando lo solicite  
PARA continuar mi trabajo de campo sin iniciar sesión repetidamente y proteger mi cuenta.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO inició sesión correctamente en MOVIL  
  WHEN cierra y vuelve a abrir la aplicación dentro del tiempo permitido  
  THEN el sistema restaura la sesión sin pedir nuevamente sus credenciales.

- GIVEN el token de acceso expiró pero el token de refresco todavía está vigente  
  WHEN el asesor continúa usando una función protegida  
  THEN el sistema renueva la sesión y permite continuar trabajando.

- GIVEN el token de refresco expiró o ya no es válido  
  WHEN el asesor intenta continuar usando la aplicación  
  THEN el sistema limpia la sesión local y exige iniciar sesión nuevamente.

- GIVEN el asesor decide cerrar sesión desde la aplicación móvil  
  WHEN confirma la salida  
  THEN el sistema limpia la sesión guardada localmente y vuelve al inicio de sesión.

---

## HU-33. Consulta del perfil móvil del asesor

- EPICA: MOVIL
- MODULO: Perfil móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, RF-03, RF-57, RNF-14, RNF-18, RNF-21

COMO ASESOR INMOBILIARIO  
QUIERO consultar mi perfil desde la aplicación móvil  
PARA revisar mis datos personales y de contacto registrados en el sistema.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO autenticado accede a su perfil  
  WHEN la aplicación carga sus datos  
  THEN el sistema muestra su nombre, usuario, CI, rol, correo, teléfono y foto disponible.

- GIVEN el asesor consulta su perfil móvil  
  WHEN el sistema devuelve la información  
  THEN no se muestra contraseña, hash ni datos sensibles de autenticación.

- GIVEN la sesión móvil no es válida o expiró  
  WHEN el asesor intenta consultar su perfil  
  THEN el sistema bloquea el acceso y solicita iniciar sesión nuevamente.

- GIVEN un usuario autenticado no tiene rol ASESOR INMOBILIARIO  
  WHEN intenta consultar el perfil móvil  
  THEN el sistema rechaza la operación por rol no permitido.

---

## HU-34. Cambio de contraseña desde móvil

- EPICA: MOVIL
- MODULO: Perfil móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, HU-33, RF-71, RNF-19, RNF-21, RNF-24

COMO ASESOR INMOBILIARIO  
QUIERO cambiar mi contraseña desde la aplicación móvil  
PARA mantener segura mi cuenta de acceso.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO autenticado ingresa su contraseña actual y una nueva contraseña válida  
  WHEN confirma el cambio  
  THEN el sistema actualiza la contraseña y conserva únicamente su versión protegida.

- GIVEN el asesor ingresa una contraseña actual incorrecta  
  WHEN intenta guardar el cambio  
  THEN el sistema rechaza la operación e informa el motivo de forma controlada.

- GIVEN la nueva contraseña no cumple las reglas de seguridad  
  WHEN el asesor intenta guardarla  
  THEN el sistema bloquea el cambio y muestra una validación comprensible.

- GIVEN la confirmación de la nueva contraseña no coincide  
  WHEN el asesor intenta continuar  
  THEN el sistema impide guardar el cambio.

---

## HU-35. Actualización de foto de perfil desde móvil

- EPICA: MOVIL
- MODULO: Perfil móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, HU-33, RF-70, RNF-30, RNF-31, RNF-32, RNF-43, RNF-44

COMO ASESOR INMOBILIARIO  
QUIERO actualizar mi foto de perfil desde la aplicación móvil  
PARA mantener actualizada mi identificación visual dentro del sistema.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO selecciona una imagen válida desde cámara o galería  
  WHEN confirma la actualización  
  THEN el sistema guarda la nueva foto y la asocia con su perfil.

- GIVEN el asesor ya tenía una foto anterior  
  WHEN actualiza una nueva foto correctamente  
  THEN el sistema reemplaza la foto anterior y mantiene actualizado el perfil.

- GIVEN el archivo seleccionado supera el límite permitido  
  WHEN el asesor intenta cargarlo  
  THEN el sistema rechaza la operación con un mensaje controlado.

- GIVEN el archivo seleccionado tiene un formato no permitido  
  WHEN el asesor intenta cargarlo  
  THEN el sistema bloquea la actualización e informa la restricción.

---

## HU-36. Dashboard móvil del asesor

- EPICA: MOVIL
- MODULO: Dashboard móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, RF-58, RF-67, RNF-33, RNF-35, RNF-48, RNF-49, RNF-50

COMO ASESOR INMOBILIARIO  
QUIERO visualizar un dashboard móvil con mis visitas del día y accesos principales  
PARA controlar rápidamente mi operación diaria de campo.

CRITERIOS DE ACEPTACION

- GIVEN un ASESOR INMOBILIARIO tiene visitas programadas para el día operativo actual  
  WHEN ingresa al dashboard móvil  
  THEN el sistema muestra sus visitas del día considerando la zona horaria de Bolivia.

- GIVEN el asesor no tiene visitas programadas para el día actual  
  WHEN ingresa al dashboard  
  THEN el sistema muestra un estado vacío comprensible.

- GIVEN existen visitas del día asociadas al asesor autenticado  
  WHEN el sistema carga el dashboard  
  THEN solo muestra visitas correspondientes a ese asesor.

- GIVEN una visita cumple las condiciones para asistencia  
  WHEN el asesor revisa la tarjeta correspondiente  
  THEN el sistema muestra la opción de marcar asistencia.

---

## HU-37. Consulta de visitas del día

- EPICA: MOVIL
- MODULO: Visitas del día
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, HU-36, RF-58, RF-59, RF-67, RNF-35, RNF-48, RNF-49, RNF-50

COMO ASESOR INMOBILIARIO  
QUIERO consultar mis visitas programadas para el día actual  
PARA conocer horarios, clientes, propiedades y acciones disponibles.

CRITERIOS DE ACEPTACION

- GIVEN existen visitas asignadas al asesor para el día actual  
  WHEN el asesor consulta sus visitas del día  
  THEN el sistema muestra propiedad, cliente, horario, lugar y estado de cada visita.

- GIVEN una visita está pendiente  
  WHEN el asesor revisa sus acciones disponibles  
  THEN el sistema no permite marcar asistencia porque la cita aún no fue confirmada.

- GIVEN una visita confirmada tiene propiedad con coordenadas y está dentro de la ventana permitida  
  WHEN el asesor revisa la visita  
  THEN el sistema habilita la acción de asistencia.

- GIVEN una visita no cumple las condiciones de estado, horario o ubicación  
  WHEN el asesor revisa sus acciones  
  THEN el sistema mantiene deshabilitada la asistencia.

---

## HU-38. Gestión de agenda móvil con listado y filtros

- EPICA: MOVIL
- MODULO: Agenda móvil
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-31, RF-59, RF-60, RF-63, RNF-33, RNF-34, RNF-35, RNF-38

COMO ASESOR INMOBILIARIO  
QUIERO consultar mi agenda móvil mediante listado, filtros y paginación  
PARA encontrar mis visitas por fecha, estado, propiedad o cliente.

CRITERIOS DE ACEPTACION

- GIVEN el asesor tiene visitas registradas en su agenda  
  WHEN consulta el listado móvil  
  THEN el sistema muestra solo las visitas asociadas a su operación.

- GIVEN el asesor aplica un filtro por fecha  
  WHEN consulta la agenda  
  THEN el sistema muestra únicamente las visitas correspondientes a esa fecha.

- GIVEN el asesor aplica un filtro por estado  
  WHEN consulta la agenda  
  THEN el sistema muestra únicamente las visitas que coinciden con el estado seleccionado.

- GIVEN el asesor busca por propiedad, cliente o cliente anónimo  
  WHEN aplica la búsqueda  
  THEN el sistema muestra las visitas relacionadas con ese criterio.

- GIVEN existen más visitas que el límite de la página  
  WHEN el asesor navega entre páginas  
  THEN el sistema entrega resultados paginados sin cargar toda la agenda de una vez.

---

## HU-39. Visualización de calendario móvil de visitas

- EPICA: MOVIL
- MODULO: Calendario móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, HU-38, RF-59, RF-60, RNF-33, RNF-35, RNF-48, RNF-50

COMO ASESOR INMOBILIARIO  
QUIERO visualizar mis visitas en un calendario mensual  
PARA identificar rápidamente los días con agenda programada.

CRITERIOS DE ACEPTACION

- GIVEN el asesor tiene visitas dentro del mes seleccionado  
  WHEN abre el calendario móvil  
  THEN el sistema agrupa y muestra las visitas en los días correspondientes.

- GIVEN el asesor cambia de mes  
  WHEN consulta el calendario  
  THEN el sistema actualiza las visitas correspondientes al nuevo rango seleccionado.

- GIVEN el asesor selecciona un día del calendario  
  WHEN existen visitas en esa fecha  
  THEN el sistema permite revisar la agenda de ese día.

- GIVEN el rango de fechas solicitado no cumple las reglas permitidas  
  WHEN el asesor intenta consultar el calendario  
  THEN el sistema rechaza la operación con una respuesta controlada.

---

## HU-40. Creación de visitas desde móvil

- EPICA: MOVIL
- MODULO: Visitas móviles
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-31, HU-38, RF-61, RF-62, RF-63, RF-66, RNF-24, RNF-48, RNF-50, RNF-51

COMO ASESOR INMOBILIARIO  
QUIERO crear visitas pendientes desde la aplicación móvil  
PARA proponer nuevas citas sobre propiedades que tengo asignadas como colocador.

CRITERIOS DE ACEPTACION

- GIVEN existe una propiedad activa, disponible y asignada al asesor como colocador  
  WHEN el asesor crea una visita con fecha, hora, duración y lugar válidos  
  THEN el sistema registra la cita en estado pendiente.

- GIVEN el asesor selecciona un cliente registrado activo  
  WHEN crea la visita  
  THEN el sistema asocia la cita con ese cliente.

- GIVEN el asesor no desea asociar un cliente registrado  
  WHEN crea la visita como cliente anónimo  
  THEN el sistema permite registrar la cita sin cliente asociado.

- GIVEN la propiedad seleccionada no está disponible o no corresponde al asesor como colocador  
  WHEN intenta crear la visita  
  THEN el sistema rechaza la operación.

- GIVEN la visita propuesta genera cruce de agenda para el asesor o la propiedad  
  WHEN el asesor intenta guardarla  
  THEN el sistema bloquea la programación.

- GIVEN la fecha, hora o duración no cumplen las reglas móviles  
  WHEN el asesor intenta guardar la visita  
  THEN el sistema rechaza la operación con un mensaje controlado.

---

## HU-41. Edición de citas pendientes propias

- EPICA: MOVIL
- MODULO: Visitas móviles
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-38, HU-40, RF-62, RF-63, RF-64, RF-66, RNF-24, RNF-51

COMO ASESOR INMOBILIARIO  
QUIERO editar mis citas pendientes desde la aplicación móvil  
PARA corregir datos de una visita antes de que sea gestionada administrativamente.

CRITERIOS DE ACEPTACION

- GIVEN existe una cita pendiente propia, activa y no iniciada  
  WHEN el asesor modifica fecha, hora, duración, propiedad, cliente, lugar o nota con datos válidos  
  THEN el sistema actualiza la cita y la mantiene en estado pendiente.

- GIVEN la cita ya fue confirmada o gestionada administrativamente  
  WHEN el asesor intenta editarla desde MOVIL  
  THEN el sistema bloquea la actualización.

- GIVEN la cita pertenece a otro asesor  
  WHEN el asesor autenticado intenta modificarla  
  THEN el sistema rechaza la operación.

- GIVEN los nuevos datos generan cruce de agenda o incumplen disponibilidad  
  WHEN el asesor intenta guardar los cambios  
  THEN el sistema bloquea la actualización.

- GIVEN el asesor cambia el cliente a anónimo  
  WHEN guarda la edición  
  THEN el sistema actualiza la cita sin cliente asociado.

---

## HU-42. Eliminación de citas confirmadas propias desde móvil

- EPICA: MOVIL
- MODULO: Visitas móviles
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-38, RF-65, RNF-21, RNF-24, RNF-25

COMO ASESOR INMOBILIARIO  
QUIERO eliminar mis citas confirmadas desde la aplicación móvil cuando la regla operativa lo permita  
PARA retirar una cita asignada que ya no corresponde mantener en mi agenda.

CRITERIOS DE ACEPTACION

- GIVEN existe una cita confirmada propia  
  WHEN el asesor solicita eliminarla y confirma la acción  
  THEN el sistema elimina físicamente la cita.

- GIVEN la cita no está en estado confirmado  
  WHEN el asesor intenta eliminarla desde MOVIL  
  THEN el sistema rechaza la operación.

- GIVEN la cita pertenece a otro asesor  
  WHEN el asesor autenticado intenta eliminarla  
  THEN el sistema bloquea la operación.

- GIVEN la eliminación no puede completarse por una regla del sistema  
  WHEN el asesor confirma la acción  
  THEN el sistema muestra un error controlado sin afectar otras citas.

---

## HU-43. Consulta de disponibilidad móvil

- EPICA: MOVIL
- MODULO: Disponibilidad móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-40, HU-41, RF-63, RF-66, RNF-24, RNF-48, RNF-50, RNF-51

COMO ASESOR INMOBILIARIO  
QUIERO consultar los bloques ocupados de mi agenda antes de crear o editar una visita  
PARA evitar cruces de horario con mis citas o con la disponibilidad de una propiedad.

CRITERIOS DE ACEPTACION

- GIVEN el asesor selecciona una fecha válida sin propiedad específica  
  WHEN consulta disponibilidad  
  THEN el sistema muestra los bloques ocupados de su agenda para ese día.

- GIVEN el asesor selecciona una fecha y una propiedad disponible  
  WHEN consulta disponibilidad  
  THEN el sistema considera los bloques ocupados del asesor y de la propiedad.

- GIVEN el asesor edita una cita existente  
  WHEN consulta disponibilidad  
  THEN el sistema puede excluir la cita actual para no marcarla como cruce contra sí misma.

- GIVEN el asesor selecciona una fecha pasada o inválida  
  WHEN consulta disponibilidad  
  THEN el sistema rechaza la consulta con una respuesta controlada.

---

## HU-44. Marcado de asistencia con geolocalización

- EPICA: MOVIL
- MODULO: Asistencia geolocalizada
- PUNTOS DE HISTORIA: 8
- TIEMPO ESTIMADO: 32 horas
- DEPENDE DE: HU-36, HU-37, RF-67, RNF-24, RNF-43, RNF-44, RNF-48, RNF-50, RNF-51

COMO ASESOR INMOBILIARIO  
QUIERO marcar asistencia de una visita confirmada usando mi ubicación  
PARA demostrar que llegué cerca de la propiedad dentro del tiempo permitido.

CRITERIOS DE ACEPTACION

- GIVEN existe una visita confirmada, activa, propia y dentro de la ventana horaria permitida  
  WHEN el asesor marca asistencia dentro del radio permitido  
  THEN el sistema registra la visita como realizada.

- GIVEN la visita está pendiente o no fue confirmada  
  WHEN el asesor intenta marcar asistencia  
  THEN el sistema bloquea la acción.

- GIVEN el asesor se encuentra fuera del radio permitido respecto a la propiedad  
  WHEN intenta marcar asistencia  
  THEN el sistema rechaza la operación por distancia.

- GIVEN la visita está fuera de la ventana horaria permitida  
  WHEN el asesor intenta registrar asistencia  
  THEN el sistema bloquea la operación.

- GIVEN la propiedad no tiene coordenadas válidas  
  WHEN el asesor intenta marcar asistencia  
  THEN el sistema impide la acción porque no puede validar proximidad.

- GIVEN el dispositivo no tiene permiso de ubicación o el GPS no está disponible  
  WHEN el asesor intenta registrar asistencia  
  THEN la aplicación informa la situación y no permite completar el marcado.

---

## HU-45. Consulta de propiedades disponibles con coordenadas

- EPICA: MOVIL
- MODULO: Propiedades móviles
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-31, RF-68, RF-69, RNF-33, RNF-34, RNF-35, RNF-43, RNF-47

COMO ASESOR INMOBILIARIO  
QUIERO consultar propiedades disponibles con coordenadas desde la aplicación móvil  
PARA seleccionar destinos y calcular rutas de visita.

CRITERIOS DE ACEPTACION

- GIVEN existen propiedades activas, disponibles y con coordenadas registradas  
  WHEN el asesor consulta el módulo de propiedades  
  THEN el sistema muestra esas propiedades con su información principal.

- GIVEN una propiedad no tiene coordenadas registradas  
  WHEN el asesor consulta propiedades desde MOVIL  
  THEN el sistema no la muestra como opción de destino.

- GIVEN una propiedad está vendida, alquilada, anticretada, archivada o eliminada lógicamente  
  WHEN el asesor consulta propiedades  
  THEN el sistema no la muestra dentro del listado móvil disponible.

- GIVEN el asesor busca por código, título o dirección  
  WHEN aplica la búsqueda  
  THEN el sistema muestra propiedades relacionadas con el criterio ingresado.

- GIVEN existen propiedades donde el asesor autenticado figura como colocador  
  WHEN el sistema ordena los resultados  
  THEN prioriza esas propiedades sin ocultar necesariamente otras disponibles con coordenadas.

---

## HU-46. Cálculo de ruta hacia una propiedad

- EPICA: MOVIL
- MODULO: Rutas móviles
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: HU-45, RF-69, RNF-43, RNF-44, RNF-47

COMO ASESOR INMOBILIARIO  
QUIERO calcular una ruta desde mi ubicación actual o un punto seleccionado hasta una propiedad  
PARA llegar al inmueble de forma orientada durante mi trabajo de campo.

CRITERIOS DE ACEPTACION

- GIVEN el asesor tiene ubicación actual disponible y selecciona una propiedad con coordenadas  
  WHEN solicita calcular ruta  
  THEN la aplicación muestra una ruta hacia la propiedad.

- GIVEN el asesor selecciona manualmente un punto de origen en el mapa  
  WHEN solicita calcular ruta  
  THEN la aplicación calcula la ruta desde ese origen hasta la propiedad elegida.

- GIVEN no existe origen o destino válido  
  WHEN el asesor intenta calcular la ruta  
  THEN la aplicación no habilita el cálculo y muestra una indicación comprensible.

- GIVEN el servicio externo de rutas no responde  
  WHEN el asesor intenta obtener la ruta  
  THEN la aplicación muestra un estado de ruta no disponible sin afectar el resto del sistema.

- GIVEN existen opciones de ruta en auto o caminando  
  WHEN el asesor consulta la ruta  
  THEN la aplicación muestra distancia y duración referencial cuando estén disponibles.

---

## HU-47. Manejo de permisos, conectividad y errores móviles

- EPICA: MOVIL
- MODULO: Permisos y errores móviles
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RNF-21, RNF-22, RNF-23, RNF-43, RNF-44, RNF-47

COMO ASESOR INMOBILIARIO  
QUIERO recibir mensajes claros cuando falten permisos, conexión o configuración  
PARA comprender qué ocurre y continuar usando la aplicación cuando sea posible.

CRITERIOS DE ACEPTACION

- GIVEN la aplicación no tiene configurada la URL base del backend  
  WHEN el asesor intenta usar funciones que requieren conexión  
  THEN el sistema muestra una pantalla o mensaje de configuración pendiente.

- GIVEN el backend no responde o existe un problema de red  
  WHEN el asesor intenta cargar información  
  THEN la aplicación muestra un error controlado sin exponer datos técnicos sensibles.

- GIVEN el asesor deniega permisos de ubicación  
  WHEN intenta usar asistencia o rutas  
  THEN la aplicación informa que necesita ubicación para completar esa acción.

- GIVEN el asesor deniega permisos de cámara o galería  
  WHEN intenta actualizar su foto de perfil  
  THEN la aplicación informa que no puede seleccionar o capturar imagen sin permiso.

- GIVEN una lista no tiene resultados  
  WHEN el asesor consulta visitas, propiedades o agenda  
  THEN la aplicación muestra un estado vacío comprensible.

---

## HU-48. Adaptabilidad visual de la aplicación móvil

- EPICA: MOVIL
- MODULO: Experiencia móvil
- PUNTOS DE HISTORIA: 5
- TIEMPO ESTIMADO: 20 horas
- DEPENDE DE: RNF-43, RNF-44, RNF-47

COMO ASESOR INMOBILIARIO  
QUIERO usar la aplicación en un teléfono Android con pantallas de distintos tamaños  
PARA consultar y gestionar mis funciones de campo de forma clara y usable.

CRITERIOS DE ACEPTACION

- GIVEN el asesor usa un teléfono Android con pantalla pequeña  
  WHEN navega por login, dashboard, agenda, perfil, propiedades o rutas  
  THEN la aplicación mantiene textos, botones y formularios legibles.

- GIVEN el asesor visualiza listas de visitas o propiedades  
  WHEN el contenido supera el espacio visible  
  THEN la aplicación permite desplazamiento sin perder acciones principales.

- GIVEN el asesor abre formularios de visita o perfil  
  WHEN interactúa con campos y botones  
  THEN la aplicación mantiene controles accesibles y comprensibles.

- GIVEN el asesor consulta mapas o rutas  
  WHEN la pantalla tiene espacio reducido  
  THEN la aplicación mantiene la información principal visible y usable.

- GIVEN el asesor cambia entre secciones principales  
  WHEN usa la navegación móvil  
  THEN la aplicación conserva una experiencia consistente entre módulos.

------------------------------------------------------------------------------------------------------
------------------------------------------------------------------------------------------------------