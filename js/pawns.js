/* Pedine 3D costruite con forme semplici. Tutte guardano verso +X. */
import * as THREE from '../lib/three.module.min.js';

const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:.15,...o});
const NERO=0x1d1d22,BIANCO=0xf7f3ea,GRIGIO=0x9aa0a8,ARANCIO=0xf09a2a;

function pezzo(g,geo,colore,x,y,z,o){
  const m=new THREE.Mesh(geo,typeof colore==='number'||typeof colore==='string'?mat(colore,o):colore);
  m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;
}
const box=(g,w,h,d,c,x,y,z)=>pezzo(g,new THREE.BoxGeometry(w,h,d),c,x,y,z);
const sfera=(g,r,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=pezzo(g,new THREE.SphereGeometry(r,20,14),c,x,y,z);m.scale.set(sx,sy,sz);return m;};
const cil=(g,r1,r2,h,c,x,y,z)=>pezzo(g,new THREE.CylinderGeometry(r1,r2,h,20),c,x,y,z);
const cono=(g,r,h,c,x,y,z)=>pezzo(g,new THREE.ConeGeometry(r,h,14),c,x,y,z);
function ruota(g,r,sp,x,z){
  const a=cil(g,r,r,sp,NERO,x,r,z);a.rotation.x=Math.PI/2;
  const b=cil(g,r*.45,r*.45,sp+.01,GRIGIO,x,r,z);b.rotation.x=Math.PI/2;
}
function occhi(g,x,y,d){for(const z of [-d,d]) sfera(g,.022,NERO,x,y,z);}

const FORME={
  macchina(g,c){
    box(g,.62,.16,.34,c,0,.17,0);
    sfera(g,.17,c,-.05,.25,0,1.25,1,1);
    box(g,.2,.09,.345,0xbfe3f2,.04,.31,0);box(g,.14,.09,.345,0xbfe3f2,-.18,.31,0);
    for(const x of [-.2,.2]) for(const z of [-.17,.17]) ruota(g,.085,.07,x,z);
    for(const z of [-.1,.1]) sfera(g,.035,0xfff3b0,.31,.19,z);
  },
  motore(g,c){
    ruota(g,.12,.07,.23,0);ruota(g,.12,.07,-.23,0);
    box(g,.28,.13,.15,c,-.1,.23,0);box(g,.24,.05,.14,NERO,-.12,.32,0);
    box(g,.2,.04,.13,c,.06,.13,0);
    const s=box(g,.07,.3,.17,c,.17,.28,0);s.rotation.z=.3;
    const h=cil(g,.018,.018,.3,NERO,.14,.45,0);h.rotation.x=Math.PI/2;
    sfera(g,.045,0xfff3b0,.19,.41,0);
  },
  gatto(g,c){
    sfera(g,.17,c,-.05,.19,0,1,1.15,.9);sfera(g,.135,c,.06,.43,0);
    for(const z of [-.075,.075]) cono(g,.05,.11,c,.05,.57,z);
    occhi(g,.185,.45,.05);sfera(g,.02,0xe77f8f,.195,.41,0);
    for(const z of [-.07,.07]) sfera(g,.05,BIANCO,.1,.05,z);
    const t=pezzo(g,new THREE.TorusGeometry(.14,.032,10,24,Math.PI*1.1),c,-.22,.22,0);t.rotation.z=Math.PI*.45;
  },
  cane(g,c){
    const b=pezzo(g,new THREE.CapsuleGeometry(.12,.24,6,16),c,-.05,.22,0);b.rotation.z=Math.PI/2;
    for(const x of [-.17,.08]) for(const z of [-.075,.075]) cil(g,.035,.035,.18,c,x,.09,z);
    sfera(g,.125,c,.2,.39,0);sfera(g,.07,BIANCO,.31,.35,0,1.2,.8,1);sfera(g,.028,NERO,.39,.37,0);
    for(const z of [-.12,.12]) sfera(g,.06,0x6b4226,.17,.39,z,.8,1.5,.5);
    occhi(g,.31,.43,.05);
    const t=cil(g,.02,.035,.2,c,-.29,.34,0);t.rotation.z=.7;
  },
  trattore(g,c){
    for(const z of [-.2,.2]){ruota(g,.17,.09,-.15,z);ruota(g,.09,.07,.23,z*.85);}
    box(g,.34,.14,.2,c,.14,.22,0);box(g,.24,.1,.28,c,-.15,.29,0);
    for(const x of [-.25,-.05]) for(const z of [-.11,.11]) box(g,.025,.24,.025,NERO,x,.44,z);
    box(g,.28,.04,.3,c,-.15,.57,0);
    cil(g,.022,.022,.22,NERO,.2,.39,0);
  },
  pinguino(g,c){
    sfera(g,.18,NERO,0,.25,0,.9,1.4,.95);sfera(g,.14,BIANCO,.07,.22,0,.8,1.35,.9);
    sfera(g,.125,NERO,0,.52,0);sfera(g,.075,BIANCO,.07,.53,0,.8,1,1.2);
    occhi(g,.135,.555,.042);
    const b=cono(g,.038,.11,ARANCIO,.16,.51,0);b.rotation.z=-Math.PI/2;
    for(const z of [-.18,.18]){const a=sfera(g,.06,NERO,-.01,.27,z,.7,1.9,.35);a.rotation.x=z>0?-.3:.3;}
    for(const z of [-.08,.08]) sfera(g,.065,ARANCIO,.09,.025,z,1.3,.4,1);
    /* sciarpa nel colore del giocatore */
    const s=pezzo(g,new THREE.TorusGeometry(.115,.032,10,24),c,0,.43,0);s.rotation.x=Math.PI/2;
  },
  capra(g,c){
    box(g,.32,.19,.19,BIANCO,-.04,.27,0);
    for(const x of [-.17,.09]) for(const z of [-.07,.07]) cil(g,.025,.025,.18,0x5a5048,x,.09,z);
    box(g,.15,.15,.14,BIANCO,.18,.43,0);box(g,.09,.08,.11,0xd9cdb8,.27,.40,0);
    for(const z of [-.05,.05]){const h=cono(g,.028,.17,0x8a7350,.12,.56,z);h.rotation.z=.6;}
    occhi(g,.258,.46,.045);cono(g,.035,.1,BIANCO,.27,.31,0).rotation.x=Math.PI;
    const s=pezzo(g,new THREE.TorusGeometry(.09,.027,8,20),c,.14,.34,0);s.rotation.set(Math.PI/2,.6,0);
  },
  moka(g,c){
    cil(g,.12,.17,.24,GRIGIO,0,.12,0);cil(g,.125,.125,.05,c,0,.26,0);
    cil(g,.17,.12,.23,GRIGIO,0,.4,0);cil(g,.02,.165,.07,GRIGIO,0,.55,0);sfera(g,.035,NERO,0,.6,0);
    const b=cono(g,.05,.11,GRIGIO,.18,.47,0);b.rotation.z=-Math.PI/2.6;
    const h=pezzo(g,new THREE.TorusGeometry(.1,.028,8,20,Math.PI),NERO,-.16,.38,0);h.rotation.z=Math.PI/2;
  },
  ape(g,c){ /* il tre ruote da campagna */
    ruota(g,.09,.06,.25,0);for(const z of [-.17,.17]) ruota(g,.1,.07,-.18,z);
    box(g,.22,.27,.27,c,.12,.3,0);sfera(g,.12,c,.21,.27,0,.8,1,1.1);box(g,.02,.11,.21,0xbfe3f2,.235,.37,0);
    box(g,.32,.05,.3,c,-.17,.2,0);for(const z of [-.15,.15]) box(g,.32,.1,.03,c,-.17,.27,z);box(g,.03,.1,.3,c,-.32,.27,0);
    for(const [x,y,z] of [[-.22,.27,-.05],[-.12,.27,.06],[-.18,.33,.02]]) sfera(g,.065,ARANCIO,x,y,z);
    sfera(g,.035,0xfff3b0,.31,.27,0);
  },
  cannolo(g,c){
    const k=new THREE.Group();g.add(k);k.position.y=.2;k.rotation.set(0,.5,.18);
    const scorza=cil(k,.14,.14,.44,0xd9913f,0,0,0);scorza.rotation.z=Math.PI/2;
    for(const x of [-.1,.02,.13]){const a=pezzo(k,new THREE.TorusGeometry(.14,.022,8,20),0xb8702a,x,0,0);a.rotation.set(0,Math.PI/2,.3);}
    for(const x of [-.24,.24]){sfera(k,.115,BIANCO,x,0,0,.8,1,1);for(const [y,z] of [[.06,.05],[-.02,-.07],[-.06,.03]]) sfera(k,.022,0x4a2a18,x*1.3,y,z);}
    sfera(k,.06,c,.33,.04,0);
  },
  coppola(g,c){
    sfera(g,.26,c,-.03,.19,0,1.15,.5,1.05);
    cil(g,.23,.23,.08,c,0,.14,0);
    const v=cil(g,.17,.17,.035,c,.23,.14,0);v.scale.set(.9,1,1.2);v.rotation.z=-.12;
    sfera(g,.035,NERO,-.03,.32,0,1,.6,1);
    const n=pezzo(g,new THREE.TorusGeometry(.235,.018,8,28),NERO,0,.16,0);n.rotation.x=Math.PI/2;
  },
  ficodindia(g,c){
    cil(g,.17,.13,.14,0xc8673c,0,.07,0);cil(g,.19,.19,.04,0xc8673c,0,.15,0);
    const pala=(x,y,z,r,a)=>{const m=sfera(g,r,0x4caf50,x,y,z,.85,1.15,.35);m.rotation.z=a;};
    pala(0,.32,0,.15,0);pala(-.14,.49,0,.11,.6);pala(.13,.52,.02,.12,-.5);
    for(const [x,y] of [[-.21,.61],[.2,.66],[.11,.68]]) sfera(g,.042,c,x,y,0,.8,1.25,.8);
  },
  dado(g,c){
    const cubo=new THREE.Group();g.add(cubo);cubo.position.y=.32;cubo.rotation.set(0,.6,0);
    pezzo(cubo,new THREE.BoxGeometry(.36,.36,.36),c,0,0,0);
    const punto=(x,y,z)=>sfera(cubo,.035,BIANCO,x,y,z);
    punto(0,.18,0);
    for(const d of [-.09,.09]){punto(.18,d,d);punto(d,-d,.18);}
    for(const z of [-.08,.08]) cil(g,.03,.03,.1,NERO,0,.09,z);
    for(const z of [-.08,.08]) sfera(g,.055,NERO,.03,.035,z,1.3,.6,1);
  }
};

export function creaPedina(tipo,colore,conBase=true){
  const g=new THREE.Group();
  const corpo=new THREE.Group();g.add(corpo);
  (FORME[tipo]||FORME.macchina)(corpo,colore);
  if(conBase){
    cil(g,.3,.33,.06,colore,0,.03,0);
    corpo.position.y=.06;
  }
  return g;
}

/* miniature per i menu, disegnate con un solo renderer */
/* come le pedine di metallo: stessi chiaroscuri, ma in grigio */
function argenta(o){
  o.traverse(m=>{if(!m.isMesh) return;
    const c=m.material.color,l=Math.sqrt(.3*c.r+.6*c.g+.1*c.b);
    m.material=mat(new THREE.Color().setScalar(.09+l*.55),{metalness:.5,roughness:.32});});
  return o;
}
export function miniature(tipi,colore='#b9532f',grigie=false){
  const out={};
  try{
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setSize(128,128);
    const scena=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,10);
    cam.position.set(1.15,.9,1.25);cam.lookAt(0,.28,0);
    scena.add(new THREE.HemisphereLight(0xffffff,0x665544,2.2));
    const sole=new THREE.DirectionalLight(0xffffff,1.6);sole.position.set(2,3,1);scena.add(sole);
    for(const t of tipi){
      const p=creaPedina(t,colore,false);if(grigie) argenta(p);scena.add(p);r.render(scena,cam);
      out[t]=r.domElement.toDataURL();scena.remove(p);
    }
    r.dispose();r.forceContextLoss();
  }catch(e){console.warn(e);}
  return out;
}
