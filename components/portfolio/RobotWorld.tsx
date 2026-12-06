"use client";
import {useEffect,useRef,type RefObject} from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {walls,type Pose,type Beam} from "@/lib/portfolioSlam";

export type WorldState={pose:Pose;beams:Beam[];finished:boolean};
const scale=.025;
function humanoid(){
 const g=new THREE.Group(), white=new THREE.MeshStandardMaterial({color:0xd9e4e6,metalness:.48,roughness:.28}), black=new THREE.MeshStandardMaterial({color:0x111c25,metalness:.52,roughness:.23}), cyan=new THREE.MeshStandardMaterial({color:0x71e9f4,emissive:0x21b9df,emissiveIntensity:2});
 function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,mat=white){const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(w,h,d)*.22),mat);m.position.set(x,y,z);parent.add(m);return m;}
 function ball(parent:THREE.Object3D,r:number,x:number,y:number,z:number,mat=black){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,12),mat);m.position.set(x,y,z);parent.add(m);return m;}
 const torso=ball(g,.28,0,1.3,0,white);torso.scale.set(.94,1.12,.51);box(g,.30,.17,.22,0,.94,0,black);box(g,.31,.16,.22,0,.83,0,white);
 const head=new THREE.Group();head.position.set(0,1.81,0);g.add(head);
 const shell=ball(head,.19,0,0,0,white);shell.scale.set(1,1.16,.94);
 const visor=ball(head,.17,0,.025,.065,black);visor.scale.set(1,.68,.78);for(const s of [-1,1]){const eye=ball(head,.026,s*.074,.032,.18,cyan);eye.scale.set(1.7,.45,.48);}box(g,.11,.13,.11,0,1.62,0,black);
 for(const side of [-1,1]){ball(head,.048,side*.174,0,0,black);box(head,.025,.054,.025,side*.115,.02,.205,cyan);}
 const chest=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.025,40),black);chest.rotation.x=Math.PI/2;chest.position.set(0,1.29,.135);g.add(chest);
 const core=new THREE.Mesh(new THREE.TorusGeometry(.087,.009,10,40),cyan);core.position.set(0,1.29,.153);g.add(core);
 const arms:THREE.Group[]=[];for(const s of [-1,1]){const a=new THREE.Group();a.position.set(s*.31,1.49,0);g.add(a);arms.push(a);ball(a,.09,0,0,0);box(a,.13,.31,.14,0,-.18,0);ball(a,.07,0,-.36,0);box(a,.11,.28,.13,0,-.51,0);ball(a,.07,0,-.67,0,white);ball(g,.1,s*.14,.83,0);box(g,.17,.34,.19,s*.14,.62,0);ball(g,.09,s*.14,.41,0);box(g,.15,.28,.17,s*.14,.23,0);box(g,.19,.09,.32,s*.14,.065,.06,black);}
 return {g,arms,head,core};
}
function release(scene:THREE.Scene){const mats=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments||o instanceof THREE.Points){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>mats.add(m));}});mats.forEach(m=>m.dispose());}
export function RobotWorld({state}:{state:RefObject<WorldState>}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.setClearColor(0x26343e);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x26343e,.025);
  const camera=new THREE.PerspectiveCamera(67,1,.05,80);
  scene.add(new THREE.HemisphereLight(0xc8ecff,0x243546,2));const light=new THREE.DirectionalLight(0xc0eaff,3);light.position.set(8,12,7);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-16;light.shadow.camera.right=16;light.shadow.camera.top=16;light.shadow.camera.bottom=-16;light.shadow.bias=-.0002;scene.add(light);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(25,15),new THREE.MeshStandardMaterial({color:0x707b7e,roughness:.86,metalness:.04}));floor.rotation.x=-Math.PI/2;floor.position.set(11.25,-.025,6.25);floor.receiveShadow=true;scene.add(floor);
  const grid=new THREE.GridHelper(25,50,0x28586c,0x173749);grid.position.set(11.25,.01,6.25);grid.visible=false;scene.add(grid);
  const wallMat=new THREE.MeshStandardMaterial({color:0xb4bdbe,metalness:.05,roughness:.82});
  const edgeMat=new THREE.LineBasicMaterial({color:0x5d9bb4,transparent:true,opacity:.14});
  for(const [x,y,X,Y] of walls){const len=Math.hypot(X-x,Y-y)*scale,geo=new THREE.BoxGeometry(len,2.4,.09),m=new THREE.Mesh(geo,wallMat);m.position.set((x+X)*scale/2,1.2,(y+Y)*scale/2);m.rotation.y=-Math.atan2(Y-y,X-x);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),edgeMat));m.castShadow=true;m.receiveShadow=true;scene.add(m);}
  const portal=new THREE.Group();portal.position.set(20.3,1.3,5.5);portal.rotation.y=Math.PI/2;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.035,12,80),new THREE.MeshBasicMaterial({color:0x78edff}));portal.add(ring);portal.visible=false;scene.add(portal);
  const robot=new THREE.Group();const metal=new THREE.MeshStandardMaterial({color:0xe4f0f3,metalness:.6,roughness:.3});const base=new THREE.Mesh(new RoundedBoxGeometry(.78,.28,.55,4,.06),metal);base.position.y=.23;base.castShadow=true;robot.add(base);const sensor=new THREE.Mesh(new RoundedBoxGeometry(.21,.12,.32,3,.025),new THREE.MeshStandardMaterial({color:0x18272b,roughness:.3}));sensor.position.set(.4,.26,0);robot.add(sensor);for(const z of [-.08,.08]){const lens=new THREE.Mesh(new THREE.SphereGeometry(.038,16,12),new THREE.MeshStandardMaterial({color:0x344c56,metalness:.5,roughness:.14}));lens.position.set(.51,.26,z);robot.add(lens);}
  const lidar=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.12,24),new THREE.MeshStandardMaterial({color:0x3cdaf3,emissive:0x189ac5,emissiveIntensity:1.6}));lidar.position.y=.48;robot.add(lidar);const wheelMat=new THREE.MeshStandardMaterial({color:0x111b25});for(const x of [-.24,.24])for(const z of [-.31,.31]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,.12,18),wheelMat);m.rotation.x=Math.PI/2;m.position.set(x,.15,z);robot.add(m);}scene.add(robot);
  const data=new Float32Array(90*6);const geom=new THREE.BufferGeometry();geom.setAttribute("position",new THREE.BufferAttribute(data,3));const rays=new THREE.LineSegments(geom,new THREE.LineBasicMaterial({color:0x5df4e9,transparent:true,opacity:.09}));rays.frustumCulled=false;scene.add(rays);
  const pointsData=new Float32Array(90*3);const pg=new THREE.BufferGeometry();pg.setAttribute("position",new THREE.BufferAttribute(pointsData,3));const points=new THREE.Points(pg,new THREE.PointsMaterial({color:0xa0fff6,size:.065}));points.frustumCulled=false;scene.add(points);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();
  const target=new THREE.Vector3(),desired=new THREE.Vector3();let id=0;let first=true;
  const draw=(t:number)=>{const s=state.current,p=s.pose,x=p.x*scale,z=p.y*scale;robot.position.set(x,0,z);robot.rotation.y=-p.a;lidar.rotation.y=t*.004;portal.rotation.z=t*.0002;for(let i=0;i<90;i++){const b=s.beams[i];const a=p.a+(b?.a??0),r=(b?.r??0)*scale,ex=x+Math.cos(a)*r,ez=z+Math.sin(a)*r;data.set([x,.48,z,ex,.48,ez],i*6);pointsData.set([ex,b?.hit ? .48 : -10,ez],i*3);}geom.attributes.position.needsUpdate=true;pg.attributes.position.needsUpdate=true;
    desired.set(x-Math.cos(p.a)*2.1,1.8,z-Math.sin(p.a)*2.1);target.set(x+Math.cos(p.a)*2.8,.65,z+Math.sin(p.a)*2.8);if(first){camera.position.copy(desired);first=false;}else camera.position.lerp(desired,.08);camera.lookAt(target);renderer.render(scene,camera);id=requestAnimationFrame(draw);};id=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(id);observer.disconnect();release(scene);renderer.dispose();renderer.domElement.remove();};
 },[state]);
 return <div ref={host} className="pg-world-view" aria-label="Live 3D simulated robot environment"/>;
}
export function HumanoidGuide({speaking}:{speaking:boolean}){
 const host=useRef<HTMLDivElement>(null);const speakingRef=useRef(speaking);
 useEffect(()=>{speakingRef.current=speaking;},[speaking]);
 useEffect(()=>{const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{return;}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);renderer.setSize(150,210,false);el.appendChild(renderer.domElement);const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(34,150/210,.1,30);camera.position.set(2.4,1.6,5.5);camera.lookAt(0,1,0);scene.add(new THREE.HemisphereLight(0xe4f4ff,0x2d4860,3));const l=new THREE.DirectionalLight(0xe1ffff,4);l.position.set(3,5,4);scene.add(l);const {g,arms}=humanoid();scene.add(g);let id=0;const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;const draw=(t:number)=>{g.rotation.y=reduce?0:Math.sin(t*.00065)*.22;g.position.y=reduce?0:Math.sin(t*.0016)*.025;arms[0].rotation.z=.12+(reduce?0:Math.sin(t*.002)*.045);arms[1].rotation.z=-.12-(reduce?0:Math.sin(t*.002)*.045);arms[1].rotation.x= speakingRef.current&&!reduce?-.5+Math.sin(t*.004)*.35:0;renderer.render(scene,camera);id=requestAnimationFrame(draw);};id=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(id);release(scene);renderer.dispose();renderer.domElement.remove();};},[]);
 return <div ref={host} className="pg-humanoid" aria-hidden="true"/>;
}

export function HeroHumanoid(){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,30);
  camera.position.set(.26,1.72,3.35);camera.lookAt(0,1.42,0);
  scene.add(new THREE.HemisphereLight(0xe4f6ff,0x263645,2.4));
  const key=new THREE.DirectionalLight(0xffffff,3.8);key.position.set(-3,4,5);scene.add(key);
  const rim=new THREE.DirectionalLight(0x53d9f5,3.2);rim.position.set(3,2,-3);scene.add(rim);
  const {g,arms,head,core}=humanoid();scene.add(g);g.rotation.y=-.08;
  const rings=new THREE.Group();const ringMaterial=new THREE.MeshBasicMaterial({color:0x56c2d5,transparent:true,opacity:.18});
  for(const [radius,y] of [[.72,1.54],[.84,1.54],[.98,1.54]]){const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.003,6,96),ringMaterial);ring.position.set(0,y,-.55);rings.add(ring);}scene.add(rings);
  const pointer={x:0,y:0};const move=(e:PointerEvent)=>{pointer.x=(e.clientX/window.innerWidth-.5)*2;pointer.y=(e.clientY/window.innerHeight-.5)*2;};const reset=()=>{pointer.x=0;pointer.y=0;};
  const resize=()=>{if(!el.clientWidth||!el.clientHeight)return;renderer.setSize(el.clientWidth,el.clientHeight,false);camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");let id=0,visible=true;const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;});io.observe(el);
  window.addEventListener("pointermove",move,{passive:true});window.addEventListener("blur",reset);
  const draw=(t:number)=>{id=requestAnimationFrame(draw);if(!visible||document.hidden)return;const motion=reduced.matches?0:1;head.rotation.y+=(pointer.x*.56*motion-head.rotation.y)*.055;head.rotation.x+=(pointer.y*.16*motion-head.rotation.x)*.055;g.position.y=Math.sin(t*.0014)*.012*motion;arms[0].rotation.z=.16+Math.sin(t*.0012)*.025*motion;arms[1].rotation.z=-.16-Math.sin(t*.0012)*.025*motion;core.scale.setScalar(1+Math.sin(t*.002)*.07*motion);rings.rotation.z=t*.00007*motion;renderer.render(scene,camera);};id=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(id);ro.disconnect();io.disconnect();window.removeEventListener("pointermove",move);window.removeEventListener("blur",reset);release(scene);renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div ref={host} className="pg-hero-humanoid" aria-hidden="true"/>;
}
