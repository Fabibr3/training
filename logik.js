// Reine Rechenregeln ohne Anzeige, geprüft mit: node test.js
const GER=['ohne','Kettlebell','Kurzhanteln'];
const mitGewicht=e=>e.g!=='ohne';
const LEER=()=>({v:1,log:[],st:{},kg:{},gew:{Kettlebell:[],Kurzhanteln:[]},ger:[...GER],swing:false,lauf:null});
const frisch=()=>({k:0,ok:0,slow:false});
const tagNr=t=>{const d=new Date(t);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const wochenNr=t=>Math.floor((tagNr(t)+3)/7); // Tag 0 war ein Donnerstag, Wochen beginnen am Montag

// Der Fortschritt zählt je Übung und Gewicht, ein leichterer Tag löscht also nichts.
const schluessel=(e,kg)=>mitGewicht(e)?`${e.id}|${kg}`:e.id;
const ziel=(e,st)=>e.w+(st?st.k:0)*(e.sek?5:2);
// Steigerung nach Teil 4 des Plans. saetze: [{r,kg,z}]. Ergebnis: Gewicht, für das der Stand gilt, Stand, nächstes Gewicht, Text
const hauptGewicht=saetze=>{const n=x=>saetze.filter(y=>y.kg===x).length;return saetze.map(x=>x.kg).reduce((a,x)=>n(x)>=n(a)?x:a)};
function steigern(e,alt,saetze,gewichte){
  const kg=hauptGewicht(saetze),st=alt?{...alt}:frisch(),erg=(neu,naechstes=kg)=>({kg,st,naechstes,neu});
  const sauber=saetze.length>=e.s&&saetze.every(x=>x.r>=x.z&&x.kg===kg);
  if(!sauber){st.ok=0;return erg('')}
  if(++st.ok<2)return erg('');
  st.ok=0;
  const mehrZahl=()=>{st.k++;return erg(`${ziel(e,st)} ${e.sek?'Sekunden':'Wiederholungen'}`)};
  if(st.k<3||(e.sek&&!mitGewicht(e)&&(st.slow||e.id!=='side-plank')))return mehrZahl();
  if(mitGewicht(e)){
    const mehr=gewichte.filter(x=>x>kg).sort((a,b)=>a-b)[0];
    if(mehr)return erg(`${String(mehr).replace('.',',')} kg`,mehr);
    if(e.sek)return mehrZahl();
    if(['kettlebell-swing','kettlebell-halo','kettlebell-russian-twist'].includes(e.id))return erg('eine schwerere Kettlebell, diese ist dir zu leicht'); // hier gibt es kein langsames Absenken
  }
  if(!st.slow&&e.id!=='bicycle-crunch'){st.k=0;st.slow=true;return erg(e.sek?'mit gestreckten Beinen':'3 Sekunden lang absenken')}
  return erg('eine schwerere Übung aus der Liste, diese ist dir zu leicht');
}
// Swing: 6 Mal Kreuzheben in mindestens 4 verschiedenen Wochen
function swingStand(log){
  const l=log.filter(x=>x.u.some(u=>u.id==='kettlebell-deadlift'&&u.s.length>=3));
  const mal=l.length,wochen=new Set(l.map(x=>wochenNr(x.t))).size;
  return{mal,wochen,frei:mal>=6&&wochen>=4};
}
// Fertige Pläne. rad und po haben zwei Tage im Wechsel, ganz rechnet mit tagesplan()
const PLAENE={rad:{n:'Rad-Plan',tage:['A','B']},po:{n:'Po, Beine und Bauch',tage:['PA','PB']},ganz:{n:'Tagesplan',tage:['GA','GB','GC']}};
const planVon=art=>Object.values(PLAENE).find(p=>p.tage.includes(art));
function planStand(log,jetzt,tage){
  const l=log.filter(x=>tage.includes(x.art)).sort((a,b)=>b.t-a.t)[0];
  if(!l)return{tag:tage[0],warten:0};
  const fertig=l.u.length>1; // nach nur einer Übung bleibt derselbe Tag dran
  return{tag:fertig?tage.find(x=>x!==l.art):l.art,warten:Math.max(0,3-(tagNr(jetzt)-tagNr(l.t))),zuletzt:l};
}
// Wochenziel: zwei Rad-Tage von Montag bis Sonntag. Wie oben zählt ein Tag ab zwei Übungen.
const RADZIEL=2;
const radWoche=(log,jetzt)=>new Set(log.filter(l=>PLAENE.rad.tage.includes(l.art)&&l.u.length>1&&wochenNr(l.t)===wochenNr(jetzt)).map(l=>tagNr(l.t))).size;
// Was gut zusammenpasst: zuerst der Muskel, der bei denselben Übungen ohnehin mithilft, sonst einer, der noch frisch ist
const PASST={Beine:['Po','Rumpf'],Po:['Beine','Rumpf'],Brust:['Trizeps','Schultern'],Rücken:['Bizeps','Rumpf'],Schultern:['Trizeps','Rumpf'],Bizeps:['Rücken','Trizeps'],Trizeps:['Brust','Schultern'],Rumpf:['Po','Schultern']};
const empfehlung=(m,geht)=>PASST[m].find(geht);
// Tagesplan: dran ist der Tag, dessen Muskeln am längsten Pause hatten. Es zählt jedes Training, auch frei gewählte und andere Pläne.
const TAGMUS={GA:['Beine','Po'],GB:['Brust','Schultern','Trizeps'],GC:['Rücken','Bizeps']};
// Pause ist nach drei Trainingstagen hintereinander und wenn alles erst heute oder gestern dran war.
function tagesplan(log,tag,muskeln){
  const voll=new Set(log.filter(l=>l.u.length>1).map(l=>tagNr(l.t)));
  if(voll.has(tag)||[1,2,3].every(n=>voll.has(tag-n)))return null;
  return Object.entries(TAGMUS).map(([art,ms])=>({art,vor:tag-Math.max(...log.filter(l=>ms.some(m=>muskeln(l).has(m))).map(l=>tagNr(l.t)))}))
    .filter(x=>x.vor>1).reduce((a,x)=>!a||x.vor>a.vor?x:a,null)?.art??null;
}
// Heute und die nächsten sechs Tage, wenn jeden Tag nach Plan trainiert wird. uebungen(art) liefert [{id}]
function vorschau(log,jetzt,muskeln,uebungen){
  const d=new Date(jetzt),l=[...log];
  return Array.from({length:7},(_,n)=>{
    const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12).getTime(),art=tagesplan(l,tagNr(t),muskeln);
    if(art)l.push({t,art,u:uebungen(art)});
    return{n,art};
  });
}
// Erstes und letztes Training je Übung. Es zählt der beste Satz mit dem Gewicht, das an dem Tag am öftesten dran war.
function fortschritt(log){
  const o={};
  for(const l of [...log].sort((a,b)=>a.t-b.t))for(const u of l.u){
    const kg=hauptGewicht(u.s),w={r:Math.max(...u.s.filter(x=>x.kg===kg).map(x=>x.r)),kg,slow:!!u.slow};
    const x=o[u.id]??={id:u.id,n:0,a:w};x.n++;x.z=w;
  }
  return Object.values(o).map(x=>({...x,wie:x.n<2?'neu':vergleich(x.a,x.z)}));
}
// Mehr Gewicht oder die schwerere Art zählt als stärker, auch wenn die Wiederholungen dabei wieder unten anfangen.
const vergleich=(a,z)=>z.kg>a.kg?'kg':z.kg<a.kg?'leichter':z.slow&&!a.slow?'schwerer':z.r>a.r?'mal':z.r<a.r?'weniger':'gleich';
// Prüft gespeicherte oder wiederhergestellte Daten. Gibt null zurück, wenn etwas nicht stimmt.
function pruefen(o,ids){
  const zahl=(x,max)=>typeof x==='number'&&isFinite(x)&&x>=0&&x<=max, kg=x=>x===null||(zahl(x,500)&&x>0), id=x=>ids.includes(x);
  const satz=x=>x&&zahl(x.r,9999)&&kg(x.kg)&&zahl(x.z,9999), art=x=>x==='frei'||!!planVon(x);
  try{
    if(o.v!==1||!Array.isArray(o.log)||typeof o.st!=='object'||!o.st||typeof o.kg!=='object'||!o.kg)return null;
    if(!o.log.every(l=>zahl(l.t,8e15)&&art(l.art)&&Array.isArray(l.u)&&l.u.length&&l.u.every(u=>id(u.id)&&Array.isArray(u.s)&&u.s.length&&u.s.every(satz))))return null;
    if(!Object.entries(o.kg).every(([k,x])=>id(k)&&x!==null&&kg(x))||!Object.entries(o.st).every(([k,s])=>id(k.split('|')[0])&&Number.isInteger(s.k)&&zahl(s.k,999)&&[0,1].includes(s.ok)&&typeof s.slow==='boolean'))return null;
    if(!['Kettlebell','Kurzhanteln'].every(g=>Array.isArray(o.gew[g])&&o.gew[g].every(x=>zahl(x,500)&&x>0)))return null;
    if(!Array.isArray(o.ger)||!o.ger.every(g=>GER.includes(g))||typeof o.swing!=='boolean')return null;
    const l=o.lauf;
    if(l&&!(zahl(l.t,8e15)&&art(l.art)&&Array.isArray(l.ids)&&l.ids.length&&l.ids.every(id)&&Number.isInteger(l.i)&&l.i>=0&&l.i<l.ids.length&&zahl(l.bis,8e15)&&typeof l.warm==='boolean'&&typeof l.s==='object'&&Object.entries(l.s).every(([k,s])=>l.ids.includes(k)&&Array.isArray(s)&&s.every(satz))&&Object.entries(l.kg).every(([k,x])=>id(k)&&kg(x))))return null;
    return{v:1,log:o.log,st:o.st,kg:o.kg,gew:o.gew,ger:o.ger,swing:o.swing,lauf:l||null};
  }catch{return null}
}
if(typeof module!=='undefined')module.exports={GER,LEER,frisch,schluessel,tagNr,wochenNr,ziel,steigern,swingStand,planStand,PLAENE,planVon,radWoche,RADZIEL,fortschritt,PASST,empfehlung,TAGMUS,vorschau,pruefen,mitGewicht};
