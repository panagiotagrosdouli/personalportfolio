"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {createCampusLabRobots} from "../../lib/campusLabRobotModels";
import {createAndroid} from "../../lib/androidModel";
import {loadICub,loadTurtlebot3} from "../../lib/icubModel";

const choices=[
 {id:"uav",label:"Campus laboratory UAV"},
 {id:"ugv",label:"Campus laboratory UGV"},
 {id:"android",label:"Cinematic articulated humanoid"},
 {id:"turtlebot",label:"Licensed TurtleBot3 Burger"},
 {id:"icub",label:"Licensed iCub reference"}
] as const;
type Choice=typeof choices[number]["id"];
function disposeTree(root:THREE.Object3D){
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();
 root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)ts.add(value);}}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
async function loadAsset(choice:Choice){
 if(choice==="android"){const root=createAndroid().root;return {root,subject:root};}
 if(choice==="turtlebot"||choice==="icub"){
  const base=process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"";
  const root=(await(choice==="turtlebot"?loadTurtlebot3(base):loadICub(base))).root;
  return {root,subject:root};
 }
 const models=createCampusLabRobots(),root=new THREE.Group();
 root.add(models.drone,models.ugv);models.drone.visible=choice==="uav";models.ugv.visible=choice==="ugv";
 return {root,subject:choice==="uav"?models.drone:models.ugv};
}
/** A demand-rendered inspection studio using the real production model
 * builders and licensed URDF loader. No simulation or mission claims. */
export function RobotAssetInspector(){
 const host=useRef<HTMLDivElement>(null),[choice,setChoice]=useState<Choice>("uav"),[status,setStatus]=useState("loading");
 useEffect(()=>{
  if(!host.current)return;
  const element=host.current;
  let cancelled=false,renderer:THREE.WebGLRenderer|undefined,controls:OrbitControls|undefined,observer:ResizeObserver|undefined;
  let environment:THREE.WebGLRenderTarget|undefined,scene:THREE.Scene|undefined;
  let ready=false;
  const boot=async()=>{
   try{
    const asset=await loadAsset(choice);
    if(cancelled){disposeTree(asset.root);return;}
    scene=new THREE.Scene();scene.background=new THREE.Color(0x26343e);scene.add(asset.root);
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    element.appendChild(renderer.domElement);
    const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
    try{environment=pmrem.fromScene(room,.05);scene.environment=environment.texture;scene.environmentIntensity=.85;}
    finally{room.dispose();pmrem.dispose();}
    scene.add(new THREE.HemisphereLight(0xeaf3ff,0x69757a,1.0));
    const key=new THREE.DirectionalLight(0xffefd9,2.1);key.position.set(-4,7,5);scene.add(key);
    const fill=new THREE.DirectionalLight(0xc8e3ff,1.1);fill.position.set(4,3,-5);scene.add(fill);
    const bounds=new THREE.Box3().setFromObject(asset.subject),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z,.01);
    const ground=new THREE.Mesh(new THREE.CircleGeometry(extent*2.7,64),new THREE.MeshStandardMaterial({color:0x43545c,roughness:.88}));
    ground.rotation.x=-Math.PI/2;ground.position.set(center.x,bounds.min.y-.005*extent,center.z);scene.add(ground);
    const camera=new THREE.PerspectiveCamera(38,1,extent*.006,extent*60);
    camera.position.copy(center).add(new THREE.Vector3(1.7,1.08,2.1).multiplyScalar(extent));
    controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(center);controls.enableDamping=false;controls.enablePan=false;controls.minDistance=extent*1.1;controls.maxDistance=extent*7;controls.update();
    let width=0,height=0;
    const render=()=>{
     if(cancelled||!renderer||!scene)return;
     const w=Math.max(1,element.clientWidth),h=Math.max(1,element.clientHeight);
     if(w!==width||h!==height){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();width=w;height=h;}
     renderer.render(scene,camera);
     element.dataset.drawCalls=String(renderer.info.render.calls);element.dataset.triangles=String(renderer.info.render.triangles);
    };
    controls.addEventListener("change",render);observer=new ResizeObserver(render);observer.observe(element);
    render();ready=true;setStatus("ready");
   }catch(error){if(!cancelled)setStatus("unavailable: "+(error instanceof Error?error.message:String(error)));}
  };
  void boot();
  return()=>{cancelled=true;observer?.disconnect();controls?.dispose();if(scene)disposeTree(scene);environment?.dispose();renderer?.dispose();renderer?.domElement.remove();if(ready){delete element.dataset.drawCalls;delete element.dataset.triangles;}};
 },[choice]);
 return <section aria-label="Robot asset inspection studio" style={{display:"grid",gap:10}}>
  <label>Inspect model <select aria-label="Inspection model" value={choice} onChange={e=>{setStatus("loading");setChoice(e.target.value as Choice);}}>{choices.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
  <div ref={host} data-model-state={status} aria-label="Interactive robot asset view" style={{width:"100%",height:"min(52vh,440px)",minHeight:240,background:"#26343e",overflow:"hidden",touchAction:"none"}}/>
  <p role="status" style={{margin:0,fontSize:13}}>{status==="ready"?"Ready · drag to orbit, scroll or pinch to zoom.":status==="loading"?"Loading production model…":status}</p>
  <p style={{margin:0,fontSize:12}}>Real model geometry and materials, separate studio lighting. Static inspection only; no motion or hardware validation. The iCub is a licensed reference, not the cinematic humanoid.</p>
 </section>;
}
