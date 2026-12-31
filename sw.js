// Keeps the app, and every mountain you've opened, available without signal.
const V='qs-app-11',SHELL=['./','index.html','app.js','engine.js','mvt.js','camp.js','peaks.js','lib/three.min.js','lib/OrbitControls.js','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('qs-app-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const keep=(name,req,res)=>{if(res.ok){const c=res.clone();caches.open(name).then(x=>x.put(req,c)).catch(()=>{})}return res};
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const first=(name)=>e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>keep(name,r,x))));
  if(u.pathname.includes('/elevation-tiles-prod/'))return first('qs-tiles');
  if(u.hostname==='fonts.gstatic.com'||u.hostname==='fonts.googleapis.com')return first('qs-fonts');
  if(u.origin!==location.origin)return;
  if(/\/(terrain|lib|icons)\//.test(u.pathname))return first(V);
  e.respondWith(new Promise(ok=>{const old=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):undefined));let done=false;
    const t=setTimeout(()=>old().then(m=>{if(m&&!done){done=true;ok(m)}}),4000);
    fetch(r,{cache:'no-cache'}).then(x=>{clearTimeout(t);keep(V,r,x);if(!done){done=true;ok(x)}}).catch(()=>{clearTimeout(t);if(!done)old().then(m=>{done=true;ok(m||Response.error())})})}));
});
