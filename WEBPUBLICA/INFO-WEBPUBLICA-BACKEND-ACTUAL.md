# INFO WEBPUBLICA BACKEND ACTUAL

Este informe describe el estado real observado en WEBPUBLICA y su relacion con el backend NestJS compartido. No contiene historias de usuario ni requerimientos. Su proposito es servir como base tecnica para redactar despues historias, criterios de aceptacion y casos de prueba medibles.

Archivos y fuentes revisadas: `WEBPUBLICA/frontend/src`, `WEBADMIN/backend/src/modules/publico`, `WEBADMIN/backend/src/modules/configuraciones`, `WEBADMIN/backend/src/common`, `WEBADMIN/BASEDATOSUPABASE.md`, `WEBADMIN/RESTRICCIONES-TECNICAS-SISTEMA-GENERAL.md`, `WEBADMIN/RF-RNF-SISTEMA-GENERAL.md` y `Z-INFO/FLUJO-SEGURIDAD.md`.

## 1. Alcance real de WEBPUBLICA

WEBPUBLICA es el sitio publico de la agencia inmobiliaria. Permite a un visitante navegar sin iniciar sesion y consultar informacion visible de la empresa, equipo y propiedades disponibles.

El visitante puede hacer lo siguiente:

- Ver el inicio publico con equipo gerencial y asesores visibles.
- Abrir el perfil publico de un asesor inmobiliario.
- Ver el catalogo de propiedades disponibles.
- Filtrar propiedades por criterios comerciales y ubicacion.
- Ver propiedades en mapa.
- Abrir el detalle publico de una propiedad.
- Ver galeria publica de imagenes de una propiedad.
- Ver ubicacion de una propiedad en mapa cuando tiene coordenadas.
- Abrir ruta externa de Google Maps para llegar a una propiedad.
- Contactar por WhatsApp a un asesor o miembro visible del equipo cuando tiene telefono.
- Ver precios en USD y referencia en bolivianos usando el tipo de cambio configurado.

No se observo login, registro de visitantes, favoritos, reservas publicas, envio de formularios al backend ni creacion de citas desde WEBPUBLICA. El contacto se resuelve con enlaces externos `wa.me`.

## 2. Consumo publico del backend

WEBPUBLICA consume la API mediante un cliente propio en `WEBPUBLICA/frontend/src/lib/api/cliente-api.ts`. Ese cliente:

- Usa `NEXT_PUBLIC_API_URL` como URL base.
- Solo ejecuta solicitudes `GET`.
- Usa `cache: no-store`.
- Envia header `Accept: application/json`.
- No envia cookies.
- No usa access token ni refresh token.
- No usa `localStorage` ni `sessionStorage`.
- Lanza `ApiError` cuando el backend responde error o `exito: false`.

La diferencia con WEBADMIN y MOVIL es clara:

- WEBADMIN usa cookies HttpOnly, access token, refresh token y endpoints protegidos.
- MOVIL usa Bearer token y `flutter_secure_storage`.
- WEBPUBLICA usa endpoints marcados como publicos y no participa del flujo de autenticacion.

Los endpoints publicos reales consumidos son:

- `GET /publico/inicio`
- `GET /publico/asesores/:nombreUsuario`
- `GET /publico/propiedades`
- `GET /publico/propiedades/mapa`
- `GET /publico/propiedades/:codigoPublico`

El tipo de cambio no se consume desde `/configuraciones/tipo-cambio` en WEBPUBLICA. El backend lo incorpora en las respuestas publicas leyendo el archivo de configuracion desde Supabase Storage.

## 3. Seguridad en WEBPUBLICA

El controller publico esta decorado con `@Publico()`, por lo que `JwtAuthGuard` no exige token en esas rutas. Esto es correcto porque son datos diseñados para visitantes anonimos.

Endpoints publicos:

- `/publico/inicio`
- `/publico/asesores/:nombreUsuario`
- `/publico/propiedades`
- `/publico/propiedades/mapa`
- `/publico/propiedades/:codigoPublico`

El backend aplica reglas de visibilidad antes de responder:

- Solo muestra propiedades con `es_activo_propiedad = true`.
- Solo muestra propiedades con `deleted_at = null`.
- Solo muestra propiedades con `estado_propiedad = disponible`.
- Solo muestra propiedades cuyo usuario colocador tiene rol `ASESOR`.
- Solo muestra propiedades cuyo usuario colocador esta activo.
- Solo muestra propiedades cuyo empleado del colocador esta activo.
- Para mapa, solo devuelve propiedades con coordenadas.
- Para equipo visible, solo considera usuarios activos, no eliminados, con empleado activo y rol publico permitido.

Datos internos que no se exponen en la respuesta publica:

- UUID de propiedad.
- UUID de usuario.
- UUID de empleado.
- CI de empleados, clientes o propietarios.
- Datos de propietarios.
- Documentos de propiedad.
- Porcentajes de comision.
- Hashes o datos de autenticacion.
- Estado interno de contratos o pagos.
- Metadatos completos de Storage.

El backend si expone informacion publica de contacto del equipo cuando existe:

- Nombre completo.
- Rol publico.
- Foto publica.
- Correo electronico.
- Telefono.
- Propiedades visibles asociadas.

## 4. Modulos publicos implementados

### 4.1 Inicio publico

#### Funcionalidades reales

- Cargar pagina principal `/`.
- Mostrar nombre de la empresa desde `NEXT_PUBLIC_APP_NOMBRE` o valor por defecto.
- Mostrar equipo gerencial visible.
- Mostrar asesores inmobiliarios visibles.
- Mostrar estados vacios si no hay gerencia o asesores visibles.
- Mostrar foto de perfil o iniciales si no existe foto.

#### Flujo principal

1. El visitante entra a `/`.
2. La pagina ejecuta `obtenerInicioPublico()`.
3. El frontend llama `GET /publico/inicio`.
4. El backend consulta usuarios publicos, propiedades publicas y tipo de cambio.
5. El backend filtra usuarios activos con roles permitidos.
6. El backend agrupa propiedades visibles por usuario colocador.
7. El frontend renderiza gerencia y asesores.

#### Validaciones o filtros

- Usuario activo.
- `deleted_at` de usuario en null.
- Empleado activo.
- `deleted_at` de empleado en null.
- Rol permitido: `BROKER`, `SECRETARIA`, `ASESOR`.
- Propiedades publicas validas para calcular totales por asesor.

#### Reglas de negocio

- Gerencia incluye roles `BROKER` y `SECRETARIA`.
- Asesores incluye rol `ASESOR`.
- El orden gerencial prioriza `BROKER` y luego `SECRETARIA`.
- Los asesores se ordenan alfabeticamente por nombre completo.
- El total de propiedades publicas se calcula por propiedades visibles donde el usuario es colocador.

#### Datos devueltos

- `gerencia`: lista de miembros con nombre de usuario, nombre completo, rol, foto, correo, telefono, ciudad de referencia y total de propiedades publicas.
- `asesores`: lista equivalente para asesores.
- `tipo_cambio`: valor USD/BOB y fecha de actualizacion.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/app/page.tsx`
- `WEBPUBLICA/frontend/src/services/publico.service.ts`
- `WEBPUBLICA/frontend/src/components/equipo/TarjetaGerencial.tsx`
- `WEBPUBLICA/frontend/src/components/equipo/TarjetaAsesor.tsx`
- `WEBPUBLICA/frontend/src/components/comunes/FotoPerfilPublica.tsx`
- `WEBADMIN/backend/src/modules/publico/publico.controller.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/publico.repository.ts`

#### Observaciones para pruebas

- Probar inicio con gerencia y asesores visibles.
- Probar estado vacio cuando no hay usuarios publicos.
- Probar que usuarios inactivos no aparezcan.
- Probar que el orden de gerencia sea broker antes de secretaria.
- Probar que asesores se ordenen por nombre completo.

### 4.2 Equipo visible

#### Funcionalidades reales

- Mostrar tarjetas de equipo gerencial.
- Mostrar tarjetas de asesores.
- Mostrar correo y telefono cuando existen.
- Mostrar foto del usuario o iniciales.
- Permitir abrir perfil de asesor.
- Permitir WhatsApp para miembros gerenciales con telefono.

#### Flujo principal

1. El backend devuelve miembros publicos desde `/publico/inicio`.
2. La pagina divide visualmente gerencia y asesores.
3. `TarjetaGerencial` muestra contacto directo por WhatsApp si hay telefono.
4. `TarjetaAsesor` enlaza a `/asesores/[nombreUsuario]`.

#### Validaciones o filtros

- Solo roles `BROKER`, `SECRETARIA` y `ASESOR`.
- Solo usuarios activos.
- Solo empleados activos.
- Solo usuarios no eliminados logicamente.
- Solo empleados no eliminados logicamente.

#### Reglas de negocio

- No todos los usuarios del sistema son visibles.
- `ADMINISTRADOR` no forma parte del equipo publico segun el filtro actual.
- `ASESOR` aparece como asesor inmobiliario.
- `BROKER` y `SECRETARIA` aparecen como equipo gerencial.

#### Datos devueltos

- Nombre de usuario para construir ruta.
- Nombre completo.
- Rol publico.
- Foto publica.
- Correo.
- Telefono.
- Ciudad de referencia.
- Total de propiedades publicas.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/components/equipo/TarjetaGerencial.tsx`
- `WEBPUBLICA/frontend/src/components/equipo/TarjetaAsesor.tsx`
- `WEBPUBLICA/frontend/src/components/comunes/FotoPerfilPublica.tsx`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/publico.repository.ts`
- `WEBADMIN/backend/src/modules/publico/interfaces/publico.interface.ts`

#### Observaciones para pruebas

- Probar que administrador no aparezca en equipo publico.
- Probar que asesor inactivo no aparezca.
- Probar tarjeta sin foto con iniciales.
- Probar que WhatsApp solo aparezca si hay telefono.

### 4.3 Catalogo de propiedades

#### Funcionalidades reales

- Mostrar pagina `/propiedades`.
- Consultar propiedades publicas paginadas.
- Mostrar total de propiedades encontradas.
- Mostrar tarjetas con portada o placeholder.
- Mostrar codigo publico, tipo de operacion, precio USD, precio Bs, titulo, ubicacion, dormitorios, banos, superficie y asesor responsable.
- Abrir detalle con boton `Ver mas`.
- Mostrar estado vacio si no hay resultados.
- Navegar al mapa manteniendo filtros.

#### Flujo principal

1. El visitante entra a `/propiedades`.
2. La pagina lee `searchParams`.
3. `obtenerFiltrosPropiedades` normaliza filtros desde la URL.
4. `obtenerPropiedadesPublicas` llama `GET /publico/propiedades`.
5. El backend lista propiedades disponibles y aplica filtros.
6. El backend pagina resultados y agrega tipo de cambio.
7. El frontend renderiza tarjetas.

#### Validaciones o filtros

- Pagina minima 1.
- Limite minimo 1 y maximo 200 en DTO publico.
- Busqueda hasta 80 caracteres por herencia de `PaginacionQueryDto`.
- Tipo de operacion: `venta`, `alquiler`, `anticretico`.
- Precio minimo y maximo no negativos.
- Dormitorios, banos y ambientes minimos enteros no negativos.
- Superficie minima no negativa.
- Departamento hasta 20 caracteres.
- Ciudad hasta 80 caracteres.
- Amenidades booleanas transformadas desde query string.

#### Reglas de negocio

- Solo se muestran propiedades publicas validas.
- La propiedad debe estar disponible y activa.
- La propiedad debe tener colocador `ASESOR` activo.
- El frontend actualmente solicita pagina 1 con limite 12 por defecto.
- El backend devuelve metadatos de paginacion, pero no se encontro componente visual de paginacion en el catalogo publico actual.

#### Datos devueltos

- Lista `registros` con resumen publico de propiedad.
- `paginacion` con pagina, limite, total, totalPaginas, tieneAnterior y tieneSiguiente.
- `tipo_cambio` con valor y fecha de actualizacion.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/app/propiedades/page.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/TarjetaPropiedadPublica.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/FiltrosPropiedades.tsx`
- `WEBPUBLICA/frontend/src/services/publico.service.ts`
- `WEBPUBLICA/frontend/src/lib/utils/filtros-propiedades.ts`
- `WEBADMIN/backend/src/modules/publico/publico.controller.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/dto/listar-propiedades-publicas.dto.ts`

#### Observaciones para pruebas

- Probar catalogo con resultados.
- Probar catalogo sin resultados.
- Probar que propiedades vendidas, alquiladas o archivadas no aparezcan.
- Probar que propiedad sin colocador asesor activo no aparezca.
- Probar que el total coincida con filtros aplicados.

### 4.4 Filtros del catalogo

#### Funcionalidades reales

- Buscar por titulo, codigo o zona mediante campo de busqueda.
- Filtrar por departamento.
- Filtrar por capital del departamento.
- Filtrar por otra ciudad o provincia.
- Filtrar por tipo de operacion.
- Filtrar por precio minimo y maximo en USD.
- Filtrar por dormitorios, banos, ambientes y superficie minima.
- Filtrar por piscina, garaje, jardin, terraza, amoblado y acepta mascotas.
- Limpiar filtros.
- Alternar entre catalogo y mapa manteniendo query string.

#### Flujo principal

1. El visitante completa filtros en el panel.
2. El formulario envia los filtros por query string.
3. El frontend reconstruye filtros desde `searchParams`.
4. Los filtros se transforman a parametros para la API.
5. El backend aplica filtros sobre propiedades publicas validas.
6. El frontend muestra resultados o estado vacio.

#### Validaciones o filtros

- Busqueda se normaliza y compara en mayusculas.
- Departamento exige coincidencia exacta con el valor almacenado.
- Ciudad busca coincidencia parcial.
- Tipo operacion exige coincidencia exacta.
- Precio y superficie usan comparaciones numericas.
- Amenidades booleanas exigen que la propiedad tenga la caracteristica marcada.

#### Reglas de negocio

- Los filtros se aplican en backend, no solo en frontend.
- La seleccion `capital` resuelve ciudad usando constantes de Bolivia en frontend.
- La seleccion `otra` usa el texto escrito por el visitante.
- Si el visitante deja filtros vacios, se listan todas las propiedades publicas validas.

#### Datos devueltos

- Los mismos datos del catalogo, pero filtrados.
- Metadatos de paginacion.
- Tipo de cambio.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/components/propiedades/FiltrosPropiedades.tsx`
- `WEBPUBLICA/frontend/src/lib/utils/filtros-propiedades.ts`
- `WEBPUBLICA/frontend/src/lib/constants/ubicaciones-bolivia.ts`
- `WEBADMIN/backend/src/modules/publico/dto/listar-propiedades-publicas.dto.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`

#### Observaciones para pruebas

- Probar cada filtro de forma aislada.
- Probar combinacion de filtros.
- Probar valores numericos negativos y validar respuesta controlada.
- Probar ciudad parcial.
- Probar alternar catalogo/mapa conservando filtros.

### 4.5 Mapa publico

#### Funcionalidades reales

- Mostrar pagina `/propiedades/mapa`.
- Reutilizar panel de filtros.
- Consultar propiedades publicas con coordenadas.
- Mostrar mapa con Leaflet y OpenStreetMap.
- Mostrar marcadores por propiedad.
- Mostrar popup y tooltip con titulo, direccion, codigo, precio USD y precio Bs.
- Redirigir al detalle al hacer clic en marcador.
- Mostrar estado vacio si no hay puntos.
- Mantener el mapa fijo en desktop mientras se desplaza el panel de filtros.

#### Flujo principal

1. El visitante entra a `/propiedades/mapa`.
2. La pagina lee filtros desde URL.
3. El frontend llama `GET /publico/propiedades/mapa`.
4. El service backend fuerza `soloConCoordenadas = true` y `limite = 200`.
5. El backend devuelve puntos de propiedades visibles.
6. El componente cliente importa Leaflet dinamicamente.
7. El mapa ajusta zoom a uno o varios puntos.
8. Al hacer clic en un marcador, navega al detalle de la propiedad.

#### Validaciones o filtros

- Aplica los mismos filtros del catalogo.
- Exige coordenadas validas existentes.
- Limite del mapa fijado en 200 propiedades.
- El DTO acepta `soloConCoordenadas`, pero el endpoint de mapa lo fuerza en service.

#### Reglas de negocio

- El mapa solo muestra propiedades disponibles y visibles.
- Si una propiedad no tiene latitud o longitud, no aparece en el mapa.
- El mapa publico usa Leaflet y OpenStreetMap, no Google Maps API.
- En pantallas grandes el resultado del mapa usa `position: sticky`.
- En pantallas menores a 980px el mapa deja de ser sticky para adaptarse a una sola columna.

#### Datos devueltos

- Codigo publico.
- Titulo.
- Tipo de operacion.
- Precio publicado.
- Latitud y longitud.
- Departamento, ciudad, zona y calle.
- Portada si existe.
- Tipo de cambio.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/app/propiedades/mapa/page.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/MapaPropiedadesPublicas.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/FiltrosPropiedades.tsx`
- `WEBPUBLICA/frontend/src/styles/propiedades.css`
- `WEBADMIN/backend/src/modules/publico/publico.controller.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/dto/listar-propiedades-publicas.dto.ts`

#### Observaciones para pruebas

- Probar mapa con una propiedad.
- Probar mapa con multiples propiedades.
- Probar mapa sin coordenadas.
- Probar filtros en mapa.
- Probar click de marcador hacia detalle.
- Probar comportamiento sticky en desktop y columna unica en movil.

### 4.6 Detalle publico de propiedad

#### Funcionalidades reales

- Mostrar pagina `/propiedades/[codigoPublico]`.
- Consultar propiedad por codigo publico.
- Mostrar galeria de imagenes.
- Ampliar imagen en modal.
- Mostrar codigo, tipo de operacion, titulo, direccion y precios.
- Mostrar dormitorios, banos, superficie, parqueos, ambientes, superficie construida, pisos y antiguedad cuando existen.
- Mostrar descripcion.
- Mostrar caracteristicas o amenidades.
- Mostrar mapa de ubicacion si hay coordenadas.
- Mostrar direccion textual si no hay coordenadas.
- Mostrar asesor responsable.
- Permitir contacto por WhatsApp si el asesor tiene telefono.
- Enviar a pagina 404 si el backend responde 404.

#### Flujo principal

1. El visitante abre una propiedad por codigo publico.
2. La pagina llama `GET /publico/propiedades/:codigoPublico`.
3. El backend busca propiedad activa, disponible y publica.
4. El backend valida colocador asesor activo.
5. El backend consulta galeria de imagenes.
6. El backend devuelve detalle y tipo de cambio.
7. El frontend renderiza detalle, galeria, mapa y asesor.

#### Validaciones o filtros

- Codigo publico string hasta 30 caracteres.
- Codigo se compara en mayusculas desde service.
- Propiedad activa.
- Propiedad no eliminada.
- Estado `disponible`.
- Colocador con rol `ASESOR`.
- Usuario colocador activo.
- Empleado del colocador activo.

#### Reglas de negocio

- Una propiedad vendida, alquilada, anticretada, archivada o sin asesor colocador valido no se muestra.
- Si no hay imagenes, aparece placeholder `Imagenes disponibles pronto`.
- Si no hay coordenadas, se muestra direccion textual y enlace para abrir ruta con direccion.
- El detalle no expone propietario, documentos, porcentajes, pagos ni contratos.

#### Datos devueltos

- Resumen de propiedad.
- Descripcion.
- Estado publico de propiedad.
- Fecha de publicacion.
- Direccion completa publica.
- Detalle fisico y amenidades.
- Galeria con URL, descripcion, portada y orden.
- Asesor responsable con nombre, foto, correo y telefono.
- Tipo de cambio.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/app/propiedades/[codigoPublico]/page.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/GaleriaPropiedad.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/MapaUbicacionPropiedad.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/TarjetaAsesorResponsable.tsx`
- `WEBPUBLICA/frontend/src/lib/utils/formato.ts`
- `WEBPUBLICA/frontend/src/lib/utils/contacto.ts`
- `WEBADMIN/backend/src/modules/publico/publico.controller.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/publico.repository.ts`
- `WEBADMIN/backend/src/modules/publico/dto/obtener-propiedad-publica-param.dto.ts`

#### Observaciones para pruebas

- Probar detalle con propiedad disponible.
- Probar codigo inexistente.
- Probar propiedad no disponible y esperar 404.
- Probar galeria vacia.
- Probar propiedad con coordenadas y sin coordenadas.
- Probar WhatsApp del asesor responsable.

### 4.7 Perfil publico de asesor

#### Funcionalidades reales

- Mostrar pagina `/asesores/[nombreUsuario]`.
- Consultar asesor por nombre de usuario.
- Mostrar nombre completo, ciudad de referencia, foto, correo, telefono e inventario.
- Mostrar boton WhatsApp si tiene telefono.
- Mostrar propiedades publicas asignadas al asesor.
- Mostrar estado vacio si el asesor no tiene propiedades visibles.
- Enviar a pagina 404 si no existe o no es asesor visible.

#### Flujo principal

1. El visitante abre `/asesores/[nombreUsuario]`.
2. La pagina consulta el asesor y el inicio publico en paralelo.
3. El backend busca usuario activo con rol `ASESOR`.
4. El backend filtra propiedades visibles donde el asesor es colocador.
5. El frontend muestra perfil y tarjetas de propiedades.

#### Validaciones o filtros

- Nombre de usuario string hasta 60 caracteres.
- Usuario activo.
- Empleado activo.
- Rol exactamente `ASESOR`.
- Propiedades activas, disponibles y con asesor colocador valido.

#### Reglas de negocio

- Solo asesores tienen perfil publico por esta ruta.
- Broker y secretaria pueden aparecer en inicio, pero no son validos para `/asesores/:nombreUsuario`.
- Las propiedades del asesor se calculan por usuario colocador.
- Si el asesor existe pero no tiene propiedades visibles, el perfil se muestra con estado vacio.

#### Datos devueltos

- Nombre de usuario.
- Nombre completo.
- Foto.
- Correo.
- Telefono.
- Ciudad de referencia.
- Total de propiedades publicas.
- Propiedades resumidas.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/app/asesores/[nombreUsuario]/page.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/TarjetaPropiedadPublica.tsx`
- `WEBPUBLICA/frontend/src/components/comunes/FotoPerfilPublica.tsx`
- `WEBPUBLICA/frontend/src/lib/utils/contacto.ts`
- `WEBADMIN/backend/src/modules/publico/publico.controller.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBADMIN/backend/src/modules/publico/dto/obtener-asesor-publico-param.dto.ts`

#### Observaciones para pruebas

- Probar asesor activo con propiedades.
- Probar asesor activo sin propiedades visibles.
- Probar usuario broker en ruta de asesor y esperar 404.
- Probar usuario inactivo y esperar 404.
- Probar WhatsApp si tiene telefono.

### 4.8 Contacto por WhatsApp

#### Funcionalidades reales

- Generar enlace WhatsApp generico para miembros del equipo.
- Generar enlace WhatsApp especifico de propiedad para asesor responsable.
- Limpiar telefono dejando solo digitos.
- Codificar mensaje con `encodeURIComponent`.
- Abrir WhatsApp en nueva pestania.

#### Flujo principal

1. El backend devuelve telefono publico del empleado cuando existe.
2. El componente verifica si hay telefono.
3. El frontend construye enlace `https://wa.me/NUMERO?text=MENSAJE`.
4. El visitante abre WhatsApp y decide si envia el mensaje.

#### Validaciones o filtros

- El boton solo se renderiza si existe telefono.
- El telefono se limpia removiendo caracteres no numericos.
- El mensaje se codifica para URL.

#### Reglas de negocio

- No existe envio de mensajes desde backend.
- No se integra WhatsApp Business API.
- No se guardan credenciales de WhatsApp.
- El contacto es gratuito mediante `wa.me`.

#### Datos devueltos

- Telefono publico del empleado.
- Nombre del destinatario.
- Titulo y codigo publico de propiedad cuando el contacto nace desde detalle.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/lib/utils/contacto.ts`
- `WEBPUBLICA/frontend/src/components/equipo/TarjetaGerencial.tsx`
- `WEBPUBLICA/frontend/src/app/asesores/[nombreUsuario]/page.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/TarjetaAsesorResponsable.tsx`

#### Observaciones para pruebas

- Probar que no aparece boton sin telefono.
- Probar formato de URL `wa.me`.
- Probar codificacion del mensaje.
- Probar mensaje generico de asesor.
- Probar mensaje especifico de propiedad.

### 4.9 Tipo de cambio y montos de referencia

#### Funcionalidades reales

- Mostrar precio principal en USD.
- Mostrar precio de referencia en bolivianos.
- Leer tipo de cambio desde backend en respuestas publicas.
- El backend obtiene tipo de cambio desde Supabase Storage.
- Si no existe archivo de configuracion, el backend crea valor por defecto 7.

#### Flujo principal

1. WEBPUBLICA llama endpoints publicos.
2. El backend consulta `ConfiguracionesRepository`.
3. El repository lee `configuraciones/sistema.json`.
4. El backend adjunta `tipo_cambio` a la respuesta.
5. El frontend calcula `montoUsd * tipoCambio.valor`.
6. El frontend formatea montos para visualizacion.

#### Validaciones o filtros

- Archivo JSON debe contener `tipo_cambio_usd_bob` numerico finito.
- Si el archivo no existe, se crea con valor por defecto.
- Si el bucket no esta configurado, backend devuelve error controlado.

#### Reglas de negocio

- Los precios de propiedades se conservan en dolares.
- El monto en bolivianos es una referencia visual.
- WEBPUBLICA no modifica el tipo de cambio.
- WEBPUBLICA no consume el endpoint administrativo de configuraciones.

#### Datos devueltos

- `tipo_cambio.valor`
- `tipo_cambio.updated_at`
- `precio_publicado_propiedad`

#### Archivos importantes revisados

- `WEBADMIN/backend/src/modules/configuraciones/configuraciones.repository.ts`
- `WEBADMIN/backend/src/modules/publico/publico.service.ts`
- `WEBPUBLICA/frontend/src/lib/utils/formato.ts`
- `WEBPUBLICA/frontend/src/components/propiedades/TarjetaPropiedadPublica.tsx`
- `WEBPUBLICA/frontend/src/components/propiedades/MapaPropiedadesPublicas.tsx`
- `WEBPUBLICA/frontend/src/app/propiedades/[codigoPublico]/page.tsx`

#### Observaciones para pruebas

- Probar que catalogo muestre USD y Bs.
- Probar que mapa muestre USD y Bs.
- Probar valor por defecto cuando no existe JSON.
- Probar error si la configuracion tiene formato invalido.

### 4.10 Responsive de WEBPUBLICA

#### Funcionalidades reales

- Header publico sticky.
- Menu responsive con boton hamburguesa.
- Grillas adaptables para equipo y propiedades.
- Catalogo en dos columnas en desktop.
- Catalogo a una columna en pantallas menores.
- Mapa publico sticky en desktop.
- Mapa no sticky en pantallas menores a 980px.
- Paneles de filtros se reorganizan a una columna en movil.

#### Flujo principal

1. El visitante navega desde desktop, tablet o movil.
2. CSS Grid y Flexbox adaptan el layout.
3. El header muestra navegacion completa o menu desplegable segun ancho.
4. En mapa desktop, filtros y mapa se distribuyen en columnas.
5. En movil, filtros y resultados pasan a una sola columna.

#### Validaciones o filtros

- No aplica validacion de backend.
- La evidencia esta en CSS y estructura de componentes.

#### Reglas de negocio

- El sitio publico debe ser consultable sin sesion desde navegadores modernos.
- La experiencia movil no debe depender de endpoints distintos.
- El mapa deja de ser fijo en pantallas pequenas para evitar problemas de usabilidad.

#### Datos devueltos

- No devuelve datos propios; usa los datos de inicio, catalogo, mapa y detalle.

#### Archivos importantes revisados

- `WEBPUBLICA/frontend/src/components/layout/EncabezadoPublico.tsx`
- `WEBPUBLICA/frontend/src/styles/layout.css`
- `WEBPUBLICA/frontend/src/styles/inicio.css`
- `WEBPUBLICA/frontend/src/styles/propiedades.css`
- `WEBPUBLICA/frontend/src/styles/asesores.css`
- `WEBPUBLICA/frontend/src/app/layout.tsx`

#### Observaciones para pruebas

- Probar header en desktop y movil.
- Probar catalogo en ancho grande y pequeno.
- Probar mapa sticky en desktop.
- Probar mapa y filtros en una columna en movil.
- Probar que las tarjetas no pierdan datos importantes al reducir ancho.

## 5. Flujos completos importantes

### 5.1 Visitante carga inicio

El visitante entra a `/`. WEBPUBLICA llama `GET /publico/inicio`. El backend devuelve gerencia, asesores y tipo de cambio. El frontend muestra tarjetas de equipo o estados vacios. No se requiere autenticacion.

### 5.2 Visitante filtra catalogo

El visitante entra a `/propiedades`, completa filtros y envia el formulario. Los filtros viajan por query string. El frontend los normaliza y llama `GET /publico/propiedades`. El backend aplica reglas publicas y filtros comerciales. El frontend muestra resultados o estado vacio.

### 5.3 Visitante abre detalle

El visitante hace clic en `Ver mas`. WEBPUBLICA navega a `/propiedades/[codigoPublico]`. El backend busca la propiedad por codigo publico y valida que siga disponible y publica. Si existe, devuelve detalle, galeria y tipo de cambio. Si no existe o ya no es visible, responde 404 y el frontend muestra `not-found`.

### 5.4 Visitante consulta mapa

El visitante abre `/propiedades/mapa`. WEBPUBLICA llama `GET /publico/propiedades/mapa` con filtros. El backend devuelve solo propiedades visibles con coordenadas. Leaflet renderiza marcadores. Si no hay puntos, se muestra estado vacio.

### 5.5 Visitante abre perfil de asesor

El visitante abre `/asesores/[nombreUsuario]`. El backend valida que el usuario exista, este activo y tenga rol `ASESOR`. Devuelve datos publicos y propiedades disponibles donde es colocador. Si no cumple, se muestra 404.

### 5.6 Visitante intenta ver propiedad no disponible o inexistente

El visitante abre una URL de detalle con codigo inexistente, vendido, alquilado, archivado o sin asesor colocador valido. El backend devuelve 404 con mensaje controlado. El frontend llama `notFound()` y muestra la pagina de contenido no disponible.

### 5.7 Visitante usa contacto por WhatsApp

El visitante hace clic en WhatsApp desde perfil, tarjeta gerencial o detalle de propiedad. El frontend genera un enlace `wa.me` con telefono limpio y mensaje codificado. El backend no participa en el envio del mensaje.

## 6. Validaciones y restricciones publicas

- Los endpoints publicos no requieren token porque usan `@Publico()`.
- WEBPUBLICA no envia cookies ni tokens.
- Solo se exponen propiedades activas, no eliminadas y con estado `disponible`.
- Solo se exponen propiedades con usuario colocador de rol `ASESOR`.
- El asesor colocador debe tener usuario activo y empleado activo.
- Los usuarios visibles del equipo deben estar activos, no eliminados y tener empleado activo.
- El equipo publico solo acepta roles `BROKER`, `SECRETARIA` y `ASESOR`.
- El mapa publico solo muestra propiedades con latitud y longitud.
- Los filtros se validan por DTO en backend.
- Los booleanos de filtros se transforman desde query string.
- El catalogo backend soporta paginacion; el frontend actual no muestra controles de paginacion.
- La busqueda publica no expone IDs internos.
- La respuesta no incluye datos de propietarios, clientes, contratos, pagos, documentos ni porcentajes.
- Si no hay resultados, el frontend muestra `EstadoVacio`.
- Si una propiedad o asesor no existe, el frontend muestra pagina no encontrada.
- El tipo de cambio se entrega como lectura, no como edicion publica.

## 7. Funcionalidades reservadas o no implementadas

- No se encontro formulario publico de contacto conectado al backend.
- No se encontro registro ni login de visitantes.
- No se encontro creacion publica de citas desde WEBPUBLICA.
- No se encontro buscador automatico con sugerencias; los filtros se aplican al enviar formulario.
- No se encontro paginacion visual en el catalogo, aunque el backend devuelve metadatos de paginacion.
- No se encontro visualizacion publica de documentos de propiedad.
- No se encontro exposicion publica de propietario.
- No se encontro favoritos, comparador, historial de busqueda ni cuenta de visitante.
- No se encontro endpoint publico separado para tipo de cambio; se entrega dentro de respuestas publicas.
- No se encontro envio de WhatsApp desde backend; solo enlaces externos `wa.me`.
- No se encontro ruta publica independiente de contacto; el contacto esta distribuido en tarjetas y detalle.

## 8. Resumen final para redaccion de historias

| Modulo | Funcionalidades reales | Reglas clave | Candidatos a criterios de aceptacion | Observaciones |
| --- | --- | --- | --- | --- |
| Inicio publico | Muestra gerencia, asesores y estados vacios | Solo usuarios activos con roles publicos permitidos | Cargar inicio, ocultar usuarios inactivos, ordenar gerencia, mostrar estado vacio | Usa `GET /publico/inicio` |
| Equipo visible | Tarjetas de broker, secretaria y asesores | Administrador no aparece; asesores enlazan a perfil | Mostrar tarjeta con foto, iniciales sin foto, WhatsApp con telefono | Gerencia tiene WhatsApp directo si hay telefono |
| Catalogo | Lista propiedades disponibles con tarjetas | Solo propiedades disponibles con colocador ASESOR activo | Listar propiedades, ocultar vendidas, mostrar portada o placeholder, abrir detalle | Backend pagina; frontend no muestra paginacion visual |
| Filtros | Busca por texto, ubicacion, operacion, precio, detalle y amenidades | Filtros se aplican en backend y query string | Filtrar por operacion, ciudad parcial, precio, amenidades, limpiar filtros | Mantiene filtros al alternar catalogo/mapa |
| Mapa publico | Renderiza puntos con Leaflet/OpenStreetMap | Solo propiedades visibles con coordenadas, limite 200 | Mostrar marcador, popup, tooltip, click a detalle, estado vacio | Sticky en desktop, estatico en movil |
| Detalle propiedad | Muestra galeria, descripcion, datos, mapa, asesor y contacto | 404 si propiedad no esta disponible o no es publica | Abrir detalle valido, 404 no disponible, galeria vacia, mapa con/sin coordenadas | No expone propietario ni documentos |
| Perfil asesor | Muestra datos publicos y propiedades del asesor | Solo rol ASESOR activo; propiedades donde es colocador | Abrir asesor valido, 404 para no asesor, estado vacio sin propiedades | Consulta tambien inicio para tipo de cambio |
| WhatsApp | Genera enlaces `wa.me` | Solo si hay telefono, sin envio backend | Validar URL, mensaje generico, mensaje por propiedad, ocultar sin telefono | Flujo gratuito y externo |
| Tipo de cambio | Entrega valor para calcular Bs | Sale de Storage, no editable publicamente | Mostrar USD y Bs, usar valor actualizado, crear default si falta archivo | Se incluye en respuestas publicas |
| Responsive | Header, grillas, filtros y mapa adaptables | CSS Grid/Flexbox y media queries | Probar desktop, tablet, movil, menu hamburguesa, mapa sticky/no sticky | Evidencia en CSS y componentes |
