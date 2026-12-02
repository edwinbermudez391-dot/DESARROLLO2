ENCUESTAS CALI - INSTALACION Y USO

Demo en linea: https://encuestacali.alwaysdata.net/
Codigo fuente: https://github.com/edwinbermudez391-dot/DESARROLLO2
Backlog Scrum: https://edwinbermudez391.atlassian.net/jira/software/projects/CALI/boards/3/backlog

Ejecutar localmente en Windows desde una copia limpia (CMD):
1. Instalar XAMPP, Node.js 18 o superior y Python 3. Iniciar MySQL desde XAMPP.
2. Abrir CMD en la carpeta descomprimida. Si npm no aparece en PATH:
   set "PATH=C:\Program Files\nodejs;%PATH%"
3. Solo para una base nueva, importar el esquema y los catalogos:
   C:\xampp\mysql\bin\mysql.exe -h 127.0.0.1 -u root < DATABASE_MODELO_ENTREGA_1.sql
   C:\xampp\mysql\bin\mysql.exe -h 127.0.0.1 -u root < SEEDERS_ENTREGA_1.sql
4. Preparar la base recien creada y generar cuentas de prueba:
   set "DB_NAME=encuestas_cali"
   python scripts/configure_docker.py
   C:\xampp\php\php.exe scripts\migrate_entrega2.php
   C:\xampp\php\php.exe scripts\create_demo_users.php
5. En el mismo CMD, ejecutar npm run dev y abrir:
   http://127.0.0.1:18080/index.php?route=login
6. En una instalacion nueva, entrar con admin, ventanilla, encuestador, calidad
   o enrutador. La contrasena de la demo es el valor de DEMO_PASSWORD del .env.

El arranque con npm usa el servidor PHP de XAMPP y la cuenta root local
sin clave en MariaDB. Con otra configuracion de MySQL, utiliza Docker
o configura DB_HOST, DB_PORT, DB_NAME, DB_USER y DB_PASS y ejecuta PHP
directamente. Si ya tienes encuestas_cali_local, npm run dev la usa
por defecto cuando DB_NAME no esta definido.
Si el puerto 18080 esta ocupado, define APP_DEV_PORT antes de arrancar,
por ejemplo: set "APP_DEV_PORT=18081"

Requisitos del servidor: PHP 8.0 o superior, PDO MySQL, iconv y MySQL/MariaDB.

XAMPP (base ya existente):
1. Iniciar Apache y MySQL desde XAMPP.
2. Revisar config/database.php. Admite DB_HOST, DB_PORT, DB_NAME, DB_USER y DB_PASS por entorno.
3. En la carpeta del proyecto ejecutar: php scripts/migrate_entrega2.php
   La migracion agrega tablas y columnas; no borra datos y se puede repetir.
4. Abrir http://localhost/ProyectoDesarrollo2/public/index.php?route=login

Instalacion nueva:
1. Importar DATABASE_MODELO_ENTREGA_1.sql y luego SEEDERS_ENTREGA_1.sql una sola vez.
2. Ejecutar python scripts/configure_docker.py, luego php scripts/migrate_entrega2.php
   y php scripts/create_demo_users.php. La clave de demostracion queda en .env.
3. Cuentas de demostracion: admin, ventanilla, encuestador, calidad, enrutador.
   Contrasena de los seeders: la clave privada configurada en .env. Las cuentas existentes conservan su clave.
   No reimportar seeders ni ejecutar restablecimientos sobre una base con datos.

Docker, entorno local separado de XAMPP:
  python scripts/configure_docker.py
  docker compose up --build -d --wait
  Abrir http://localhost:18080/index.php?route=login
  docker compose down
Los datos persisten en el volumen mysql_data. No usar down -v si desea conservarlos.
Las claves se toman del archivo privado .env; este archivo se excluye del repositorio.

Flujo:
- Ventanilla selecciona sede de radicacion, sector, datos del ciudadano y punto del mapa.
  Solicitud, coordenadas, consecutivo y auditoria se guardan en una transaccion.
- Enrutador consulta bitacora diaria y selecciona 20 solicitudes ubicadas y sin asignacion.
  Escoge encuestador, sede de entrega y fecha de inicio desde el dia siguiente.
- Ventanilla selecciona el punto de entrega y registra la entrega en la manana del dia programado.
- Encuestador consulta solo sus rutas, su detalle y descarga la hoja en PDF.
- Administrador consulta indicadores reales y descarga el informe PDF.
- Calidad dispone de indicadores. El diligenciamiento y revision digital de encuestas
  no forman parte de los nueve requisitos evaluables y no estan implementados.

Pruebas:
  php tests/role_access.php
  node tests/role_frontend.mjs
  php tests/api_access.php
  php tests/integration.php
  php tests/unit_backend.php
  node --test tests/unit_api_client.mjs
Integracion crea una base encuestas_test_<pid>_<aleatorio> y la elimina al finalizar.
Requiere una cuenta local con permiso CREATE/DROP DATABASE. No toca encuestas_cali.

Limitaciones y decisiones:
- Se usan las ocho sedes enumeradas en el requisito 5. Sus direcciones y coordenadas
  de referencia provienen de etiquetas de mapas oficiales IDESC. El administrador puede
  configurar la direccion y coordenadas reales, indicando fuente de verificacion.
- La hoja contiene exactamente 20 encuestas. La fecha indica inicio de carga;
  no se afirma que 20 visitas puedan terminarse en una jornada.
- No hay optimizacion automatica de recorridos: el orden es el de antiguedad de solicitudes.
- Catalogo IDESC 2026: 340 barrios/sectores, 22 comunas y 15 corregimientos.
  El barrio urbano se selecciona por comuna y el servidor valida su pertenencia.
  En zona rural se escribe la vereda o sector y se deriva el corregimiento seleccionado.
- Registros antiguos conservan sede NULL: no se atribuyen a una sede sin evidencia.
- Las asignaciones antiguas sin hoja de ruta se conservan y no se reasignan automaticamente.
- La capa visual y mapa usan CDN y teselas externas: requieren internet.
- Los reportes muestran estado actual, no resultados de elegibilidad de ciudadanos.
- Docker se verifico localmente. Consultar docs/evidencias/README.md para los runs reales de CI.

Entregables academicos:
Consultar docs/ENTREGA_2.md para historias de usuario, criterios, modelo y verificaciones.
Informe vigente: docs/INFORME_FINAL.md.
En el ZIP, el informe final en PDF, su diagrama y las pruebas estan en docs/entrega.
Scrum y Jira: docs/SCRUM_JIRA.md, con el enlace al backlog importado.
Evidencias de GitHub Actions y Docker: docs/evidencias.
Para evaluar el tablero privado, el profesor necesita tener acceso al espacio CALI.
