/* Texture disegnate al volo ed effetti: legno, carta, tegole, scia, polvere. */
import * as THREE from '../lib/three.module.min.js';

function tex(w,h,disegna,ripeti=1){
  const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(ripeti,ripeti);return t;
}
export const legno=()=>tex(512,512,(x,W,H)=>{
  x.fillStyle='#8a3f1c';x.fillRect(0,0,W,H);
  for(let k=0;k<220;k++){
    const y=Math.random()*H;x.strokeStyle=Math.random()<.5?'#5e260f55':'#c96f3544';x.lineWidth=1+Math.random()*4;
    x.beginPath();x.moveTo(0,y);x.bezierCurveTo(W*.3,y+Math.random()*14-7,W*.7,y+Math.random()*14-7,W,y);x.stroke();
  }
  for(let y=0;y<H;y+=128){x.fillStyle='#3d1808';x.fillRect(0,y,W,3);}
},3);
/* grana di carta, da sovrapporre a una tela gia' disegnata */
export function grana(x,w,h){
  for(let k=0;k<w*h/90;k++){
    x.fillStyle=Math.random()<.5?'#00000010':'#ffffff28';
    x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1);
  }
}
let coppi=null;
export const tegole=()=>coppi||(coppi=tex(128,128,(x,W,H)=>{
  x.fillStyle='#fff';x.fillRect(0,0,W,H);
  for(let r=0;r<5;r++) for(let k=0;k<9;k++){
    const cx=k*16+(r%2)*8,cy=r*26;
    x.fillStyle=(k+r)%3?'#d8d0c8':'#f4efe8';x.beginPath();x.arc(cx,cy+16,8,0,Math.PI);x.rect(cx-8,cy,16,16);x.fill();
    x.strokeStyle='#7a6a5e';x.lineWidth=2;x.beginPath();x.arc(cx,cy+16,8,0,Math.PI);x.stroke();
  }
},2));

export function creaParticelle(scena){
  const vive=[],geo=new THREE.SphereGeometry(.09,8,6);
  function sbuffo(p,colore,vx=0,vy=0,vz=0,vita=.45,scala=1){
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:colore,transparent:true,depthWrite:false}));
    m.position.copy(p);m.scale.setScalar(scala);scena.add(m);
    vive.push({m,v:new THREE.Vector3(vx,vy,vz),eta:0,vita,scala});
  }
  return {
    scia:(p,colore)=>sbuffo(p,colore,0,0,0,.4,.9),
    polvere(p){for(let k=0;k<16;k++){const a=k/16*Math.PI*2;sbuffo(p,'#fff3c4',Math.cos(a)*1.1,.5+Math.random(),Math.sin(a)*1.1,.7,1.2);}},
    avanza(dt){
      for(let k=vive.length-1;k>=0;k--){
        const s=vive[k];s.eta+=dt;const u=s.eta/s.vita;
        if(u>=1){scena.remove(s.m);s.m.material.dispose();vive.splice(k,1);continue;}
        s.m.position.addScaledVector(s.v,dt);s.m.material.opacity=.6*(1-u);s.m.scale.setScalar(s.scala*(1-u*.6));
      }
    }
  };
}
