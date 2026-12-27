/* La cornice da festa di paese: cielo di notte, stelle, luminarie attorno al tavolo,
   lucciole, fuochi d'artificio, onde d'urto e colonne di luce. */
import * as THREE from '../lib/three.module.min.js';

const caso=a=>(Math.random()-.5)*a;
function disco(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffffffcc');g.addColorStop(1,'#ffffff00');
  x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}
function cielo(){
  const c=document.createElement('canvas');c.width=16;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#03061a');g.addColorStop(.45,'#111a4a');g.addColorStop(.72,'#3a2264');g.addColorStop(.88,'#8a3a5c');g.addColorStop(1,'#d0704a');
  x.fillStyle=g;x.fillRect(0,0,16,512);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function creaFesta(scena){
  const punto=disco();
  scena.background=cielo();
  const nuvola=(n,posto,colore,misura,opacita=1)=>{
    const p=new Float32Array(n*3);for(let k=0;k<n;k++) p.set(posto(k),k*3);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
    const o=new THREE.Points(g,new THREE.PointsMaterial({color:colore,size:misura,map:punto,transparent:true,opacity:opacita,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
    o.frustumCulled=false;scena.add(o);return o;
  };
  nuvola(500,()=>{const a=Math.random()*7,h=Math.random()*.9+.03,r=80;return [Math.cos(a)*r*Math.sqrt(1-h*h),h*r,Math.sin(a)*r*Math.sqrt(1-h*h)];},0xfff4d0,.7);
  const lucciole=nuvola(90,()=>[caso(30),.4+Math.random()*4,caso(26)],0xffd36b,.16,.8);
  const base=lucciole.geometry.attributes.position.array.slice();

  /* pali e fili di lampadine su tre lati del tavolo */
  const COL=[0xff3b6b,0xffc400,0x25c4ff,0x55e07a];
  const lampade=COL.map(c=>new THREE.MeshBasicMaterial({color:c}));
  const bulbo=new THREE.SphereGeometry(.11,8,6),palo=new THREE.MeshStandardMaterial({color:0xf3ead2,roughness:.5});
  const angoli=[[-11.6,9],[-11.6,-10.4],[11.6,-10.4],[11.6,9]];
  for(const [x,z] of angoli){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.08,.13,4.4,10),palo);m.position.set(x,1.68,z);m.castShadow=true;scena.add(m);
    const s=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),lampade[1]);s.position.set(x,4,z);scena.add(s);
  }
  const filo=new THREE.LineBasicMaterial({color:0x2a2438});
  for(let l=0;l<3;l++){
    const [a,b]=[angoli[l],angoli[l+1]];
    for(const [alto,pancia,n] of [[3.9,1.1,34],[2.9,1.7,26]]){
      const pts=[];
      for(let k=0;k<=n;k++){
        const u=k/n,p=new THREE.Vector3(a[0]+(b[0]-a[0])*u,alto-Math.sin(u*Math.PI*3)**2*pancia*.6,a[1]+(b[1]-a[1])*u);
        pts.push(p);const m=new THREE.Mesh(bulbo,lampade[(k+l)%4]);m.position.copy(p);m.position.y-=.12;scena.add(m);
      }
      scena.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),filo));
    }
  }

  /* ---------- fuochi, onde e colonne ---------- */
  const vivi=[];
  function fuoco(p,colore=COL[Math.floor(Math.random()*4)],n=150,forza=3.4){
    const pos=new Float32Array(n*3),vel=[];
    for(let k=0;k<n;k++){
      pos.set([p.x,p.y,p.z],k*3);
      const v=new THREE.Vector3().randomDirection().multiplyScalar(forza*(.55+Math.random()*.45));vel.push(v);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const m=new THREE.PointsMaterial({color:new THREE.Color(colore).multiplyScalar(2.2),size:.24,map:punto,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
    const o=new THREE.Points(g,m);o.frustumCulled=false;scena.add(o);
    vivi.push({o,eta:0,vita:1.5,passo(u,dt){
      const a=g.attributes.position;
      vel.forEach((v,k)=>{v.y-=1.9*dt;v.multiplyScalar(1-dt*1.5);a.array[k*3]+=v.x*dt;a.array[k*3+1]+=v.y*dt;a.array[k*3+2]+=v.z*dt;});
      a.needsUpdate=true;m.opacity=1-u*u;
    }});
  }
  /* razzo che sale e scoppia */
  function razzo(p,colore){
    const m=new THREE.Mesh(bulbo,new THREE.MeshBasicMaterial({color:0xfff0b0}));m.position.set(p.x,0,p.z);scena.add(m);
    vivi.push({o:m,eta:0,vita:.55,passo(u){m.position.y=p.y*(1-(1-u)**2);},fine(){fuoco(p,colore);}});
  }
  function onda(p,colore,raggio=1.6,vita=.55){
    const m=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),new THREE.MeshBasicMaterial({color:new THREE.Color(colore).multiplyScalar(1.15),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
    m.rotation.x=-Math.PI/2;m.position.copy(p);scena.add(m);
    vivi.push({o:m,eta:0,vita,passo(u){m.scale.setScalar(.15+(1-(1-u)**3)*raggio);m.material.opacity=(1-u)*.8;}});
  }
  function colonna(p,colore,vita=1.4,largo=.55){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(largo,largo,6,28,1,true),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      uniforms:{c:{value:new THREE.Color(colore)},f:{value:1}},
      vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 c;uniform float f;varying float h;void main(){float a=(1.-h)*(1.-h)*f;gl_FragColor=vec4(c*a*.85,a*.7);}'
    }));
    m.position.set(p.x,p.y+3,p.z);scena.add(m);
    vivi.push({o:m,eta:0,vita,passo(u){m.material.uniforms.f.value=Math.sin(Math.min(1,u*1.15)*Math.PI);m.scale.x=m.scale.z=1.25-u*.5;}});
  }

  let prossimo=3,leggera=false;
  return {
    fuoco,razzo,onda,colonna,
    leggera(v){leggera=v;lucciole.visible=!v;},
    avanza(dt,t){
      for(let k=vivi.length-1;k>=0;k--){
        const s=vivi[k];s.eta+=dt;const u=s.eta/s.vita;
        if(u>=1){scena.remove(s.o);if(s.o.geometry!==bulbo) s.o.geometry.dispose();s.o.material.dispose();vivi.splice(k,1);s.fine?.();continue;}
        s.passo(u,dt);
      }
      /* le lampadine respirano a turno */
      lampade.forEach((m,k)=>m.color.set(COL[k]).multiplyScalar(1.15+1.1*Math.max(0,Math.sin(t/380+k*1.57))));
      if(!leggera){
        const a=lucciole.geometry.attributes.position;
        for(let k=0;k<a.count;k++){a.array[k*3]=base[k*3]+Math.sin(t/1700+k)*.7;a.array[k*3+1]=base[k*3+1]+Math.sin(t/1100+k*2)*.3;}
        a.needsUpdate=true;
        /* ogni tanto, in lontananza, un fuoco della festa */
        prossimo-=dt;
        if(prossimo<0){prossimo=3+Math.random()*5;razzo(new THREE.Vector3(caso(30),4+Math.random()*3,-14-Math.random()*6));}
      }
    }
  };
}
