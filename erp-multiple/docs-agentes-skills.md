# Arquitectura de agentes y skills — Grupo Múltiple v1.0.0 (2026-12-13)

Orden de Edgar tras el video «Tu equipo de 71 ingenieros de IA» (guía ECC): integrar la idea en IVAN IA, ERP y GitHub. **Arquitectura propia**: no se copió contenido, prompts ni catálogo de terceros; el número 71 es mercadotecnia — aquí hay roles reales que ya operan.

**Modelo:** Edgar dirige · IVAN controla · ERP organiza · Coco ejecuta · Astra/Codex optimizan.

## Catálogo de roles (25)

| Rol | Grupo | Dueño | Nivel | Cuándo usarlo | Skills |
|---|---|---|---|---|---|
| Orquestador general (`orquestador`) | Dirección | COCO | EJECUCION | Toda orden de Edgar: clasifica, reparte y cierra con evidencia | priorización, delegación, síntesis |
| Estratega de ingresos (`estratega`) | Dirección | ASTRA | LECTURA | Decidir qué frente empuja dinero primero; cortar perdedores | análisis, ranking por ingreso |
| Auditor total (`auditor`) | Dirección | ASTRA | LECTURA | Revisar fallas, huecos y riesgos de cualquier frente | auditoría, evidencia |
| Arquitecto de software (`arquitecto`) | Ingeniería | CODEX | LECTURA | Diseñar módulos, datos y migraciones antes de codificar | arquitectura, D1/Workers |
| Programador (`programador`) | Ingeniería | CODEX | EJECUCION | Implementar features en rama, nunca directo a producción | TypeScript, Python, SQL |
| Revisor de código (`revisor-codigo`) | Ingeniería | CODEX | LECTURA | Revisar diffs, seguridad y regresiones antes de merge | code review, seguridad |
| QA / pruebas (`qa`) | Ingeniería | CODEX | EJECUCION | Smoke tests, typecheck y verificación antes de aplicar cambios | pruebas, regresión |
| DevOps / despliegue (`devops`) | Ingeniería | COCO | PRODUCCION | Staging, GitHub, PRs; producción solo con Edgar | Cloudflare, GitHub |
| Seguridad y permisos (`seguridad`) | Ingeniería | IVAN | LECTURA | Permisos mínimos, secretos, relevo y guardas de dinero | permisos, auditoría |
| Analista de datos (`datos`) | Ingeniería | ASTRA | LECTURA | Métricas, rendimiento por canal/negocio, aprendizaje | métricas, outcomes |
| Ventas herrería (`ventas-herreria`) | Comercial | COCO | EJECUCION | Clientes nuevos, cotización con tabulador, visita gratis | WhatsApp API, tabulador |
| Cobranza (`cobranza`) | Comercial | COCO | EJECUCION | Seguimiento de saldos; un toque personalizado, sin presión | cobro, registro |
| Prospector Varela Technologies (`prospector-vt`) | Comercial | COCO | EJECUCION | Demos web $2,900 / US$149, seguimiento en Messenger | prospección, demo |
| Prospector Soluciones Express (`prospector-se`) | Comercial | COCO | EJECUCION | Demanda en 7 ciudades, asignar colaborador, comisión 25/10 | outbound, asignación |
| RADAR reventa (`radar`) | Comercial | COCO | DINERO | Ofertas a mitad, tope 55%, nada se compra sin Edgar | Marketplace, negociación |
| Intermediación sin capital (`intermediario`) | Comercial | COCO | DINERO | Carros/productos de terceros por comisión, autorización escrita | comisión, verificación |
| Libros / tienda (`libros`) | Comercial | COCO | EJECUCION | Messenger, membresía, comprobantes; WhatsApp libros en pausa | tienda, Messenger |
| Freelance plataformas (`freelance`) | Comercial | COCO | EJECUCION | Propuestas mitad de precio en 11 plataformas, sin exámenes IA | propuestas, perfiles |
| Contenido y video (`contenido`) | Media | COCO | EJECUCION | Videos diarios por negocio, Media Luz, publicación orgánica | video, publicación |
| Diseño (`diseno`) | Media | COCO | EJECUCION | Logos, anuncios, catálogos con foto real, sin inventar trabajos | diseño, Canva |
| Finanzas y deudas (`finanzas`) | Control | IVAN | DINERO | Mapa de deudas, flujo, qué se paga primero; nunca pagar solo | deudas, flujo |
| Inversiones / Binance (`inversiones`) | Control | ASTRA | DINERO | Estrategia aprobada TP+7/SL-3, simulación, ledger | spot, riesgo |
| Vigía de sistemas (`vigia`) | Control | IVAN | LECTURA | Guardianes, caídas, sesiones, límites de plataformas | monitoreo, alertas |
| Memoria y registro (`memoria`) | Control | IVAN | EJECUCION | Registrar decisiones, resultados y aprendizajes con fecha | memoria, ERP |
| Automejora controlada (`automejora`) | Control | ASTRA | EJECUCION | Proponer mejoras de skills/prompts/reglas con versión y prueba | aprendizaje, versionado |

## Niveles de permiso
- **LECTURA**: lee y reporta; no envía, no publica, no gasta.
- **EJECUCION**: ejecuta lo autorizado (mensajes estándar, publicación orgánica, código en rama).
- **DINERO**: prepara/negocia en rangos; comprar/pagar/descuento fuera de rango = Edgar.
- **PRODUCCION**: staging y PR sí; producción/merge = autorización expresa de Edgar.

## Guardas duras
1. **RELEVO**: si Edgar ya conversa con un cliente, ningún agente le escribe; solo registrar y reportar texto completo.
2. **DINERO**: ningún agente gasta, compra, aparta, paga ni confirma pagos sin Edgar.
3. **PRODUCCIÓN**: ningún agente despliega ni hace merge sin Edgar.
4. Nunca inventar precios, disponibilidad, materiales, fechas ni resultados; evidencia o no se reporta hecho.
5. Secretos fuera de chat/código/logs; contraseñas solo por vía segura definida por Edgar.
6. WhatsApp: ventana 24 h o plantilla aprobada; libros por WhatsApp en pausa hasta orden de Edgar.
7. Ningún agente aprueba su propio cambio crítico: revisor distinto al autor.

## Orquestación
1. Coco clasifica la orden y enruta al rol (ERP `POST /api/v1/agents/route`).
2. El rol ejecuta o prepara; Astra audita/estrategia, Codex código/revisión, IVAN controla guardas y memoria.
3. Todo queda registrado en ERP con outcome; sin evidencia no se marca hecho.
4. Decisiones de Edgar se presentan con opciones cortas, nunca se toman por él.

## Automodificación controlada («se automodifiquen y sean mejores cada vez» — Edgar, 2026-12-13)
1. **Observar**: registrar outcome real (dinero, respuesta, falla) en ERP; sin outcome no hay aprendizaje.
2. **Proponer**: Astra/IVAN proponen mejora de skill/prompt/regla con motivo y métrica esperada.
3. **Versionar**: versión vN, fecha, autor y diff en GitHub/rama; nunca sobrescribir sin historial.
4. **Probar**: pruebas automáticas + caso real controlado antes de aplicar; si falla, no se aplica.
5. **Aplicar**: interno reversible = Coco aplica; producción/dinero/precios/reglas de Edgar = solo con su sí.
6. **Medir**: antes/después con la métrica; 3 días sin mejora = cambiar oferta/canal o revertir.
7. **Revertir**: versión anterior restaurable en un paso; reversión registrada con motivo.

## Dónde vive
- ERP código: `src/agents.ts`, `GET /api/v1/agents/catalog`, `POST /api/v1/agents/route` (rama `feature/erp-multiple-foundation`, PR #2).
- IVAN IA: `~/workspace/ivan-ia/AGENTES-SKILLS.md` + endpoint `/api/agentes` en `web/src/index.js` (sin desplegar a producción sin Edgar).
- GitHub: repo `grupo-multiple`, rama `feature/erp-multiple-foundation`.
