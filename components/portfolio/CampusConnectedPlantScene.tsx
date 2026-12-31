"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {createNativeDisplayResize} from "../../lib/nativeDisplay";
import {observeDisplayResolution} from "../../lib/displayResolution";
import {visualRotorPhase} from "../../lib/dronePhysics";
import {createIndoorFinishKit} from "../../lib/campusIndoorFinishV2";
import type {CampusIndoorConnected} from "../../lib/campusIndoorConnected";
import {CampusIndoorWorld,INDOOR_FLOOR_HEIGHT,INDOOR_WALL_HEIGHT} from "../../lib/campusIndoorWorld";
import {createSurfaceData} from "../../lib/campusSurfaceData";
import {surfaceTextures} from "../../lib/campusMaterials";
import {applyAerialDisplayAttitude} from "../../lib/renderPose";
import {createAndroid,applyHumanoidRoute,sampleAndroidSoleError} from "../../lib/androidModel";
type Camera="overview"|"ground"|"upper"|"follow";
function createScene(host:HTMLDivElement,run:CampusIndoorConnected){
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x263744);
 const camera=new THREE.PerspectiveCamera(42,1,.05,150);
 scene.add(new THREE.HemisphereLight(0xeaf4ff,0x75818b,2.1));
 const sun=new THREE.DirectionalLight(0xffefd9,2.7);sun.position.set(-8,24,-10);sun.target.position.set(8,0,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:70});sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sun.target);
 const textures:THREE.Texture[]=[];
 function surface(kind:"concrete"|"asphalt",seed:number,rx:number,rz:number){
  const maps=surfaceTextures(createSurfaceData(kind,seed),renderer.capabilities.getMaxAnisotropy());
  for(const t of Object.values(maps)){t.repeat.set(rx,rz);textures.push(t);}
  return new THREE.MeshStandardMaterial({map:maps.color,bumpMap:maps.height,bumpScale:.025,roughnessMap:maps.roughness,roughness:1});
 }
 const mat=(color:number,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const wallMat=mat(0xe1dfd5,.87),white=mat(0xe6e9e9,.35,.25),dark=mat(0x25333b,.8),metal=mat(0x74858c,.38,.65),blue=mat(0x3596ab,.35,.3);
 function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const floors=[new THREE.Group(),new THREE.Group()],walls:THREE.Mesh[][]=[[],[]];
 const finishes=createIndoorFinishKit();
 const concrete=surface("concrete",2026,6,4.5),asphalt=surface("asphalt",2027,2,4.5);
 for(const floor of [0,1] as const){
  const group=floors[floor];group.position.y=floor*INDOOR_FLOOR_HEIGHT;scene.add(group);
  box(group,24,.16,18,12,-.08,9,concrete);
  if(floor===0)box(group,8,.16,18,-4,-.08,9,asphalt);
  const world=floor===0?run.portal.world:new CampusIndoorWorld(1);
  finishes.floor(group);
  for(const w of world.walls){const mesh=box(group,w.east-w.west,INDOOR_WALL_HEIGHT,w.south-w.north,(w.west+w.east)/2,INDOOR_WALL_HEIGHT/2,(w.north+w.south)/2,wallMat);walls[floor].push(mesh);finishes.wall(mesh,w);}
 }
 const lift=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(2.125,0,9.125),new THREE.Vector3(2.125,INDOOR_FLOOR_HEIGHT,9.125)]),new THREE.LineBasicMaterial({color:0x65c9f2}));scene.add(lift);
 const ugv=new THREE.Group(),uav=new THREE.Group();scene.add(ugv,uav);
 box(ugv,.46,.22,.52,0,.22,0,white);box(ugv,.33,.08,.36,0,.37,0,metal);
 for(const x of [-.255,.255]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.085,24),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.13,0);ugv.add(wheel);}
 const lidar=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.075,32),blue);lidar.position.y=.45;ugv.add(lidar);box(ugv,.22,.06,.025,0,.27,-.27,blue);
 box(uav,.23,.09,.28,0,0,0,white);box(uav,.12,.08,.08,0,-.045,-.12,blue);
 const rotors:THREE.Group[]=[];
 for(const x of [-.21,.21])for(const z of [-.21,.21]){
  const arm=box(uav,.3,.025,.025,x/2,.02,z/2,metal);arm.rotation.y=-Math.atan2(z,x);
  const rotor=new THREE.Group();rotor.position.set(x,.05,z);box(rotor,.26,.009,.025,0,0,0,dark);box(rotor,.025,.009,.26,0,0,0,dark);uav.add(rotor);rotors.push(rotor);
 }
 const rig=createAndroid();rig.root.visible=false;scene.add(rig.root);
 const scratch=new THREE.Vector3();
 const resize=createNativeDisplayResize(renderer,camera);
 function draw(view:Camera,walkFloor:0|1,time:number){
  const p=run.indoor?.position??{...run.portal.actualPosition,y:0};
  ugv.position.set(p.x,p.y,p.z);ugv.rotation.y=-Math.PI/2-(run.indoor?.active.actualHeading??run.portal.actualHeading);
  const drone=run.aerial?.drone;uav.visible=!!drone;
  if(drone){uav.position.set(drone.position.x,drone.position.y,drone.position.z);applyAerialDisplayAttitude(uav,drone);rotors.forEach((r,i)=>{r.rotation.y=visualRotorPhase(i,drone.motors[i]);});}
  const walk=run.playbacks.find(r=>r.receipt.floor===walkFloor);
  rig.root.visible=!!walk;let soleError:number|null=null;
  if(walk){const sample=applyHumanoidRoute(rig,walk.plan,time);rig.root.updateMatrixWorld(true);soleError=Math.max(sampleAndroidSoleError(rig,sample,0,scratch),sampleAndroidSoleError(rig,sample,1,scratch));rig.root.position.y+=walkFloor*INDOOR_FLOOR_HEIGHT;}
  const focusFloor=view==="upper"?1:view==="follow"?(p.y>INDOOR_FLOOR_HEIGHT/2?1:0):0;
  floors[0].visible=view!=="upper";floors[1].visible=view==="overview"||focusFloor===1;
  for(const layer of walls)for(const wall of layer){wall.scale.y=view==="overview"?.36:.7;wall.position.y=INDOOR_WALL_HEIGHT*wall.scale.y/2;}
  if(view==="follow"){const q=run.stage==="aerial"&&drone?drone.position:p;camera.position.set(q.x-4,q.y+4,q.z+5);camera.lookAt(q.x,q.y+.4,q.z);}
  else if(view==="overview"){camera.position.set(39,35,35);camera.lookAt(8,1.6,9);}
  else{camera.position.set(26,24+focusFloor*3.2,29);camera.lookAt(8,focusFloor*3.2,9);}
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);resize(w,h,window.devicePixelRatio);
  renderer.render(scene,camera);return soleError;
 }
 function dispose(){const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>(textures);scene.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();if(o instanceof THREE.Mesh||o instanceof THREE.Line){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)ts.add(value);}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();}
 host.appendChild(renderer.domElement);return {draw,dispose};
}
export function CampusConnectedPlantScene({run,revision}:{run:CampusIndoorConnected;revision:number}){
 const host=useRef<HTMLDivElement>(null),instance=useRef<ReturnType<typeof createScene>|null>(null);
 const [enabled,setEnabled]=useState(false),[failed,setFailed]=useState(false),[camera,setCamera]=useState<Camera>("overview"),[floor,setFloor]=useState<0|1>(0),[time,setTime]=useState(0),[playing,setPlaying]=useState(false),[sole,setSole]=useState<number|null>(null);
 const walk=run.playbacks.find(r=>r.receipt.floor===floor),duration=walk?.plan.duration??0,advancing=playing&&time<duration;
 useEffect(()=>{if(!advancing)return;let raf=0,last=0;const tick=(now:number)=>{const dt=last&&!document.hidden?Math.min(.1,(now-last)/1000):0;last=now;if(dt>0)setTime(t=>Math.min(duration,t+dt));raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[advancing,duration]);
 useEffect(()=>{if(!enabled||!host.current)return;let frame=0,scene:ReturnType<typeof createScene>|undefined;try{scene=createScene(host.current,run);instance.current=scene;}catch{frame=requestAnimationFrame(()=>setFailed(true));}return()=>{cancelAnimationFrame(frame);scene?.dispose();instance.current=null;};},[enabled,run]);
 useEffect(()=>{if(!enabled||!host.current||!instance.current)return;const draw=()=>{try{setSole(instance.current?.draw(camera,floor,Math.min(time,duration))??null);}catch{setFailed(true);}};const frame=requestAnimationFrame(draw),observer=new ResizeObserver(draw);observer.observe(host.current);const stop=observeDisplayResolution(window,draw);return()=>{cancelAnimationFrame(frame);observer.disconnect();stop();};},[enabled,run,revision,camera,floor,time,duration]);
 return <section aria-label="Connected three-robot synthetic plant view" style={{display:"grid",gap:6}}>
 <button type="button" onClick={()=>{setFailed(false);setPlaying(false);setEnabled(v=>!v);}}>{enabled?"Hide connected 3D plant":"Show connected 3D plant"}</button>
 {enabled&&<><label>Camera <select value={camera} onChange={e=>setCamera(e.target.value as Camera)}><option value="overview">Both floors</option><option value="ground">Ground and apron</option><option value="upper">Upper floor</option><option value="follow">Active robot</option></select></label><div ref={host} style={{width:"100%",height:440,overflow:"hidden",background:"#263744"}} aria-label="Connected synthetic three-dimensional plant"/>
 <p style={{margin:0,fontSize:12}}>Procedural PBR surfaces and shortened cutaway walls, not measured site imagery. UAV pose is frozen after the aerial experiment; no continued hover simulation. UGV uses simulated plant pose. Humanoid is a separate accepted gait replay, not simultaneous contact dynamics.</p>
 {run.playbacks.length>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}><label>Gait floor <select value={floor} onChange={e=>{setFloor(Number(e.target.value) as 0|1);setTime(0);setPlaying(false);}}>{run.playbacks.map(r=><option key={r.receipt.floor} value={r.receipt.floor}>{r.receipt.floor}</option>)}</select></label><button type="button" disabled={!walk} onClick={()=>{if(advancing)setPlaying(false);else{if(time>=duration)setTime(0);setPlaying(true);}}}>{advancing?"Pause gait":"Play gait"}</button><input aria-label="Connected gait time" type="range" min={0} max={duration} step={.01} value={Math.min(time,duration)} onChange={e=>{setPlaying(false);setTime(Number(e.target.value));}}/><span>Sole alignment: {sole===null?"—":Number.isFinite(sole)?sole.toFixed(5)+" m":"invalid"}</span></div>}</>}
 {failed&&<p role="status">WebGL unavailable. Numerical evidence and 2D maps remain available.</p>}
 </section>;
}
