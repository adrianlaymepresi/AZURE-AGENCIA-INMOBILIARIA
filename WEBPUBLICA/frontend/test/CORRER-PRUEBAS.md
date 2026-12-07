# Pruebas de WEBPUBLICA

Los comandos se ejecutan desde `WEBPUBLICA/frontend`. Se comprobaron en Windows 11 con Git Bash, Node 24.11.1 y Playwright 1.65.1. Hay dos suites independientes:

| Suite | Comando | Casos | Necesita |
|---|---|---:|---|
| Continuidad SSR (`node:test`, preexistente) | `npm run test:publico` | 14 subcasos hoja + 1 contenedor | Nada: levanta su propia API ficticia y Next con Webpack |
| E2E de navegador (Playwright + Chromium) | `npm run test:e2e` | 21 | Docker con Supabase QA iniciado |
| Ambas (CI) | `npm run test:ci` | 35 | Supabase QA |

## 1. Continuidad SSR

```bash
npm ci
npm run test:publico            # ≈ 17 s; 14 subcasos dentro de un único test padre
```

Los 14 subcasos se ejecutan juntos porque comparten un único servidor Next y una API ficticia. `--test-name-pattern` no permite aislar uno: el test padre no coincide con el patrón y no se ejecuta nada. Para escenarios concretos de continuidad en navegador, usa Playwright: `npx playwright test -g "Continuidad"`. Detalles en `test/README.md`. Usa el directorio `.next` del proyecto, así que no ejecutes `npm run dev` del mismo frontend a la vez.

## 2. E2E de navegador

Chromium → Next.js de WEBPUBLICA (build de producción, `next start`) → proxy de pruebas → API NestJS QA → Supabase QA local. Las peticiones a hosts externos (tiles de mapas, WhatsApp, Google) se bloquean con un fixture automático.

Requisitos (una sola vez):

```bash
cd ../../WEBADMIN/backend && npm ci && npm run qa:supabase:iniciar && npm run qa:supabase:estado
cd ../../WEBPUBLICA/frontend && npm ci && npm run test:e2e:instalar-navegador
```

Procesos que Playwright levanta y detiene automáticamente:

| Proceso | Puerto | Origen |
|---|---|---|
| API NestJS QA | 3101 | `WEBADMIN/backend/test/soporte/qa/servidor-backend-qa.cjs` |
| Proxy de fallos controlados | 3103 | `test/soporte/proxy-api-controlada.mjs` (reenvía a 3101; modos `normal`, `503`, `red`, `json-invalido`, `lento`) |
| WEBPUBLICA (`next build` + `next start`) | 3102 | `test/soporte/servidor-next-e2e.mjs` (compila en `.next-e2e`, no toca `.next`) |

El proxy existe porque `page.route` no intercepta el `fetch` que Next hace en el servidor (SSR). Así se simulan caídas de la API sin modificar código productivo.

```bash
npm run test:e2e                     # 21 casos
npm run test:e2e:headed
npm run test:e2e:reporte             # abre test-results/reporte-html
npx playwright test test/e2e/catalogo
npx playwright test test/e2e/propiedades/hu-21-hu-30-detalle-asesores-continuidad.spec.ts
npx playwright test -g "HU-28"
npx playwright test -g "Continuidad"
E2E_OMITIR_BUILD=true QA_OMITIR_COMPILACION=true npx playwright test   # reutiliza builds previos
```

| Archivo | Casos | Historias |
|---|---:|---|
| `test/e2e/catalogo/hu-23-hu-25-catalogo-filtros-mapa.spec.ts` | 7 | HU-23, HU-24, HU-25, HU-26, HU-29 |
| `test/e2e/propiedades/hu-21-hu-30-detalle-asesores-continuidad.spec.ts` | 14 | HU-21, HU-22, HU-26, HU-27, HU-28, HU-30 y continuidad ante 503, red caída y JSON inválido |
| **Total** | **21** | |

Variables opcionales: `E2E_PUERTO_WEBPUBLICA` (3102), `E2E_PUERTO_PROXY` (3103), `QA_PUERTO_BACKEND` (3101), `E2E_BASE_URL`, `E2E_API_URL` (por defecto `http://localhost:3103/api`), `E2E_API_DESTINO` (por defecto `http://localhost:3101`), `E2E_OMITIR_BUILD`, `QA_OMITIR_COMPILACION`, `E2E_CONSERVAR_DATOS` y `CI` (1 reintento).

## 3. Artefactos y limpieza

`test-results/` (reportes HTML, JUnit y JSON, y traces y capturas solo en fallos) y `.next-e2e/` están en `.gitignore`. Para borrarlos:

```bash
rm -rf test-results .next-e2e
```

## 4. En CI (Ubuntu): pasos documentados, workflow no creado

```bash
cd WEBADMIN/backend && npm ci && npm run qa:supabase:iniciar
cd ../../WEBPUBLICA/frontend && npm ci && npx playwright install --with-deps chromium
CI=true npm run test:ci
```

No ejecutes este job en paralelo con el de WEBADMIN sobre el mismo runner: ambos usan el puerto 3101 y la misma instancia de Supabase QA.
