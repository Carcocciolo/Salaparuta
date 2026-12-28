/* Tavolo 3D, telecamera e animazioni. */
import * as THREE from '../lib/three.module.min.js';
import {C,GRUPPI} from './data.js?v=13';
import {creaPedina} from './pawns.js?v=13';
import {creaDadi} from './dice.js?v=13';
import {MODELLI,LUCI,tela,compatta,pezzo,cil,mat} from './modelli.js?v=13';
import {creaMappa} from './mappa.js?v=13';
import {grana,creaParticelle} from './effetti.js?v=13';
import {creaFesta} from './festa.js?v=13';
import {creaPrato} from './prato.js?v=13';
import {CICCIO,scritta,stella,moneta} from './party.js?v=13';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const caso=a=>(Math.random()-.5)*a;
const lato=i=>Math.floor(i/10);
const angolo=s=>[0,-Math.PI/2,Math.PI,Math.PI/2][s];
/* misure: larghezza e profondita' delle caselle, meta' del centro e distanza della fila */
const W=1.1,D=2.3,META=4.5*W,R=META+D/2;
/* coordinate di un punto relativo alla casella i: dx lungo il lato, dz verso l'esterno */
function punto(i,dx=0,dz=0,y=0){
  const k=i%10,x=(k===0?R:META-W/2-(k-1)*W)+dx,z=R+dz,a=angolo(lato(i));
  return V(x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a));
}
function righe(x,testo,max){
  const out=[];let r='';
  for(const p of testo.split(' ')){
    const prova=r?r+' '+p:p;
    if(x.measureText(prova).width>max&&r){out.push(r);r=p;} else r=prova;
  }
  out.push(r);return out;
}
const TESTO='Fredoka, system-ui, sans-serif',TITOLI=CICCIO;
const INCHIOSTRO='#14346b',CARTA='#ffffff';
function spazia(x,v){if('letterSpacing' in x) x.letterSpacing=v;}
function scrivi(x,testo,cx,y,max,px,colore=INCHIOSTRO,peso=600){
  let l;
  do{x.font=`${peso} ${px}px ${TESTO}`;l=righe(x,testo,max);px-=2;}
  while(px>14&&l.some(r=>x.measureText(r).width>max));
  x.fillStyle=colore;x.textAlign='center';x.textBaseline='top';
  l.forEach((r,k)=>x.fillText(r,cx,y+k*(px+8)));
  return y+l.length*(px+8);
}
const FONDI={paese:'#8fd0ff',imprevisto:'#ffc46b',tassa:'#e3c4ff',siepe:'#c4f08a',piazza:'#a8f0e2',locale:'#ffc9dc',arresto:'#b9cfff',visita:'#ffd36b',via:'#c8f7b8'};
const SIEPI={'Prima Siepe':1,'Seconda Siepe':2,'Terza Siepe':3,'Ultima Siepe':4};
function modelloDi(c){
  if(c.t==='siepe') return g=>MODELLI.siepe(g,SIEPI[c.n]);
  if(c.t==='locale') return c.n.startsWith('Pizzeria')?MODELLI.pizzeria:MODELLI.bar;
  if(c.t==='tassa') return c.n==='RossoTono'?MODELLI.rossotono:MODELLI.lusso;
  return MODELLI[c.t==='visita'?'prigione':c.t];
}

function facciaCasella(c,angolare){
  const w=angolare?535:256,H=535;
  return tela(w,H,x=>{
    x.fillStyle=FONDI[c.t]||CARTA;x.fillRect(0,0,w,H);
    grana(x,w,H);
    x.strokeStyle=INCHIOSTRO;x.lineWidth=6;x.strokeRect(3,3,w-6,H-6);
    spazia(x,'1px');
    if(c.t==='strada'){
      x.fillStyle=GRUPPI[c.g];x.fillRect(6,6,w-12,104);x.fillStyle='#ffffff55';x.fillRect(14,14,w-28,34);x.fillStyle=INCHIOSTRO;x.fillRect(6,110,w-12,5);
      /* "Via" piccolo sopra, il nome grande sotto */
      const m=c.n.match(/^(Via|Viale|Piazza|Largo)\s+(.*)$/),tipo=m?m[1]:'',nome=m?m[2]:c.n;
      spazia(x,'6px');scrivi(x,tipo.toUpperCase(),w/2,208,w-30,30,'#6d6475',500);spazia(x,'1px');
      scrivi(x,nome.toUpperCase(),w/2,262,w-26,48,INCHIOSTRO,700);
      scrivi(x,c.p+' €',w/2,455,w-20,54,INCHIOSTRO,500);
      return;
    }
    if(c.t==='via'){
      spazia(x,'0px');x.textAlign='center';x.textBaseline='middle';
      scritta(x,'VIA!',w/2,356,150,'#ffe14a','#ff7a00',w-80);
      for(let k=0;k<22;k++) for(let r=0;r<2;r++){x.fillStyle=(k+r)%2?INCHIOSTRO:CARTA;x.fillRect(25+k*22,430+r*16,22,16);}
      scrivi(x,'ritira 200 €',w/2,470,w-30,40,INCHIOSTRO,500);
      return;
    }
    if(c.t==='visita'){scrivi(x,'PRIGIONE',w/2+40,455,w-120,56,INCHIOSTRO,700);return;}
    const sotto=c.p?c.p+' €':c.t==='tassa'?'paga '+c.v+' €':c.t==='via'?'ritira 200 €':'';
    const nome=(c.t==='via'?'Via!':c.n).toUpperCase();
    scrivi(x,nome,w/2,sotto?318:370,w-26,angolare?58:44,INCHIOSTRO,700);
    if(sotto){spazia(x,'0px');scrivi(x,sotto,w/2,458,w-14,40,INCHIOSTRO,500);}
  });
}

/* mazzi di carte e monete posati sul prato */
function arredaTavolo(scena){
  const g=new THREE.Group();g.position.y=-.52;scena.add(g);
  /* i due mazzi di carte */
  const mazzo=(px,pz,rot,colore,titolo)=>{
    const dorso=tela(525,350,(x,W,H)=>{x.fillStyle=colore;x.fillRect(0,0,W,H);x.strokeStyle=CARTA;x.lineWidth=10;x.strokeRect(24,24,W-48,H-48);
      x.lineWidth=3;x.strokeRect(42,42,W-84,H-84);
      x.font=`72px ${TITOLI}`;x.fillStyle=CARTA;x.textAlign='center';x.textBaseline='middle';x.fillText(titolo,W/2,H/2,W-110);});
    const d=new THREE.Group();d.position.set(px,0,pz);d.rotation.y=rot;g.add(d);
    const fianco=mat('#e9dfc6'),sopra=new THREE.MeshStandardMaterial({map:dorso,roughness:.6});
    for(let k=0;k<7;k++){
      const m=pezzo(d,new THREE.BoxGeometry(2.1,.045,1.4),[fianco,fianco,k===6?sopra:fianco,fianco,fianco,fianco],k<6?((k*37)%5-2)*.014:0,.025+k*.052,k<6?((k*53)%5-2)*.014:0);
      m.castShadow=true;
    }
    return {d,dorso,colore,titolo,x:px,z:pz,rot,base:-.52};
  };
  const mazzi={imprevisto:mazzo(9.4,-2.2,.18,'#ff8a00','Imprevisti'),paese:mazzo(9.2,1.2,-.12,'#1e7bf0','Cose di Paese')};
  /* qualche moneta */
  [[-9,-2.4],[-8.6,-2],[-9.4,-1.7],[-8.9,-1.2]].forEach(([px,pz],k)=>cil(g,.3,.3,.07,k%2?'#c9a227':'#b98d4b',px,.04+(k===1?.07:0),pz,24));
  return mazzi;
}

export function creaScena(contenitore,{alTocco=()=>{},alTieni=()=>{},alHover=()=>{},alRimbalzo=()=>{},alPasso=()=>{},alLento=()=>{}}={}){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  contenitore.appendChild(renderer.domElement);
  const scena=new THREE.Scene();
  const festa3d=creaFesta(scena);
  const cam=new THREE.PerspectiveCamera(42,1,.1,100);
  scena.add(new THREE.HemisphereLight(0xffffff,0x93b878,2.15));
  scena.fog=new THREE.Fog(0xbfe6ff,55,120);scena.background=new THREE.Color(0xbfe6ff);
  const sole=new THREE.DirectionalLight(0xfff1d6,1.85);sole.position.set(11,11,7);sole.castShadow=true;
  sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-12,right:12,top:12,bottom:-12});
  sole.shadow.bias=-.0005;sole.shadow.radius=4;scena.add(sole);

  let leggera=false;
  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
  function mesh(geo,m,p,parent=scena){const o=new THREE.Mesh(geo,m);o.position.copy(p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}

  /* tavolo */
  mesh(new THREE.BoxGeometry(2*(META+D)+.5,.4,2*(META+D)+.5),std(0x1f7ae0,{roughness:.35}),V(0,-.31,0));
  const piano=mesh(new THREE.PlaneGeometry(2*META,2*META),std(0x8fdc5a),V(0,.02,0));
  piano.rotation.x=-Math.PI/2;piano.castShadow=false;
  const mazzi=arredaTavolo(scena);
  const prato=creaPrato(scena,META+D);
  const mappa=creaMappa(scena);

  /* caselle, con il loro modello 3D */
  const caselle=C.map((c,i)=>{
    const ang=i%10===0,w=ang?D:W;
    const bordo=std(0x123f7a);
    const sopra=std(0xffffff,{map:facciaCasella(c,ang),roughness:.8});
    const m=mesh(new THREE.BoxGeometry(w-.03,.12,D-.03),[bordo,bordo,sopra,bordo,bordo,bordo],punto(i,0,0,0));
    m.rotation.y=angolo(lato(i));m.userData.i=i;m.castShadow=false;
    const modello=modelloDi(c);
    if(modello){
      const g=new THREE.Group();g.position.copy(punto(i,0,0,.06));g.rotation.y=angolo(lato(i));scena.add(g);
      modello(g);compatta(g);
    }
    return m;
  });

  /* ---------- animazioni ---------- */
  const attive=new Set();let velocita=1;
  function tween(ms,passo){
    return new Promise(fine=>{
      if(document.hidden){passo(1);return fine();}
      const a={t0:performance.now(),ms:ms/velocita,passo,fine};
      a.chiudi=()=>{if(!attive.delete(a)) return;clearTimeout(a.timer);passo(1);fine();};
      a.timer=setTimeout(a.chiudi,a.ms+600);attive.add(a);
    });
  }
  const pausa=ms=>tween(ms,()=>{});
  let scossa=0;
  const particelle=creaParticelle(scena);
  const dadi=creaDadi(scena,tween,(forza,doppio)=>{scossa=Math.max(scossa,forza*(doppio?.32:.12));alRimbalzo(forza);},
    (p,colore)=>particelle.scia(p,colore),
    (p,colore)=>{particelle.stelle(V(p.x,p.y,p.z),10,2.2);festa3d.onda(V(p.x,.16,p.z),colore,1.7,.5);});

  /* ---------- telecamera ---------- */
  const ora={x:0,z:0,r:25,phi:.72,th:0},meta={...ora};
  const mio={th:0,phi:0,zoom:1}; // come il giocatore ha girato la visuale
  let regia=false; // durante le scene la telecamera e' guidata da un'animazione
  const inquadra=o=>{if(!regia) Object.assign(meta,o);};
  const panoramica=()=>inquadra({x:0,z:.8,r:23.5,phi:.66,th:0});
  const suDadi=c=>inquadra({x:c.x,z:c.z,r:9,phi:.62,th:0});
  function suMappa(i){
    const v=i!==undefined&&mappa.pos(i);
    inquadra(v?{x:v.x,z:v.z,r:5.2,phi:.7,th:0}:{x:0,z:0,r:14,phi:.45,th:0});
  }
  function suCasella(i,vicino=6.2){
    const p=punto(i,0,-.7);vicino+=2;
    inquadra({x:p.x,z:p.z,r:vicino,phi:.7,th:angolo(lato(i))});
  }
  function raddrizza(){Object.assign(mio,{th:0,phi:0,zoom:1});}

  /* trascina per ruotare, rotella o pizzico per lo zoom; tocco e pressione lunga */
  const dita=new Map();let mosso=0,dist=0,tenuto=null,consumato=false;
  const el=renderer.domElement;el.style.touchAction='none';
  const sotto=e=>{
    const r=el.getBoundingClientRect();
    raggio.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
    return raggio.intersectObjects(caselle)[0]?.object.userData.i;
  };
  const raggio=new THREE.Raycaster();
  el.addEventListener('pointerdown',e=>{
    el.setPointerCapture(e.pointerId);dita.set(e.pointerId,[e.clientX,e.clientY]);dist=0;clearTimeout(tenuto);
    if(dita.size===1){
      mosso=0;consumato=false;const i=sotto(e);
      if(i!==undefined) tenuto=setTimeout(()=>{if(mosso<8&&dita.size===1){consumato=true;alTieni(i);}},480);
    } else consumato=true;
  });
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('pointerleave',()=>alHover());
  el.addEventListener('pointermove',e=>{
    const p=dita.get(e.pointerId);
    if(!p){if(e.pointerType==='mouse') alHover(sotto(e),e.clientX,e.clientY);return;}
    alHover();
    const dx=e.clientX-p[0],dy=e.clientY-p[1];dita.set(e.pointerId,[e.clientX,e.clientY]);
    mosso+=Math.abs(dx)+Math.abs(dy);
    if(mosso<8) return;
    clearTimeout(tenuto);
    if(dita.size===1){mio.th-=dx*.007;mio.phi=Math.min(.7,Math.max(-.65,mio.phi-dy*.006));}
    else {
      const [a,b]=[...dita.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(dist) zoom(dist/d);dist=d;
    }
  });
  const su=e=>{
    if(!dita.delete(e.pointerId)) return;
    clearTimeout(tenuto);
    if(mosso<8&&!consumato&&e.type==='pointerup') alTocco(sotto(e));
  };
  el.addEventListener('pointerup',su);el.addEventListener('pointercancel',su);
  function zoom(k){mio.zoom=Math.min(2.2,Math.max(.4,mio.zoom*k));}
  el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.1:.9);},{passive:false});

  /* scena d'apertura: si scende dal cielo sul tavolo, fra i fuochi */
  async function apertura(){
    regia=true;const fine={x:0,z:.8,r:23.5,phi:.66,th:0},da={x:0,z:-3,r:44,phi:1.3,th:-2.4};
    Object.assign(ora,da);Object.assign(meta,da);
    for(let k=0;k<6;k++) setTimeout(()=>festa3d.razzo(V(caso(16),3+Math.random()*3,-9+caso(5))),k*330);
    await tween(3800,t=>{const u=liscio(t);for(const c in fine){ora[c]=meta[c]=da[c]+(fine[c]-da[c])*u;}});
    regia=false;
  }
  /* ---------- pedine ---------- */
  const pedine=new Map(); // id -> {m,i}
  function posto(id,i,prigione){
    const qui=[...pedine].filter(([k,v])=>v.i===i&&v.m.visible&&!!v.dentro===!!prigione).map(([k])=>k);
    const k=Math.max(0,qui.indexOf(id)),n=qui.length;
    let dx=0,dz=C[i].t==='strada'?-.12:.12;
    if(i===10){
      /* dentro la cella, oppure in visita sul lato libero */
      if(prigione) return punto(i,-.75+(k%2)*.55,-.75+Math.floor(k/2)*.38,.06);
      return punto(i,.62+(n>4?(k%2)*.34-.17:0),-.75+(n>4?Math.floor(k/2):k)*.45,.06);
    }
    if(n>1){const col=i%10?2:3;dx=((k%col)-(col-1)/2)*(i%10?.48:.55);dz+=(Math.floor(k/col)-(Math.ceil(n/col)-1)/2)*.36;}
    return punto(i,dx,dz,.06);
  }
  const verso=i=>angolo(lato(i))+Math.PI; // il muso guarda nel senso di marcia
  function riordina(){
    for(const [id,v] of pedine){v.m.position.copy(posto(id,v.i,v.dentro));v.m.rotation.y=verso(v.i);v.m.scale.setScalar(i1(v.i,v.dentro)?.6:.74);}
  }
  function i1(i,d){return [...pedine.values()].filter(v=>v.i===i&&v.m.visible&&!!v.dentro===!!d).length>2;}

  async function cammina(id,da,a,passo){
    const v=pedine.get(id);if(!v) return;
    v.dentro=false;
    const n=passo>0?(a-da+40)%40:(da-a+40)%40;
    suCasella(da,5.6);
    festa3d.colonna(v.m.position,v.colore,.7,.4);
    await tween(260,t=>{const s=v.m.scale.x;v.m.scale.y=s*(1-Math.sin(t*Math.PI)*.35);}); // si carica
    let i=da;
    for(let k=0;k<n;k++){
      const j=(i+passo+40)%40,p0=v.m.position.clone();v.i=j;const p1=posto(id,j,false);
      const r0=v.m.rotation.y,r1=verso(passo>0?i:j),dr=Math.atan2(Math.sin(r1-r0),Math.cos(r1-r0));
      suCasella(j,5.4);
      if(j===0&&passo>0) festa();
      let fumo=0;const base=v.m.scale.x,ultimo=k===n-1,alto=ultimo?2.1:.8;
      await tween(ultimo?560:n>14?130:240,t=>{
        v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*alto;
        v.m.rotation.y=r0+dr*t+(ultimo?liscio(t)*Math.PI*2:0);v.m.scale.y=base*(1+Math.sin(t*Math.PI*2)*.2);
        if(t-fumo>.1&&t<.95){fumo=t;particelle.scia(v.m.position,v.colore);}
      });
      v.m.scale.y=base;alPasso();
      festa3d.onda(V(p1.x,.14,p1.z),v.colore,ultimo?2.3:.8,ultimo?.7:.35);
      i=j;
    }
    riordina();
    const p=v.m.position.clone();
    scossa=Math.max(scossa,.32);alRimbalzo(1);
    particelle.polvere(p);particelle.stelle(p,14,2.4);festa3d.colonna(p,v.colore,1.1);festa3d.onda(V(p.x,.15,p.z),'#ffffff',3.2,.8);
    await tween(300,t=>{const s=1-Math.sin(t*Math.PI)*.4;v.m.scale.y=v.m.scale.x*s;});
  }
  async function arresta(id){
    const v=pedine.get(id);if(!v) return;
    const p0=v.m.position.clone();v.i=10;v.dentro=true;const p1=posto(id,10,true);
    suCasella(10,5.8);
    /* lampeggianti */
    const luci=[0xff1030,0x1060ff].map((c,k)=>{const l=new THREE.PointLight(c,0,9,2);l.position.copy(punto(10,k?.9:-.9,.4,1.3));scena.add(l);return l;});
    let n=0;
    await tween(1300,t=>{
      v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*4;v.m.rotation.y+=.3*(t<1);
      const k=Math.floor(t*14)%2;luci[0].intensity=k?45:0;luci[1].intensity=k?0:45;
      if(t>n*.3&&n<3){n++;festa3d.onda(punto(10,0,0,.2),n%2?0xff1030:0x1060ff,2.6,.6);}
    });
    scossa=.4;particelle.polvere(p1);
    for(const l of luci) scena.remove(l);
    riordina();
  }

  /* ---------- proprieta', edifici, soldi in piazza ---------- */
  const extra=new THREE.Group();scena.add(extra);
  let chiaveExtra='',costruiti={};
  async function costruzione(i){
    const l=costruiti[i];if(!l?.length) return;
    const g=l[l.length-1],s=g.scale.x,y=g.position.y;
    particelle.polvere(punto(i,0,-.9,.15));
    festa3d.onda(punto(i,0,-.9,.2),0xfff1b0,1.5);festa3d.razzo(punto(i,0,-.9,3.4));
    await tween(520,t=>{g.position.y=y+(1-t*t)*5;g.rotation.y+=.28*(t<1);g.scale.setScalar(s*(1+(1-t)*1.4));});
    g.rotation.y=angolo(lato(i));scossa=.4;alRimbalzo(1);
    particelle.stelle(punto(i,0,-.9,.4),24,3.2);particelle.polvere(punto(i,0,-.9,.15));
    await tween(360,t=>{const q=1+Math.sin(t*Math.PI*3)*.35*(1-t);g.scale.set(s*q,s/q,s*q);});
  }
  function edificio(p,albergo,ang){
    const g=new THREE.Group();g.position.copy(p);g.rotation.y=ang;g.scale.setScalar(1.15);extra.add(g);(costruiti[costruiti.corrente]||=[]).push(g);
    const w=albergo?.55:.17,h=albergo?.3:.15;
    mesh(new THREE.BoxGeometry(w,h,.22),std(albergo?0xff1f3d:0x00d45a),V(0,h/2,0),g);
    const geo=new THREE.CylinderGeometry(.13,.13,w+.02,3);geo.rotateZ(Math.PI/2);geo.rotateX(-Math.PI/2);
    mesh(geo,std(albergo?0xa8001f:0x007a35),V(0,h+.06,0),g);
    return g;
  }
  let banconota=null;
  function mostraSoldi(q){
    if(banconota){scena.remove(banconota);banconota=null;}
    if(!q) return;
    banconota=new THREE.Group();banconota.position.copy(punto(20,.55,.3,.1));scena.add(banconota);
    const faccia=tela(256,140,x=>{x.fillStyle='#7fb8e8';x.fillRect(0,0,256,140);x.strokeStyle='#1d5c8f';x.lineWidth=10;x.strokeRect(8,8,240,124);scrivi(x,q+' €',128,30,220,76,'#10385c');});
    const b=mesh(new THREE.BoxGeometry(.75,.02,.42),std(0xffffff,{map:faccia}),V(0,.02,0),banconota);b.rotation.y=.5;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:faccia,depthTest:false}));s.position.y=.85;s.scale.set(.7,.38,1);banconota.add(s);
  }
  function aggiornaExtra(stato){
    const chiave=JSON.stringify([stato.props,stato.players.map(p=>p.color)]);
    if(chiave===chiaveExtra) return;chiaveExtra=chiave;
    extra.clear();mappa.aggiorna(stato);costruiti={};
    for(const [k,pr] of Object.entries(stato.props)){
      const i=+k,a=angolo(lato(i)),col=stato.players.find(p=>p.id===pr.owner)?.color||'#000';
      costruiti.corrente=i;
      /* bordo luminoso e bandierina del proprietario */
      const luce=std(col,{emissive:col,emissiveIntensity:.7});
      const t=mesh(new THREE.BoxGeometry(1,.09,.16),luce,punto(i,0,D/2+.1,.02),extra);t.rotation.y=a;
      mesh(new THREE.CylinderGeometry(.018,.018,.55,8),std(0xfffaf0),punto(i,.5,D/2+.1,.33),extra);
      const f=mesh(new THREE.BoxGeometry(.3,.18,.02),luce,punto(i,.36,D/2+.1,.5),extra);f.rotation.y=a;
      if(pr.mort){const v=mesh(new THREE.BoxGeometry(1.05,.02,2.25),std(0x333340,{transparent:true,opacity:.55}),punto(i,0,0,.08),extra);v.rotation.y=a;}
      if(pr.houses===5) edificio(punto(i,0,-.92,.06),true,a);
      else for(let n=0;n<pr.houses;n++) edificio(punto(i,-.36+n*.24,-.92,.06),false,a);
    }
  }

  let ultimoDado='';
  function sincronizza(stato){
    const vivi=stato.players.filter(p=>!p.out&&stato.phase!=='order'&&stato.phase!=='lobby');
    for(const [id,v] of pedine) if(!vivi.some(p=>p.id===id)){scena.remove(v.m);pedine.delete(id);}
    for(const p of vivi){
      let v=pedine.get(p.id);
      if(v&&v.chiave!==p.pawn+p.color){scena.remove(v.m);v=null;}
      if(!v){v={m:creaPedina(p.pawn,p.color),chiave:p.pawn+p.color,colore:p.color};scena.add(v.m);pedine.set(p.id,v);}
      v.i=p.pos;v.dentro=p.inJail;
    }
    riordina();aggiornaExtra(stato);mostraSoldi(stato.persi);
    if(String(stato.dice)!==ultimoDado){ultimoDado=String(stato.dice);dadi.mostra(stato.dice);}
  }

  /* anello sotto la pedina di turno */
  const anello=mesh(new THREE.TorusGeometry(.38,.035,8,32),std(0xf2c53d,{emissive:0x8a6a00}),V());
  anello.rotation.x=Math.PI/2;anello.visible=false;let diTurno=null;

  const cornice=new THREE.Group();scena.add(cornice);cornice.visible=false;
  const bagliore=new THREE.MeshBasicMaterial({color:0xffe600,transparent:true});
  function evidenzia(i){
    cornice.visible=i!==undefined&&i!==null;if(!cornice.visible) return;
    const w=i%10?W:D;cornice.clear();
    for(const [bw,bd,dx,dz] of [[w,.08,0,-D/2],[w,.08,0,D/2],[.08,D,-w/2,0],[.08,D,w/2,0]]){
      const m=new THREE.Mesh(new THREE.BoxGeometry(bw,.05,bd),bagliore);m.position.set(dx,0,dz);cornice.add(m);
    }
    cornice.position.copy(punto(i,0,0,.09));cornice.rotation.y=angolo(lato(i));
  }
  /* ---------- somma dei dadi ---------- */
  function adesivo(w,h,disegna){
    const t=tela(w,h,disegna);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true,fog:false}));s.renderOrder=9;return s;
  }
  function getta(...sprite){for(const s of sprite){scena.remove(s);s.material.map.dispose();s.material.dispose();}}
  const liscio=t=>t*t*(3-2*t),molla=t=>{const k=t-1;return 1+2.7*k*k*k+1.7*k*k;};
  const grande=(p,k=.1,min=.75,max=2.4)=>Math.max(min,Math.min(max,cam.position.distanceTo(p)*k));
  async function somma(d){
    const pos=dadi.posizioni(),g=grande(pos[0],.13,1.1);
    const num=d.map((n,k)=>adesivo(256,256,x=>scritta(x,String(n),128,134,190,...(k?['#8ff0ff','#0a84ff']:['#ffb3c8','#ff2d6f']))));
    num.forEach((s,k)=>{s.position.copy(pos[k]);s.renderOrder=10;scena.add(s);});
    /* i due numeri saltano fuori dai dadi */
    await tween(420,t=>num.forEach((s,k)=>{const m=g*Math.max(.05,molla(t));s.position.y=pos[k].y+liscio(t)*1.25;s.scale.set(m,m,1);s.material.rotation=Math.sin(t*9)*.25*(1-t);}));
    await tween(240,()=>{});
    const centro_=pos[0].clone().add(pos[1]).multiplyScalar(.5);centro_.y+=1.7;
    const da=num.map(s=>s.position.clone());
    /* girano uno attorno all'altro e si scontrano */
    await tween(420,t=>num.forEach((s,k)=>{s.position.lerpVectors(da[k],centro_,t*t);s.position.y+=Math.sin(t*Math.PI)*(k?.9:-.2);s.material.rotation=(k?-1:1)*t*t*6.28;}));
    getta(...num);
    const doppione=d[0]===d[1];
    const raggi=adesivo(512,512,x=>{
      for(let k=0;k<14;k++){x.beginPath();x.moveTo(256,256);x.arc(256,256,250,k*.449,k*.449+.2);x.fillStyle=doppione?'#ffe45cdd':'#ffffffcc';x.fill();}
      stella(x,256,256,190,8,.6,doppione?'#ff8a00':'#ffcb1f');stella(x,256,256,140,8,.66,doppione?'#ffcb1f':'#fff2a8');
    });
    const tot=adesivo(384,384,x=>scritta(x,String(d[0]+d[1]),192,204,doppione?250:240,...(doppione?['#ff9ad0','#d4145a']:['#ffffff','#ffd21f']),330));
    raggi.renderOrder=9;tot.renderOrder=10;raggi.position.copy(centro_);tot.position.copy(centro_);scena.add(raggi,tot);
    particelle.coriandoli(centro_,30);festa3d.onda(centro_,'#ffcb1f',g*1.6,.4);
    await tween(1000,t=>{
      const m=g*1.7*Math.max(.05,molla(Math.min(1,t*2.4)));
      const sq=1+Math.sin(Math.min(1,t*2.4)*Math.PI*3)*.14*(1-t);
      tot.scale.set(m*sq,m/sq,1);raggi.scale.setScalar(m*1.5);raggi.material.rotation=t*2.2;
    });
    tween(300,t=>{for(const s of [tot,raggi]){s.material.opacity=1-t;s.position.y=centro_.y+t*.9;}}).then(()=>getta(tot,raggi));
  }

  /* ---------- soldi sopra la pedina ---------- */
  function soldi(id,q){
    const v=pedine.get(id);if(!v||!q) return;
    const su=q>0,W=640,H=240;
    let scritto=null;
    const s=adesivo(W,H,()=>{}),cv=s.material.map.image,x=cv.getContext('2d');
    /* la cifra sale contando, come il punteggio di un minigioco */
    const disegna=n=>{
      if(n===scritto) return;scritto=n;
      x.clearRect(0,0,W,H);
      if(su){stella(x,66,56,34,4,.3,'#fff6b0');stella(x,600,190,28,4,.3,'#fff6b0');stella(x,570,46,20,4,.3,'#ffffff');}
      moneta(x,108,128,76);
      scritta(x,(su?'+':'−')+n,400,126,150,...(su?['#fff36b','#ff9d00']:['#ff9a8a','#e0132b']),400);
      s.material.map.needsUpdate=true;
    };
    disegna(0);
    const p=v.m.position.clone();s.position.copy(p);scena.add(s);
    /* due importi di fila sulla stessa pedina si impilano invece di sovrapporsi */
    const piano=v.scritte||0;v.scritte=piano+1;
    const g=grande(p,.14,1.05,3),base=v.m.scale.x;
    particelle.monete(p,su);
    festa3d.onda(V(p.x,.15,p.z),su?'#ffc400':'#ff2d3f',1.4);
    tween(1900,u=>{
      disegna(Math.round(Math.abs(q)*Math.min(1,u/.32)));
      s.position.y=p.y+1+liscio(Math.min(1,u*1.6))*.9+piano*g*.65;
      const k=g*Math.max(.05,molla(Math.min(1,u*3.2))),sq=1+Math.sin(Math.min(1,u*2.5)*Math.PI*4)*.12*(1-u);
      s.scale.set(k*1.7*sq,k*.64/sq,1);
      s.material.rotation=su?0:Math.sin(u*55)*.12*Math.max(0,1-u*2);
      s.material.opacity=u<.78?1:(1-u)/.22;
      if(u<.4){
        if(su) v.m.position.y=p.y+Math.abs(Math.sin(u/.4*Math.PI*2))*.3;
        else v.m.position.x=p.x+Math.sin(u*90)*.07*(1-u/.4);
      } else {v.m.position.x=p.x;v.m.position.y=p.y;}
      v.m.scale.y=base;
    }).then(()=>{getta(s);v.scritte--;});
  }

  /* ---------- festa al passaggio dal VIA ---------- */
  let inFesta=0;
  function festa(){
    inFesta=performance.now()+2600;
    for(let k=0;k<4;k++) setTimeout(()=>festa3d.razzo(punto(0,caso(3),-.8+caso(2),2.6+Math.random()*1.5)),k*220);
    particelle.coriandoli(punto(0,-.1,-.8,1.3));particelle.pioggia(punto(0,0,-.6,.5),46);particelle.stelle(punto(0,0,-.6,.6),26,4);
    for(let k=0;k<3;k++) setTimeout(()=>festa3d.onda(punto(0,0,-.5,.2),'#ffc400',3.4,.7),k*200);
  }

  /* ---------- carte: dal mazzo allo schermo e di nuovo in fondo al mazzo ---------- */
  function faccia(m,testo){
    return tela(1050,700,(x,W,H)=>{
      x.fillStyle='#fbf6ea';x.fillRect(0,0,W,H);grana(x,W,H);
      x.strokeStyle=m.colore;x.lineWidth=26;x.strokeRect(30,30,W-60,H-60);x.lineWidth=5;x.strokeRect(62,62,W-124,H-124);
      x.textAlign='center';x.textBaseline='middle';spazia(x,'12px');x.font=`600 44px ${TESTO}`;x.fillStyle=m.colore;x.fillText(m.titolo.toUpperCase(),W/2,142);
      spazia(x,'0px');x.fillRect(W/2-60,190,120,5);
      let px=84,l;
      do{x.font=`${px}px ${TITOLI}`;l=righe(x,testo,W-220);px-=4;}while(px>36&&l.length*(px+22)>360);
      x.fillStyle=INCHIOSTRO;l.forEach((r,k)=>x.fillText(r,W/2,420+(k-(l.length-1)/2)*(px+22)));
    });
  }
  async function carta(tipo,testo,lettura){
    const m=mazzi[tipo],c=new THREE.Group();
    const fronte=new THREE.MeshBasicMaterial({map:faccia(m,testo),fog:false,transparent:true}),
      retro=new THREE.MeshBasicMaterial({map:m.dorso,fog:false,transparent:true});
    const g1=new THREE.PlaneGeometry(2.1,1.4),g2=new THREE.PlaneGeometry(2.1,1.4);g2.rotateY(Math.PI);g2.rotateZ(Math.PI);
    c.add(new THREE.Mesh(g1,fronte),new THREE.Mesh(g2,retro));
    const davanti=si=>c.children.forEach(o=>{o.renderOrder=si?12:0;o.material.depthTest=!si;});
    const sdraiata=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),m.rot).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));
    const cima=V(m.x,m.base+.385,m.z),su=V(m.x,m.base+1.3,m.z);
    /* il punto davanti alla telecamera, abbastanza lontano da starci tutta anche sul telefono */
    const schermo=()=>V(0,0,-Math.max(3.4,2.5/(.768*cam.aspect))).applyQuaternion(cam.quaternion).add(cam.position);
    inquadra({x:6.2,z:m.z*.6,r:13,phi:.55,th:0});
    c.position.copy(cima);c.quaternion.copy(sdraiata);scena.add(c);
    await tween(420,()=>{});
    await tween(380,t=>c.position.lerpVectors(cima,su,liscio(t)));
    davanti(true);
    await tween(750,t=>{const u=liscio(t);c.position.lerpVectors(su,schermo(),u);c.quaternion.slerpQuaternions(sdraiata,cam.quaternion,u);});
    await tween(lettura,()=>{c.position.copy(schermo());c.quaternion.copy(cam.quaternion);});
    /* torna accanto al mazzo, che si alza e la riceve sotto */
    const fianco=V(m.x+2.35,m.base+.03,m.z),sotto=V(m.x,m.base+.03,m.z),qa=c.quaternion.clone();
    let pa=c.position.clone();
    await tween(700,t=>{const u=liscio(t);c.position.lerpVectors(pa,fianco,u);c.position.y+=Math.sin(u*Math.PI)*.8;c.quaternion.slerpQuaternions(qa,sdraiata,u);if(t>.6) davanti(false);});
    davanti(false);
    await tween(230,t=>m.d.position.y=liscio(t)*.3);
    await tween(420,t=>c.position.lerpVectors(fianco,sotto,liscio(t)));
    await tween(230,t=>m.d.position.y=(1-liscio(t))*.3);
    scena.remove(c);for(const o of c.children){o.geometry.dispose();o.material.dispose();}
    fronte.map.dispose();
  }

  async function acquisto(i,colore){
    suCasella(i,4.4);
    const c=new THREE.Mesh(new THREE.BoxGeometry(W*.95,.05,D*.95),[0,1,2,3,4,5].map(k=>new THREE.MeshBasicMaterial(k===2?{map:facciaCasella(C[i],false)}:{color:colore})));
    scena.add(c);const a=angolo(lato(i)),p=punto(i,0,0,.12);
    await tween(820,t=>{const u=t*t;c.position.set(p.x,.12+(1-u)*5.5,p.z);c.rotation.set(0,a+(1-liscio(t))*Math.PI*4,0);c.scale.setScalar(1+Math.sin(t*Math.PI)*1.1);});
    scossa=.55;alRimbalzo(1);
    festa3d.colonna(p,colore,1.8,.62);festa3d.onda(p,colore,2.8,.8);festa3d.onda(p,'#ffffff',4.2,.9);
    particelle.stelle(p,30,3.6);particelle.coriandoli(p,70);
    for(let k=0;k<4;k++) setTimeout(()=>festa3d.fuoco(V(p.x+caso(2.6),2.4+Math.random()*1.6,p.z+caso(2.6)),k%2?colore:'#ffc400',90,2.8),k*170);
    await tween(350,t=>{const q=1+Math.sin(t*Math.PI*3)*.18*(1-t);c.scale.set(q,1,q);});
    await tween(600,()=>{});
    scena.remove(c);c.geometry.dispose();for(const m of c.material){m.map?.dispose();m.dispose();}
  }
  /* le monete volano da chi paga a chi incassa */
  async function pagamento(da,a){
    const u=pedine.get(da),v=pedine.get(a);if(!u||!v) return;
    const p0=u.m.position.clone(),p1=v.m.position.clone(),d=p0.distanceTo(p1);
    const m=p0.clone().add(p1).multiplyScalar(.5);
    inquadra({x:m.x,z:m.z,r:Math.max(8,d*1.25+5),phi:.62,th:0});
    const geo=new THREE.CylinderGeometry(.14,.14,.045,16),mat_=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffc93c).multiplyScalar(1.5)});
    const monete=Array.from({length:18},()=>{const o=new THREE.Mesh(geo,mat_);o.visible=false;scena.add(o);return {o,dx:caso(.8),dz:caso(.8),h:2+Math.random()*1.6,arrivata:false};});
    festa3d.onda(V(p0.x,.15,p0.z),0xff4a2a,1.3);
    await tween(1500,t=>monete.forEach((c,k)=>{
      const q=Math.max(0,Math.min(1,(t-k*.022)/.6));c.o.visible=q>0&&q<1;
      c.o.position.lerpVectors(p0,p1,q);const s=Math.sin(q*Math.PI);
      c.o.position.x+=c.dx*s;c.o.position.z+=c.dz*s;c.o.position.y+=.4+c.h*s;c.o.rotation.set(q*14+k,k,q*9);
      if(q>=1&&!c.arrivata){c.arrivata=true;if(k%5===0){festa3d.onda(V(p1.x,.15,p1.z),0xffc93c,1.1,.4);alRimbalzo(.5);}}
    }));
    monete.forEach(c=>scena.remove(c.o));geo.dispose();mat_.dispose();
  }
  /* all'inizio le proprieta' volano dal centro ognuna sulla sua casella */
  async function distribuzione(lista){
    panoramica();
    const geo=new THREE.BoxGeometry(.6,.03,.9);
    const tutte=lista.map(({i,colore},k)=>{
      const o=new THREE.Mesh(geo,[0,1,2,3,4,5].map(f=>new THREE.MeshBasicMaterial({color:f===2?colore:0xf3e8cc})));o.visible=false;scena.add(o);
      return {o,i,colore,k,giu:false};
    });
    const n=tutte.length,durata=1100+n*85;
    await tween(durata,t=>{
      const ms=t*durata;
      for(const c of tutte){
        const q=Math.max(0,Math.min(1,(ms-c.k*85)/850));c.o.visible=q>0;
        const p1=punto(c.i,0,0,.2);c.o.position.lerpVectors(V(0,4,0),p1,liscio(q));c.o.position.y+=Math.sin(q*Math.PI)*3;
        c.o.rotation.set((1-q)*7,angolo(lato(c.i))+(1-q)*5,0);
        if(q>=1&&!c.giu){c.giu=true;festa3d.onda(punto(c.i,0,0,.15),c.colore,1.1,.5);if(c.k%2===0) alPasso();}
      }
    });
    await tween(500,()=>{});
    for(const c of tutte){scena.remove(c.o);c.o.material.forEach(m=>m.dispose());}
    geo.dispose();
  }
  async function trionfo(){
    panoramica();await tween(300,()=>{});
    regia=true;const th=ora.th;
    for(let k=0;k<22;k++) setTimeout(()=>festa3d.razzo(V(caso(15),2.5+Math.random()*4,caso(12))),k*260);
    await tween(6000,t=>{ora.th=meta.th=th+liscio(t)*Math.PI*2;ora.r=meta.r=23.5-Math.sin(t*Math.PI)*7;});
    regia=false;
  }
  /* tiro doppio */
  function doppio(){
    for(const p of dadi.posizioni()){festa3d.colonna(p,0xffc400,.8,.3);festa3d.onda(V(p.x,.15,p.z),0xffc400,1.4);festa3d.fuoco(V(p.x,p.y+1.6,p.z),0xffc400,36,2.6);particelle.stelle(p,16,3.4);}
    scossa=.35;
  }

  let w=0,h=0,prima=performance.now(),lenti=0,fotogrammi=0;
  function disegna(t){
    requestAnimationFrame(disegna);
    const dt=Math.min(.1,(t-prima)/1000);
    /* se il dispositivo arranca si passa da soli agli effetti leggeri */
    if(!leggera&&!document.hidden&&fotogrammi<240){fotogrammi++;if(t-prima>48) lenti++;if(fotogrammi===240&&lenti>150) alLento();}
    prima=t;
    if(contenitore.clientWidth!==w||contenitore.clientHeight!==h){
      w=contenitore.clientWidth;h=contenitore.clientHeight;
      if(w&&h){renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();}
    }
    if(!w||!h) return;
    for(const a of [...attive]){
      const u=Math.min(1,(performance.now()-a.t0)/a.ms);
      if(u>=1) a.chiudi(); else a.passo(u);
    }
    const k=1-Math.exp(-dt*4*Math.max(1,velocita*.8));
    for(const c of ['x','z','r','phi']) ora[c]+=(meta[c]-ora[c])*k;
    ora.th+=Math.atan2(Math.sin(meta.th-ora.th),Math.cos(meta.th-ora.th))*k;
    /* su schermi stretti la telecamera si allontana */
    const libero=regia?0:1,r=ora.r*Math.max(1,Math.min(2.1,.95/cam.aspect))*(regia?1:mio.zoom);
    const phi=Math.min(1.36,Math.max(.03,ora.phi+mio.phi*libero)),th=ora.th+mio.th*libero;
    cam.position.set(ora.x+r*Math.sin(phi)*Math.sin(th),r*Math.cos(phi),ora.z+r*Math.sin(phi)*Math.cos(th));
    cam.lookAt(ora.x,0,ora.z);
    if(scossa>.005){cam.position.x+=(Math.random()-.5)*scossa;cam.position.y+=(Math.random()-.5)*scossa;scossa*=Math.exp(-dt*9);}
    particelle.avanza(dt);festa3d.avanza(dt);bagliore.opacity=.65+Math.sin(t/200)*.35;
    const v=pedine.get(diTurno);anello.visible=!!v;
    if(v){anello.position.set(v.m.position.x,.09,v.m.position.z);anello.scale.setScalar(1+Math.sin(t/250)*.08);}
    mappa.onda(t);prato.onda(t);
    const ora_=performance.now(),festosa=ora_<inFesta;
    LUCI.forEach((l,k)=>l.emissiveIntensity=festosa&&Math.floor(ora_/110)%3===k?1.1:.3);
    if(banconota) banconota.children[1].position.y=.85+Math.sin(t/350)*.08;
    renderer.render(scena,cam);
  }
  requestAnimationFrame(disegna);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) for(const a of [...attive]) a.chiudi();});

  return {
    sincronizza,evidenzia,costruzione,suMappa,cammina,arresta,pausa,panoramica,suCasella,mostraSoldi,raddrizza,apertura,acquisto,pagamento,distribuzione,trionfo,doppio,
    lancia:d=>{ultimoDado=String(d);suDadi(dadi.scegli());return dadi.lancia(d);},
    somma,soldi,carta,festa,
    schermo(id){
      const v=pedine.get(id);if(!v) return null;
      const p=v.m.position.clone();p.y+=.6;p.project(cam);
      const b=el.getBoundingClientRect();
      return p.z<1?{x:b.left+(p.x+1)/2*b.width,y:b.top+(1-p.y)/2*b.height}:null;
    },
    turno:id=>diTurno=id,
    velocita:v=>velocita=v,
    qualita(v){leggera=v;renderer.shadowMap.enabled=!v;scena.traverse(o=>{if(o.material) for(const m of [].concat(o.material)) m.needsUpdate=true;});renderer.setPixelRatio(v?1:Math.min(devicePixelRatio,2));w=0;}
  };
}
