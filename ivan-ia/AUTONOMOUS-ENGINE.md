# IVAN IA Autonomous Engine — integrado 2026-12-13

Base subida por Edgar: `ivan-ia-autonomous-engine_1_p84a.zip` y
`IVAN_IA_AUTONOMOUS_ENGINE_INSTALACION_2_l4ov.md`. Código original guardado
en `~/workspace/ivan-ia/autonomous-engine/` como referencia.

## Revisión de seguridad del zip (no se desplegó tal cual)
- Sin secretos reales en el paquete. ✅
- Auth abierta si falta `API_SECRET` (`authorized()` devuelve true). ❌ corregido: mutaciones solo con PIN de propietario.
- CORS `*`. ❌ corregido: sin CORS abierto; mismo origen.
- Aprobar cualquier tarea sin validar estado. ❌ corregido: solo `awaiting_approval`.
- Handoff Codex permitía estados no listos. ❌ corregido: sin handoff automático; código por rama+PR+pruebas con Coco/Codex.
- Workflow con inputs en shell y `--full-auto`. ⚠️ no se instaló; queda como referencia.
- Errores internos expuestos al cliente. ❌ no se exponen en la integración.

## Integración en IVAN actual (sin romper lo que funciona)
Worker existente `web/src/index.js`, rutas nuevas `/api/engine/*`, tablas D1
prefijadas `engine_*` (sin chocar con memoria/chat/panel). Chat, avatar,
voz, parada y `/api/agentes` intactos.

- `GET /api/engine/health` — público, sin datos sensibles.
- `GET /api/engine/catalog` — 25 roles, guardas, automodificación.
- `POST /api/engine/tasks` (PIN) — crea tarea, clasifica relevo/dinero/producción, plan loop.
- `GET /api/engine/tasks/:id` (PIN)
- `POST /api/engine/tasks/:id/approve` (PIN, solo awaiting_approval)
- `POST /api/engine/tasks/:id/run` (PIN, solo ready; ejecución interna segura)
- `POST /api/engine/tasks/:id/outcome` (PIN; registra métrica y propone mejora)
- `POST /api/engine/self-improve` (PIN; propuesta versionada, no aplica sola)
- `GET /api/engine/audit` (PIN)

Loop: observar → planear → ejecutar seguro → medir → aprender.
Guardas: relevo, dinero y producción = Edgar. Sin shell, sin gasto,
sin envíos externos desde el motor. Automodificación: outcome → propuesta
→ rama → pruebas → aplicar reversible o pedir Edgar → medir → revertir.

## Documento maestro
`IVAN_IA_SUPER_MASTER_3_e1rn.zip` incorporado en `super-master/` y
`IVAN_IA_SUPER_MASTER.md`. Revisión: sin secretos reales; workflow Codex
con permisos `contents: read`, sandbox workspace-write, sin merge/deploy.
Jerarquía: reglas de Edgar (relevo/dinero/producción) > SUPER MASTER >
implementación. El workflow no se activa solo: requiere repo/secreto y
aprobación de Edgar.
