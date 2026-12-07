# Auditoría técnica integral — Práctica 4.2 — LEGACY PRIME

Primera versión: 24 de noviembre de 2026 (auditoría estática). **Actualización: 25 de noviembre de 2026**, America/La_Paz, después de implementar y ejecutar la estrategia de pruebas. Repositorio: `ProyectoIntegradorAgenciaInmobiliaria`. Rama de trabajo: `dev`; HEAD sin cambios: `5dea053f38a84318bc36a461949fcea56963a656`. **No se hicieron commits, push, merges, resets ni cambios de rama.** Todo el trabajo está en el árbol de trabajo, pendiente de revisión.

**Alcance de esta actualización.** Por autorización expresa se reorganizaron e implementaron pruebas (backend Jest/Supertest con Supabase QA local; Playwright con Chromium en WEBADMIN y WEBPUBLICA), se instalaron solo dependencias de desarrollo, se ejecutaron todas las suites y se corrigió un defecto productivo (D-04). No se crearon Dockerfiles, Compose, workflows de GitHub Actions, Terraform, Ansible ni Cloudflare, ni se hicieron despliegues. Esas secciones (§5, §10–§15, §17–§19) conservan el diseño para la fase siguiente.

Convenciones: **HECHO VERIFICADO** = evidencia local o ejecución registrada en este informe; **INFERENCIA** = consecuencia razonada que requiere validación; **PENDIENTE DE CONFIRMAR** = información no demostrable con estos archivos. Los resultados de ejecución citados son los obtenidos el 25/11/2026 en Windows 11 con Node 24.11.1, npm 11.19.0, Docker Desktop, Supabase CLI 3.4.0, Playwright 1.65.1 y Flutter 3.47.5. **Ninguna prueba se ejecutó contra la base de datos real de LEGACY PRIME ni con credenciales de producción.**

Fuentes: código y lockfiles de `dev`; objetos Git de `main` y `origin/main` disponibles localmente, sin `fetch`; `WEBADMIN/HISTORIAS-USUARIO-SISTEMA-GENERAL.md`, `WEBADMIN/RF-RNF-SISTEMA-GENERAL.md`, `WEBADMIN/RESTRICCIONES-TECNICAS-SISTEMA-GENERAL.md`, `WEBADMIN/BASEDATOSUPABASE.md`; PDF proporcionado por el usuario, `C:/Users/Presi/Desktop/SEXTO SEMESTRE/PROYECTO DE SISTEMAS III/PROYECTO INTEGRADOR DOCUMENTOS LEGACY PRIME/PROYECTO-FINAL-ARANCIBIA-LAYME-VARGAS.pdf` (278 páginas): HU-01–05 en pp. 83–87; HU-06–48 en el anexo B, pp. 190–217. Cuando el código y el PDF difieren, se prioriza el código.

## 1. Resumen ejecutivo

**HECHO VERIFICADO.** Hay tres aplicaciones cliente y un único backend: WEBADMIN (Next.js), WEBPUBLICA (Next.js) y MOVIL (Flutter) consumen la API NestJS de `WEBADMIN/backend`. Esta usa PostgreSQL mediante PostgREST de Supabase y guarda archivos y configuración en Supabase Storage.

**Estado de las pruebas (comparación antes y después):**

| Categoría | Antes (24/11, sin ejecutar) | Después (25/11, ejecutado) | Resultado |
|---|---:|---:|---|
| Unitarias backend | 38 (+1 del controlador) | **556** | 556/556 aprobadas |
| Integración de servicios (con repositorios simulados) | 67 | 67 | 67/67 |
| **Integración con persistencia real** (Supabase QA local) | 0 | **164** | 164/164 |
| Invariantes de concurrencia (persistencia real) | 0 | 2 | **0/2: revelan los defectos D-01 y D-02** |
| E2E de API (Supertest) | 70 (+1 de salud) | **77** | 77/77 |
| Funcionales | 20 | 20 | 20/20 |
| No funcionales | 23 | 24 | 24/24 |
| **E2E de navegador WEBADMIN** (Playwright + Chromium) | 0 | **39** | 39/39 (dos rondas completas) |
| **E2E de navegador WEBPUBLICA** (Playwright + Chromium) | 0 | **21** | 21/21 |
| Continuidad SSR WEBPUBLICA (`node:test`) | 14 | 14 | 14/14 |
| Flutter | 5 | 5 | 5/5 |
| **Total** | 239 | **989** | 987 aprobadas; 2 fallan por defectos reales documentados |

**Cobertura del backend** (una sola ejecución consolidada de 908 casos, sin promediar): sentencias **99.64 %** (4191/4206), ramas **91.85 %** (2707/2947), funciones **99.66 %** (888/891), líneas **99.62 %** (4014/4029). Antes: 49.78 / 34.65 / 37.14 / 49.36 %. Solo unitarias: 76.5 / 80.89 / 77.77 / 77.14 % (antes 19.8 / 16.22 / 16.61 / 19.26 %). No se llegó al 100 %. Lo que falta se detalla en §6.4.

Hallazgos principales:

- **Defectos de negocio detectados por las pruebas nuevas** (§8.1): D-01 permite dos contratos operativos simultáneos sobre la misma propiedad; D-02 permite dos visitas solapadas simultáneas para el mismo asesor o propiedad; D-05 hace que el alta de usuarios desde WEBADMIN siempre devuelva 400, porque el formulario propone una contraseña inicial que el DTO rechaza; D-03 es latente (`soloActivos=false` se interpreta como `true`). **D-04** (reordenamiento de imágenes con identificadores repetidos) **se corrigió** con un cambio de una línea y tiene pruebas de regresión.
- Las suites antiguas se conservaron y se reubicaron. `test/practica-3-2` ya no existe: su contenido está en `test/unitarias`, `test/integracion/servicios`, `test/e2e/api`, `test/funcionales` y `test/no-funcionales`, con configuraciones y scripts inequívocos.
- La integración real usa un **Supabase local efímero** (CLI 3.4.0 en Docker, puertos 55421/55422) con el esquema documental de `BASEDATOSUPABASE.md` y buckets `qa-*`. Guardias de código abortan ante cualquier destino no local o coincidente con el `.env` operativo. Al terminar cada ejecución quedaron cero filas residuales.
- `dev` sigue sin Docker/Compose/workflows/IaC. `main` conserva el despliegue P33 (§5). Siguen vigentes las incompatibilidades de URL admin, `standalone` y cookies (§5, §16).
- Producción fuerza cookies `Secure` + `SameSite=None`. Las pruebas E2E usan `NODE_ENV` distinto de producción y `localhost` para todo, para que las cookies `Lax` funcionen sin HTTPS. No se debilitó ningún mecanismo de seguridad: Helmet, CORS, guards y Throttler siguen activos en los E2E, y el Throttler se verifica explícitamente (§6).
- `WEBADMIN/USUARIOS.md` contiene información de acceso versionada (R04): no se usó ni se reprodujo.
- Siguen pendientes las pruebas Flutter nativas (`integration_test`). La API móvil sí quedó cubierta con persistencia real (§7).

## 2. Estructura real del repositorio

| Ruta verificada | Responsabilidad / observaciones |
|---|---|
| `WEBADMIN/backend/src` | 170 archivos; NestJS: controladores, servicios, repositorios, DTO, guards, configuración y utilidades |
| `WEBADMIN/backend/test/{unitarias,integracion,e2e,funcionales,no-funcionales}` | Suites Jest por categoría (antes `test/practica-3-2`, eliminada tras reubicar su contenido); configuraciones `test/jest-*.json` |
| `WEBADMIN/backend/test/soporte` | Helpers, cliente Supabase falso, entorno QA (`qa/`) y Supabase QA local (`supabase-qa/`) |
| `WEBADMIN/frontend/test`, `WEBPUBLICA/frontend/test/e2e` | Playwright + Chromium (configuración `playwright.config.ts` en cada frontend) |
| `WEBADMIN/frontend/src` | 158 archivos; App Router, componentes, contexto, servicios, utilidades y estilos |
| `WEBPUBLICA/frontend/src` | 44 archivos; App Router y consumo servidor de API pública |
| `WEBPUBLICA/frontend/test/continuidad-publica.test.mjs` | Next real + API HTTP ficticia, sin navegador |
| `MOVIL/app_agencia_movil/lib` | 50 archivos; `core` y `features` para auth, perfil, visitas, propiedades, dashboard y notificaciones |
| `MOVIL/app_agencia_movil/test` | Dos archivos Dart; reglas de asistencia y humo de widget (sin cambios) |
| `CORRER-TODAS-LAS-PRUEBAS.md` y `*/test/CORRER-PRUEBAS.md` | Guías de ejecución verificadas (25/11/2026) |
| `MOVIL/app_agencia_movil/android` | Gradle, permisos, clave Maps inyectada y firma debug incluso en release |
| `MOVIL/app_agencia_movil/{ios,macos,linux,windows,web}` | Plataformas Flutter generadas; existencia no implica validación ni despliegue de cada una |
| `INICIAR-TODOS-LOCAL.md`, `MOVIL/CORRER-LOCAL.md`, `MOVIL/CARGAR-APK-BACKEND.md` | Arranque local, dispositivos y APK; referencias anteriores a Render |
| `WEBPUBLICA/INFO-WEBPUBLICA-BACKEND-ACTUAL.md` | Documentación de consumo de la API central |
| `WEBADMIN/frontend/AGENTS.md`, `WEBPUBLICA/frontend/AGENTS.md` | Advierten consultar documentación de la versión instalada antes de implementar cambios Next |

No hay monorepo npm con workspace raíz: hay tres proyectos npm independientes, cada uno con `package-lock.json`, y un proyecto Flutter con `pubspec.lock`. No se inventa un `npm ci` raíz. Las dependencias, `.next`, `dist`, `.dart_tool`, builds Android y `.git` se excluyeron de inventarios de código y casos. Una enumeración indiscriminada inicial encontró rutas largas de artefactos Android inaccesibles; se continuó sobre fuentes y archivos versionados, sin interpretar ese problema como defecto del código.

### Versiones verificadas

| Componente | Declaración / resolución | Evidencia y límite |
|---|---|---|
| Node/npm requeridos | Node `>=20.9.0`, npm `>=10.0.0` | Los tres `package.json`; mínimos, no versión fijada |
| Node/npm del equipo | Node `24.11.1`, npm `11.19.0` | Diagnóstico `--version`; no garantizan CI |
| NestJS | `^11.0.1` → `11.1.19` para core | `WEBADMIN/backend/package-lock.json` |
| Supabase JS | `^2.104.0` → `2.104.0` | Lock backend |
| Jest / ts-jest / Supertest | `30.3.0` / `29.4.9` / `7.2.2` | Lock backend; comprobar compatibilidad en ejecución, no inferir fallo solo por mayores distintos |
| TypeScript | `5.9.3` resuelto en los tres npm | Lockfiles |
| Next administrativo | `16.2.4` | Manifest y lock |
| Next público | `16.2.6` | Manifest y lock; no igualar versiones durante la auditoría |
| React / React DOM | `19.2.4` en ambas webs | Manifest y lock |
| Dart solicitado | `^3.11.5`; lock `>=3.11.5 <4.0.0` | `pubspec.yaml`, `pubspec.lock` |
| Flutter compatible según lock | `>=3.38.4` | No es un pin de SDK |
| Flutter/Dart local | `3.47.5` / `3.13.4`, stable | Lectura de `C:/Users/Presi/Documents/flutter/bin/cache/flutter.version.json`, sin ejecutar Flutter ni actualizar cachés |
| Android Java | 17 | `android/app/build.gradle.kts`; compile/min/target SDK delegados al SDK Flutter |

Dependencias relevantes: Nest Config, Throttler, Express, class-validator/transformer, Helmet, cookie-parser, bcryptjs; no ORM ni SDK de Supabase Auth para login. WEBADMIN usa lucide-react; WEBPUBLICA Leaflet. Flutter usa HTTP, secure storage, geolocator, google_maps_flutter, flutter_map, notificaciones locales, image picker/compress, PDF y url_launcher. El JWT está implementado localmente con HMAC en `common/utils/jwt.util.ts`.

## 3. Arquitectura del sistema

### Arranque y conexiones

| Servicio | Entrada / comandos existentes | Puerto / dependencia |
|---|---|---|
| API | `WEBADMIN/backend/src/main.ts`; `npm run start:dev`; build `npm run build` (`nest build`); producción `npm run start:prod` (`node dist/src/main`) | `PUERTO`, luego `PORT`, defecto 3001; Supabase externo y variables obligatorias |
| Web administrativa | `WEBADMIN/frontend/src/app/layout.tsx`; `npm run dev`, `npm run build`, `npm start` | Next 3000 por defecto; navegador consume API |
| Web pública | `WEBPUBLICA/frontend/src/app/layout.tsx`; `npm run dev`, build y start | Scripts fijan 3002; servidor Next consume API |
| Móvil | `MOVIL/app_agencia_movil/lib/main.dart` → `app.dart`; `flutter run --dart-define=API_BASE_URL=...` | Cliente Android, sin puerto servidor; API HTTPS accesible desde dispositivo |

`tsconfig.json` del backend emite en `dist`; existe un artefacto previo `dist/src/main.js`, no `dist/main.js`. Esto respalda la ruta del script, pero el próximo build limpio debe comprobarla: no se generó ni certificó ese artefacto. `tsconfig.build.json` excluye tests. Ambos Next actuales tienen configuración vacía, sin `basePath`, rewrites ni standalone.

Flujo: navegador administrativo → API `/api` → servicios → repositorios → Supabase. Navegador público → Next (SSR, `server-only`) → API `/api/publico` → Supabase. Móvil → API `/api/auth/movil`, `/api/visitas/movil`, `/api/propiedades/movil` → mismos servicios y datos. Storage entrega imágenes públicas y descargas firmadas. No se identificaron WebSockets de aplicación; no confundir la recarga en desarrollo de Next con un servicio WebSocket del negocio.

### Módulos y endpoints

Todos los controladores siguientes están en `WEBADMIN/backend/src/modules/<módulo>/<módulo>.controller.ts`; comparten prefijo global `/api` configurado por `src/configurar-aplicacion.ts`. Cada módulo tiene service y repository; los contratos están dentro de `pagos`, no en un backend o módulo independiente.

| Módulo | Rutas principales verificadas | Acceso |
|---|---|---|
| `auth` | `/auth/iniciar-sesion`, `/auth/refrescar`, `/auth/cerrar-sesion`, `/auth/perfil`; `/auth/movil/iniciar-sesion`, `/auth/movil/refrescar`, `/auth/movil/perfil`; foto/cambio de contraseña web y móvil; restablecimiento de otro usuario | Login/refresh públicos con validación de credenciales; perfil protegido; permisos adicionales en servicios |
| `roles` | `/roles`, `/roles/:id` | Lectura ADMINISTRADOR/BROKER; escritura ADMINISTRADOR |
| `empleados` | CRUD y `/:id/archivar`, `/:id/reactivar` | ADMINISTRADOR/BROKER |
| `usuarios` | CRUD, archivo y reactivación | Lectura roles web; escrituras ADMINISTRADOR/BROKER |
| `clientes`, `propietarios` | CRUD, archivo, reactivación | Roles WEBADMIN |
| `direcciones` | `/direcciones`, `/:id`, `/mapa/buscar`, `/mapa/reversa`, `/mapa/referencias` | Roles WEBADMIN |
| `propiedades` | CRUD operativo, `/copias`, `/:id/detalle`, archivo/reactivación; `/movil` | Web; listado móvil exclusivo ASESOR |
| `imagenes-propiedad` | `/propiedades/:idPropiedad/imagenes`, portada y reordenación | Web |
| `documentos-propiedad` | `/propiedades/:idPropiedad/documentos`, `/:idDocumento/descarga` | Web |
| `pagos` | `/pagos` = contratos; `/:idContrato/cuotas`; `/:idContrato/cuotas/:idPago/anular` | Web |
| `visitas` | `/visitas`, opciones, disponibilidad, dashboard, confirmar/cancelar/realizar/inasistencias/reactivar; `/movil`, `/movil/hoy`, `/movil/calendario`, `/movil/disponibilidad`, `/movil/:idCita/asistencia` | Web y ASESOR separados por decoradores; propiedad de citas validada en servicio |
| `configuraciones` | `/configuraciones/tipo-cambio` GET/PATCH | Web |
| `reportes` | `/reportes/ventas` | Web; componente adicional que debe conservarse aunque no tenga HU exclusiva |
| `publico` | `/publico/inicio`, `/publico/asesores/:nombreUsuario`, `/publico/propiedades`, `/publico/propiedades/mapa`, `/publico/propiedades/:codigoPublico` | `@Publico()` |
| AppController | `/salud` | Salud pública, estado del proceso; no verifica conexión ni integridad de DB |

Rutas UI administrativa bajo `src/app/(admin)`: dashboard, clientes, configuraciones, direcciones, empleados, pagos y detalle `[id]`, propiedades y galerías/documentos `[id]`, propietarios, reportes, roles, usuarios, visitas y no-autorizado. El grupo `(admin)` **no añade `/admin`** al URL. Existen `/login` y `/`. UI pública: `/`, `/propiedades`, `/propiedades/mapa`, `/propiedades/[codigoPublico]`, `/asesores/[nombreUsuario]`.

### Autenticación, persistencia y servicios externos

`src/app.module.ts` registra guards globales Throttler (120 por 60 segundos), JwtAuthGuard y RolesGuard. El helper E2E no monta Throttler. `configurarAplicacion` activa Helmet, cookie-parser, whitelist/forbidNonWhitelisted/transform de DTO, filtro de excepciones e interceptor de respuesta. CORS habilita credenciales, orígenes localhost 3000/3002, dos dominios Vercel anteriores y los orígenes configurables. No hay `trust proxy` explícito: revisar la identidad IP de Throttler tras Nginx/Cloudflare y confiar solo en proxies conocidos.

WEBADMIN envía `credentials: include`; deduplica refresh concurrente y redirige a `/login` tras 401 persistente (`src/lib/api/cliente-api.ts`). Móvil envía Bearer y guarda tokens en FlutterSecureStorage; su cliente también deduplica refresh. La autorización efectiva está en API, no solo en menús/contexto React. `JwtAuthGuard` verifica firma y expiración, pero no consulta si el usuario fue desactivado en cada petición. `cerrarSesion` borra cookies; no revoca un token copiado. Refresh genera otro par sin un registro de rotación/revocación ni límite absoluto de sesión demostrado. Son brechas a probar, no prueba de explotación.

`SupabaseService.cliente` crea perezosamente un cliente con `SUPABASE_SECRET_KEY`, sin persistir sesión ni auto-refresh. Los usuarios de negocio son propios: tablas `rol`, `empleado`, `usuario`, `cliente`, `propietario`, `direccion`, `propiedad`, `detallepropiedad`, `imagenpropiedad`, `documentopropiedad`, `citavisita`, `contratooperacion`, `pago`, documentadas en `WEBADMIN/BASEDATOSUPABASE.md`. Ese SQL no demuestra el esquema activo, RLS, triggers ni políticas de buckets. No hay migraciones reproducibles de Supabase identificadas en `dev`.

Storage incluye imágenes de inmueble, fotos de usuario, documentos y **configuración JSON** (`configuraciones/configuraciones.repository.ts`, `configuraciones/sistema.json`). Si no existe el objeto, su lectura puede crearlo. Documentos usan `createSignedUrl(...,120,...)`; comprobar bucket privado, porque también se construye una URL pública en el servicio. Límites de aplicación: imagen 300 KiB, foto móvil 1 MiB, documento 5 MiB (`common/utils/archivos.util.ts`). Los archivos viajan en memoria: limitar también multipart/proxy para proteger RAM. La validación mira MIME declarado/tamaño, sin comprobación de firma binaria demostrada.

Google Maps: cargadores JS en ambas webs, búsqueda/reversa en `direcciones-mapa.service.ts`, SDK Android por manifest placeholder. Alternativas OSM/Nominatim, tiles OSM y OSRM para rutas móvil (`lib/core/config/app_config.dart`, `map_search_client.dart`, `map_route_client.dart`). Contacto público por enlaces WhatsApp; no hay servidor de mensajería necesario. Las notificaciones Flutter son locales; los metadatos de icono Firebase del manifest no prueban un backend FCM. Referencias anteriores verificadas: webs `legacy-prime-webadmin.vercel.app`, `legacy-prime-webpublica.vercel.app` y API `legacy-prime-backend.onrender.com/api`; no se comprobó disponibilidad.

## 4. Matriz de variables

Solo nombres, nunca valores reales de archivos de entorno. `B` = build; `R` = runtime. En evidencia, `CE` = `WEBADMIN/backend/src/common/config/configuracion.entorno.ts`; `VE` = `.../esquema.entorno.ts`; `A` = `WEBADMIN/frontend/src`; `P` = `WEBPUBLICA/frontend/src`; `M` = `MOVIL/app_agencia_movil`.

| Variable | Componente | Finalidad | Build/Runtime | Secret/Variable | Obligatoria | Evidencia |
|---|---|---|---|---|---|---|
| `NODE_ENV` | Backend/Next | Modo y cookies | B/R | Variable | Definir por ambiente | CE; cookies.util.ts |
| `PUERTO` | Backend | Puerto prioritario | R | Variable | No, defecto | CE/main.ts |
| `PORT` | Backend/Next standalone | Puerto alternativo/backend; servidor Next | R | Variable | Configurar Docker | CE; propuesta standalone |
| `FRONTEND_URL` | Backend | Origen permitido principal | R | Variable | Configurar despliegue | CE/configurar-aplicacion.ts |
| `FRONTEND_URL_PRODUCCION` | Backend | Origen adicional | R | Variable | Opcional | CE |
| `FRONTEND_URLS` | Backend | Orígenes separados por comas | R | Variable | Opcional | CE/configurar-aplicacion.ts |
| `JWT_ACCESS_SECRET` | Backend | Firma access JWT | R | **Secret** | Sí | CE/VE |
| `JWT_REFRESH_SECRET` | Backend | Firma refresh; diferente al access | R | **Secret** | Sí | CE/VE |
| `JWT_ACCESS_EXPIRES_IN` | Backend | Duración acceso | R | Variable | No, defecto | CE |
| `JWT_REFRESH_EXPIRES_IN` | Backend | Duración refresh | R | Variable | No, defecto | CE |
| `COOKIE_ACCESS_TOKEN` | Backend | Nombre cookie acceso | R | Variable | No, defecto | CE |
| `COOKIE_REFRESH_TOKEN` | Backend | Nombre cookie refresh | R | Variable | No, defecto | CE |
| `COOKIE_DOMAIN` | Backend | Dominio cookie | R | Variable | Opcional; ignorado producción | CE/cookies.util.ts |
| `COOKIE_SECURE` | Backend | Secure fuera de producción | R | Variable | Opcional; producción fuerza true | CE/cookies.util.ts |
| `COOKIE_SAME_SITE` | Backend | SameSite fuera de producción | R | Variable | Opcional; producción fuerza none | CE/cookies.util.ts |
| `SUPABASE_URL` | Backend | Endpoint del proyecto | R | Variable restringida | Sí | CE/VE |
| `SUPABASE_SECRET_KEY` | Backend | Acceso privilegiado Supabase | R | **Secret** | Sí | CE/VE/SupabaseService |
| `SUPABASE_STORAGE_BUCKET_IMAGENES` | Backend | Imágenes de inmueble | R | Variable | Sí | CE/VE |
| `SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS` | Backend | Fotos de perfil | R | Variable | Sí | CE/VE |
| `SUPABASE_STORAGE_BUCKET_DOCUMENTOS` | Backend | Documentos privados | R | Variable | Sí | CE/VE |
| `SUPABASE_STORAGE_BUCKET_CONFIGURACIONES` | Backend | Tipo de cambio en JSON | R | Variable | Sí | CE/VE |
| `GOOGLE_MAPS_API_KEY` | Backend/Android | Geocodificación/SDK Android | R backend; B APK | **Secret backend**; clave restringida extraíble en APK | Sí backend actualmente | CE/VE; M/android/app/build.gradle.kts |
| `GOOGLE_MAPS_REGION` | Backend | Región Maps | R | Variable | No | CE |
| `GOOGLE_MAPS_LANGUAGE` | Backend | Idioma Maps | R | Variable | No | CE |
| `OPEN_STREET_MAP_NOMINATIM_URL` | Backend | Servicio OSM | R | Variable | No | CE |
| `OPEN_STREET_MAP_USER_AGENT` | Backend | Identificación Nominatim | R | Variable | No | CE |
| `NEXT_PUBLIC_API_URL` | Ambas webs | Base API con `/api` | **B**; acceso servidor público también | Variable | Pública exige; admin tiene fallback local | A/P `lib/api/cliente-api.ts` |
| `NEXT_PUBLIC_APP_NOMBRE` | Web pública | Marca/título | B | Variable | No | P/app/layout.tsx, lib/constants/empresa.ts; presente en env admin pero sin consumo encontrado |
| `NEXT_PUBLIC_ZONA_HORARIA` | Web admin | Presentación temporal | B | Variable | No | A/components/layout/Encabezado.tsx, lib/utils/fechas.ts; en env público sin consumo encontrado |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Ambas webs; fallback Android | Maps JS | B | Pública restringida; puede guardarse como Secret de entrega | Condicional para Google | A/P lib/utils/google-maps.ts; Gradle |
| `NEXT_PUBLIC_GOOGLE_MAPS_REGION` | Ambas webs | Región Maps JS | B | Variable | No | A/P lib/utils/google-maps.ts |
| `NEXT_PUBLIC_GOOGLE_MAPS_LANGUAGE` | Ambas webs | Idioma Maps JS | B | Variable | No | A/P lib/utils/google-maps.ts |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Ambas webs | ID mapa | B | Variable | Condicional | A/MapaSelectorDireccion.tsx; P/MapaPropiedadesPublicas.tsx, MapaUbicacionPropiedad.tsx |
| `NEXT_PUBLIC_OPEN_STREET_MAP_TILE_URL` | Web admin | Plantilla tiles | B | Variable | No | A/components/mapa/MapaSelectorDireccionOsm.tsx |
| `API_BASE_URL` | Flutter | Base API, incluye `/api` | B (`--dart-define`) | Variable | Sí para operar | M/lib/core/config/app_config.dart |
| `PUBLICO_TEST_FRONTEND` | Test público | Ruta del Next a iniciar | Test R | Variable local | No | test/continuidad-publica.test.mjs |
| `NEXT_DIST_DIR` | Ambas webs | Carpeta de build alternativa (pruebas: `.next-e2e`) | B/R | Variable | No; por defecto `.next` | next.config.ts (añadido 25/11) |
| `QA_*`, `E2E_*` | Pruebas | Destino Supabase QA, puertos y opciones de ejecución de pruebas | Test R | Variables locales; ningún secreto de producción | No | `CORRER-TODAS-LAS-PRUEBAS.md` §5 |
| `NEXT_TELEMETRY_DISABLED` | Next/test | Desactivar telemetría | B/R | Variable | Recomendado CI | Test público; Dockerfiles de main |
| `HOSTNAME` | Next standalone futuro | Escuchar interfaces contenedor | R | Variable | Definir | Dockerfiles de main |

Existen tres `.env` locales (backend y ambas webs); se inspeccionaron **solo sus nombres de variables**. `git ls-files` no los incluye en `dev`. No hay ejemplos `.env` actuales en esos proyectos. Los `.gitignore` Next excluyen `.env*`, por lo que habrá que exceptuar expresamente ejemplos sin secretos. Esto no acredita que nunca hubiera secretos en el historial Git completo.

**NEXT_PUBLIC y Docker.** Next sustituye referencias públicas durante build; un `docker run -e` posterior no cambia lo ya incorporado. En WEBPUBLICA el cliente es `server-only`, pero la referencia directa sigue usando un nombre público: no asumir configuración runtime mutable. Proponer `API_INTERNAL_URL` **nuevo, no implementado**, solo servidor, para `http://backend:3001/api`; nunca usar DNS Docker en JS del navegador. Admin puede conservar URL absoluta estable como cambio mínimo, o adaptar `new URL` con base de navegador para `/api` y permitir imagen reutilizable. Maps públicos no son secretos recuperables: restringir por API y origen; usar clave distinta en backend y Android. [Next: variables de entorno](https://nextjs.org/docs/app/guides/environment-variables).

## 5. Inventario Docker y Compose

### Estado por rama y reutilización

**HECHO VERIFICADO:** en `dev` no están Dockerfiles, Compose, Nginx ni workflows. En `main` y referencia local `origin/main` existe `.github/workflows/docker-publish.yml`. Se inspeccionaron por `git show`, sin cambiar de rama:

- Dockerfiles en `WEBADMIN/backend`, `WEBADMIN/frontend`, `WEBPUBLICA/frontend` y `deploy/nginx`.
- `deploy/compose.yml`, `deploy/compose.build.yml`, `deploy/desplegar.sh`, `deploy/instalar-docker-ubuntu.sh`, `deploy/.env.example`, `deploy/backend.env.example`, `deploy/nginx/default.conf`, `deploy/nginx/proxy-common.conf` y `.dockerignore`.
- Dockerfiles Node 22 bookworm-slim, multi-stage y `USER node`; backend comprueba `dist/src/main.js`; Next copia standalone/static/public. No se ejecutaron ni evaluaron tamaños reales.
- Compose publica gateway 80 y 8080, guarda logs con rotación, usa `unless-stopped`, `init`, healthchecks y espera backend sano. No incluye PostgreSQL.
- `deploy/desplegar.sh` usa `config --quiet`, pull, `up -d --wait` y `nginx -t`: patrón reutilizable. El instalador sale si Docker existe sin reparar Compose ausente; sustituir por convergencia Ansible.

**Incompatibilidades concretas:** el admin de `main` acepta `/api` mediante base de URL, el de `dev` no; cookies configurables de `main` difieren de las forzadas en `dev`; ambas configuraciones Next actuales no generan standalone. `main` contiene además `src/common/utils/cookies.util.spec.ts` (3 casos), no presente en `dev`; uno espera HTTP de producción con override, comportamiento que `dev` no ofrece. No sumar esos casos al inventario actual ni restaurarlos sin reconciliar el contrato.

### Arquitectura objetivo propuesta

| Servicio | Imagen propia | Interno propuesto | Build / ejecución | Healthcheck |
|---|---|---|---|---|
| `backend` | `agencia-backend:<sha>` | 3001 | npm ci; nest build; runtime npm ci --omit=dev; `node dist/src/main.js` | GET `/api/salud`; liveness, no readiness DB |
| `admin` | `agencia-admin:<sha>` | 3000 | Next standalone; `node server.js` | GET `/login` |
| `publica` | `agencia-publica:<sha>` | 3000 con standalone explícito | Next standalone; `node server.js` | GET `/icon.svg` y comprobación funcional separada |
| `gateway` | `agencia-gateway:<sha>` | 80/443; 8080 interno opcional demo | Nginx y configuración versionada | `/nginx-health` + `nginx -t` |
| `cloudflared` | Oficial fijada por versión/digest, si túnel | Saliente | Named Tunnel o dos Quick Tunnels | Estado del túnel + HTTP exterior |

Dos contenedores pueden escuchar 3000 sin conflicto. Los scripts actuales de pública usan 3002: **el cambio a 3000 aplica al futuro standalone, no al script actual**. En local sin contenedores mantener 3000/3001/3002.

Solo gateway publica puertos. Backend y Next comparten red bridge con salida a Supabase/Maps; no usar `internal: true` sin una segunda red de salida. `depends_on: service_healthy` ordena el arranque inicial, no resuelve caídas posteriores ni reinicia dependientes automáticamente. `restart: unless-stopped`, límites razonados de RAM, cierre SIGTERM y logs rotados. Volúmenes para certificados/configuración del túnel y, si resulta necesario, caché Next; no volumen DB ni archivos de usuarios en VM. Configuración backend en archivo externo con modo 0600, montaje de solo lectura o env_file; recordar que los administradores Docker pueden inspeccionar el entorno.

Builds sin copiar `.env`, claves, node_modules, dist/.next, APK, Git o logs. Multi-stage con imágenes base fijadas y usuario sin privilegios; Nginx también debe endurecerse o usar variante no privilegiada con puertos adaptados. No poner credenciales en ARG/ENV de imagen, capas, caches o labels. Los únicos build args son configuración pública. Reusar base Debian slim de main facilita dependencias nativas Next; medir tamaño y vulnerabilidades después, sin afirmar resultados ahora. El APK es un artefacto cliente: no contenedor servidor. Compilar en CI con Flutter fijado, JDK 17, SDK Android y `flutter build apk --release --dart-define=API_BASE_URL=...`; publicar `build/app/outputs/flutter-apk/app-release.apk`. Actualmente release firma con debug; separar demo de distribución formal.

Rutas futuras exactas: reutilizar los cuatro `Dockerfile` de main y sus `.dockerignore`; raíz `compose.yaml` para ejecución y `compose.build.yaml` para build local; `deploy/nginx/default.conf`, `deploy/nginx/proxy-common.conf`; raíz `.env.example`, `deploy/backend.env.example`, y ejemplos de cada proyecto web. Consolidar los Compose P33 en estas rutas y actualizar scripts, sin mantener dos configuraciones divergentes. Inventario completo en §17.

## 6. Inventario, resultados y cobertura de pruebas

### 6.1 Estructura implementada

| Ruta | Contenido | Configuración / script |
|---|---|---|
| `WEBADMIN/backend/test/unitarias/` | 34 archivos; reglas de servicios, DTO, guards, utilidades, repositorios con cliente Supabase falso (`test/soporte/supabase-falso.ts`), bootstrap (`main`) y `AppController` | `test/jest-unitarias.json`; `npm test` = `npm run test:unitarias` |
| `WEBADMIN/backend/test/integracion/servicios/` | 20 archivos de la antigua práctica 3.2: servicio real con repositorios simulados (se mantienen como regresión de servicio) | `test/jest-integracion.json`; `npm run test:integracion` |
| `WEBADMIN/backend/test/integracion/persistencia/` | 10 archivos: Nest real (módulos, servicios, repositorios, guards, pipes) contra Supabase QA local; datos releídos tras cada operación | `test/jest-integracion-real.json`; `npm run test:integracion:real` (`--runInBand`) |
| `WEBADMIN/backend/test/integracion/invariantes/` | 2 archivos de concurrencia real | `test/jest-invariantes.json`; `npm run test:invariantes` (fuera de `test:ci` mientras D-01 y D-02 sigan abiertos) |
| `WEBADMIN/backend/test/e2e/api/` y `test/e2e/salud/` | 20 archivos Supertest de la práctica 3.2 + salud con `AppModule` completo (Helmet, CORS permitido y denegado, 401, 404, Throttler 120 → 429) | `test/jest-e2e.json`; `npm run test:e2e` |
| `WEBADMIN/backend/test/funcionales/` | 6 archivos | `test/jest-funcionales.json` |
| `WEBADMIN/backend/test/no-funcionales/` | 11 archivos (micropruebas simuladas; **no** son carga real) | `test/jest-no-funcionales.json` |
| `WEBADMIN/backend/test/soporte/` | Helpers anteriores + `qa/` (entorno y guardias QA, app QA, sesión, reloj, semilla E2E, limpieza, servidor backend QA) + `supabase-qa/` (config CLI y migración del esquema documental) | `npm run qa:supabase:iniciar / estado / detener`, `npm run qa:limpiar` |
| `WEBADMIN/frontend/test/e2e/` | 7 archivos Playwright, 39 casos | `playwright.config.ts`; `npm run test:e2e` |
| `WEBPUBLICA/frontend/test/e2e/` | 2 archivos Playwright, 21 casos + proxy de fallos SSR | `playwright.config.ts`; `npm run test:e2e`; `npm run test:ci` añade la continuidad SSR |
| `WEBPUBLICA/frontend/test/continuidad-publica.test.mjs` | Preexistente, sin cambios | `npm run test:publico` |
| `MOVIL/app_agencia_movil/test/` | Preexistentes, sin cambios | `flutter test` |

Documentación de ejecución verificada: `WEBADMIN/backend/test/CORRER-PRUEBAS.md`, `WEBADMIN/frontend/test/CORRER-PRUEBAS.md`, `WEBPUBLICA/frontend/test/CORRER-PRUEBAS.md`, `MOVIL/app_agencia_movil/test/CORRER-PRUEBAS.md` y `CORRER-TODAS-LAS-PRUEBAS.md` en la raíz.

### 6.2 Resultados de ejecución (25/11/2026)

Cada categoría se ejecutó por separado y la ejecución completa se repitió (dos rondas idénticas para el backend). No hubo pruebas omitidas (`skip`, `only` o `todo`). Los conteos salen de los resúmenes de Jest, Playwright, `node:test` y Flutter, no del inventario estático.

| Comando | Casos | Aprobados | Fallidos | Tiempo aprox. | Observaciones |
|---|---:|---:|---:|---|---|
| `npm run test:unitarias` | 556 | 556 | 0 | 8 s | Sin red, sin DB |
| `npm run test:integracion` | 67 | 67 | 0 | 7 s | Repositorios simulados |
| `npm run test:integracion:real` | 164 | 164 | 0 | 33 s | Supabase QA local; 0 residuos |
| `npm run test:invariantes` | 2 | 0 | **2** | 6 s | Fallo esperado: defectos D-01 y D-02 (falló en todas las repeticiones) |
| `npm run test:e2e` | 77 | 77 | 0 | 8 s | |
| `npm run test:funcionales` | 20 | 20 | 0 | 5 s | |
| `npm run test:no-funcionales` | 24 | 24 | 0 | 4 s | |
| `npm run test:ci` (backend) | 908 | 908 | 0 | 61 s | exit 0 |
| `npm run test:cobertura` | 908 | 908 | 0 | 87 s | Cobertura consolidada (§6.3) |
| WEBADMIN `npm run test:e2e` | 39 | 39 | 0 | 9.5 min (con build) / 9.2 min (reutilizando build) | Chromium headless, build de producción |
| WEBPUBLICA `npm run test:e2e` | 21 | 21 | 0 | 29 s (con build) / 16 s (reutilizando build); dos rondas | Chromium headless |
| WEBPUBLICA `npm run test:publico` | 14 hojas | 14 | 0 | 17 s | Preexistente |
| `flutter test` | 5 | 5 | 0 | 8 s | Preexistente |

**Hallazgo de ejecución corregido en las pruebas (no en el producto):** la primera ejecución completa de WEBADMIN dio 33/39. Los 6 fallos se debieron a respuestas **429** del Throttler productivo (120 solicitudes / 60 s / IP): toda la suite sale de una sola IP local. Cada archivo pasaba por separado. Tras el ajuste, dos rondas completas dieron 39/39. La dosificación alarga la suite (≈ 9.5 min frente a ≈ 2.2 min sin ella) porque el límite productivo impone el ritmo. No se desactivó ni se modificó el Throttler. El fixture `WEBADMIN/frontend/test/soporte/fixtures.ts` dosifica las solicitudes del navegador a la API QA (máximo 100 por ventana deslizante de 60 s; antes de cada caso espera a tener margen para 50 solicitudes), y la ventana se persiste en `test-results/.qa-e2e/` para sobrevivir a reinicios del worker. **INFERENCIA:** en un despliegue real detrás de un proxy sin `trust proxy`, todos los usuarios compartirían ese límite (R15).

### 6.3 Cobertura del backend

Generada con `npm run test:cobertura` (`test/jest-cobertura.json`, `collectCoverageFrom: src/**/*.ts`). Incluye unitarias, integración de servicios, persistencia real, E2E de API, funcionales y no funcionales en **una sola ejecución**. Las invariantes quedan fuera porque fallan por diseño. El reporte HTML/LCOV se generó en `WEBADMIN/backend/coverage/consolidada/`, se registró aquí y luego se borró como artefacto regenerable (está en `.gitignore`).

| Métrica | Antes (consolidada) | Después (consolidada) | Solo unitarias (después) |
|---|---:|---:|---:|
| Sentencias | 49.78 % | **99.64 %** (4191/4206) | 76.50 % |
| Ramas | 34.65 % | **91.85 %** (2707/2947) | 80.89 % |
| Funciones | 37.14 % | **99.66 %** (888/891) | 77.77 % |
| Líneas | 49.36 % | **99.62 %** (4014/4029) | 77.14 % |

Por módulo (sentencias / ramas / funciones / líneas, %):

| Módulo | Sent. | Ramas | Func. | Líneas |
|---|---:|---:|---:|---:|
| raíz (`main`, `app.*`, `configurar-aplicacion`) | 100.00 | 87.50 | 100.00 | 100.00 |
| `common` | 98.77 | 94.51 | 100.00 | 98.71 |
| `auth` | 99.62 | 90.91 | 100.00 | 99.61 |
| `clientes` | 100.00 | 89.53 | 100.00 | 100.00 |
| `configuraciones` | 100.00 | 87.23 | 100.00 | 100.00 |
| `direcciones` | 100.00 | 92.69 | 100.00 | 100.00 |
| `documentos-propiedad` | 100.00 | 88.50 | 100.00 | 100.00 |
| `empleados` | 100.00 | 87.84 | 100.00 | 100.00 |
| `imagenes-propiedad` | 100.00 | 90.48 | 100.00 | 100.00 |
| `pagos` (contratos y pagos) | 100.00 | 93.02 | 100.00 | 100.00 |
| `propiedades` | 99.78 | 92.39 | 100.00 | 99.78 |
| `propietarios` | 100.00 | 87.88 | 100.00 | 100.00 |
| `publico` | 99.61 | 90.94 | 100.00 | 99.59 |
| `reportes` | 100.00 | 92.16 | 100.00 | 100.00 |
| `roles` | 100.00 | 86.54 | 100.00 | 100.00 |
| `usuarios` | 97.25 | 86.93 | 94.44 | 97.13 |
| `visitas` | 99.87 | 94.78 | 99.28 | 99.86 |

### 6.4 Código no cubierto y motivo

| Ubicación (`WEBADMIN/backend/src/…`) | Elemento | Motivo |
|---|---|---|
| `modules/usuarios/usuarios.service.ts` líneas 183–189 | Función `validarRelaciones` (sin uso) | **Código muerto**: ningún flujo la invoca. Se recomienda eliminarla en una fase autorizada. |
| `modules/usuarios/usuarios.controller.ts` línea 48 | Callback de decorador | Metadato de decorador que Nest no ejecuta en tiempo de prueba |
| `modules/auth/auth.service.ts` línea 440 | Comprobación en `generarTokenAcceso` | **Inalcanzable**: el llamador ya garantizó la condición |
| `common/decorators/fecha-historica-valida.decorator.ts` y `fecha-nacimiento-valida.decorator.ts` líneas 11, 15, 26 | Ramas defensivas de valor no cadena o fecha imposible | Las rechaza antes la validación de tipo del DTO |
| `modules/propiedades/detalle-propiedad.repository.ts` línea 99; `modules/publico/publico.service.ts` línea 468 | Retornos defensivos ante respuestas imposibles de PostgREST | Requerirían corromper la respuesta del proveedor real |
| `modules/visitas/dto/crear-visita-movil.dto.ts` línea 47 | Transformador de decorador | Igual que los callbacks de decorador |
| 240 ramas restantes | Mayoritariamente ramas de metadatos de decoradores TypeScript (`design:paramtypes`) en controladores y servicios, más valores por defecto `??`/`?.` defensivos | Las genera el compilador; no corresponden a decisiones de negocio |

Las ramas con más pendientes son `propiedades.service.ts` (17), `visitas.controller.ts` (16), `publico.service.ts` (15), `usuarios.service.ts` (11) y `auth.controller.ts` (9). No se forzó el 100 % con pruebas artificiales que no comprueban comportamiento.

### 6.5 Calidad y límites

1. **Integración real verificable:** los 164 casos de `persistencia` montan Nest con repositorios reales contra PostgREST y Storage QA, releen las filas o los objetos y comprueban no-mutación en los casos negativos. Datos sintéticos con identificador de ejecución, limpieza en `afterAll` que falla si no puede borrar, y verificación posterior de 0 residuos.
2. **Reloj controlado:** las reglas temporales (24 h de anticipación, día Bolivia, ventana de asistencia) usan `test/soporte/qa/reloj-qa.ts`, que congela solo `Date`, o fechas calculadas en `America/La_Paz`.
3. **Las 67 integraciones de servicio** siguen usando repositorios simulados. Se clasifican como «integración de servicios», no como persistencia.
4. **E2E de API**: los 70 casos antiguos montan controlador, servicio, guards y pipes reales con repositorios simulados. Los 7 de salud montan `AppModule` completo.
5. **No funcionales**: carga, estrés y rendimiento son micropruebas sobre mocks. Por instrucción no se hicieron pruebas de carga, estrés ni rendimiento reales (sin JMeter ni k6).
6. **Playwright**: todos los casos atraviesan navegador, Next en build de producción, API compilada y Supabase QA. No hay mocks de negocio. Las peticiones externas se bloquean y se registran. El fixture de sesión inicia sesión por la UI con el rol correspondiente.
7. **Flutter**: sin `integration_test`. Las HU móviles se cubren a nivel de API (§7).
8. **Aislamiento:** ninguna suite lee `.env`. Los procesos de prueba se ejecutan en un directorio temporal sin `.env` y con secretos JWT efímeros.

### 6.6 Catálogo por archivo (casos declarados)

Los conteos son de declaraciones `it`/`test`/`testWidgets`. Las unitarias declaran 258 casos estáticos que se expanden a 556 por `it.each` y generación en bucle (por ejemplo, `unitarias/repositorios/errores-persistencia.repositorios.unit.spec.ts` genera todos sus casos dinámicamente).

| Categoría | Archivo | Casos declarados |
|---|---|---:|
| U | `unitarias/app/app.controller.spec.ts` | 1 |
| U | `unitarias/app/main.unit.spec.ts` | 2 |
| U | `unitarias/archivos/hu-12-hu-13-servicios-archivos.unit.spec.ts` | 18 |
| U | `unitarias/auth/hu-01-auth-webadmin-rol.unit.spec.ts` | 2 |
| U | `unitarias/auth/hu-01-hu-35-servicio-auth.unit.spec.ts` | 12 |
| U | `unitarias/auth/hu-02-refresh-token.unit.spec.ts` | 2 |
| U | `unitarias/auth/hu-31-auth-movil-rol.unit.spec.ts` | 2 |
| U | `unitarias/comun/infraestructura-comun.unit.spec.ts` | 21 |
| U | `unitarias/contratos/hu-14-contrato-propiedad-disponible.unit.spec.ts` | 2 |
| U | `unitarias/contratos/hu-14-modalidad-operacion.unit.spec.ts` | 2 |
| U | `unitarias/direcciones/hu-09-direcciones-mapa.unit.spec.ts` | 12 |
| U | `unitarias/dto/contratos-dto.unit.spec.ts` | 18 |
| U | `unitarias/movil/hu-44-asistencia-geolocalizada.unit.spec.ts` | 3 |
| U | `unitarias/pagos/hu-14-hu-15-reglas-contratos-pagos.unit.spec.ts` | 13 |
| U | `unitarias/pagos/hu-15-anulacion-ultimo-pago.unit.spec.ts` | 2 |
| U | `unitarias/pagos/hu-15-pago-siguiente-cuota.unit.spec.ts` | 1 |
| U | `unitarias/propiedades/hu-09-direcciones-duplicadas.unit.spec.ts` | 2 |
| U | `unitarias/propiedades/hu-09-hu-11-servicios-propiedades-direcciones.unit.spec.ts` | 15 |
| U | `unitarias/propiedades/hu-10-codigo-publico-propiedad.unit.spec.ts` | 2 |
| U | `unitarias/propiedades/hu-10-porcentajes-ganancia.unit.spec.ts` | 2 |
| U | `unitarias/propiedades/hu-10-propiedad-asesores.unit.spec.ts` | 2 |
| U | `unitarias/propiedades/hu-11-detalle-propiedad.unit.spec.ts` | 2 |
| U | `unitarias/propiedades/hu-12-imagen-portada.unit.spec.ts` | 1 |
| U | `unitarias/publico/hu-21-hu-29-catalogo-reportes.unit.spec.ts` | 10 |
| U | `unitarias/repositorios/comportamiento.repositorios.unit.spec.ts` | 43 |
| U | `unitarias/repositorios/errores-persistencia.repositorios.unit.spec.ts` | generados |
| U | `unitarias/seguridad/hu-03-perfil-sin-datos-sensibles.unit.spec.ts` | 2 |
| U | `unitarias/usuarios/hu-04-hu-08-servicios-administrativos.unit.spec.ts` | 24 |
| U | `unitarias/usuarios/hu-04-roles-duplicados.unit.spec.ts` | 2 |
| U | `unitarias/usuarios/hu-05-empleados-duplicados.unit.spec.ts` | 2 |
| U | `unitarias/usuarios/hu-06-usuarios-credenciales.unit.spec.ts` | 2 |
| U | `unitarias/visitas/hu-16-anticipacion-visita.unit.spec.ts` | 2 |
| U | `unitarias/visitas/hu-16-cruce-agenda.unit.spec.ts` | 1 |
| U | `unitarias/visitas/hu-16-hu-44-reglas-visitas.unit.spec.ts` | 31 |
| I-real | `integracion/persistencia/archivos/hu-12-hu-13-storage.persistencia.spec.ts` | 13 |
| I-real | `integracion/persistencia/auth/hu-01-hu-02-hu-03-auth-web.persistencia.spec.ts` | 16 |
| I-real | `integracion/persistencia/clientes-propietarios/hu-07-hu-08-hu-09-entidades.persistencia.spec.ts` | 14 |
| I-real | `integracion/persistencia/consultas/hu-20-consultas-y-opciones.persistencia.spec.ts` | 15 |
| I-real | `integracion/persistencia/contratos-pagos/hu-14-hu-15-contratos-pagos.persistencia.spec.ts` | 17 |
| I-real | `integracion/persistencia/movil/hu-31-hu-44-agenda-movil.persistencia.spec.ts` | 24 |
| I-real | `integracion/persistencia/propiedades/hu-10-hu-11-hu-45-propiedades.persistencia.spec.ts` | 15 |
| I-real | `integracion/persistencia/publico/hu-19-hu-21-hu-29-publico-configuracion-reportes.persistencia.spec.ts` | 14 |
| I-real | `integracion/persistencia/usuarios/hu-04-hu-05-hu-06-gestion-personal.persistencia.spec.ts` | 17 |
| I-real | `integracion/persistencia/visitas/hu-16-hu-17-hu-18-visitas-web.persistencia.spec.ts` | 19 |
| INV | `integracion/invariantes/hu-14-contrato-unico-concurrencia.invariante.spec.ts` | 1 |
| INV | `integracion/invariantes/hu-16-hu-40-cruce-agenda-concurrencia.invariante.spec.ts` | 1 |
| I-serv | `integracion/servicios/{archivos,auth,contratos-pagos,movil,propiedades,publico,usuarios,visitas}/` (20 archivos reubicados desde `practica-3-2/integracion`, mismos nombres) | 67 |
| API | `e2e/api/{archivos,auth,contratos-pagos,movil,propiedades,publico,usuarios,visitas}/` (20 archivos reubicados desde `practica-3-2/e2e`, mismos nombres) | 70 |
| API | `e2e/salud/app.e2e-spec.ts` (reubicado desde `test/app.e2e-spec.ts` y ampliado de 1 a 7) | 7 |
| F | `funcionales/{aceptacion-funcional,humo,interfaz-api,regresion,sanidad,sistema}/` (6 archivos reubicados) | 20 |
| NF | `no-funcionales/{carga,compatibilidad,conformidad,estres,instalacion-ejecucion,localizacion,recuperacion,rendimiento,seguridad,usabilidad-api,volumen}/` (11 archivos reubicados; `instalacion-ejecucion` ahora usa `validarEntorno` real y suma 1 caso) | 24 |
| PW-A | `WEBADMIN/frontend/test/e2e/auth/hu-01-hu-02-sesion.spec.ts` | 8 |
| PW-A | `WEBADMIN/frontend/test/e2e/usuarios/hu-03-hu-04-hu-19-perfil-roles-configuracion.spec.ts` | 8 |
| PW-A | `WEBADMIN/frontend/test/e2e/usuarios/hu-05-hu-06-empleados-usuarios.spec.ts` | 3 |
| PW-A | `WEBADMIN/frontend/test/e2e/clientes/hu-07-hu-08-clientes-propietarios.spec.ts` | 6 |
| PW-A | `WEBADMIN/frontend/test/e2e/propiedades/hu-10-hu-13-propiedades-archivos.spec.ts` | 6 |
| PW-A | `WEBADMIN/frontend/test/e2e/contratos/hu-14-hu-15-contratos-pagos.spec.ts` | 3 |
| PW-A | `WEBADMIN/frontend/test/e2e/visitas/hu-16-hu-18-visitas-dashboard.spec.ts` | 5 |
| PW-P | `WEBPUBLICA/frontend/test/e2e/catalogo/hu-23-hu-25-catalogo-filtros-mapa.spec.ts` | 7 |
| PW-P | `WEBPUBLICA/frontend/test/e2e/propiedades/hu-21-hu-30-detalle-asesores-continuidad.spec.ts` | 14 |
| SSR | `WEBPUBLICA/frontend/test/continuidad-publica.test.mjs` (sin cambios) | 14 hojas |
| FL | `MOVIL/app_agencia_movil/test/features/visitas/domain/reglas_asistencia_test.dart`, `test/widget_test.dart` (sin cambios) | 4 + 1 |

Los nombres de los casos siguen el formato `HU-xx POSITIVO|NEGATIVO|LIMITE: …`, que permite filtrarlos con `-t` (Jest) o `-g` (Playwright).

## 7. Trazabilidad HU-01 a HU-48

Método: cada caso se atribuye a las HU que nombra su título. Si no nombra ninguna, se usa el `describe` envolvente y, en último caso, el nombre del archivo. Los conteos son **declaraciones estáticas** (U incluye solo los casos declarados, no los expandidos por `it.each`). Un caso puede validar varias HU, así que **las filas no se suman**. «Cubierta» indica que hay casos positivos y negativos aprobados en el nivel indicado, no que se hayan probado todos los criterios THEN de la historia. Abreviaturas: U unitarias; Is integración de servicios; Ir integración con persistencia real; INV invariante; API Supertest; F funcionales; NF no funcionales; PA Playwright WEBADMIN; PP Playwright WEBPUBLICA; SSR continuidad pública; FL Flutter.

| HU | App | Funcionalidad | Casos por nivel | +/− | Estado | Brechas restantes |
|---|---|---|---|---|---|---|
| HU-01 | WEBADMIN | Inicio de sesión y control de acceso | U14 Is2 Ir6 API2 F2 NF4 PA4 | Sí/Sí | Cubierta en navegador y persistencia | — |
| HU-02 | WEBADMIN | Persistencia, renovación y cierre de sesión | U8 Is3 Ir4 API3 PA4 | Sí/Sí | Cubierta | Revocación de un token copiado y límite absoluto de sesión: no implementados en el producto (R06) |
| HU-03 | WEBADMIN | Perfil, contraseña y foto | U13 Ir5 API2 PA2 | Sí/Sí | Cubierta | Foto: probada en persistencia, no en navegador |
| HU-04 | WEBADMIN | Roles | U6 Is3 Ir7 API3 PA4 | Sí/Sí | Cubierta | — |
| HU-05 | WEBADMIN | Empleados | U6 Is3 Ir7 API4 PA2 | Sí/Sí | Cubierta | — |
| HU-06 | WEBADMIN | Usuarios internos | U11 Is2 Ir11 API3 PA2 | Sí/Sí | **Cubierta con defecto D-05** | El alta desde la UI falla con la contraseña propuesta; la API funciona con una contraseña segura |
| HU-07 | WEBADMIN | Clientes | U6 Ir7 PA4 | Sí/Sí | Cubierta | — |
| HU-08 | WEBADMIN | Propietarios | U5 Ir4 PA2 | Sí/Sí | Cubierta | — |
| HU-09 | WEBADMIN | Direcciones | U21 Is3 Ir7 API4 | Sí/Sí | Cubierta (sin navegador) | Selector de mapa en navegador (proveedores externos bloqueados por diseño) |
| HU-10 | WEBADMIN | Propiedades | U26 Is3 Ir10 API3 PA3 | Sí/Sí | Cubierta | — |
| HU-11 | WEBADMIN | Detalle de propiedad | U18 Is3 Ir4 API3 PA2 | Sí/Sí | Cubierta | — |
| HU-12 | WEBADMIN | Imágenes | U12 Is4 Ir10 API4 NF2 PA1 | Sí/Sí | Cubierta; D-04 corregido | — |
| HU-13 | WEBADMIN | Documentos | U13 Is4 Ir7 API4 NF2 PA1 | Sí/Sí | Cubierta (bucket privado y URL firmada verificados en Storage QA) | Expiración real de 120 s no esperada |
| HU-14 | WEBADMIN | Contratos | U25 Is3 Ir12 INV1 API3 F1 PA2 | Sí/Sí | **Cubierta con defecto D-01** | Concurrencia: la invariante falla |
| HU-15 | WEBADMIN | Pagos | U22 Is7 Ir6 API7 F4 NF2 PA1 | Sí/Sí | Cubierta | Doble cobro simultáneo de la misma cuota no probado |
| HU-16 | WEBADMIN | Programación de visitas | U16 Is4 Ir11 INV1 API4 F3 PA3 | Sí/Sí | **Cubierta con defecto D-02** | Concurrencia: la invariante falla |
| HU-17 | WEBADMIN | Estados de visitas | U5 Is4 Ir7 API4 PA2 | Sí/Sí | Cubierta | — |
| HU-18 | WEBADMIN | Dashboard de visitas | U3 Is3 Ir1 NF2 PA2 | Sí/Parcial | Cubierta en positivo | Contadores tras un cambio de estado en navegador |
| HU-19 | WEBADMIN | Tipo de cambio | U5 Ir4 NF1 PA2 | Sí/Sí | Cubierta (JSON en Storage QA) | — |
| HU-20 | WEBADMIN | Búsqueda, filtros y paginación | U11 Ir3 NF1 PA1 | Sí/Sí | Cubierta | Paginación en origen de la agenda móvil (R22) |
| HU-21 | WEBPUBLICA | Inicio público | U10 Ir2 PP6 SSR | Sí/Sí | Cubierta | — |
| HU-22 | WEBPUBLICA | Equipo visible | Ir1 PP2 SSR | Sí/Sí | Cubierta | — |
| HU-23 | WEBPUBLICA | Catálogo | U5 Is1 Ir1 API2 F1 NF3 PP1 SSR | Sí/Sí | Cubierta | — |
| HU-24 | WEBPUBLICA | Filtros | U2 Is2 Ir3 API2 NF2 PP3 SSR | Sí/Sí | Cubierta | — |
| HU-25 | WEBPUBLICA | Mapa | Ir1 PP2 SSR | Sí/Sí | Cubierta (marcadores Leaflet; tiles externos bloqueados) | — |
| HU-26 | WEBPUBLICA | Detalle público | U5 Is2 Ir2 PP4 SSR | Sí/Sí | Cubierta | Galería ampliada |
| HU-27 | WEBPUBLICA | Perfil de asesor | Is2 Ir2 PP3 SSR | Sí/Sí | Cubierta | — |
| HU-28 | WEBPUBLICA | Contacto por WhatsApp | PP3 | Sí/Sí | Cubierta (enlace verificado sin abrir el servicio) | — |
| HU-29 | WEBPUBLICA | Montos con tipo de cambio | U15 Ir2 PP1 SSR | Sí/Sí | Cubierta | — |
| HU-30 | WEBPUBLICA | Responsive | PP6 | Sí/— | Cubierta en viewport 390×844 | Más tamaños y navegadores |
| HU-31 | MOVIL | Login móvil | U14 Is3 Ir1 API3 F2 NF2 | Sí/Sí | API cubierta | Pantalla Flutter |
| HU-32 | MOVIL | Sesión móvil | U2 Ir2 | Sí/Sí | API cubierta (refresh móvil) | Almacenamiento seguro y refresh concurrente en Flutter |
| HU-33 | MOVIL | Perfil móvil | U1 Ir1 API2 F1 NF1 | Sí/Sí | API cubierta | Pantalla |
| HU-34 | MOVIL | Cambio de contraseña móvil | Ir2 | Sí/Sí | API cubierta | Formulario Flutter |
| HU-35 | MOVIL | Foto de perfil móvil | U12 Ir2 | Sí/Sí | API cubierta (límite 1 MiB) | Cámara, galería y permisos nativos |
| HU-36 | MOVIL | Dashboard móvil | NF2 (+ datos de agenda en Ir de HU-37/38) | Parcial | Parcial | Pantalla Flutter |
| HU-37 | MOVIL | Visitas del día | U6 Ir1 FL (reglas) | Sí/Sí | API cubierta | Pantalla |
| HU-38 | MOVIL | Agenda y filtros | U11 Ir1 NF2 | Sí/Sí | API cubierta | Paginación en origen (R22) |
| HU-39 | MOVIL | Calendario | U6 Ir2 | Sí/Sí | API cubierta | Pantalla |
| HU-40 | MOVIL | Creación de visitas | U9 Is4 Ir3 API5 F7 NF2 (+INV de HU-16) | Sí/Sí | **API cubierta; afectada por D-02** | Pantalla |
| HU-41 | MOVIL | Edición de citas propias | U8 Ir3 | Sí/Sí | API cubierta (incluye cita ajena → rechazo sin cambios) | Pantalla |
| HU-42 | MOVIL | Eliminación de confirmadas propias | U7 Ir2 | Sí/Sí | API cubierta (borrado físico verificado) | Pantalla |
| HU-43 | MOVIL | Disponibilidad móvil | U5 Ir1 | Sí/Sí | API cubierta | Pantalla |
| HU-44 | MOVIL | Asistencia con geolocalización | U7 Is2 Ir3 API3 NF2 FL4 | Sí/Sí | API + reglas Dart cubiertas (radio 125 m y ventana) | Permiso GPS nativo |
| HU-45 | MOVIL | Propiedades con coordenadas | U8 Ir2 | Sí/Sí | API cubierta | Mapa Flutter |
| HU-46 | MOVIL | Ruta hacia la propiedad | 0 | — | **Sin pruebas** | Cálculo con OSRM en el cliente Flutter; no hay API propia |
| HU-47 | MOVIL | Permisos, conectividad y errores | Ir1 | Parcial | Parcial | `integration_test` Android |
| HU-48 | MOVIL | Adaptabilidad móvil | FL1 (humo) | — | **Sin prueba significativa** | Pruebas de widget con tamaños y teclado |

**Resumen:** HU-01 a HU-30 (WEBADMIN y WEBPUBLICA) tienen pruebas aprobadas de navegador, persistencia o ambas, salvo HU-09 sin navegador; tres historias están afectadas por defectos abiertos (D-01, D-02, D-05). HU-31 a HU-45 están cubiertas en el contrato de la API con persistencia real, pero no en la interfaz nativa. HU-46 y HU-48 siguen sin pruebas útiles; HU-36 y HU-47 son parciales.

**Contrastes requisito/código (vigentes):** HU-20/HU-38 piden paginar sin cargar todo, pero `visitas.service.ts::listarVisitasMovil` pagina en memoria. HU-02 pide duración máxima y el refresh amplía la vigencia sin un límite absoluto. HU-42 exige borrado físico de confirmadas propias: verificado. HU-44 usa un radio de 125 m en backend y Flutter: verificado.

## 8. Defectos, cambios productivos y pendientes SQA

### 8.1 Defectos detectados

| ID | Severidad | HU | Evidencia (prueba) | Comportamiento observado | Estado | Corrección sugerida (no aplicada) |
|---|---|---|---|---|---|---|
| D-01 | Alta | HU-14 | `integracion/invariantes/hu-14-contrato-unico-concurrencia.invariante.spec.ts` | Dos `POST /api/pagos` simultáneos sobre la misma propiedad disponible crean **dos** contratos operativos. `pagos.service.ts::crearContrato` valida la disponibilidad y luego inserta en llamadas separadas, sin restricción en la DB | **Abierto** | Índice único parcial (un contrato operativo por propiedad) o RPC transaccional; luego incorporar la invariante a `test:ci` |
| D-02 | Alta | HU-16, HU-40, HU-43 | `integracion/invariantes/hu-16-hu-40-cruce-agenda-concurrencia.invariante.spec.ts` | Dos altas simultáneas en la misma franja para el mismo asesor o propiedad quedan ambas activas. La validación de cruce en `visitas.service.ts` no es atómica | **Abierto** | Restricción de exclusión (`tstzrange` + `EXCLUDE USING gist`) o RPC con bloqueo |
| D-03 | Baja (latente) | HU-20 | Revisión de código + prueba unitaria de DTO | `common/dto/paginacion-query.dto.ts` usa `@Type(() => Boolean)` en `soloActivos`, así que `?soloActivos=false` se convierte en `true`. Hoy los listados se gobiernan con `estadoRegistro`, por lo que no hay impacto visible | Abierto | Transformación explícita `'false' → false` |
| D-04 | Media | HU-12 | `integracion/persistencia/archivos/hu-12-hu-13-storage.persistencia.spec.ts` (regresión D-04) y unitarias | Reordenar imágenes con identificadores repetidos se aceptaba y dejaba un orden inconsistente | **Corregido** (§8.2) | — |
| D-05 | Alta | HU-06 | `WEBADMIN/frontend/test/e2e/usuarios/hu-05-hu-06-empleados-usuarios.spec.ts` + persistencia | `WEBADMIN/frontend/src/lib/utils/usuarios.ts` propone como contraseña inicial `${ci}${ROL}`, que no cumple `REGEX_CONTRASENIA_SEGURA` de `crear-usuario.dto.ts`. El alta desde la UI responde 400 siempre; la API acepta una contraseña segura | **Abierto** (la prueba E2E documenta la credencial propuesta; la creación se valida en la API) | Generar una contraseña inicial aleatoria que cumpla la política y obligar a cambiarla (relacionado con R05) |

Hallazgos de código sin impacto funcional: función muerta `usuarios.service.ts::validarRelaciones` y comprobación inalcanzable en `auth.service.ts::generarTokenAcceso` (§6.4).

### 8.2 Cambios en código productivo (todos documentados; ninguno altera el comportamiento en Render ni en Vercel)

| Archivo | Cambio | Motivo | Impacto en despliegue |
|---|---|---|---|
| `WEBADMIN/backend/src/modules/imagenes-propiedad/imagenes-propiedad.service.ts` (`reordenar`) | Se añadió la condición `new Set(idsSolicitados).size !== idsSolicitados.length` a la validación existente | Corrige D-04: ahora se rechazan los identificadores repetidos con el mismo error de validación | Ninguno en configuración; solo rechaza solicitudes inválidas |
| `WEBADMIN/frontend/next.config.ts`, `WEBPUBLICA/frontend/next.config.ts` | `distDir: process.env.NEXT_DIST_DIR \|\| ".next"` | Las pruebas compilan en `.next-e2e` sin pisar el `.next` del desarrollador | Sin la variable el valor sigue siendo `.next`: Vercel y `next start` no cambian |
| `WEBADMIN/frontend/tsconfig.json`, `WEBPUBLICA/frontend/tsconfig.json` | Next añadió automáticamente `.next-e2e/types/**/*.ts` y `.next-e2e/dev/types/**/*.ts` a `include` y reformateó los arreglos | Efecto automático de `next build` con `distDir` distinto | Ninguno: solo amplía rutas de tipos |
| `WEBADMIN/backend/src/app.controller.spec.ts` | Movido a `test/unitarias/app/app.controller.spec.ts` | `src` queda sin pruebas; `tsconfig.build.json` ya las excluía | Ninguno |

No hay cambios en `package.json` de producción: solo `devDependencies` (`supabase` 3.4.0 en el backend; `@playwright/test` 1.65.1 en ambas webs) y scripts de prueba. Se eliminaron los scripts `test:cov` y `test:watch`, y el bloque `jest` inline (`rootDir: src`) del backend, sustituidos por los scripts de §6.1. Los `package-lock.json` cambiaron solo por esas dependencias de desarrollo.

### 8.3 Pendientes SQA

1. Corregir D-01, D-02 y D-05 (requiere autorización para modificar código productivo y, en D-01/D-02, el esquema) e incorporar `test:invariantes` a `test:ci`.
2. Flutter: los escenarios D01–D12 de la versión anterior de este informe siguen vigentes (sesión segura, refresh concurrente, contraseña, foto y permisos, hoy, agenda y calendario, edición y disponibilidad, asistencia sin permiso, ruta OSRM, configuración ausente, adaptabilidad), además de un `integration_test` Android.
3. Doble cobro simultáneo de una misma cuota (HU-15) y expiración real de la URL firmada de documentos (HU-13).
4. Ejecutar la batería en un runner Ubuntu real (no validado aún; §10).
5. Eliminar el código muerto de §6.4 cuando se autoricen cambios productivos.

## 9. Playwright / Chromium implementado

**Decisión.** Se instaló Playwright **por frontend** (`WEBADMIN/frontend` y `WEBPUBLICA/frontend`, cada uno con su `playwright.config.ts` y su lockfile) en lugar del proyecto raíz `e2e/` propuesto antes. Así cada aplicación ejecuta y documenta sus pruebas de forma independiente y no hace falta un tercer `package.json`. Solo se usa Chromium (`npx playwright install chromium`; en Ubuntu, `--with-deps`).

| Aspecto | Implementación |
|---|---|
| Arranque | `webServer` levanta la API QA (3101, `nest build` + `node dist/src/main.js` con variables QA en un directorio sin `.env`), Next en build de producción (`next build` + `next start`, admin 3100, pública 3102, `distDir` `.next-e2e`) y, en pública, el proxy de fallos (3103). `reuseExistingServer: false`. Cierre con SIGTERM |
| Datos | `globalSetup` siembra datos sintéticos con un marcador por ejecución (`WEBADMIN/backend/test/soporte/qa/semilla-e2e.cjs`) y `globalTeardown` los borra. Usuarios `@legacy-prime-qa.test` con contraseñas generadas en cada ejecución |
| Sesión | Login real por la UI con el rol requerido (ADMINISTRADOR, BROKER, SECRETARIA, ASESOR); sin `storageState` persistido en el repositorio |
| Red externa | Fixture automático que aborta y registra toda petición a hosts no locales (Google Maps, tiles, WhatsApp) |
| SSR | Fallos simulados con el proxy (`503`, `red`, `json-invalido`, `lento`), porque `page.route` no intercepta el `fetch` del servidor Next |
| Tiempo | Reglas de 24 h: se congela solo `Date` en el navegador cuando es necesario |
| Throttler | Respetado (§6.2): dosificación de las solicitudes del navegador |
| Ejecución | `workers: 1`, `fullyParallel: false`, `forbidOnly`, `retries` 1 solo en CI, `trace: retain-on-failure`, `screenshot: only-on-failure`, video desactivado |
| Reportes | `test-results/reporte-html`, `junit-*.xml`, `resultados-*.json`, `artefactos/` (ignorados por Git) |

Los casos B01–B24 propuestos en la versión anterior tienen su equivalente dentro de los 60 actuales. B04 se implementó como renovación sin cookie de acceso pero con refresh vigente. B07 cambia la contraseña, reingresa y la restaura. La única excepción parcial es B11: la propiedad se crea desde el navegador, pero la dirección con selector de mapa (HU-09) solo se prueba en persistencia y API, porque los proveedores de mapas externos están bloqueados por diseño.

## 10. Diseño CI-dev

### Automatización actual

En el árbol actual de `dev` no hay `.github/workflows` (**no se creó ninguno en esta actualización**). En `main` y `origin/main` locales existe **`.github/workflows/docker-publish.yml`** («P33 - Publicar imagenes en Docker Hub»): se dispara con push a `main` y `workflow_dispatch`, tiene `permissions: contents: read` y concurrencia `docker-publish` por referencia. Un job `publish` con una matriz de cuatro imágenes usa checkout@v6, setup-qemu@v4, setup-buildx@v4, login@v4 y build-push@v7, para linux/amd64 y linux/arm64, con caché GHA y etiquetas `latest` + SHA. Usa `secrets.DOCKER_USERNAME`, `secrets.DOCKER_PASSWORD`, `vars.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` y `vars.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`. No ejecuta tests. No se consultó el historial remoto.

### Información verificada para implementar el pipeline

| Dato | Valor verificado localmente |
|---|---|
| Node / npm usados | 24.11.1 / 11.19.0 (los `engines` piden Node >= 20.9.0 y npm >= 10). Node 22 de `main` es candidato, pero **no se validó** con estas suites |
| Proyectos npm independientes | `WEBADMIN/backend`, `WEBADMIN/frontend` y `WEBPUBLICA/frontend`, cada uno con `npm ci` y su lockfile |
| Dependencias de prueba | `supabase` 3.4.0 (backend, devDependency); `@playwright/test` 1.65.1 (ambas webs) |
| Navegador | Chromium de Playwright (`npx playwright install --with-deps chromium` en Ubuntu) |
| Servicio de datos de prueba | Supabase local mediante CLI y Docker (incluido en `ubuntu-latest`). Puertos 55421 (API), 55422 (DB) y 55420 (shadow). Esquema en `WEBADMIN/backend/test/soporte/supabase-qa/supabase/migrations/` |
| Puertos de prueba | API QA 3101, WEBADMIN 3100, WEBPUBLICA 3102, proxy 3103 |
| Flutter | 3.47.5 / Dart 3.13.4 locales; `pubspec.lock` pide Flutter >= 3.38.4 |
| Secretos necesarios para las pruebas | **Ninguno de producción.** JWT efímeros generados en cada ejecución; la clave de Supabase QA la entrega el CLI local |
| Tiempos medidos (Windows, equipo local) | Unitarias 8 s, integración de servicios 7 s, persistencia real 33 s, invariantes 6 s, E2E API 8 s, funcionales 5 s, no funcionales 4 s, `test:ci` 61 s, cobertura 87 s; Playwright WEBADMIN ≈ 9.5 min (limitado por el Throttler), WEBPUBLICA 29 s, continuidad SSR 17 s, Flutter 8 s; primer `supabase start`: varios minutos (descarga de imágenes) |

### Pipeline propuesto (no implementado)

Rutas: `.github/workflows/ci-dev.yml` como entrada y `.github/workflows/validar.yml` reutilizable. Disparadores: cada push a `dev` y pull_request hacia `dev`/`main`. `permissions: contents: read`, acciones fijadas por SHA y caché por lockfile.

| Job | Depende de | Comandos (todos verificados localmente salvo la instalación de dependencias del sistema en Ubuntu) | Falla si |
|---|---|---|---|
| backend-rapidas | — | `cd WEBADMIN/backend && npm ci && npm run test:unitarias -- --ci && npm run test:integracion -- --ci && npm run test:e2e -- --ci && npm run test:funcionales -- --ci && npm run test:no-funcionales -- --ci` | Cualquier fallo |
| backend-persistencia | — | `npm ci && npm run qa:supabase:iniciar && npm run qa:supabase:estado && npm run test:integracion:real -- --ci && npm run test:cobertura` (publicar `coverage/consolidada` como artefacto); `npm run qa:supabase:detener` en `always()` | Fallo, residuos o guardia QA |
| backend-invariantes | backend-persistencia | `npm run test:invariantes` | **Hoy falla por D-01 y D-02**: marcarlo como requerido solo tras corregirlos |
| builds | — | `npm ci && npm run build` en las tres apps; ESLint **sin** `--fix` (`npx eslint .` en las webs; `npx eslint "{src,test}/**/*.ts"` en el backend) | Error de compilación o de lint |
| e2e-webadmin | builds | `cd WEBADMIN/backend && npm ci && npm run qa:supabase:iniciar`; `cd WEBADMIN/frontend && npm ci && npx playwright install --with-deps chromium && CI=true npm run test:ci`; subir `test-results/` en `always()` | Fallo de algún caso |
| e2e-webpublica | builds | Igual, en `WEBPUBLICA/frontend` (`npm run test:ci` incluye la continuidad SSR) | Fallo |
| flutter | — | Flutter fijado; `flutter pub get --enforce-lockfile && flutter analyze && flutter test` | Fallo |
| resumen | todos (`always()`) | Consolidar JUnit, JSON y cobertura | Falla si algún job requerido falló o se canceló |

Serialización: cada job con Supabase debe tener su propio runner, porque la instancia QA, los puertos y los procesos no se comparten entre jobs. Dentro de un mismo runner, no ejecutar WEBADMIN y WEBPUBLICA en paralelo (ambos usan 3101). **PENDIENTE DE CONFIRMAR:** la batería no se ha ejecutado aún en un runner Ubuntu real. Las diferencias previsibles son la descarga inicial de imágenes de Supabase (varios minutos) y las dependencias de Chromium (`--with-deps`).

No pasar secretos de producción a ningún job de pruebas. Los pull requests de forks no necesitan secretos: toda la batería funciona sin ellos.

## 11. Diseño CD-main

Disparador propuesto .github/workflows/cd-main.yml: cada push a main. Requiere resolución explícita de divergencias main/dev, sin restaurar Docker y olvidar los cambios funcionales posteriores. El CD valida el mismo github.sha mediante validar.yml; no asumir que un merge commit está probado porque dev tuvo un check verde. Protección de main y checks requeridos complementan ese gate. Los permisos reales del repositorio quedan pendientes.

Orden propuesto:

1. Checkout del SHA exacto; validación completa, locks, configuración y decisiones de dominio/arquitectura.
2. Construir backend/admin/publica/gateway, sin secretos runtime. Si se usa ARM OCI, construir linux/arm64 o ambas arquitecturas como main; no ejecutar una imagen amd64 accidentalmente en A1.
3. Autenticarse con token Docker Hub de escritura acotada. Publicar tags sha-<commit> y, si hay release, versión; latest solo como comodidad. Registrar digests, OCI labels de revisión y manifiesto de despliegue sin secretos.
4. Terraform init contra estado remoto existente; fmt/validate; plan de reconciliación y políticas de cambios. Aplicar solo ese plan bajo environment y concurrency compartida con destroy. **Estas acciones son propuestas futuras; no ejecutadas.**
5. Obtener solo outputs necesarios: IP pública, instance id, arquitectura/hostname. Esperar cloud-init y SSH con timeout.
6. Materializar clave SSH y configuración OCI en almacenamiento efímero del runner con 0600, sin echo ni debug; verificar clave de host de la VM mediante fuente confiable.
7. Generar inventario Ansible desde output, ejecutar configuración idempotente, cargar compose/config no secreta y env backend restringido. No clonar .env o credenciales desde Git.
8. Docker pull por digest/commit; validar Compose sin expandir secretos en logs, iniciar servicios con espera de salud; configurar cloudflared persistente y DNS según estrategia.
9. Verificar salud interna, login page, catálogo con datos QA/demostración autorizados y endpoint HTTPS externo. No ejecutar mutaciones de smoke contra producción; la prueba funcional con escritura va en QA.
10. Registrar URLs finales, SHA/digests, versión de infraestructura, estado de tests y resultado Ansible en job summary. Generar APK con URL final estable o de demo, y adjuntarlo como artefacto, no imagen de servidor.

**Rollback razonable:** conservar manifiesto del despliegue anterior y sus digests; si no pasa salud, volver a ese conjunto de imágenes y verificar. No hacer terraform destroy ni restaurar toda la DB como rollback de aplicación. La compatibilidad del esquema debe comprobarse antes: este repositorio no tiene migraciones automatizadas reproducibles. Una VM y Compose implican posible breve indisponibilidad; no prometer zero downtime. Si falla la publicación de una imagen, no desplegar un conjunto mixto. No borrar imágenes anteriores indiscriminadamente.

**Destrucción manual:** .github/workflows/destroy.yml solo workflow_dispatch, nunca push. Inputs de entorno, identificador exacto del proyecto y frase de confirmación; environment protegido y concurrencia común de infraestructura con cancel-in-progress false. Checkout de revisión de IaC confiable, mismo bucket/namespace/key/workspace, plan -destroy guardado y revisable; ejecutar únicamente el plan confirmado. Comparar inventario/compartment/tags y abortar si aparecen recursos ajenos. Mantener bucket/estado fuera de este stack, conservar historial y registrar outputs finales sin secretos. No tocar Supabase ni imágenes Docker Hub como efecto colateral. No usar auto-approve sin gate específico de destrucción. La protección requerida es parte del diseño futuro, no una solicitud de autorización para la auditoría.

## 12. Diseño Terraform / OCI

**HECHO VERIFICADO:** no se identificó Terraform en dev ni en las rutas de infraestructura inspeccionadas de main. No se accedió a la cuenta OCI. Toda capacidad, cuota, región, presupuesto e IP existente siguen pendientes.

Propuesta simple: una VM Ubuntu 24.04 y red dedicada, con etiquetas proyecto/entorno/propietario. Candidato VM.Standard.A1.Flex (ARM64) si cuenta/región tienen capacidad, inicialmente **2 OCPU y 8 GB RAM como estimación de diseño**, no medición ni garantía de gratuidad. Alternativa shape Flex x86 disponible con presupuesto confirmado. Tres procesos Node, Nginx, cloudflared y escritorio ligero necesitan margen; no recomendar una micro VM de 1 GB para todo. Construir imágenes fuera de la VM. Disco orientativo 50 GB, retención de pocas versiones/logs; confirmar límites y coste antes de crear. Las cuotas o disponibilidad pueden impedir A1 aunque el código sea correcto.

| Archivo futuro | Contenido |
|---|---|
| terraform/versions.tf | required_version de CLI verificado; provider oracle/oci fijado y lock versionado |
| terraform/provider.tf | Provider OCI con región y credenciales externas |
| terraform/backend.tf | Declaración backend oci sin claves privadas |
| terraform/backend.hcl.example | Nombres de bucket, namespace y key sin credenciales |
| terraform/networking.tf | VCN, subred pública, Internet Gateway, route table y NSG dedicado |
| terraform/compute.tf | VM, configuración shape, boot volume y VNIC/IP pública |
| terraform/variables.tf | Tipos, validaciones y descripción de región/compartment/shape/imagen/CIDR/SSH |
| terraform/outputs.tf | IP pública, instance id, arquitectura y datos no secretos para inventario |
| terraform/terraform.tfvars.example | Plantilla de parámetros no secretos |
| terraform/.terraform.lock.hcl | Resolución de provider generada/validada después, no inventada |

**Imagen:** consultar imágenes OCI en la región/compartment elegidos mediante data source de imágenes, filtrar sistema Canonical Ubuntu, versión 24.04, shape/arquitectura compatibles y estado disponible; comprobar que el resultado no esté vacío. Seleccionar una imagen válida revisada y registrar su OCID en parámetros de despliegue para reproducibilidad. No poner un OCID universal ni usar “la más reciente” silenciosamente en cada push porque puede reemplazar VM. Registrar nuevas imágenes como actualización intencional. [Oracle: imágenes de plataforma](https://docs.oracle.com/en-us/iaas/Content/Compute/References/images.htm).

**Red:** ruta 0.0.0.0/0 al Internet Gateway; subred con IP pública habilitada. Reglas TCP 80/443 según publicación; SSH 22 solo CIDR administrativo y canal CI definido. VNC 5901 no público. Egreso DNS, NTP, HTTPS para repositorios/registry/Supabase y tráfico saliente del túnel según transporte configurado. Validar IPv6 si se habilita; no abrirlo implícitamente. Preferir no gestionar recursos ajenos/importados en el estado del proyecto.

**SSH desde GitHub:** un runner hospedado tiene origen variable; no inventar una IP fija. Opciones: runner propio con IP conocida, o regla temporal /32 obtenida en ejecución y retirada con always, usando mecanismo auditado y sin dejar drift permanente no documentado. Para acceso inicial verificar host key mediante canal confiable OCI/administrativo; ssh-keyscan solo observa una clave, no demuestra autenticidad. No desactivar StrictHostKeyChecking como solución permanente. La disponibilidad de ese canal es un prerrequisito real.

### Estado remoto

Recomendación actual: backend **oci nativo**, evitando asumir que Object Storage compatible S3 equivale a locking S3. La documentación oficial describe almacenamiento en bucket/namespace/key y bloqueo mediante objeto con creación condicional If-None-Match; requiere permisos de objetos, incluido eliminar el lock. Fijar una CLI que soporte el backend y probar init/locking en fase de implementación. No basta instalar el provider OCI para añadir soporte de backend a una CLI antigua. [HashiCorp: backend OCI](https://developer.hashicorp.com/terraform/language/backend/oci).

Propuesta propia: bucket privado dedicado al estado, versionado habilitado, key **legacy-prime/practica-4-2/prod/terraform.tfstate**; workspace fijo y documentado. Crear bucket de bootstrap **antes** de init, por proceso separado y fuera del stack destruible. El bucket no puede depender de aplicar el mismo stack que necesita el bucket para iniciar. Política IAM mínima al bucket, cifrado y acceso restringido a operadores. No guardar estado/plan en Git ni artefactos públicos. Concurrency de GitHub ayuda, pero no sustituye bloqueo para ejecuciones locales. No desactivar lock ni forzar unlock sin comprobar que no haya operación activa. Recuperación: identificar versión anterior/serial, respaldar estado actual y restaurar solo tras conciliar recursos reales; no reponer una versión antigua a ciegas. El runner efímero no es almacenamiento persistente.

Configuración de backend y provider se autentican por separado, aunque puedan compartir perfil OCI: generar perfil efímero protegido con API signing key y usar nombres admitidos por la versión fijada. Los nombres GitHub de §15 no son automáticamente nombres que lea el backend; el workflow debe mapearlos explícitamente.

## 13. Diseño Ansible

No hay playbooks actuales. Crear ansible/playbooks/site.yml, ansible/inventory/hosts.yml.example y roles sencillos base, docker, firewall, vnc, app y cloudflared. Usar módulos idempotentes para apt, archivos, usuarios y systemd; shell solo donde no exista alternativa adecuada y con creates/changed_when. Fijar colecciones en ansible/requirements.yml si se usan módulos externos, no agregar colecciones sin necesidad.

Orden: esperar VM/cloud-init → confirmar Ubuntu 24.04/arquitectura → Git, CA, utilidades mínimas y reloj → repositorio oficial Docker → Docker Engine/Compose Plugin → usuario/directorios → firewall conservando SSH → escritorio Xfce/TigerVNC mínimo → configuración app → pull/up → túnel → verificaciones. No ejecutar pruebas de negocio durante aprovisionamiento.

| Elemento | Diseño verificable |
|---|---|
| Docker | Servicio enabled/running; comprobar engine y compose aunque ya exista Docker; no dar acceso socket a usuarios innecesarios |
| Git | Instalado por requisito docente; despliegue puede transferir artefactos sin clonar credenciales |
| Directorio | /opt/legacy-prime, dueño de despliegue; configuración en /etc/legacy-prime; env sensible modo 0600 |
| Nginx | Contenedor gateway; evitar segunda instalación host que compita por 80/443 |
| VNC | Usuario dedicado, sesión Xfce mínima, TigerVNC en loopback :5901, servicio systemd y contraseña separada |
| Acceso VNC | Túnel SSH local 5901→VM loopback; no abrir 5901 al mundo ni registrar contraseña |
| Reinicio | Docker enabled, restart unless-stopped; servicio systemd para cloudflared; verificar tras reinicio futuro |
| Credenciales | Templates no_log: true y diff: false; no subir env, SSH o OCI a logs/artifacts |
| Verificación | Ansible ping, docker/compose version, nginx -t, salud interna, HTTPS externo y conexión VNC por túnel |

**Firewall:** NSG OCI + reglas host, no asumir que UFW protege puertos Docker publicados. Con backend iptables, gestionar reglas específicas en DOCKER-USER y cadenas propias sin borrar reglas Docker; persistir únicamente reglas del proyecto y restaurarlas después del servicio Docker. No guardar ciegamente toda tabla dinámica ni ejecutar flush global. Elegir una estrategia documentada entre UFW y iptables administrado; para esta práctica priorizar iptables/iptables-persistent con handlers idempotentes y probar persistencia tras reboot. Si se elige backend nftables, adaptar reglas en vez de asumir DOCKER-USER. Abrir 80/443 en NSG y host conforme al modo de publicación; mantener SSH restringido y comprobar que no se corta la conexión antes de cambiar política por defecto. [Docker: filtrado y firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/), [Docker en Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

Templates exactos propuestos: ansible/roles/app/templates/backend.env.j2; ansible/roles/app/templates/compose.env.j2; ansible/roles/vnc/templates/vncserver.service.j2; ansible/roles/firewall/templates/legacy-prime.rules.j2; ansible/roles/cloudflared/templates/cloudflared.service.j2. Las claves privadas no van en Jinja versionado; solo referencias/variables inyectadas. Docker pull privado requeriría token de lectura separado o autenticación temporal con password-stdin y limpieza controlada.

## 14. Diseño Nginx / Cloudflare / HTTPS

### Comparación de publicación

| Opción | Viabilidad con código actual | Ventajas | Cambios / límites |
|---|---|---|---|
| A. Un host y rutas /admin, /publica | No directa | Un dominio | Dos Next asumen raíz; (admin) es grupo, no prefijo; revisar basePath, enlaces, assets /_next, redirects y login. Mayor cambio y riesgo |
| B. Hosts separados | Viable con URLs de build correctas | Cada Next en raíz; estable | DNS/TLS; admin con /api del mismo origen recomendado; API móvil en host estable |
| C. Quick Tunnel | Viable para demo tras ajuste pequeño | No requiere dominio estable | URL aleatoria; dos túneles para dos raíces; APK debe recompilarse si cambia URL |
| D. Named Tunnel | Recomendado para continuidad | Hosts estables, configuración reproducible | Cuenta/zona/dominio y token; configurar DNS y origen |

**Recomendación:** reutilizar el esquema de gateway de main con dos raíces para demostración, y preferir **Named Tunnel con hosts separados** si el usuario dispone de dominio. No introducir basePath solo para ahorrar un hostname.

Topología estable propuesta (nombres simbólicos, no dominios existentes): HOST_PUBLICA → publica; HOST_ADMIN → admin con location /api/ → backend; HOST_API → backend conservando /api para móvil. WEBPUBLICA consulta backend por red interna con API_INTERNAL_URL futura. Admin utiliza /api tras adaptar resolución de URL; alternativa sin ese cambio: URL absoluta HTTPS conocida en build. No entregar http://backend:3001 al navegador. Mantener /api en proxy_pass, no eliminar el prefijo. Pasar Host y cabeceras de proxy con una política de confianza explícita; el HTTPS exterior del túnel no debe convertirse erróneamente en http por reescribir X-Forwarded-Proto desde un enlace local HTTP. Preservar streaming RSC sin buffering indiscriminado, assets /_next y multipart. No hay WebSockets de negocio que obliguen a otro servicio.

**Cookies/CORS:** admin+API bajo mismo origen evita cookies de terceros y reduce configuración. Mantener HttpOnly, Secure en HTTPS, cookie host-only; escoger SameSite apropiado al diseño y modificar la política forzada solo con pruebas de regresión. No abrir CORS '*' con credentials. CORS no sustituye protección CSRF ni permiso de ruta: evaluar Origin/Referer y token CSRF para acciones con cookies, especialmente con SameSite=None y multipart. API pública SSR no necesita CORS del navegador para su fetch interno; Android tampoco usa la política CORS de navegador. Eliminar orígenes Vercel si dejan de estar autorizados, no antes de confirmar continuidad anterior.

**Quick Tunnel para demo sin dominio:**

1. Dos procesos persistentes en VM: uno al listener público de Nginx, otro al listener administrativo; ambos Next quedan en raíz de su propia URL temporal.
2. Admin resuelve /api contra su origen; backend accesible también como URL-admin-temporal/api para APK. Pública usa API interna. Por ello no es necesario reconstruir las webs por cada hostname si se hace previamente ese ajuste. Sin ajuste, cada URL temporal nueva obliga a reconstruir admin.
3. Registrar solo URLs no sensibles y actualizar allowlist CORS con orígenes concretos. Maps requiere restricciones de origen nuevas; para demo usar fallback OSM si no hay clave restringida compatible, sin desactivar restricciones del proyecto real.
4. Esperar URL definitiva de esa sesión y después compilar APK con API_BASE_URL. Al reiniciar el túnel puede cambiar la URL: ese APK queda obsoleto. No prometer que --dart-define se cambie en runtime.
5. cloudflared debe correr en **VM como systemd o contenedor con reinicio**, nunca únicamente en runner GitHub, cuyo cierre terminaría el servicio.

Quick Tunnel no ofrece estabilidad ni SLA, tiene límite de 200 solicitudes simultáneas y no soporta SSE; comprobar streaming Next real en demo y no usarlo para una prueba de capacidad. Named Tunnel evita la rotación de hostname y la recompilación del APK por reinicio. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).

**80/443 docente:** un túnel saliente que termina HTTPS en Cloudflare no demuestra por sí solo que Nginx escuche 443 en la IP pública. Si se exige acceso directo por 443, configurar listener TLS con certificado válido para dominio (o certificado de origen con acceso limitado a Cloudflare en modo proxy), firewall y comprobación correspondiente. No decir que el requisito está satisfecho solo porque existe una URL trycloudflare. Para desarrollo local de imágenes de producción usar HTTPS local con certificado de prueba, o un perfil explícito de desarrollo; no cambiar NODE_ENV silenciosamente en producción para ocultar fallos de cookies. Evitar modo Flexible que deje sin TLS el origen de una publicación directa; con túnel, documentar la terminación y el enlace local.

## 15. Matriz de secretos y variables GitHub

**PROPUESTA.** Esta tabla define nombres de entrega, no acredita que existan en GitHub. Los nombres de aplicación de §4 se conservan al renderizar runtime/build. Guardar secretos por environment (QA/production) con acceso mínimo. No solicitar sus valores en este informe.

| Nombre(s) | Clase / alcance | Uso / mapeo y necesidad |
|---|---|---|
| DOCKER_USERNAME | Secret existente en workflow main; puede ser Variable | Cuenta Docker Hub; conservar nombre para reutilización |
| DOCKER_PASSWORD | Secret existente | Token Docker Hub de publicación, no contraseña personal; no imprimir |
| DOCKERHUB_USERNAME | Variable Compose anterior | Mapear explícitamente desde DOCKER_USERNAME; no confundir nombres |
| DOCKERHUB_READ_TOKEN | Secret opcional VM | Solo si imágenes privadas y se necesita pull autenticado separado |
| OCI_TENANCY_OCID, OCI_USER_OCID, OCI_FINGERPRINT | Variables restringidas o Secrets organizativos | Identificadores API OCI, no claves criptográficas; mapear a perfil OCI |
| OCI_API_PRIVATE_KEY | Secret | Clave API signing, archivo efímero 0600; distinta de SSH |
| OCI_API_KEY_PASSPHRASE | Secret opcional | Solo si la clave API está cifrada |
| OCI_REGION, OCI_COMPARTMENT_OCID, OCI_AVAILABILITY_DOMAIN | Variables | Región/compartment/dominio de disponibilidad realmente autorizados |
| OCI_SHAPE, OCI_OCPUS, OCI_MEMORY_GBS, OCI_BOOT_VOLUME_GBS | Variables | Recursos confirmados; no asumir free tier |
| OCI_IMAGE_OCID | Variable verificada | Imagen Ubuntu 24.04 compatible seleccionada en fase de implementación |
| OCI_VCN_CIDR, OCI_SUBNET_CIDR, SSH_ALLOWED_CIDRS | Variables | Red dedicada y acceso limitado |
| TF_STATE_BUCKET, TF_STATE_NAMESPACE, TF_STATE_KEY, TF_WORKSPACE | Variables restringidas | Estado remoto idéntico para CD/destroy y ejecuciones locales |
| TF_VERSION, NODE_VERSION, NPM_VERSION, FLUTTER_VERSION | Variables o pins versionados | Toolchains probadas; no obligatoriedad de gestionarlas todas en UI GitHub |
| SSH_PUBLIC_KEY | Variable | Clave pública para authorized_keys de VM |
| SSH_PRIVATE_KEY | Secret | Autenticación Ansible/SSH, temporal en runner |
| SSH_USER, SSH_KNOWN_HOSTS | Variables restringidas | Usuario e identidad de host verificada; IP proviene de Terraform |
| VNC_PASSWORD | Secret | Credencial VNC separada, no acceso abierto |
| JWT_ACCESS_SECRET, JWT_REFRESH_SECRET | Secrets production | Runtime backend exclusivamente |
| SUPABASE_SECRET_KEY | Secret production | Runtime backend exclusivamente; nunca Docker build ni cliente |
| SUPABASE_URL | Variable production restringida | Endpoint externo, conservando separación QA |
| SUPABASE_STORAGE_BUCKET_IMAGENES, SUPABASE_STORAGE_BUCKET_IMAGENES_USUARIOS, SUPABASE_STORAGE_BUCKET_DOCUMENTOS, SUPABASE_STORAGE_BUCKET_CONFIGURACIONES | Variables production | Cuatro buckets, privacidad confirmada |
| GOOGLE_MAPS_API_KEY | Secret backend | Restringido a APIs necesarias y origen servidor apropiado |
| GOOGLE_MAPS_ANDROID_API_KEY | Secret de entrega nuevo | Mapear a GOOGLE_MAPS_API_KEY solo en job APK; restringir package/SHA firma; recuperable desde APK |
| NEXT_PUBLIC_GOOGLE_MAPS_API_KEY | Variable pública restringida o Secret de entrega | Maps navegador; no secreto efectivo tras build |
| NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID, NEXT_PUBLIC_GOOGLE_MAPS_REGION, NEXT_PUBLIC_GOOGLE_MAPS_LANGUAGE | Variables build | Configuración pública web |
| NEXT_PUBLIC_API_URL | Variable build por imagen | Admin: URL absoluta estable actual, o /api tras ajuste; pública: no confundir con cliente navegador |
| API_INTERNAL_URL | Variable runtime **nueva** | Solo pública SSR después de modificar su cliente; DNS Compose interno |
| API_BASE_URL | Variable job APK | URL externa final con /api; compilada en app |
| NEXT_PUBLIC_APP_NOMBRE, NEXT_PUBLIC_ZONA_HORARIA, NEXT_PUBLIC_OPEN_STREET_MAP_TILE_URL | Variables build opcionales | Solo componentes que las consumen |
| FRONTEND_URL, FRONTEND_URL_PRODUCCION, FRONTEND_URLS | Variables runtime | CORS, sin comodines para cookies |
| NODE_ENV, PUERTO, PORT, HOSTNAME, NEXT_TELEMETRY_DISABLED | Variables runtime/build | Convenciones de contenedor, no secretos |
| COOKIE_ACCESS_TOKEN, COOKIE_REFRESH_TOKEN, COOKIE_DOMAIN, COOKIE_SECURE, COOKIE_SAME_SITE | Variables runtime | Respetar limitaciones verificadas en §4; corregir política antes de confiar en overrides |
| JWT_ACCESS_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN, GOOGLE_MAPS_REGION, GOOGLE_MAPS_LANGUAGE, OPEN_STREET_MAP_NOMINATIM_URL, OPEN_STREET_MAP_USER_AGENT | Variables runtime opcionales | Configuración backend no sensible |
| CLOUDFLARE_TUNNEL_TOKEN | Secret, Named Tunnel | Proceso persistente en VM; no necesario para Quick Tunnel |
| CLOUDFLARE_API_TOKEN | Secret opcional | Solo si automatizar DNS/túnel vía API/Terraform; scope mínimo de zona |
| CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_ZONE_ID, CLOUDFLARE_TUNNEL_ID | Variables restringidas | Identificadores para automatización elegida |
| HOST_ADMIN, HOST_PUBLICA, HOST_API | Variables | Hostnames elegidos, no valores inventados |
| ORIGIN_TLS_CERT, ORIGIN_TLS_PRIVATE_KEY | Certificado público / Secret privado, condicionales | Solo si Nginx termina TLS con certificados entregados; alternativa renovación ACME |
| ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD | Secrets condicionales | Firma Android propia futura; no necesarios para demo firmada debug, sí distribución formal |
| QA_SUPABASE_URL, QA_SUPABASE_PROJECT_REF | Variables QA | Endpoint permitido y guardia anti-producción |
| QA_SUPABASE_SECRET_KEY | Secret QA | Proyecto exclusivamente de pruebas; no crear alias a secret productivo |
| QA_STORAGE_BUCKET_IMAGENES, QA_STORAGE_BUCKET_IMAGENES_USUARIOS, QA_STORAGE_BUCKET_DOCUMENTOS, QA_STORAGE_BUCKET_CONFIGURACIONES | Variables QA | Aislamiento de cuatro tipos de almacenamiento |
| QA_DATABASE_URL | Secret QA condicional | Solo seed/esquema por SQL cuando se decida; no requerida por backend actual |
| QA_JWT_ACCESS_SECRET, QA_JWT_REFRESH_SECRET | Secrets QA o valores efímeros generados | Mapear a JWT_* en servidor de pruebas, distintos y nunca producción |
| QA_ADMIN_USER, QA_ADMIN_PASSWORD, QA_BROKER_USER, QA_BROKER_PASSWORD, QA_SECRETARIA_USER, QA_SECRETARIA_PASSWORD, QA_ASESOR_A_USER, QA_ASESOR_A_PASSWORD, QA_ASESOR_B_USER, QA_ASESOR_B_PASSWORD | Datos sintéticos de fixture; passwords como Secrets/efímeros | Preferir generación por run_id sobre cuentas compartidas; no son nombres actuales del código |
| QA_ALLOW_SEED, QA_RUN_ID, E2E_ADMIN_BASE_URL, E2E_PUBLICA_BASE_URL, E2E_API_BASE_URL | Variables de test nuevas | Guardias, aislamiento y URLs Playwright; sin tokens en URLs |
| PUBLICO_TEST_FRONTEND | Variable local opcional | Ruta de checkout alternativo en test SSR; no requiere GitHub secret |
| IMAGE_TAG, PUBLIC_PORT, ADMIN_PORT | Variables Compose heredadas | Revisar al consolidar; preferir digest/sha, 8080 solo local/túnel cuando corresponda |
| DEPLOY_ENVIRONMENT, PROJECT_ID | Variables workflow nuevas | Identificación estable de stack y validación de destroy |

No es necesario trasladar a GitHub rutas personales, IDs de teléfonos, IP LAN, sdk.dir de android/local.properties, metadatos .dart_tool o variables por defecto que se fijarán en archivos versionados. Las nuevas variables de test/proxy no son funcionales hasta que exista código que las consuma. Mantener un único origen de configuración por ambiente y evitar duplicar nombres sin mapeo.

## 16. Riesgos y bloqueos

Estado al 25/11/2026. Los riesgos R01–R27 de la auditoría estática se conservan; se actualiza su estado y se añaden R28–R31.

| ID | Severidad | Evidencia exacta / hecho | Impacto o inferencia | Estado / corrección futura |
|---|---|---|---|---|
| R01 | Alta | dev sin despliegue; main con P33; el cliente admin difiere en `new URL` | Copiar Docker de main a dev con `/api` provoca una URL inválida | Abierto: reconciliar y probar imágenes limpias |
| R02 | Alta | Ambas `next.config.ts` sin `output: 'standalone'` (solo se añadió `distDir` configurable) | Los Dockerfiles standalone de main no encontrarán la salida | Abierto |
| R03 | Alta | `cookies.util.ts` fuerza Secure/None en producción | El login por HTTP con IP puede fallar | Abierto. Las pruebas usan `NODE_ENV=test` + `localhost` (Lax), sin tocar la política de producción |
| R04 | Alta | `WEBADMIN/USUARIOS.md` versionado con información de acceso | Posible credencial divulgada | Abierto. No se usó ni se reprodujo |
| R05 | Alta | `usuario.util.ts::construirContraseniaInicial` y frontend `usuarios.ts` | Credencial inicial derivable; además provoca **D-05** | Abierto: contraseña aleatoria y cambio obligatorio |
| R06 | Alta | `cerrarSesion`/refresh sin revocación | Un token copiado no se revoca | Abierto |
| R07 | Alta | SameSite=None sin CSRF identificado | Riesgo de acciones cross-site | Abierto |
| R08 | Alta | Varias llamadas no atómicas en `pagos.service.ts` | Concurrencia y fallos intermedios | **Confirmado por la prueba (D-01)**. Pendiente: transacción, RPC o índice único |
| R09 | Alta | Cruces de agenda validados antes de crear | Dos reservas de la misma franja | **Confirmado por la prueba (D-02)**. Pendiente: restricción de exclusión |
| R10 | Alta | Documentos con URL pública y firmada | Privacidad dependiente del bucket | Verificado en QA: bucket privado; el acceso sin firma falla. Producción no verificada |
| R11 | Alta | GET que escriben (configuración y agenda móvil) | Una prueba puede mutar producción | Mitigado en pruebas: solo Supabase QA local con guardias |
| R12 | Alta | 67 I y 70 E2E simulados | Requisito no acreditado | **Resuelto**: 164 integraciones reales y 60 E2E de navegador aprobadas |
| R13 | Alta | El workflow de main solo publica | Publica sin tests | Abierto (diseño §10–§11) |
| R14 | Alta | Sin IaC ni estado remoto | Pérdida de estado o destroy erróneo | Abierto |
| R15 | Media | Throttler global sin `trust proxy` | Tras un proxy todos comparten el límite | Abierto. **Confirmado en ejecución:** 39 E2E desde una sola IP superan 120/min (§6.2) |
| R16 | Media | El test de entorno usaba un helper duplicado | Falso positivo | **Resuelto**: usa `validarEntorno` real |
| R17 | Media | Carga, estrés y rendimiento sobre mocks | No miden capacidad | Abierto (fuera de alcance por instrucción) |
| R18–R21 | Media | Firma Android debug, fallback Maps, `.dockerignore`, JWT | Sin cambios | Abiertos |
| R22 | Media | Paginación en memoria de la agenda móvil | Escala | Abierto |
| R23–R26 | Media/Baja | MIME declarado, Quick Tunnel, mensajes de proveedor, logs locales | Sin cambios | Abiertos |
| R27 | Pendiente | RLS, buckets y esquema activos no consultados | No se certifica la seguridad operativa | Abierto: el esquema QA es el documental, no el activo |
| R28 | Media | Esquema QA = `BASEDATOSUPABASE.md` | Puede divergir del esquema real de producción | Contrastar con el esquema activo en una fase autorizada |
| R29 | Media | ESLint: 39 errores preexistentes en `src` del backend, 4 errores y 6 avisos preexistentes en `src` de las webs; 1546 errores en `test/` del backend (788 en suites reubicadas), casi todos `no-unsafe-*` por valores `any` de Jest/Supertest | Un job de lint estricto fallaría | Decidir entre corregirlos o aplicar un override de reglas para `test/` antes de exigir lint en CI |
| R30 | Baja | Next reescribe `tsconfig.json` al compilar con `distDir` distinto | Diffs automáticos | Documentado (§8.2) |
| R31 | Baja | `flutter test`/`pub get` modifican `pubspec.lock` y `analysis_options.yaml` | Diffs no intencionales | Restaurar con `git restore` (§20) |

Escaneo de secretos (25/11/2026): los archivos nuevos y modificados se revisaron con patrones de JWT completos, claves privadas, claves de Google/Supabase y tokens. Además se comparó su contenido con los valores de los `.env` locales, sin imprimirlos. Resultado en §20. Los fixtures solo contienen contraseñas sintéticas generadas o marcadores `@legacy-prime-qa.test`.

## 17. Archivos exactos que deberán crearse o modificarse posteriormente

Se conservan las rutas de infraestructura de la versión anterior (Docker, Compose, Nginx, workflows, Terraform, Ansible, ejemplos `.env`, `USUARIOS.md`, APK y documentación operativa). **Ninguna se creó.** Las filas de pruebas cambian así:

| Ruta | Acción futura | Objetivo |
|---|---|---|
| WEBADMIN/backend/Dockerfile, WEBADMIN/frontend/Dockerfile, WEBPUBLICA/frontend/Dockerfile, deploy/nginx/Dockerfile y sus `.dockerignore` | Recuperar de main y adaptar | Multi-stage, standalone, sin `.env`; excluir también `test-results`, `coverage`, `.next-e2e` y `test/soporte/supabase-qa/supabase/.temp` |
| WEBADMIN/frontend/next.config.ts, WEBPUBLICA/frontend/next.config.ts | Modificar | Añadir `output: 'standalone'` **conservando** `distDir: process.env.NEXT_DIST_DIR \|\| ".next"` |
| WEBADMIN/frontend/src/lib/api/cliente-api.ts, WEBPUBLICA/frontend/src/lib/api/cliente-api.ts | Modificar | `/api` relativo y `API_INTERNAL_URL` |
| WEBADMIN/backend/src/common/utils/cookies.util.ts, configuracion.entorno.ts, configurar-aplicacion.ts | Reconciliar | Cookies, CORS, `trust proxy` y CSRF |
| compose.yaml, compose.build.yaml, .env.example, WEBADMIN/backend/.env.example, WEBADMIN/frontend/.env.example, WEBPUBLICA/frontend/.env.example, deploy/backend.env.example, .gitignore raíz | Crear | Igual que la versión anterior |
| deploy/nginx/default.conf, deploy/nginx/proxy-common.conf, deploy/desplegar.sh | Recuperar/adaptar | Igual |
| .github/workflows/validar.yml, ci-dev.yml, cd-main.yml, destroy.yml | Crear | Usar los jobs y comandos verificados de §10 |
| terraform/*.tf, terraform/backend.hcl.example, terraform/terraform.tfvars.example, terraform/.terraform.lock.hcl | Crear | Igual (§12) |
| ansible/ansible.cfg, requirements.yml, playbooks/site.yml, inventory/hosts.yml.example, roles base, docker, firewall, vnc, app y cloudflared con sus templates | Crear | Igual (§13) |
| WEBADMIN/backend/src/modules/pagos/* y esquema (índice único parcial o RPC) | Modificar con autorización | Corregir D-01 |
| WEBADMIN/backend/src/modules/visitas/* y esquema (exclusión de rangos) | Modificar con autorización | Corregir D-02 |
| WEBADMIN/frontend/src/lib/utils/usuarios.ts + `common/utils/usuario.util.ts` | Modificar con autorización | Corregir D-05 / R05 |
| WEBADMIN/backend/src/common/dto/paginacion-query.dto.ts | Modificar con autorización | Corregir D-03 |
| WEBADMIN/backend/package.json | Modificar al corregir D-01/D-02 | Añadir `test:invariantes` a `test:ci` |
| MOVIL/app_agencia_movil/test/features/... e integration_test/flujos_asesor_test.dart | Crear | Escenarios D01–D12 (§8.3) |
| ~~e2e/package.json, e2e/playwright.config.ts, e2e/tests/...~~ | **Descartado** | Sustituido por Playwright por frontend (§9) |
| ~~WEBADMIN/backend/test/practica-4-2/...~~ | **Descartado** | Implementado en `test/unitarias`, `test/integracion/persistencia`, `test/integracion/invariantes` y `test/soporte/qa` |
| ~~supabase/migrations/0001_esquema_qa.sql~~ | **Implementado** en `WEBADMIN/backend/test/soporte/supabase-qa/supabase/migrations/20260101000000_esquema_documental_qa.sql` | Esquema QA reproducible, solo para pruebas |

### Inventario de cambios de esta actualización

| Tipo | Rutas |
|---|---|
| Creados | `CORRER-TODAS-LAS-PRUEBAS.md`; `WEBADMIN/backend/test/jest-{unitarias,integracion,integracion-real,invariantes,funcionales,no-funcionales,cobertura}.json`; `test/unitarias/**` (nuevos y ampliados); `test/integracion/persistencia/**`; `test/integracion/invariantes/**`; `test/soporte/qa/**`; `test/soporte/supabase-qa/**`; `test/soporte/supabase-falso.ts`; `test/soporte/app-modulo-completo.ts`; `WEBADMIN/frontend/playwright.config.ts` y `test/**`; `WEBPUBLICA/frontend/playwright.config.ts`, `test/e2e/**` y `test/soporte/**`; los cuatro `CORRER-PRUEBAS.md` de `test/` (el del backend reescrito) |
| Movidos | `WEBADMIN/backend/test/practica-3-2/{unitarias,integracion,e2e,funcionales,no-funcionales,soporte}` → `test/{unitarias,integracion/servicios,e2e/api,funcionales,no-funcionales,soporte}` (98 rutas antiguas); `src/app.controller.spec.ts` → `test/unitarias/app/`; `test/app.e2e-spec.ts` → `test/e2e/salud/` |
| Eliminados | Las configuraciones `test/practica-3-2/jest-*.json` (sustituidas por `test/jest-*.json`); en `package.json`, los scripts `test:cov` y `test:watch` y el bloque `jest` inline |
| Modificados | `WEBADMIN/backend/{package.json,package-lock.json,.gitignore,test/jest-e2e.json,test/CORRER-PRUEBAS.md}`; `src/modules/imagenes-propiedad/imagenes-propiedad.service.ts` (D-04); `WEBADMIN/frontend` y `WEBPUBLICA/frontend`: `package.json`, `package-lock.json`, `.gitignore`, `next.config.ts`, `tsconfig.json` (automático) y `eslint.config.mjs` (ignora `.next-e2e/**` y `test-results/**`); `INICIAR-TODOS-LOCAL.md` (comandos de prueba actualizados) |
| Efectos secundarios a restaurar | `MOVIL/app_agencia_movil/pubspec.lock`, `MOVIL/app_agencia_movil/analysis_options.yaml` (§20) |

## 18. Plan de implementación por fases

| Fase | Trabajo | Estado al 25/11/2026 |
|---|---|---|
| 0. Decisiones y evidencia | Rama a evaluar, OCI, dominio, QA | Pendiente (§19) |
| 1. Configuración | Ejemplos, ignores, URL admin, API interna, cookies, standalone | Pendiente. Solo se añadió `distDir` configurable |
| 2. Regresión aislada | Suites antiguas reubicadas y ejecutadas | **Hecho**: verde |
| 3. QA reproducible | Supabase local, seed/cleanup, integración real | **Hecho**: 164 casos, 0 residuos, 2 ejecuciones |
| 4. Navegador local | Playwright y Chromium | **Hecho**: 39 + 21 |
| 5. Docker local | Imágenes y Compose | Pendiente |
| 6. CI-dev | Workflow con los comandos de §10 | Pendiente (no autorizado en esta etapa) |
| 7–11 | OCI, Ansible/HTTPS, CD-main, APK, destroy | Pendientes, sin cambios de diseño |

Comandos de regresión vigentes (sustituyen a los de `practica-3-2`), desde `WEBADMIN/backend`:

~~~sh
npm ci
npm run build
npm run test:unitarias
npm run test:integracion
npm run test:e2e
npm run test:funcionales
npm run test:no-funcionales
npm run qa:supabase:iniciar && npm run qa:supabase:estado
npm run test:integracion:real
npm run test:invariantes      # falla hasta corregir D-01/D-02
npm run test:cobertura
npm run qa:supabase:detener
~~~

Webs: `npm ci`, `npm run lint`, `npm run build` y `npm run test:ci`. Móvil: `flutter pub get`, `flutter analyze` y `flutter test`. La guía completa está en `CORRER-TODAS-LAS-PRUEBAS.md`. Los comandos Docker, Terraform y Ansible de la versión anterior siguen siendo futuros y no se ejecutaron.

### Evidencia mínima a entregar al docente

SHA y ramas; resultados de §6.2 y cobertura de §6.3 (regenerables con los comandos documentados); reporte Playwright HTML/JUnit de una ejecución limpia; matriz §7; defectos §8.1. Para la fase de infraestructura: imagen por digest, `terraform plan`/outputs sin secretos, VM Ubuntu 24.04, Ansible idempotente, URLs HTTPS, APK y destroy. No anexar `.env`, claves, tokens, dumps reales ni traces con sesiones operativas.

## 19. Información externa pendiente

No se solicitan valores de credenciales en este documento. Deben configurarse por canales seguros cuando se implemente.

- Confirmar si la entrega evaluará dev actual, main o una integración revisada; snapshots remotos pueden estar desactualizados porque no se hizo fetch.
- Región/compartment OCI autorizados, presupuesto, cuotas, shape disponible y arquitectura; ninguna fue comprobada contra cuenta real.
- Estado existente de recursos de prácticas anteriores: no asumir que pueden destruirse ni que están bajo Terraform.
- Ubicación del bucket de estado y responsables de bootstrap, recuperación y revisión de planes.
- Método de SSH para CI (origen permitido y validación host key) y usuario de VM; política de VNC y acceso docente.
- Cuenta/repositorios Docker Hub públicos o privados; permisos de publicar y de leer.
- Disponibilidad de dominio/zona Cloudflare; preferencia demo Quick Tunnel o host estable. Confirmar si docente exige listener 443 directo en VM además de HTTPS por Cloudflare.
- Proyecto Supabase exclusivo QA, esquema real revisable, políticas Storage/RLS, semillas ficticias y mecanismo de reset limitado. Sin esto no puede certificarse integración persistente segura.
- Vigencia de la información en USUARIOS.md y necesidad de rotación, sin copiar credenciales al informe.
- Claves Maps separadas/restringidas para backend, navegador y Android, APIs habilitadas, facturación/cuotas y certificado de firma Android.
- SDK Flutter/Node definitivo a fijar en CI; los instalados localmente no están fijados por repositorio.
- APK solo demostración o distribución formal con firma propia, identificador definitivo y dispositivos/versiones Android objetivo.
- Reglas de duración máxima/revocación de sesión y tolerancias de concurrencia acordadas; pruebas muestran brechas, no autorizan alterar negocio arbitrariamente.
- Acceso a evidencias de ejecución anteriores si se desea compararlas; los resultados del PDF son históricos y no se revalidaron.

## 20. Checklist final de cumplimiento

| Requisito | Estado verificado al 25/11/2026 | Trabajo pendiente | Evidencia |
|---|---|---|---|
| >= 15 unitarias | **Cumplido**: 556 aprobadas | — | §6.2 |
| >= 15 integración real | **Cumplido**: 164 aprobadas con Supabase QA local; además 67 de servicio | Corregir D-01/D-02 para que pasen las 2 invariantes | §6.2, §8.1 |
| >= 15 E2E | **Cumplido**: 39 Playwright WEBADMIN + 21 WEBPUBLICA (Chromium) + 77 API | — | §6.2 |
| Casos positivos, negativos y límite | Cumplido: nombres `POSITIVO`/`NEGATIVO`/`LIMITE` en todas las categorías nuevas | — | §6.6 |
| Cobertura backend | 99.64 % sentencias, 91.85 % ramas, 99.66 % funciones, 99.62 % líneas (no llega al 100 %) | Código muerto y ramas de decoradores (§6.4) | §6.3 |
| Historias HU-01–48 | HU-01–30 cubiertas en navegador y/o persistencia (HU-09 sin navegador); HU-31–45 a nivel de API; HU-46 y HU-48 sin pruebas; HU-36 y HU-47 parciales | Flutter nativo | §7 |
| Datos de producción protegidos | Cumplido: Supabase local, guardias de destino, `.env` nunca leído por las pruebas, 0 residuos | — | §6.5 |
| Ejecución por categoría, carpeta, archivo y escenario | Cumplido y verificado | — | `CORRER-*.md` |
| Push a dev ejecuta CI | **No**: workflow no creado (fuera de alcance) | Crear `ci-dev.yml` con §10 | — |
| Ejecución en Ubuntu/GitHub Actions | **No validada** | Primera ejecución en un runner | — |
| Dockerfiles, Compose, Docker Hub, CD-main, Terraform, Ubuntu 24.04, red, VNC, firewall, Cloudflare, Ansible, destroy | Sin cambios respecto de la auditoría: no implementados | Fases 5–11 (§18) | §5, §11–§15 |
| Compatibilidad Render/Vercel | Conservada: `distDir` con valor por defecto `.next`; sin cambios en scripts de build/start, puertos ni variables productivas | — | §8.2 |
| Flutter cliente compartido | 5/5 pruebas existentes; API móvil cubierta en backend | `integration_test` | §7 |

### Verificación de entrega, limpieza y limitaciones

**Git:** rama `dev`, HEAD `5dea053` sin cambios; **sin commits, push, merges, resets ni cambios de rama**. `git status` final: 23 rutas versionadas modificadas o eliminadas fuera de `practica-3-2` (detalle en §17), 98 rutas eliminadas de `test/practica-3-2` (contenido reubicado) y 165 archivos nuevos sin seguimiento (incluidos `INSTRUCCIONES-CLAUDE.md` y este informe, que ya estaban sin seguimiento al empezar). Se revisó el diff de cada archivo productivo (§8.2).

**Flutter:** `MOVIL/app_agencia_movil/pubspec.lock` y `analysis_options.yaml` aparecen modificados. Los escribió la misma ejecución de herramienta (24/11 22:36:01, con 80 ms de diferencia), sin cambios previos del usuario. `pubspec.lock` solo actualiza los paquetes fijados por el SDK (`matcher` 0.12.20, `meta` 1.19.0, `test_api` 0.7.12, `vector_math` 2.4.4) a los del Flutter 3.47.5 local. `analysis_options.yaml` añade un bloque `analyzer: exclude` de carpetas de plataforma. **No se restauraron** porque la acción `git restore` no fue autorizada por la política de permisos. Restaurar manualmente desde la raíz del repositorio:

~~~sh
git restore MOVIL/app_agencia_movil/pubspec.lock MOVIL/app_agencia_movil/analysis_options.yaml
~~~

**Limpieza realizada:** se eliminaron `WEBADMIN/backend/coverage/` (tras registrar la cobertura en §6.3), `WEBADMIN/frontend/.next-e2e/`, `WEBADMIN/frontend/test-results/`, `WEBPUBLICA/frontend/.next-e2e/` y `WEBPUBLICA/frontend/test-results/` (reportes HTML, JUnit y JSON, traces y capturas). No había `playwright-report/` ni `blob-report/`. Se conservaron `node_modules/`, `.next/`, `dist/` (salida de `nest build`, ignorada y ya existente), los logs preexistentes `WEBADMIN/backend/backend.start*.log` (mayo de 2026) y toda la infraestructura necesaria para volver a ejecutar las pruebas. Ningún archivo de `test/soporte` queda sin uso. La carpeta ignorada `.github/modernize/java-upgrade/` (creada el 25/11 a las 07:36 por una extensión del editor, no por este trabajo y sin workflows) no se tocó.

**Servicios:** Supabase QA detenido con `npm run qa:supabase:detener`. Antes de detenerlo solo había 5 contenedores `supabase_*_legacy-prime-qa` en ejecución; después, ninguno. Se borraron sus volúmenes y no se tocó ningún otro contenedor. Los puertos 3100–3103 y 55420–55422 quedaron libres. Residuos QA tras la última ejecución: 0 en todas las tablas.

**`.gitignore`:** excluyen `coverage/`, `dist/`, `.env*`, `test-results/`, `playwright-report/`, `blob-report/`, `playwright/.cache/`, `.next-e2e/`, `*.storageState.json` y el estado del CLI de Supabase (`.temp`, `.branches`).

**Secretos:** se escanearon los 186 archivos nuevos o modificados buscando JWT completos, claves privadas, claves de Google y Supabase, tokens de GitHub y URLs de proyectos Supabase en la nube. También se comparó su contenido con los 7 valores de tipo secreto (`*SECRET*`, `*KEY*`, `SUPABASE_URL`…) de los `.env` locales, sin imprimirlos. **Cero coincidencias reales.** La única detección es un JWT deliberadamente inválido (`…firmaInvalida`) de una prueba negativa. No se usaron datos de `WEBADMIN/USUARIOS.md`.

**Lint:** `npm run lint` en las webs muestra solo los problemas preexistentes de `src`. Los artefactos E2E quedaron ignorados en `eslint.config.mjs`. `test/` de ambas webs está limpio. En el backend, véase R29.

**Limitaciones:** no se ejecutó la batería en Ubuntu ni en GitHub Actions; no hay pruebas Flutter nativas; el esquema QA es el documental; no se hicieron pruebas de carga reales. Los defectos D-01, D-02, D-03 y D-05 siguen abiertos porque no se autorizaron más cambios productivos.
