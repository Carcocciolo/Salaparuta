/* Due dadi 3D: il risultato e' deciso dalle regole, l'animazione atterra su quella faccia. */
import * as THREE from '../lib/three.module.min.js';

const PUNTI={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
/* ordine facce BoxGeometry: +x -x +y -y +z -z */
const FACCE=[3,4,1,6,2,5];
const NORMALI={3:[1,0,0],4:[-1,0,0],1:[0,1,0],6:[0,-1,0],2:[0,0,1],5:[0,0,-1]};
const LATO=.72,SU=LATO/2+.14;

function faccia(n){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#fffaf0';x.fillRect(0,0,128,128);
  x.strokeStyle='#d8cdb4';x.lineWidth=6;x.strokeRect(3,3,122,122);
  x.fillStyle=n===1?'#b9532f':'#1f2440';
  for(const [i,j] of PUNTI[n]){x.beginPath();x.arc(32+i*32,32+j*32,n===1?17:12,0,7);x.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function creaDadi(scena,tween,alRimbalzo=()=>{}){
  const geo=new THREE.BoxGeometry(LATO,LATO,LATO);
  const mats=FACCE.map(n=>new THREE.MeshStandardMaterial({map:faccia(n),roughness:.3}));
  const dadi=[0,1].map(k=>{
    const m=new THREE.Mesh(geo,mats);m.castShadow=true;
    m.position.set(k?.55:-.55,SU,2.6);scena.add(m);return m;
  });
  const finale=(v,giro)=>{
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...NORMALI[v]),new THREE.Vector3(0,1,0));
    return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),giro).multiply(q);
  };
  const centro=new THREE.Vector3(0,0,2.6);
  const posto=(k,c)=>new THREE.Vector3(c.x+(k?.65:-.65),SU,c.z);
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
    let colpi=0;const quando=[.42,.66,.82,.9];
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
    });
  }
  mostra([3,4]);
  return {lancia,mostra,scegli,posizioni:()=>dadi.map(m=>m.position.clone())};
}
