"use client";
import {useEffect,useRef,useState,useId} from "react";
import styles from "./RobotAssetInspector.module.css";
import * as THREE from "three";
import {PLYLoader} from "three/addons/loaders/PLYLoader.js";
import {validateLocalPointCloud} from "../../lib/localPointCloud";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {validateLocalGlb} from "../../lib/independentGlb";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {createCampusLabRobots} from "../../lib/campusLabRobotModels";
import {createAndroid} from "../../lib/androidModel";
import {createCinematicDrone} from "../../lib/cinematicDroneModel";
import {studioCameraDistance} from "../../lib/studioFraming";
import {createOutdoorRadiance} from "../../lib/outdoorRadiance";
import {loadICub,loadTurtlebot3} from "../../lib/icubModel";
import {campusWorldFromGeoJSON} from "../../lib/campusMetricWorld";
import {createCampusExteriorModel} from "../../lib/campusExteriorModel";
import {CampusIndoorWorld,INDOOR_FLOOR_HEIGHT} from "../../lib/campusIndoorWorld";
import {createIndoorExteriorCutaway} from "../../lib/campusIndoorModel";

const choices=[
 {id:"uav",label:"Campus laboratory UAV"},
 {id:"cinematic-uav",label:"Primary cinematic survey UAV"},
 {id:"ugv",label:"Campus laboratory UGV"},
 {id:"android",label:"Cinematic articulated humanoid"},
 {id:"turtlebot",label:"Licensed TurtleBot3 Burger"},
 {id:"icub",label:"Licensed iCub reference"},
 {id:"advanced-campus",label:"Advanced DUTH architectural reconstruction"},
 {id:"campus",label:"Mapped campus-scale exterior"},
 {id:"indoor",label:"Furnished synthetic ground floor"},
 {id:"multifloor",label:"Two synthetic floors · exploded view"},
 {id:"local-glb",label:"Independent architectural GLB (local file)"},
 {id:"local-ply",label:"Photogrammetric point cloud (local PLY)"}
] as const;
type Choice=typeof choices[number]["id"];
function disposeTree(root:THREE.Object3D){
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();
 root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)ts.add(value);}}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
async function loadAsset(choice:Choice,signal:AbortSignal,localFile:File|null){
 if(choice==="advanced-campus"){
  const base=process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"";
  const response=await fetch(base+"/models/campus/duth-advanced-campus.glb",{signal});
  if(!response.ok)throw Error("Independent campus asset unavailable");
  const buffer=await response.arrayBuffer();validateLocalGlb(buffer);
  if(signal.aborted)throw Error("Selection cancelled");
  const {scene:root}=await new GLTFLoader().parseAsync(buffer,"");
  const subject=root.getObjectByName("Architecture");
  if(!subject||new THREE.Box3().setFromObject(subject).isEmpty()){disposeTree(root);throw Error("Invalid architectural mesh");}
  root.traverse(o=>{if(o instanceof THREE.Mesh)o.receiveShadow=true;});
  return {root,subject};
 }
 if(choice==="local-ply"){
  if(!localFile)throw Error("Select a COLMAP binary PLY file");
  const buffer=await localFile.arrayBuffer();const count=validateLocalPointCloud(buffer);
  if(signal.aborted)throw Error("Selection cancelled");
  const geometry=new PLYLoader().parse(buffer),positions=geometry.getAttribute("position");
  if(!positions||positions.count!==count||!Array.from(positions.array).every(Number.isFinite)){geometry.dispose();throw Error("Invalid point positions");}
  geometry.computeBoundingBox();const size=geometry.boundingBox!.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(extent)||extent<=0){geometry.dispose();throw Error("Degenerate point cloud");}
  const root=new THREE.Group(),points=new THREE.Points(geometry,new THREE.PointsMaterial({size:extent*.004,vertexColors:!!geometry.getAttribute("color"),color:0xffffff,sizeAttenuation:true}));
  root.add(points);return {root,subject:root};
 }
 if(choice==="local-glb"){
  if(!localFile)throw Error("Select an embedded GLB using the file input");
  const buffer=await localFile.arrayBuffer();validateLocalGlb(buffer);
  if(signal.aborted)throw Error("Selection cancelled");
  const {scene:root}=await new GLTFLoader().parseAsync(buffer,"");
  if(new THREE.Box3().setFromObject(root).isEmpty()){disposeTree(root);throw Error("Empty model");}
  return {root,subject:root};
 }
 if(choice==="cinematic-uav"){const {rig,rotorParts}=createCinematicDrone();rotorParts.forEach(p=>{p.blur.visible=false;});return {root:rig,subject:rig};}
 if(choice==="campus"){
  const base=process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"";
  const response=await fetch(base+"/media/duth-ece-footprint.geojson",{signal});
  if(!response.ok)throw Error("Mapped campus footprint unavailable");
  const {root,building}=createCampusExteriorModel(campusWorldFromGeoJSON(await response.json()));
  return {root,subject:building};
 }
 if(choice==="indoor"||choice==="multifloor"){
  const root=new THREE.Group(),ground=createIndoorExteriorCutaway(new CampusIndoorWorld(0,"sealed",true));
  ground.setCutaway(.46);root.add(ground.root);
  if(choice==="multifloor"){
   const upper=createIndoorExteriorCutaway(new CampusIndoorWorld(1,"sealed",true));upper.setCutaway(.46);
   // Exploded presentation only; not a new physical floor registration.
   upper.root.position.set(0,INDOOR_FLOOR_HEIGHT+5,-6);root.add(upper.root);
  }
  return {root,subject:root};
 }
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
export function RobotAssetInspector({initialChoice="uav",immersive=false}:{initialChoice?:Choice;immersive?:boolean}){
 const host=useRef<HTMLDivElement>(null),[choice,setChoice]=useState<Choice>(initialChoice),[status,setStatus]=useState("loading"),[localFile,setLocalFile]=useState<File|null>(null);
 const viewAction=useRef<((view:"perspective"|"plan"|"facade"|"reset")=>void)|null>(null);
 const viewportId=useId();
 useEffect(()=>{
  if(!host.current)return;
  const element=host.current;
  const abort=new AbortController();
  let cancelled=false,renderer:THREE.WebGLRenderer|undefined,controls:OrbitControls|undefined,observer:ResizeObserver|undefined;
  let environment:THREE.WebGLRenderTarget|undefined,skyTexture:THREE.DataTexture|undefined,scene:THREE.Scene|undefined,key:THREE.DirectionalLight|undefined;
  let ready=false;
  const boot=async()=>{
   try{
    const asset=await loadAsset(choice,abort.signal,localFile);
    if(cancelled){disposeTree(asset.root);return;}
    scene=new THREE.Scene();scene.background=new THREE.Color(0x26343e);scene.add(asset.root);
    renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=choice==="advanced-campus"?.88:choice==="turtlebot"?.76:choice==="icub"?1.25:1.0;
    element.appendChild(renderer.domElement);
    const pmrem=new THREE.PMREMGenerator(renderer);
    try{
     if(choice==="campus"||choice==="advanced-campus"||choice==="local-glb"){
      const sun=new THREE.Vector3(-28,26,19).normalize();
      skyTexture=new THREE.DataTexture(createOutdoorRadiance(new THREE.Color(0x91bde6),new THREE.Color(0xe4e9e9),new THREE.Color(0x777e58),sun),256,128,THREE.RGBAFormat,THREE.FloatType);
      skyTexture.mapping=THREE.EquirectangularReflectionMapping;skyTexture.needsUpdate=true;
      environment=pmrem.fromEquirectangular(skyTexture);scene.background=new THREE.Color(0xc5d5df);
     }else{
      const room=new RoomEnvironment();try{environment=pmrem.fromScene(room,.05);}finally{room.dispose();}
     }
     scene.environment=environment.texture;scene.environmentIntensity=choice==="advanced-campus"?.36:choice==="turtlebot"?.5:choice==="icub"?1.1:.7;
    }finally{pmrem.dispose();}
    scene.add(new THREE.HemisphereLight(0xeaf3ff,0x69757a,choice==="advanced-campus"?.43:.65));
    key=new THREE.DirectionalLight(0xffefd9,choice==="icub"?3:choice==="advanced-campus"?2.45:1.65);key.position.set(-4,7,5);scene.add(key,key.target);
    const fill=new THREE.DirectionalLight(0xc8e3ff,choice==="icub"?1.6:choice==="advanced-campus"?.32:.8);fill.position.set(4,3,-5);scene.add(fill);
    const bounds=new THREE.Box3().setFromObject(asset.subject),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z,.01);
    const architectural=choice==="local-ply"||choice==="advanced-campus"||choice==="campus"||choice==="indoor"||choice==="multifloor"||choice==="local-glb";
    // Fit a single static shadow map to the inspected model, not to an arbitrary
    // world-sized volume. Camera orbit does not invalidate this map.
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    key.position.copy(center).addScaledVector(new THREE.Vector3(-4,7,5).normalize(),extent*2.5);
    key.target.position.copy(center);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:extent*.02,far:extent*6});
    key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=extent*.0007;key.shadow.bias=-.00015;
    asset.subject.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
    if(!architectural){
     const ground=new THREE.Mesh(new THREE.CircleGeometry(extent*2.7,64),new THREE.MeshStandardMaterial({color:0x43545c,roughness:.88}));
     ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;ground.position.set(center.x,bounds.min.y-.005*extent,center.z);scene.add(ground);
    }
    const camera=new THREE.PerspectiveCamera(38,1,extent*.006,extent*60);
    const initialAspect=Math.max(1,element.clientWidth)/Math.max(1,element.clientHeight);
    const direction=choice==="advanced-campus"?new THREE.Vector3(-1.6,.95,2.1).normalize():new THREE.Vector3(1.7,architectural?1.55:.82,2.1).normalize();
    const fitted=studioCameraDistance(bounds,direction,camera.fov,initialAspect,choice==="advanced-campus"?.91:.76);
    camera.position.copy(center).addScaledVector(direction,fitted);
    controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(center);controls.enableDamping=false;controls.enablePan=false;controls.minDistance=Math.min(fitted*.85,extent*(architectural?.18:.65));controls.enablePan=architectural;controls.maxDistance=Math.max(extent*7,fitted*2);controls.update();
    let width=0,height=0;
    let assetTriangles=0;
    if(choice==="advanced-campus"){asset.root.traverse(o=>{if(o instanceof THREE.Mesh){const geometry=o.geometry;assetTriangles+=(geometry.index?.count??geometry.getAttribute("position").count)/3;}});}
    element.dataset.assetTriangles=String(assetTriangles);
    element.dataset.assetPoints=choice==="local-ply"?(asset.subject.children[0] as THREE.Points).geometry.getAttribute("position").count.toString():"0";
    element.dataset.renderedAsset=choice;
    const render=()=>{
     if(cancelled||!renderer||!scene)return;
     const w=Math.max(1,element.clientWidth),h=Math.max(1,element.clientHeight);
     if(w!==width||h!==height){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();width=w;height=h;}
     renderer.render(scene,camera);
     element.dataset.drawCalls=String(renderer.info.render.calls);element.dataset.triangles=String(renderer.info.render.triangles);
    };
    controls.addEventListener("change",render);observer=new ResizeObserver(render);observer.observe(element);
    viewAction.current=(view)=>{
     if(!controls)return;
     // Near-vertical rather than exactly vertical, to keep a stable camera up axis.
     const outward=view==="plan"?new THREE.Vector3(0,1,.012):view==="facade"?new THREE.Vector3(-1,.11,.08):direction.clone();
     outward.normalize();const aspect=Math.max(1,element.clientWidth)/Math.max(1,element.clientHeight);
     const distance=studioCameraDistance(bounds,outward,camera.fov,aspect,choice==="advanced-campus"?.91:.76);
     controls.target.copy(center);camera.position.copy(center).addScaledVector(outward,distance);
     controls.maxDistance=Math.max(controls.maxDistance,distance*2);controls.update();render();
     element.dataset.cameraPreset=view;
    };
    element.dataset.cameraPreset="perspective";
    render();ready=true;setStatus("ready");
   }catch(error){if(!cancelled)setStatus("unavailable: "+(error instanceof Error?error.message:String(error)));}
  };
  void boot();
  return()=>{cancelled=true;viewAction.current=null;abort.abort();observer?.disconnect();controls?.dispose();if(scene)disposeTree(scene);environment?.dispose();skyTexture?.dispose();key?.shadow.dispose();renderer?.dispose();renderer?.domElement.remove();if(ready){delete element.dataset.drawCalls;delete element.dataset.triangles;delete element.dataset.renderedAsset;delete element.dataset.assetTriangles;delete element.dataset.assetPoints;delete element.dataset.cameraPreset;}};
 },[choice,localFile]);
 return <section aria-label="Robot asset inspection studio" className={styles.studio}>
  <div className={styles.toolbar}>
   <label className={styles.selectLabel}><span>Model</span><select aria-label="Inspection model" value={choice} onChange={e=>{setStatus("loading");setChoice(e.target.value as Choice);}}>{choices.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
   <div role="group" aria-label="Camera views" className={styles.views}>
    {(["perspective","plan","facade","reset"] as const).map(view=><button type="button" key={view} aria-controls={viewportId} disabled={status!=="ready"} onClick={()=>viewAction.current?.(view)}>{({perspective:"3D",plan:"Top",facade:"Side",reset:"Reset"})[view]}</button>)}
   </div>
  </div>
  <div id={viewportId} ref={host} data-model-state={status} aria-label="Interactive robot asset view" className={immersive?styles.largeViewport:styles.viewport}/>
  <details className={styles.import}><summary>Import a local GLB or PLY model</summary><label>Choose a model (max 20 MB) <input type="file" accept=".glb,.ply,model/gltf-binary" onChange={event=>{const file=event.target.files?.[0];if(file){setStatus("loading");setLocalFile(file);setChoice(file.name.toLowerCase().endsWith(".ply")?"local-ply":"local-glb");}}}/></label></details>
  <p role="status" style={{margin:0,fontSize:13}}>{status==="ready"?"Ready · drag to orbit, scroll or pinch to zoom.":status==="loading"?"Loading production model…":status}</p>
  <p style={{margin:0,fontSize:12}}>Independent architectural and real robot geometry, separate studio lighting. The advanced campus has recessed glazing and inferred elevations; it is not the live simulation plant. Local GLB and PLY files remain in your browser. Photogrammetric point clouds have arbitrary scale and orientation until independently registered. Synthetic interiors; exploded floors are a static display only. The licensed iCub is a reference, not the cinematic humanoid.</p>
 </section>;
}
