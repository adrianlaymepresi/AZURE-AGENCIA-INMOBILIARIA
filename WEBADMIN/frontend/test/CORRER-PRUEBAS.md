# Pruebas E2E de navegador de WEBADMIN (Playwright + Chromium)

Los comandos se ejecutan desde `WEBADMIN/frontend`. Se comprobaron en Windows 11 con Git Bash, Node 24.11.1 y Playwright 1.65.1.

Son pruebas reales de extremo a extremo: Chromium → Next.js de WEBADMIN (build de producción, `next start`) → API NestJS (compilada) → Supabase QA local (PostgREST y Storage). No se simula ninguna capa de negocio. Las peticiones a hosts externos (Google Maps, tiles OSM, etc.) se bloquean con un fixture automático, así que las pruebas no dependen de Internet.

## 1. Requisitos (una sola vez)

```bash
cd WEBADMIN/backend && npm ci && npm run qa:supabase:iniciar && npm run qa:supabase:estado
cd ../frontend && npm ci && npm run test:e2e:instalar-navegador
```

- Docker en ejecución y Supabase QA iniciado (ver `WEBADMIN/backend/test/CORRER-PRUEBAS.md`).
- No necesitas iniciar el backend ni el frontend a mano. Playwright los levanta (`webServer`) y los detiene al terminar:

| Proceso | Puerto | Origen |
|---|---|---|
| API NestJS QA | 3101 | `WEBADMIN/backend/test/soporte/qa/servidor-backend-qa.cjs` (ejecuta `nest build` en `dist/`, que está ignorado por Git, y arranca con variables QA sin `.env`) |
| WEBADMIN (Next, `next build` + `next start`) | 3100 | `test/soporte/servidor-next-e2e.mjs` (compila en `.next-e2e`, no toca `.next`) |

Los puertos 3100 y 3101 deben estar libres. `reuseExistingServer` está en `false`, así que nunca se reutiliza un servidor que hayas iniciado tú.

## 2. Ejecutar

**Duración:** la suite completa tarda ≈ 9.5 min (9.2 min reutilizando el build). La API mantiene su Throttler productivo (120 solicitudes / 60 s / IP) y toda la suite sale de una sola IP local. Por eso `test/soporte/fixtures.ts` dosifica las solicitudes del navegador a la API QA: como máximo 100 por minuto, y antes de cada caso espera a tener margen. Sin esta dosificación aparecen respuestas 429 y fallos de login a partir del caso ~25. Ejecutar un archivo o un escenario suelto es mucho más rápido.

```bash
npm run test:e2e                       # 39 casos, Chromium headless
npm run test:e2e:headed                # con navegador visible
npm run test:e2e:reporte               # abre test-results/reporte-html
npm run test:ci                        # igual que test:e2e (para CI)
```

Por carpeta, archivo o escenario:

```bash
npx playwright test test/e2e/auth
npx playwright test test/e2e/usuarios/hu-05-hu-06-empleados-usuarios.spec.ts
npx playwright test -g "HU-14"
npx playwright test test/e2e/contratos -g "NEGATIVO"
npx playwright test --list             # lista los casos sin ejecutarlos
```

Repetir sin recompilar (cuando ya existe un build de una ejecución anterior):

```bash
E2E_OMITIR_BUILD=true QA_OMITIR_COMPILACION=true npx playwright test
```

En PowerShell: `$env:E2E_OMITIR_BUILD='true'; $env:QA_OMITIR_COMPILACION='true'; npx playwright test`.

## 3. Archivos

| Archivo | Casos | Historias |
|---|---:|---|
| `test/e2e/auth/hu-01-hu-02-sesion.spec.ts` | 8 | HU-01, HU-02 (login por rol, credenciales inválidas, inactivo, restauración, refresh, logout, ruta protegida) |
| `test/e2e/usuarios/hu-03-hu-04-hu-19-perfil-roles-configuracion.spec.ts` | 8 | HU-03, HU-04, HU-19 |
| `test/e2e/usuarios/hu-05-hu-06-empleados-usuarios.spec.ts` | 3 | HU-05, HU-06 (incluye la evidencia del defecto D-05) |
| `test/e2e/clientes/hu-07-hu-08-clientes-propietarios.spec.ts` | 6 | HU-07, HU-08 |
| `test/e2e/propiedades/hu-10-hu-13-propiedades-archivos.spec.ts` | 6 | HU-10 a HU-13, HU-20 |
| `test/e2e/contratos/hu-14-hu-15-contratos-pagos.spec.ts` | 3 | HU-14, HU-15 |
| `test/e2e/visitas/hu-16-hu-18-visitas-dashboard.spec.ts` | 5 | HU-16 a HU-18 (fecha congelada solo en el navegador para las reglas de 24 h) |
| **Total** | **39** | |

Soporte: `test/soporte/preparacion-global.ts` siembra datos sintéticos con un marcador de ejecución (`semilla-e2e.cjs` del backend). `limpieza-global.ts` los elimina, salvo que se defina `E2E_CONSERVAR_DATOS=true` (solo para depurar; después ejecuta `npm run qa:limpiar` en el backend). `fixtures.ts` y `paginas.ts` contienen la sesión por rol, el bloqueo de red externa y los helpers de página. `datos-e2e.ts` lee el archivo temporal de la semilla en `test-results/.qa-e2e/`, ignorado por Git. Ahí también se guarda la ventana de dosificación de solicitudes.

## 4. Variables opcionales

| Variable | Defecto | Uso |
|---|---|---|
| `E2E_PUERTO_WEBADMIN` | 3100 | Puerto de Next en las pruebas |
| `QA_PUERTO_BACKEND` | 3101 | Puerto de la API QA |
| `E2E_BASE_URL` | `http://localhost:3100` | baseURL de Playwright |
| `E2E_API_URL` | `http://localhost:3101/api` | `NEXT_PUBLIC_API_URL` para el build de prueba |
| `E2E_OMITIR_BUILD` / `QA_OMITIR_COMPILACION` | sin definir | Reutilizan el build previo |
| `E2E_CONSERVAR_DATOS` | sin definir | No limpia los datos sembrados |
| `CI` | sin definir | Activa 1 reintento |

Usa siempre `localhost` y no `127.0.0.1`: las cookies de sesión son `SameSite=Lax` y el navegador y la API deben compartir sitio.

## 5. Artefactos y limpieza

Los resultados quedan en `test-results/`: `reporte-html/`, `junit-webadmin.xml`, `resultados-webadmin.json` y `artefactos/` (traces y capturas, solo si hay fallos). El build de prueba queda en `.next-e2e/`. Ambas carpetas están en `.gitignore` y se pueden borrar sin riesgo:

```bash
rm -rf test-results .next-e2e
```

Los traces contienen cookies de sesión de **usuarios sintéticos QA**. Aun así, no los publiques fuera del equipo.

## 6. En CI (Ubuntu): pasos documentados, workflow no creado

```bash
cd WEBADMIN/backend && npm ci && npm run qa:supabase:iniciar
cd ../frontend && npm ci && npx playwright install --with-deps chromium
CI=true npm run test:ci
```

Sube `WEBADMIN/frontend/test-results/` como artefacto con retención corta, incluso si el job falla.
