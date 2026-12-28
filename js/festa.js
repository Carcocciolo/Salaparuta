/* Effetti di festa, accesi solo quando succede qualcosa: fuochi, onde d'urto e colonne di luce. */
import * as THREE from '../lib/three.module.min.js';

function disco(){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.6,'#fff');g.addColorStop(1,'#ffffff00');
  x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}

export function creaFesta(scena){
  const punto=disco(),COL=['#ff3b6b','#ffb300','#1ea7ff','#35c94a'];
  const razzoGeo=new THREE.SphereGeometry(.13,8,6);
  const vivi=[];
  function fuoco(p,colore=COL[Math.floor(Math.random()*4)],n=80,forza=3.4){
    const pos=new Float32Array(n*3),vel=[];
    for(let k=0;k<n;k++){
      pos.set([p.x,p.y,p.z],k*3);
      vel.push(new THREE.Vector3().randomDirection().multiplyScalar(forza*(.55+Math.random()*.45)));
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const m=new THREE.PointsMaterial({color:colore,size:.3,map:punto,transparent:true,depthWrite:false,fog:false});
    const o=new THREE.Points(g,m);o.frustumCulled=false;scena.add(o);
    vivi.push({o,eta:0,vita:1.3,passo(u,dt){
      const a=g.attributes.position;
      vel.forEach((v,k)=>{v.y-=1.9*dt;v.multiplyScalar(1-dt*1.5);a.array[k*3]+=v.x*dt;a.array[k*3+1]+=v.y*dt;a.array[k*3+2]+=v.z*dt;});
      a.needsUpdate=true;m.opacity=1-u*u;
    }});
  }
  /* razzo che sale e scoppia */
  function razzo(p,colore){
    const m=new THREE.Mesh(razzoGeo,new THREE.MeshBasicMaterial({color:'#ffcf33'}));m.position.set(p.x,0,p.z);scena.add(m);
    vivi.push({o:m,eta:0,vita:.55,passo(u){m.position.y=p.y*(1-(1-u)**2);},fine(){fuoco(p,colore);}});
  }
  function onda(p,colore,raggio=1.6,vita=.55){
    const m=new THREE.Mesh(new THREE.RingGeometry(.82,1,40),new THREE.MeshBasicMaterial({color:colore,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
    m.rotation.x=-Math.PI/2;m.position.copy(p);scena.add(m);
    vivi.push({o:m,eta:0,vita,passo(u){m.scale.setScalar(.15+(1-(1-u)**3)*raggio);m.material.opacity=1-u;}});
  }
  function colonna(p,colore,vita=1.4,largo=.55){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(largo,largo,6,24,1,true),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,
      uniforms:{c:{value:new THREE.Color(colore)},f:{value:1}},
      vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 c;uniform float f;varying float h;void main(){gl_FragColor=linearToOutputTexel(vec4(c,(1.-h)*(1.-h)*f*.6));}'
    }));
    m.position.set(p.x,p.y+3,p.z);scena.add(m);
    vivi.push({o:m,eta:0,vita,passo(u){m.material.uniforms.f.value=Math.sin(Math.min(1,u*1.15)*Math.PI);m.scale.x=m.scale.z=1.25-u*.5;}});
  }
  return {
    fuoco,razzo,onda,colonna,
    avanza(dt){
      for(let k=vivi.length-1;k>=0;k--){
        const s=vivi[k];s.eta+=dt;const u=s.eta/s.vita;
        if(u>=1){scena.remove(s.o);if(s.o.geometry!==razzoGeo) s.o.geometry.dispose();s.o.material.dispose();vivi.splice(k,1);s.fine?.();continue;}
        s.passo(u,dt);
      }
    }
  };
}
