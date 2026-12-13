import { RESOURCES, INITIAL_BRANDS } from "./modules";
import { html } from "./ui";
interface Env { DB: D1Database; BOOTSTRAP_KEY?: string; APP_NAME?: string; APP_TIMEZONE?: string }
type User = { id: string; company_id: string; email: string; full_name: string; role: string };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const now = () => new Date().toISOString(); const uuid = () => crypto.randomUUID();
const cents = (v: unknown) => { const n = Number(v ?? 0); if (!Number.isFinite(n) || Math.abs(n) > 1e9) throw new Error("Importe inválido"); return Math.round(n * 100); };
const milli = (v: unknown) => { const n = Number(v ?? 0); if (!Number.isFinite(n) || Math.abs(n) > 1e9) throw new Error("Cantidad inválida"); return Math.round(n * 1000); };
async function sha256(v: string) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join(""); }
async function pwHash(pw: string, salt: string) { const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]); const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 310000, hash: "SHA-256" }, key, 256); return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join(""); }
function cookie(req: Request, name: string) { const raw = req.headers.get("Cookie") || ""; const f = raw.split(";").map(x => x.trim()).find(x => x.startsWith(name + "=")); return f ? decodeURIComponent(f.slice(name.length + 1)) : null; }
async function body(req: Request): Promise<any> { try { return await req.json(); } catch { return {}; } }
async function auth(req: Request, env: Env): Promise<User | null> { const t = cookie(req, "erp_session"); if (!t) return null; return await env.DB.prepare(`SELECT u.id,u.company_id,u.email,u.full_name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1`).bind(await sha256(t), now()).first<User>() || null; }
async function companiesFor(env: Env, user: User): Promise<any[]> {
  if (user.role === "SUPER_ADMIN") return (await env.DB.prepare("SELECT id,name,currency,timezone FROM companies WHERE active=1 ORDER BY name").all()).results as any[];
  return (await env.DB.prepare(`SELECT c.id,c.name,c.currency,c.timezone FROM companies c JOIN user_companies uc ON uc.company_id=c.id WHERE uc.user_id=? AND c.active=1 ORDER BY c.name`).bind(user.id).all()).results as any[];
}
async function audit(env: Env, companyId: string, user: User, action: string, entity: string, id: string | null, details: unknown = {}) {
  await env.DB.prepare("INSERT INTO audit_log(id,company_id,actor_user_id,action,entity_type,entity_id,details_json,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(uuid(), companyId, user.id, action, entity, id, JSON.stringify(details), now()).run();
}
async function folio(env: Env, companyId: string, key: string, prefix: string) {
  const row: any = await env.DB.prepare("SELECT next_value FROM sequences WHERE company_id=? AND sequence_key=?").bind(companyId, key).first();
  const next = row?.next_value || 1;
  await env.DB.prepare("INSERT INTO sequences(company_id,sequence_key,next_value) VALUES(?,?,?) ON CONFLICT(company_id,sequence_key) DO UPDATE SET next_value=excluded.next_value").bind(companyId, key, next + 1).run();
  return prefix + "-" + String(next).padStart(6, "0");
}
const FOLIO_PREFIX: Record<string, string> = { "sales-orders": "PED", "purchase-orders": "OC", receipts: "REC", "work-orders": "OT", "production-orders": "PROD", receivables: "CXC", payables: "CXP" };
function mapInput(key: string, b: any) {
  const r = RESOURCES[key]; const out: Record<string, unknown> = {};
  for (const f of r.fields) {
    if (r.money?.includes(f.n + "_cents")) { out[f.n + "_cents"] = cents(b[f.n]); continue; }
    if (r.milli?.includes(f.n + "_milli")) { out[f.n + "_milli"] = milli(b[f.n]); continue; }
    if (b[f.n] !== undefined && b[f.n] !== "") out[f.n] = typeof b[f.n] === "string" ? b[f.n].trim() : b[f.n];
  }
  if (key === "purchase-items") out.line_total_cents = Math.round(Number(out.quantity_milli || 0) * Number(out.unit_cost_cents || 0) / 1000);
  if (key === "commissions") out.amount_cents = Math.round(Number(out.base_cents || 0) * Number(out.rate_bps || 0) / 10000);
  if (key === "se-services") { const bps = out.kind === "MERCANCIA" ? 1000 : 2500; out.commission_bps = bps; out.commission_cents = Math.round(Number(out.amount_cents || 0) * bps / 10000); }
  if (key === "radar-opportunities") { out.profit_cents = Number(out.resale_cents || 0) - Number(out.offer_cents || 0); out.margin_bps = Number(out.resale_cents || 0) > 0 ? Math.round(Number(out.profit_cents) * 10000 / Number(out.resale_cents)) : 0; }
  return out;
}
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url); const path = url.pathname;
    try {
      if (req.method === "GET" && (path === "/" || path === "/index.html"))
        return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "same-origin" } });
      if (path === "/api/health") return json({ ok: true, app: env.APP_NAME || "ERP MÚLTIPLE", time: now(), timezone: env.APP_TIMEZONE || "America/Hermosillo" });
      if (path.startsWith("/api/v1/") && req.method !== "GET") {
        if (req.headers.get("X-ERP-Request") !== "1") return json({ error: "Solicitud no válida (CSRF)" }, 403);
        const origin = req.headers.get("Origin");
        if (origin && new URL(origin).host !== url.host) return json({ error: "Origen no permitido" }, 403);
      }
      if (path === "/api/v1/setup" && req.method === "POST") {
        if (!env.BOOTSTRAP_KEY || req.headers.get("x-bootstrap-key") !== env.BOOTSTRAP_KEY) return json({ error: "No autorizado" }, 401);
        const count: any = await env.DB.prepare("SELECT COUNT(*) n FROM users").first();
        if ((count?.n || 0) > 0) return json({ error: "La configuración inicial ya fue completada" }, 409);
        const b = await body(req);
        if (!b.email || !b.password || String(b.password).length < 14 || !b.full_name) return json({ error: "Requiere nombre, correo y contraseña de al menos 14 caracteres" }, 400);
        const groupId = uuid(), userId = uuid(), salt = uuid(), stamp = now();
        const hash = await pwHash(String(b.password), salt);
        const stmts: D1PreparedStatement[] = [env.DB.prepare("INSERT INTO groups(id,name,created_at) VALUES(?,?,?)").bind(groupId, String(b.group_name || "Grupo Múltiple"), stamp)];
        const companyIds: string[] = [];
        for (const brand of INITIAL_BRANDS) {
          const cid = uuid(); companyIds.push(cid);
          stmts.push(env.DB.prepare("INSERT INTO companies(id,group_id,name,currency,timezone,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").bind(cid, groupId, brand, "MXN", "America/Hermosillo", stamp, stamp));
          stmts.push(env.DB.prepare("INSERT INTO brands(id,company_id,name,created_at,updated_at) VALUES(?,?,?,?,?)").bind(uuid(), cid, brand, stamp, stamp));
          stmts.push(env.DB.prepare("INSERT INTO warehouses(id,company_id,name,created_at,updated_at) VALUES(?,?,?,?,?)").bind(uuid(), cid, "Almacén principal", stamp, stamp));
          stmts.push(env.DB.prepare("INSERT INTO settings(company_id,key,value) VALUES(?,?,?)").bind(cid, "se_commission_service_bps", "2500"));
          stmts.push(env.DB.prepare("INSERT INTO settings(company_id,key,value) VALUES(?,?,?)").bind(cid, "se_commission_goods_bps", "1000"));
        }
        stmts.push(env.DB.prepare("INSERT INTO users(id,company_id,email,full_name,password_hash,password_salt,role,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(userId, companyIds[0], String(b.email).toLowerCase(), String(b.full_name), hash, salt, "SUPER_ADMIN", stamp));
        for (const cid of companyIds) stmts.push(env.DB.prepare("INSERT INTO user_companies(user_id,company_id,role) VALUES(?,?,?)").bind(userId, cid, "SUPER_ADMIN"));
        await env.DB.batch(stmts);
        return json({ ok: true, companies: INITIAL_BRANDS.length, message: "Grupo creado. Inicia sesión." }, 201);
      }
      if (path === "/api/v1/auth/login" && req.method === "POST") {
        const b = await body(req); const email = String(b.email || "").toLowerCase();
        const ip = req.headers.get("CF-Connecting-IP") || "local";
        const recent: any = await env.DB.prepare("SELECT COUNT(*) n FROM login_attempts WHERE email=? AND success=0 AND created_at>?").bind(email, new Date(Date.now() - 15 * 60000).toISOString()).first();
        if ((recent?.n || 0) >= 8) return json({ error: "Demasiados intentos. Espera 15 minutos." }, 429);
        const user: any = await env.DB.prepare("SELECT * FROM users WHERE email=? AND active=1").bind(email).first();
        const ok = user && (await pwHash(String(b.password || ""), user.password_salt)) === user.password_hash;
        await env.DB.prepare("INSERT INTO login_attempts(id,email,ip,success,created_at) VALUES(?,?,?,?,?)").bind(uuid(), email, ip, ok ? 1 : 0, now()).run();
        if (!ok) return json({ error: "Correo o contraseña incorrectos" }, 401);
        const token = uuid() + uuid();
        await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?,?)").bind(uuid(), user.id, await sha256(token), new Date(Date.now() + 8 * 3600000).toISOString(), now()).run();
        return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": `erp_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800` } });
      }
      if (path === "/api/v1/auth/logout" && req.method === "POST") {
        const t = cookie(req, "erp_session");
        if (t) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(t)).run();
        return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": "erp_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" } });
      }
      const user = await auth(req, env);
      if (!user) return json({ error: "No autorizado" }, 401);
      const companies = await companiesFor(env, user);
      const wanted = req.headers.get("X-Company-Id") || user.company_id;
      const companyId = companies.some(c => c.id === wanted) ? wanted : companies[0]?.id;
      if (!companyId) return json({ error: "Sin empresa asignada" }, 403);
      if (user.role === "VIEWER" && req.method !== "GET") return json({ error: "Rol de solo lectura" }, 403);
      const adminOnly = () => user.role === "SUPER_ADMIN" || user.role === "COMPANY_ADMIN";
      if (path === "/api/v1/auth/me") return json({ user, company: companies.find(c => c.id === companyId), companies });
      if (path === "/api/v1/meta") return json({ resources: RESOURCES, brands: INITIAL_BRANDS });
      if (path === "/api/v1/dashboard/summary") {
        const one = async (sql: string) => { const r: any = await env.DB.prepare(sql).bind(companyId).first(); return r?.n || 0; };
        const month = now().slice(0, 7);
        const fin = async (kind: string) => { const r: any = await env.DB.prepare("SELECT COALESCE(SUM(amount_cents),0) n FROM financial_movements WHERE company_id=? AND kind=? AND active=1 AND substr(COALESCE(movement_date,created_at),1,7)=?").bind(companyId, kind, month).first(); return r?.n || 0; };
        return json({
          customers: await one("SELECT COUNT(*) n FROM customers WHERE company_id=? AND active=1"),
          opportunities: await one("SELECT COUNT(*) n FROM crm_opportunities WHERE company_id=? AND active=1 AND stage NOT IN ('GANADA','PERDIDA')"),
          quotes: await one("SELECT COUNT(*) n FROM quotes WHERE company_id=?"),
          sales_orders: await one("SELECT COUNT(*) n FROM sales_orders WHERE company_id=? AND active=1"),
          work_orders: await one("SELECT COUNT(*) n FROM work_orders WHERE company_id=? AND active=1 AND status NOT IN ('ENTREGADA','CANCELADA')"),
          projects: await one("SELECT COUNT(*) n FROM projects WHERE company_id=? AND active=1 AND status='ACTIVO'"),
          receivable_cents: await one("SELECT COALESCE(SUM(amount_cents-paid_cents),0) n FROM receivables WHERE company_id=? AND active=1 AND status!='PAGADA'"),
          payable_cents: await one("SELECT COALESCE(SUM(amount_cents-paid_cents),0) n FROM payables WHERE company_id=? AND active=1 AND status!='PAGADA'"),
          approvals: await one("SELECT COUNT(*) n FROM approvals WHERE company_id=? AND active=1 AND status='PENDIENTE'"),
          income_cents: await fin("INGRESO"), expense_cents: await fin("EGRESO"),
        });
      }
      if (path === "/api/v1/reports/summary") {
        const by: any[] = []; const tot = { customers: 0, receivable_cents: 0, payable_cents: 0, income_cents: 0, expense_cents: 0, sales_cents: 0 };
        for (const c of companies) {
          const q = async (sql: string) => { const r: any = await env.DB.prepare(sql).bind(c.id).first(); return r?.n || 0; };
          const row = { name: c.name,
            customers: await q("SELECT COUNT(*) n FROM customers WHERE company_id=? AND active=1"),
            quotes: await q("SELECT COUNT(*) n FROM quotes WHERE company_id=?"),
            receivable_cents: await q("SELECT COALESCE(SUM(amount_cents-paid_cents),0) n FROM receivables WHERE company_id=? AND active=1 AND status!='PAGADA'"),
            payable_cents: await q("SELECT COALESCE(SUM(amount_cents-paid_cents),0) n FROM payables WHERE company_id=? AND active=1 AND status!='PAGADA'"),
            income_cents: await q("SELECT COALESCE(SUM(amount_cents),0) n FROM financial_movements WHERE company_id=? AND kind='INGRESO' AND active=1"),
            expense_cents: await q("SELECT COALESCE(SUM(amount_cents),0) n FROM financial_movements WHERE company_id=? AND kind='EGRESO' AND active=1"),
            sales_cents: await q("SELECT COALESCE(SUM(total_cents),0) n FROM sales_orders WHERE company_id=? AND active=1 AND status!='CANCELADA'") };
          by.push(row); tot.customers += row.customers; tot.receivable_cents += row.receivable_cents; tot.payable_cents += row.payable_cents; tot.income_cents += row.income_cents; tot.expense_cents += row.expense_cents; tot.sales_cents += row.sales_cents;
        }
        return json({ companies: companies.length, ...tot, by_company: by });
      }
      if (path === "/api/v1/inventory/stock") {
        const rows = (await env.DB.prepare(`SELECT m.product_id,p.name product_name,m.warehouse_id,w.name warehouse_name,SUM(CASE WHEN m.kind IN ('ENTRADA','TRASPASO_ENTRADA','AJUSTE') THEN m.quantity_milli ELSE -m.quantity_milli END) stock_milli FROM inventory_movements m LEFT JOIN products p ON p.id=m.product_id LEFT JOIN warehouses w ON w.id=m.warehouse_id WHERE m.company_id=? AND m.active=1 GROUP BY m.product_id,m.warehouse_id`).bind(companyId).all()).results as any[];
        for (const r of rows) { const res: any = await env.DB.prepare("SELECT COALESCE(SUM(quantity_milli),0) n FROM stock_reservations WHERE company_id=? AND product_id IS ? AND warehouse_id IS ? AND status='ACTIVA' AND active=1").bind(companyId, r.product_id, r.warehouse_id).first(); r.reserved_milli = res?.n || 0; }
        return json({ items: rows });
      }
      if (path === "/api/v1/audit") return json({ items: (await env.DB.prepare("SELECT id,action,entity_type,entity_id,created_at FROM audit_log WHERE company_id=? ORDER BY created_at DESC LIMIT 200").bind(companyId).all()).results });
      if (path === "/api/v1/users" && req.method === "GET") {
        const rows = user.role === "SUPER_ADMIN"
          ? (await env.DB.prepare("SELECT id,full_name,email,role,active,company_id FROM users ORDER BY full_name").all()).results
          : (await env.DB.prepare("SELECT u.id,u.full_name,u.email,u.role,u.active,u.company_id FROM users u JOIN user_companies uc ON uc.user_id=u.id WHERE uc.company_id=? ORDER BY u.full_name").bind(companyId).all()).results;
        return json({ items: rows });
      }
      if (path === "/api/v1/users" && req.method === "POST") {
        if (!adminOnly()) return json({ error: "Solo administradores crean usuarios" }, 403);
        const b = await body(req);
        if (!b.email || !b.full_name || String(b.password || "").length < 14) return json({ error: "Nombre, correo y contraseña de 14+ caracteres" }, 400);
        const role = ["SUPER_ADMIN", "COMPANY_ADMIN", "OPERATOR", "VIEWER"].includes(b.role) ? b.role : "OPERATOR";
        if (role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") return json({ error: "Solo SUPER_ADMIN crea otro SUPER_ADMIN" }, 403);
        const id = uuid(), salt = uuid();
        await env.DB.prepare("INSERT INTO users(id,company_id,email,full_name,password_hash,password_salt,role,created_at) VALUES(?,?,?,?,?,?,?,?)").bind(id, companyId, String(b.email).toLowerCase(), String(b.full_name), await pwHash(String(b.password), salt), salt, role, now()).run();
        await env.DB.prepare("INSERT INTO user_companies(user_id,company_id,role) VALUES(?,?,?)").bind(id, companyId, role).run();
        await audit(env, companyId, user, "CREATE", "user", id, { role });
        return json({ id, ok: true }, 201);
      }
      if (path === "/api/v1/quotes" && req.method === "GET")
        return json({ items: (await env.DB.prepare("SELECT id,folio,version,status,total_cents,customer_id,valid_until,created_at FROM quotes WHERE company_id=? ORDER BY created_at DESC LIMIT 300").bind(companyId).all()).results });
      if (path === "/api/v1/quotes" && req.method === "POST") {
        const b = await body(req);
        const cust = await env.DB.prepare("SELECT id FROM customers WHERE id=? AND company_id=? AND active=1").bind(b.customer_id, companyId).first();
        if (!cust) return json({ error: "Cliente no válido para esta empresa" }, 400);
        const desc = String(b.description || "").trim(); if (!desc) return json({ error: "Describe el trabajo o producto" }, 400);
        const qtyM = milli(b.quantity || 1), unit = cents(b.unit_price || 0), taxBps = Math.round(Number(b.tax_rate ?? 16) * 100);
        const subtotal = Math.round(qtyM * unit / 1000), tax = Math.round(subtotal * taxBps / 10000), total = subtotal + tax;
        const f = await folio(env, companyId, "QUOTE", "COT"); const id = uuid(), stamp = now();
        await env.DB.batch([
          env.DB.prepare("INSERT INTO quotes(id,company_id,customer_id,folio,status,subtotal_cents,discount_cents,tax_rate_bps,tax_cents,total_cents,valid_until,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id, companyId, b.customer_id, f, "BORRADOR", subtotal, 0, taxBps, tax, total, b.valid_until || null, user.id, stamp, stamp),
          env.DB.prepare("INSERT INTO quote_items(id,quote_id,description,quantity_milli,unit_price_cents,line_total_cents) VALUES(?,?,?,?,?,?)").bind(uuid(), id, desc, qtyM, unit, subtotal)]);
        await audit(env, companyId, user, "CREATE", "quote", id, { folio: f, total });
        return json({ id, folio: f, total_cents: total }, 201);
      }
      const qm = path.match(/^\/api\/v1\/quotes\/([^/]+)\/(version|convert|approve)$/);
      if (qm && req.method === "POST") {
        const q: any = await env.DB.prepare("SELECT * FROM quotes WHERE id=? AND company_id=?").bind(qm[1], companyId).first();
        if (!q) return json({ error: "Cotización no encontrada" }, 404);
        if (qm[2] === "approve") { await env.DB.prepare("UPDATE quotes SET status='APROBADA',updated_at=? WHERE id=?").bind(now(), q.id).run(); await audit(env, companyId, user, "APPROVE", "quote", q.id); return json({ ok: true, status: "APROBADA" }); }
        if (qm[2] === "version") {
          const items = (await env.DB.prepare("SELECT * FROM quote_items WHERE quote_id=?").bind(q.id).all()).results as any[];
          const id = uuid(), stamp = now(), f = await folio(env, companyId, "QUOTE", "COT");
          const stmts = [env.DB.prepare("INSERT INTO quotes(id,company_id,customer_id,folio,status,subtotal_cents,discount_cents,tax_rate_bps,tax_cents,total_cents,version,parent_quote_id,valid_until,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id, companyId, q.customer_id, f, "BORRADOR", q.subtotal_cents, q.discount_cents, q.tax_rate_bps, q.tax_cents, q.total_cents, (q.version || 1) + 1, q.id, q.valid_until, user.id, stamp, stamp)];
          for (const it of items) stmts.push(env.DB.prepare("INSERT INTO quote_items(id,quote_id,description,quantity_milli,unit_price_cents,line_total_cents) VALUES(?,?,?,?,?,?)").bind(uuid(), id, it.description, it.quantity_milli, it.unit_price_cents, it.line_total_cents));
          await env.DB.batch(stmts); await audit(env, companyId, user, "VERSION", "quote", id, { parent: q.id });
          return json({ id, folio: f, version: (q.version || 1) + 1 }, 201);
        }
        const oid = uuid(), stamp = now(), f = await folio(env, companyId, "sales-orders", "PED");
        await env.DB.batch([
          env.DB.prepare("INSERT INTO sales_orders(id,company_id,customer_id,quote_id,folio,status,subtotal_cents,tax_cents,total_cents,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(oid, companyId, q.customer_id, q.id, f, "CONFIRMADA", q.subtotal_cents, q.tax_cents, q.total_cents, stamp, stamp),
          env.DB.prepare("UPDATE quotes SET status='CONVERTIDA',updated_at=? WHERE id=?").bind(stamp, q.id),
          env.DB.prepare("INSERT INTO receivables(id,company_id,customer_id,folio,concept,amount_cents,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, q.customer_id, f, "Pedido " + f, q.total_cents, "PENDIENTE", stamp, stamp)]);
        await audit(env, companyId, user, "CONVERT", "quote", q.id, { order: oid, folio: f });
        return json({ order_id: oid, folio: f, total_cents: q.total_cents }, 201);
      }
      const parts = path.split("/").filter(Boolean);
      if (parts[0] === "api" && parts[1] === "v1" && RESOURCES[parts[2]]) {
        const key = parts[2], r = RESOURCES[key], isCompanies = key === "companies";
        if (req.method === "GET" && parts[3] === "export.csv") {
          const rows: any[] = isCompanies ? companies : (await env.DB.prepare(`SELECT * FROM ${r.table} WHERE company_id=? AND active=1 ORDER BY created_at DESC LIMIT 5000`).bind(companyId).all()).results as any[];
          const cols = rows.length ? Object.keys(rows[0]) : ["id"];
          const csv = [cols.join(","), ...rows.map(x => cols.map(c => `"${String(x[c] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
          return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename=${key}.csv` } });
        }
        if (req.method === "GET" && !parts[3]) {
          const q = (url.searchParams.get("q") || "").trim(); let rows: any[];
          if (isCompanies) rows = companies;
          else if (q) {
            const skip = ["amount","price","cost","total","quantity","unit_cost","balance","estimated","actual","budget","salary","base","asking","offer","cap","resale"];
            const cols = r.fields.map(f => f.n).filter(n => !skip.includes(n));
            const where = cols.length ? " AND (" + cols.map(c => `${c} LIKE ?`).join(" OR ") + ")" : "";
            rows = (await env.DB.prepare(`SELECT * FROM ${r.table} WHERE company_id=? AND active=1${where} ORDER BY created_at DESC LIMIT 500`).bind(companyId, ...cols.map(() => `%${q}%`)).all()).results as any[];
          } else rows = (await env.DB.prepare(`SELECT * FROM ${r.table} WHERE company_id=? AND active=1 ORDER BY created_at DESC LIMIT 500`).bind(companyId).all()).results as any[];
          return json({ items: rows });
        }
        if (req.method === "POST" && !parts[3]) {
          const b = await body(req);
          if (isCompanies) {
            if (user.role !== "SUPER_ADMIN") return json({ error: "Solo SUPER_ADMIN crea empresas" }, 403);
            if (!String(b.name || "").trim()) return json({ error: "Nombre obligatorio" }, 400);
            const g: any = await env.DB.prepare("SELECT id FROM groups LIMIT 1").first();
            const id = uuid(), stamp = now();
            await env.DB.prepare("INSERT INTO companies(id,group_id,name,legal_name,currency,timezone,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(id, g.id, String(b.name).trim(), b.legal_name || null, "MXN", "America/Hermosillo", stamp, stamp).run();
            await env.DB.prepare("INSERT INTO user_companies(user_id,company_id,role) VALUES(?,?,?)").bind(user.id, id, "SUPER_ADMIN").run();
            await audit(env, id, user, "CREATE", "company", id);
            return json({ id, ok: true }, 201);
          }
          const data = mapInput(key, b);
          const required = r.fields[0]?.n;
          if (required && !r.money?.includes(required + "_cents") && !data[required] && key !== "inventory-movements") return json({ error: `Falta ${r.fields[0].l}` }, 400);
          const id = uuid(), stamp = now();
          if (FOLIO_PREFIX[key]) data.folio = await folio(env, companyId, key, FOLIO_PREFIX[key]);
          const cols = ["id", "company_id", ...Object.keys(data), "created_at", "updated_at"];
          await env.DB.prepare(`INSERT INTO ${r.table}(${cols.join(",")}) VALUES(${cols.map(() => "?").join(",")})`).bind(id, companyId, ...Object.values(data), stamp, stamp).run();
          if (key === "payments") await applyPayment(env, companyId, data);
          if (key === "transfers" && data.status === "COMPLETADO") await applyTransfer(env, companyId, user, data);
          if (key === "receipts") await applyReceipt(env, companyId, user, id, data);
          if (key === "production-orders" && data.status === "TERMINADA") await applyProduction(env, companyId, user, data);
          await audit(env, companyId, user, "CREATE", key, id);
          return json({ id, ok: true, folio: data.folio || undefined }, 201);
        }
        if ((req.method === "PATCH" || req.method === "DELETE") && parts[3]) {
          if (isCompanies) return json({ error: "Empresas no se borran desde API" }, 400);
          const existing: any = await env.DB.prepare(`SELECT * FROM ${r.table} WHERE id=? AND company_id=?`).bind(parts[3], companyId).first();
          if (!existing) return json({ error: "No encontrado en esta empresa" }, 404);
          if (req.method === "DELETE") { await env.DB.prepare(`UPDATE ${r.table} SET active=0,updated_at=? WHERE id=?`).bind(now(), parts[3]).run(); await audit(env, companyId, user, "DELETE", key, parts[3]); return json({ ok: true }); }
          const data = mapInput(key, await body(req)); const keys = Object.keys(data);
          if (!keys.length) return json({ error: "Sin cambios" }, 400);
          await env.DB.prepare(`UPDATE ${r.table} SET ${keys.map(k => k + "=?").join(",")},updated_at=? WHERE id=? AND company_id=?`).bind(...keys.map(k => data[k]), now(), parts[3], companyId).run();
          if (key === "transfers" && data.status === "COMPLETADO" && existing.status !== "COMPLETADO") await applyTransfer(env, companyId, user, { ...existing, ...data });
          if (key === "production-orders" && data.status === "TERMINADA" && existing.status !== "TERMINADA") await applyProduction(env, companyId, user, { ...existing, ...data });
          await audit(env, companyId, user, "UPDATE", key, parts[3], data);
          return json({ ok: true });
        }
      }
      return json({ error: "Endpoint no encontrado" }, 404);
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (msg.includes("UNIQUE constraint")) return json({ error: "Registro duplicado (correo o folio ya existe)" }, 409);
      return json({ error: msg }, 500);
    }
  },
};
async function applyPayment(env: Env, companyId: string, d: any) {
  const amount = Number(d.amount_cents || 0); if (!amount) return;
  if (d.kind === "COBRO" && d.receivable_id) await env.DB.prepare("UPDATE receivables SET paid_cents=paid_cents+?,status=CASE WHEN paid_cents+?>=amount_cents THEN 'PAGADA' ELSE 'PARCIAL' END,updated_at=? WHERE id=? AND company_id=?").bind(amount, amount, now(), d.receivable_id, companyId).run();
  if (d.kind === "PAGO" && d.payable_id) await env.DB.prepare("UPDATE payables SET paid_cents=paid_cents+?,status=CASE WHEN paid_cents+?>=amount_cents THEN 'PAGADA' ELSE 'PARCIAL' END,updated_at=? WHERE id=? AND company_id=?").bind(amount, amount, now(), d.payable_id, companyId).run();
  await env.DB.prepare("INSERT INTO financial_movements(id,company_id,account_id,kind,category,amount_cents,concept,movement_date,reference,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.account_id || null, d.kind === "COBRO" ? "INGRESO" : "EGRESO", d.kind, amount, d.kind === "COBRO" ? "Cobro a cliente" : "Pago a proveedor", d.payment_date || now().slice(0, 10), d.reference || null, now(), now()).run();
  if (d.account_id) await env.DB.prepare("UPDATE cash_accounts SET balance_cents=balance_cents+?,updated_at=? WHERE id=? AND company_id=?").bind(d.kind === "COBRO" ? amount : -amount, now(), d.account_id, companyId).run();
}
async function applyTransfer(env: Env, companyId: string, user: User, d: any) {
  const stamp = now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO inventory_movements(id,company_id,warehouse_id,product_id,kind,quantity_milli,reference,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.from_warehouse_id || null, d.product_id || null, "TRASPASO_SALIDA", d.quantity_milli || 0, "Traspaso", user.id, stamp, stamp),
    env.DB.prepare("INSERT INTO inventory_movements(id,company_id,warehouse_id,product_id,kind,quantity_milli,reference,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.to_warehouse_id || null, d.product_id || null, "TRASPASO_ENTRADA", d.quantity_milli || 0, "Traspaso", user.id, stamp, stamp)]);
}
async function applyReceipt(env: Env, companyId: string, user: User, receiptId: string, d: any) {
  if (d.purchase_order_id) {
    const items = (await env.DB.prepare("SELECT * FROM purchase_items WHERE purchase_order_id=? AND company_id=? AND active=1").bind(d.purchase_order_id, companyId).all()).results as any[];
    const stamp = now();
    for (const it of items) { if (!it.product_id) continue;
      await env.DB.prepare("INSERT INTO inventory_movements(id,company_id,warehouse_id,product_id,kind,quantity_milli,unit_cost_cents,reference,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.warehouse_id || null, it.product_id, "ENTRADA", it.quantity_milli, it.unit_cost_cents, "Recepción " + receiptId, user.id, stamp, stamp).run(); }
    await env.DB.prepare("UPDATE purchase_orders SET status='RECIBIDA',updated_at=? WHERE id=? AND company_id=?").bind(stamp, d.purchase_order_id, companyId).run();
  }
  if (Number(d.total_cents || 0) > 0) {
    const po: any = d.purchase_order_id ? await env.DB.prepare("SELECT supplier_id,folio FROM purchase_orders WHERE id=?").bind(d.purchase_order_id).first() : null;
    await env.DB.prepare("INSERT INTO payables(id,company_id,supplier_id,concept,amount_cents,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(uuid(), companyId, po?.supplier_id || null, "Recepción de compra " + (po?.folio || ""), d.total_cents, "PENDIENTE", now(), now()).run();
  }
}
async function applyProduction(env: Env, companyId: string, user: User, d: any) {
  const stamp = now();
  const bom = (await env.DB.prepare("SELECT * FROM bom_items WHERE company_id=? AND product_id=? AND active=1").bind(companyId, d.product_id).all()).results as any[];
  for (const b of bom) { if (!b.component_id) continue;
    const qty = Math.round(Number(b.quantity_milli || 0) * Number(d.quantity_milli || 1000) / 1000);
    await env.DB.prepare("INSERT INTO inventory_movements(id,company_id,warehouse_id,product_id,kind,quantity_milli,unit_cost_cents,reference,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.warehouse_id || null, b.component_id, "SALIDA", qty, b.unit_cost_cents, "Consumo producción", user.id, stamp, stamp).run(); }
  if (d.product_id) await env.DB.prepare("INSERT INTO inventory_movements(id,company_id,warehouse_id,product_id,kind,quantity_milli,reference,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(uuid(), companyId, d.warehouse_id || null, d.product_id, "ENTRADA", d.quantity_milli || 1000, "Producción terminada", user.id, stamp, stamp).run();
}
