"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {createIndoorFinishKit} from "../../lib/campusIndoorFinishV2";
import {createIndoorFixtureKit} from "../../lib/campusIndoorFixtureV2";
import type {CampusIndoorMission} from "../../lib/campusIndoorMission";
import {INDOOR_WALL_HEIGHT} from "../../lib/campusIndoorWorld";
type View="overview"|"follow";
/** The plant scene uses exactly the immutable wall rectangles of the
 * selected floor. It is not a map reconstruction and supplies no sensor
 * or planner inputs. All observed paths come from the mission. */
function makeIndoorScene(host:HTMLDivElement,mission:CampusIndoorMission){
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x263744);
 const camera=new THREE.PerspectiveCamera(42,1,.05,120);
 scene.add(new THREE.HemisphereLight(0xeaf4ff,0x75818b,2.1));
 const light=new THREE.DirectionalLight(0xffefd9,2.7);light.position.set(-5,18,-8);light.castShadow=true;
 light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:65});light.target.position.set(12,0,9);scene.add(light,light.target);
 const mat=(color:number,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const floorMat=mat(0xabb3b4,.95),wallMat=mat(0xe4e1d8,.84),trim=mat(0x4d626d),body=mat(0xe6e9e9,.44,.2),dark=mat(0x25333b,.85),sensor=mat(0x3596ab,.35,.3);
 const floor=new THREE.Mesh(new THREE.BoxGeometry(24,.16,18),floorMat);floor.position.set(12,-.08,9);floor.receiveShadow=true;scene.add(floor);
 const finishes=createIndoorFinishKit();finishes.floor(scene);
 const walls:THREE.Mesh[]=[];
 const fixtureKit=mission.world.fixtures.length?createIndoorFixtureKit():undefined;
 for(const w of mission.world.walls){
  const fixture=mission.world.fixtures.find(f=>f.bounds===w);
  if(fixture&&fixtureKit){scene.add(fixtureKit.create(fixture));continue;}
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w.east-w.west,INDOOR_WALL_HEIGHT,w.south-w.north),wallMat);
  mesh.position.set((w.west+w.east)/2,INDOOR_WALL_HEIGHT/2,(w.north+w.south)/2);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);walls.push(mesh);finishes.wall(mesh,w);
 }
 const robot=new THREE.Group();scene.add(robot);
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;robot.add(mesh);};
 box(.46,.22,.52,0,.22,0,body);box(.33,.08,.36,0,.37,0,trim);
 for(const x of [-.255,.255]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.085,24),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.13,0);wheel.castShadow=true;robot.add(wheel);
 }
 const lidar=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.075,32),sensor);lidar.position.y=.45;robot.add(lidar);
 const nose=new THREE.Mesh(new THREE.BoxGeometry(.22,.06,.025),sensor);nose.position.set(0,.27,-.27);robot.add(nose);
 const capacity=4000;
 const trace=(color:number)=>{
  const geometry=new THREE.BufferGeometry(),array=new Float32Array(capacity*3);
  const attribute=new THREE.BufferAttribute(array,3);attribute.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute("position",attribute);geometry.setDrawRange(0,0);
  const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color}));line.frustumCulled=false;scene.add(line);
  return {array,attribute,geometry};
 };
 const actual=trace(0x007e66),estimated=trace(0xa34ccb),planned=trace(0x2855c5);
 const mark=(color:number,r:number)=>{const mesh=new THREE.Mesh(new THREE.RingGeometry(r-.015,r,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.y=.018;scene.add(mesh);return mesh;};
 const home=mark(0x1d526c,.35);home.position.x=mission.world.spawn.x;home.position.z=mission.world.spawn.z;
 const estimate=mark(0xa34ccb,.38);estimate.position.y=.023;
 function update(m:CampusIndoorMission,view:View){
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  const p=m.actualPosition;robot.position.set(p.x,0,p.z);robot.rotation.y=-Math.PI/2-m.actualHeading;
  estimate.visible=!!m.localization;estimate.position.x=m.position.x;estimate.position.z=m.position.z;
  const setTrace=(target:ReturnType<typeof trace>,points:readonly {x:number;z:number}[],y:number)=>{const n=Math.min(points.length,capacity);for(let i=0;i<n;i++){const p=points[points.length-n+i];target.array.set([p.x,y,p.z],i*3);}target.attribute.needsUpdate=true;target.geometry.setDrawRange(0,n);};
  setTrace(actual,m.track,.025);setTrace(estimated,m.localization?m.estimatedTrack:[],.03);setTrace(planned,[m.position,...m.path],.035);
  for(const wall of walls){wall.scale.y=view==="overview"?.46:1;wall.position.y=INDOOR_WALL_HEIGHT*wall.scale.y/2;}
  if(view==="overview"){camera.position.set(32,34,32);camera.lookAt(12,0,9);}
  else{camera.position.set(p.x-3.5*Math.cos(m.actualHeading),5,p.z-3.5*Math.sin(m.actualHeading));camera.lookAt(p.x,.35,p.z);}
  renderer.render(scene,camera);
 }
 function dispose(){const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();}
 return {update,dispose};
}
export function CampusIndoorScene({mission,revision}:{mission:CampusIndoorMission;revision:number}){
 const host=useRef<HTMLDivElement>(null),scene=useRef<ReturnType<typeof makeIndoorScene>|null>(null),[view,setView]=useState<View>("overview"),[enabled,setEnabled]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!enabled||!host.current)return;
  let instance:ReturnType<typeof makeIndoorScene>|undefined;
  let failureFrame=0;
  try{instance=makeIndoorScene(host.current,mission);scene.current=instance;}catch{
   // Defer external renderer failure notification; cancel on cleanup.
   failureFrame=requestAnimationFrame(()=>setFailed(true));
  }
  return()=>{cancelAnimationFrame(failureFrame);instance?.dispose();scene.current=null;};
 },[mission,enabled]);
 useEffect(()=>{
  if(!enabled||!scene.current||!host.current)return;
  const render=()=>{try{scene.current?.update(mission,view);}catch{setFailed(true);}};
  const frame=requestAnimationFrame(render);const observer=new ResizeObserver(render);observer.observe(host.current);return()=>{cancelAnimationFrame(frame);observer.disconnect();};
 },[mission,revision,view,enabled]);
 return <section aria-label="Synthetic indoor 3D plant view" style={{display:"grid",gap:6}}>
  <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
   <button type="button" onClick={()=>{setFailed(false);setEnabled(v=>!v);}}>{enabled?"Hide 3D plant":"Show 3D plant"}</button>
   {enabled&&<label>Indoor camera <select value={view} onChange={e=>setView(e.target.value as View)}><option value="overview">Cutaway overview</option><option value="follow">UGV follow</option></select></label>}
  </div>
  {enabled&&<><div ref={host} style={{width:"100%",height:340,overflow:"hidden",background:"#263744"}} aria-label="3D synthetic walls and robot motion"/><p style={{margin:0,fontSize:12}}>Plant geometry only, not a reconstructed map. Overview walls are visually shortened; sensing and collision geometry are unchanged. Green: actual path · purple: estimated · blue: planned.</p></>}
  {failed&&<p role="status">WebGL unavailable. The observed 2D map remains active.</p>}
 </section>;
}
