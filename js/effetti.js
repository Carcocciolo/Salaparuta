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
  const pezzi=[];
  const gMoneta=new THREE.CylinderGeometry(.1,.1,.03,14),gCoriandolo=new THREE.PlaneGeometry(.11,.07);
  const oro=new THREE.MeshStandardMaterial({color:0xf2c53d,emissive:0x6a4a00,metalness:.5,roughness:.35});
  const carte=['#ff2e63','#ffc400','#19b7ff','#35c759','#fbf6ea'].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
  function lancia(geo,m,p,v,g,vita,suolo=-9){
    const o=new THREE.Mesh(geo,m);o.position.copy(p);o.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);scena.add(o);
    pezzi.push({o,v,g,vita,suolo,eta:0,giro:4+Math.random()*9});
  }
  const caso=a=>(Math.random()-.5)*a;
  const punta=new THREE.Shape();
  for(let k=0;k<10;k++){const a=k*Math.PI/5+Math.PI/2,r=k%2?.07:.16;punta[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
  const gStella=new THREE.ShapeGeometry(punta);
  const gialli=['#ffd400','#fff27a','#ff9d00','#ffffff'].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
  return {
    /* monete che piovono sulla pedina (incasso) o che le schizzano via (pagamento) */
    monete(p,incasso){
      for(let k=0;k<14;k++){
        if(incasso) lancia(gMoneta,oro,new THREE.Vector3(p.x+caso(.5),p.y+1.9+k*.13,p.z+caso(.5)),new THREE.Vector3(0,-1.6,0),4,1.2,p.y+.3);
        else lancia(gMoneta,oro,new THREE.Vector3(p.x,p.y+.5,p.z),new THREE.Vector3(caso(2.6),1.6+Math.random()*1.8,caso(2.6)),7,1.2,.1);
      }
    },
    stelle(p,n=18,forza=3){
      for(let k=0;k<n;k++){const a=k/n*Math.PI*2+Math.random();lancia(gStella,gialli[k%4],p,new THREE.Vector3(Math.cos(a)*forza*(.4+Math.random()*.6),2+Math.random()*forza,Math.sin(a)*forza*(.4+Math.random()*.6)),6,1.1,.12);}
    },
    /* pioggia di monete d'oro su un punto */
    pioggia(p,n=40){
      for(let k=0;k<n;k++) lancia(gMoneta,oro,new THREE.Vector3(p.x+caso(3),p.y+2.5+Math.random()*3.5,p.z+caso(3)),new THREE.Vector3(0,-1,0),5,1.8,.1);
    },
    coriandoli(p,n=130){
      for(let k=0;k<n;k++) lancia(gCoriandolo,carte[k%carte.length],p,new THREE.Vector3(caso(4),1.5+Math.random()*3.6,caso(4)),3.6,2.4,.1);
    },
    scia:(p,colore)=>sbuffo(p,colore,0,0,0,.4,.9),
    polvere(p){for(let k=0;k<16;k++){const a=k/16*Math.PI*2;sbuffo(p,'#fff3c4',Math.cos(a)*1.1,.5+Math.random(),Math.sin(a)*1.1,.7,1.2);}},
    avanza(dt){
      for(let k=pezzi.length-1;k>=0;k--){
        const c=pezzi[k];c.eta+=dt;
        if(c.eta>=c.vita){scena.remove(c.o);pezzi.splice(k,1);continue;}
        c.v.y-=c.g*dt;c.v.multiplyScalar(1-dt*.5);c.o.position.addScaledVector(c.v,dt);
        if(c.o.position.y<c.suolo){c.o.position.y=c.suolo;c.v.set(0,0,0);} else {c.o.rotation.x+=c.giro*dt;c.o.rotation.z+=c.giro*dt*.4;}
      }
      for(let k=vive.length-1;k>=0;k--){
        const s=vive[k];s.eta+=dt;const u=s.eta/s.vita;
        if(u>=1){scena.remove(s.m);s.m.material.dispose();vive.splice(k,1);continue;}
        s.m.position.addScaledVector(s.v,dt);s.m.material.opacity=.6*(1-u);s.m.scale.setScalar(s.scala*(1-u*.6));
      }
    }
  };
}
