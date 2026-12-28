/* Due dadi 3D: il risultato e' deciso dalle regole, l'animazione atterra su quella faccia. */
import * as THREE from '../lib/three.module.min.js';

const PUNTI={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
/* ordine facce BoxGeometry: +x -x +y -y +z -z */
const FACCE=[3,4,1,6,2,5];
const NORMALI={3:[1,0,0],4:[-1,0,0],1:[0,1,0],6:[0,-1,0],2:[0,0,1],5:[0,0,-1]};
const LATO=.88,SU=LATO/2+.14;
const TINTE=[['#ff5d86','#e3124f'],['#4cc0ff','#0a6fe8']];

/* cubo con spigoli e angoli arrotondati */
function smussato(l,r){
  const g=new THREE.BoxGeometry(l,l,l,8,8,8),p=g.attributes.position,n=g.attributes.normal,h=l/2-r;
  const v=new THREE.Vector3(),dentro=new THREE.Vector3();
  for(let k=0;k<p.count;k++){
    v.fromBufferAttribute(p,k);dentro.copy(v).clampScalar(-h,h);v.sub(dentro).normalize();
    n.setXYZ(k,v.x,v.y,v.z);v.multiplyScalar(r).add(dentro);p.setXYZ(k,v.x,v.y,v.z);
  }
  return g;
}

function faccia(n,[chiaro,scuro]){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle=scuro;x.fillRect(0,0,256,256);
  const g=x.createRadialGradient(105,90,20,128,128,170);g.addColorStop(0,chiaro);g.addColorStop(1,scuro);
  x.fillStyle=g;x.fillRect(0,0,256,256);
  for(const [i,j] of PUNTI[n]){
    const cx=68+i*60,cy=68+j*60,r=n===1?40:25;
    x.fillStyle='#00000045';x.beginPath();x.arc(cx,cy+6,r,0,7);x.fill();
    x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();
    x.lineWidth=5;x.strokeStyle='#12306b';x.stroke();
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}

export function creaDadi(scena,tween,alRimbalzo=()=>{},alVolo=()=>{},alArrivo=()=>{}){
  const geo=smussato(LATO,.17);
  const dadi=[0,1].map(k=>{
    const mats=FACCE.map(n=>{const t=faccia(n,TINTE[k]);return new THREE.MeshStandardMaterial({map:t,roughness:.18,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16});});
    const m=new THREE.Mesh(geo,mats);m.castShadow=true;
    m.position.set(k?.55:-.55,SU,2.6);scena.add(m);return m;
  });
  const finale=(v,giro)=>{
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...NORMALI[v]),new THREE.Vector3(0,1,0));
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),giro).multiply(q);
  };
  const centro=new THREE.Vector3(0,0,2.6);
  const posto=(k,c)=>new THREE.Vector3(c.x+(k?.75:-.75),SU,c.z);
  function mostra(d){dadi.forEach((m,k)=>{m.quaternion.copy(finale(d[k],k?.35:-.25));m.position.copy(posto(k,centro));});}
  /* sceglie un punto qualsiasi del centro del tabellone, mappa compresa */
  function scegli(){centro.set((Math.random()-.5)*6,0,(Math.random()-.5)*6);return centro;}
  function lancia(d){
    const lanci=dadi.map((m,k)=>({
      da:new THREE.Vector3(centro.x+(k?1.2:-.2)+Math.random(),3.4+Math.random(),centro.z+4),
      a:posto(k,centro).add(new THREE.Vector3((Math.random()-.5)*.4,0,(Math.random()-.5)*.8)),
      qf:finale(d[k],(Math.random()-.5)*2.4),
      asse:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),
      giri:Math.PI*(5+Math.random()*3)
    }));
    const q=new THREE.Quaternion(),doppio=d[0]===d[1];
    /* rimbalzi: [inizio, fine, altezza] */
    const salti=[[.42,.66,1.1],[.66,.82,.45],[.82,.9,.14]];
    let colpi=0,scie=0,fermo=false;const quando=[.42,.66,.82,.9];
    return tween(1700,t=>{
      while(colpi<quando.length&&t>=quando[colpi]){alRimbalzo(1-colpi*.22,doppio&&colpi===0);colpi++;}
      dadi.forEach((m,k)=>{
        const l=lanci[k],u=1-(1-Math.min(1,t/.93))**2;
        m.position.lerpVectors(l.da,l.a,u);
        let h=0;
        if(t<.42) h=(1-(t/.42)**2)*(l.da.y-l.a.y);
        else for(const [i,f,alto] of salti) if(t>=i&&t<f) h=Math.sin((t-i)/(f-i)*Math.PI)*alto*(k?.85:1);
        m.position.y=l.a.y+h;
        q.setFromAxisAngle(l.asse,l.giri*(1-Math.min(1,t/.93))**2.2);
        m.quaternion.copy(q).multiply(l.qf);
      });
      if(t<.8&&t-scie>.03){scie=t;dadi.forEach((m,k)=>alVolo(m.position,TINTE[k][0]));}
      if(!fermo&&t>=.93){fermo=true;dadi.forEach((m,k)=>alArrivo(m.position,TINTE[k][0]));}
    });
  }
  mostra([3,4]);
  return {lancia,mostra,scegli,posizioni:()=>dadi.map(m=>m.position.clone())};
}
