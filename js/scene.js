/* Tavolo 3D, telecamera e animazioni. */
import * as THREE from '../lib/three.module.min.js';
import {C,GRUPPI} from './data.js';
import {creaPedina} from './pawns.js';
import {creaDadi} from './dice.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const lato=i=>Math.floor(i/10);
const angolo=s=>[0,-Math.PI/2,Math.PI,Math.PI/2][s];
/* coordinate di un punto relativo alla casella i: dx lungo il lato, dz verso l'esterno */
function punto(i,dx=0,dz=0,y=0){
  const k=i%10,x=(k===0?5.3:5-k)+dx,z=5.3+dz,a=angolo(lato(i));
  return V(x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a));
}
function tela(w,h,disegna){
  const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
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
const ICONE={paese:'🏘️',imprevisto:'❓',tassa:'💸',siepe:'🌿',piazza:'🧺',arresto:'👮',visita:'⛓️',via:'➡️',locale:'🍸'};
const icona=c=>c.n.startsWith('Pizzeria')?'🍕':ICONE[c.t];
const FONDI={paese:'#f7e3b5',imprevisto:'#f4cdb8',tassa:'#eadcf0',siepe:'#dcebc9',piazza:'#cfe6ea',locale:'#fbe9c0',arresto:'#c9d3ee',visita:'#f3d9b0',via:'#d5ecc4'};

function facciaCasella(c,angolare){
  const W=angolare?410:256,H=410;
  return tela(W,H,x=>{
    x.fillStyle=FONDI[c.t]||'#fbf5e6';x.fillRect(0,0,W,H);
    x.strokeStyle='#1f2440';x.lineWidth=6;x.strokeRect(3,3,W-6,H-6);
    let y=24;
    if(c.t==='strada'){
      x.fillStyle=GRUPPI[c.g];x.fillRect(6,6,W-12,92);x.fillStyle='#1f2440';x.fillRect(6,98,W-12,5);
      y=124;
      y=scrivi(x,c.n,W/2,y,W-26,44);
    } else {
      y=scrivi(x,c.t==='via'?'VIA!':c.n,W/2,y,W-30,c.t==='via'?110:42);
      x.font=(angolare?150:120)+'px serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1f2440';
      x.fillText(icona(c)||'',W/2,Math.max(y+85,235));
    }
    const sotto=c.p?c.p+' €':c.t==='tassa'?'paga '+c.v+' €':c.t==='via'?'ritira 200 €':'';
    if(sotto) scrivi(x,sotto,W/2,340,W-20,46,'#8a3b1f');
  });
}

function centro(){
  return tela(2048,2048,(x,W)=>{
    const g=x.createRadialGradient(W/2,W/2,100,W/2,W/2,W*.75);
    g.addColorStop(0,'#f3e6bd');g.addColorStop(1,'#cdbb7c');x.fillStyle=g;x.fillRect(0,0,W,W);
    /* piastrelle in stile maiolica */
    x.strokeStyle='#23479b22';x.lineWidth=5;
    for(let i=0;i<=8;i++) for(let j=0;j<=8;j++){x.beginPath();x.arc(i*256,j*256,128,0,7);x.stroke();}
    x.strokeStyle='#23479b';x.lineWidth=26;x.strokeRect(40,40,W-80,W-80);
    x.strokeStyle='#f2c53d';x.lineWidth=12;x.strokeRect(66,66,W-132,W-132);
    x.save();x.translate(W/2,W*.47);x.rotate(-.13);x.textAlign='center';x.textBaseline='middle';
    x.font='italic 700 230px Georgia,serif';x.lineWidth=22;x.strokeStyle='#fffaf0';
    x.strokeText('SALASPERDUTA',0,0,W-260);x.fillStyle='#b9532f';x.fillText('SALASPERDUTA',0,0,W-260);
    x.font='600 62px Georgia,serif';x.fillStyle='#1f2440';x.fillText('· il gioco di Salaparuta ·',0,170);
    x.restore();
  });
}

export function creaScena(contenitore,alClick){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  contenitore.appendChild(renderer.domElement);
  const scena=new THREE.Scene();
  scena.background=tela(16,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#12214f');g.addColorStop(1,'#3b66c4');x.fillStyle=g;x.fillRect(0,0,w,h);});
  const cam=new THREE.PerspectiveCamera(42,1,.1,100);
  scena.add(new THREE.HemisphereLight(0xfff4dc,0x4a4a6a,1.7));
  const sole=new THREE.DirectionalLight(0xffedc8,1.7);sole.position.set(5,11,6);sole.castShadow=true;
  sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-9,right:9,top:9,bottom:-9});
  sole.shadow.bias=-.0005;scena.add(sole);

  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
  function mesh(geo,m,p,parent=scena){const o=new THREE.Mesh(geo,m);o.position.copy(p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}

  /* legno del tavolo */
  mesh(new THREE.BoxGeometry(12.7,.4,12.7),std(0x5a3418),V(0,-.31,0));
  const piano=mesh(new THREE.PlaneGeometry(9,9),std(0xffffff,{map:centro()}),V(0,.02,0));
  piano.rotation.x=-Math.PI/2;piano.castShadow=false;

  /* caselle */
  const caselle=C.map((c,i)=>{
    const ang=i%10===0,w=ang?1.6:1;
    const bordo=std(0xbfae86);
    const sopra=std(0xffffff,{map:facciaCasella(c,ang),roughness:.85});
    const m=mesh(new THREE.BoxGeometry(w-.03,.12,1.57),[bordo,bordo,sopra,bordo,bordo,bordo],punto(i,0,0,0));
    m.rotation.y=angolo(lato(i));m.userData.i=i;m.castShadow=false;return m;
  });

  /* arredo del paese */
  function albero(x,z,s=1){
    mesh(new THREE.CylinderGeometry(.06*s,.09*s,.35*s,8),std(0x6b4a2b),V(x,.18*s,z));
    mesh(new THREE.IcosahedronGeometry(.28*s,0),std(0x6f8a3c,{flatShading:true}),V(x,.52*s,z));
  }
  function casetta(x,z,w,h,c){
    w*=.65;h*=.6;z+=.25;
    mesh(new THREE.BoxGeometry(w,h,w),std(c),V(x,h/2,z));
    mesh(new THREE.ConeGeometry(w*.8,w*.45,4),std(0xb9532f),V(x,h+w*.22,z)).rotation.y=Math.PI/4;
  }
  casetta(-2.6,-3.1,.8,.6,0xf1dfb6);casetta(-1.7,-3.4,.6,.8,0xe8c58f);casetta(2.1,-3.2,.7,.55,0xf6ead0);
  casetta(3,-2.8,.55,.5,0xd99f74);
  /* campanile */
  mesh(new THREE.BoxGeometry(.36,1,.36),std(0xf1dfb6),V(.2,.5,-3));
  mesh(new THREE.ConeGeometry(.3,.36,4),std(0x23479b),V(.2,1.18,-3)).rotation.y=Math.PI/4;
  mesh(new THREE.CircleGeometry(.1,20),std(0xfffaf0),V(.2,.8,-2.81));
  for(const [x,z,s] of [[-3.8,-2,1],[3.8,-1.6,.9],[-3.7,.2,.8],[3.7,3.6,1],[-3.6,3.5,1.1],[1.2,-3.8,.8],[-.8,-3.8,.7],[3.9,1.2,.7]]) albero(x,z,s*.7);

  /* mazzi di carte */
  [['IMPREVISTI',0xd9714a,-2.6],['COSE DI PAESE',0xe9b94a,2.6]].forEach(([n,c,x])=>{
    const m=mesh(new THREE.BoxGeometry(1.5,.18,.95),std(c),V(x,.11,-1.7));m.rotation.y=x<0?.2:-.2;
    const t=mesh(new THREE.PlaneGeometry(1.4,.85),std(0xffffff,{map:tela(420,256,q=>{q.fillStyle='#fffaf0';q.fillRect(0,0,420,256);scrivi(q,n,210,80,390,58);})}),V(0,.095,0),m);
    t.rotation.x=-Math.PI/2;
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
  const dadi=creaDadi(scena,tween);

  /* ---------- telecamera ---------- */
  const ora={x:0,z:0,r:19,phi:.72,th:0},meta={...ora};
  let modo='auto';
  function inquadra(o){if(modo==='auto') Object.assign(meta,o);}
  const panoramica=()=>inquadra({x:0,z:.6,r:18.5,phi:.66});
  const suDadi=()=>inquadra({x:0,z:1.3,r:8.5,phi:.62,th:0});
  function suCasella(i,vicino=6.2){
    const p=punto(i,0,-1);vicino+=1;
    inquadra({x:p.x,z:p.z,r:vicino,phi:.62,th:angolo(lato(i))});
  }
  function impostaModo(m){
    modo=m;
    if(m==='alto') Object.assign(meta,{x:0,z:0,r:19,phi:.02,th:0});
    if(m==='auto') panoramica();
  }

  /* trascina per ruotare, rotella o pizzico per lo zoom */
  const dita=new Map();let mosso=0,dist=0;
  const el=renderer.domElement;el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);dita.set(e.pointerId,[e.clientX,e.clientY]);if(dita.size===1) mosso=0;dist=0;});
  el.addEventListener('pointermove',e=>{
    const p=dita.get(e.pointerId);if(!p) return;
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
      const r=el.getBoundingClientRect();
      raggio.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
      const h=raggio.intersectObjects(caselle)[0];if(h) alClick(h.object.userData.i);
    }
  };
  el.addEventListener('pointerup',su);el.addEventListener('pointercancel',su);
  let onLibera=()=>{};
  function libera(){if(modo!=='libera'){modo='libera';onLibera();}}
  function zoom(k){meta.r=Math.min(30,Math.max(4,meta.r*k));}
  el.addEventListener('wheel',e=>{e.preventDefault();libera();zoom(e.deltaY>0?1.1:.9);},{passive:false});

  /* ---------- pedine ---------- */
  const pedine=new Map(); // id -> {m,i}
  function posto(id,i,prigione){
    const qui=[...pedine].filter(([k,v])=>v.i===i&&v.m.visible&&!!v.dentro===!!prigione).map(([k])=>k);
    const k=Math.max(0,qui.indexOf(id)),n=qui.length;
    let dx=0,dz=i%10?.42:.1;
    if(n>1){const col=i%10?2:3;dx=((k%col)-(col-1)/2)*(i%10?.46:.5);dz+=(Math.floor(k/col)-(Math.ceil(n/col)-1)/2)*.36;}
    if(i===10){if(prigione){dx=dx*.6+.25;dz=dz*.6-.25;} else {dx=dx*.8-.1;dz=dz*.6+.52;}}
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
      await tween(n>14?120:230,t=>{
        v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*.55;
        v.m.rotation.y=r0+dr*t;
      });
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
  let chiaveExtra='';
  function edificio(p,albergo,ang){
    const g=new THREE.Group();g.position.copy(p);g.rotation.y=ang;extra.add(g);
    const w=albergo?.55:.17,h=albergo?.3:.15;
    mesh(new THREE.BoxGeometry(w,h,.22),std(albergo?0xc0392b:0x2e8b57),V(0,h/2,0),g);
    const geo=new THREE.CylinderGeometry(.13,.13,w+.02,3);geo.rotateZ(Math.PI/2);geo.rotateX(-Math.PI/2);
    mesh(geo,std(albergo?0x7d241b:0x1d5c39),V(0,h+.06,0),g);
    return g;
  }
  let banconota=null;
  function mostraSoldi(q){
    if(banconota){scena.remove(banconota);banconota=null;}
    if(!q) return;
    banconota=new THREE.Group();banconota.position.copy(punto(20,.28,-.25,.1));scena.add(banconota);
    const faccia=tela(256,140,x=>{x.fillStyle='#7fb8e8';x.fillRect(0,0,256,140);x.strokeStyle='#1d5c8f';x.lineWidth=10;x.strokeRect(8,8,240,124);scrivi(x,q+' €',128,30,220,76,'#10385c');});
    const b=mesh(new THREE.BoxGeometry(.75,.02,.42),std(0xffffff,{map:faccia}),V(0,.02,0),banconota);b.rotation.y=.5;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:faccia,depthTest:false}));s.position.y=.85;s.scale.set(.7,.38,1);banconota.add(s);
  }
  function aggiornaExtra(stato){
    const chiave=JSON.stringify([stato.props,stato.players.map(p=>p.color)]);
    if(chiave===chiaveExtra) return;chiaveExtra=chiave;
    extra.clear();
    for(const [k,pr] of Object.entries(stato.props)){
      const i=+k,a=angolo(lato(i)),col=stato.players.find(p=>p.id===pr.owner)?.color||'#000';
      const t=mesh(new THREE.BoxGeometry(.9,.07,.14),std(col),punto(i,0,.87,.02),extra);t.rotation.y=a;
      if(pr.mort){const v=mesh(new THREE.BoxGeometry(.95,.02,1.5),std(0x333340,{transparent:true,opacity:.55}),punto(i,0,0,.08),extra);v.rotation.y=a;}
      if(pr.houses===5) edificio(punto(i,0,-.6,.06),true,a);
      else for(let n=0;n<pr.houses;n++) edificio(punto(i,-.33+n*.22,-.6,.06),false,a);
    }
  }

  let ultimoDado='';
  function sincronizza(stato){
    const vivi=stato.players.filter(p=>!p.out&&stato.phase!=='order'&&stato.phase!=='lobby');
    for(const [id,v] of pedine) if(!vivi.some(p=>p.id===id)){scena.remove(v.m);pedine.delete(id);}
    for(const p of vivi){
      let v=pedine.get(p.id);
      if(v&&v.chiave!==p.pawn+p.color){scena.remove(v.m);v=null;}
      if(!v){v={m:creaPedina(p.pawn,p.color),chiave:p.pawn+p.color};scena.add(v.m);pedine.set(p.id,v);}
      v.i=p.pos;v.dentro=p.inJail;
    }
    riordina();aggiornaExtra(stato);mostraSoldi(stato.persi);
    if(String(stato.dice)!==ultimoDado){ultimoDado=String(stato.dice);dadi.mostra(stato.dice);}
  }

  /* anello sotto la pedina di turno */
  const anello=mesh(new THREE.TorusGeometry(.38,.035,8,32),std(0xf2c53d,{emissive:0x8a6a00}),V());
  anello.rotation.x=Math.PI/2;anello.visible=false;let diTurno=null;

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
    const v=pedine.get(diTurno);anello.visible=!!v;
    if(v){anello.position.set(v.m.position.x,.09,v.m.position.z);anello.scale.setScalar(1+Math.sin(t/250)*.08);}
    if(banconota) banconota.children[1].position.y=.85+Math.sin(t/350)*.08;
    renderer.render(scena,cam);
  }
  requestAnimationFrame(disegna);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) for(const a of [...attive]) a.chiudi();});

  return {
    sincronizza,cammina,arresta,pausa,panoramica,suDadi,suCasella,mostraSoldi,impostaModo,
    lancia:d=>{ultimoDado=String(d);return dadi.lancia(d);},
    turno:id=>diTurno=id,
    velocita:v=>velocita=v,
    onLibera:f=>onLibera=f
  };
}
