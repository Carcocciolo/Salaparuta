/* La mappa 3D di Salaparuta al centro del tabellone, con strade ed edifici veri
   (contributori OpenStreetMap). Il nord e' a destra, cosi' il paese riempie il tavolo. */
import * as THREE from '../lib/three.module.min.js';
import {C} from './data.js?v=13';
import DATI from './mappa-dati.js?v=13';
import {tela,mat,pezzo,cil,cono,box,compatta} from './modelli.js?v=13';

/* riquadro del tavolo occupato dalla mappa */
export const AREA={x0:-4.93,x1:4.93,z0:-4.93,z1:4.93};
/* rotazione (gradi) con cui le vie del tabellone riempiono un quadrato: nord verso destra */
const GIRO=110*Math.PI/180,CG=Math.cos(GIRO),SG=Math.sin(GIRO);
const ruota=(x,z)=>[x*CG-z*SG,x*SG+z*CG];
const SUOLO=.03;
const ALIAS={'Piazza Giovanni Paolo II':'Piazza Papa Giovanni Paolo II','Via Cavour':'Via Camillo Benso di Cavour'};
const nomeOsm=n=>ALIAS[n]||n;

export function creaMappa(scena){
  const mappa=new THREE.Group();scena.add(mappa);
  const VIE=C.map((c,i)=>({c,i,nome:nomeOsm(c.n)})).filter(v=>v.c.t==='strada');

  /* inquadratura: tutte le vie del tabellone piu' un margine */
  const punti=l=>{const o=[];for(let k=0;k<l.length;k+=2) o.push(ruota(l[k],l[k+1]));return o;};
  const usate=new Set(VIE.map(v=>v.nome));
  const tutti=DATI.strade.filter(s=>usate.has(s[0])).flatMap(s=>punti(s[2]));
  const xs=tutti.map(p=>p[0]),zs=tutti.map(p=>p[1]),M=22;
  const bx0=Math.min(...xs)-M,bx1=Math.max(...xs)+M,bz0=Math.min(...zs)-M,bz1=Math.max(...zs)+M;
  const scala=Math.min((AREA.x1-AREA.x0)/(bx1-bx0),(AREA.z1-AREA.z0)/(bz1-bz0));
  const cx=(AREA.x0+AREA.x1)/2,cz=(AREA.z0+AREA.z1)/2;
  const T=([x,z])=>[cx+(x-(bx0+bx1)/2)*scala,cz+(z-(bz0+bz1)/2)*scala];
  const dentro=([x,z])=>x>AREA.x0&&x<AREA.x1&&z>AREA.z0&&z<AREA.z1;
  const conv=l=>punti(l).map(T);
  const strade=DATI.strade.map(([nome,cl,l])=>({nome,cl,p:conv(l)}));

  /* ---------- terreno: campi, piazze e tutte le strade ---------- */
  const LA=AREA.x1-AREA.x0,AL=AREA.z1-AREA.z0,PX=2048/LA;
  const suolo=tela(2048,Math.round(AL*PX),(x,W,H)=>{
    const P=([a,b])=>[(a-AREA.x0)*PX,(b-AREA.z0)*PX];
    x.fillStyle='#8fdc5a';x.fillRect(0,0,W,H);
    for(let r=0;r*128<H;r++) for(let c=0;c*128<W;c++) if((r+c)%2){x.fillStyle='#9ce466';x.fillRect(c*128,r*128,128,128);}
    for(let k=0;k<900;k++){x.fillStyle=['#ffffffaa','#fff27acc','#63bf3a99'][k%3];x.beginPath();x.arc((k*397+k*k*7)%W,(k*631)%H,k%3===2?9:5,0,7);x.fill();}
    const COL={grass:'#7fd34a',park:'#5cc444',wood:'#35a847',vineyard:'#d9e45a',meadow:'#a6e65c',water:'#3fc3ff',square:'#fff0c4',pitch:'#ff9a55',playground:'#ffc44d',residential:'#ffe8ae',retail:'#ffd79a',religious:'#fff0c4',military:'#d6ddf5'};
    const ordine=['residential','vineyard','meadow','grass','park','wood','retail','religious','military','square','pitch','playground','water'];
    for(const uso of ordine) for(const [u,l] of DATI.terreni){
      if(u!==uso) continue;
      x.fillStyle=COL[u];x.strokeStyle='#ffffff99';x.lineWidth=7;x.lineJoin='round';x.beginPath();conv(l).forEach((p,k)=>x[k?'lineTo':'moveTo'](...P(p)));x.closePath();x.fill();x.stroke();
    }
    x.lineJoin=x.lineCap='round';
    for(const [colore,extra,giu] of [['#2f6b2a44',13,7],['#4a6fa8',11,0],['#ffffff',0,0]]){
      x.strokeStyle=colore;
      for(const s of strade){
        x.lineWidth=[8,17,24][s.cl]+extra;x.beginPath();
        s.p.forEach((p,k)=>{const q=P(p);x[k?'lineTo':'moveTo'](q[0],q[1]+giu);});x.stroke();
      }
    }
    /* freccia del nord */
    x.save();x.translate(W-100,H-100);x.rotate(Math.atan2(-CG,SG));x.fillStyle='#e8323c';x.beginPath();x.moveTo(55,0);x.lineTo(5,-28);x.lineTo(5,28);x.fill();
    x.font='60px "Lilita One",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('N',-28,2);x.restore();
    /* attribuzione richiesta dalla licenza dei dati */
    x.font='500 27px Fredoka,sans-serif';x.textAlign='left';x.textBaseline='middle';x.lineJoin='round';
    x.lineWidth=8;x.strokeStyle='#ffffff';x.strokeText('strade ed edifici: © contributori OpenStreetMap',30,H-30);
    x.fillStyle='#14346b';x.fillText('strade ed edifici: © contributori OpenStreetMap',30,H-30);
  });
  const piano=new THREE.Mesh(new THREE.PlaneGeometry(LA,AL),new THREE.MeshStandardMaterial({map:suolo,roughness:.95}));
  piano.rotation.x=-Math.PI/2;piano.position.set(cx,SUOLO,cz);piano.receiveShadow=true;mappa.add(piano);

  /* ---------- edifici, divisi fra le vie del tabellone ---------- */
  const distanza=(p,a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);
  };
  const segmenti=VIE.map(v=>strade.filter(s=>s.nome===v.nome).flatMap(s=>s.p.slice(1).map((b,k)=>[s.p[k],b])));
  const vuoto=()=>({muri:[],tetti:[],cMuri:[],cTetti:[]});
  const gruppi=VIE.map(vuoto),altri=vuoto(),chiese=vuoto();
  const colori=l=>l.map(c=>new THREE.Color(c));
  const MURI=colori(['#ffffff','#fff1c9','#ffe0ec','#dcf2ff','#ffe9a8']),TETTI=colori(['#ff5a47','#ff8a1f','#ff5a47','#ffc21a','#2f9bff','#ff6fa5','#e8452f']);
  const [CHIESA_MURO,CHIESA_TETTO]=colori(['#fff3b0','#8b46ff']);
  DATI.edifici.forEach(([tipo,l],n)=>{
    const p=conv(l);
    const c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]);
    if(!dentro(c)) return;
    let g=altri,min=42*scala;
    if(tipo===1) g=chiese;
    else segmenti.forEach((s,k)=>{for(const [a,b] of s){const d=distanza(c,a,b);if(d<min){min=d;g=gruppi[k];}}});
    const y=SUOLO+(tipo===1?.3:.11+(n%5)*.022),colmo=y+(tipo===1?.2:.085);
    const muro=tipo===1?CHIESA_MURO:MURI[(n*7)%MURI.length],tinta=tipo===1?CHIESA_TETTO:TETTI[(n*11+(n>>3))%TETTI.length];
    p.forEach((a,k)=>{
      const b=p[(k+1)%p.length];
      g.muri.push(a[0],SUOLO,a[1],b[0],SUOLO,b[1],b[0],y,b[1], a[0],SUOLO,a[1],b[0],y,b[1],a[0],y,a[1]);
      for(let q=0;q<6;q++) g.cMuri.push(muro.r,muro.g,muro.b);
      /* una falda per lato, fino al colmo in mezzo */
      g.tetti.push(a[0],y,a[1],c[0],colmo,c[1],b[0],y,b[1]);
      for(let q=0;q<3;q++) g.cTetti.push(tinta.r,tinta.g,tinta.b);
    });
  });
  function solido(vertici,materiale,tinte){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertici,3));
    if(tinte) geo.setAttribute('color',new THREE.Float32BufferAttribute(tinte,3));geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,materiale);m.castShadow=m.receiveShadow=true;return m;
  }
  const nuovo=(color,extra)=>new THREE.MeshStandardMaterial({color,roughness:.7,side:THREE.DoubleSide,flatShading:true,...extra});
  const dipinto=nuovo('#ffffff',{vertexColors:true,emissive:'#ffffff',emissiveIntensity:.04});
  for(const g of [altri,chiese]) mappa.add(solido(g.muri,dipinto,g.cMuri),solido(g.tetti,dipinto,g.cTetti));

  /* nastro lungo una strada, per colorarla quando viene comprata */
  function nastro(segs,largo,y,materiale){
    const v=[];
    for(const [a,b] of segs){
      if(!dentro(a)&&!dentro(b)) continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L*largo/2,nz=dx/L*largo/2,ex=dx/L*largo/3,ez=dz/L*largo/3;
      const q=[[a[0]-ex+nx,a[1]-ez+nz],[b[0]+ex+nx,b[1]+ez+nz],[b[0]+ex-nx,b[1]+ez-nz],[a[0]-ex-nx,a[1]-ez-nz]];
      for(const k of [0,1,2,0,2,3]) v.push(q[k][0],y,q[k][1]);
    }
    const m=solido(v,materiale);m.castShadow=false;return m;
  }

  /* ---------- nomi: ogni via sceglie il punto piu' libero lungo se stessa ---------- */
  const occupati=[];
  function postoNome(segs){
    let meglio=null;
    for(const [a,b] of segs){
      const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(const t of [.2,.35,.5,.65,.8]){
        const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(!dentro(p)) continue;
        const libero=Math.min(.9,...occupati.map(o=>Math.hypot((p[0]-o[0])/1.4,p[1]-o[1]))),voto=libero+Math.min(L,.6)*.25;
        if(!meglio||voto>meglio.voto) meglio={p,voto,ang:Math.atan2(b[1]-a[1],b[0]-a[0])};
      }
    }
    if(!meglio) return null;
    occupati.push(meglio.p);
    if(meglio.ang>Math.PI/2) meglio.ang-=Math.PI;
    if(meglio.ang<=-Math.PI/2) meglio.ang+=Math.PI;
    return meglio;
  }
  function etichetta(testo,x,z,ang,y,larga=.8,fondo='#fff'){
    const t=new THREE.Mesh(new THREE.PlaneGeometry(larga,larga*.17),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,map:tela(512,88,q=>{
      q.font='600 52px Fredoka,system-ui,sans-serif';q.textAlign='center';q.textBaseline='middle';
      const w=Math.min(496,q.measureText(testo).width+48),a=256-w/2,b=256+w/2;
      q.beginPath();q.moveTo(a+36,6);q.arcTo(b,6,b,78,36);q.arcTo(b,78,a,78,36);q.arcTo(a,78,a,6,36);q.arcTo(a,6,b,6,36);q.closePath();
      q.fillStyle=fondo;q.fill();q.lineWidth=7;q.strokeStyle='#14346b';q.stroke();
      q.fillStyle='#14346b';q.fillText(testo,256,45,w-30);
    })}));
    t.rotation.set(-Math.PI/2,0,-ang);t.position.set(x,y,z);t.renderOrder=2;mappa.add(t);
  }

  const vie=new Map();
  const corta=n=>n.replace(/^(Via|Viale) (Giuseppe |Giovanni |Giacomo |Antonio |Piersanti )?/,'').replace('Camillo Benso di ','').replace('Largo Madonna del ','L. ').replace('Piazza Papa Giovanni Paolo II','P. Giovanni Paolo II').replace('Piazza della ','P. ').replace(' Alighieri','');
  const ordine=VIE.map((v,k)=>k).sort((a,b)=>segmenti[a].length-segmenti[b].length);
  for(const k of ordine){
    const v=VIE[k],segs=segmenti[k],n=postoNome(segs);if(!n) continue;
    const [x,z]=n.p;
    const strada=nuovo('#ffffff',{roughness:.5}),tetti=nuovo('#ffffff');
    const linea=nastro(segs,.085,SUOLO+.012,strada);linea.visible=false;
    const case_=new THREE.Group();const coperture=solido(gruppi[k].tetti,dipinto,gruppi[k].cTetti);case_.add(solido(gruppi[k].muri,dipinto,gruppi[k].cMuri),coperture);
    mappa.add(linea,case_);
    etichetta(corta(v.nome),x,z,n.ang,SUOLO+.17);
    const bandiera=new THREE.Group();bandiera.position.set(x,0,z);bandiera.visible=false;mappa.add(bandiera);
    const colore=nuovo('#ffffff');
    cil(bandiera,.012,.012,.55,'#14102b',0,.3,0,8);box(bandiera,.22,.14,.015,colore,.11,.51,0);
    vie.set(v.i,{strada,tetti,coperture,linea,case_,bandiera,colore,x,z});
  }

  /* ---------- luoghi del paese e alberi ---------- */
  const arredo=new THREE.Group();mappa.add(arredo);
  const LUOGHI={'Municipio di Salaparuta':['Municipio','#1f55ff'],'Chiesa Parrocchiale di Santa Caterina Vergine e Martire':['Chiesa Madre','#a020f0'],'Central Bar':['Loft Central Bar','#ff1f8f']};
  for(const [nome,l] of DATI.luoghi){
    const d=LUOGHI[nome];if(!d) continue;
    const [x,z]=T(ruota(l[0],l[1]));if(!dentro([x,z])) continue;
    cil(arredo,.008,.008,.28,'#14102b',x,.18,z,6);cono(arredo,.07,.11,d[1],x,.34,z,10).rotation.x=Math.PI;
    etichetta(d[0],x,z-.1,0,.56,.68,'#ffdd33');
  }
  const chiome=['#22a845','#3cc043','#58cf3f'];
  const pianta=(x,z,k,s=1)=>{
    cil(arredo,.008,.012,.07*s,'#a86a38',x,SUOLO+.035*s,z,5);
    pezzo(arredo,new THREE.IcosahedronGeometry(.055*s,0),mat(chiome[k%3],{flatShading:true}),x,SUOLO+.11*s,z);
  };
  let quante=0;
  for(const [uso,l] of DATI.terreni){
    if(!['park','wood','vineyard','tree_row','grass','meadow'].includes(uso)) continue;
    const p=conv(l);
    for(let k=0;k<p.length;k+=2) if(dentro(p[k])) pianta(p[k][0],p[k][1],quante++,uso==='vineyard'?.75:1.15);
  }
  compatta(arredo);

  return {
    pos:i=>vie.get(i),
    aggiorna(stato){
      for(const [i,v] of vie){
        const pr=stato.props[i],c=pr&&stato.players.find(p=>p.id===pr.owner)?.color;
        v.linea.visible=v.bandiera.visible=!!c;
        /* di qualcuno: tetti tutti del suo colore */
        v.coperture.material=c?v.tetti:dipinto;
        if(c){v.tetti.color.set(c);v.tetti.emissive.set(c);v.tetti.emissiveIntensity=.3;}
        if(c){v.strada.color.set(c);v.strada.emissive.set(c);v.strada.emissiveIntensity=.55;v.colore.color.set(c);}
        /* con case e alberghi gli edifici della via crescono */
        const s=1+(pr?.houses||0)*.22;v.case_.scale.y=s;v.case_.position.y=SUOLO*(1-s);
      }
    },
    onda(t){for(const v of vie.values()) if(v.bandiera.visible) v.bandiera.position.y=Math.sin(t/300+v.x*3)*.025;}
  };
}
