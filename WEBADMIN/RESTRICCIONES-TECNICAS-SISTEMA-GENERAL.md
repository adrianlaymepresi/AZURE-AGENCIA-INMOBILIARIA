# RESTRICCIONES TECNICAS SISTEMA GENERAL

## Alcance del documento

Este documento resume las restricciones tecnicas del sistema integral de la agencia inmobiliaria.
El alcance contempla tres modulos funcionales y un backend compartido:

- WEBADMIN
- WEBPUBLICA
- MOVIL
- BACKEND CENTRAL

Su finalidad es dejar claro con que tecnologias, arquitectura, plataformas y condiciones tecnicas opera el software.

## 1. Arquitectura general del sistema

1. El sistema utiliza una arquitectura cliente-servidor con un backend unico que concentra autenticacion, reglas de negocio, acceso a datos y exposicion de servicios HTTP.

2. El backend esta implementado con arquitectura modular por dominio y arquitectura en capas.

3. La regla arquitectonica obligatoria del backend es:

`Controller -> DTO -> Service -> Repository -> Supabase`

4. WEBADMIN y WEBPUBLICA son aplicaciones web desacopladas del backend y consumen la API mediante clientes HTTP propios.

5. MOVIL es una aplicacion Flutter desacoplada del backend y consume la misma API central mediante un cliente HTTP propio.

6. La base de datos y el almacenamiento estan centralizados en Supabase, por lo que ningun frontend se conecta de forma directa a la base de datos.

7. El sistema usa una arquitectura compartida de negocio: una sola fuente de datos, una sola API y multiples interfaces de consumo segun el contexto operativo.

## 2. Backend central compartido

### 2.1 Stack tecnico

- NestJS 11
- TypeScript
- Supabase PostgreSQL
- Supabase Storage
- class-validator y class-transformer para DTOs
- bcryptjs para manejo de contrasenias
- helmet para cabeceras de seguridad
- @nestjs/throttler para limitacion basica de solicitudes
- cookie-parser para sesion web

### 2.2 Arquitectura aplicada

1. El backend esta organizado por modulos de dominio como `auth`, `roles`, `empleados`, `usuarios`, `clientes`, `propietarios`, `direcciones`, `propiedades`, `imagenes-propiedad`, `documentos-propiedad`, `pagos`, `visitas`, `configuraciones` y `publico`.

2. La carpeta `common` concentra configuracion, constantes, decoradores, guards, filtros, interceptores, utilidades y la integracion central con Supabase.

3. Las reglas de negocio viven en los `service` y el acceso a datos se encapsula en `repository`.

4. La validacion de entrada se realiza con DTOs y `ValidationPipe` global.

### 2.3 Persistencia y almacenamiento

1. La base de datos operativa es Supabase PostgreSQL.

2. El almacenamiento de archivos usa buckets diferenciados:

- `imagenes-propiedades`
- `imagenes-usuarios`
- `documentos-propiedades`
- `configuraciones`

3. El backend administra tambien la lectura y escritura del tipo de cambio en almacenamiento.

4. Las fechas se persisten en UTC y se transforman para visualizacion operativa en `America/La_Paz`.

### 2.4 Seguridad y sesion

1. WEBADMIN usa autenticacion basada en JWT y cookies HttpOnly.

2. MOVIL usa autenticacion basada en JWT de acceso entregado por la API y conservado en almacenamiento seguro del dispositivo.

3. El backend usa:

- `JwtAuthGuard`
- `RolesGuard`
- decorador de usuario actual
- decorador de roles

4. El backend aplica `helmet`, `throttler`, CORS con credenciales y filtro global de errores.

5. Las contrasenias se almacenan hasheadas y nunca se exponen en texto plano.

### 2.5 Servicios tecnicos obligatorios

1. El backend requiere variables de entorno para:

- JWT
- CORS
- Supabase
- Storage
- Google Maps

2. El backend expone su API bajo el prefijo `/api`.

3. El backend esta preparado para despliegue como servicio HTTP en entorno Node.js compatible con NestJS y Vercel.

## 3. WEBADMIN

### 3.1 Stack tecnico

- Next.js 16 con App Router
- React 19
- TypeScript
- CSS puro
- Cliente API propio basado en `fetch`

### 3.2 Arquitectura aplicada

1. WEBADMIN usa una arquitectura de presentacion desacoplada del backend.

2. El flujo base del frontend es:

`page -> components -> services -> cliente API -> backend`

3. Las vistas administrativas viven en `app`, la UI reutilizable en `components`, el consumo HTTP en `services`, la infraestructura de red en `lib/api`, y los tipos compartidos en `types`.

4. El frontend administrativo no accede directamente a Supabase ni a Storage.

### 3.3 Condiciones tecnicas de funcionamiento

1. WEBADMIN depende de variables publicas para la URL del backend, nombre visible de la aplicacion, zona horaria y configuracion del mapa.

2. Para el modulo de direcciones se requiere una API Key valida de Google Maps y configuracion publica asociada de idioma y region.

3. El navegador debe permitir cookies, JavaScript y solicitudes HTTPS/HTTP hacia el backend autorizado.

4. La sesion administrativa depende de credenciales con `credentials: include`.

5. El frontend administrativo debe poder operar con modales, tablas, formularios, filtros, exportaciones y carga de archivos sin acceso directo al almacenamiento.

### 3.4 Navegadores y plataformas objetivo

1. WEBADMIN esta orientado a navegadores modernos con soporte para JavaScript, `fetch`, CSS Grid y Flexbox.

2. Los navegadores objetivo son:

- Google Chrome estable
- Microsoft Edge estable
- Mozilla Firefox estable
- Safari estable

3. Puede utilizarse desde Windows, macOS, Linux, Android o iOS siempre que se acceda desde uno de los navegadores objetivo.

### 3.5 Restricciones operativas especificas

1. La gestion de direcciones depende de Google Maps para la experiencia completa del mapa.

2. La autenticacion administrativa depende de cookies del navegador, por lo que no debe bloquearse el almacenamiento de cookies del sitio.

3. La carga de imagenes y documentos depende de la disponibilidad del backend y de Supabase Storage.

## 4. WEBPUBLICA

### 4.1 Stack tecnico

- Next.js 16 con App Router
- React 19
- TypeScript
- CSS puro
- Leaflet para mapas publicos

### 4.2 Arquitectura aplicada

1. WEBPUBLICA es un frontend publico desacoplado del backend.

2. El consumo de informacion se realiza mediante funciones de servicio que llaman a los endpoints del modulo `publico`.

3. El renderizado esta organizado por paginas publicas, componentes de catalogo, componentes de asesores y utilidades de formato y filtros.

4. WEBPUBLICA no usa autenticacion para consultar catalogo, equipo, mapas y detalle publico.

### 4.3 Condiciones tecnicas de funcionamiento

1. WEBPUBLICA requiere la variable `NEXT_PUBLIC_API_URL` para consumir el backend compartido.

2. El nombre visible de la aplicacion se obtiene mediante `NEXT_PUBLIC_APP_NOMBRE`.

3. El mapa publico depende de Leaflet y de servicios de mapas basados en OpenStreetMap.

4. La aplicacion consulta datos con estrategia `no-store`, por lo que depende de conectividad activa con la API.

### 4.4 Navegadores y plataformas objetivo

1. WEBPUBLICA esta orientada a navegadores modernos con soporte para JavaScript, `fetch`, CSS Grid, Flexbox y renderizado de mapas.

2. Los navegadores objetivo son:

- Google Chrome estable
- Microsoft Edge estable
- Mozilla Firefox estable
- Safari estable

3. Puede utilizarse desde Windows, macOS, Linux, Android o iOS mientras exista conectividad y soporte del navegador objetivo.

### 4.5 Restricciones operativas especificas

1. Solo deben mostrarse propiedades publicas disponibles y usuarios publicos activos permitidos por negocio.

2. Las funciones de contacto dependen de que el dispositivo tenga acceso a enlaces externos como WhatsApp Web o WhatsApp App.

3. El mapa publico solo puede mostrar inmuebles que tengan coordenadas registradas.

## 5. MOVIL

### 5.1 Stack tecnico

- Flutter
- Dart
- `http` para consumo de API
- `flutter_secure_storage` para sesion
- `geolocator` para ubicacion
- `flutter_map` y `latlong2` para mapas
- `image_picker` y `flutter_image_compress` para foto de perfil
- `pdf`, `path_provider` y `open_filex` para comprobantes
- `url_launcher` para integraciones externas

### 5.2 Arquitectura aplicada

1. MOVIL usa una arquitectura por funcionalidades con separacion en:

- `core`
- `features`
- `data`
- `domain`
- `presentation`

2. La autenticacion, el perfil, las propiedades, el dashboard y las visitas tienen repositorios y servicios propios.

3. La aplicacion movil consume el mismo backend central y no accede directamente a Supabase.

### 5.3 Sistemas operativos y alcance de plataforma

1. El proyecto Flutter contiene targets tecnicos para:

- Android
- iOS
- Web
- Windows
- Linux
- macOS

2. El alcance funcional del modulo MOVIL esta orientado a asesores que operan desde telefono movil.

3. La plataforma prioritaria del producto movil es Android.

4. La estructura del proyecto permite compilar otras plataformas Flutter, pero la operacion de campo con geolocalizacion, camara, galeria, WhatsApp y rutas esta pensada principalmente para dispositivos moviles.

### 5.4 Condiciones tecnicas de funcionamiento

1. MOVIL requiere ejecutar o compilar la app con `API_BASE_URL` configurada mediante `--dart-define`.

2. La app necesita conectividad con el backend para:

- iniciar sesion
- restaurar sesion
- consultar visitas
- registrar citas
- marcar asistencia
- consultar propiedades
- actualizar perfil

3. Para marcar asistencia o calcular rutas, el dispositivo debe tener:

- GPS activo
- permiso de ubicacion concedido
- conectividad a Internet

4. Para actualizar foto de perfil, el dispositivo debe permitir acceso a camara o galeria segun el flujo elegido.

5. Para abrir enlaces externos, el dispositivo debe permitir `url_launcher` y contar con una app o navegador disponible para el destino correspondiente.

### 5.5 Restricciones operativas especificas

1. Solo usuarios con rol `ASESOR` pueden autenticarse en MOVIL.

2. La sesion se almacena mediante almacenamiento seguro del dispositivo.

3. El marcado de asistencia depende de una distancia maxima aproximada de 250 metros respecto a la propiedad.

4. El calculo de rutas depende de servicios gratuitos de mapas y ruteo basados en OpenStreetMap y OSRM.

5. La agenda movil y la asistencia dependen de la zona horaria operativa de Bolivia y de la disponibilidad del backend.

## 6. Variables de entorno y configuracion

### 6.1 Backend

El backend depende, entre otras, de las siguientes variables:

- `NODE_ENV`
- `PUERTO`
- `FRONTEND_URL`
- `FRONTEND_URL_PRODUCCION`
- `JWT_ACCESS_SECRET`
- `JWT_ACCESS_EXPIRES_IN`
- `COOKIE_ACCESS_TOKEN`
- `COOKIE_DOMAIN`
- `COOKIE_SECURE`
- `COOKIE_SAME_SITE`
- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `SUPABASE_STORAGE_BUCKET_IMAGENES`
- `SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS`
- `SUPABASE_STORAGE_BUCKET_DOCUMENTOS`
- `SUPABASE_STORAGE_BUCKET_CONFIGURACIONES`
- `GOOGLE_MAPS_API_KEY`
- `GOOGLE_MAPS_REGION`
- `GOOGLE_MAPS_LANGUAGE`

### 6.2 WEBADMIN

WEBADMIN depende de variables publicas para:

- URL de API
- nombre de aplicacion
- zona horaria
- Google Maps en frontend

### 6.3 WEBPUBLICA

WEBPUBLICA depende de variables publicas para:

- URL de API
- nombre visible de la aplicacion

### 6.4 MOVIL

MOVIL depende de:

- `API_BASE_URL` via `--dart-define`

## 7. Compatibilidad objetivo del sistema

1. Los modulos web deben funcionar en navegadores modernos y actualizados.

2. WEBADMIN y WEBPUBLICA deben poder operar en equipos de escritorio y en navegacion movil mediante navegador compatible.

3. MOVIL debe operar principalmente en dispositivos Android con conectividad, GPS y permisos activos.

4. La experiencia completa del sistema depende de la disponibilidad simultanea de:

- backend central
- Supabase PostgreSQL
- Supabase Storage
- servicios de mapas necesarios segun el modulo

## 8. Despliegue esperado

1. WEBADMIN frontend esta preparado para despliegue web en Vercel.

2. WEBPUBLICA frontend esta preparada para despliegue web en Vercel.

3. El backend NestJS esta preparado para publicarse como API HTTP desacoplada y exponer servicios para ambos frontends web y la app movil.

4. MOVIL no se despliega en Vercel; se distribuye como aplicacion compilada para la plataforma objetivo.
