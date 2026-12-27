/* Tavolo 3D, telecamera e animazioni. */
import * as THREE from '../lib/three.module.min.js';
import {C,GRUPPI} from './data.js?v=7';
import {creaPedina} from './pawns.js?v=7';
import {creaDadi} from './dice.js?v=7';
import {MODELLI,tela,compatta} from './modelli.js?v=7';
import {creaMappa} from './mappa.js?v=7';
import {legno,grana,creaParticelle} from './effetti.js?v=7';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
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
function scrivi(x,testo,cx,y,max,px,colore='#1f2440',peso=700){
  let l;
  do{x.font=`${peso} ${px}px Georgia,serif`;l=righe(x,testo,max);px-=2;}
  while(px>14&&l.some(r=>x.measureText(r).width>max));
  x.fillStyle=colore;x.textAlign='center';x.textBaseline='top';
  l.forEach((r,k)=>x.fillText(r,cx,y+k*(px+6)));
  return y+l.length*(px+6);
}
const FONDI={paese:'#ffe066',imprevisto:'#ffa366',tassa:'#e7b3ff',siepe:'#b4f58c',piazza:'#8ff0ee',locale:'#ffd1ea',arresto:'#9dbdff',visita:'#ffc14d',via:'#8cf5a8'};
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
    x.fillStyle=FONDI[c.t]||'#fffdf2';x.fillRect(0,0,w,H);
    grana(x,w,H);
    x.strokeStyle='#14102b';x.lineWidth=8;x.strokeRect(4,4,w-8,H-8);
    if(c.t==='strada'){
      x.fillStyle=GRUPPI[c.g];x.fillRect(8,8,w-16,100);x.fillStyle='#14102b';x.fillRect(8,108,w-16,6);
      scrivi(x,c.n,w/2,300,w-24,48,'#14102b',800);
      scrivi(x,c.p+' €',w/2,462,w-20,52,'#c4102e',800);
      return;
    }
    if(c.t==='visita'){scrivi(x,'Prigione',w/2+40,455,w-120,58,'#14102b',800);return;}
    const sotto=c.p?c.p+' €':c.t==='tassa'?'paga '+c.v+' €':c.t==='via'?'ritira 200 €':'';
    const nome=c.t==='via'?'VIA!':c.n;
    scrivi(x,nome,w/2,sotto?325:375,w-24,angolare?58:46,'#14102b',800);
    if(sotto) scrivi(x,sotto,w/2,462,w-20,46,'#c4102e',800);
  });
}

/* il piano sotto la mappa, con la fascia per i dadi e il titolo */
function centro(){
  return tela(2048,2048,(x,S)=>{
    const py=z=>(z/(2*META)+.5)*S;
    const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'#62d94a');g.addColorStop(1,'#d9e63a');x.fillStyle=g;x.fillRect(0,0,S,S);
    /* campi */
    const campi=['#3fc24a','#9ade2f','#f4d22c','#2fb36b','#e9a23b'];
    for(let k=0;k<46;k++){x.save();x.translate((k*397)%S,(k*631)%py(2));x.rotate((k%7-3)*.12);
      x.globalAlpha=.55;x.fillStyle=campi[k%5];x.fillRect(-120,-80,240,160);x.strokeStyle='#ffffff55';x.lineWidth=5;
      for(let r=-60;r<80;r+=30){x.beginPath();x.moveTo(-110,r);x.lineTo(110,r);x.stroke();}x.restore();}
    x.globalAlpha=1;
    x.fillStyle='#1536c9';x.fillRect(0,py(2.2),S,S-py(2.2));
    x.fillStyle='#ffd500';x.fillRect(0,py(2.2),S,18);
    x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
    x.font='italic 800 210px Georgia,serif';x.lineWidth=26;x.strokeStyle='#14102b';
    x.strokeText('SALASPERDUTA',S/2,py(4.15),S-180);x.fillStyle='#ffd500';x.fillText('SALASPERDUTA',S/2,py(4.15),S-180);
    x.font='600 34px system-ui';x.fillStyle='#ffffffcc';x.textAlign='left';x.fillText('strade ed edifici: © contributori OpenStreetMap',60,S-48);x.textAlign='center';
    grana(x,S,S);
    x.strokeStyle='#14102b';x.lineWidth=20;x.strokeRect(10,10,S-20,S-20);
  });
}

export function creaScena(contenitore,alClick,{alHover=()=>{},alRimbalzo=()=>{},alPasso=()=>{}}={}){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  contenitore.appendChild(renderer.domElement);
  const scena=new THREE.Scene();
  scena.background=tela(16,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1b1464');g.addColorStop(.45,'#7b2ff7');g.addColorStop(.75,'#ff4f8b');g.addColorStop(1,'#ffb03a');x.fillStyle=g;x.fillRect(0,0,w,h);});
  const cam=new THREE.PerspectiveCamera(42,1,.1,100);
  scena.add(new THREE.HemisphereLight(0xfff0e0,0x6a4ab0,1.35));
  scena.fog=new THREE.Fog(0xd9688a,48,100);
  const sole=new THREE.DirectionalLight(0xffc98a,2.2);sole.position.set(11,11,7);sole.castShadow=true;
  sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-12,right:12,top:12,bottom:-12});
  sole.shadow.bias=-.0005;sole.shadow.radius=4;scena.add(sole);

  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
  function mesh(geo,m,p,parent=scena){const o=new THREE.Mesh(geo,m);o.position.copy(p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}

  /* tavolo */
  mesh(new THREE.BoxGeometry(2*(META+D)+.5,.4,2*(META+D)+.5),std(0xffffff,{map:legno(),roughness:.45}),V(0,-.31,0));
  const piano=mesh(new THREE.PlaneGeometry(2*META,2*META),std(0xffffff,{map:centro()}),V(0,.02,0));
  piano.rotation.x=-Math.PI/2;piano.castShadow=false;
  const mappa=creaMappa(scena);

  /* caselle, con il loro modello 3D */
  const caselle=C.map((c,i)=>{
    const ang=i%10===0,w=ang?D:W;
    const bordo=std(0x2a1f66);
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
  const dadi=creaDadi(scena,tween,(forza,doppio)=>{scossa=Math.max(scossa,forza*(doppio?.32:.12));alRimbalzo(forza);});
  const particelle=creaParticelle(scena);

  /* ---------- telecamera ---------- */
  const ora={x:0,z:0,r:25,phi:.72,th:0},meta={...ora};
  let modo='auto';
  function inquadra(o){if(modo==='auto') Object.assign(meta,o);}
  const panoramica=()=>inquadra({x:0,z:.8,r:23.5,phi:.66,th:0});
  const suDadi=()=>inquadra({x:0,z:2.9,r:10,phi:.6,th:0});
  function suMappa(i){
    const v=i!==undefined&&mappa.pos(i);
    inquadra(v?{x:v.x,z:v.z,r:4.8,phi:.55,th:0}:{x:0,z:-1.35,r:11,phi:.5,th:0});
  }
  function suCasella(i,vicino=6.2){
    const p=punto(i,0,-.7);vicino+=2;
    inquadra({x:p.x,z:p.z,r:vicino,phi:.62,th:angolo(lato(i))});
  }
  function impostaModo(m){
    modo=m;
    if(m==='alto') Object.assign(meta,{x:0,z:0,r:24,phi:.02,th:0});
    if(m==='paese') Object.assign(meta,{x:0,z:-1.35,r:11,phi:.5,th:0});
    if(m==='auto') panoramica();
  }

  /* trascina per ruotare, rotella o pizzico per lo zoom */
  const dita=new Map();let mosso=0,dist=0;
  const el=renderer.domElement;el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);dita.set(e.pointerId,[e.clientX,e.clientY]);if(dita.size===1) mosso=0;dist=0;});
  const sotto=e=>{
    const r=el.getBoundingClientRect();
    raggio.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
    return raggio.intersectObjects(caselle)[0]?.object.userData.i;
  };
  el.addEventListener('pointerleave',()=>alHover());
  el.addEventListener('pointermove',e=>{
    const p=dita.get(e.pointerId);
    if(!p){if(e.pointerType==='mouse') alHover(sotto(e),e.clientX,e.clientY);return;}
    alHover();
    const dx=e.clientX-p[0],dy=e.clientY-p[1];dita.set(e.pointerId,[e.clientX,e.clientY]);
    mosso+=Math.abs(dx)+Math.abs(dy);
    if(mosso<8) return;
    libera();
    if(dita.size===1){meta.th-=dx*.007;meta.phi=Math.min(1.25,Math.max(.02,meta.phi-dy*.006));}
    else {
      const [a,b]=[...dita.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(dist) zoom(dist/d);dist=d;
    }
  });
  const raggio=new THREE.Raycaster();
  const su=e=>{
    if(!dita.delete(e.pointerId)) return;
    if(mosso<8&&e.type==='pointerup'){
      const i=sotto(e);if(i!==undefined) alClick(i);
    }
  };
  el.addEventListener('pointerup',su);el.addEventListener('pointercancel',su);
  let onLibera=()=>{};
  function libera(){if(modo!=='libera'){modo='libera';onLibera();}}
  function zoom(k){meta.r=Math.min(40,Math.max(4,meta.r*k));}
  el.addEventListener('wheel',e=>{e.preventDefault();libera();zoom(e.deltaY>0?1.1:.9);},{passive:false});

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
    suCasella(da,7);
    let i=da;
    for(let k=0;k<n;k++){
      const j=(i+passo+40)%40,p0=v.m.position.clone();v.i=j;const p1=posto(id,j,false);
      const r0=v.m.rotation.y,r1=verso(passo>0?i:j),dr=Math.atan2(Math.sin(r1-r0),Math.cos(r1-r0));
      suCasella(j,6.8);
      let fumo=0;const base=v.m.scale.x;
      await tween(n>14?130:250,t=>{
        v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*.62;
        v.m.rotation.y=r0+dr*t;v.m.scale.y=base*(1+Math.sin(t*Math.PI*2)*.12);
        if(t-fumo>.14&&t<.95){fumo=t;particelle.scia(v.m.position,v.colore);}
      });
      v.m.scale.y=base;alPasso();
      i=j;
    }
    riordina();suCasella(a,5.6);
    await tween(280,t=>{const s=1-Math.sin(t*Math.PI)*.25;v.m.scale.y=v.m.scale.x*s;});
  }
  async function arresta(id){
    const v=pedine.get(id);if(!v) return;
    const p0=v.m.position.clone();v.i=10;v.dentro=true;const p1=posto(id,10,true);
    suCasella(10,6.5);
    await tween(900,t=>{v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*3;v.m.rotation.y+=.2*(t<1);});
    riordina();
  }

  /* ---------- proprieta', edifici, soldi in piazza ---------- */
  const extra=new THREE.Group();scena.add(extra);
  let chiaveExtra='',costruiti={};
  async function costruzione(i){
    const l=costruiti[i];if(!l?.length) return;
    const g=l[l.length-1],s=g.scale.x,y=g.position.y;
    particelle.polvere(punto(i,0,-.9,.15));
    await tween(650,t=>{
      const k=t-1,e=1+2.7*k*k*k+1.7*k*k; // rimbalzo oltre la misura finale
      g.scale.setScalar(s*Math.max(.05,e));g.position.y=y+(1-t)*1.2;
    });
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
  let w=0,h=0,prima=performance.now();
  function disegna(t){
    requestAnimationFrame(disegna);
    const dt=Math.min(.1,(t-prima)/1000);prima=t;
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
    const r=ora.r*Math.max(1,Math.min(2.1,.95/cam.aspect));
    cam.position.set(ora.x+r*Math.sin(ora.phi)*Math.sin(ora.th),r*Math.cos(ora.phi),ora.z+r*Math.sin(ora.phi)*Math.cos(ora.th));
    cam.lookAt(ora.x,0,ora.z);
    if(scossa>.005){cam.position.x+=(Math.random()-.5)*scossa;cam.position.y+=(Math.random()-.5)*scossa;scossa*=Math.exp(-dt*9);}
    particelle.avanza(dt);bagliore.opacity=.65+Math.sin(t/200)*.35;
    const v=pedine.get(diTurno);anello.visible=!!v;
    if(v){anello.position.set(v.m.position.x,.09,v.m.position.z);anello.scale.setScalar(1+Math.sin(t/250)*.08);}
    mappa.onda(t);
    if(banconota) banconota.children[1].position.y=.85+Math.sin(t/350)*.08;
    renderer.render(scena,cam);
  }
  requestAnimationFrame(disegna);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) for(const a of [...attive]) a.chiudi();});

  return {
    sincronizza,evidenzia,costruzione,suMappa,cammina,arresta,pausa,panoramica,suDadi,suCasella,mostraSoldi,impostaModo,
    lancia:d=>{ultimoDado=String(d);return dadi.lancia(d);},
    turno:id=>diTurno=id,
    velocita:v=>velocita=v,
    onLibera:f=>onLibera=f
  };
}
