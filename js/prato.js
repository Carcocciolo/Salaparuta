/* Il paesaggio intorno al tabellone: prato, vialetto, alberi, aiuole, casette, fontana e mongolfiere. */
import * as THREE from '../lib/three.module.min.js';
import {tela,mat,pezzo,box,cil,cono,sfera,compatta} from './modelli.js?v=13';

const Y=-.52;
/* caso ripetibile: il paesaggio e' uguale per tutti e a ogni partita */
let seme=7;const caso=()=>(seme=(seme*16807)%2147483647)/2147483647;

function erba(){
  const t=tela(512,512,(x,W,H)=>{
    for(let r=0;r<8;r++) for(let c=0;c<8;c++){x.fillStyle=(r+c)%2?'#67cc3f':'#78da4c';x.fillRect(c*64,r*64,64,64);}
    x.lineCap='round';x.lineWidth=3;
    for(let n=0;n<520;n++){
      const a=caso()*W,b=caso()*H;x.strokeStyle=caso()<.5?'#4fae2f66':'#b9f57c88';
      x.beginPath();x.moveTo(a-4,b-7);x.lineTo(a,b);x.lineTo(a+4,b-8);x.stroke();
    }
    for(let n=0;n<46;n++){
      const a=12+caso()*(W-24),b=12+caso()*(H-24);x.fillStyle=['#ffffff','#fff27a','#ffb3d1'][n%3];
      for(let k=0;k<5;k++){x.beginPath();x.arc(a+Math.cos(k*1.257)*4,b+Math.sin(k*1.257)*4,3,0,7);x.fill();}
      x.fillStyle='#ff9d00';x.beginPath();x.arc(a,b,2.4,0,7);x.fill();
    }
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,9);return t;
}

function albero(g,x,z,s,k){
  cil(g,.13*s,.2*s,.8*s,'#a86a38',x,.4*s,z,8);
  const c=['#2fbb4c','#55cf3a','#1fa862','#ff9ec4','#ffc53d'][k%11===7?3:k%13===5?4:k%3];
  for(const [dx,dy,r] of [[0,1.25,.72],[.42,1.55,.46],[-.38,1.6,.42],[.02,1.95,.46]])
    pezzo(g,new THREE.IcosahedronGeometry(r*s,1),c,x+dx*s,dy*s,z+(dx?.1:0)*s);
}
function casetta(g,x,z,rot,muro,tettoc,s=1){
  const h=new THREE.Group();h.position.set(x,0,z);h.rotation.y=rot;h.scale.setScalar(s);g.add(h);
  box(h,1,.75,.85,muro,0,.375,0);
  const t=cono(h,.86,.6,tettoc,0,1.04,0,4);t.rotation.y=Math.PI/4;t.scale.z=.88;
  box(h,.24,.4,.05,'#12306b',0,.2,.43);for(const dx of [-.31,.31]) box(h,.2,.2,.05,'#8fe4ff',dx,.42,.43);
  box(h,.14,.34,.14,'#ffffff',.28,1.12,-.12);
}
function fontana(g,x,z){
  cil(g,1.05,1.15,.28,'#e9eef7',x,.14,z,24);cil(g,.9,.9,.04,'#35c3ff',x,.29,z,24);
  cil(g,.14,.2,.65,'#e9eef7',x,.55,z,12);cil(g,.45,.25,.14,'#e9eef7',x,.9,z,20);cil(g,.38,.38,.03,'#35c3ff',x,.98,z,20);
  sfera(g,.15,'#aee9ff',x,1.2,z);
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2;sfera(g,.065,'#aee9ff',x+Math.cos(a)*.56,.7,z+Math.sin(a)*.56);}
}
function mongolfiera(colori){
  const g=new THREE.Group();
  colori.forEach((c,k)=>{
    const spicchio=new THREE.SphereGeometry(.85,6,14,k*Math.PI/3,Math.PI/3);
    pezzo(g,spicchio,c,0,0,0,{side:THREE.DoubleSide}).scale.y=1.12;
  });
  cil(g,.36,.16,.3,colori[0],0,-.98,0,12);
  for(const x of [-.14,.14]) cil(g,.012,.012,.42,'#12306b',x,-1.28,0,5);
  box(g,.4,.26,.4,'#b9773f',0,-1.56,0);
  g.traverse(o=>o.castShadow=false);return g;
}

export function creaPrato(scena,limite){
  const piano=new THREE.Mesh(new THREE.PlaneGeometry(130,130),new THREE.MeshStandardMaterial({map:erba(),roughness:.9}));
  piano.rotation.x=-Math.PI/2;piano.position.y=Y;piano.receiveShadow=true;scena.add(piano);
  const g=new THREE.Group();g.position.y=Y;scena.add(g);
  const fermo=new THREE.Group();

  /* vialetto di pietre chiare tutto intorno alla tavola */
  const lastra=new THREE.BoxGeometry(.86,.07,.86),n=18,l=limite+.62;
  for(let k=0;k<=n;k++){
    const u=-l+2*l*k/n;
    for(const [x,z] of [[u,-l],[u,l],[-l,u],[l,u]]){
      const m=pezzo(fermo,lastra,(k%2)?'#fff1cf':'#f6e0ae',x,.035,z);m.rotation.y=(caso()-.5)*.16;m.castShadow=false;
    }
  }
  /* aiuole fiorite agli angoli */
  const fiori=['#ff3b6b','#ffd400','#ffffff','#b453ff','#ff8a00'];
  for(const [cx,cz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const x=cx*(l+1.25),z=cz*(l+1.25);
    cil(fermo,.92,.98,.16,'#c98a4b',x,.08,z,20);cil(fermo,.8,.8,.06,'#3fae3a',x,.18,z,20);
    for(let k=0;k<20;k++){const a=k*2.4,r=.14*Math.sqrt(k);sfera(fermo,.11,fiori[(k+(cx>0))%5],x+Math.cos(a)*r,.29,z+Math.sin(a)*r);}
  }
  /* alberi e cespugli, lasciando liberi i mazzi a destra */
  const posti=[[-12,-9],[-14,-5],[-13,5.5],[-11,10],[12,-9.5],[14,-5],[13.5,5],[11.5,10],[-7,-12],[-2,-13],[3,-12.5],[8,-12],[-16,0],[16,1],[-6,12.5],[0,13.5],[6,12.5],
    [-17,-10],[17,-10],[-17,10],[17,10],[-10,-14.5],[10,-15],[-20,-3],[20,-3],[-4,-17],[5,-17],[-9,15],[9,15]];
  posti.forEach(([x,z],k)=>albero(fermo,x+caso()-.5,z+caso()-.5,.95+(k%3)*.22,k));
  for(let k=0;k<60;k++){
    const a=caso()*Math.PI*2,r=11+caso()*9,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(x>7.8&&x<11.5&&Math.abs(z)<4) continue;
    for(let q=0;q<3;q++) pezzo(fermo,new THREE.IcosahedronGeometry(.26-q*.04,1),q%2?'#3ebd45':'#2fa83f',x+q*.24-.24,.16+(q%2)*.08,z);
    if(k%4===0) sfera(fermo,.07,fiori[k%5],x,.45,z);
  }
  /* casette, fontana e staccionata */
  [[-10.4,-6.4,.5,'#fff3d6','#ff4d5e'],[-6.6,-9.6,.2,'#ffe27a','#1e7bf0'],[-2.4,-10.4,0,'#ffd0e1','#8b46ff'],[2.4,-10.2,-.1,'#cfeeff','#ff8a00'],[6.8,-9.6,-.3,'#e2ffc4','#e83ca0'],[11,-6.2,-.6,'#fff3d6','#12b886']]
    .forEach(([x,z,r,a,b],k)=>casetta(fermo,x,z,r,a,b,1+(k%2)*.14));
  fontana(fermo,-10.6,2.4);
  for(let k=0;k<34;k++){
    const x=-9.9+k*.6;box(fermo,.12,.42,.07,'#ffffff',x,.21,10.4);
    if(k<33) box(fermo,.6,.07,.04,'#ffffff',x+.3,.27,10.4);
  }
  compatta(fermo);g.add(fermo);

  const palloni=[[-13.5,4.2,-6,['#ff3b6b','#ffffff','#ff3b6b','#ffffff','#ff3b6b','#ffffff']],[13.8,5,-7.5,['#1e7bf0','#ffd400','#1e7bf0','#ffd400','#1e7bf0','#ffd400']],[1,4.4,-15,['#8b46ff','#ff8a00','#35c94a','#8b46ff','#ff8a00','#35c94a']]]
    .map(([x,y,z,c])=>{const m=mongolfiera(c);m.position.set(x,y,z);g.add(m);return {m,x,y};});
  return {onda(t){palloni.forEach((p,k)=>{p.m.position.y=p.y+Math.sin(t/900+k*2)*.35;p.m.position.x=p.x+Math.sin(t/2300+k)*.5;p.m.rotation.y=t/4000+k;});}};
}
