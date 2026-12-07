1. REQUISITOS FUNCIONALES

1.1. Requerimientos funcionales generales del sistema

RF-01. El sistema debe permitir autenticar a los usuarios internos autorizados según el módulo al que intentan ingresar.
RF-02. El sistema debe permitir cerrar la sesión activa del usuario interno.
RF-03. El sistema debe mostrar la identidad básica del usuario autenticado, su rol y la información de perfil disponible.
RF-04. El sistema debe restringir menús, vistas y acciones según el rol del usuario y el módulo al que pertenece.
RF-05. El sistema debe mostrar un mensaje o vista de acceso no autorizado cuando una persona intente ingresar a una opción sin permiso.
RF-06. El sistema debe manejar 4 roles únicamente, los cuales son: ADMINISTRADOR, BROKER, SECRETARIA, ASESOR INMOBILIARIO.


1.2. Requerimientos funcionales del sistema web administrativo

RF-07. El sistema debe permitir iniciar sesión en el sistema web administrativo solo a usuarios internos autorizados ADMINISTRADOR, BROKER, SECRETARIA, pero no ASESOR INMOBILIARIO.
RF-08. El sistema debe permitir administrar los roles operativos del sistema.
RF-09. El sistema debe permitir registrar, consultar, actualizar, archivar, reactivar y eliminar empleados según sus relaciones vigentes.
RF-10. El sistema debe permitir crear y administrar usuarios internos asociados a empleados y roles del sistema.
RF-11. El sistema debe generar automáticamente el nombre de usuario y la contraseña inicial según las reglas definidas por el negocio.
RF-12. El sistema debe permitir que el usuario interno cambie su propia contraseña.
RF-13. El sistema debe permitir restablecer credenciales de otros usuarios internos cuando el usuario autorizado tenga el permiso correspondiente.
RF-14. El sistema debe permitir cargar, reemplazar o quitar la foto de perfil del usuario actual gestionando el sistema.
RF-15. El sistema debe permitir registrar, consultar, actualizar, archivar, reactivar y eliminar clientes según sus relaciones vigentes.
RF-16. El sistema debe permitir registrar, consultar, actualizar, archivar, reactivar y eliminar propietarios según sus relaciones vigentes.
RF-17. El sistema debe permitir registrar y actualizar direcciones inmobiliarias con datos textuales y coordenadas geográficas.
RF-18. El sistema debe mostrar la ubicación de una dirección en un mapa para usarla como referencia dentro de la gestión inmobiliaria.
RF-19. El sistema debe evitar registros duplicados exactamente idénticos de personas por identificación y direcciones por contenido o coordenadas.
RF-20. El sistema debe permitir registrar propiedades con dirección, propietario, información comercial y usuarios captador y colocador.
RF-21. El sistema debe permitir registrar y actualizar el detalle constructivo y habitacional de cada propiedad.
RF-22. El sistema debe permitir asignar usuarios captador y colocador a una propiedad únicamente cuando correspondan al rol de asesor.
RF-23. El sistema debe generar el código público de la propiedad según el tipo de operación ejemplo VENTA + NUMERO CODIGO.
RF-24. El sistema debe actualizar el código público de la propiedad cuando cambie el tipo de operación, según la regla del negocio.
RF-25. El sistema debe permitir copiar datos base de una propiedad existente para facilitar el registro de nuevas unidades relacionadas que provienen de la misma propiedad; esto para departamentos en venta dentro de un mismo establecimiento.
RF-26. El sistema debe mostrar el estado vigente de cada propiedad dentro de su flujo administrativo.
RF-27. El sistema debe permitir gestionar una galería de imágenes por propiedad, incluyendo portada, descripción, orden y eliminación definitiva.
RF-28. El sistema debe permitir gestionar documentos asociados a una propiedad, incluyendo carga, consulta, actualización, descarga y eliminación definitiva.
RF-29. El sistema debe permitir visualizar la información completa de una propiedad.
RF-30. El sistema debe permitir copiar y exportar información relevante de una propiedad cuando corresponda.
RF-31. El sistema debe permitir registrar contratos de operación para propiedades habilitadas.
RF-32. El sistema debe validar que una propiedad no tenga un contrato operativo que impida registrar una nueva operación sobre la misma propiedad.
RF-33. El sistema debe recuperar desde la propiedad el tipo de operación y el usuario colocador al momento de generar un contrato.
RF-34. El sistema debe actualizar el estado de la propiedad según el contrato creado, eliminado o restituido conforme a las reglas del negocio.
RF-35. El sistema debe permitir registrar y consultar pagos vinculados a un contrato.
RF-36. El sistema debe calcular el número correlativo de cuota y el estado informativo del pago según el historial válido y la fecha programada.
RF-37. El sistema debe permitir anular únicamente el último pago registrado como pagado, siempre que la anulación se realice dentro del mismo día operativo de Bolivia.
RF-38. El sistema debe impedir el cambio de modalidad de pago cuando el contrato ya tenga al menos un pago registrado como pagado.
RF-39. El sistema debe permitir consultar y actualizar la configuración vigente del tipo de cambio usado como referencia operativa.
RF-40. El sistema debe permitir registrar visitas comerciales entre asesor, propiedad y cliente, incluyendo la opción de cliente anónimo cuando aún no exista el dato.
RF-41. El sistema debe permitir asignar visitas solo a propiedades disponibles y vinculadas al asesor correspondiente.
RF-42. El sistema debe exigir una anticipación mínima de 24 horas y horarios válidos para la programación de visitas de los usuarios como BROKER o SECRETARIA hacia los ASESORES INMOBILIARIOS.
RF-43. El sistema debe evitar cruces de agenda para una misma propiedad o un mismo asesor mientras la visita siga activa.
RF-44. El sistema debe permitir consultar la disponibilidad diaria del asesor antes de programar o actualizar una visita.
RF-45. El sistema debe permitir confirmar, cancelar, reactivar, cerrar o registrar inasistencias de parte del cliente o del asesor de una visita según su estado y momento operativo.
RF-46. El sistema debe mostrar en el dashboard administrativo las visitas programadas para el día operativo actual.
RF-47. El sistema debe identificar citas confirmadas de días anteriores que no fueron cerradas y permitir tratarlas según la regla operativa definida.
RF-48. El sistema debe permitir buscar, filtrar, paginar, ver detalle completo, copiar y exportar información relevante en los módulos administrativos donde aplique.


1.3. Requerimientos funcionales del sistema web público

RF-49. El sistema debe mostrar en la página pública el equipo visible de la inmobiliaria, diferenciando equipo operativo gerencial como BROKER o SECRETARIA y equipo de ASESORES INMOBILIARIOS.
RF-50. El sistema debe mostrar el perfil público de cada asesor con su información de contacto disponible y sus propiedades visibles.
RF-51. El sistema debe mostrar un catálogo público de propiedades disponibles sin requerir autenticación.
RF-52. El sistema debe permitir filtrar el catálogo público por tipo de operación, precio, ubicación, departamento, ciudad, superficie, cantidad de ambientes y características destacadas.
RF-53. El sistema debe mostrar un mapa público con las propiedades que tengan coordenadas registradas y que estén disponibles para la venta.
RF-54. El sistema debe mostrar el detalle público completo de cada propiedad con galería, datos comerciales, características y ubicación.
RF-55. El sistema debe permitir el contacto directo con el asesor responsable mediante enlace de WhatsApp cuando el dato esté disponible.
RF-56. El sistema debe mostrar montos de referencia en bolivianos usando el tipo de cambio vigente del sistema.


1.4. Requerimientos funcionales del sistema móvil

RF-57. El sistema debe permitir que los asesores autorizados accedan a la aplicación móvil con sus credenciales.
RF-58. El sistema debe mostrar al asesor un dashboard móvil con sus visitas del día y accesos rápidos a su operación.
RF-59. El sistema debe permitir consultar la agenda móvil en formato listado y calendario.
RF-60. El sistema debe permitir filtrar la agenda móvil por fecha, propiedad, cliente y estado.
RF-61. El sistema debe permitir al asesor crear visitas pendientes solo sobre propiedades donde figure como colocador y que sigan disponibles.
RF-62. El sistema debe permitir crear o actualizar visitas desde móvil con cliente registrado o cliente anónimo.
RF-63. El sistema debe validar las reglas de anticipación y disponibilidad al registrar o actualizar visitas desde móvil.
RF-64. El sistema debe permitir al asesor editar sus propias citas pendientes cuando la regla operativa lo permita.
RF-65. El sistema debe permitir al asesor eliminar físicamente sus propias citas confirmadas cuando la regla operativa lo habilite.
RF-66. El sistema debe permitir revisar la disponibilidad diaria antes de programar una visita desde móvil.
RF-67. El sistema debe permitir al asesor marcar asistencia de una visita confirmada desde móvil, validando ubicación geográfica, ventana horaria y reglas de proximidad.
RF-68. El sistema debe permitir consultar propiedades con coordenadas desde la aplicación móvil.
RF-69. El sistema debe permitir calcular la ruta desde la ubicación actual del asesor hasta la propiedad elegida.
RF-70. El sistema debe permitir al asesor actualizar su foto de perfil desde la aplicación móvil.
RF-71. El sistema debe permitir al asesor cambiar su propia contraseña desde la aplicación móvil.


2. REQUISITOS NO FUNCIONALES

### 1. Seguridad y autenticación

RNF-01. El sistema debe proteger los módulos internos mediante autenticación basada en JWT, validando el token de acceso antes de permitir operaciones protegidas en el backend.
RNF-02. El sistema debe diferenciar el mecanismo de sesión según el cliente consumidor: WEBADMIN debe usar cookies HttpOnly y MOVIL debe usar token Bearer enviado en la cabecera Authorization.
RNF-03. El sistema debe impedir que JavaScript del navegador lea los tokens de WEBADMIN, almacenando token_acceso y token_refresco únicamente en cookies HttpOnly.
RNF-04. El sistema debe configurar las cookies de WEBADMIN con path raíz, duración asociada a las variables de expiración JWT, política secure y sameSite según el entorno.
RNF-05. El sistema debe conservar la sesión de WEBADMIN después de cerrar la pestaña mientras el token de refresco siga vigente y el usuario no haya cerrado sesión voluntariamente.
RNF-06. El sistema debe renovar la sesión de WEBADMIN cuando el token de acceso expire y el token de refresco siga vigente, evitando redirigir al login únicamente por pérdida del usuario en memoria.
RNF-07. El sistema debe renovar la sesión de MOVIL mediante token de refresco almacenado en almacenamiento seguro del dispositivo cuando el token de acceso expire.
RNF-08. El sistema debe exigir un nuevo inicio de sesión con credenciales cuando el token de refresco haya expirado, considerando una persistencia máxima esperada de 1 día según la configuración de seguridad vigente.
RNF-09. El sistema debe limpiar la sesión de WEBADMIN al cerrar sesión, eliminando token_acceso y token_refresco con las mismas reglas de path y dominio usadas al crearlas.
RNF-10. El sistema debe limpiar la sesión local de MOVIL cuando el token de refresco sea inválido, haya expirado o no pueda renovar la sesión.
RNF-11. El sistema debe proteger los secretos JWT evitando que JWT_ACCESS_SECRET y JWT_REFRESH_SECRET sean iguales o estén hardcodeados en el código fuente.

### 2. Autorización y control por roles

RNF-12. El sistema debe validar que todo usuario autenticado tenga usuario activo, empleado activo y rol activo antes de permitir el acceso a funcionalidades protegidas.
RNF-13. El sistema debe restringir el acceso a WEBADMIN únicamente a usuarios con rol ADMINISTRADOR, BROKER o SECRETARIA.
RNF-14. El sistema debe restringir el acceso a MOVIL únicamente a usuarios con rol ASESOR.
RNF-15. El sistema debe permitir el consumo de WEBPUBLICA sin autenticación solo en endpoints públicos de catálogo, mapa, detalle de propiedad, asesores visibles e información pública.
RNF-16. El sistema debe aplicar autorización en el backend mediante guards, sin depender únicamente de ocultar botones, menús o pantallas en los clientes frontend.
RNF-17. El sistema debe responder con error de autenticación cuando el token esté ausente, vencido o sea inválido, y con error de autorización cuando el rol no tenga permiso para la acción solicitada.
RNF-18. El sistema debe construir las respuestas de usuario autenticado sin exponer contraseña, hash, secretos, tokens internos ni datos sensibles innecesarios.

### 3. Validación, errores y usabilidad desde API

RNF-19. El sistema debe validar la estructura, tipos y campos permitidos de las solicitudes mediante DTOs antes de ejecutar reglas de negocio.
RNF-20. El sistema debe rechazar campos no permitidos en las solicitudes para evitar que el cliente envíe información fuera del contrato esperado por la API.
RNF-21. El sistema debe responder errores funcionales con mensajes controlados, comprensibles y relacionados con el campo o regla afectada cuando corresponda.
RNF-22. El sistema debe evitar exponer errores técnicos crudos de Supabase, Storage, JWT o servicios externos hacia los clientes.
RNF-23. El sistema debe mantener una estructura de respuesta consistente para que WEBADMIN, WEBPUBLICA, MOVIL y las pruebas automatizadas puedan interpretar correctamente éxito, mensaje, datos y errores.
RNF-24. El sistema debe informar de forma controlada los bloqueos por duplicidad, relaciones vigentes, permisos insuficientes, datos inválidos o reglas de negocio incumplidas.

### 4. Persistencia, integridad y recuperación

RNF-25. El sistema debe conservar la integridad de la información validando relaciones entre usuarios, empleados, roles, clientes, propietarios, propiedades, contratos, pagos, visitas, imágenes y documentos antes de crear, actualizar o eliminar registros.
RNF-26. El sistema debe impedir eliminaciones físicas cuando existan relaciones vigentes que puedan romper la trazabilidad del negocio.
RNF-27. El sistema debe conservar auditoría básica mediante campos de creación, actualización, archivado o cierre cuando existan en las entidades correspondientes.
RNF-28. El sistema debe actualizar la última sesión del usuario cuando el inicio de sesión sea correcto.
RNF-29. El sistema debe manejar errores de Supabase de forma controlada, devolviendo respuestas de no encontrado, conflicto, solicitud inválida o error interno según corresponda.
RNF-30. El sistema debe manejar errores de Supabase Storage de forma controlada cuando falle la carga, reemplazo, descarga o eliminación de archivos.
RNF-31. El sistema debe evitar dejar archivos huérfanos cuando falle el registro en base de datos después de subir una imagen o documento al almacenamiento.
RNF-32. El sistema debe conservar imágenes, documentos y configuraciones en Supabase Storage sin exponer credenciales de almacenamiento a WEBADMIN, WEBPUBLICA ni MOVIL.

### 5. Rendimiento, carga y volumen

RNF-33. El sistema debe organizar las consultas de listados mediante paginación, búsqueda y filtros para evitar respuestas innecesariamente grandes.
RNF-34. El sistema debe limitar la cantidad de registros devueltos por solicitud en listados administrativos, catálogo público, agenda móvil y consultas de propiedades.
RNF-35. El sistema debe aplicar filtros de dominio antes de devolver datos al cliente, especialmente en catálogo público, visitas, agenda móvil, propiedades y dashboard.
RNF-36. El sistema debe permitir que endpoints de consulta frecuente, como catálogo público, agenda, dashboard y listados administrativos, respondan de forma estable bajo carga normal de uso.
RNF-37. El sistema debe responder de forma controlada ante múltiples solicitudes concurrentes, evitando errores inesperados del servidor en escenarios de carga o estrés académico.
RNF-38. El sistema debe manejar volúmenes altos de registros mediante respuestas paginadas o filtradas, evitando cargar todos los datos en una sola solicitud.

### 6. Compatibilidad, adaptabilidad y experiencia responsive

RNF-39. El sistema web público debe presentar una interfaz responsive que permita consultar inicio, catálogo, detalle de propiedad, mapa público, perfil de asesor y medios de contacto desde computadoras, tablets y teléfonos móviles con navegador moderno.
RNF-40. El sistema web público debe adaptar la distribución visual de tarjetas, filtros, imágenes, mapas y secciones informativas al tamaño de pantalla del dispositivo, manteniendo legibilidad y navegación clara para visitantes.
RNF-41. El sistema web administrativo debe permitir una visualización adaptable en distintos tamaños de pantalla, priorizando su uso operativo en computadoras de escritorio o laptops, pero conservando acceso funcional a menús, tablas, formularios y acciones principales en pantallas reducidas.
RNF-42. El sistema web administrativo debe mantener navegación usable mediante estructura adaptable, sidebar o menú colapsable, evitando que el usuario pierda acceso a módulos principales cuando cambie el ancho de pantalla.
RNF-43. El sistema móvil debe adaptar sus pantallas al tamaño del dispositivo Android utilizado por el asesor, manteniendo lectura clara, botones accesibles y formularios utilizables para agenda, visitas, propiedades, rutas y perfil.
RNF-44. El sistema móvil debe conservar una experiencia operativa adecuada en teléfonos Android, considerando pantallas pequeñas, orientación vertical, permisos de ubicación, acceso a cámara o galería y navegación táctil.
RNF-45. El sistema debe mantener coherencia visual y terminológica entre WEBADMIN, WEBPUBLICA y MOVIL, respetando el contexto de uso de cada módulo sin duplicar reglas de negocio fuera del backend.
RNF-46. El sistema debe permitir que WEBADMIN y WEBPUBLICA funcionen en navegadores modernos compatibles con JavaScript, consumo HTTP, renderizado de mapas y diseño responsive.
RNF-47. El sistema debe permitir que MOVIL opere principalmente en dispositivos Android con conectividad, permisos necesarios y tamaño de pantalla suficiente para ejecutar los flujos de campo del asesor.
RNF-48. El sistema debe manejar fechas operativas de visitas, pagos, contratos y dashboard considerando la zona horaria America/La_Paz.
RNF-49. El sistema debe calcular el día operativo desde las 00:00 hasta las 23:59 de Bolivia para consultas de visitas del día, agenda y dashboard.
RNF-50. El sistema debe transformar fechas entre UTC y America/La_Paz cuando corresponda, manteniendo consistencia entre backend, WEBADMIN y MOVIL.
RNF-51. El sistema debe aplicar reglas temporales del negocio, como anticipación de visitas, ventanas de asistencia, anulación de pagos y expiración de sesión, tomando en cuenta la configuración temporal definida.