const A=require('assert'),L=require('./logik.js'),{UEB,PLAN,DEHN,ABLAUF}=require('./daten.js');
const e=id=>UEB.find(x=>x.id===id),ids=UEB.map(x=>x.id);
const mach=(id,st,n,gew=[],kg=null)=>{let g={st};for(let i=0;i<n;i++){const x=e(id),z=L.ziel(x,g.st);g=L.steigern(x,g.st,Array.from({length:x.s},()=>({r:z,kg,z})),gew)}return g};
const Z=(id,r)=>L.ziel(e(id),r.st);
// ohne Geräte: zweimal sauber = +2, nach drei Steigerungen langsam absenken
let r=mach('bodyweight-squat',undefined,1);A.equal(Z('bodyweight-squat',r),12);
r=mach('bodyweight-squat',undefined,2);A.equal(Z('bodyweight-squat',r),14);
r=mach('bodyweight-squat',undefined,6);A.equal(Z('bodyweight-squat',r),18);
r=mach('bodyweight-squat',undefined,8);A.ok(r.st.slow);A.equal(Z('bodyweight-squat',r),12);
A.match(mach('bodyweight-squat',undefined,16).neu,/schwerere Übung/);
// nicht sauber setzt die Serie zurück, zu wenige Sätze auch
let q=L.steigern(e('bodyweight-squat'),{k:0,ok:1,slow:false},[{r:12,kg:null,z:12},{r:12,kg:null,z:12},{r:9,kg:null,z:12}],[]);A.equal(q.st.ok,0);
q=L.steigern(e('bodyweight-squat'),{k:0,ok:1,slow:false},[{r:12,kg:null,z:12}],[]);A.equal(q.st.ok,0);
// mit Gewicht: nächstes Gewicht, sonst langsam; Tragen nur Zeit
r=mach('goblet-squat',undefined,8,[8,12,16],8);A.equal(r.naechstes,12);A.equal(r.neu,'12 kg');A.equal(r.kg,8);
r=mach('goblet-squat',undefined,8,[8],8);A.ok(r.st.slow);
r=mach('suitcase-carry',undefined,10,[8],8);A.equal(Z('suitcase-carry',r),55);
// einzelner Satz mit anderem Gewicht: Fortschritt bleibt beim Hauptgewicht
const g3=[12,12,8].map(kg=>({r:12,kg,z:12}));r=L.steigern(e('goblet-squat'),{k:2,ok:1,slow:false},g3,[8,12]);A.deepEqual([r.kg,r.naechstes,r.st.k,r.st.ok],[12,12,2,0]);
A.notEqual(L.schluessel(e('goblet-squat'),8),L.schluessel(e('goblet-squat'),12));A.equal(L.schluessel(e('plank'),null),'plank');
for(const i of['kettlebell-swing','kettlebell-halo','kettlebell-russian-twist'])A.ok(!mach(i,undefined,8,[8],8).st.slow);A.ok(!mach('bicycle-crunch',undefined,8).st.slow);r=mach('kettlebell-swing',undefined,8,[8],8);A.ok(!r.st.slow);
// Seitstütz: gestreckte Beine, danach nur Zeit. Plank nur Zeit
r=mach('side-plank',undefined,8);A.ok(r.st.slow);A.equal(r.neu,'mit gestreckten Beinen');r=mach('side-plank',r.st,10);A.equal(Z('side-plank',r),45);
r=mach('plank',undefined,10);A.ok(!r.st.slow);A.equal(Z('plank',r),45);
// Swing
const t=(d)=>new Date(2026,10,d,12).getTime(),kh=d=>({t:t(d),art:'frei',u:[{id:'kettlebell-deadlift',s:[1,2,3].map(()=>({r:10,kg:8,z:10}))}]});
A.ok(!L.swingStand([2,3,9,10,16,17].map(kh)).frei);A.ok(!L.swingStand([2,9,16,23,24].map(kh)).frei);A.ok(L.swingStand([2,3,9,10,16,23].map(kh)).frei);
A.equal(L.wochenNr(t(8))+1,L.wochenNr(t(9))); // So 8.11. und Mo 9.11.2026
// Rad-Plan
const radStand=(l,j)=>L.planStand(l,j,['A','B']),rad=(d,art,n=4)=>({t:t(d),art,u:Array(n)});A.equal(radStand([rad(2,'A',1)],t(5)).tag,'A');
A.deepEqual(radStand([],t(5)).tag,'A');A.equal(radStand([rad(2,'A')],t(3)).warten,2);A.equal(radStand([rad(2,'A')],t(5)).warten,0);A.equal(radStand([rad(2,'A')],t(5)).tag,'B');
// Wochenziel: Mo 2.11. bis So 8.11.2026
A.equal(L.radWoche([rad(1,'A'),rad(2,'A'),rad(5,'B')],t(8)),2);A.equal(L.radWoche([rad(2,'A'),rad(2,'B')],t(3)),1);
A.equal(L.radWoche([rad(2,'A',1),{...rad(3,'A'),art:'frei'}],t(4)),0);A.equal(L.radWoche([rad(5,'A')],t(9)),0);
// Empfehlung: jeder Muskel hat eine, nie sich selbst; ist der erste nicht möglich, kommt der zweite, sonst keiner
const mus=[...new Set(UEB.map(x=>x.m))];A.deepEqual(Object.keys(L.PASST).sort(),[...mus].sort());
for(const m of mus)A.ok(L.PASST[m].length===2&&L.PASST[m].every(x=>x!==m&&mus.includes(x)));
A.equal(L.empfehlung('Bizeps',()=>true),'Rücken');A.equal(L.empfehlung('Bizeps',m=>m!=='Rücken'),'Trizeps');A.equal(L.empfehlung('Bizeps',()=>false),undefined);
// Tagesplan: reihum, jeder Muskel hat mindestens einen Tag Pause, nach drei Tagen ist Pause
const TM=l=>new Set(l.u.map(u=>e(u.id).m)),TU=a=>PLAN[a].map(l=>({id:l[l.length-1]})),vs=(...l)=>L.vorschau(l,t(20),TM,TU).map(x=>x.art);
const tu=(d,...i)=>({t:t(d),art:'frei',u:i.map(id=>({id}))});
A.deepEqual(vs(),['GA','GB','GC',null,'GA','GB','GC']);
A.deepEqual(vs(tu(20,'bodyweight-squat','glute-bridge','dead-bug')).slice(0,4),[null,'GB','GC',null]); // heute Bauch, Beine, Po: morgen etwas anderes
A.equal(vs(tu(19,'bodyweight-squat','glute-bridge'))[0],'GB');A.equal(vs(tu(10,'bodyweight-squat'),tu(12,'push-up'),tu(8,'bird-dog'))[0],'GC');
A.equal(vs(tu(20,'bicep-curl'))[0],'GA'); // eine einzelne Übung beendet den Tag nicht
A.deepEqual(vs(tu(19,'bodyweight-squat','push-up','bird-dog')).slice(0,2),[null,'GA']);A.equal(vs(tu(17,'push-up','bench-dips'),tu(18,'bird-dog','plank'),tu(19,'bodyweight-squat','plank'))[0],null);
for(const a of Object.keys(L.TAGMUS)){const l=PLAN[a];for(const i of l.flat())A.ok([...L.TAGMUS[a],'Rumpf'].includes(e(i).m),i)}
A.deepEqual(Object.values(L.TAGMUS).flat().concat('Rumpf').sort(),[...mus].sort());A.ok(L.pruefen({...L.LEER(),log:[{...kh(2),art:'GC'}]},ids));
// Dehnen: jede Übung hat Figur, Video und Text, und die Körperzeichnung kennt alle Muskeln
for(const[k,x]of Object.entries(DEHN)){A.ok(require('fs').existsSync(`${__dirname}/bilder/${x.b}.webp`),k);A.ok(/^[\w-]{11}$/.test(x.yt)&&x.a&&x.t>0,k)}
for(const x of Object.values(ABLAUF))for(const i of x.l)A.ok(DEHN[i],i);
{const{T}=require('./koerper.js');A.deepEqual([...new Set(Object.values(T).flatMap(Object.keys))].sort(),[...mus].sort());for(const v of['vorne','hinten'])A.ok(require('fs').existsSync(`${__dirname}/bilder/koerper-${v}.webp`))}
// Fortschritt: erstes gegen letztes Training
const tr=(d,id,saetze,slow)=>({t:t(d),art:'frei',u:[{id,s:saetze.map(([r,kg=null])=>({r,kg,z:r})),...(slow?{slow}:{})}]}),fo=(...l)=>L.fortschritt(l)[0];
A.equal(fo(tr(1,'x',[[12],[10]])).wie,'neu');
{const x=fo(tr(9,'x',[[18],[16]]),tr(1,'x',[[12],[12]]),tr(4,'x',[[30]]));A.deepEqual([x.n,x.a.r,x.z.r,x.wie],[3,12,18,'mal'])}
A.equal(fo(tr(1,'x',[[14,12]]),tr(3,'x',[[8,16],[8,16],[20,12]])).wie,'kg');A.equal(fo(tr(1,'x',[[8,16]]),tr(3,'x',[[12,12]])).wie,'leichter');
A.equal(fo(tr(1,'x',[[12]]),tr(3,'x',[[10]],true)).wie,'schwerer');A.equal(fo(tr(1,'x',[[12]]),tr(3,'x',[[10]])).wie,'weniger');A.equal(fo(tr(1,'x',[[12]]),tr(3,'x',[[12]])).wie,'gleich');
// Ohne Internet: sw.js muss zum aktuellen Stand passen
A.equal(require('fs').readFileSync(__dirname+'/sw.js','utf8'),require('./sw-bauen.js').inhalt(),'Zuerst ausführen: node sw-bauen.js');
// Sichern und Wiederherstellen
const voll={...L.LEER(),log:[kh(2)],st:{'goblet-squat|12':L.frisch(),plank:L.frisch()},kg:{'goblet-squat':12}};
A.deepEqual(L.pruefen(JSON.parse(JSON.stringify(voll)),ids),voll);
for(const x of [null,{},[],{...voll,log:[{t:'<img>',art:'A',u:[]}]},{...voll,st:{fremd:L.frisch()}},{...voll,gew:{}},{...voll,kg:{'goblet-squat':'x'}},{...voll,lauf:{t:1}}])A.equal(L.pruefen(x,ids),null);
// Jede Übung gibt es nur einmal, jede Figur liegt da
A.equal(new Set(ids).size,ids.length);for(const x of UEB)for(const b of x.b)A.ok(require('fs').existsSync(__dirname+'/'+b),b);
// Die Pläne zählen getrennt, das Wochenziel zählt nur Rad-Tage
const po=(j,...l)=>L.planStand(l,t(j),['PA','PB']);A.equal(po(5,rad(2,'A')).tag,'PA');A.equal(po(5,rad(2,'PA')).tag,'PB');A.equal(po(6,rad(2,'PA'),rad(5,'PB')).tag,'PA');A.equal(po(6,rad(5,'PB')).warten,2);
A.equal(radStand([rad(2,'A'),rad(4,'PA')],t(5)).warten,0);A.equal(L.radWoche([rad(2,'PA'),rad(4,'A')],t(5)),1);
A.ok(L.pruefen({...voll,log:[{...kh(2),art:'PB'}]},ids));A.equal(L.pruefen({...voll,log:[{...kh(2),art:'C'}]},ids),null);
// Gerät vor ohne Geräte: in jedem Platz steht die Übung ohne Geräte ganz hinten, und ohne Geräte bleiben mindestens drei Übungen
for(const[a,l]of Object.entries(PLAN)){A.ok(l.filter(p=>e(p[p.length-1]).g==='ohne').length>2,a);for(const p of l)p.forEach((i,n)=>A.ok(e(i)&&(e(i).g!=='ohne'||n===p.length-1),i))}
// Mit nur einem der beiden Geräte bleibt höchstens eine Übung je Tag ohne Gerät, beim Tagesplan mit beiden keine
const pl=(a,...g)=>PLAN[a].map(p=>p.find(i=>['ohne',...g].includes(e(i).g))).filter(Boolean),oh=(a,...g)=>pl(a,...g).filter(i=>e(i).g==='ohne').length;
for(const a of Object.keys(PLAN)){A.ok(oh(a,'Kurzhanteln')<2,a);A.ok(oh(a,'Kettlebell')<2,a);A.ok(new Set(pl(a,'Kurzhanteln')).size===pl(a,'Kurzhanteln').length&&oh(a,'Kettlebell','Kurzhanteln')<2)}
for(const a of['GA','GB','GC'])A.equal(oh(a,'Kettlebell','Kurzhanteln'),0);
// Jeder Muskel hat mindestens zwei Übungen mit Gerät
for(const m of mus)A.ok(UEB.filter(x=>x.m===m&&x.g!=='ohne').length>1,m);
console.log('Alle Prüfungen bestanden');
