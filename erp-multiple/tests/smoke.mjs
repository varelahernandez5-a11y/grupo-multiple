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
const conv = await post(`/api/v1/quotes/${quote.id}/convert`, {}, 201);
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
console.log(`\nRESULTADO: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
