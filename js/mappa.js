/* La mappa 3D di Salaparuta al centro del tabellone.
   Le posizioni delle vie sono quelle reali (dati OpenStreetMap, da distanzechilometriche.net);
   forma delle strade ed edifici sono stilizzati. */
import * as THREE from '../lib/three.module.min.js';
import {C} from './data.js?v=6';
import {tegole} from './effetti.js?v=6';
import {tela,mat,box,tetto,cil,sfera,pezzo,compatta} from './modelli.js?v=6';

const COORD={
 'Via Trieste':[37.7591,13.0094],'Via Torino':[37.7601,13.0127],'Via Lombardia':[37.7554,13.0091],
 'Via Sardegna':[37.7561,13.0067],'Via Calabria':[37.7538,13.0099],'Via Dante Alighieri':[37.7559,13.0096],
 'Via Giovanni Pascoli':[37.7566,13.0105],'Via Giacomo Leopardi':[37.7556,13.0093],'Via Giuseppe Mazzini':[37.7594,13.0068],
 'Via Giuseppe Garibaldi':[37.7589,13.0067],'Via Cavour':[37.7585,13.0066],'Viale Ugo Foscolo':[37.7568,13.0108],
 'Viale Giovanni Verga':[37.7572,13.0113],'Viale Giosuè Carducci':[37.7563,13.0102],'Via Antonio Gramsci':[37.7541,13.0127],
 'Via Piersanti Mattarella':[37.7545,13.0120],'Viale Aldo Moro':[37.7568,13.0132],'Largo Madonna del Piraino':[37.7617,13.0122],
 'Piazza Giovanni Paolo II':[37.7531,13.0081],'Piazza della Ricostruzione':[37.7549,13.0076],
 'Viale Regione Siciliana':[37.7580,13.0051],'Via Roma':[37.7608,13.0104]
};
export const AREA={x:4.25,z0:-4.4,z1:1.7};

/* dalle coordinate al tavolo, poi si distanziano le vie troppo vicine (nord in alto) */
function posizioni(){
  const l=C.map((c,i)=>({c,i,ll:COORD[c.n]})).filter(v=>v.ll);
  const lat=l.map(v=>v.ll[0]),lon=l.map(v=>v.ll[1]);
  const tra=(v,a,b,c,d)=>c+(v-a)/(b-a)*(d-c);
  for(const v of l){
    v.x=v.x0=tra(v.ll[1],Math.min(...lon),Math.max(...lon),-AREA.x+.6,AREA.x-.6);
    v.z=v.z0=tra(v.ll[0],Math.max(...lat),Math.min(...lat),AREA.z0+.4,AREA.z1-.4);
  }
  for(let giro=0;giro<300;giro++){
    for(const a of l) for(const b of l){
      if(a===b) continue;
      const dx=(b.x-a.x)/1.5,dz=(b.z-a.z)/1.05,d=Math.hypot(dx,dz)||.01;
      if(d<1){const s=(1-d)*.12;a.x-=dx/d*s*1.5;a.z-=dz/d*s;b.x+=dx/d*s*1.5;b.z+=dz/d*s;}
    }
    for(const v of l){
      v.x=Math.max(-AREA.x+.6,Math.min(AREA.x-.6,v.x+(v.x0-v.x)*.004));
      v.z=Math.max(AREA.z0+.4,Math.min(AREA.z1-.4,v.z+(v.z0-v.z)*.004));
    }
  }
  return l;
}

export function creaMappa(scena){
  const mappa=new THREE.Group();scena.add(mappa);
  const l=posizioni(),vie=new Map();

  /* collegamenti fra vie vicine (albero minimo), cosi' il paese e' tutto unito */
  const base=new THREE.Group();mappa.add(base);
  const dentro=[l[0]],fuori=l.slice(1);
  while(fuori.length){
    let m=null;
    for(const a of dentro) for(const b of fuori){const d=Math.hypot(a.x-b.x,a.z-b.z);if(!m||d<m.d) m={a,b,d};}
    const s=box(base,m.d,.03,.11,'#5d6b8a',(m.a.x+m.b.x)/2,.04,(m.a.z+m.b.z)/2);
    s.rotation.y=-Math.atan2(m.b.z-m.a.z,m.b.x-m.a.x);
    dentro.push(m.b);fuori.splice(fuori.indexOf(m.b),1);
  }
  /* ulivi sparsi nelle zone libere */
  for(let k=0,fatti=0;k<400&&fatti<34;k++){
    const x=((k*73)%101/100-.5)*2*AREA.x,z=AREA.z0+((k*47)%97/96)*(AREA.z1-AREA.z0);
    if(l.some(v=>Math.abs(v.x-x)<.8&&Math.abs(v.z-z)<.55)) continue;
    fatti++;cil(base,.025,.035,.12,'#7a4a22',x,.08,z,6);
    pezzo(base,new THREE.IcosahedronGeometry(.11,0),mat(k%2?'#18a84a':'#7cc61f',{flatShading:true}),x,.2,z);
  }
  compatta(base,false);

  const muri=['#fff1c9','#ffd27a','#ffb59e','#bfeee6','#fffaf0'];
  for(const v of l){
    const g=new THREE.Group();g.position.set(v.x,0,v.z);mappa.add(g);
    const strada=new THREE.MeshStandardMaterial({color:'#39425e',roughness:.6});
    const tetti=new THREE.MeshStandardMaterial({color:'#d9603b',roughness:.6,map:tegole()});
    const piazza=/^(Piazza|Largo)/.test(v.c.n);
    box(g,1.25,.05,piazza?.46:.24,strada,0,.055,0);
    const case_=piazza?[[-.5,-.34],[.5,-.34],[-.55,.34]]:[[-.42,-.23],[-.14,-.23],[.14,-.23],[.42,-.23],[-.28,.23],[.28,.23]];
    case_.forEach(([x,z],k)=>{
      const h=.16+((v.i*3+k*5)%4)*.045;
      box(g,.2,h,.18,muri[(v.i+k)%5],x,h/2+.03,z);tetto(g,.22,.22,.09,tetti,x,h+.03,z);
    });
    if(piazza){cil(g,.09,.11,.08,'#cfd8ee',0,.11,0);sfera(g,.045,'#00c8ff',0,.19,0);}
    compatta(g,false);
    /* nome scritto sulla strada */
    const nome=v.c.n.replace(/^(Via|Viale) (Giuseppe |Giovanni |Giacomo |Antonio |Piersanti )?/,'').replace('Madonna del ','').replace('Giovanni Paolo II','G. Paolo II').replace('Piazza della ','P. ').replace('Alighieri','');
    const t=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.22),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,map:tela(512,96,q=>{
      q.font='800 62px system-ui,sans-serif';q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';
      q.lineWidth=14;q.strokeStyle='#14102b';q.strokeText(nome.trim(),256,50,496);q.fillStyle='#fff';q.fillText(nome.trim(),256,50,496);
    })}));
    t.rotation.x=-Math.PI/2;t.position.set(0,.09,.02);t.renderOrder=2;g.add(t);
    /* bandierina, visibile solo se la via ha un padrone */
    const bandiera=new THREE.Group();g.add(bandiera);bandiera.visible=false;
    const colore=new THREE.MeshStandardMaterial({color:'#fff',roughness:.4});
    cil(bandiera,.018,.018,.7,'#fffaf0',.66,.4,0,8);box(bandiera,.28,.18,.02,colore,.8,.65,0);
    vie.set(v.i,{g,strada,tetti,bandiera,colore,x:v.x,z:v.z});
  }
  return {
    pos:i=>vie.get(i),
    aggiorna(stato){
      for(const [i,v] of vie){
        const pr=stato.props[i],c=pr&&stato.players.find(p=>p.id===pr.owner)?.color;
        v.strada.color.set(c||'#39425e');v.strada.emissive.set(c||'#000');v.strada.emissiveIntensity=c?.35:0;
        v.tetti.color.set(c||'#d9603b');v.bandiera.visible=!!c;if(c) v.colore.color.set(c);
        v.g.scale.y=pr?.houses?1+pr.houses*.18:1;
      }
    },
    onda(t){for(const v of vie.values()) if(v.bandiera.visible) v.bandiera.position.y=Math.sin(t/300+v.x*3)*.03;}
  };
}
