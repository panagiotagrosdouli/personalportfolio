"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {createNativeDisplayResize} from "../../lib/nativeDisplay";
import {observeDisplayResolution} from "../../lib/displayResolution";
import type {CampusIndoorMultifloor} from "../../lib/campusIndoorMultifloor";
import {indoorLayer} from "../../lib/campusIndoorSharedMap";
import {CampusIndoorWorld,INDOOR_FLOOR_HEIGHT} from "../../lib/campusIndoorWorld";
import {createIndoorExteriorCutaway} from "../../lib/campusIndoorModel";
import {createAndroid,applyHumanoidRoute,sampleAndroidSoleError} from "../../lib/androidModel";
import type {IndoorWalkingPlayback} from "../../lib/campusIndoorHumanoid";
function createView(host:HTMLDivElement,run:CampusIndoorMultifloor){
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});
 host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101e28);
 const camera=new THREE.PerspectiveCamera(42,1,.1,120),resize=createNativeDisplayResize(renderer,camera);camera.position.set(33,29,30);camera.lookAt(12,1.6,9);
 const layers=[0,1].map(floor=>{
  const y=floor*INDOOR_FLOOR_HEIGHT;
  const boundary=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[0,0],[24,0],[24,18],[0,18]].map(([x,z])=>new THREE.Vector3(x,y,z))),new THREE.LineBasicMaterial({color:0x91a9b5}));scene.add(boundary);
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));scene.add(mesh);
  return {mesh,key:""};
 });
 const plant=new THREE.Group();plant.name="Synthetic physical floor geometry (evaluation only)";plant.visible=false;scene.add(plant);
 for(const floor of [0,1] as const){
  const world=floor===0?run.ground.world:new CampusIndoorWorld(1,"sealed",run.furnished);
  const model=createIndoorExteriorCutaway(world);model.setCutaway(.46);model.root.position.y=floor*INDOOR_FLOOR_HEIGHT;plant.add(model.root);
 }
 const lift=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(2.125,0,9.125),new THREE.Vector3(2.125,INDOOR_FLOOR_HEIGHT,9.125)]),new THREE.LineBasicMaterial({color:0x8ab5ef}));scene.add(lift);
 const robot=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12),new THREE.MeshBasicMaterial({color:0xe9b46d}));scene.add(robot);
 const rig=createAndroid();rig.root.visible=false;scene.add(rig.root);
 scene.add(new THREE.HemisphereLight(0xeaf4ff,0x75818b,2.1));const sun=new THREE.DirectionalLight(0xffefd9,2.2);sun.position.set(6,15,4);scene.add(sun);
 const scratch=new THREE.Vector3();
 const free=new THREE.Color(0x4d9d73),occupied=new THREE.Color(0xffe6a3);
 function render(run:CampusIndoorMultifloor,preferRefined:boolean,walking:IndoorWalkingPlayback|null,time:number,showPlant:boolean){
  plant.visible=showPlant;for(const layer of layers)layer.mesh.visible=!showPlant;
  for(const [floor,m] of [[0,run.ground],[1,run.upper]] as const){
   const slot=layers[floor],layer=m?indoorLayer(m,preferRefined):null;
   const key=layer?layer.meta.kind+":"+layer.meta.revision:"unavailable";
   if(slot.key===key)continue;
   const positions:number[]=[],colors:number[]=[];
   if(layer){
    const r=layer.map.resolution/2,y=layer.meta.elevationM+.015;
    for(const c of layer.map.observed()){
     const {x,z}=c.position,col=c.state==="free"?free:occupied;
     positions.push(x-r,y,z-r,x+r,y,z-r,x+r,y,z+r,x-r,y,z-r,x+r,y,z+r,x-r,y,z+r);
     for(let i=0;i<6;i++)colors.push(col.r,col.g,col.b);
    }
   }
   const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
   slot.mesh.geometry.dispose();slot.mesh.geometry=geometry;slot.key=key;
  }
  const p=run.position;robot.position.set(p.x,p.y+.38,p.z);
  rig.root.visible=!!walking;let soleError:number|null=null;
  if(walking){
   const sample=applyHumanoidRoute(rig,walking.plan,time);rig.root.updateMatrixWorld(true);
   soleError=Math.max(sampleAndroidSoleError(rig,sample,0,scratch),sampleAndroidSoleError(rig,sample,1,scratch));
   // Sole error is evaluated in the local floor plane before elevation.
   rig.root.position.y+=walking.receipt.floor*INDOOR_FLOOR_HEIGHT;
   camera.position.set(sample.center.x+4.4,walking.receipt.floor*INDOOR_FLOOR_HEIGHT+3.1,sample.center.z+4.4);camera.lookAt(sample.center.x,walking.receipt.floor*INDOOR_FLOOR_HEIGHT+.8,sample.center.z);
  }else{camera.position.set(33,29,30);camera.lookAt(12,1.6,9);}
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);resize(w,h,window.devicePixelRatio);renderer.render(scene,camera);return soleError;
 }
 function dispose(){const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)ts.add(value);}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();}
 return {render,dispose};
}
export function CampusIndoorSharedScene({run,revision,preferRefined,walking=null,time=0}:{run:CampusIndoorMultifloor;revision:number;preferRefined:boolean;walking?:IndoorWalkingPlayback|null;time?:number}){
 const host=useRef<HTMLDivElement>(null),view=useRef<ReturnType<typeof createView>|null>(null),[enabled,setEnabled]=useState(false),[failed,setFailed]=useState(false),[soleError,setSoleError]=useState<number|null>(null),[showPlant,setShowPlant]=useState(false);
 useEffect(()=>{
  if(!enabled||!host.current)return;
  let frame=0,instance:ReturnType<typeof createView>|undefined;
  try{instance=createView(host.current,run);view.current=instance;}catch{frame=requestAnimationFrame(()=>setFailed(true));}
  return()=>{cancelAnimationFrame(frame);instance?.dispose();view.current=null;};
 },[run,enabled]);
 useEffect(()=>{
  if(!enabled||!host.current||!view.current)return;
  const draw=()=>{try{setSoleError(view.current?.render(run,preferRefined,walking,time,showPlant)??null);}catch{setFailed(true);}};
  const frame=requestAnimationFrame(draw),observer=new ResizeObserver(draw);observer.observe(host.current);const stop=observeDisplayResolution(window,draw);return()=>{cancelAnimationFrame(frame);observer.disconnect();stop();};
 },[run,revision,preferRefined,enabled,walking,time,showPlant]);
 return <section aria-label="Shared metric layered map" style={{display:"grid",gap:6}}>
  <button type="button" onClick={()=>{setFailed(false);setEnabled(v=>!v);}}>{enabled?"Hide shared 3D map":"Show shared 3D map"}</button>
  {enabled&&<><label><input type="checkbox" checked={showPlant} onChange={e=>setShowPlant(e.target.checked)}/> Inspect synthetic physical layout (evaluation only)</label><div ref={host} style={{width:"100%",height:340,background:"#101e28"}} aria-label="Observed occupancy layers at their physical elevations"/><p style={{margin:0,fontSize:12}}>{showPlant?"Physical geometry for evaluation only; not an observed map and never a planner input.":"Observed floor cells at synthetic elevations, green free, cream occupied, omitted unknown."} Amber sphere: simulator plant position (evaluation only). Blue vertical line: abstract lift. Not a volumetric map.</p></>}
  {enabled&&walking&&<p style={{margin:0,fontSize:12}}>Articulated reference playback · floor {walking.receipt.floor} · {time.toFixed(2)} s · current rendered sole error {soleError===null?"—":Number.isFinite(soleError)?soleError.toFixed(5)+" m":"invalid"}. This is a geometric alignment check, not contact dynamics.</p>}
  {failed&&<p role="status">WebGL unavailable; floor maps and JSON export remain available.</p>}
 </section>;
}
