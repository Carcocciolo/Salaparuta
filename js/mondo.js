/* Modelli 3D delle caselle speciali e mappa di Salaparuta al centro. */
import * as THREE from '../lib/three.module.min.js';
import {C,GRUPPI} from './data.js?v=13';

const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.55});
function M(g,geo,c,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat(c));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
const B=(g,w,h,d,c,x=0,y=0,z=0)=>M(g,new THREE.BoxGeometry(w,h,d),c,x,y+h/2,z);
const Cil=(g,r,h,c,x=0,y=0,z=0,s=16,r2=r)=>M(g,new THREE.CylinderGeometry(r,r2,h,s),c,x,y+h/2,z);
const Palla=(g,r,c,x,y,z)=>M(g,new THREE.IcosahedronGeometry(r,1),c,x,y,z);
function scritta(testo,fondo,w=.6,h=.15){
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
  x.fillStyle=fondo;x.fillRect(0,0,512,128);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  x.font='700 72px Georgia,serif';x.fillText(testo,256,68,490);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
}
function insegna(g,testo,fondo,y,z){const s=scritta(testo,fondo);s.position.set(0,y,z);g.add(s);}
function locale(g,muro,tenda,nome){
  B(g,.62,.34,.28,muro,0,0,-.12);B(g,.68,.05,.34,tenda,0,.34,-.12);
  B(g,.12,.2,.02,'#5b2c12',0,0,.03);
  for(const x of [-.2,.2]) B(g,.13,.11,.02,'#4fd8ff',x,.1,.03);
  for(let k=0;k<6;k++) B(g,.104,.025,.13,k%2?'#ffffff':tenda,-.26+k*.104,.24,.08).rotation.x=.3;
  insegna(g,nome,tenda,.47,.02);
}

export function modello(c){
  const g=new THREE.Group(),t=c.t;
  if(t==='siepe'){
    B(g,.8,.06,.36,'#8a5a2b');
    for(let k=0;k<5;k++) for(let j=0;j<2;j++) Palla(g,.11,(k+j)%2?'#10b543':'#37d94f',-.3+k*.15,.14+j*.1,(j-.5)*.06);
    for(const x of [-.22,.04,.27]) Palla(g,.03,'#ff2e83',x,.3,.1);
  } else if(c.n.startsWith('Pizzeria')){
    locale(g,'#ffdd55','#e8202a','Pizzeria Stamu');
    Cil(g,.14,.025,'#e8a33c',.3,0,.24);Cil(g,.115,.012,'#e8302a',.3,.025,.24);
    for(let k=0;k<5;k++) Palla(g,.022,'#fff6d0',.3+Math.cos(k*1.26)*.07,.045,.24+Math.sin(k*1.26)*.07);
  } else if(t==='locale'){
    locale(g,'#22c7c0','#7b2ff7','Central Bar');
    for(const x of [-.25,.25]){Cil(g,.02,.12,'#dddddd',x,0,.24);Cil(g,.09,.02,'#ff7a00',x,.12,.24);Cil(g,.025,.06,'#ffffff',x,.14,.24);}
  } else if(t==='visita'){
    B(g,.8,.03,.7,'#8d93a8');
    B(g,.8,.55,.08,'#a8aec4',0,0,-.38);
    for(let k=0;k<7;k++){const x=-.36+k*.12;Cil(g,.016,.5,'#2b2f45',x,0,.32);for(const s of [-.39,.39]) Cil(g,.016,.5,'#2b2f45',s,0,-.3+k*.1);}
    for(const z of [.32,-.34]) B(g,.82,.05,.05,'#2b2f45',0,.48,z);
    for(const s of [-.39,.39]) B(g,.05,.05,.7,'#2b2f45',s,.48,-.01);
    for(const x of [-.42,.42]){Cil(g,.1,.68,'#c5cadc',x,0,-.38);M(g,new THREE.ConeGeometry(.14,.18,12),'#e8202a',x,.77,-.38);}
    insegna(g,'Prigione','#2b2f45',.66,-.33);
  } else if(t==='arresto'){
    B(g,.62,.16,.3,'#1447e6',0,.07);B(g,.32,.14,.28,'#ffffff',-.03,.23);
    for(const x of [-.2,.2]) for(const z of [-.15,.15]) Cil(g,.075,.05,'#15151c',x,.02,z).rotation.x=Math.PI/2;
    B(g,.07,.06,.1,'#ff2030',-.08,.37);B(g,.07,.06,.1,'#2090ff',.02,.37);
  } else if(t==='piazza'){
    for(const [x,col] of [[-.27,'#ff3b30'],[.03,'#ffb300'],[.33,'#00b86b']]){
      B(g,.24,.14,.18,'#a2622a',x);for(const s of [-.1,.1]) Cil(g,.012,.34,'#ffffff',x+s,0,-.07);
      M(g,new THREE.ConeGeometry(.2,.13,4),col,x,.4,0).rotation.y=Math.PI/4;
      for(const s of [-.06,.06]) Palla(g,.045,col,x+s,.18,.03);
    }
  } else if(t==='imprevisto'){
    const q=M(g,new THREE.TorusGeometry(.13,.05,10,24,Math.PI*1.5),'#ff5a00',0,.44);q.rotation.z=-Math.PI/2;
    Cil(g,.05,.12,'#ff5a00',0,.19);Palla(g,.065,'#ff5a00',0,.07,0);
  } else if(t==='tassa'){
    for(const [x,n] of [[-.2,3],[0,6],[.2,4]]) for(let k=0;k<n;k++) Cil(g,.09,.035,k%2?'#ffd400':'#ffb000',x,k*.04);
  } else if(t==='paese'){
    for(const [x,h,col] of [[-.25,.22,'#ff6f61'],[0,.34,'#ffd23f'],[.25,.26,'#3ec1ff']]){
      B(g,.2,h,.2,col,x);M(g,new THREE.ConeGeometry(.17,.13,4),'#d62828',x,h+.065,0).rotation.y=Math.PI/4;B(g,.06,.09,.02,'#5b2c12',x,0,.11);
    }
  } else if(t==='via'){
    B(g,.6,.08,.24,'#00c853',.15);
    const p=M(g,new THREE.CylinderGeometry(.28,.28,.08,3),'#00c853',-.28,.04);p.rotation.y=-Math.PI/2;
  } else return null;
  return g;
}

/* Posizioni [lat, lon]. Le prime dieci vengono dallo stradario (dati OpenStreetMap);
   le altre sono STIMATE: correggile qui. */
const POS={
 'Via Trieste':[37.7591,13.0094],'Via Torino':[37.7601,13.0127],'Via Lombardia':[37.7554,13.0091],
 'Via Sardegna':[37.7561,13.0067],'Via Calabria':[37.7538,13.0099],'Viale Ugo Foscolo':[37.7568,13.0108],
 'Viale Giovanni Verga':[37.7572,13.0113],'Viale Giosuè Carducci':[37.7563,13.0102],
 'Viale Regione Siciliana':[37.7580,13.0051],'Via Giovanni Pascoli':[37.7560,13.0115],
 /* stimate */
 'Via Dante Alighieri':[37.7549,13.0079],'Via Giacomo Leopardi':[37.7548,13.0101],'Via Giuseppe Mazzini':[37.7586,13.0078],
 'Via Giuseppe Garibaldi':[37.7585,13.0112],'Via Cavour':[37.7578,13.0126],'Via Antonio Gramsci':[37.7547,13.0118],
 'Via Piersanti Mattarella':[37.7540,13.0078],'Viale Aldo Moro':[37.7565,13.0128],'Largo Madonna del Piraino':[37.7595,13.0113],
 'Piazza Giovanni Paolo II':[37.7574,13.0064],'Piazza della Ricostruzione':[37.7556,13.0077],'Via Roma':[37.7591,13.0112]
};

export function creaMappa(){
  const g=new THREE.Group(),vie={};
  B(g,8.2,.04,7.4,'#58d13a',0,.02,-.25);
  B(g,.3,.02,7.4,'#4a5066',-2.9,.06,-.25);
  C.forEach((c,i)=>{
    const p=POS[c.n];if(c.t!=='strada'||!p) return;
    const v=new THREE.Group();v.position.set((p[1]-13.0088)*775,.06,-(p[0]-37.757)*975-.2);g.add(v);
    const strada=B(v,.64,.025,.15,'#f4f4f8',0,0,.13);
    B(v,.64,.03,.035,GRUPPI[c.g],0,0,.23);
    const case_=[-.2,.01,.21].map((x,k)=>{
      const h=.15+((i+k)%3)*.07;
      const muro=B(v,.16,h,.16,['#fff1c9','#ffc9a3','#fbe7ff'][(i+k)%3],x,0,-.06);
      const tetto=M(v,new THREE.ConeGeometry(.135,.1,4),'#e4572e',x,h+.05,-.06);tetto.rotation.y=Math.PI/4;
      for(const s of [-.035,.035]) B(v,.035,.04,.01,'#2b6cff',x+s,h*.45,.025);
      return [muro,tetto];
    });
    vie[i]={v,strada,case_,nome:c.n,etichetta:null,base:case_.map(a=>a.map(o=>o.material.color.getHex()))};
  });
  /* chiesa e campanile, al centro del paese */
  B(g,.3,.32,.45,'#fffaf0',-.55,.06,-.55);B(g,.18,.7,.18,'#fffaf0',-.3,.06,-.4);
  M(g,new THREE.ConeGeometry(.16,.25,4),'#1447e6',-.3,.88,-.4).rotation.y=Math.PI/4;
  for(let k=0;k<26;k++){const x=Math.sin(k*12.9)*3.8,z=Math.cos(k*7.7)*3.3-.25;
    if(Object.values(vie).every(s=>Math.hypot(s.v.position.x-x,s.v.position.z-z)>.55)){Cil(g,.03,.14,'#8a5a2b',x,.06,z);Palla(g,.13,k%2?'#0a9e3f':'#22c55e',x,.27,z);}}
  const titolo=scritta('SALASPERDUTA','#e8202a',4,.62);titolo.rotation.x=-Math.PI/2;titolo.position.set(0,.07,3.95);g.add(titolo);

  /* colora le vie comprate */
  function evidenzia(props,players){
    for(const [i,s] of Object.entries(vie)){
      const col=players.find(p=>p.id===props[i]?.owner)?.color;
      s.strada.material.color.set(col||'#f4f4f8');
      s.strada.material.emissive.set(col||'#000000');s.strada.material.emissiveIntensity=.45;
      s.case_.forEach((a,k)=>a.forEach((o,j)=>o.material.color.set(col||s.base[k][j])));
      s.v.scale.y=col?1.6:1;
      if(s.etichetta){s.v.remove(s.etichetta);s.etichetta=null;}
      if(col){
        const l=scritta(s.nome,col,.9,.22);
        s.etichetta=new THREE.Sprite(new THREE.SpriteMaterial({map:l.material.map}));
        s.etichetta.scale.set(.85,.21,1);s.etichetta.position.y=.55;s.v.add(s.etichetta);
      }
    }
  }
  return {g,evidenzia};
}
