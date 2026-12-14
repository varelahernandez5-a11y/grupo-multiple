// IVAN JARVIS móvil/PWA (Edgar, 2026-12-13): orbe, voz, chat, accesos.
// Guardas: relevo/dinero/producción solo Edgar; PIN propietario para memoria/engine.
export const JARVIS_MANIFEST = {
  name: "IVAN IA — Jarvis de Edgar", short_name: "IVAN Jarvis",
  start_url: "/jarvis", scope: "/", display: "standalone",
  background_color: "#020617", theme_color: "#020617",
  shortcuts:[{name:"Hablar con IVAN",url:"/jarvis?voz=1"},{name:"Resumen",url:"/jarvis?resumen=1"},{name:"ERP",url:"https://erp-multiple-staging.varelahernandez5.workers.dev"}], icons: [{ src: "/jarvis-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
};
export const JARVIS_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#020617"/><circle cx="256" cy="256" r="150" fill="none" stroke="#22d3ee" stroke-width="18"/><circle cx="256" cy="256" r="88" fill="#0ea5e9" opacity=".85"/><circle cx="256" cy="256" r="38" fill="#ecfeff"/></svg>`;
export const JARVIS_SW = `const C='ivan-jarvis-v1';self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['/jarvis','/manifest.webmanifest','/jarvis-icon.svg'])));self.skipWaiting()});self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.url.includes('/api/'))return;e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))})`;
export function paginaJarvis(){return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>IVAN Jarvis</title><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#020617"><style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui;background:#020617;color:#e2e8f0;min-height:100dvh;display:flex;flex-direction:column}
header{padding:16px;text-align:center}h1{margin:0;letter-spacing:.35em;font-size:20px;color:#67e8f9}#estado{color:#94a3b8;font-size:13px;margin-top:6px}
#orbe{width:190px;height:190px;margin:8px auto;border-radius:50%;border:3px solid #22d3ee;background:radial-gradient(circle,#ecfeff 0 12%,#0ea5e9 35%,#082f49 70%);box-shadow:0 0 55px #0891b2;animation:pulso 2.4s infinite;cursor:pointer}
#orbe.escuchando{box-shadow:0 0 80px #22c55e;border-color:#22c55e}#orbe.hablando{box-shadow:0 0 80px #a855f7;border-color:#a855f7}
@keyframes pulso{50%{transform:scale(1.05)}}
#chat{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}.msg{max-width:88%;padding:10px 12px;border-radius:16px;background:#0f172a}.yo{align-self:flex-end;background:#164e63}
.accesos{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px}.accesos a,.accesos button{background:#0f172a;color:#e2e8f0;border:1px solid #155e75;border-radius:12px;padding:10px 4px;text-align:center;text-decoration:none;font-size:13px}
form{display:flex;gap:8px;padding:10px;padding-bottom:max(10px,env(safe-area-inset-bottom))}input{flex:1;padding:13px;border-radius:999px;border:1px solid #155e75;background:#0f172a;color:#fff}button.enviar{background:#0891b2;color:#fff;border:0;border-radius:999px;padding:0 18px}
.guardas{font-size:11px;color:#64748b;text-align:center;padding:0 12px}</style></head><body>
<header><h1>IVAN JARVIS</h1><div id="estado">Toca el orbe y háblame, Edgar</div></header>
<div id="orbe" role="button" aria-label="Hablar con IVAN"></div>
<div class="guardas">Relevo · Dinero · Producción: solo Edgar decide</div>
<div id="chat"><div class="msg">Listo, Edgar. Soy IVAN, tu Jarvis. Toca el orbe o escríbeme.</div></div>
<nav class="accesos"><a href="https://erp-multiple-staging.varelahernandez5.workers.dev">ERP</a><a href="/panel">Panel</a><a href="/api/engine/health">Motor</a><button id="pin">PIN</button><a href="https://herreriadelpuerto.com/">Herrería</a><a href="https://tiendamundodelibros.com">Libros</a><a href="https://varela-technologies.pages.dev">Varela Tech</a><button id="instalar">Instalar</button><button id="resumen">Resumen</button><button id="notif">Avisos</button><button id="listo">Siempre listo</button><a href="/?voz=1">IVAN web</a></nav>
<form id="f"><input id="t" placeholder="Escríbele a IVAN…" autocomplete="off"><button class="enviar">Enviar</button></form>
<script>
const chat=document.getElementById('chat'),estado=document.getElementById('estado'),orbe=document.getElementById('orbe');
let conv=localStorage.getItem('ivan_conv')||null, pin=sessionStorage.getItem('ivan_pin')||'';
function add(txt,yo){const d=document.createElement('div');d.className='msg'+(yo?' yo':'');d.textContent=txt;chat.appendChild(d);chat.scrollTop=chat.scrollHeight;return d}
function hablar(txt){if(!('speechSynthesis'in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang='es-MX';orbe.className='hablando';u.onend=()=>{orbe.className='';estado.textContent='Toca el orbe y háblame, Edgar'};speechSynthesis.speak(u)}
async function enviar(txt){add(txt,true);estado.textContent='Pensando…';const h={'content-type':'application/json'};if(pin)h['x-owner-pin']=pin;
 try{const r=await fetch('/api/chat',{method:'POST',headers:h,body:JSON.stringify({conversation_id:conv,mensaje:txt})});const d=await r.json();
  if(d.conversation_id){conv=d.conversation_id;localStorage.setItem('ivan_conv',conv)}
  const resp=d.respuesta||'No pude responder ahora, Edgar.';add(resp);hablar(resp);
 }catch(e){add('Se cortó la conexión, Edgar.');estado.textContent='Sin conexión'}}
document.getElementById('f').onsubmit=e=>{e.preventDefault();const t=document.getElementById('t');if(t.value.trim()){enviar(t.value.trim());t.value=''}};
orbe.onclick=()=>{const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Rec){estado.textContent='Este navegador no escucha voz; escríbeme';return}
 const rec=new Rec();rec.lang='es-MX';orbe.className='escuchando';estado.textContent='Escuchando…';
 rec.onresult=e=>enviar(e.results[0][0].transcript);rec.onerror=()=>{orbe.className='';estado.textContent='No te escuché, Edgar'};rec.start()};
document.getElementById('pin').onclick=()=>{pin=prompt('PIN de propietario')||'';sessionStorage.setItem('ivan_pin',pin);estado.textContent=pin?'Modo propietario activo':'Modo libre'};
let promptInstalar;addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstalar=e});
document.getElementById('instalar').onclick=async()=>{if(promptInstalar){promptInstalar.prompt()}else estado.textContent='Menú del navegador → Agregar a pantalla principal'};

async function resumen(){try{const [e,h]=await Promise.all([fetch('/api/estado').then(r=>r.json()),fetch('/api/engine/health').then(r=>r.json())]);
 const txt='Resumen, Edgar. Motor '+(h.ok?'activo':'sin respuesta')+', '+h.roles+' agentes. Parada '+(e.parada?'activa':'inactiva')+'. Relevo, dinero y producción quedan en tus manos.';
 add(txt);hablar(txt)}catch(x){add('No pude traer el resumen, Edgar.')}}
document.getElementById('resumen').onclick=resumen;
document.getElementById('notif').onclick=async()=>{if(!('Notification'in window)){estado.textContent='Este teléfono no permite avisos web';return}
 const p=await Notification.requestPermission();estado.textContent=p==='granted'?'Avisos activados':'Avisos no activados';
 if(p==='granted')new Notification('IVAN Jarvis',{body:'Siempre presente, Edgar.',icon:'/jarvis-icon.svg'})};
let wake;document.getElementById('listo').onclick=async()=>{try{wake=await navigator.wakeLock.request('screen');estado.textContent='Pantalla despierta mientras IVAN esté abierto'}catch(e){estado.textContent='Android no permitió mantener pantalla despierta'}};
const q=new URLSearchParams(location.search);if(q.get('resumen'))resumen();if(q.get('voz'))setTimeout(()=>orbe.click(),600);
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
</script></body></html>`}
