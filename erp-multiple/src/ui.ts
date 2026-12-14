export const html = `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0b1220"><title>ERP MÚLTIPLE</title>
<style>
:root{font-family:Inter,system-ui,Arial;color:#172033;background:#eef1f6}*{box-sizing:border-box}body{margin:0}
header{background:#0b1220;color:#fff;padding:14px 20px;display:flex;gap:14px;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:5}
h1{font-size:19px;margin:0;letter-spacing:.04em}h2{font-size:18px;margin:0 0 12px}.muted{color:#667085;font-size:13px}header .muted{color:#b8c2d4}
.layout{display:grid;grid-template-columns:230px 1fr;min-height:calc(100vh - 54px)}nav{background:#111c30;color:#dbe4f3;padding:14px;overflow:auto}
nav button{display:block;width:100%;text-align:left;background:transparent;color:inherit;border:0;padding:9px 10px;border-radius:8px;cursor:pointer;font:inherit}
nav button:hover,nav button.on{background:#243656;color:#fff}main{padding:20px;max-width:1280px;width:100%;margin:auto}
.card{background:#fff;border:1px solid #dfe5ee;border-radius:14px;padding:18px;box-shadow:0 3px 12px #10203010;margin-bottom:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}.kpi{font-size:26px;font-weight:750;margin-top:6px}
input,select,button,textarea{font:inherit;padding:10px;border-radius:9px;border:1px solid #ccd3df;margin:4px 0;width:100%}
button.act{background:#173a6b;color:#fff;border:0;cursor:pointer;font-weight:650;width:auto;padding:10px 16px}button.sec{background:#e9edf4;color:#172033;border:0;cursor:pointer;width:auto;padding:9px 13px}
.form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.form label{font-size:13px;color:#475467}
table{width:100%;border-collapse:collapse;font-size:13.5px}th,td{text-align:left;padding:8px;border-bottom:1px solid #edf0f4;vertical-align:top;word-break:break-word}
.scroll{overflow:auto}.hidden{display:none!important}#notice{margin:10px 0;color:#176b45;font-weight:600}.err{color:#b42318!important}
.pill{display:inline-block;padding:3px 9px;border-radius:20px;background:#e8f3ee;color:#176b45;font-size:12px;font-weight:650}
@media(max-width:760px){.layout{grid-template-columns:1fr}nav{display:flex;overflow-x:auto;padding:8px}nav button{white-space:nowrap;width:auto}main{padding:12px}}
</style></head><body>
<header><h1>ERP MÚLTIPLE</h1><span id="who" class="muted"></span></header>
<section id="login" class="card" style="max-width:430px;margin:9vh auto">
<h2>Acceso al sistema</h2><p class="muted">Grupo Múltiple · MXN · America/Hermosillo</p>
<input id="email" type="email" placeholder="Correo electrónico" autocomplete="username">
<input id="password" type="password" placeholder="Contraseña" autocomplete="current-password">
<button class="act" style="width:100%" onclick="login()">Entrar</button><div id="loginMsg" class="muted"></div></section>
<div id="app" class="layout hidden"><nav id="nav"></nav><main>
<div class="card"><div class="form"><label>Empresa activa<select id="companySel" onchange="switchCompany()"></select></label>
<label>Buscar en módulo actual<input id="q" placeholder="Escribe y pulsa Enter" onkeydown="if(event.key==='Enter')load()"></label></div>
<div id="notice"></div></div>
<section id="view"></section></main></div>
<script>
const $=id=>document.getElementById(id);let META=null,current='dashboard',companyId=localStorage.getItem('erp_company')||'';
async function api(path,opts={}){const r=await fetch('/api/v1'+path,{...opts,headers:{'Content-Type':'application/json','X-ERP-Request':'1',...(companyId?{'X-Company-Id':companyId}:{})}});const j=await r.json().catch(()=>({error:'Respuesta inválida'}));if(!r.ok)throw new Error(j.error||'Error');return j}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(c){return new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format((c||0)/100)}
function msg(t,err){$('notice').textContent=t;$('notice').className=err?'err':''}
async function login(){try{await api('/auth/login',{method:'POST',body:JSON.stringify({email:$('email').value,password:$('password').value})});await boot()}catch(e){$('loginMsg').textContent=e.message}}
async function logout(){await api('/auth/logout',{method:'POST'});location.reload()}
async function boot(){try{const me=await api('/auth/me');META=await api('/meta');$('login').classList.add('hidden');$('app').classList.remove('hidden');
$('who').textContent=me.user.full_name+' · '+me.user.role;
$('companySel').innerHTML=me.companies.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
if(!companyId||!me.companies.some(c=>c.id===companyId))companyId=me.company.id;$('companySel').value=companyId;
buildNav();await show('dashboard')}catch(e){$('login').classList.remove('hidden')}}
function switchCompany(){companyId=$('companySel').value;localStorage.setItem('erp_company',companyId);show(current)}
function buildNav(){let h='<button data-k="dashboard" onclick="show(\\'dashboard\\')">📊 Tablero</button><button data-k="quotes" onclick="show(\\'quotes\\')">🧾 Cotizaciones</button>';
for(const[k,v]of Object.entries(META.resources))h+='<button data-k="'+k+'" onclick="show(\\''+k+'\\')">'+esc(v.label)+'</button>';
h+='<button data-k="stock" onclick="show(\\'stock\\')">📦 Existencias</button><button data-k="reports" onclick="show(\\'reports\\')">📈 Reportes</button><button data-k="users" onclick="show(\\'users\\')">👥 Usuarios</button><button data-k="audit" onclick="show(\\'audit\\')">🛡 Auditoría</button><button onclick="logout()">Salir</button>';$('nav').innerHTML=h}
async function show(k){current=k;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));msg('');
try{if(k==='dashboard')return dashboard();if(k==='quotes')return quotesView();if(k==='stock')return stockView();if(k==='reports')return reportsView();if(k==='users')return usersView();if(k==='audit')return auditView();return resourceView(k)}catch(e){msg(e.message,1)}}
async function dashboard(){const d=await api('/dashboard/summary');const cards=[['Clientes',d.customers],['Oportunidades abiertas',d.opportunities],['Cotizaciones',d.quotes],['Pedidos',d.sales_orders],['Órdenes de trabajo activas',d.work_orders],['Proyectos activos',d.projects],['Por cobrar',money(d.receivable_cents)],['Por pagar',money(d.payable_cents)],['Ingresos del mes',money(d.income_cents)],['Egresos del mes',money(d.expense_cents)],['Flujo del mes',money(d.income_cents-d.expense_cents)],['Aprobaciones pendientes',d.approvals]];
$('view').innerHTML='<div class="grid">'+cards.map(c=>'<div class="card"><div class="muted">'+c[0]+'</div><div class="kpi">'+c[1]+'</div></div>').join('')+'</div><div class="card"><h2>Operación del grupo</h2><p class="muted">Datos en vivo de la empresa activa. Cambia de empresa arriba para ver cada negocio; el tablero consolidado está en Reportes.</p></div>'}
function fieldHtml(f){if(f.t==='select')return '<label>'+f.l+'<select id="f_'+f.n+'">'+f.o.map(o=>'<option>'+o+'</option>').join('')+'</select></label>';
return '<label>'+f.l+'<input id="f_'+f.n+'" type="'+(f.t||'text')+'" '+(f.t==='number'?'step="any"':'')+'></label>'}
async function resourceView(k){const r=META.resources[k];
$('view').innerHTML='<div class="card"><h2>Nuevo: '+esc(r.label)+'</h2><div class="form">'+r.fields.map(fieldHtml).join('')+'</div><button class="act" onclick="createRes(\\''+k+'\\')">Guardar</button> <button class="sec" onclick="exportCsv(\\''+k+'\\')">Exportar CSV</button></div><div class="card scroll"><h2>'+esc(r.label)+'</h2><div id="list">Cargando…</div></div>';await load()}
async function load(){if(!META.resources[current])return;const d=await api('/'+current+'?q='+encodeURIComponent($('q').value||''));renderTable(d.items)}
function renderTable(items){if(!items.length){$('list').innerHTML='<p class="muted">Sin registros todavía.</p>';return}
const cols=Object.keys(items[0]).filter(c=>!['company_id','password_hash','password_salt'].includes(c)).slice(0,9);
$('list').innerHTML='<table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'<th></th></tr></thead><tbody>'+
items.map(x=>'<tr>'+cols.map(c=>'<td>'+esc(c.endsWith('_cents')?money(x[c]):c.endsWith('_milli')?(x[c]/1000):x[c])+'</td>').join('')+'<td><button class="sec" onclick="delRes(\\''+x.id+'\\')">Borrar</button></td></tr>').join('')+'</tbody></table>'}
async function createRes(k){const r=META.resources[k],b={};for(const f of r.fields)b[f.n]=$('f_'+f.n).value;
try{await api('/'+k,{method:'POST',body:JSON.stringify(b)});msg('Guardado correctamente');await load()}catch(e){msg(e.message,1)}}
async function delRes(id){if(!confirm('¿Borrar este registro?'))return;try{await api('/'+current+'/'+id,{method:'DELETE'});msg('Borrado');await load()}catch(e){msg(e.message,1)}}
async function exportCsv(k){const r=await fetch('/api/v1/'+k+'/export.csv',{headers:{'X-ERP-Request':'1','X-Company-Id':companyId}});const t=await r.text();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download=k+'.csv';a.click()}
async function quotesView(){const cs=await api('/customers');
$('view').innerHTML='<div class="card"><h2>Nueva cotización</h2><div class="form"><label>Cliente<select id="qc">'+cs.items.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('')+'</select></label><label>Descripción<input id="qd"></label><label>Cantidad<input id="qq" type="number" step="any" value="1"></label><label>Precio unitario $<input id="qp" type="number" step="any"></label><label>IVA %<input id="qt" type="number" step="any" value="16"></label><label>Vigencia<input id="qv" type="date"></label></div><button class="act" onclick="createQuote()">Crear cotización</button></div><div class="card scroll"><h2>Cotizaciones</h2><div id="list"></div></div>';await loadQuotes()}
async function loadQuotes(){const d=await api('/quotes');$('list').innerHTML=d.items.length?'<table><tr><th>Folio</th><th>Versión</th><th>Estado</th><th>Total</th><th>Fecha</th><th>Acciones</th></tr>'+d.items.map(x=>'<tr><td>'+esc(x.folio)+'</td><td>v'+x.version+'</td><td><span class="pill">'+esc(x.status)+'</span></td><td>'+money(x.total_cents)+'</td><td>'+esc((x.created_at||'').slice(0,10))+'</td><td><button class="sec" onclick="quoteAction(\\''+x.id+'\\',\\'version\\')">Nueva versión</button> <button class="sec" onclick="quoteAction(\\''+x.id+'\\',\\'convert\\')">Convertir a pedido</button> <button class="sec" onclick="quoteAction(\\''+x.id+'\\',\\'approve\\')">Aprobar</button></td></tr>').join('')+'</table>':'<p class="muted">Sin cotizaciones.</p>'}
async function createQuote(){try{const d=await api('/quotes',{method:'POST',body:JSON.stringify({customer_id:$('qc').value,description:$('qd').value,quantity:$('qq').value,unit_price:$('qp').value,tax_rate:$('qt').value,valid_until:$('qv').value})});msg('Cotización '+d.folio+' creada: '+money(d.total_cents));await loadQuotes()}catch(e){msg(e.message,1)}}
async function quoteAction(id,a){try{const d=await api('/quotes/'+id+'/'+a,{method:'POST',body:'{}'});msg(JSON.stringify(d));await loadQuotes()}catch(e){msg(e.message,1)}}
async function stockView(){const d=await api('/inventory/stock');$('view').innerHTML='<div class="card scroll"><h2>Existencias por almacén</h2>'+(d.items.length?'<table><tr><th>Producto</th><th>Almacén</th><th>Existencia</th><th>Reservado</th><th>Disponible</th></tr>'+d.items.map(x=>'<tr><td>'+esc(x.product_name||x.product_id)+'</td><td>'+esc(x.warehouse_name||x.warehouse_id||'—')+'</td><td>'+(x.stock_milli/1000)+'</td><td>'+(x.reserved_milli/1000)+'</td><td>'+((x.stock_milli-x.reserved_milli)/1000)+'</td></tr>').join('')+'</table>':'<p class="muted">Sin movimientos de inventario.</p>')+'</div>'}
async function reportsView(){const d=await api('/reports/summary');
$('view').innerHTML='<div class="card"><h2>Reporte consolidado del grupo</h2><div class="grid">'+[['Empresas',d.companies],['Clientes (grupo)',d.customers],['Por cobrar',money(d.receivable_cents)],['Por pagar',money(d.payable_cents)],['Ingresos',money(d.income_cents)],['Egresos',money(d.expense_cents)],['Flujo',money(d.income_cents-d.expense_cents)],['Ventas pedidos',money(d.sales_cents)]].map(c=>'<div><div class="muted">'+c[0]+'</div><div class="kpi">'+c[1]+'</div></div>').join('')+'</div></div><div class="card scroll"><h2>Por empresa</h2><table><tr><th>Empresa</th><th>Clientes</th><th>Cotizaciones</th><th>Por cobrar</th><th>Por pagar</th></tr>'+d.by_company.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+x.customers+'</td><td>'+x.quotes+'</td><td>'+money(x.receivable_cents)+'</td><td>'+money(x.payable_cents)+'</td></tr>').join('')+'</table><p class="muted">Exporta CSV desde cada módulo.</p></div>'}
async function usersView(){const d=await api('/users');
$('view').innerHTML='<div class="card"><h2>Nuevo usuario</h2><div class="form"><label>Nombre<input id="un"></label><label>Correo<input id="ue" type="email"></label><label>Contraseña (14+)<input id="up" type="password"></label><label>Rol<select id="ur"><option>OPERATOR</option><option>COMPANY_ADMIN</option><option>VIEWER</option><option>SUPER_ADMIN</option></select></label></div><button class="act" onclick="createUser()">Crear usuario</button><p class="muted">El usuario queda asignado a la empresa activa (SUPER_ADMIN ve todo el grupo).</p></div><div class="card scroll"><h2>Usuarios</h2><table><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Activo</th></tr>'+d.items.map(x=>'<tr><td>'+esc(x.full_name)+'</td><td>'+esc(x.email)+'</td><td>'+esc(x.role)+'</td><td>'+x.active+'</td></tr>').join('')+'</table></div>'}
async function createUser(){try{await api('/users',{method:'POST',body:JSON.stringify({full_name:$('un').value,email:$('ue').value,password:$('up').value,role:$('ur').value})});msg('Usuario creado');usersView()}catch(e){msg(e.message,1)}}
async function auditView(){const d=await api('/audit');$('view').innerHTML='<div class="card scroll"><h2>Auditoría</h2><table><tr><th>Fecha</th><th>Acción</th><th>Entidad</th><th>ID</th></tr>'+d.items.map(x=>'<tr><td>'+esc(x.created_at)+'</td><td>'+esc(x.action)+'</td><td>'+esc(x.entity_type)+'</td><td>'+esc(x.entity_id||'')+'</td></tr>').join('')+'</table></div>'}
boot();
</script></body></html>`;
