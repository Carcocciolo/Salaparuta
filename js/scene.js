/* Tavolo 3D, mappa OpenStreetMap di Salaparuta, telecamera e animazioni. */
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
    /* sottile cornice interna */
    x.strokeStyle='#1f244022';x.lineWidth=3;x.strokeRect(12,12,W-24,H-24);
    x.strokeStyle='#1f2440';x.lineWidth=6;x.strokeRect(3,3,W-6,H-6);
    let y=24;
    if(c.t==='strada'){
      x.fillStyle=GRUPPI[c.g];x.fillRect(6,6,W-12,92);
      /* riflesso lucido sulla fascia colore */
      const lg=x.createLinearGradient(0,6,0,98);
      lg.addColorStop(0,'#ffffff44');lg.addColorStop(1,'#00000022');
      x.fillStyle=lg;x.fillRect(6,6,W-12,92);
      x.fillStyle='#1f2440';x.fillRect(6,98,W-12,5);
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

/* Mappa reale di Salaparuta (TP) tramite OpenStreetMap al centro del tabellone */
function lon2tile(lon,z){return (lon+180)/360*Math.pow(2,z);}
function lat2tile(lat,z){return (1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*Math.pow(2,z);}

function disegnaCorniceCentro(x,W,hasOsm){
  /* cornice maiolica siciliana */
  if(!hasOsm){
    const g=x.createRadialGradient(W/2,W/2,100,W/2,W/2,W*.75);
    g.addColorStop(0,'#f3e6bd');g.addColorStop(1,'#cdbb7c');x.fillStyle=g;x.fillRect(0,0,W,W);
    x.strokeStyle='#23479b22';x.lineWidth=5;
    for(let i=0;i<=8;i++) for(let j=0;j<=8;j++){x.beginPath();x.arc(i*256,j*256,128,0,7);x.stroke();}
  } else {
    /* leggero velo pergamena caldo per integrare la mappa col legno e le caselle */
    x.fillStyle='rgba(243,230,189,0.20)';
    x.fillRect(0,0,W,W);
  }
  /* vignettatura leggera sui bordi */
  const vg=x.createRadialGradient(W/2,W/2,W*0.30,W/2,W/2,W*0.66);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(31,36,64,0.34)');
  x.fillStyle=vg;x.fillRect(0,0,W,W);

  x.strokeStyle='#23479b';x.lineWidth=34;x.strokeRect(34,34,W-68,W-68);
  x.strokeStyle='#f2c53d';x.lineWidth=14;x.strokeRect(62,62,W-124,W-124);
  x.strokeStyle='#b9532f';x.lineWidth=6;x.strokeRect(82,82,W-164,W-164);

  /* rosa dei venti */
  x.save();x.translate(W-210,W-210);
  x.fillStyle='rgba(255,250,240,0.88)';
  x.beginPath();x.arc(0,0,84,0,Math.PI*2);x.fill();
  x.strokeStyle='#1f2440';x.lineWidth=5;x.stroke();
  for(let k=0;k<4;k++){
    x.save();x.rotate(k*Math.PI/2);
    x.fillStyle=k===0?'#b9532f':'#23479b';
    x.beginPath();x.moveTo(0,-66);x.lineTo(16,0);x.lineTo(0,-10);x.closePath();x.fill();
    x.fillStyle='#f2c53d';
    x.beginPath();x.moveTo(0,-66);x.lineTo(-16,0);x.lineTo(0,-10);x.closePath();x.fill();
    x.restore();
  }
  x.font='bold 28px Georgia,serif';x.fillStyle='#1f2440';x.textAlign='center';x.textBaseline='middle';
  x.fillText('N',0,-74);
  x.restore();

  /* etichetta principale */
  x.save();x.translate(W/2,W*.48);x.rotate(-.11);x.textAlign='center';x.textBaseline='middle';
  x.font='italic 700 200px Georgia,serif';x.lineWidth=26;x.strokeStyle='rgba(255,250,240,0.92)';
  x.strokeText('SALASPERDUTA',0,0,W-300);
  x.fillStyle='#b9532f';x.fillText('SALASPERDUTA',0,0,W-300);
  x.font='700 58px Georgia,serif';x.lineWidth=14;x.strokeStyle='rgba(255,250,240,0.92)';
  x.strokeText('· Salaparuta (TP) ·',0,152);
  x.fillStyle='#1f2440';x.fillText('· Salaparuta (TP) ·',0,152);
  x.restore();

  if(hasOsm){
    x.font='bold 26px sans-serif';x.textAlign='left';x.textBaseline='bottom';
    x.fillStyle='rgba(255,250,240,0.85)';x.fillRect(96,W-140,470,40);
    x.fillStyle='#1f2440';x.fillText('© OpenStreetMap contributors',108,W-108);
  }
}

function centro(){
  const W=2048;
  const c=document.createElement('canvas');c.width=W;c.height=W;
  const x=c.getContext('2d');
  disegnaCorniceCentro(x,W,false);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;

  /* Caricamento asincrono dei tasselli OpenStreetMap centrati su Salaparuta TP */
  const lat=37.7568,lon=12.9718,zoom=16;
  const txC=Math.floor(lon2tile(lon,zoom)),tyC=Math.floor(lat2tile(lat,zoom));
  const grid=3; // 3x3 tiles -> 768x768 scalati su 2048x2048
  const tileSize=W/grid;
  const mapLayer=document.createElement('canvas');mapLayer.width=W;mapLayer.height=W;
  const mx=mapLayer.getContext('2d');
  let caricati=0;
  for(let dx=-1;dx<=1;dx++){
    for(let dy=-1;dy<=1;dy++){
      const img=new Image();
      img.crossOrigin='anonymous';
      const gx=dx+1,gy=dy+1;
      img.onload=()=>{
        mx.drawImage(img,gx*tileSize,gy*tileSize,tileSize+1,tileSize+1);
        caricati++;
        if(caricati===1||caricati===grid*grid){
          x.clearRect(0,0,W,W);
          x.drawImage(mapLayer,0,0,W,W);
          disegnaCorniceCentro(x,W,true);
          tex.needsUpdate=true;
        }
      };
      img.src=`https://tile.openstreetmap.org/${zoom}/${txC+dx}/${tyC+dy}.png`;
    }
  }
  return tex;
}

export function creaScena(contenitore,alClick){
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  contenitore.appendChild(renderer.domElement);
  const scena=new THREE.Scene();
  scena.background=tela(16,512,(x,w,h)=>{
    const g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#0f1d45');g.addColorStop(0.6,'#284b96');g.addColorStop(1,'#4c7bd9');
    x.fillStyle=g;x.fillRect(0,0,w,h);
  });
  const cam=new THREE.PerspectiveCamera(42,1,.1,100);
  scena.add(new THREE.HemisphereLight(0xfff4dc,0x4a4a6a,1.65));
  const sole=new THREE.DirectionalLight(0xffedc8,1.85);sole.position.set(5,12,6);sole.castShadow=true;
  sole.shadow.mapSize.set(2048,2048);Object.assign(sole.shadow.camera,{left:-9,right:9,top:9,bottom:-9});
  sole.shadow.bias=-.0005;scena.add(sole);

  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
  function mesh(geo,m,p,parent=scena){const o=new THREE.Mesh(geo,m);o.position.copy(p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}

  /* legno del tavolo con cornice dorata */
  mesh(new THREE.BoxGeometry(12.9,.42,12.9),std(0x4b2a12,{roughness:.55}),V(0,-.32,0));
  mesh(new THREE.BoxGeometry(12.55,.04,12.55),std(0xc89d3c,{metalness:.35,roughness:.38}),V(0,-.10,0));
  const piano=mesh(new THREE.PlaneGeometry(9,9),std(0xffffff,{map:centro(),roughness:.88}),V(0,.02,0));
  piano.rotation.x=-Math.PI/2;piano.castShadow=false;

  /* caselle */
  const caselle=C.map((c,i)=>{
    const ang=i%10===0,w=ang?1.6:1;
    const bordo=std(0xbfae86);
    const sopra=std(0xffffff,{map:facciaCasella(c,ang),roughness:.82});
    const m=mesh(new THREE.BoxGeometry(w-.03,.12,1.57),[bordo,bordo,sopra,bordo,bordo,bordo],punto(i,0,0,0));
    m.rotation.y=angolo(lato(i));m.userData.i=i;m.castShadow=false;return m;
  });

  /* Mappa 3D reale di Salaparuta (OpenStreetMap via Overpass API) + marker proprietà */
  const OSM_LAT = 37.7568, OSM_LON = 12.9718, OSM_ZOOM = 16;
  const MAP_SIZE = 9;
  const nTiles = Math.pow(2, OSM_ZOOM);
  const txC = Math.floor(lon2tile(OSM_LON, OSM_ZOOM));
  const tyC = Math.floor(lat2tile(OSM_LAT, OSM_ZOOM));
  const tileLeft = txC - 1, tileRight = txC + 2;
  const tileTop = tyC - 1, tileBottom = tyC + 2;
  const lonMin = tileLeft / nTiles * 360 - 180;
  const lonMax = tileRight / nTiles * 360 - 180;
  const tile2lat = y => { const n = Math.PI - 2 * Math.PI * y / nTiles; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); };
  const latMax = tile2lat(tileTop), latMin = tile2lat(tileBottom);

  function ll2xz(lat, lon) {
    const u = (lon - lonMin) / (lonMax - lonMin);
    const v = (latMax - lat) / (latMax - latMin);
    return [(u - 0.5) * MAP_SIZE, (v - 0.5) * MAP_SIZE];
  }

  const osmGroup = new THREE.Group();
  scena.add(osmGroup);
  let osmGrow = 0;

  async function caricaEdificiOSM() {
    try {
      const q = `[out:json][timeout:12];way["building"](${latMin.toFixed(5)},${lonMin.toFixed(5)},${latMax.toFixed(5)},${lonMax.toFixed(5)});out geom;`;
      const res = await fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q));
      if (!res.ok) return;
      const data = await res.json();
      const bMatBase = std(0xe8e2d5, { roughness: 0.72, metalness: 0.05 });
      const bMatAccent = std(0xd8cfbe, { roughness: 0.68, metalness: 0.08 });
      const roofLineMat = new THREE.LineBasicMaterial({ color: 0x1f2440, transparent: true, opacity: 0.25 });

      for (const el of data.elements || []) {
        if (!el.geometry || el.geometry.length < 3) continue;
        const pts = el.geometry.map(g => ll2xz(g.lat, g.lon));
        const shape = new THREE.Shape();
        pts.forEach(([px, pz], idx) => {
          if (idx === 0) shape.moveTo(px, -pz);
          else shape.lineTo(px, -pz);
        });
        shape.closePath();

        const levels = parseFloat(el.tags && (el.tags['building:levels'] || el.tags.levels)) || 0;
        const hRaw = parseFloat(el.tags && el.tags.height) || (levels > 0 ? levels * 3.2 : (6 + (el.id % 5) * 1.4));
        const height = Math.max(0.12, Math.min(0.65, hRaw * 0.022));

        const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(geo, (el.id % 3 === 0 ? bMatAccent : bMatBase));
        m.position.y = 0.025;
        m.castShadow = true;
        m.receiveShadow = true;
        osmGroup.add(m);
      }
      osmGroup.scale.y = 0.01;
      osmGrow = 0.01;
    } catch (_) {
      /* fallback silenzioso: resta la mappa 2D OpenStreetMap se offline */
    }
  }
  caricaEdificiOSM();

  /* Coordinate indicative delle proprietà sulla mappa di Salaparuta */
  const pinGroup = new THREE.Group();
  scena.add(pinGroup);
  const pinAnelli = [];
  function coordProprieta(i) {
    const k = i % 10, s = lato(i);
    const t = (k / 10 - 0.5) * 6.4;
    const off = 3.1;
    if (s === 0) return [t, off];
    if (s === 1) return [-off, t];
    if (s === 2) return [-t, -off];
    return [off, -t];
  }

  /* lampioni d'epoca agli angoli della piazza centrale */
  function lampione(x, z) {
    mesh(new THREE.CylinderGeometry(.02, .028, .55, 8), std(0x2a2d34, { metalness: .6, roughness: .4 }), V(x, .275, z));
    mesh(new THREE.SphereGeometry(.065, 10, 8), std(0xfff1b5, { emissive: 0xffd35c, emissiveIntensity: 1.0 }), V(x, .58, z));
  }
  for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) lampione(x, z);

  /* mazzi di carte impilati */
  [['IMPREVISTI',0xd9714a,-2.65],['COSE DI PAESE',0xe9b94a,2.65]].forEach(([n,c,x])=>{
    const m=mesh(new THREE.BoxGeometry(1.52,.22,.96),std(c),V(x,.13,-1.65));m.rotation.y=x<0?.22:-.22;
    const t=mesh(new THREE.PlaneGeometry(1.42,.86),std(0xffffff,{map:tela(420,256,q=>{
      q.fillStyle='#fffaf0';q.fillRect(0,0,420,256);
      q.strokeStyle='#1f2440';q.lineWidth=8;q.strokeRect(10,10,400,236);
      scrivi(q,n,210,80,380,56);
    })}),V(0,.115,0),m);
    t.rotation.x=-Math.PI/2;
  });

  /* lucciole / particelle atmosferiche leggere */
  const pCount=48;
  const pGeo=new THREE.BufferGeometry();
  const pPos=new Float32Array(pCount*3);
  for(let i=0;i<pCount;i++){
    pPos[i*3]=(Math.random()-0.5)*11;
    pPos[i*3+1]=0.4+Math.random()*3.2;
    pPos[i*3+2]=(Math.random()-0.5)*11;
  }
  pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
  const particelle=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0xffe28a,size:0.09,transparent:true,opacity:0.75}));
  scena.add(particelle);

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
  const verso=i=>angolo(lato(i))+Math.PI;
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
        v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*.58;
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
    await tween(900,t=>{v.m.position.lerpVectors(p0,p1,t);v.m.position.y+=Math.sin(t*Math.PI)*3.2;v.m.rotation.y+=.22*(t<1);});
    riordina();
  }

  /* ---------- proprieta', edifici, soldi in piazza ---------- */
  const extra=new THREE.Group();scena.add(extra);
  let chiaveExtra='';
  function edificio(p,albergo,ang){
    const g=new THREE.Group();g.position.copy(p);g.rotation.y=ang;extra.add(g);
    const w=albergo?.56:.18,h=albergo?.32:.16;
    mesh(new THREE.BoxGeometry(w,h,.23),std(albergo?0xc0392b:0x2e8b57),V(0,h/2,0),g);
    const geo=new THREE.CylinderGeometry(.135,.135,w+.02,3);geo.rotateZ(Math.PI/2);geo.rotateX(-Math.PI/2);
    mesh(geo,std(albergo?0x7d241b:0x1d5c39),V(0,h+.065,0),g);
    /* finestrina luminosa */
    const fin=std(0xffe599,{emissive:0xffb84d,emissiveIntensity:.6});
    mesh(new THREE.BoxGeometry(w*.35,h*.3,.02),fin,V(0,h*.55,.12),g);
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
      /* pin 3D sulla mappa centrale per visualizzare le proprietà acquistate */
      const [px, pz] = coordProprieta(i);
      const pinH = pr.houses === 5 ? 0.62 : 0.28 + pr.houses * 0.08;
      const pin = new THREE.Group();
      pin.position.set(px * 0.85, 0.04, pz * 0.85);
      mesh(new THREE.CylinderGeometry(0.018, 0.018, pinH, 8), std(col, { emissive: col, emissiveIntensity: 0.25 }), V(0, pinH / 2, 0), pin);
      mesh(new THREE.SphereGeometry(pr.houses === 5 ? 0.13 : 0.095, 14, 12), std(col, { emissive: col, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.2 }), V(0, pinH + 0.06, 0), pin);
      extra.add(pin);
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

  /* anello luminoso sotto la pedina di turno */
  const anello=mesh(new THREE.TorusGeometry(.39,.04,10,32),std(0xf2c53d,{emissive:0xd49b00,emissiveIntensity:.8}),V());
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
    const r=ora.r*Math.max(1,Math.min(2.1,.95/cam.aspect));
    cam.position.set(ora.x+r*Math.sin(ora.phi)*Math.sin(ora.th),r*Math.cos(ora.phi),ora.z+r*Math.sin(ora.phi)*Math.cos(ora.th));
    cam.lookAt(ora.x,0,ora.z);
    const v=pedine.get(diTurno);anello.visible=!!v;
    if(v){
      anello.position.set(v.m.position.x,.09,v.m.position.z);
      anello.scale.setScalar(1+Math.sin(t/220)*.1);
      anello.rotation.z=t*0.0012;
    }
    if(banconota){
      banconota.children[0].rotation.y=.5+Math.sin(t/600)*.12;
      banconota.children[1].position.y=.85+Math.sin(t/350)*.09;
    }
    if (osmGrow > 0 && osmGrow < 1) { osmGrow = Math.min(1, osmGrow + dt * 1.4); osmGroup.scale.y = 1 - Math.pow(1 - osmGrow, 3); }
    particelle.rotation.y=t*0.00004;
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
