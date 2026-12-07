BACKEND

cd WEBADMIN/backend
npm run start:dev

--------------------------------------------------------------------------------

PRUEBAS BACKEND

cd WEBADMIN/backend

npm run test:unitarias

PARA PROBAR UN ARCHIVO EN ESPECIFICO
npx jest --config test/jest-funcionales.json test/funcionales/humo/humo-principales.spec.ts

TODAS LAS PRUEBAS (backend, WEBADMIN, WEBPUBLICA y movil): ver CORRER-TODAS-LAS-PRUEBAS.md en la raiz

--------------------------------------------------------------------------------

WEB ADMINISTRATIVA FRONTEND

cd WEBADMIN/frontend
npm run dev 

--------------------------------------------------------------------------------

WEB PUBLICA FRONTEND

cd WEBPUBLICA/frontend
npm run dev 

--------------------------------------------------------------------------------

APLICACION MOVIL FLUTTER

cd MOVIL/app_agencia_movil

VERIFICAR DEVICES
flutter devices

CELULAR ADRIAN:

flutter run -d RFCT41BB0MF --dart-define=API_BASE_URL=http://192.168.1.4:3001/api
flutter run -d RFCT41BB0MF --dart-define=API_BASE_URL=https://legacy-prime-backend.onrender.com/api

CASO DE ESTAR EN LA UNIVERSIDAD EN MI CELULAR:

cd MOVIL/app_agencia_movil
"/c/Users/Presi/AppData/Local/Android/Sdk/platform-tools/adb.exe" reverse tcp:3001 tcp:3001
flutter run -d RFCT41BB0MF --dart-define=API_BASE_URL=http://127.0.0.1:3001/api

---------------------------------------------------------------------------------

OTROS

flutter run -d R5CR218ADAL : Esto para hacer correr en el celular PODEROSA.
flutter run -d R8YW70N9MSL : Esto para hacer correr en el celular MORADO.

HACER CORRER CON LA VARIABLE DE COMUNICACION HACIA EL BACKEND

flutter run -d R8YW70N9MSL --dart-define=API_BASE_URL=http://192.168.1.6:3001/api

CELULAR JESUS:

flutter run -d p7dmt4deibinpj9t --dart-define=API_BASE_URL=http://10.238.78.101:3001/api

CELULAR NICOLAS:

flutter run -d 166667062W011908 --dart-define=API_BASE_URL=http://192.168.94.137:3001/api

para la direccion IPV4 que es esta (192.168.1.6) es en funcion al internet donde ambos dispositivos 
BACKEND y celular deben estar conectados.

SI NO APARECE EL DISPOSITIVO AL HACER: flutter devices
CONFIGURACIONES -> OPCIONES DE DESARROLLADOR -> DEPURACION USB (Apagar y volver a encender)
Nos preguntara si deseamos permitir marcamos que si y listo.
