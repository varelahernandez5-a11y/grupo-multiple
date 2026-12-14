// Smoke test ERP MÚLTIPLE. Uso: BASE=http://127.0.0.1:8787 BOOTSTRAP_KEY=... node tests/smoke.mjs
const BASE = process.env.BASE || "http://127.0.0.1:8787";
const KEY = process.env.BOOTSTRAP_KEY || "smoke-bootstrap-key-123456";
let cookie = "", company = "", pass = 0, fail = 0;
async function call(path, opts = {}, expect = 200) {
  const r = await fetch(BASE + path, { ...opts, headers: { "Content-Type": "application/json", "X-ERP-Request": "1", ...(cookie ? { Cookie: cookie } : {}), ...(company ? { "X-Company-Id": company } : {}), ...(opts.headers || {}) } });
  const set = r.headers.get("set-cookie"); if (set) cookie = set.split(";")[0];
  const text = await r.text(); let j; try { j = JSON.parse(text); } catch { j = text; }
  const ok = r.status === expect;
  console.log(`${ok ? "PASS" : "FAIL"} ${opts.method || "GET"} ${path} -> ${r.status}${ok ? "" : " esperado " + expect + " " + text.slice(0, 200)}`);
  ok ? pass++ : fail++; return j;
}
const post = (p, b, e) => call(p, { method: "POST", body: JSON.stringify(b) }, e);
await call("/api/health");
await call("/api/v1/setup", { method: "POST", headers: { "x-bootstrap-key": KEY }, body: JSON.stringify({ group_name: "Grupo Múltiple", full_name: "Admin Smoke", email: "admin@smoke.local", password: "contrasena-smoke-14+" }) }, 201);
await post("/api/v1/auth/login", { email: "admin@smoke.local", password: "contrasena-smoke-14+" });
const me = await call("/api/v1/auth/me"); company = me.company.id;
console.log("empresas:", me.companies.length, "| activa:", me.company.name);
await call("/api/v1/meta"); await call("/api/v1/dashboard/summary"); await call("/api/v1/reports/summary");
const cust = await post("/api/v1/customers", { name: "Cliente Smoke", phone: "6380000000", stage: "INTERESADO" }, 201);
const prod = await post("/api/v1/products", { name: "Puerta smoke", sku: "SMK-1", price: 8000, cost: 4500 }, 201);
const wh = await call("/api/v1/warehouses");
const quote = await post("/api/v1/quotes", { customer_id: cust.id, description: "Puerta principal", quantity: 1, unit_price: 8000, tax_rate: 16 }, 201);
console.log("cotización total_cents:", quote.total_cents, "(esperado 928000)");
await post(`/api/v1/quotes/${quote.id}/version`, {}, 201);
await post(`/api/v1/quotes/${quote.id}/convert`, {}, 409); // sin aprobar: no convierte
await post(`/api/v1/quotes/${quote.id}/approve`, {});
const conv = await post(`/api/v1/quotes/${quote.id}/convert`, {}, 201);
await post(`/api/v1/quotes/${quote.id}/convert`, {}, 409); // doble conversión bloqueada
await post("/api/v1/opportunities", { title: "Oportunidad smoke", customer_id: cust.id, amount: 15000, stage: "COTIZACIÓN" }, 201);
const sup = await post("/api/v1/suppliers", { name: "Proveedor Smoke" }, 201);
const po = await post("/api/v1/purchase-orders", { supplier_id: sup.id, total: 4500, status: "APROBADA" }, 201);
await post("/api/v1/purchase-items", { purchase_order_id: po.id, product_id: prod.id, description: "Material", quantity: 2, unit_cost: 2250 }, 201);
await post("/api/v1/receipts", { purchase_order_id: po.id, warehouse_id: wh.items[0]?.id, total: 4500 }, 201);
const stock = await call("/api/v1/inventory/stock"); console.log("stock:", JSON.stringify(stock.items));
await post("/api/v1/work-orders", { title: "Trabajo smoke", customer_id: cust.id, estimated: 8000 }, 201);
await post("/api/v1/projects", { name: "Obra smoke", budget: 50000 }, 201);
const emp = await post("/api/v1/employees", { name: "Empleado Smoke", role: "Soldador", salary: 4000 }, 201);
await post("/api/v1/commissions", { employee_id: emp.id, concept: "Venta", base: 10000, rate_bps: 500 }, 201);
const se = await post("/api/v1/se-services", { service: "Plomería", kind: "SERVICIO", amount: 1000, city: "Mexicali" }, 201);
const radar = await post("/api/v1/radar-opportunities", { title: "Asador", asking: 1000, offer: 500, cap: 550, resale: 1500 }, 201);
await post("/api/v1/approvals", { kind: "COMPRA", title: "Compra smoke", amount: 500 }, 201);
const recv = await call("/api/v1/receivables");
if (recv.items[0]) await post("/api/v1/payments", { kind: "COBRO", receivable_id: recv.items[0].id, amount: 1000, method: "Transferencia" }, 201);
await call("/api/v1/customers/export.csv");
await call("/api/v1/audit");

// ---- Seguridad / permisos / aislamiento ----
async function raw(path, opts = {}, expect = 200) {
  const r = await fetch(BASE + path, { ...opts, headers: { "Content-Type": "application/json", ...(opts.headers || {}) } });
  const ok = r.status === expect; console.log(`${ok ? "PASS" : "FAIL"} RAW ${opts.method || "GET"} ${path} -> ${r.status}${ok ? "" : " esperado " + expect}`);
  ok ? pass++ : fail++; return r;
}
await raw("/api/v1/customers", {}, 401); // sin sesión
await raw("/api/v1/customers", { method: "POST", headers: { Cookie: cookie }, body: JSON.stringify({ name: "CSRF" }) }, 403); // sin X-ERP-Request
await raw("/api/v1/customers", { method: "POST", headers: { Cookie: cookie, "X-ERP-Request": "1", Origin: "https://evil.example" }, body: JSON.stringify({ name: "CSRF2" }) }, 403);
await call("/api/v1/customers", { headers: { "X-Company-Id": "00000000-0000-4000-8000-000000000000" } }, 403); // empresa no asignada
await raw("/api/v1/setup", { method: "POST", headers: { "x-bootstrap-key": "wrong", "X-ERP-Request": "1" }, body: "{}" }, 401);
await post("/api/v1/payments", { kind: "COBRO", amount: -50 }, 400); // pago negativo
await post("/api/v1/customers", { name: "=2+5 formula", stage: "NUEVO" }, 201);
const csvRes = await raw("/api/v1/customers/export.csv", { headers: { Cookie: cookie, "X-Company-Id": company } });
const csvText = await csvRes.text();
const csvOk = csvText.includes("'=2+5"); console.log(`${csvOk ? "PASS" : "FAIL"} CSV formula injection neutralizada`); csvOk ? pass++ : fail++;
// PATCH parcial no resetea precio
await call(`/api/v1/products/${prod.id}`, { method: "PATCH", body: JSON.stringify({ name: "Puerta smoke 2" }) });
const prods = await call("/api/v1/products");
const priceOk = prods.items.find(x => x.id === prod.id)?.price_cents === 800000;
console.log(`${priceOk ? "PASS" : "FAIL"} PATCH parcial conserva precio`); priceOk ? pass++ : fail++;
// FK de otra empresa rechazada
const otherCompany = me.companies.find(c => c.id !== company);
const savedCompany = company; company = otherCompany.id;
const foreignCust = await post("/api/v1/customers", { name: "Cliente otra empresa" }, 201);
company = savedCompany;
await post("/api/v1/opportunities", { title: "Cruce empresas", customer_id: foreignCust.id, amount: 100 }, 400);
// VIEWER solo lectura + OPERATOR no decide aprobaciones
await post("/api/v1/users", { email: "viewer@smoke.local", full_name: "Viewer Smoke", password: "contrasena-viewer-14+", role: "VIEWER" }, 201);
await post("/api/v1/users", { email: "operator@smoke.local", full_name: "Operator Smoke", password: "contrasena-operator-14+", role: "OPERATOR" }, 201);
const adminCookie = cookie;
await post("/api/v1/auth/login", { email: "viewer@smoke.local", password: "contrasena-viewer-14+" });
await call("/api/v1/customers");
await post("/api/v1/customers", { name: "Viewer no debe" }, 403);
await call("/api/v1/users", {}, 403);
await post("/api/v1/auth/login", { email: "operator@smoke.local", password: "contrasena-operator-14+" });
const appr = await post("/api/v1/approvals", { kind: "PAGO", title: "Pago operador", amount: 100, status: "APROBADA" }, 201);
await call(`/api/v1/approvals/${appr.id}`, { method: "PATCH", body: JSON.stringify({ status: "APROBADA" }) }, 403);
cookie = adminCookie;
const apprList = await call("/api/v1/approvals");
const forced = apprList.items.find(x => x.id === appr.id)?.status === "PENDIENTE";
console.log(`${forced ? "PASS" : "FAIL"} aprobación de operador nace PENDIENTE`); forced ? pass++ : fail++;
// ---- P0 Codex: fuga cruzada entre empresas ----
const custList = await call("/api/v1/customers");
const noForeign = !custList.items.some(x => x.id === foreignCust.id);
console.log(`${noForeign ? "PASS" : "FAIL"} lista no filtra cliente de otra empresa`); noForeign ? pass++ : fail++;
await call(`/api/v1/customers/${foreignCust.id}`, { method: "PATCH", body: JSON.stringify({ name: "Hack" }) }, 404);
await call(`/api/v1/customers/${foreignCust.id}`, { method: "DELETE" }, 404);
await post("/api/v1/quotes", { customer_id: foreignCust.id, description: "Cruce", quantity: 1, unit_price: 100 }, 400);
company = otherCompany.id;
const foreignRecv = await post("/api/v1/receivables", { customer_id: foreignCust.id, concept: "CxC otra empresa", amount: 500 }, 201);
company = savedCompany;
await post("/api/v1/payments", { kind: "COBRO", receivable_id: foreignRecv.id, amount: 100 }, 400);
const expRes = await raw("/api/v1/customers/export.csv", { headers: { Cookie: cookie, "X-Company-Id": company } });
const expText = await expRes.text();
const expOk = !expText.includes("Cliente otra empresa");
console.log(`${expOk ? "PASS" : "FAIL"} export CSV sin fuga cruzada`); expOk ? pass++ : fail++;
// SKU duplicado misma empresa 409; otra empresa permitido
await post("/api/v1/products", { name: "Duplicado SKU", sku: "SMK-1", price: 10 }, 409);
company = otherCompany.id;
await post("/api/v1/products", { name: "Mismo SKU otra empresa", sku: "SMK-1", price: 10 }, 201);
company = savedCompany;
// Idempotencia cobros: replay mismo id, saldo una sola vez, cuerpo distinto 409
const recv2 = await post("/api/v1/receivables", { customer_id: cust.id, concept: "CxC idempotencia", amount: 300 }, 201);
const idemBody = { kind: "COBRO", receivable_id: recv2.id, amount: 300, method: "Transferencia" };
const pay1 = await call("/api/v1/payments", { method: "POST", headers: { "Idempotency-Key": "smoke-idem-1" }, body: JSON.stringify(idemBody) }, 201);
const pay2 = await call("/api/v1/payments", { method: "POST", headers: { "Idempotency-Key": "smoke-idem-1" }, body: JSON.stringify(idemBody) }, 201);
const idemOk = pay1.id === pay2.id;
console.log(`${idemOk ? "PASS" : "FAIL"} idempotencia replay mismo pago`); idemOk ? pass++ : fail++;
await call("/api/v1/payments", { method: "POST", headers: { "Idempotency-Key": "smoke-idem-1" }, body: JSON.stringify({ ...idemBody, amount: 100 }) }, 409);
const recvList = await call("/api/v1/receivables");
const paidOnce = recvList.items.find(x => x.id === recv2.id)?.paid_cents === 30000;
console.log(`${paidOnce ? "PASS" : "FAIL"} cobro aplicado una sola vez`); paidOnce ? pass++ : fail++;
// request_id en respuesta y auditoría
const healthRes = await raw("/api/health");
const ridOk = !!healthRes.headers.get("x-request-id");
console.log(`${ridOk ? "PASS" : "FAIL"} header x-request-id presente`); ridOk ? pass++ : fail++;
// Codex 2026-12-13: x-request-id debe ser distinto en cada respuesta
const healthRes2 = await raw("/api/health");
const rid1 = healthRes.headers.get("x-request-id"), rid2 = healthRes2.headers.get("x-request-id");
const ridUnique = !!rid1?.trim() && !!rid2?.trim() && rid1 !== rid2;
console.log(`${ridUnique ? "PASS" : "FAIL"} x-request-id distinto por respuesta`); ridUnique ? pass++ : fail++;
const auditList = await call("/api/v1/audit");
const auditRid = auditList.items.some(x => x.request_id);
console.log(`${auditRid ? "PASS" : "FAIL"} auditoría guarda request_id`); auditRid ? pass++ : fail++;
// Rate limit login por correo
for (let i = 0; i < 8; i++) await raw("/api/v1/auth/login", { method: "POST", headers: { "X-ERP-Request": "1" }, body: JSON.stringify({ email: "nadie@smoke.local", password: "x" }) }, 401);
await raw("/api/v1/auth/login", { method: "POST", headers: { "X-ERP-Request": "1" }, body: JSON.stringify({ email: "nadie@smoke.local", password: "x" }) }, 429);
// Agentes/skills + automodificación controlada (2026-12-13)
const agents = await call("/api/v1/agents/catalog");
const agentsOk = agents.roles?.length >= 20 && agents.hard_guards?.length >= 5 && agents.self_improvement?.length === 7;
console.log(`${agentsOk ? "PASS" : "FAIL"} catálogo agentes ${agents.roles?.length} roles + guardas + automejora`); agentsOk ? pass++ : fail++;
const routeRadar = await post("/api/v1/agents/route", { task: "ofertas marketplace reventa" });
const radarOk = routeRadar.role === "radar" && routeRadar.decision === "PREPARAR_Y_PEDIR_EDGAR";
console.log(`${radarOk ? "PASS" : "FAIL"} ruta RADAR exige Edgar por dinero`); radarOk ? pass++ : fail++;
const routeRelevo = await post("/api/v1/agents/route", { task: "contestar cliente herrería", relevo: true });
const relevoOk = routeRelevo.decision === "SOLO_REPORTAR";
console.log(`${relevoOk ? "PASS" : "FAIL"} ruta relevo solo reporta`); relevoOk ? pass++ : fail++;
const routeProd = await post("/api/v1/agents/route", { task: "subir código erp a producción", production: true });
const prodOk = routeProd.decision === "STAGING_Y_PEDIR_EDGAR";
console.log(`${prodOk ? "PASS" : "FAIL"} ruta producción exige Edgar`); prodOk ? pass++ : fail++;
console.log(`\nRESULTADO: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
