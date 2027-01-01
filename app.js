const root=document.getElementById('app'),IDS=UEB.map(e=>e.id),E=Object.fromEntries(UEB.map(e=>[e.id,e]));
const MUS=['Beine','Po','Brust','Rücken','Schultern','Bizeps','Trizeps','Rumpf'],GN={ohne:'Ohne Geräte',Kettlebell:'Kettlebell',Kurzhanteln:'Kurzhanteln'};
const KGS={Kettlebell:[4,6,8,10,12,14,16,18,20,24,28,32],Kurzhanteln:[1,2,3,4,5,6,7.5,8,10,12.5,15,17.5,20,22.5,25]};
const VORLAUF=8;
const TAGE=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];

/* Speicher: alles bleibt auf diesem Gerät */
let D=LEER(),meldung='';
try{
  const roh=localStorage.getItem('training');
  if(roh){
    let o=null;try{o=JSON.parse(roh)}catch{}
    o=pruefen(o,IDS);
    if(o)D=o;else{localStorage.setItem('training-defekt',roh);meldung='Die gespeicherten Daten sind beschädigt. Hast du eine Sicherung? Dann tippe im Verlauf auf „Wiederherstellen“.'}
  }
}catch{meldung='Dieser Browser speichert nichts. Dein Verlauf geht beim Schließen verloren.'}
function sichere(){try{localStorage.setItem('training',JSON.stringify(D))}catch{meldung='Speichern hat nicht geklappt. Sichere deinen Verlauf als Datei.'}}

/* Nur für die Anzeige */
const S={v:D.lauf?'training':'start',mus:new Set(),sel:new Set(),r:null,halt:0,vid:false,tip:false,wach:true,erg:null,danach:'',dk:'nach',dm:10,dl:null};
if(!D.lauf&&location.hash==='#verlauf')S.v='verlauf';

const P={koerper:'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M5 10h14M12 10v5M12 15l-3 6M12 15l3 6',verlauf:'M12 7v5l3 2M12 3a9 9 0 1 0 9 9M21 4v5h-5',play:'M8 5v14l11-7z',ok:'M5 12.5 10 17.5 19 7',zu:'M6 6l12 12M18 6 6 18',plus:'M12 5v14M5 12h14',minus:'M5 12h14',fortschritt:'M4 18l6-6 4 4 6-9M15 7h5v5',pfeil:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',schloss:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const b=(a,t,c='',x='')=>`<button type="button" data-a="${a}" class="${c}" ${x}>${t}</button>`;
const fig=(e,c='')=>`<div class="fig ${c}">${e.b.map((s,k)=>`<img class="p${k}" src="${s}" alt="${k?'':e.n}" width="512" height="512">`).join('')}</div>`;
const koerper=(an,tipp)=>`<div class="koerper" aria-hidden="true">${['vorne','hinten'].map(s=>`<figure><figcaption>${s==='vorne'?'Vorne':'Hinten'}</figcaption><svg viewBox="46 14 269 516"><image href="bilder/koerper-${s}.webp" width="361.156" height="541.867"/>${Object.entries(T[s]).map(([m,p])=>`<g class="mus ${an.has(m)?'an':''}" ${tipp?`data-a="mus:${m}"`:''}>${p}</g>`).join('')}</svg></figure>`).join('')}</div>`;
const video=e=>`<div class="vid">${navigator.onLine?`<iframe src="https://www.youtube-nocookie.com/embed/${e.yt}?rel=0&playsinline=1" title="Video: ${e.n}" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:'<p>Kein Internet. Das Video geht gerade nicht, Figur und Anleitung schon.</p>'}</div><p class="quelle"><a href="https://www.youtube.com/watch?v=${e.yt}" target="_blank" rel="noopener">Video läuft nicht? In YouTube öffnen</a></p>`;
const kgT=x=>String(x).replace('.',',')+' kg';
const einh=e=>(e.sek?'Sekunden':'Wiederholungen')+(e.seite?' je Seite':'');
const kurz=(e,n)=>`${n}${e.sek?' Sek.':''}${e.seite?' je Seite':''}`;
const chips=(arr,an,art,n=x=>x)=>arr.map(x=>b(`${art}:${x}`,n(x),'chip',`aria-pressed="${an(x)}"`)).join('');
const hinweis=t=>t?`<p class="hinweis">${t}</p>`:'';
const und=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' und '+l[l.length-1];
const uhrT=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* Fragen an den Verlauf */
const muskelnVon=l=>new Set(l.u.map(u=>E[u.id].m));
const zuletzt=m=>D.log.reduce((t,l)=>muskelnVon(l).has(m)?Math.max(t,l.t):t,0);
const vorTagen=t=>tagNr(Date.now())-tagNr(t);
const wann=t=>{if(!t)return'noch nie';const d=vorTagen(t);return d<=0?'heute':d===1?'gestern':`vor ${d} Tagen`};
const hatGew=()=>D.gew.Kettlebell.length+D.gew.Kurzhanteln.length>0;
// Reihenfolge: Geräte mit eingetragenem Gewicht, ohne Geräte, übrige Geräte
const rang=e=>!mitGewicht(e)?1:D.gew[e.g].length?0:2;
const gibt=m=>UEB.filter(e=>e.m===m&&D.ger.includes(e.g)).sort((a,b)=>rang(a)-rang(b)||b.top-a.top);
const gesperrt=e=>e.id==='kettlebell-swing'&&!D.swing;
const wieOft=e=>D.log.filter(l=>l.u.some(u=>u.id===e.id)).length;
const neuFuerMich=e=>!wieOft(e);
const st=(e,kg)=>D.st[schluessel(e,kg)];
const startKg=e=>{if(!mitGewicht(e))return null;const g=[...D.gew[e.g]].sort((a,b)=>a-b),k=D.kg[e.id];return k&&g.includes(k)?k:g[0]??null};
const minuten=l=>Math.round(5+l.reduce((n,e)=>n+e.s*((e.seite?80:45)+(mitGewicht(e)?90:60)),0)/60);
const gewaehlt=()=>MUS.flatMap(m=>S.mus.has(m)?gibt(m):[]).filter(e=>S.sel.has(e.id));
function vorwahl(){ // je Muskel ist die am seltensten gemachte Übung schon angehakt (Gerät zuerst, bei Gleichstand die beste), aber nur eine, für die alles da ist
  S.sel.forEach(i=>{const e=E[i];if(!S.mus.has(e.m)||!D.ger.includes(e.g)||gesperrt(e))S.sel.delete(i)});
  S.mus.forEach(m=>{const l=gibt(m).filter(e=>!gesperrt(e));if(l.length&&rang(l[0])<2&&!l.some(e=>S.sel.has(e.id)))S.sel.add(l.filter(e=>rang(e)===rang(l[0])).reduce((a,e)=>wieOft(e)<wieOft(a)?e:a).id)});
}

const wochenziel=()=>{const n=radWoche(D.log,Date.now());return`<span class="ziel"><span class="punkte" aria-hidden="true">${Array.from({length:RADZIEL},(_,i)=>`<i class="${i<n?'an':''}"></i>`).join('')}</span>${n>=RADZIEL?'Wochenziel geschafft':`${n} von ${RADZIEL} Rad-Tagen diese Woche`}</span>`};

/* Bildschirme */
const nav=()=>`<nav class="nav" aria-label="Bereiche">${[['start','koerper','Training'],['fortschritt','fortschritt','Fortschritt'],['verlauf','verlauf','Verlauf']].map(([v,i,t])=>b('v:'+v,ic(i)+`<span>${t}</span>`,'',S.v===v?'aria-current="page"':'')).join('')}</nav>`;
const zurueck=(t,ziel='start')=>`<header class="tkopf">${b('v:'+ziel,ic('back'),'rund','aria-label="Zurück"')}<h1>${t}</h1></header>`;
const zeile=(e,wahl)=>{
  const z=`${e.s} × ${kurz(e,ziel(e,st(e,startKg(e))))}`;
  const unten=gesperrt(e)?swingText():`${z}, ${GN[e.g]}`;
  const oft=wahl&&D.log.length?`<small>${neuFuerMich(e)?'Noch nie':wieOft(e)+' Mal'} gemacht</small>`:''; // vor dem ersten Training stünde sonst überall dasselbe
  const inhalt=`${fig(e,'klein')}<span class="tx"><b>${e.n}${e.top?'<em class="top">Top</em>':''}</b><small>${unten}</small>${oft}</span>`;
  if(!wahl)return`<div class="zeile">${inhalt}</div>`;
  if(gesperrt(e))return swingStand(D.log).frei?b('swing',inhalt+ic('schloss'),'zeile'):`<div class="zeile zu">${inhalt}${ic('schloss')}</div>`;
  return b('sel:'+e.id,`${inhalt}<span class="haken">${S.sel.has(e.id)?ic('ok'):''}</span>`,'zeile',`aria-pressed="${S.sel.has(e.id)}"`);
};
const swingText=()=>{const s=swingStand(D.log);return s.frei?'Antippen zum Freischalten':`Gesperrt. Zuerst Kreuzheben mit der Kettlebell: ${Math.min(6,s.mal)} von 6 Mal, in ${Math.min(4,s.wochen)} von 4 Wochen`};
const gesternText=ms=>{const l=[...ms].filter(m=>{const t=zuletzt(m);return t&&vorTagen(t)<=1});return l.length?`${und(l)} hast du ${l.some(m=>vorTagen(zuletzt(m))===1)?'gestern':'heute'} schon trainiert. Ein Tag Pause tut gut.`:''};
const planUeb=art=>PLAN[art].map(l=>l.map(i=>E[i]).find(e=>!mitGewicht(e)||D.gew[e.g].length)).filter(Boolean);
// Solange kein Gewicht eingetragen ist, gehen die Pläne nur ohne Geräte
const gewFrage=v=>hatGew()?'':`<p class="lead abst">Hast du Kurzhanteln oder eine Kettlebell? Trag sie ein, dann trainierst du fast nur noch mit Gewicht.</p>${b('eintragen:'+v,'Gewichte eintragen','neben')}`;
const titelVon=art=>{const p=planVon(art);return!p?'Training':p===PLAENE.ganz?p.n:`${p.n}, Tag ${art.slice(-1)}`};
const morgenTag=n=>TAGE[(new Date().getDay()+n)%7];
const planKarte=(v,extra='')=>{const p=planStand(D.log,Date.now(),PLAENE[v].tage);return b('v:'+v,`<span class="tx"><b>${titelVon(p.tag)}</b><small>${p.warten?`Pause bis ${morgenTag(p.warten)}`:'Fertiger Plan, geht auch ohne Geräte'}</small>${extra}</span>${ic('pfeil')}`,'radk')};
function planSeite(v){
  const p=planStand(D.log,Date.now(),PLAENE[v].tage),l=planUeb(p.tag);
  return`<main>${zurueck(titelVon(p.tag))}${p.warten?hinweis(`Zwischen zwei Tagen dieses Plans liegen zwei Tage Pause. Am ${morgenTag(p.warten)} geht es weiter.`):hinweis(gesternText(new Set(l.map(e=>e.m))))}${hinweis(fahrtText)}<div class="karte abst">${l.map(e=>zeile(e)).join('')}</div>${gewFrage(v)}</main>
  <div class="unten">${b('los:'+p.tag,`${p.warten?'Trotzdem starten':'Starten'}, ca. ${minuten(l)} Min.`,'haupt')}</div>`;
}
// Vorschlag für den zweiten Muskel: nicht heute oder gestern trainiert, und es gibt eine Übung mit den gewählten Geräten
const dazu=()=>{if(S.mus.size!==1)return'';const m=empfehlung([...S.mus][0],x=>gibt(x).length&&!(zuletzt(x)&&vorTagen(zuletzt(x))<=1));return m?b('mus:'+m,`${ic('plus')}<span>Passt gut dazu: <b>${m}</b></span>`,'neben breit dazu'):''};
// Tagesplan: was heute dran ist und was danach kommt
const plan=()=>{const w=vorschau(D.log,Date.now(),muskelnVon,planUeb),h=w.find(x=>x.art)||{n:0,art:'GA'};return{w,...h,dann:w.find(x=>x.art&&x.n>h.n),fertig:D.log.some(l=>l.u.length>1&&vorTagen(l.t)===0)}};
const tagName=n=>n===0?'Heute':n===1?'Morgen':morgenTag(n);
const musText=ms=>und([...new Set(ms)].map(m=>m==='Rumpf'?'Bauch':m)),planMus=art=>musText(planUeb(art).map(e=>e.m));
function heute(){
  const p=plan(),l=planUeb(p.art),t=(k,g,u)=>b('v:ganz',`<span class="tx"><small>${k}</small><b>${g}</b><small>${u}</small></span>${ic('pfeil')}`,'hk');
  return`<section class="heute">${p.n?t(p.fertig?'Für heute fertig':'Heute ist Pause',`${tagName(p.n)}: ${planMus(p.art)}`,'Dehnen geht auch heute')+b('v:dehnen','Dehnen und Nadelmatte','neben breit'):
    t('Heute dran',planMus(p.art),`${l.length} Übungen, ca. ${minuten(l)} Min.${p.dann?`<br>${tagName(p.dann.n)}: ${planMus(p.dann.art)}`:''}`)+b('los:'+p.art,'Starten','haupt')}</section>${hatGew()?'':b('eintragen:start','Gewichte eintragen, dann trainierst du mit Gerät','neben breit')}`;
}
const dehnSchritte=k=>ABLAUF[k].l.flatMap(i=>DEHN[i].seite?[{i,s:'Linke Seite'},{i,s:'Rechte Seite'}]:[{i,s:''}]);
const dehnMin=k=>Math.round(dehnSchritte(k).reduce((n,x)=>n+DEHN[x.i].t+VORLAUF,0)/60);
const dehnFig=(e,c='')=>`<div class="fig ${c}"><img src="bilder/${e.b}.webp" alt="${e.n}" width="512" height="512"></div>`;
const fahrtText='Morgen eine harte Radfahrt? Dann lass Beine und Po heute aus.';

const R={
start(){
  return`<main><h1>Dein Training</h1>${hinweis(meldung)}${heute()}<h2>Oder selbst aussuchen</h2><p class="lead">Du kannst auch mehrere Muskeln kombinieren.</p><div class="zwei"><section class="links">${koerper(S.mus,true)}</section><section>
  <div class="muskeln">${MUS.map(m=>b('mus:'+m,`<b>${m}</b><small>${wann(zuletzt(m))}</small>`,'muskel',`aria-pressed="${S.mus.has(m)}"`)).join('')}</div>
  ${planKarte('rad',wochenziel())}${planKarte('po')}${b('v:dehnen',`<span class="tx"><b>Dehnen und Nadelmatte</b><small>Auch für den unteren Rücken</small></span>${ic('pfeil')}`,'radk')}</section></div></main>
  ${S.mus.size?`<div class="unten">${dazu()}${b('v:liste',`Weiter mit ${S.mus.size>2?S.mus.size+' Muskeln':und([...S.mus])}`,'haupt')}</div>`:''}${nav()}`},
liste(){
  vorwahl();
  const n=gewaehlt(),ms=MUS.filter(m=>S.mus.has(m));
  return`<main>${zurueck(ms.length>2?`${ms.length} Muskeln`:und(ms))}<div class="chips" role="group" aria-label="Womit?">${chips(GER,g=>D.ger.includes(g),'ger',g=>GN[g])}</div>
  ${hinweis(gesternText(S.mus))}${S.mus.has('Beine')||S.mus.has('Po')?hinweis(fahrtText):''}${gewFrage('liste')}
  ${ms.map(m=>{const l=gibt(m);return`<h2>${m}</h2>`+(l.length?`<div class="karte">${l.map(e=>zeile(e,true)).join('')}</div>`:hinweis(`Für ${m} gibt es damit keine Übung. Es geht mit: ${[...new Set(UEB.filter(e=>e.m===m).map(e=>GN[e.g]))].join(' oder ')}.`))}).join('')}</main>
  <div class="unten">${b('los:frei',n.length?`${n.length} ${n.length===1?'Übung':'Übungen'} starten, ca. ${minuten(n)} Min.`:'Hake eine Übung an','haupt',n.length?'':'disabled')}</div>`},
ganz(){
  const p=plan(),l=planUeb(p.art);
  return`<main>${zurueck(p.n?`${tagName(p.n)}: ${planMus(p.art)}`:planMus(p.art))}${p.n?hinweis(p.fertig?'Für heute hast du schon trainiert. Deine Muskeln brauchen jetzt Pause.':'Heute ist Pause. In der Pause werden deine Muskeln stärker.'):''}${p.art==='GA'&&!p.n?hinweis(fahrtText):''}<div class="karte abst">${l.map(e=>zeile(e)).join('')}</div>
  ${gewFrage('ganz')}
  <h2>So geht es weiter</h2><p class="lead">Du musst nicht jeden Tag trainieren. Lässt du einen Tag aus, wartet der Plan auf dich.</p><ul class="verl">${p.w.map(x=>`<li><b class="wtag">${tagName(x.n)}</b><span>${x.art?planMus(x.art):!x.n&&p.fertig?'Schon trainiert':'Pause'}</span></li>`).join('')}</ul></main>
  <div class="unten">${b('los:'+p.art,`${p.n?'Trotzdem starten':'Starten'}, ca. ${minuten(l)} Min.`,'haupt')}</div>`},
rad:()=>planSeite('rad'),po:()=>planSeite('po'),
dehnen(){
  const karte=(k,t,u)=>b('dehn:'+k,`<span class="tx"><b>${t}</b><small>${u}</small></span>${ic('pfeil')}`,'radk');
  return`<main>${zurueck('Dehnen')}<p class="lead">Vor dem Training reicht Aufwärmen. Dehnen passt gut danach oder an einem freien Tag.</p>${Object.keys(ABLAUF).map(k=>karte(k,ABLAUF[k].n,`${ABLAUF[k].l.length} Dehnübungen, ca. ${dehnMin(k)} Min.`)).join('')}${karte('matte','Nadelmatte','Zum Entspannen, mit Zeituhr')}</main>${nav()}`},
dehnplan(){
  const k=S.dk;
  if(k==='matte')return`<main>${zurueck('Nadelmatte','dehnen')}<p>Leg dich langsam mit dem Rücken auf die Matte und atme ruhig. Am Anfang drückt es, nach ein paar Minuten wird es meist warm. Ein dünnes T-Shirt macht es sanfter.</p><p class="lead">Die Matte hilft beim Entspannen. Sie ersetzt kein Training.</p>
  <h2>Wie lange?</h2><div class="chips" role="group" aria-label="Wie lange?">${chips([5,10,15,20],x=>S.dm===x,'dmin',x=>x+' Min.')}</div>
  ${hinweis('Nicht verwenden bei entzündeter oder verletzter Haut, Blutgerinnungsstörung, Herzproblemen, Epilepsie oder in der Schwangerschaft. Nimmst du Blutverdünner, frag vorher den Arzt.')}</main><div class="unten">${b('dstart',`${S.dm} Minuten starten`,'haupt')}</div>`;
  return`<main>${zurueck(ABLAUF[k].n,'dehnen')}${k==='ruecken'?hinweis('Es darf ziehen, aber nicht wehtun. Werden die Schmerzen stärker, geh zum Arzt. Bei Taubheit, Lähmung oder Problemen mit Blase oder Darm sofort ins Krankenhaus.'):'<p class="lead">Es darf leicht ziehen, aber nicht wehtun. Ruhig weiteratmen.</p>'}
  <div class="karte abst">${ABLAUF[k].l.map(i=>{const e=DEHN[i];return`<div class="zeile">${dehnFig(e,'klein')}<span class="tx"><b>${e.n}</b><small>${e.t} Sek.${e.seite?' je Seite':''}</small></span></div>`}).join('')}</div>${k==='ruecken'?'<p class="lead abst">Ein kräftiger Rumpf hilft dem Rücken zusätzlich. Wähle dafür beim Training „Rumpf“.</p>':''}</main>
  <div class="unten">${b('dstart',`Starten, ca. ${dehnMin(k)} Min.`,'haupt')}</div>`},
dehnlauf(){
  const d=S.dl,x=d.l[d.i],e=x&&DEHN[x.i],nun=d.l[d.i+1];
  const kopf=`<header class="tkopf">${b('dende',ic('zu'),'rund','aria-label="Beenden"')}<span>${e?ABLAUF[d.k].n:'Nadelmatte'}</span><span>${e?`${d.i+1} von ${d.l.length}`:''}</span></header>${S.wach?'':'<p class="lead">Der Bildschirm kann von selbst ausgehen.</p>'}`;
  const halt=b('dhalt',d.rest?'Zeit weiter':'Anhalten',e?'neben':'haupt');
  if(!e)return`<main class="tr">${kopf}<section class="mitte"><h1 data-du>${dehnU()}</h1><p class="riesig" data-t>${dehnT()}</p><p>Ruhig atmen und locker lassen. Wird es unangenehm, steh auf.</p>${halt}</section></main>`;
  return`<main class="tr">${kopf}<div class="spalten"><div class="bild">${S.vid?video(e):dehnFig(e)}</div>
  <div class="tun"><h1>${e.n}</h1><p class="satz">${x.s||{katze:'Langsam bewegen',kind:'Ruhig atmen',brust:'Beide Seiten zugleich'}[x.i]}</p><p class="riesig dzeit" data-t>${dehnT()}</p><p class="einh" data-du>${dehnU()}</p>
  <div class="neben2">${halt}${b('dvid',S.vid?ic('zu')+'Video schließen':ic('play')+'Video ansehen','neben')}</div>
  ${hinweis(S.vid?e.abw:e.figur)}<p>${e.a}</p>
  ${b('dweiter',nun?`Weiter: ${DEHN[nun.i].n}${nun.s?', '+nun.s.toLowerCase().replace('seite','Seite'):''}`:'Fertig','haupt')}</div></div></main>`},
dehnfertig:()=>`<main class="tr"><section class="mitte"><h1>Fertig!</h1><p>${S.dk==='matte'?'Steh langsam auf. Rote Punkte auf der Haut sind normal und gehen bald weg.':'Gut gemacht. Zwei- bis dreimal pro Woche ist ein gutes Ziel.'}</p>${b('v:start','Zur Startseite','haupt')}</section></main>`,
gewichte(){
  return`<main>${zurueck('Meine Gewichte',S.danach?S.danach==='frei'?'liste':S.danach:'verlauf')}<p class="lead">Tipp an, was du zu Hause hast. Die App schlägt dann nur diese Gewichte vor.</p>
  ${['Kettlebell','Kurzhanteln'].map(g=>{const l=[...new Set([...KGS[g],...D.gew[g]])].sort((a,b)=>a-b);return`<h2>${g==='Kettlebell'?'Kettlebells':'Kurzhanteln'}<small>${g==='Kettlebell'?'':'Gewicht je Hantel'}</small></h2><div class="chips">${chips(l,x=>D.gew[g].includes(x),'gew:'+g,kgT)}${b('andere:'+g,ic('plus')+'Anderes','chip mit')}</div>`}).join('')}</main>
  <div class="unten">${b('gewfertig','Fertig','haupt')}</div>`},
training(){
  const l=D.lauf,e=E[l.ids[l.i]],titel=titelVon(l.art);
  const kopf=`<header class="tkopf">${b('ende',ic('zu'),'rund','aria-label="Training beenden"')}<span>${titel}</span><span>${l.warm?'':`${l.i+1} von ${l.ids.length}`}</span></header>${S.wach?'':!l.warm?'<p class="lead">Der Bildschirm kann von selbst ausgehen.</p>':hinweis('Der Bildschirm kann von selbst ausgehen. Die Zeit läuft trotzdem richtig weiter. Länger an bleibt er mit: Einstellungen, Anzeige &amp; Helligkeit, Automatische Sperre.')}${hinweis(meldung)}`;
  if(l.warm)return`<main class="tr">${kopf}<section class="mitte"><h1>Aufwärmen</h1><p class="riesig" data-t>${uhrT(l.bis-Date.now())}</p><p>Locker auf der Stelle gehen, Hüfte und Schultern kreisen, 10 halbe Kniebeugen.</p><p class="lead">Bei Schmerzen aufhören und abklären lassen.</p>${b('warm','Aufgewärmt, los geht’s','haupt')}<h2>Das trainierst du</h2><div class="karte liste">${l.ids.map(i=>zeile(E[i])).join('')}</div></section></main>`;
  const dn=(l.s[e.id]||[]).length;
  if(l.bis)return`<main class="tr">${kopf}<section class="mitte"><h1>Pause</h1><p class="riesig" data-t>${uhrT(l.bis-Date.now())}</p><div class="danach">${fig(e,'klein')}<span>Danach: <b>${e.n}</b><br>Satz ${dn+1} von ${e.s}</span></div>${b('weiter','Pause überspringen','haupt')}</section></main>`;
  const kg=l.kg[e.id]??null,s=st(e,kg),z=ziel(e,s),r=S.r??z,slow=s?.slow,neu=neuFuerMich(e)&&!dn;
  const text=slow?(e.id==='side-plank'?'Jetzt mit gestreckten Beinen.':'Jetzt 3 Sekunden lang absenken.'):e.abw;
  return`<main class="tr">${kopf}<div class="spalten"><div class="bild">${S.vid?video(e):fig(e)+koerper(new Set([e.m]))}</div>
  <div class="tun"><h1>${e.n}</h1><p class="satz">Satz ${dn+1} von ${e.s}${mitGewicht(e)?`, ${GN[e.g]}`:''}</p>
  ${neu&&!S.vid?b('vid',ic('play')+'<span>Neu für dich: Zuerst das Video ansehen</span>','neben wichtig breit'):''}${e.ueber?hinweis('Leicht beginnen. Hör auf, bevor nichts mehr geht.'):''}${hinweis(text)}
  <div class="zahl">${b('r:-1',ic('minus'),'rund','aria-label="Weniger"')}<p class="riesig" ${S.halt?'data-h':''}>${S.halt?haltT():r}</p>${b('r:1',ic('plus'),'rund','aria-label="Mehr"')}</div><p class="einh">${S.halt?`<span data-hu>${haltU()}</span>`:einh(e)}</p>
  ${mitGewicht(e)?`<div class="kg"><span>Gewicht${e.g==='Kurzhanteln'?' je Hantel':''}</span>${b('kg:-1',ic('minus'),'rund','aria-label="Leichter"')}<strong>${kgT(kg)}</strong>${b('kg:1',ic('plus'),'rund','aria-label="Schwerer"')}</div>${s||dn?'':'<p class="lead">Das Gewicht passt, wenn am Ende noch 2 bis 3 saubere Wiederholungen möglich wären.</p>'}`:''}
  ${b('satz','Satz geschafft','haupt')}
  <div class="neben2">${e.sek?b('halt',S.halt?'Zeit stoppen':'Zeit mitlaufen lassen','neben'):''}${neu&&!S.vid?'':b('vid',S.vid?ic('zu')+'Video schließen':ic('play')+'Video ansehen','neben')}${b('tip',S.tip?'Anleitung schließen':'So geht es','neben',`aria-expanded="${S.tip}"`)}</div>
  ${S.tip?`<div class="anl"><p>${e.a}</p><p><b>Häufige Fehler:</b> ${e.f}</p></div>`:''}${b('aus','Übung auslassen','link')}</div></div></main>`},
fertig(){
  const x=S.erg,d=vorschau(D.log,new Date().setHours(36,0,0,0),muskelnVon,planUeb).find(y=>y.art); // ab morgen, heute kommt nichts mehr dazu
  return`<main class="tr"><section class="mitte"><h1>Geschafft!</h1><p>${x.n} ${x.n===1?'Übung':'Übungen'}, ${x.s} ${x.s===1?'Satz':'Sätze'}. Alles ist gespeichert.</p>${x.rad?`<p>${wochenziel()}</p>`:''}${hinweis(meldung)}${x.neu.length?`<h2>Nächstes Mal</h2><ul class="neu">${x.neu.map(([n,t])=>`<li><b>${n}</b>${t}</li>`).join('')}</ul>`:''}${d?`<p>${tagName(d.n+1)} dran: <b>${planMus(d.art)}</b></p>`:''}${b('v:start','Fertig','haupt')}${b('dehn:nach',`Jetzt dehnen, ca. ${dehnMin('nach')} Min.`,'neben breit')}</section></main>`},
fortschritt(){
  const l=fortschritt(D.log).sort((a,b)=>IDS.indexOf(a.id)-IDS.indexOf(b.id)),auf=x=>['kg','schwerer','mal'].includes(x.wie),vgl=l.filter(x=>x.n>1),gut=l.filter(auf);
  const oben=!l.length?'Nach deinem ersten Training steht es hier.':!vgl.length?'Das sind deine Startwerte. Ab dem zweiten Mal siehst du bei jeder Übung, was sich verändert hat.':!gut.length?'Gerade ist keine Übung besser als am Anfang. Das kommt vor, bleib dran.':`<b>${gut.length} von ${vgl.length} ${vgl.length===1?'Übung':'Übungen'}</b> ${gut.length===1?'geht':'gehen'} schon besser als am Anfang.`;
  return`<main><h1>Mein Fortschritt</h1>${hinweis(meldung)}<p>${oben}</p>${l.length?`<div class="karte">${[...gut,...l.filter(x=>!auf(x))].map(zeileF).join('')}</div>`:''}</main>${nav()}`},
verlauf(){
  const w=wochenNr(Date.now()),an=new Set(D.log.filter(l=>wochenNr(l.t)===w).flatMap(l=>[...muskelnVon(l)])),fehlt=MUS.filter(m=>!an.has(m));
  const l=[...D.log].sort((a,b)=>b.t-a.t);
  return`<main><h1>Diese Woche</h1>${hinweis(meldung)}<div class="zwei"><section class="links">${koerper(an)}<p class="lead">${!fehlt.length?'Alle Muskeln trainiert.':fehlt.length===8?'Diese Woche noch nichts trainiert.':`Noch nicht trainiert: ${und(fehlt)}.`}</p></section><section>
  ${l.length?`<ul class="verl">${l.map(x=>{const d=new Date(x.t);return`<li><time datetime="${d.toISOString()}">${TAGE[d.getDay()].slice(0,2)}<span>${d.getDate()}.${d.getMonth()+1}.</span></time><div><b>${TAGMUS[x.art]?musText(muskelnVon(x)):x.art==='frei'?und([...muskelnVon(x)]):titelVon(x.art)}</b><p>${x.u.map(u=>zeileV(u)).join('<br>')}</p></div></li>`}).join('')}</ul>`:'<p class="lead">Nach deinem ersten Training steht es hier.</p>'}
  <div class="neben2">${b('gewichte','Meine Gewichte','neben')}${b('sichern','Verlauf sichern','neben')}${b('zurueckholen','Wiederherstellen','neben')}</div><p class="lead">Dein Verlauf liegt nur auf diesem Gerät. Sichere ihn ab und zu als Datei, am iPhone zum Beispiel in iCloud Drive.</p>
  <p class="quelle">Figuren: <a href="https://repdb.co" target="_blank" rel="noopener">Exercise data by RepDB (repdb.co)</a><br>Muskelzeichnung: <a href="https://github.com/crmapache/js-rich-body-highlighter" target="_blank" rel="noopener">js-rich-body-highlighter</a></p></section></div></main>${nav()}`}
};
const wert=(e,w)=>`<span class="wert">${wertT(e,w)}</span>`; // bricht nie mitten im Wert um
const wertT=(e,w)=>(w.kg?(e.sek?`${w.r} Sek. mit `:`${w.r} × `)+kgT(w.kg).replace(' ','\u00a0'):`${w.r} ${e.sek?'Sek.':'Mal'}`)+(w.slow?e.id==='side-plank'?' gestreckt':' langsam':'');
function zeileF(x){
  const e=E[x.id],{a,z}=x,doppelt=UEB.some(y=>y.n===e.n&&y!==e); // Schulterdrücken gibt es mit zwei Geräten
  const plus={kg:()=>'+'+kgT(Math.round((z.kg-a.kg)*100)/100),mal:()=>`+${z.r-a.r} ${e.sek?'Sek.':'Mal'}`,schwerer:()=>'schwerer',gleich:()=>'gleich',weniger:()=>'zuletzt weniger',leichter:()=>'zuletzt leichter',neu:()=>''}[x.wie]();
  return`<div class="zeile">${fig(e,'klein')}<span class="tx"><b>${e.n}</b><small>${doppelt?GN[e.g]+': ':''}${x.n<2?'Startwert '+wert(e,z):`${wert(e,a)} <span role="img" aria-label="bis">→</span> ${wert(e,z)}`}${e.seite?' je\u00a0Seite':''}</small></span>${plus?`<span class="plus ${['kg','mal','schwerer'].includes(x.wie)?'':'grau'}">${plus}</span>`:''}</div>`;
}
function zeileV(u){
  const e=E[u.id],w=u.s.map(x=>x.r),k=[...new Set(u.s.map(x=>x.kg))];
  return`${e.n} (${GN[e.g]}): ${new Set(w).size===1?`${w.length} × ${kurz(e,w[0])}`:kurz(e,w.join(', '))}${k[0]===null?'':', '+k.map(kgT).join(' / ')}`;
}

/* Zeit zum Halten: 5 Sekunden zum Bereitmachen, dann die Übungszeit. halt = Ende */
const haltR=()=>S.halt-Date.now(),haltZ=()=>S.haltS*1000;
const haltT=()=>Math.max(0,Math.ceil((haltR()>haltZ()?haltR()-haltZ():haltR())/1000));
const haltU=()=>haltR()>haltZ()?'Mach dich bereit':'Halten';

/* Dehnen: VORLAUF Sekunden zum Einrichten, dann die Haltezeit. ende = Uhrzeit, rest = angehalten */
const dehnR=()=>S.dl.rest||S.dl.ende-Date.now(),dehnZ=()=>1e3*(S.dl.k==='matte'?S.dm*60:DEHN[S.dl.l[S.dl.i].i].t);
const dehnT=()=>{const r=dehnR(),z=dehnZ();return r>z?Math.ceil((r-z)/1000):S.dl.k==='matte'?uhrT(r):Math.max(0,Math.ceil(r/1000))};
const dehnU=()=>S.dl.rest?'Angehalten':dehnR()>dehnZ()?'Mach dich bereit':S.dl.k==='matte'?'Entspannen':S.dl.l[S.dl.i].i==='katze'?'Bewegen':'Halten';
function dehnNeu(){Object.assign(S.dl,{ende:Date.now()+VORLAUF*1000+dehnZ(),rest:0,los:false});S.vid=false}
function dehnWeiter(){if(S.dl.k==='matte'||S.dl.i+1>=S.dl.l.length){S.dl=null;S.vid=false;S.v='dehnfertig'}else{S.dl.i++;dehnNeu()}}
function dehnTakt(){
  const d=S.dl;if(d.rest)return;
  if(dehnR()<=0){piep();dehnWeiter();zeig(true);wach();return}
  if(!d.los&&dehnR()<=dehnZ()){d.los=true;piep(1)}
  const t=root.querySelector('[data-t]'),u=root.querySelector('[data-du]');t.textContent=dehnT();if(u.textContent!==dehnU())u.textContent=dehnU();
}

/* Ton: iPhones erlauben ihn erst nach einem Tipp */
let ton;
function tonAn(){try{ton??=new(window.AudioContext||window.webkitAudioContext)();if(ton.state!=='running')ton.resume().catch(()=>{})}catch{}}
function piep(n=3){try{for(let i=0;i<n;i++){const o=ton.createOscillator(),g=ton.createGain(),t=ton.currentTime+i*.28;o.frequency.value=i===n-1?1175:880;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.6,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(ton.destination);o.start(t);o.stop(t+.24)}}catch{}}

/* Bildschirm wach halten */
let wache=null;
async function wach(){
  if(!D.lauf&&!S.dl){wache?.release().catch(()=>{});wache=null;S.wach=true;return}
  if(document.visibilityState!=='visible'||(wache&&!wache.released))return;
  let gut=false;try{wache=await navigator.wakeLock.request('screen');gut=true}catch{}
  if(gut!==S.wach){S.wach=gut;if((S.v==='training'||S.v==='dehnlauf')&&!S.vid)zeig()}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wach();takt();if(S.v!=='training'&&S.v!=='dehnlauf')zeig()}});

function starte(art){
  const l=art==='frei'?gewaehlt():planUeb(art);
  if(!l.length)return;
  if(l.some(e=>mitGewicht(e)&&!D.gew[e.g].length)){S.danach=art;S.v='gewichte';return}
  S.danach='';
  D.lauf={t:Date.now(),art,ids:l.map(e=>e.id),i:0,s:{},kg:Object.fromEntries(l.map(e=>[e.id,startKg(e)])),warm:true,bis:Date.now()+3e5};
  Object.assign(S,{v:'training',r:null,halt:0,vid:false,tip:false,piep:false});
  try{navigator.storage?.persist?.().catch(()=>{})}catch{}
}
function naechste(){const l=D.lauf;Object.assign(S,{r:null,halt:0,vid:false,tip:false});if(l.i+1>=l.ids.length)return beende();l.i++}
function beende(){
  const l=D.lauf,u=l.ids.filter(i=>l.s[i]?.length).map(i=>({id:i,s:l.s[i]})),neu=[];
  for(const x of u){const e=E[x.id],kg=hauptGewicht(x.s);if(st(e,kg)?.slow)x.slow=true;const g=steigern(e,st(e,kg),x.s,D.gew[e.g]||[]);D.st[schluessel(e,kg)]=g.st;if(mitGewicht(e))D.kg[x.id]=g.naechstes;if(g.neu)neu.push([e.n,g.neu])}
  if(u.length)D.log.push({t:l.t,art:l.art,u});
  D.lauf=null;S.halt=0;S.vid=false;S.mus.clear();S.sel.clear();
  S.erg={rad:PLAENE.rad.tage.includes(l.art),n:u.length,s:u.reduce((n,x)=>n+x.s.length,0),neu};S.v=u.length?'fertig':'start';
}
async function sichern(){
  const d=new Date(),name=`training-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  const f=new File([JSON.stringify({...D,lauf:null})],name,{type:'application/json'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
}
function zurueckholen(){
  const i=document.createElement('input');i.type='file';
  i.onchange=async()=>{
    let o=null;try{o=pruefen(JSON.parse(await i.files[0].text()),IDS)}catch{}
    if(!o)return alert('Das ist keine Sicherung dieser App. Dein Verlauf ist unverändert.');
    if(!confirm(`Trainings in der Datei: ${o.log.length}. Sie ersetzt deinen jetzigen Verlauf (Trainings: ${D.log.length}). Fortfahren?`))return;
    D={...o,lauf:null};meldung='';sichere();zeig(true);
  };
  i.click();
}
const dreh=(l,x)=>{const i=l.indexOf(x);i<0?l.push(x):l.splice(i,1)};
const A={
  v:x=>{S.v=x},mus:x=>{S.mus.has(x)?S.mus.delete(x):S.mus.add(x)},ger:x=>{dreh(D.ger,x)},
  sel:x=>{S.sel.has(x)?S.sel.delete(x):S.sel.add(x)},
  swing:()=>{if(confirm('Klappt das Kreuzheben sauber, mit geradem Rücken und ohne Beschwerden? Dann ist der Swing ab jetzt frei.'))D.swing=true},
  gewichte:()=>{S.danach='';S.v='gewichte'},gew:(g,x)=>{dreh(D.gew[g],+x);if(S.danach!=='frei')S.sel.clear()},
  andere:g=>{const x=prompt('Welches Gewicht in kg?');if(x===null)return;const n=Math.round(parseFloat(x.replace(',','.'))*100)/100;if(!(n>0&&n<=200))return alert('Bitte eine Zahl zwischen 0,5 und 200 eingeben.');if(!D.gew[g].includes(n))D.gew[g].push(n)},
  gewfertig:()=>{const a=S.danach;if(a!=='frei'){S.v=a||'verlauf';return}const f=[...new Set(gewaehlt().filter(e=>mitGewicht(e)&&!D.gew[e.g].length).map(e=>GN[e.g]))];if(f.length)return alert(`Tipp zuerst mindestens ein Gewicht an für: ${und(f)}.`);starte(a)},
  eintragen:v=>{S.danach=v;S.v='gewichte'},los:starte,warm:()=>{D.lauf.warm=false;D.lauf.bis=0},weiter:()=>{D.lauf.bis=0},
  r:x=>{const e=E[D.lauf.ids[D.lauf.i]];if(S.halt)return;S.r=Math.max(1,(S.r??ziel(e,st(e,D.lauf.kg[e.id])))+x*(e.sek?5:1))},
  kg:x=>{const l=D.lauf,e=E[l.ids[l.i]],g=[...new Set([...D.gew[e.g],l.kg[e.id]])].sort((a,b)=>a-b),n=g[g.indexOf(l.kg[e.id])+ +x];if(n){l.kg[e.id]=n;S.r=null}},
  satz:()=>{const l=D.lauf,e=E[l.ids[l.i]],kg=l.kg[e.id],z=ziel(e,st(e,kg));(l.s[e.id]??=[]).push({r:S.r??z,kg,z});Object.assign(S,{r:null,halt:0,vid:false});if(l.s[e.id].length>=e.s){naechste();if(!D.lauf)return}l.bis=Date.now()+(mitGewicht(e)?9e4:6e4)},
  halt:()=>{const e=E[D.lauf.ids[D.lauf.i]];if(S.halt){S.halt=0;return}S.haltS=S.r??ziel(e,st(e,D.lauf.kg[e.id]));S.halt=Date.now()+5000+S.haltS*1000;S.los=false},
  dehn:k=>{S.dk=k;S.v='dehnplan'},dmin:x=>{S.dm=+x},dstart:()=>{S.dl={k:S.dk,l:S.dk==='matte'?[]:dehnSchritte(S.dk),i:0};dehnNeu();S.v='dehnlauf'},
  dhalt:()=>{const d=S.dl;S.vid=false;if(d.rest){d.ende=Date.now()+d.rest;d.rest=0}else d.rest=Math.max(1,dehnR())},dweiter:dehnWeiter,dende:()=>{S.dl=null;S.vid=false;S.v='dehnen'},
  dvid:()=>{S.vid=!S.vid;if(S.vid)S.dl.rest=Math.max(1,dehnR())}, // das Video hält die Zeit an
  vid:()=>{S.vid=!S.vid},tip:()=>{S.tip=!S.tip},
  aus:()=>{naechste()},
  ende:()=>{const n=Object.values(D.lauf.s).some(s=>s.length);if(confirm(n?'Training beenden? Was du geschafft hast, wird gespeichert.':'Training abbrechen?'))beende()},
  sichern,zurueckholen
};
// Neue Seiten gleiten herein: weiter von rechts, zurück von links
const TIEFE={start:0,fortschritt:1,verlauf:2,liste:3,rad:3,po:3,ganz:3,dehnen:3,dehnplan:4,dehnlauf:5,dehnfertig:6,gewichte:4,training:5,fertig:6};
const wo=()=>[S.v,D.lauf?.i,!!D.lauf?.bis,D.lauf?.warm,S.dl?.i].join();
let letzte=null;
function gleiten(){
  const jetzt=wo(),alt=letzte;letzte={wo:jetzt,v:S.v};
  if(!alt||alt.wo===jetzt)return;
  root.querySelector('main').classList.add(TIEFE[S.v]<TIEFE[alt.v]?'zurueck':'vor');
}
function zeig(oben){
  const f=document.activeElement?.dataset?.a,y=scrollY;
  const video=S.v==='training'&&S.vid&&!D.lauf.bis&&root.querySelector(`.vid iframe[src*="${E[D.lauf.ids[D.lauf.i]].yt}"]`);
  if(video){const t=document.createElement('template');t.innerHTML=R.training();root.querySelector('.tun').replaceWith(t.content.querySelector('.tun'))} // Video läuft weiter
  else root.innerHTML=R[S.v]();
  gleiten();
  if(oben)scrollTo(0,0);else{scrollTo(0,y);if(f)root.querySelector(`button[data-a="${CSS.escape(f)}"]`)?.focus({preventScroll:true})}
}
root.addEventListener('click',ev=>{
  const z=ev.target.closest('[data-a]');if(!z||z.disabled)return;
  const[a,...x]=z.dataset.a.split(':');
  const vor=wo();
  tonAn();A[a](...(a==='r'?[+x[0]]:x));
  if(a==='sichern'||a==='zurueckholen')return;
  sichere();zeig(vor!==wo());wach();
});
/* Rechnet immer mit der Uhrzeit, darum stimmt die Zeit auch nach dem Entsperren */
function takt(){
  if(S.v==='dehnlauf')return dehnTakt();
  const l=D.lauf;if(!l||S.v!=='training')return;
  if(l.bis){
    const rest=l.bis-Date.now();
    if(rest<=0&&!l.warm){l.bis=0;sichere();piep();zeig(true);return}
    if(rest<=0&&!S.piep){S.piep=true;piep()}
    const t=root.querySelector('[data-t]');if(t)t.textContent=uhrT(rest);
  }
  if(S.halt){
    if(!S.los&&haltR()<=haltZ()){S.los=true;piep(1)}
    if(haltR()<=0){S.halt=0;piep();zeig();return}
    const t=root.querySelector('[data-h]'),u=root.querySelector('[data-hu]');if(t)t.textContent=haltT();if(u)u.textContent=haltU();
  }
}
setInterval(takt,200);
zeig(true);wach();
// Start ohne Internet
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
