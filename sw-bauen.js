// Nach jeder Änderung an der App ausführen: node sw-bauen.js
// Schreibt sw.js mit Dateiliste und Prüfsumme. Nur so bekommt das Handy die neue Fassung.
const fs=require('fs'),path=require('path'),pfad=x=>path.join(__dirname,x);
const dateien=['index.html','stil.css','daten.js','koerper.js','logik.js','app.js','manifest.webmanifest','symbol-180.png','symbol-512.png',...fs.readdirSync(pfad('bilder')).filter(x=>x.endsWith('.webp')).sort().map(x=>'bilder/'+x)];
function inhalt(){
  const h=require('crypto').createHash('sha256');
  for(const d of dateien)h.update(d).update(fs.readFileSync(pfad(d)));
  const schrift=fs.readFileSync(pfad('index.html'),'utf8').match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/)[1].replaceAll('&amp;','&');
  return`// Erzeugt von sw-bauen.js, nicht von Hand ändern
const FASSUNG='training-${h.digest('hex').slice(0,12)}',SCHRIFT='training-schrift';
const DATEIEN=${JSON.stringify(dateien)};
// Die Schrift kommt von Google. Klappt das nicht, startet die App trotzdem, nur mit der Schrift des Handys.
async function schriftHolen(){
  const c=await caches.open(SCHRIFT),css='${schrift}',signal=AbortSignal.timeout(8000),a=await fetch(css,{signal});if(!a.ok)return;
  const text=await a.clone().text();
  await c.addAll([...text.matchAll(/url\\((https:[^)]+)\\)/g)].map(m=>new Request(m[1],{signal})));await c.put(css,a);
}
// Erst wenn alle Dateien da sind, gilt die neue Fassung. Klappt das Laden nicht, bleibt die alte.
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all([caches.open(FASSUNG).then(c=>c.addAll(DATEIEN.map(d=>new Request(d,{cache:'reload'})))),schriftHolen().catch(()=>{})]))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(n=>n.startsWith('training-')&&n!==FASSUNG&&n!==SCHRIFT).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com')
    return e.respondWith(caches.open(SCHRIFT).then(async c=>await c.match(r,{ignoreVary:true})||fetch(r).then(a=>{if(a.ok||a.type==='opaque')c.put(r,a.clone());return a})));
  if(!r.url.startsWith(self.registration.scope))return; // YouTube und alles andere läuft normal
  e.respondWith(caches.open(FASSUNG).then(async c=>await c.match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true})||fetch(r)));
});
`}
if(require.main===module){fs.writeFileSync(pfad('sw.js'),inhalt());console.log('sw.js geschrieben')}
module.exports={inhalt};
