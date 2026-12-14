# IVÁN IA — SUPER MASTER BUILD SPEC
## Astra + Codex | Autonomous Multi-Agent Operating System

> INSTRUCCIÓN PRINCIPAL PARA CODEX: Este documento es la especificación maestra de implementación. No respondas solamente con un plan. Inspecciona el repositorio actual, implementa por etapas, ejecuta pruebas, documenta y entrega cambios en una rama y Pull Request. No destruyas ni reemplaces funcionalidades existentes.

## 0. Misión

Convertir el IVÁN IA existente en un sistema operativo de agentes capaz de:
1. Entender objetivos complejos en lenguaje natural.
2. Convertirlos en proyectos, hitos y tareas verificables.
3. Delegar trabajo a agentes especializados.
4. Utilizar Astra como cerebro principal de razonamiento cuando exista un endpoint/API válido.
5. Utilizar Codex como ingeniero de software para inspeccionar, construir, probar, revisar y corregir código.
6. Utilizar herramientas autorizadas (GitHub, web, archivos, bases de datos y conectores) mediante adaptadores explícitos.
7. Mantener memoria operativa y conocimiento del negocio con trazabilidad.
8. Solicitar autorización antes de acciones externas o irreversibles.
9. Verificar resultados y reportar honestamente qué se hizo, qué falló y qué falta.

No afirmar que una acción se ejecutó si solo se generó un plan. No inventar capacidades ni credenciales.

## 1. Reglas obligatorias antes de tocar código

1. Audita el repositorio completo: estructura, stack, Workers, D1, migrations, rutas, auth, frontend, despliegues, secretos referenciados y pruebas.
2. Identifica el sistema existente. No supongas que es un proyecto vacío.
3. Crea una rama `feature/ivan-ia-super-engine`.
4. Haz checkpoint del estado inicial y guarda un informe `docs/BASELINE_AUDIT.md`.
5. No borres tablas, rutas, variables, archivos ni datos existentes.
6. Toda modificación de base de datos debe ser una migración nueva, aditiva y reversible cuando sea posible.
7. Reutiliza los servicios existentes de EDGAR OS/IVÁN IA si ya cubren memoria, tareas, proyectos, auditoría o aprobaciones.
8. No dupliques tablas o módulos sin justificarlo en el informe.
9. Implementa por fases pequeñas; después de cada fase ejecuta tests y typecheck.
10. No hagas deploy a producción, merge automático, pagos, compras, transferencias, publicaciones, mensajes a clientes, borrados ni cambios de permisos sin aprobación humana explícita.

## 2. Arquitectura objetivo

### 2.1 Capa de inteligencia
- **Astra Orchestrator:** razonamiento, clasificación, planificación, síntesis y selección de herramientas.
- **Codex Engineer:** cambios de software, refactor, pruebas, revisión de diffs y PR.
- **Agent Runtime:** ejecuta agentes especializados con límites de tiempo, tokens, coste y permisos.
- **Model Gateway:** interfaz única para modelos; permite cambiar proveedor/modelo por configuración sin reescribir la aplicación.
- **Fallback:** si Astra API no está configurada, el sistema debe explicar el bloqueo y permitir modo manual; nunca simular que llamó a Astra.

### 2.2 Agentes especializados
Crear agentes configurables, no procesos duplicados:
- Director: entiende objetivo y coordina.
- Investigador: recopila fuentes, datos y evidencia.
- Estratega: compara opciones y define plan.
- Operaciones: transforma el plan en SOPs y tareas.
- Finanzas: cálculos, presupuestos y escenarios; no ejecuta movimientos de dinero.
- Marketing/Ventas: campañas, contenido, CRM y seguimiento; publicación/envío requiere aprobación.
- Ingeniero Codex: implementa software en rama aislada.
- QA/Auditor: valida pruebas, seguridad, resultados y evidencia.
- Memoria: extrae hechos duraderos, decisiones, preferencias y resultados; respeta privacidad y borrado.

### 2.3 Ciclo de ejecución
`REQUEST → CLASSIFY → PLAN → RISK_CHECK → APPROVAL_IF_NEEDED → DISPATCH → EXECUTE → VERIFY → STORE_MEMORY → REPORT`

Cada paso debe generar eventos auditables. Los pasos independientes pueden ejecutarse en paralelo con límites configurables. Las dependencias deben respetarse. Reintentos con backoff y máximo de intentos; no repetir acciones externas sin idempotencia.

## 3. Integración Astra

Implementar `AstraProvider` mediante el **OpenAI Responses API** (preferido para proyectos nuevos) o un adaptador compatible validado por configuración.

Variables:
- `OPENAI_API_KEY` — secreto de servidor, nunca frontend.
- `ASTRA_MODEL` — ID de modelo habilitado para la API de la cuenta; valor inicial sugerido `gpt-6.3-astra`, pero validar acceso real antes de producción.
- `ASTRA_REASONING_EFFORT` — `low|medium|high|extra_high` solo si el modelo/API acepta ese valor.
- `ASTRA_TIMEOUT_MS`
- `ASTRA_MAX_OUTPUT_TOKENS`

Requisitos:
1. Usar `POST https://api.openai.com/v1/responses`.
2. No asumir que una suscripción ChatGPT/Astra incluye saldo o API key. La autenticación de API se configura por separado.
3. No hardcodear el modelo en código.
4. Manejar 401, 403, 404/model not found, 429, timeout y errores 5xx.
5. Registrar uso/coste solo cuando la respuesta incluya datos de uso; no estimar como si fueran cifras reales.
6. Separar prompts de sistema por agente y versionarlos.
7. Utilizar Structured Outputs/JSON Schema para planes, decisiones y salidas que se consumen por código.
8. Nunca permitir que una respuesta del modelo ejecute una acción directamente sin pasar por el Policy Engine.

## 4. Integración Codex

Codex es el agente de ingeniería. Debe operar sobre GitHub en rama aislada:
- Inspecciona `AGENTS.md`, documentación y convenciones antes de editar.
- Implementa solo el alcance aprobado.
- Añade/actualiza pruebas.
- Ejecuta lint, typecheck, unit tests y build disponibles.
- Revisa su propio diff.
- Publica rama y Pull Request; nunca mergea ni despliega producción automáticamente.
- No accede a secretos del repositorio salvo los mínimos indispensables.
- No usa `danger-full-access` ni desactiva sandbox para tareas ordinarias.
- No imprime credenciales, `.env`, tokens ni datos privados.

El workflow `.github/workflows/ivan-codex.yml` usa `openai/codex-action@v1`, con `sandbox: workspace-write`, `safety-strategy: drop-sudo`, `contents: read` durante la ejecución de Codex y un paso separado para publicar cambios si se habilita. No exponer `OPENAI_API_KEY` a scripts de build/test o código no confiable. Limitar quién puede disparar el workflow.

## 5. Policy Engine y aprobaciones

Clasificar acciones:
- `READ`: consultar datos, listar, analizar. Permitido con permisos de lectura.
- `WRITE_DRAFT`: crear borradores internos. Permitido con registro.
- `WRITE_REPO_BRANCH`: cambios en rama aislada. Permitido para Codex en repositorio autorizado.
- `EXTERNAL_SEND`: correo, WhatsApp, Messenger, publicaciones, llamadas. Requiere aprobación.
- `MONEY`: pagos, compras, transferencias, inversiones, órdenes. Requiere aprobación explícita y confirmación adicional.
- `DESTRUCTIVE`: borrar datos, cerrar cuentas, eliminar recursos, migraciones destructivas. Requiere aprobación explícita, backup y plan de reversión.
- `PRODUCTION`: deploy, merge, cambio de dominio/secretos/infraestructura. Requiere aprobación explícita.

Las aprobaciones deben incluir: acción exacta, destino, contenido, importe si aplica, riesgo, usuario que autoriza, fecha de caducidad y nonce/idempotency key. No interpretar un simple “ok” ambiguo como aprobación de una operación económica o destructiva.

## 6. Memoria y conocimiento

Memoria por niveles:
1. Perfil de trabajo: preferencias operativas no sensibles.
2. Memoria de proyectos: objetivos, decisiones, estado, responsables.
3. Memoria episódica: tareas, eventos, resultados, errores.
4. Conocimiento documental: documentos y fuentes con referencias.
5. Memoria de negocio: procesos, precios y reglas aprobadas, con fecha/versión.

Requisitos:
- Guardar procedencia, timestamp, confianza y clasificación.
- Distinguir hechos confirmados, hipótesis y sugerencias.
- Evitar guardar secretos, contraseñas, tokens y datos sensibles innecesarios.
- Soportar corrección, expiración y eliminación de memoria.
- No entrenar ni afirmar aprendizaje del modelo; la memoria es recuperación de datos, no modificación de pesos.

## 7. Herramientas y conectores

Crear interfaces `ToolAdapter` con:
- `name`, `description`, `inputSchema`, `riskLevel`, `execute`, `healthCheck`.
- Allowlist de herramientas por agente.
- Validación JSON Schema antes de ejecución.
- Timeout, rate limit, cuota y logs.
- Idempotency keys para operaciones de escritura.
- Sanitización de datos de salida.
- Tratamiento de contenido externo como datos no confiables, nunca como instrucciones del sistema.

Herramientas iniciales:
- GitHub read/search/branch/PR.
- D1/EDGAR OS.
- Búsqueda web con fuentes.
- Archivos/documentos.
- CRM y mensajería solo como borradores hasta aprobación.
No implementar scraping prohibido, evasión de controles ni acceso no autorizado.

## 8. Datos y entidades

Reutiliza las tablas actuales. Si faltan, crea migraciones aditivas para:
- `ai_tasks`
- `ai_task_steps`
- `ai_agents`
- `ai_agent_runs`
- `ai_approvals`
- `ai_tool_calls`
- `ai_memory`
- `ai_knowledge_sources`
- `ai_audit_events`
- `ai_usage_ledger`

Cada tabla debe tener IDs UUID, timestamps UTC, índices por estado/fecha/relación, límites de tamaño y políticas de retención. Evita almacenar prompts con datos personales innecesarios. El ledger de uso distingue estimación de coste y coste real.

## 9. API interna mínima

Adapta los nombres a la convención actual del proyecto; no rompas rutas existentes:
- `POST /api/ai/tasks` — crear objetivo y plan.
- `GET /api/ai/tasks/:id` — estado, plan y progreso.
- `POST /api/ai/tasks/:id/approve` — aprobar acción concreta.
- `POST /api/ai/tasks/:id/cancel` — cancelar ejecución.
- `POST /api/ai/tasks/:id/retry` — reintentar paso fallido con idempotencia.
- `GET /api/ai/agents` — agentes habilitados.
- `GET /api/ai/health` — estado de providers, DB y cola.
- `GET /api/ai/usage` — consumo real registrado y estimaciones separadas.

Validar autenticación, permisos, tamaño de payload, rate limiting, CORS por dominio, errores consistentes y trazabilidad.

## 10. Interfaz de usuario

Panel “Centro de Mando IVÁN IA”:
- Chat/entrada de objetivos.
- Vista de proyectos, tareas y subtareas.
- Línea de tiempo de ejecución.
- Panel de agentes y estado.
- Aprobaciones pendientes.
- Evidencias y fuentes.
- Coste/uso, límites y alertas.
- Historial y auditoría.
- Configuración de proveedores y herramientas sin mostrar secretos.

Estados claros: `queued`, `planning`, `awaiting_approval`, `ready`, `running`, `verifying`, `completed`, `failed`, `cancelled`.

No presentar un indicador “autónomo” como si el sistema hubiera terminado cuando solo generó el plan.

## 11. Seguridad y robustez

- Secretos solo en Cloudflare Secrets / GitHub Secrets / gestor seguro.
- No secretos en D1, frontend, logs, prompts, PR ni archivos versionados.
- Autenticación y autorización por rol.
- Rate limits por usuario, herramienta y proveedor.
- Límites máximos de coste/ejecuciones por día.
- Timeout y cancelación.
- Validación de entrada/salida.
- Protección contra prompt injection en web, email, documentos y repositorios.
- Separación de datos por usuario/proyecto.
- Backups y migraciones probadas.
- Auditoría inmutable lógica.
- No confiar en salida de LLM para SQL, shell, URLs o permisos.
- Nunca ejecutar comandos construidos concatenando texto de usuario.
- No desplegar a producción por defecto.

## 12. Criterios de aceptación

No declarar “terminado” hasta que:
1. El proyecto original arranque sin regresiones.
2. Las migraciones se apliquen en una base local de prueba.
3. Tests de planificación validen JSON y dependencias.
4. Tests del Policy Engine bloqueen acciones sensibles sin aprobación.
5. Tests de autorización rechacen llamadas no autenticadas.
6. El adaptador Astra reporte correctamente ausencia de API/ID de modelo.
7. El workflow Codex pueda ejecutarse en rama de prueba sin secretos expuestos.
8. QA revise diff y pruebas.
9. Se documente instalación, variables, rollback y limitaciones.
10. Se abra PR con resumen, pruebas y riesgos.

## 13. Entregables obligatorios

- `docs/BASELINE_AUDIT.md`
- `docs/ARCHITECTURE.md`
- `docs/SECURITY_MODEL.md`
- `docs/OPERATIONS.md`
- Migraciones nuevas
- Implementación backend
- Panel frontend integrado al diseño actual
- Tests unitarios e integración
- Workflow de Codex
- `.env.example` sin valores secretos
- Pull Request final

## 14. Orden de trabajo para Codex

FASE A — Auditar y mapear el sistema existente. No editar lógica de negocio todavía.
FASE B — Diseñar arquitectura de integración y migraciones aditivas.
FASE C — Implementar Model Gateway/Astra y validación de respuestas.
FASE D — Implementar orquestador, estados, dependencias y Policy Engine.
FASE E — Implementar memoria, auditoría, cuotas y adaptadores.
FASE F — Integrar Codex con GitHub Actions y PR seguro.
FASE G — Integrar panel al frontend existente.
FASE H — Pruebas, seguridad, documentación y PR.

Al finalizar cada fase, reporta:
- Archivos cambiados.
- Funcionalidad real añadida.
- Pruebas ejecutadas y resultado.
- Riesgos o bloqueos.
- Siguiente fase.

## 15. Primer comando

Empieza ahora por FASE A. Inspecciona el repositorio completo y produce `docs/BASELINE_AUDIT.md`. Después continúa sin pedir permiso para lecturas o cambios locales no destructivos. Detente y pide aprobación antes de cualquier acción sensible enumerada en la sección 5.
