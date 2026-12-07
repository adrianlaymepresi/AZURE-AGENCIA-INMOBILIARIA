# Correr todas las pruebas — LEGACY PRIME

Guía para ejecutar toda la batería en orden. Los comandos se comprobaron el 25/11/2026 en Windows 11 con **Git Bash**, Node 24.11.1, npm 11.19.0, Docker Desktop, Supabase CLI 3.4.0 (devDependency), Playwright 1.65.1 + Chromium y Flutter 3.47.5. En Ubuntu son los mismos, salvo la instalación de Chromium (ver §4).

Detalle por proyecto:

- `WEBADMIN/backend/test/CORRER-PRUEBAS.md`: Jest, Supabase QA y cobertura.
- `WEBADMIN/frontend/test/CORRER-PRUEBAS.md`: Playwright de WEBADMIN.
- `WEBPUBLICA/frontend/test/CORRER-PRUEBAS.md`: Playwright y continuidad SSR de WEBPUBLICA.
- `MOVIL/app_agencia_movil/test/CORRER-PRUEBAS.md`: Flutter.

**Seguridad:** ninguna prueba usa la base de datos real ni el `.env` de producción. Las pruebas con datos reales usan un Supabase **local** en Docker (puertos 55421/55422) y abortan si el destino no es local.

## 1. Preparación (una sola vez)

```bash
cd WEBADMIN/backend   && npm ci && cd ../..
cd WEBADMIN/frontend  && npm ci && npm run test:e2e:instalar-navegador && cd ../..
cd WEBPUBLICA/frontend && npm ci && cd ../..
cd MOVIL/app_agencia_movil && flutter pub get && cd ../..
```

Docker Desktop debe estar en ejecución.

## 2. Orden recomendado (desde la raíz del repositorio)

```bash
# 1) Backend sin base de datos (rápidas)
cd WEBADMIN/backend
npm run test:unitarias          # 556
npm run test:integracion        # 67
npm run test:e2e                # 77
npm run test:funcionales        # 20
npm run test:no-funcionales     # 24

# 2) Supabase QA local + persistencia real
npm run qa:supabase:iniciar
npm run qa:supabase:estado
npm run test:integracion:real   # 164
npm run test:invariantes        # 2: hoy FALLAN por los defectos D-01 y D-02 (esperado, ver informe)
npm run test:cobertura          # 908 en una sola ejecución; reporte en coverage/consolidada/index.html
# Atajo de 1) + 2) sin invariantes ni cobertura:  npm run test:ci   (908, exit 0)

# 3) Navegador WEBADMIN (levanta API QA en 3101 y Next en 3100)
cd ../frontend
npm run test:e2e                # 39

# 4) WEBPUBLICA: continuidad SSR + navegador (API QA 3101, proxy 3103, Next 3102)
cd ../../WEBPUBLICA/frontend
npm run test:ci                 # 14 subcasos SSR + 21 Playwright

# 5) Flutter
cd ../../MOVIL/app_agencia_movil
flutter test                    # 5

# 6) Apagar Supabase QA
cd ../../WEBADMIN/backend
npm run qa:supabase:detener
```

Resultado esperado: todo en verde, salvo las 2 invariantes (defectos documentados en `INFORME-AUDITORIA-PRACTICA-4.2.md`, §8.1). Tiempos medidos en el equipo de desarrollo: backend sin DB ≈ 32 s en total; persistencia 33 s; cobertura 87 s; WEBADMIN ≈ 9.5 min (el ritmo lo impone el Throttler productivo de 120 solicitudes/min); WEBPUBLICA ≈ 30 s + 17 s de continuidad; Flutter 8 s. El primer `qa:supabase:iniciar` tarda varios minutos porque descarga imágenes Docker.

Los pasos 3 y 4 **no deben ejecutarse en paralelo**: ambos levantan la API QA en el puerto 3101 y comparten Supabase QA.

## 3. Ejecutar una parte concreta

| Qué | Comando (desde la carpeta del proyecto) |
|---|---|
| Una carpeta o módulo del backend | `npx jest --config test/jest-unitarias.json test/unitarias/pagos` |
| Un archivo del backend | `npx jest --config test/jest-integracion-real.json test/integracion/persistencia/visitas/hu-16-hu-17-hu-18-visitas-web.persistencia.spec.ts` |
| Una historia o escenario del backend | `npx jest --config test/jest-unitarias.json -t "HU-15"` |
| Una carpeta de Playwright | `npx playwright test test/e2e/contratos` |
| Un archivo de Playwright | `npx playwright test test/e2e/auth/hu-01-hu-02-sesion.spec.ts` |
| Un escenario de Playwright | `npx playwright test -g "HU-28"` |
| Repetir Playwright sin recompilar | `E2E_OMITIR_BUILD=true QA_OMITIR_COMPILACION=true npx playwright test` |
| Un archivo Flutter | `flutter test test/features/visitas/domain/reglas_asistencia_test.dart` |

En PowerShell las variables se definen antes del comando: `$env:E2E_OMITIR_BUILD='true'; $env:QA_OMITIR_COMPILACION='true'; npx playwright test`.

## 4. En GitHub Actions / Ubuntu (pasos documentados; **el workflow no está creado**)

```bash
# Backend
cd WEBADMIN/backend && npm ci
npm run qa:supabase:iniciar && npm run qa:supabase:estado
npm run test:ci && npm run test:cobertura

# WEBADMIN (mismo runner o runner propio con Supabase iniciado)
cd ../frontend && npm ci && npx playwright install --with-deps chromium
CI=true npm run test:ci

# WEBPUBLICA
cd ../../WEBPUBLICA/frontend && npm ci && npx playwright install --with-deps chromium
CI=true npm run test:ci

# Flutter (con subosito/flutter-action u otro instalador con la versión fijada)
cd ../../MOVIL/app_agencia_movil && flutter pub get --enforce-lockfile && flutter test

# Siempre al final
cd ../../WEBADMIN/backend && npm run qa:supabase:detener
```

`ubuntu-latest` incluye Docker, que es lo que necesita `supabase start`. No hay que configurar **ningún secreto** para las pruebas. Artefactos sugeridos: `WEBADMIN/backend/coverage/consolidada/`, `WEBADMIN/frontend/test-results/` y `WEBPUBLICA/frontend/test-results/`. **Pendiente:** la batería todavía no se ha ejecutado en un runner Ubuntu real.

## 5. Variables de entorno de las pruebas (todas opcionales)

| Variable | Defecto | Dónde |
|---|---|---|
| `QA_SUPABASE_URL`, `QA_SUPABASE_SECRET_KEY` | Se obtienen de `supabase status` local | Backend y Playwright |
| `QA_SUPABASE_PERMITIR_EXTERNO`, `QA_SUPABASE_HOST_PERMITIDO` | sin definir (solo se admite local) | Guardia QA |
| `QA_JWT_ACCESS_SECRET`, `QA_JWT_REFRESH_SECRET` | Aleatorios en cada ejecución | API QA |
| `QA_PUERTO_BACKEND` | 3101 | API QA |
| `QA_OMITIR_COMPILACION` | sin definir | No recompila la API si existe `dist/` |
| `E2E_PUERTO_WEBADMIN` / `E2E_PUERTO_WEBPUBLICA` / `E2E_PUERTO_PROXY` | 3100 / 3102 / 3103 | Playwright |
| `E2E_BASE_URL`, `E2E_API_URL`, `E2E_API_DESTINO` | URLs locales | Playwright |
| `E2E_OMITIR_BUILD` | sin definir | Reutiliza `.next-e2e` |
| `E2E_CONSERVAR_DATOS` | sin definir | No limpia los datos sembrados (luego ejecuta `npm run qa:limpiar` en el backend) |
| `CI` | sin definir | Activa 1 reintento en Playwright |

## 6. Limpieza de artefactos generados

Todos están en `.gitignore` y se regeneran solos:

```bash
rm -rf WEBADMIN/backend/coverage WEBADMIN/backend/test-results
rm -rf WEBADMIN/frontend/test-results WEBADMIN/frontend/.next-e2e
rm -rf WEBPUBLICA/frontend/test-results WEBPUBLICA/frontend/.next-e2e
```

`flutter test` puede modificar `MOVIL/app_agencia_movil/pubspec.lock` y `analysis_options.yaml`. Si no los cambiaste a propósito, restáuralos con `git restore` (ver `MOVIL/app_agencia_movil/test/CORRER-PRUEBAS.md`).
