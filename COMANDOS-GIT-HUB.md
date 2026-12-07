Presi@LAPTOP-NAM911L1 MINGW64 ~/Desktop/QUINTOSEMESTRE/Proyecto de Sistemas II/ProyectoIntegradorAgenciaInmobiliaria (dev)
$ git branch
* dev
  main

# VERIFICAR QUE ESTAMOS EN EL REPOSITORIO CORRECTO Y RAMA CORRECTA

git remote -v
git branch
git status

# CARGAR COMMIT

git add .
git commit -m "NUEVO CAMBIO: Descripcion"
git push origin dev

# LLEVAR RAMA dev A main

git checkout main
git pull origin main
git merge dev
git push origin main

# VOLVER A dev

git checkout dev