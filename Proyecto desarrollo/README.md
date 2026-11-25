# Taller de catálogo y métricas DORA

API de productos con Node.js, Express y MySQL. Permite crear, listar, consultar, actualizar y eliminar productos. Cada producto tiene nombre, descripción, precio y existencias.

## Ejecutar el catálogo

Necesitas Node.js 22 o superior y MySQL 8.4. Crea una base vacía llamada `catalogo_dora` y un usuario con permisos de lectura y escritura sobre ella. Ejecuta el esquema con una cuenta autorizada para crear tablas.

```powershell
npm.cmd ci
Copy-Item .env.example .env
# Completa DB_USER y DB_PASSWORD en .env.
mysql --user=root --password catalogo_dora --execute="source db/schema.sql"
npm.cmd start
```

En XAMPP puedes usar `C:/xampp/mysql/bin/mysql.exe` como cliente en Windows. `GET /health` verifica el acceso a la tabla de productos.

Abre [el catálogo en localhost](http://localhost:3000/) para administrar los productos desde el navegador.

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | `/api/products` | Lista los productos |
| GET | `/api/products/:id` | Consulta un producto |
| POST | `/api/products` | Crea un producto y devuelve su ID |
| PUT | `/api/products/:id` | Reemplaza los datos del producto |
| DELETE | `/api/products/:id` | Elimina el producto |

```powershell
$producto = @{ name = 'Cuaderno'; description = 'A5'; price = '12.50'; stock = 4 }
Invoke-RestMethod http://127.0.0.1:3000/api/products -Method Post -ContentType 'application/json' -Body ($producto | ConvertTo-Json)
Invoke-RestMethod http://127.0.0.1:3000/api/products
```

Envía el precio como texto decimal para conservar su representación exacta. La API de taller escucha en la interfaz local por defecto. Para un despliegue accesible por red, protege las operaciones de escritura con el control de acceso de tu entorno.

## Informe automático

El workflow [Catálogo Node.js y métricas DORA](../.github/workflows/catalogo-dora.yml) se ejecuta a diario a las 08:17 UTC, manualmente y al recibir un estado de despliegue exitoso para `catalogo-production`. Publica un resumen en Actions y el artefacto `catalogo-informe-dora` con `dora.md` y `dora.json`. El informe consulta los últimos 30 días usando la API de GitHub y el historial de Git.

1. Publica el código en la rama predeterminada del repositorio. Configura el proveedor que despliega el catálogo para que registre un GitHub Deployment con entorno `catalogo-production` y el SHA realmente desplegado. El proveedor debe marcar `success` cuando la versión esté en servicio. Puedes comprobarlo mediante la vista Deployments del repositorio. [Documentación de despliegues](https://docs.github.com/en/rest/deployments/deployments) · [Documentación de estados](https://docs.github.com/en/rest/deployments/statuses)
2. Crea la etiqueta `dora-incident`. Cuando un despliegue en servicio requiera intervenir, abre un issue con esa etiqueta y agrega una línea `Deployment-ID: 123456` con el ID del despliegue. Ciérralo al restaurar el servicio. El ID debe corresponder a un despliegue del entorno indicado.
3. En **Actions → Catálogo Node.js y métricas DORA → Run workflow**, inicia la ejecución. Abre el resumen y descarga los artefactos. La ejecución programada recoge también los incidentes abiertos o cerrados después del despliegue.

| Métrica solicitada | Cálculo |
| --- | --- |
| Frecuencia de despliegue | Despliegues que alcanzaron `success` por primera vez en la ventana, divididos entre la duración en semanas. |
| Tiempo de entrega | Media de horas desde la fecha de commit registrada por Git hasta el primer despliegue exitoso del cambio. Se cuentan commits que afectan la carpeta del catálogo y que aún no estaban contenidos en despliegues anteriores. El primer despliegue conocido sirve de línea base. |
| Tasa de fallos en cambios | Porcentaje de despliegues exitosos de la ventana con al menos un incidente registrado al corte. Cada despliegue cuenta una sola vez. |
| MTTR | Media de horas entre la apertura y el cierre de los incidentes abiertos en la ventana y resueltos antes del corte. Los pendientes se muestran por separado. |

El MTTR usa las marcas de tiempo de GitHub Issues como aproximación a la detección y restauración. La integridad de la tasa de fallos y el MTTR depende de que los incidentes se registren y se cierren oportunamente. Las métricas sin muestra y con denominador vacío se publican como `null` en JSON. El taller conserva las cuatro métricas solicitadas. La guía actual documenta la evolución del modelo. [Guía de DORA](https://dora.dev/guides/dora-metrics/)

## Tecnologías investigadas y evidencias

- **Jest** ejecuta pruebas JavaScript y ofrece aserciones, mocks y cobertura integrada. [Documentación de Jest](https://jestjs.io/docs/getting-started)
- **Mocha** organiza y ejecuta pruebas JavaScript, incluidas pruebas asíncronas. Se implementó en el taller con las aserciones de Node.js. [Documentación de Mocha](https://mochajs.org/)
- **ESLint** analiza el código JavaScript mediante reglas configurables para detectar problemas y aplicar convenciones. [Documentación de ESLint](https://eslint.org/docs/latest/use/getting-started)
- **Docker** empaqueta aplicaciones y dependencias en contenedores reproducibles. El workflow usa una imagen de MySQL como servicio aislado para las pruebas. [Documentación de Docker](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/)

Ejecuta `npm test` para verificar validaciones y cálculos. Para incluir el CRUD por HTTP, configura las variables `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME` en el entorno de la terminal, apunta a una base de pruebas con permiso para crear tablas y usa `CATALOG_INTEGRATION=1` (en PowerShell, `$env:CATALOG_INTEGRATION='1'`). GitHub Actions ejecuta ambas suites con MySQL 8.4 y guarda la salida en el artefacto `catalogo-pruebas`.

La [evidencia local de Mocha](evidencias/mocha-local.txt) registra seis pruebas exitosas, incluidas las de integración con MariaDB 10.11 de XAMPP.
