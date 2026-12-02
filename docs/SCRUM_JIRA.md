# Scrum y seguimiento en Jira

**Encuestas Cali · Desarrollo de Software II**

## Alcance y evidencia

El equipo informó que no quedaron registros de las actividades de Scrum. La cronología de esta sección se reconstruyó con commits, ejecuciones de pruebas y la publicación de la aplicación. El backlog se registró en Jira después de preparar esa documentación.

| Fecha, hora de Colombia | Evidencia | Resultado observado |
| --- | --- | --- |
| 16 de noviembre de 2026 | [Commit de implementación](https://github.com/edwinbermudez391-dot/DESARROLLO2/commit/fbd3da429e8737ed4c227564daf5edea6ca98c52) y [ejecución de CI](https://github.com/edwinbermudez391-dot/DESARROLLO2/actions/runs/44001210655) | Se publicó el código del catálogo, hojas de ruta, PDF y pruebas. GitHub Actions aprobó la ejecución. |
| 2 de diciembre de 2026 | [Commit de entrega](https://github.com/edwinbermudez391-dot/DESARROLLO2/commit/b441afcea5b553906882fbcda2f998a00e9c9030) y [ejecución de CI](https://github.com/edwinbermudez391-dot/DESARROLLO2/actions/runs/46904213107) | Se publicó la interfaz adaptable y las pruebas unitarias. La verificación de GitHub Actions terminó correctamente. |
| 2 de diciembre de 2026 | [Demo de Encuestas Cali](https://encuestacali.alwaysdata.net/) | Se publicó la aplicación por HTTPS con una base de demostración. Se verificó el inicio de sesión de los cinco perfiles. |
| 2 de diciembre de 2026 | [Backlog CALI en Jira](https://edwinbermudez391.atlassian.net/jira/software/projects/CALI/boards/3/backlog) | Jira confirmó 17 actividades importadas. El backlog muestra las 15 historias y las dos tareas de validación. |

## Backlog y planificación

El [CSV de importación](backlog_importacion_jira.csv) reúne 15 historias y dos tareas de validación. Cada fila incluye una referencia al requisito, criterios de aceptación, estado técnico y un enlace de respaldo. Las etiquetas de entrega permiten agrupar el alcance en el tablero.

| Agrupación por entrega | Objetivo | Historias |
| --- | --- | --- |
| Entrega 1 | Poder iniciar sesión, radicar, georreferenciar y consultar las solicitudes del día. | HU-01 a HU-04, HU-11 |
| Entrega 2 | Generar, entregar y consultar las hojas de ruta. Mostrar sedes, informes e indicadores y verificar la versión publicada. | HU-05 a HU-10, HU-12 a HU-15 |

Las agrupaciones siguen los entregables de la materia. Las fechas, responsables y objetivos de un sprint se registran cuando el equipo los acuerda. TA-01 y TA-02 quedan abiertas para confirmar las ubicaciones de las sedes y la interpretación de la mañana siguiente.

| Requisito no funcional | Cómo se comprueba | Historias |
| --- | --- | --- |
| RNF-01 · Control de acceso | Permisos de vistas, API y propiedad de las hojas de ruta. | HU-08, HU-13 |
| RNF-02 · Uso en PC y móvil | Formularios, mapa y tablas usables en pantallas estrechas y anchas. | HU-14 |
| RNF-03 · Integridad de datos | Consecutivo único, validación territorial y prevención de doble asignación. | HU-02, HU-06, HU-11 |
| RNF-04 · Verificación repetible | Ejecución de pruebas dentro de Docker y resultado consultable en GitHub Actions. | HU-12 |
| RNF-05 · Acceso remoto | Demo disponible por HTTPS con una base separada de prueba. | HU-15 |

## Eventos de Scrum

| Evento | Información disponible | Qué registrar a partir del siguiente trabajo |
| --- | --- | --- |
| Sprint Planning | Hay alcance por entrega y un backlog preparado. No hay acta de planificación. | Fecha, objetivo, historias seleccionadas y plan acordado. |
| Daily Scrum | No hay registros de reuniones diarias. | Fecha, progreso hacia el objetivo, impedimentos y ajuste del plan. |
| Sprint Review | La demo y el CI acreditan el incremento técnico. No hay acta de revisión ni aprobación del docente. | Incremento demostrado, asistentes, comentarios y decisiones sobre el backlog. |
| Sprint Retrospective | El informe final recoge hallazgos técnicos. No hay acta de retrospectiva del equipo. | Qué funcionó, qué mejorar y una acción con responsable. |

Para considerar una historia terminada en el tablero, comprobar sus criterios, adjuntar la prueba o enlace del cambio y dejar documentada cualquier limitación operativa que afecte el resultado. Fuente de metodología: [Guía oficial de Scrum](https://scrumguides.org/scrum-guide.html).

## Registro en Jira

El espacio Scrum **Encuestas Cali**, clave `CALI`, registra las historias `CALI-1` a `CALI-15` y las tareas de validación [CALI-16](https://edwinbermudez391.atlassian.net/browse/CALI-16) y [CALI-17](https://edwinbermudez391.atlassian.net/browse/CALI-17). Las actividades quedaron en el backlog. La asignación de responsables y la planificación del sprint quedan por acordar con el equipo.

### Cómo se registró el backlog

1. Crear un proyecto de software con plantilla Scrum para Encuestas Cali.
2. Importar [backlog_importacion_jira.csv](backlog_importacion_jira.csv). Asignar las columnas `Summary` a Resumen, `Work Type` a Tipo, `Description` a Descripción y `Labels` a Etiquetas. Mapear `Story` y `Task` a los tipos equivalentes del proyecto.
3. Comprobar que se hayan creado 17 elementos. Registrar responsables y estados una vez confirmados por el equipo. Mantener TA-01 y TA-02 pendientes hasta confirmar los criterios.
4. Verificar los elementos importados en el [tablero del proyecto](https://edwinbermudez391.atlassian.net/jira/software/projects/CALI/boards/3/backlog) e incorporar el enlace al informe final.

Documentación: [Importar CSV en un proyecto de Jira](https://support.atlassian.com/jira-software-cloud/docs/import-issues-into-an-existing-space-in-jira-using-csv/).
