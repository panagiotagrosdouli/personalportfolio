"use client";
import {useEffect,useRef} from "react";
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import { animateICub, loadICub, type ICubRig } from "@/lib/icubModel";
export function CampusFlight({enabled,intro,onComplete,onSkip}:{enabled:boolean;intro:boolean;onComplete:()=>void;onSkip:()=>void}){
 const host=useRef<HTMLDivElement>(null), finish=useRef(onComplete), introMode=useRef(intro), skipButton=useRef<HTMLButtonElement>(null);
 useEffect(()=>{finish.current=onComplete;},[onComplete]);
 useEffect(()=>{introMode.current=intro;},[intro]);
 useEffect(()=>{if(intro)skipButton.current?.focus();},[intro]);
 useEffect(()=>{
  if(!enabled)return;
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{const id=requestAnimationFrame(()=>finish.current());return()=>cancelAnimationFrame(id);}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0xb9cbd4);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9cb6c5,35,100);const camera=new THREE.PerspectiveCamera(60,1,.1,180);
  scene.add(new THREE.HemisphereLight(0xfff3df,0x354c56,2.1));const sun=new THREE.DirectionalLight(0xffe6bf,3);sun.position.set(-15,30,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;sun.shadow.camera.far=100;sun.shadow.bias=-.0002;scene.add(sun);
  const mat=(color:number,metalness=0,roughness=.7)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const concrete=mat(0xb9c4c6),roof=mat(0x485d69),glass=mat(0x234a64,.65,.25),road=mat(0x42545b),grass=mat(0x597c68);
  function box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,parent:THREE.Object3D=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=h>.1;o.receiveShadow=true;parent.add(o);return o;}
  box(110,.25,110,0,-.15,0,grass);box(12,.04,90,0,0,0,road);box(85,.04,6,0,.01,6,road);
  const surfaces:THREE.Mesh[]=[];
  for(const [x,z,w,d,h] of [[-13,-8,17,13,6],[14,-12,18,14,8],[-15,12,16,12,5],[14,16,17,12,6],[-29,-15,10,14,4],[31,6,10,15,5]]){
    const b=box(w,h,d,x,h/2,z,concrete);surfaces.push(b);surfaces.push(box(w+.3,.3,d+.3,x,h+.15,z,roof));
    for(let f=1;f<h;f+=1.4)for(let k=-w/2+1;k<w/2-1;k+=2){box(1.25,.78,.05,x+k,f,z+d/2+.03,glass);box(1.25,.78,.05,x+k,f,z-d/2-.03,glass);}
    for(let f=1;f<h;f+=1.4)for(let k=-d/2+1;k<d/2-1;k+=2){box(.05,.78,1.25,x+w/2+.03,f,z+k,glass);box(.05,.78,1.25,x-w/2-.03,f,z+k,glass);}
  }
  const treeMat=mat(0x315e4d),trunk=mat(0x6a5546);
  for(let i=0;i<24;i++){const x=(i%2?1:-1)*(8+(i%3)*1.8),z=-36+i*3;box(.22,1.4,.22,x,.7,z,trunk);const tree=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,2),treeMat);tree.scale.y=1.45;tree.position.set(x,2.5,z);tree.castShadow=true;scene.add(tree);}
  const drone=new THREE.Group();scene.add(drone);let modelReady=false,disposed=false,humanoid:ICubRig|undefined,pointerX=0;
  const rotorParts:THREE.Object3D[]=[];
  const basePath=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";
  const loader=new GLTFLoader();
  loader.load(basePath+"/models/drone/drone.glb",(gltf)=>{
    const model=gltf.scene;model.updateMatrixWorld(true);
    const rawBounds=new THREE.Box3().setFromObject(model);const rawSize=rawBounds.getSize(new THREE.Vector3());
    const scale=1.35/Math.max(rawSize.x,rawSize.y,rawSize.z);model.scale.setScalar(scale);model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model);const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());
    model.position.sub(center);model.position.y+=size.y/2;
    model.traverse((node)=>{if(node instanceof THREE.Mesh){node.castShadow=true;node.receiveShadow=true;}if(/prop|rotor/i.test(node.name))rotorParts.push(node);});
    drone.add(model);modelReady=true;
  },undefined,()=>finish.current());
  const onPointerMove=(event:PointerEvent)=>{pointerX=(event.clientX/window.innerWidth)*2-1;};
  window.addEventListener("pointermove",onPointerMove,{passive:true});
  void loadICub(basePath).then((rig)=>{
    if(disposed)return;
    humanoid=rig;
    rig.root.rotation.y=Math.PI/2;
    rig.root.position.set(2.8,0,introMode.current?-22:-2.2);
    rig.root.traverse((object)=>{if(object instanceof THREE.Mesh){object.castShadow=true;object.receiveShadow=true;}});
    scene.add(rig.root);
  }).catch(()=>{ /* The portfolio remains usable if the optional local model cannot be parsed. */ });
  const max=12000,positions=new Float32Array(max*3),geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));geometry.setDrawRange(0,0);const cloud=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x8db8b5,size:.045,transparent:true,opacity:.52}));cloud.frustumCulled=false;scene.add(cloud);
  const raycaster=new THREE.Raycaster(),origin=new THREE.Vector3(),direction=new THREE.Vector3();const ground=scene.children[2];if(ground instanceof THREE.Mesh)surfaces.push(ground);
  const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);let n=0,lastScan=0;const hitPoint=new THREE.Vector3();
  const rayData=new Float32Array(24*6),rayGeo=new THREE.BufferGeometry();rayGeo.setAttribute("position",new THREE.BufferAttribute(rayData,3));const beams=new THREE.LineSegments(rayGeo,new THREE.LineBasicMaterial({color:0x55ffec,transparent:true,opacity:.10}));beams.frustumCulled=false;scene.add(beams);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();scene.updateMatrixWorld(true);
  let start=0,ambientStart=0,id=0,completed=false;const motionAllowed=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;const resume=()=>{if(document.visibilityState==="visible")id=requestAnimationFrame(draw);};const draw=(now:number)=>{if(!modelReady){renderer.render(scene,camera);id=requestAnimationFrame(draw);return;}if(!ambientStart)ambientStart=now;let t=0;if(introMode.current){if(!start)start=now;t=motionAllowed?Math.min(1,(now-start)/6500):0;const lift=Math.min(1,t/.35),travel=Math.max(0,(t-.15)/.85);drone.position.set(Math.sin(travel*Math.PI)*1.6,.7+lift*13,30-travel*56);drone.rotation.x=-.11*Math.sin(travel*Math.PI);if(t>=1&&!completed){completed=true;finish.current();}}else{const seconds=(now-ambientStart)/1000,scroll=window.scrollY;drone.position.set(Math.sin(seconds*.16+scroll*.0005)*3.4,3.4+Math.sin(seconds*.23)*.35,-1+Math.cos(seconds*.12)*2);drone.rotation.set(-.05*Math.cos(seconds*.16),.32+Math.sin(seconds*.11)*.16,.06*Math.sin(seconds*.16));camera.position.set(0,3.8,11);camera.lookAt(0,1.3,0);}if(humanoid){const elapsed=start?(now-start)/1000:0;const greeting=introMode.current?elapsed>5.4:elapsed>7&&elapsed<10;animateICub(humanoid,elapsed,pointerX,greeting);const targetZ=introMode.current?-22:-2.2;humanoid.root.position.z=THREE.MathUtils.damp(humanoid.root.position.z,targetZ,.8,1/60);}if(motionAllowed)rotorParts.forEach((r,i)=>r.rotation.y=now*.12*(i%2?1:-1));origin.copy(drone.position);origin.y+=.24;
   if(now-lastScan>65&&(motionAllowed||n===0)){lastScan=now;for(let i=0;i<24;i++){const a=i*Math.PI*2/24+now*.001,spread=.25+(i%4)*.26;direction.set(Math.cos(a)*spread,-1,Math.sin(a)*spread).normalize();raycaster.set(origin,direction);const hits=raycaster.intersectObjects(surfaces,false);const point=hits[0]?.point??raycaster.ray.intersectPlane(groundPlane,hitPoint);if(point){rayData.set([origin.x,origin.y,origin.z,point.x,point.y,point.z],i*6);if(n<max){positions.set([point.x,point.y+.05,point.z],n*3);n++;}}}geometry.attributes.position.needsUpdate=true;geometry.setDrawRange(0,n);rayGeo.attributes.position.needsUpdate=true;}
   if(introMode.current){camera.position.set(drone.position.x+3*(1-t),drone.position.y+1.6+2*t,drone.position.z+4+5*t);camera.lookAt(drone.position.x,Math.max(1,drone.position.y-2.1),drone.position.z-4);}renderer.render(scene,camera);if(document.visibilityState==="visible")id=requestAnimationFrame(draw);};id=requestAnimationFrame(draw);document.addEventListener("visibilitychange",resume);
  return()=>{disposed=true;window.removeEventListener("pointermove",onPointerMove);document.removeEventListener("visibilitychange",resume);cancelAnimationFrame(id);ro.disconnect();const materials=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.LineSegments){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
 },[enabled]);
 return <div className={enabled?(intro?"pg-campus-flight":"pg-campus-flight--ambient"):"pg-campus-flight--idle"} aria-hidden={intro?"false":"true"}><div className="pg-campus-render" ref={host}/><div className="pg-campus-caption"><span>01 / THE BEGINNING · 02 / PERCEIVE</span><strong>Democritus University of Thrace</strong><p>Where it all began. A quadrotor maps architectural surfaces through computed range observations.</p><small>Illustrative university-inspired simulation · synthetic geometric sensing · not actual DUTH footage</small></div>{intro&&<button ref={skipButton} className="pg-flight-skip" type="button" onClick={onSkip}>Skip intro <span aria-hidden="true">↗</span></button>}</div>;
}
