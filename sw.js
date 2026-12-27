// Erzeugt von sw-bauen.js, nicht von Hand ändern
const FASSUNG='training-0945b67ce61c',SCHRIFT='training-schrift';
const DATEIEN=["index.html","stil.css","daten.js","koerper.js","logik.js","app.js","manifest.webmanifest","symbol-180.png","symbol-512.png","bilder/bench-dips-peak.webp","bilder/bench-dips-start.webp","bilder/bicep-curl-peak.webp","bilder/bicep-curl-start.webp","bilder/bird-dog-peak.webp","bilder/bird-dog-start.webp","bilder/bodyweight-calf-raise-peak.webp","bilder/bodyweight-calf-raise-start.webp","bilder/bodyweight-reverse-lunge-peak.webp","bilder/bodyweight-reverse-lunge-start.webp","bilder/bodyweight-squat-peak.webp","bilder/bodyweight-squat-start.webp","bilder/db-bench-press-peak.webp","bilder/db-bench-press-start.webp","bilder/dead-bug-peak.webp","bilder/dead-bug-start.webp","bilder/dumbbell-romanian-deadlift-peak.webp","bilder/dumbbell-romanian-deadlift-start.webp","bilder/dumbbell-shoulder-press-peak.webp","bilder/dumbbell-shoulder-press-start.webp","bilder/glute-bridge-peak.webp","bilder/glute-bridge-start.webp","bilder/goblet-squat-peak.webp","bilder/goblet-squat-start.webp","bilder/kettlebell-deadlift-peak.webp","bilder/kettlebell-deadlift-start.webp","bilder/kettlebell-swing-peak.webp","bilder/kettlebell-swing-start.webp","bilder/one-arm-kettlebell-floor-press-peak.webp","bilder/one-arm-kettlebell-floor-press-start.webp","bilder/one-arm-kettlebell-row-peak.webp","bilder/one-arm-kettlebell-row-start.webp","bilder/one-arm-kettlebell-shoulder-press-peak.webp","bilder/one-arm-kettlebell-shoulder-press-start.webp","bilder/plank-main.webp","bilder/push-up-peak.webp","bilder/push-up-start.webp","bilder/reverse-lunge-peak.webp","bilder/reverse-lunge-start.webp","bilder/seated-dumbbell-tricep-extension-peak.webp","bilder/seated-dumbbell-tricep-extension-start.webp","bilder/side-plank-main.webp","bilder/single-arm-db-row-peak.webp","bilder/single-arm-db-row-start.webp","bilder/single-leg-glute-bridge-peak.webp","bilder/single-leg-glute-bridge-start.webp","bilder/step-ups-peak.webp","bilder/step-ups-start.webp","bilder/suitcase-carry-main.webp"];
// Die Schrift kommt von Google. Klappt das nicht, startet die App trotzdem, nur mit der Schrift des Handys.
async function schriftHolen(){
  const c=await caches.open(SCHRIFT),css='https://fonts.googleapis.com/css2?family=Figtree:wght@400..800&display=swap',signal=AbortSignal.timeout(8000),a=await fetch(css,{signal});if(!a.ok)return;
  const text=await a.clone().text();
  await c.addAll([...text.matchAll(/url\((https:[^)]+)\)/g)].map(m=>new Request(m[1],{signal})));await c.put(css,a);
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
