# Evidencias verificadas

Este directorio contiene registros obtenidos durante la verificación real. Las capturas
se conservan únicamente en la carpeta local y se excluyen del repositorio público y del ZIP.

- Captura local `catalogo-territorial.jpg`: selección de una comuna y de su barrio oficial en ventanilla.
- Captura local `admin-sedes.jpg`: referencias territoriales y configuración de sedes en administración.
- `local/`: salidas íntegras de las pruebas, con fecha UTC y hashes SHA-256 en `manifest.json`.
- `docker.txt`: comprobaciones ejecutadas dentro de Docker con PHP 8.2/MySQL 8.0.

Reproducir los registros locales:

```powershell
powershell -File scripts/verify.ps1
```

Las capturas corresponden al sistema local y usan cuentas de demostración. No se
incluyen exportaciones de la base de datos actual ni datos nuevos de ciudadanos.
Los resultados del pipeline remoto se consultan en
[GitHub Actions](https://github.com/edwinbermudez391-dot/DESARROLLO2/actions).
Los enlaces específicos de run y commit se agregan únicamente después de observarlos.

El [backlog CALI en Jira](https://edwinbermudez391.atlassian.net/jira/software/projects/CALI/boards/3/backlog)
contiene 17 actividades. La fecha de importación y el alcance de los registros de Scrum
están en [SCRUM_JIRA.md](../SCRUM_JIRA.md).

## Verificación de la entrega

- [GitHub Actions, ejecución 46904213107](https://github.com/edwinbermudez391-dot/DESARROLLO2/actions/runs/46904213107): ejecución aprobada del commit `b441afc`.
- [Validación del ZIP en una copia limpia](verificacion-entrega.txt): servidor local, acceso de administración, pruebas unitarias e integración.

## GitHub Actions aprobado

- [Ejecución 44001210655](https://github.com/edwinbermudez391-dot/DESARROLLO2/actions/runs/44001210655): **success**, observada el 16 de noviembre de 2026.
- [Commit de código fbd3da4](https://github.com/edwinbermudez391-dot/DESARROLLO2/commit/fbd3da429e8737ed4c227564daf5edea6ca98c52).
- El workflow ejecutó instalación limpia de Docker, sintaxis PHP, 46 pruebas de acceso,
  60 combinaciones API, integración con concurrencia, frontend y comprobación HTTP.
- Los registros están disponibles como artifact `resultados-pruebas` en esa ejecución.

La versión pública contiene catálogos y código. Las cuentas se crean con claves del
entorno privado; no se publican ciudadanos, contactos, hashes almacenados ni capturas.
