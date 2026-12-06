"use client";
import {useEffect,useRef} from "react";
import * as THREE from "three";
export function LiveAtmosphere(){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});}catch{return;}
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(0,0,15);
  const count=26,segments=100,threads:THREE.Line[]=[];
  const materials:THREE.LineBasicMaterial[]=[];
  for(let j=0;j<count;j++){const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array((segments+1)*3),3));const mat=new THREE.LineBasicMaterial({color:j%5===0?0xc0ad85:0x56b6c8,transparent:true,opacity:.18});materials.push(mat);const line=new THREE.Line(geo,mat);line.frustumCulled=false;scene.add(line);threads.push(line);}
  const beads=new THREE.BufferGeometry();beads.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*3),3));const beadMat=new THREE.PointsMaterial({color:0x8dd8e1,size:.045,transparent:true,opacity:.65});const points=new THREE.Points(beads,beadMat);points.frustumCulled=false;scene.add(points);
  const pointer={x:0,y:0};const move=(e:PointerEvent)=>{pointer.x=e.clientX/innerWidth*2-1;pointer.y=1-e.clientY/innerHeight*2;};
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};resize();
  const theme=()=>{const dark=document.documentElement.dataset.theme==="dark";materials.forEach((m,j)=>{m.color.set(j%5===0?(dark?0xd4b983:0xa28859):(dark?0x72d5e0:0x367e89));m.opacity=dark ? .24 : .15;});};theme();const mo=new MutationObserver(theme);mo.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");let id=0,last=0;
  const draw=(now:number)=>{id=requestAnimationFrame(draw);if(document.hidden||now-last<32)return;last=now;const t=reduced.matches?0:now*.00016;const scroll=reduced.matches?0:window.scrollY*.001;const aspect=camera.aspect;const spread=Math.max(9,aspect*8);
   for(let j=0;j<count;j++){const pos=threads[j].geometry.attributes.position;const phase=j*.22;const strand=(j/(count-1)-.5)*2;
    for(let i=0;i<=segments;i++){const u=i/segments;const x=(u-.5)*spread*2;const envelope=Math.sin(u*Math.PI);const y=strand*3.1+Math.sin(u*7+phase+t+scroll*.24)*1.25*envelope+Math.sin(u*13-phase-t)*.35;const z=Math.cos(u*6+phase+t)*1.6*envelope+strand*.5;const px=pointer.x*spread*.5,py=pointer.y*4;const influence=reduced.matches?0:Math.exp(-((x-px)**2+(y-py)**2)*.24);pos.setXYZ(i,x,y+influence*pointer.y*.5,z+influence*1.1);}
    pos.needsUpdate=true;const k=Math.floor(((t*.16+j*.071)%1)*segments);beads.attributes.position.setXYZ(j,pos.getX(k),pos.getY(k),pos.getZ(k));
   }beads.attributes.position.needsUpdate=true;camera.position.x+=(pointer.x*.28*(reduced.matches?0:1)-camera.position.x)*.04;camera.lookAt(0,0,0);renderer.render(scene,camera);
  };id=requestAnimationFrame(draw);window.addEventListener("resize",resize);window.addEventListener("pointermove",move,{passive:true});
  return()=>{cancelAnimationFrame(id);mo.disconnect();window.removeEventListener("resize",resize);window.removeEventListener("pointermove",move);threads.forEach(l=>l.geometry.dispose());materials.forEach(m=>m.dispose());beads.dispose();beadMat.dispose();renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div ref={host} className="pg-live-atmosphere" aria-hidden="true"/>;
}
