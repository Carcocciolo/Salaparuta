/* Modelli 3D delle caselle speciali. Coordinate locali: +z verso il bordo esterno, y in alto. */
import * as THREE from '../lib/three.module.min.js';
import {tegole} from './effetti.js?v=12';

const mats=new Map();
export const mat=(c,o)=>{
  const k=c+JSON.stringify(o||{});
  if(!mats.has(k)) mats.set(k,new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.05,...o}));
  return mats.get(k);
};
export function tela(w,h,disegna){
  const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
export function pezzo(g,geo,c,x,y,z,o){
  const m=new THREE.Mesh(geo,typeof c==='string'?mat(c,o):c);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
export const box=(g,w,h,d,c,x,y,z)=>pezzo(g,new THREE.BoxGeometry(w,h,d),c,x,y,z);
export const cil=(g,r1,r2,h,c,x,y,z,n=16)=>pezzo(g,new THREE.CylinderGeometry(r1,r2,h,n),c,x,y,z);
export const sfera=(g,r,c,x,y,z)=>pezzo(g,new THREE.SphereGeometry(r,14,10),c,x,y,z);
export const cono=(g,r,h,c,x,y,z,n=4)=>pezzo(g,new THREE.ConeGeometry(r,h,n),c,x,y,z);
/* tetto a due falde, con il colmo lungo x */
export function tetto(g,w,d,h,c,x,y,z){
  const geo=new THREE.CylinderGeometry(1,1,w,3);geo.rotateZ(Math.PI/2);geo.rotateX(-Math.PI/2);
  geo.scale(1,h/1.5,d/1.732);return pezzo(g,geo,typeof c==='string'?mat(c,{map:tegole()}):c,x,y+h/3,z);
}
function insegna(g,testo,w,h,fondo,colore,x,y,z){
  const t=tela(512,Math.round(512*h/w),(q,W,H)=>{
    q.fillStyle=fondo;q.fillRect(0,0,W,H);q.strokeStyle=colore;q.lineWidth=12;q.strokeRect(10,10,W-20,H-20);
    q.fillStyle=colore;q.textAlign='center';q.textBaseline='middle';q.font=`${H*.66}px "Lilita One",sans-serif`;q.fillText(testo,W/2,H*.54,W-50);
  });
  const lato=mat(fondo);
  return pezzo(g,new THREE.BoxGeometry(w,h,.04),[lato,lato,lato,lato,new THREE.MeshBasicMaterial({map:t}),lato],x,y,z);
}
function tenda(g,w,y,z,a,b){
  const n=6;
  for(let k=0;k<n;k++){const s=box(g,w/n,.03,.3,k%2?a:b,-w/2+w/n*(k+.5),y,z);s.rotation.x=.45;}
}

/* le lampadine delle luminarie: la scena le fa lampeggiare a turno */
export const LUCI=['#ff2e63','#ffc400','#19b7ff'].map(c=>mat(c,{emissive:c,emissiveIntensity:1,roughness:.3}));

export const MODELLI={
  /* n cespugli in fila: la Prima Siepe ne ha uno alto, l'Ultima quattro */
  siepe(g,n){
    const verdi=['#00a843','#2fd35a','#12873a'];
    box(g,.96,.08,.34,'#8a4b25',0,.04,-.55);
    for(let k=0;k<22;k++){
      const x=-.42+(k%8)*.12,y=.16+Math.floor(k/8)*.11;
      pezzo(g,new THREE.IcosahedronGeometry(.1,0),mat(verdi[k%3],{flatShading:true}),x,y,-.55+((k*7)%5-2)*.025);
    }
    for(let k=0;k<n;k++){sfera(g,.055,'#ff2e93',-.33+k*.22,.43,-.47);sfera(g,.022,'#ffe600',-.33+k*.22,.43,-.415);}
  },
  bar(g){
    box(g,.86,.55,.34,'#6a1bd1',0,.28,-.85);box(g,.92,.07,.4,'#ffd400',0,.58,-.85);
    insegna(g,'LOFT',.66,.24,'#14102b','#00f0ff',0,.76,-.78);
    for(const x of [-.25,.25]) box(g,.22,.26,.02,'#7ff4ff',x,.24,-.675);
    tenda(g,.88,.46,-.55,'#ff2e93','#fffaf0');
    cil(g,.02,.02,.28,'#444a5a',.2,.14,-.22);cil(g,.16,.16,.03,'#fffaf0',.2,.29,-.22);
    cono(g,.09,.1,'#00e5ff',.2,.42,-.22,16).rotation.x=Math.PI;cil(g,.012,.012,.08,'#fffaf0',.2,.34,-.22);sfera(g,.028,'#7ac142',.2,.47,-.19);
  },
  pizzeria(g){
    box(g,.86,.5,.34,'#ff7a1a',0,.25,-.85);tetto(g,.94,.46,.24,'#e3262f',0,.5,-.85);
    insegna(g,'STAMU',.66,.22,'#0f8a3b','#fffaf0',0,.56,-.64);
    box(g,.2,.3,.02,'#5a2d12',-.24,.15,-.675);
    pezzo(g,new THREE.SphereGeometry(.2,16,10,0,Math.PI*2,0,Math.PI/2),'#c8552d',.22,0,-.55);
    box(g,.14,.1,.02,'#1a0d08',.22,.06,-.355);sfera(g,.035,'#ffb000',.22,.045,-.35);
    cil(g,.25,.25,.03,'#e8a33d',-.18,.05,-.3,32);cil(g,.215,.215,.035,'#e3262f',-.18,.055,-.3,32);
    for(const [x,z] of [[-.25,-.35],[-.1,-.33],[-.2,-.2],[-.14,-.43],[-.3,-.25]]) sfera(g,.032,'#fff3cf',x,.075,z);
    for(const [x,z] of [[-.18,-.3],[-.09,-.23]]) sfera(g,.022,'#149c45',x,.082,z);
  },
  rossotono(g){
    box(g,.84,.6,.34,'#e5092f',0,.3,-.85);box(g,.9,.07,.4,'#8d0019',0,.63,-.85);
    insegna(g,'RossoTono',.86,.24,'#fffaf0','#e5092f',0,.81,-.78);
    box(g,.36,.3,.02,'#ffd9df',-.16,.2,-.675);box(g,.18,.36,.02,'#5c0011',.25,.18,-.675);
    tenda(g,.86,.45,-.55,'#e5092f','#fffaf0');
  },
  lusso(g){
    for(const [x,z,n] of [[-.25,-.7,7],[0,-.8,10],[.26,-.65,5]]) for(let k=0;k<n;k++) cil(g,.13,.13,.035,k%2?'#ffc400':'#ffdf4d',x,.02+k*.04,z,20);
    const anello=pezzo(g,new THREE.TorusGeometry(.14,.04,10,28),'#ffc400',0,.62,-.6,{metalness:.5,roughness:.25});anello.rotation.y=.4;
    pezzo(g,new THREE.OctahedronGeometry(.11),'#00d8ff',0,.84,-.6,{flatShading:true,roughness:.15});
  },
  imprevisto(g){
    const c='#ff5a00';
    const arco=pezzo(g,new THREE.TorusGeometry(.2,.075,12,28,Math.PI*1.45),c,0,.72,-.6);arco.rotation.z=-Math.PI*.45;
    cil(g,.075,.075,.2,c,.0,.43,-.6);sfera(g,.095,c,0,.18,-.6);
    cil(g,.3,.34,.06,'#7a1fd6',0,.03,-.6,24);
  },
  paese(g){
    box(g,.3,.42,.3,'#fff1c9',-.27,.21,-.75);tetto(g,.34,.36,.18,'#ff5a36',-.27,.42,-.75);
    box(g,.24,.7,.24,'#ffd978',.05,.35,-.85);cono(g,.2,.26,'#0066ff',.05,.83,-.85).rotation.y=Math.PI/4;
    box(g,.3,.3,.3,'#7fe0d4',.31,.15,-.6);tetto(g,.34,.36,.16,'#e3262f',.31,.3,-.6);
    for(const x of [-.27,.31]) box(g,.08,.14,.02,'#4a2a12',x,.07,x<0?-.595:-.445);
    sfera(g,.035,'#ffc400',.05,1,-.85);
  },
  piazza(g){
    const banco=(x,z,a)=>{
      box(g,.62,.26,.34,'#a5622b',x,.13,z);
      for(const dx of [-.29,.29]) cil(g,.018,.018,.6,'#5a3418',x+dx,.3,z-.14);
      for(let k=0;k<5;k++){const s=box(g,.14,.035,.46,k%2?'#fffaf0':a,x-.28+k*.14,.62,z);s.rotation.x=.22;}
      const frutta=['#ff8a00','#ffd400','#e3262f','#3ac23a'];
      for(let k=0;k<12;k++) sfera(g,.045,frutta[(k+(x>0?1:0))%4],x-.22+(k%6)*.088,.3,z-.03+Math.floor(k/6)*.11);
    };
    banco(-.55,-.6,'#e3262f');banco(.35,-.75,'#0066ff');
    cil(g,.13,.1,.14,'#c98a3b',.75,.07,-.2);sfera(g,.1,'#3ac23a',.75,.17,-.2);
  },
  via(g){
    /* l'arco di luminarie della festa di paese */
    const cx=-.1,z=-.78,R=.82,base=.55;
    for(const s of [-1,1]){cil(g,.045,.06,base,'#fbf6ea',cx+s*R,base/2,z,10);box(g,.2,.08,.2,'#1d1b2e',cx+s*R,.04,z);}
    const arco=(r,n,sfasa)=>{
      pezzo(g,new THREE.TorusGeometry(r,.018,8,40,Math.PI),'#fbf6ea',cx,base,z);
      for(let k=0;k<=n;k++){const a=Math.PI*k/n;pezzo(g,new THREE.SphereGeometry(.05,8,6),LUCI[(k+sfasa)%3],cx+Math.cos(a)*r,base+Math.sin(a)*r,z+.02);}
    };
    arco(R,22,0);arco(R-.17,17,1);
    for(let k=1;k<8;k++){
      const a=Math.PI*k/8,raggio=pezzo(g,new THREE.BoxGeometry(.17,.014,.014),'#fbf6ea',cx+Math.cos(a)*(R-.085),base+Math.sin(a)*(R-.085),z);raggio.rotation.z=a;
    }
    /* rosone in cima */
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2;pezzo(g,new THREE.SphereGeometry(.042,8,6),LUCI[k%3],cx+Math.cos(a)*.17,base+R+.14+Math.sin(a)*.17,z);}
    pezzo(g,new THREE.SphereGeometry(.07,10,8),LUCI[1],cx,base+R+.14,z);
    insegna(g,'VIA!',.92,.34,'#b4472a','#fbf6ea',cx,base+.3,z);
    /* linea di partenza a scacchi */
    for(let k=0;k<12;k++) for(let r=0;r<2;r++) box(g,.14,.012,.14,(k+r)%2?'#1d1b2e':'#fbf6ea',cx-.77+k*.14,.008,-.42+r*.14);
  },
  prigione(g){
    const cx=-.45,cz=-.45,L=1.3,pietra='#8f9bb8',ferro='#2b3350';
    box(g,L,.04,L,'#59617a',cx,.02,cz);
    box(g,L,.62,.12,pietra,cx,.31,cz-L/2);box(g,.12,.62,L,pietra,cx-L/2,.31,cz);
    for(let k=1;k<9;k++){
      cil(g,.018,.018,.6,ferro,cx-L/2+k*L/9,.3,cz+L/2,8);
      cil(g,.018,.018,.6,ferro,cx+L/2,.3,cz-L/2+k*L/9,8);
    }
    box(g,L,.06,.08,ferro,cx,.62,cz+L/2);box(g,.08,.06,L,ferro,cx+L/2,.62,cz);
    for(const [x,z] of [[-1,-1],[1,-1],[-1,1]]){
      cil(g,.14,.16,.86,'#aab4cc',cx+x*L/2,.43,cz+z*L/2,8);cono(g,.21,.26,'#e3262f',cx+x*L/2,.99,cz+z*L/2,8);
    }
    cil(g,.06,.06,.66,ferro,cx+L/2,.33,cz+L/2,8);
  },
  arresto(g){
    const auto=new THREE.Group();auto.position.set(-.3,0,-.45);auto.rotation.y=.5;g.add(auto);
    box(auto,.9,.2,.44,'#10246b',0,.21,0);box(auto,.5,.18,.42,'#10246b',-.05,.39,0);
    box(auto,.52,.1,.43,'#bdeaff',-.05,.4,0);box(auto,.91,.04,.45,'#e3262f',0,.22,0);
    box(auto,.1,.07,.16,'#00a2ff',-.05,.52,.09);box(auto,.1,.07,.16,'#ff1f1f',-.05,.52,-.09);
    for(const x of [-.3,.3]) for(const z of [-.22,.22]) cil(auto,.11,.11,.08,'#16161c',x,.11,z).rotation.x=Math.PI/2;
    cil(g,.11,.15,.46,'#10246b',.55,.23,-.6);sfera(g,.11,'#f0b98d',.55,.57,-.6);
    cil(g,.12,.12,.08,'#14182e',.55,.67,-.6);box(g,.03,.4,.02,'#e3262f',.55,.24,-.465);
  }
};

/* unisce le mesh ferme con lo stesso materiale: molte meno chiamate di disegno */
export function compatta(g,ombre=true){
  g.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),gruppi=new Map(),via=[];
  g.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material)) return;
    const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
    if(!gruppi.has(o.material)) gruppi.set(o.material,[]);
    gruppi.get(o.material).push(geo);via.push(o);
  });
  via.forEach(o=>o.removeFromParent());
  for(const [m,l] of gruppi){
    const u=new THREE.BufferGeometry();
    for(const nome of ['position','normal','uv']){
      const a=new Float32Array(l.reduce((s,x)=>s+x.attributes[nome].array.length,0));
      let k=0;for(const x of l){a.set(x.attributes[nome].array,k);k+=x.attributes[nome].array.length;}
      u.setAttribute(nome,new THREE.BufferAttribute(a,nome==='uv'?2:3));
    }
    const mesh=new THREE.Mesh(u,m);mesh.castShadow=ombre;mesh.receiveShadow=true;g.add(mesh);
  }
  return g;
}
