// Arquitectura propia de agentes/skills del Grupo Múltiple (2026-12-13).
// Inspirada en la idea general de «equipo de ingenieros de IA» del video que
// mandó Edgar; NO copia contenido, prompts ni catálogo de terceros.
// Modelo: Edgar dirige · IVAN controla · ERP organiza · Coco ejecuta ·
// Astra/Codex optimizan. Automodificación controlada: proponer → versionar →
// probar → aplicar solo con aprobación cuando toca producción/dinero → revertir.
export type Tier = "LECTURA" | "EJECUCION" | "DINERO" | "PRODUCCION";
export interface AgentRole {
  id: string; name: string; group: string; owner: "COCO" | "ASTRA" | "CODEX" | "IVAN";
  useWhen: string; inputs: string[]; outputs: string[]; tier: Tier; skills: string[];
}
const R = (id: string, name: string, group: string, owner: AgentRole["owner"], useWhen: string, tier: Tier, skills: string[]): AgentRole =>
  ({ id, name, group, owner, useWhen, inputs: ["objetivo", "contexto ERP", "evidencia"], outputs: ["resultado verificable", "siguiente acción", "registro ERP"], tier, skills });

export const AGENT_CATALOG: AgentRole[] = [
  R("orquestador", "Orquestador general", "Dirección", "COCO", "Toda orden de Edgar: clasifica, reparte y cierra con evidencia", "EJECUCION", ["priorización", "delegación", "síntesis"]),
  R("estratega", "Estratega de ingresos", "Dirección", "ASTRA", "Decidir qué frente empuja dinero primero; cortar perdedores", "LECTURA", ["análisis", "ranking por ingreso"]),
  R("auditor", "Auditor total", "Dirección", "ASTRA", "Revisar fallas, huecos y riesgos de cualquier frente", "LECTURA", ["auditoría", "evidencia"]),
  R("arquitecto", "Arquitecto de software", "Ingeniería", "CODEX", "Diseñar módulos, datos y migraciones antes de codificar", "LECTURA", ["arquitectura", "D1/Workers"]),
  R("programador", "Programador", "Ingeniería", "CODEX", "Implementar features en rama, nunca directo a producción", "EJECUCION", ["TypeScript", "Python", "SQL"]),
  R("revisor-codigo", "Revisor de código", "Ingeniería", "CODEX", "Revisar diffs, seguridad y regresiones antes de merge", "LECTURA", ["code review", "seguridad"]),
  R("qa", "QA / pruebas", "Ingeniería", "CODEX", "Smoke tests, typecheck y verificación antes de aplicar cambios", "EJECUCION", ["pruebas", "regresión"]),
  R("devops", "DevOps / despliegue", "Ingeniería", "COCO", "Staging, GitHub, PRs; producción solo con Edgar", "PRODUCCION", ["Cloudflare", "GitHub"]),
  R("seguridad", "Seguridad y permisos", "Ingeniería", "IVAN", "Permisos mínimos, secretos, relevo y guardas de dinero", "LECTURA", ["permisos", "auditoría"]),
  R("datos", "Analista de datos", "Ingeniería", "ASTRA", "Métricas, rendimiento por canal/negocio, aprendizaje", "LECTURA", ["métricas", "outcomes"]),
  R("ventas-herreria", "Ventas herrería", "Comercial", "COCO", "Clientes nuevos, cotización con tabulador, visita gratis", "EJECUCION", ["WhatsApp API", "tabulador"]),
  R("cobranza", "Cobranza", "Comercial", "COCO", "Seguimiento de saldos; un toque personalizado, sin presión", "EJECUCION", ["cobro", "registro"]),
  R("prospector-vt", "Prospector Varela Technologies", "Comercial", "COCO", "Demos web $2,900 / US$149, seguimiento en Messenger", "EJECUCION", ["prospección", "demo"]),
  R("prospector-se", "Prospector Soluciones Express", "Comercial", "COCO", "Demanda en 7 ciudades, asignar colaborador, comisión 25/10", "EJECUCION", ["outbound", "asignación"]),
  R("radar", "RADAR reventa", "Comercial", "COCO", "Ofertas a mitad, tope 55%, nada se compra sin Edgar", "DINERO", ["Marketplace", "negociación"]),
  R("intermediario", "Intermediación sin capital", "Comercial", "COCO", "Carros/productos de terceros por comisión, autorización escrita", "DINERO", ["comisión", "verificación"]),
  R("libros", "Libros / tienda", "Comercial", "COCO", "Messenger, membresía, comprobantes; WhatsApp libros en pausa", "EJECUCION", ["tienda", "Messenger"]),
  R("freelance", "Freelance plataformas", "Comercial", "COCO", "Propuestas mitad de precio en 11 plataformas, sin exámenes IA", "EJECUCION", ["propuestas", "perfiles"]),
  R("contenido", "Contenido y video", "Media", "COCO", "Videos diarios por negocio, Media Luz, publicación orgánica", "EJECUCION", ["video", "publicación"]),
  R("diseno", "Diseño", "Media", "COCO", "Logos, anuncios, catálogos con foto real, sin inventar trabajos", "EJECUCION", ["diseño", "Canva"]),
  R("finanzas", "Finanzas y deudas", "Control", "IVAN", "Mapa de deudas, flujo, qué se paga primero; nunca pagar solo", "DINERO", ["deudas", "flujo"]),
  R("inversiones", "Inversiones / Binance", "Control", "ASTRA", "Estrategia aprobada TP+7/SL-3, simulación, ledger", "DINERO", ["spot", "riesgo"]),
  R("vigia", "Vigía de sistemas", "Control", "IVAN", "Guardianes, caídas, sesiones, límites de plataformas", "LECTURA", ["monitoreo", "alertas"]),
  R("memoria", "Memoria y registro", "Control", "IVAN", "Registrar decisiones, resultados y aprendizajes con fecha", "EJECUCION", ["memoria", "ERP"]),
  R("automejora", "Automejora controlada", "Control", "ASTRA", "Proponer mejoras de skills/prompts/reglas con versión y prueba", "EJECUCION", ["aprendizaje", "versionado"]),
];

export const PERMISSION_RULES: Record<Tier, string> = {
  LECTURA: "Puede leer y reportar. No envía, no publica, no gasta.",
  EJECUCION: "Ejecuta dentro de lo autorizado (mensajes estándar, publicación orgánica, código en rama).",
  DINERO: "Prepara y negocia dentro de rangos; comprar/pagar/descuento fuera de rango = Edgar decide.",
  PRODUCCION: "Staging y PR sí; producción/merge/despliegue = autorización expresa de Edgar.",
};

export const HARD_GUARDS = [
  "RELEVO: si Edgar ya conversa con un cliente, ningún agente le escribe; solo registrar y reportar texto completo.",
  "DINERO: ningún agente gasta, compra, aparta, paga ni confirma pagos sin Edgar.",
  "PRODUCCIÓN: ningún agente despliega a producción ni hace merge sin Edgar.",
  "Nunca inventar precios, disponibilidad, materiales, fechas ni resultados; evidencia o no se reporta hecho.",
  "Secretos fuera de chat/código/logs; contraseñas solo por vía segura definida por Edgar.",
  "WhatsApp: ventana 24h o plantilla aprobada; libros por WhatsApp en pausa hasta orden de Edgar.",
  "Ningún agente aprueba su propio cambio crítico: revisor distinto al autor.",
];

export interface SelfImprovementStep { step: string; rule: string }
export const SELF_IMPROVEMENT: SelfImprovementStep[] = [
  { step: "1. Observar", rule: "Registrar outcome real (dinero, respuesta, falla) en ERP; sin outcome no hay aprendizaje." },
  { step: "2. Proponer", rule: "Astra/IVAN proponen mejora de skill/prompt/regla con motivo y métrica esperada." },
  { step: "3. Versionar", rule: "Cada cambio lleva versión (vN), fecha, autor y diff en GitHub/rama; nunca sobrescribir sin historial." },
  { step: "4. Probar", rule: "Pruebas automáticas + caso real controlado antes de aplicar; si falla, no se aplica." },
  { step: "5. Aplicar", rule: "Cambios internos reversibles: Coco aplica. Producción, dinero, precios o reglas de Edgar: solo con su sí." },
  { step: "6. Medir", rule: "Comparar antes/después con la métrica; 3 días sin mejora = cambiar oferta/canal o revertir." },
  { step: "7. Revertir", rule: "Toda versión anterior queda restaurable en un paso; reversión registrada con motivo." },
];

const KEYWORDS: [string, string[]][] = [
  ["ventas-herreria", ["herrer", "portón", "porton", "puerta de garage", "tejabán", "tejaban", "reja"]],
  ["cobranza", ["cobr", "saldo", "deuda de cliente", "anticipo"]],
  ["prospector-vt", ["página web", "pagina web", "demo", "varela technologies", "sitio"]],
  ["prospector-se", ["soluciones express", "plomero", "electricista", "fumig"]],
  ["radar", ["marketplace", "reventa", "radar", "comprar barato"]],
  ["intermediario", ["intermedi", "comisión por vender", "carro de un tercero"]],
  ["libros", ["libro", "membresía", "audiolibro"]],
  ["freelance", ["workana", "freelancer", "upwork", "fiverr", "propuesta"]],
  ["contenido", ["video", "reel", "publica", "youtube", "tiktok"]],
  ["diseno", ["logo", "diseño", "anuncio", "catálogo"]],
  ["finanzas", ["deuda", "empeño", "flujo", "presupuesto"]],
  ["inversiones", ["binance", "cripto", "trading", "inversión"]],
  ["programador", ["código", "codigo", "programa", "bug", "erp", "ivan ia", "github"]],
  ["qa", ["prueba", "test", "verifica que funcione"]],
  ["auditor", ["audita", "revisa todo", "falla", "hueco"]],
  ["automejora", ["mejora", "aprende", "automodif", "optimiza"]],
  ["vigia", ["caído", "caido", "vigía", "sesión", "alerta"]],
];

export function routeTask(task: string, opts: { relevo?: boolean; money?: boolean; production?: boolean } = {}) {
  const t = (task || "").toLowerCase();
  let role = AGENT_CATALOG[0];
  for (const [id, words] of KEYWORDS) if (words.some(w => t.includes(w))) { role = AGENT_CATALOG.find(r => r.id === id)!; break; }
  const guards: string[] = [];
  let decision = "EJECUTAR";
  if (opts.relevo) { decision = "SOLO_REPORTAR"; guards.push(HARD_GUARDS[0]); }
  if (opts.money || role.tier === "DINERO") { if (decision === "EJECUTAR") decision = "PREPARAR_Y_PEDIR_EDGAR"; guards.push(HARD_GUARDS[1]); }
  if (opts.production || role.tier === "PRODUCCION") { if (decision === "EJECUTAR") decision = "STAGING_Y_PEDIR_EDGAR"; guards.push(HARD_GUARDS[2]); }
  return { task, role: role.id, role_name: role.name, owner: role.owner, tier: role.tier, decision, guards, permission: PERMISSION_RULES[role.tier] };
}

export const AGENTS_DOC = {
  version: "1.0.0", updated: "2026-12-13",
  model: "Edgar dirige · IVAN controla · ERP organiza · Coco ejecuta · Astra/Codex optimizan",
  roles: AGENT_CATALOG, permission_rules: PERMISSION_RULES, hard_guards: HARD_GUARDS,
  self_improvement: SELF_IMPROVEMENT,
};
