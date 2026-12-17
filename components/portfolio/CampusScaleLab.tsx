"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {visualRotorPhase} from "../../lib/dronePhysics";
import {campusWorldFromGeoJSON,type CampusMetricWorld} from "../../lib/campusMetricWorld";
import {CampusScaleMission,CAMPUS_DT,CAMPUS_EXTERIOR_SCENARIOS,type CampusMode,type CampusScenario} from "../../lib/campusScaleMission";
import {mapToScene} from "../../lib/portfolioSlam";
import {createAndroid,applyHumanoidRoute,sampleAndroidSoleError} from "../../lib/androidModel";
import {sampleHumanoidRoute} from "../../lib/humanoidRoute";
import {exportMetricOccupancy,type MetricPoint} from "../../lib/metricOccupancy";
import {createCampusExteriorModel} from "../../lib/campusExteriorModel";
import {createOutdoorRadiance} from "../../lib/outdoorRadiance";
import {createCampusLabRobots} from "../../lib/campusLabRobotModels";
import {evaluateCampusCoverage} from "../../lib/campusCoverage";
import {CampusIndoorLab} from "./CampusIndoorLab";
import {CampusIndoorMultifloorLab} from "./CampusIndoorMultifloorLab";
import {exteriorIndoorAuthorization} from "../../lib/campusMissionBridge";
type Summary=ReturnType<CampusScaleMission["summary"]>;
type CameraMode="overview"|"follow"|"uav"|"ugv"|"humanoid";
type Coverage=ReturnType<typeof evaluateCampusCoverage>;
const colors={uav:"#65c9f2",ugv:"#79dda4",humanoid:"#f7b76b"};
const panel={border:"1px solid #364b59",borderRadius:10,padding:12,minWidth:0};
const control={background:"#263e4d",color:"#f0f7fa",border:"1px solid #78909c",borderRadius:6,padding:"7px 12px"};
function drawMap(canvas:HTMLCanvasElement,m:CampusScaleMission){
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const w=canvas.width,h=canvas.height,b=m.world.limits,s=Math.min((w-28)/(b.east-b.west),(h-28)/(b.south-b.north)),cx=(b.west+b.east)/2,cz=(b.north+b.south)/2;
 const xy=(p:MetricPoint)=>[w/2+(p.x-cx)*s,h/2+(p.z-cz)*s] as const;
 ctx.fillStyle="#101e28";ctx.fillRect(0,0,w,h);
 ctx.strokeStyle="#263d49";ctx.lineWidth=1;
 for(let x=Math.ceil(b.west/10)*10;x<b.east;x+=10){const [u]=xy({x,z:0});ctx.beginPath();ctx.moveTo(u,14);ctx.lineTo(u,h-14);ctx.stroke();}
 for(let z=Math.ceil(b.north/10)*10;z<b.south;z+=10){const [,v]=xy({x:0,z});ctx.beginPath();ctx.moveTo(14,v);ctx.lineTo(w-14,v);ctx.stroke();}
 for(const p of m.points.values()){const [x,y]=xy(p);ctx.fillStyle=p.y>.5?"#527f96":"#355d67";ctx.fillRect(x,y,1.5,1.5);}
 const cells=new Map<number,boolean>();
 for(const c of m.map.observed()){const [x,y]=xy(c.position),i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=w||j>=h)continue;const k=j*w+i;cells.set(k,Boolean(cells.get(k)||c.state==="occupied"));}
 for(const [k,occupied] of cells){ctx.fillStyle=occupied?"#fff0c1":"#4d9d73";ctx.fillRect(k%w,Math.floor(k/w),1,1);}
 const trace=(ps:readonly MetricPoint[],color:string,dash:number[]=[],close=false)=>{if(!ps.length)return;ctx.beginPath();ps.forEach((p,i)=>{const [x,y]=xy(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});if(close)ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);};
 trace(m.world.outline,"#b4bac2",[4,4],true);trace(m.groundRoute,"#648b75",[3,5]);trace(m.groundPlan,"#d1eac2",[3,3]);trace(m.aerialTrack,colors.uav);trace(m.groundTrack,colors.ugv);
 const marker=(p:MetricPoint,color:string,label:string)=>{const [x,y]=xy(p);ctx.beginPath();ctx.arc(x,y,4.5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.font="11px sans-serif";ctx.fillText(label,x+7,y-5);};
 marker(m.aerialEstimate.position,colors.uav,"UAV");marker(m.groundPosition,colors.ugv,"UGV");
 for(const q of m.aerialRevisits)marker(q,"#b4a1f2","Revisit");
 if(m.groundPlan.length)marker(m.groundPlan.at(-1)!,"#d1eac2",m.groundPhase==="return"?"Home":"Target");
 const actor=m.actorPosition();if(actor)marker(actor,"#ee9289","Synthetic actor");
 const plan=m.routePlan;const hp=plan?sampleHumanoidRoute(plan,m.humanoidTime).center:m.humanoidHome;
 if(plan)trace(plan.points.map(p=>mapToScene(p.x,p.y)),colors.humanoid);
 marker(hp,colors.humanoid,"Humanoid");
 ctx.fillStyle="#b6c8cf";ctx.font="12px sans-serif";ctx.fillText("N ↑",12,16);ctx.fillRect(12,h-14,10*s,2);ctx.fillText("10 m",12,h-19);
}
function makeScene(host:HTMLDivElement,world:CampusMetricWorld){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0xadc2ca);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xadc2ca);
 const camera=new THREE.PerspectiveCamera(42,1,.05,900);
 scene.add(new THREE.HemisphereLight(0xe4f0ff,0x73766d,.9));
 const sunDirection=new THREE.Vector3(-80,120,70).normalize();
 const skyRadiance=new THREE.DataTexture(createOutdoorRadiance(new THREE.Color(0x91bde6),new THREE.Color(0xe4e9e9),new THREE.Color(0x777e58),sunDirection),256,128,THREE.RGBAFormat,THREE.FloatType);
 skyRadiance.mapping=THREE.EquirectangularReflectionMapping;skyRadiance.needsUpdate=true;scene.environment=skyRadiance;scene.environmentIntensity=.65;
 const sunlight=new THREE.DirectionalLight(0xfff0d7,2.7);sunlight.position.set(-80,120,70);sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);Object.assign(sunlight.shadow.camera,{left:-150,right:150,top:150,bottom:-150,near:1,far:400});scene.add(sunlight);
 const material=(color:number,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const exterior=createCampusExteriorModel(world,renderer.capabilities.getMaxAnisotropy());scene.add(exterior.root);
 const {drone,ugv,rotors,wheels}=createCampusLabRobots();
 scene.add(drone,ugv);
 const rig=createAndroid();scene.add(rig.root);
 const actorMesh=new THREE.Mesh(new THREE.CapsuleGeometry(.25,1.2,5,12),material(0xc87863,.9));actorMesh.castShadow=true;scene.add(actorMesh);
 const pointPositions=new Float32Array(40000*3),pointGeometry=new THREE.BufferGeometry();pointGeometry.setAttribute("position",new THREE.BufferAttribute(pointPositions,3));pointGeometry.setDrawRange(0,0);
 const points=new THREE.Points(pointGeometry,new THREE.PointsMaterial({color:0x50c9e6,size:.14,sizeAttenuation:true,transparent:true,opacity:.75}));points.frustumCulled=false;scene.add(points);
 let width=0,height=0,lastRigMission:CampusScaleMission|undefined,lastRigTime=-1;
 function resize(){const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}
 const b=world.bounds,center=new THREE.Vector3((b.west+b.east)/2,0,(b.north+b.south)/2),extent=Math.max(b.east-b.west,b.south-b.north)+40;
 const look=new THREE.Vector3(),desired=new THREE.Vector3(),scratch=new THREE.Vector3();
 function update(m:CampusScaleMission,mode:CameraMode,updateCloud:boolean){
  resize();const d=m.drone;drone.position.set(d.position.x,d.position.y,d.position.z);drone.rotation.set(d.pitch,d.yaw,-d.roll);
  rotors.forEach((r,i)=>{r.rotation.y=visualRotorPhase(i,d.motors[i]);});
  const p=mapToScene(m.groundTruth.x,m.groundTruth.y);ugv.position.set(p.x,0,p.z);ugv.rotation.y=Math.PI/2-m.groundTruth.a;wheels.forEach((w,i)=>{w.rotation.x=m.wheelAngles[i];});
  const actor=m.actorPosition();actorMesh.visible=!!actor;if(actor)actorMesh.position.set(actor.x,.85,actor.z);
  if(m.routePlan){const sample=applyHumanoidRoute(rig,m.routePlan,m.humanoidTime);if(lastRigMission!==m||lastRigTime!==m.humanoidTime){lastRigMission=m;lastRigTime=m.humanoidTime;m.humanoidRigSamples++;rig.root.updateMatrixWorld(true);for(let i=0;i<2;i++)m.humanoidMaxFootErrorM=Math.max(m.humanoidMaxFootErrorM,sampleAndroidSoleError(rig,sample,i,scratch));}}
  else{rig.root.position.set(m.humanoidHome.x,0,m.humanoidHome.z);rig.root.rotation.y=Math.PI/2;}
  if(updateCloud){let n=0;for(const p of m.points.values()){if(n>=40000)break;pointPositions.set([p.x,p.y,p.z],n++*3);}pointGeometry.setDrawRange(0,n);pointGeometry.attributes.position.needsUpdate=true;}
  if(mode!=="overview"){
   const selected=mode==="follow"?(m.stage==="uav"?"uav":m.stage==="humanoid"?"humanoid":"ugv"):mode;
   const target=selected==="uav"?drone.position:selected==="humanoid"?rig.root.position:ugv.position;
   look.copy(target).add(new THREE.Vector3(0,selected==="humanoid"?1.1:.4,0));
   desired.copy(target).add(selected==="uav"?new THREE.Vector3(10,8,12):selected==="humanoid"?new THREE.Vector3(3.2,2.4,4.4):new THREE.Vector3(3,2.5,4));
  }
  else{look.copy(center);desired.copy(center).add(new THREE.Vector3(extent*.72,extent*.85,extent*.93));}
  camera.position.copy(desired);camera.lookAt(look);renderer.render(scene,camera);
 }
 function dispose(){const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)ts.add(v);}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());skyRadiance.dispose();sunlight.shadow.dispose();renderer.dispose();renderer.domElement.remove();}
 return {update,dispose};
}
export function CampusScaleLab(){
 const host=useRef<HTMLDivElement>(null),map=useRef<HTMLCanvasElement>(null),mission=useRef<CampusScaleMission|undefined>(undefined),world=useRef<CampusMetricWorld|undefined>(undefined);
 const running=useRef(false),speed=useRef(4),camera=useRef<CameraMode>("overview");
 const [agreement,setAgreement]=useState<ReturnType<CampusScaleMission["mapAgreement"]>>();
 const agreementCanvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=agreementCanvas.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx||!agreement)return;
  ctx.fillStyle="#101e28";ctx.fillRect(0,0,canvas.width,canvas.height);
  const cells=agreement.overlay;if(!cells.length){ctx.fillStyle="#b9ced8";ctx.font="14px sans-serif";ctx.fillText("No comparable aerial observations",14,24);return;}
  const west=Math.min(...cells.map(c=>c.i)),east=Math.max(...cells.map(c=>c.i)),north=Math.min(...cells.map(c=>c.j)),south=Math.max(...cells.map(c=>c.j));
  const scale=Math.min(16,(canvas.width-32)/(east-west+1),(canvas.height-32)/(south-north+1));
  for(const c of cells){ctx.fillStyle=c.agreement==="consistent"?"#79dda4":c.agreement==="contradiction"?"#ee9289":"#748e9c";ctx.fillRect(16+(c.i-west)*scale,16+(c.j-north)*scale,Math.max(1,scale-.5),Math.max(1,scale-.5));}
 },[agreement]);
 const [coverage,setCoverage]=useState<Coverage>(),[status,setStatus]=useState("Loading verified outline…"),[summary,setSummary]=useState<Summary>(),[playing,setPlaying]=useState(false),[rate,setRate]=useState(4),[view,setView]=useState<CameraMode>("overview"),[mode,setMode]=useState<CampusMode>("cooperative"),[scenario,setScenario]=useState<CampusScenario>("nominal");
 useEffect(()=>{
  const controller=new AbortController();let disposed=false,frame=0,last=0,acc=0,lastHud=-Infinity,scene:ReturnType<typeof makeScene>|undefined;
  let renderedMission:CampusScaleMission|undefined,renderedTick=-1,renderedCamera:CameraMode|undefined,renderedWidth=-1,renderedHeight=-1,hudMission:CampusScaleMission|undefined,hudTick=-1;
  const loop=(now:number)=>{
   if(disposed)return;const m=mission.current;
   if(!m){frame=requestAnimationFrame(loop);return;}
   const elapsed=last?Math.min(.1,(now-last)/1000):0;last=now;
   if(running.current&&!document.hidden&&!m.terminal){
    acc=Math.min(.35,acc+elapsed*speed.current);let n=0;
    while(acc>=CAMPUS_DT&&n++<24&&!m.terminal){m.step();acc-=CAMPUS_DT;}
   }else acc=0;
   const hud=hudMission!==m||hudTick!==m.tickCount&&(now-lastHud>=350||m.terminal);
   const w=host.current?.clientWidth??0,h=host.current?.clientHeight??0;
   const render=renderedMission!==m||renderedTick!==m.tickCount||renderedCamera!==camera.current||renderedWidth!==w||renderedHeight!==h||hud;
   if(scene&&render)try{scene.update(m,camera.current,hud||renderedMission!==m);}catch{scene.dispose();scene=undefined;setStatus("3D renderer unavailable · 2D evidence remains active");}
   if(render){renderedMission=m;renderedTick=m.tickCount;renderedCamera=camera.current;renderedWidth=w;renderedHeight=h;}
   if(hud){lastHud=now;hudMission=m;hudTick=m.tickCount;if(map.current)drawMap(map.current,m);setSummary(m.summary());if(m.terminal&&running.current){running.current=false;setPlaying(false);}}
   frame=requestAnimationFrame(loop);
  };
  fetch((process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"")+"/media/duth-ece-footprint.geojson",{signal:controller.signal}).then(r=>{if(!r.ok)throw Error("Source footprint unavailable");return r.json();}).then(data=>{
   if(disposed)return;const w=campusWorldFromGeoJSON(data);world.current=w;mission.current=new CampusScaleMission(w);setSummary(mission.current.summary());setStatus("Source outline loaded · synthetic exterior height and flat terrain");
   try{if(host.current)scene=makeScene(host.current,w);}catch{setStatus("3D renderer unavailable · 2D evidence remains active");}
   frame=requestAnimationFrame(loop);
  }).catch((error:unknown)=>{if(!disposed)setStatus(error instanceof Error?error.message:"Failed to load source geometry");});
  return()=>{disposed=true;controller.abort();cancelAnimationFrame(frame);scene?.dispose();running.current=false;mission.current=undefined;world.current=undefined;};
 },[]);
 function restart(nextMode:CampusMode=mode,nextScenario:CampusScenario=scenario){if(!world.current)return;running.current=false;setPlaying(false);mission.current=new CampusScaleMission(world.current,nextMode,2026,nextScenario);setCoverage(undefined);setAgreement(undefined);setSummary(mission.current.summary());}
 function toggle(){if(!mission.current||mission.current.terminal)return;running.current=!running.current;setPlaying(running.current);}
 function exportEvidence(){const m=mission.current;if(!m)return;const blob=new Blob([JSON.stringify({...m.summary(),coverage:evaluateCampusCoverage(m),observedGroundMap:exportMetricOccupancy(m.map),multiRobotAgreement:m.mapAgreement()},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="campus-exterior-evidence.json";a.click();URL.revokeObjectURL(url);}
 return <div data-campus-lab="true" data-campus-stage={summary?.stage??"loading"} data-campus-seconds={summary?.seconds??0} data-campus-map-revision={summary?.mapRevision??0} style={{display:"grid",gap:12,fontSize:13}}>
  <p style={{margin:0,color:"#b9ced8"}}>Experimental shared exterior world. OSM way 468190902 is a public mission prior. Solid 9 m shell and flat ground are illustrative, not a measured digital twin. Ground mapping has assisted and GNSS-denied scenarios; humanoid locomotion is reduced-order.</p>
  <div role="status" style={{color:"#a6d9e8"}}>{status}</div>
  <div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
   <label>Mode <select aria-label="Campus mission mode" style={control} value={mode} disabled={!summary} onChange={e=>{const value=e.target.value as CampusMode;setMode(value);restart(value);}}><option value="cooperative">Cooperative</option><option value="aerial">UAV only</option><option value="ground">UGV only</option></select></label>
   <label>Scenario <select aria-label="Campus scenario" style={control} value={scenario} disabled={!summary} onChange={e=>{const value=e.target.value as CampusScenario;setScenario(value);restart(mode,value);}}>{Object.keys(CAMPUS_EXTERIOR_SCENARIOS).map(s=><option key={s} value={s}>{s}</option>)}</select></label>
   <button style={control} type="button" disabled={!summary||summary.stage==="hold"||summary.stage==="reference-complete"} onClick={toggle}>{playing?"Pause":"Run mission"}</button>
   <button style={control} type="button" disabled={!summary} onClick={()=>restart()}>Restart</button>
   <label>Speed <select aria-label="Simulation speed" style={control} value={rate} onChange={e=>{const n=Number(e.target.value);speed.current=n;setRate(n);}}>{[1,2,4,8].map(n=><option key={n} value={n}>{n}× requested</option>)}</select></label>
   <label>Camera <select aria-label="Campus camera" style={control} value={view} onChange={e=>{const v=e.target.value as CameraMode;camera.current=v;setView(v);}}><option value="overview">Overview</option><option value="follow">Follow active robot</option><option value="uav">UAV chase</option><option value="ugv">UGV close view</option><option value="humanoid">Humanoid close view</option></select></label>
   <button style={control} type="button" disabled={!summary} onClick={()=>{if(mission.current)setAgreement(mission.current.mapAgreement());}}>Compare UAV / UGV maps</button>
   <button style={control} type="button" disabled={!summary} onClick={exportEvidence}>Export evidence + ground map JSON</button>
   <button style={control} type="button" disabled={!summary} onClick={()=>{if(mission.current)setCoverage(evaluateCampusCoverage(mission.current));}}>Evaluate coverage</button>
  </div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:10}}>
   <section style={panel}><h3 style={{margin:"0 0 8px"}}>Shared 3D world · plant view</h3><div ref={host} aria-label="3D campus geometry and robot motion" style={{height:340,width:"100%",overflow:"hidden",background:"#182b36"}}/></section>
   <section style={panel}><h3 style={{margin:"0 0 8px"}}>Observed map · estimated paths</h3><canvas ref={map} width={600} height={500} aria-label="Aerial point returns, ground occupancy and estimated robot trajectories" style={{width:"100%",height:340,objectFit:"contain"}}/><p style={{margin:"4px 0 0"}}>Blue: aerial returns / UAV · green: ground observed free / UGV · cream: occupied · amber: gait route · dashed: public prior / planned checkpoints.</p></section>
  </div>
  {agreement&&<section style={panel} aria-label="Cross-robot map agreement">
   <h3>Multi-robot map agreement · frozen snapshot</h3>
   <p>t = {agreement.simulationSeconds.toFixed(1)} s · ground revision {agreement.groundRevision} · {agreement.aerialCells} distinct low-height aerial cells.</p>
   <p>Shared-frame comparison: {agreement.baseline.occupied} consistent, {agreement.baseline.free} contradictory, {agreement.baseline.unknown} unconfirmed. Unknown is not agreement.</p>
   <p>Translation hypothesis: {agreement.hypothesis.status} · offset ({agreement.hypothesis.offsetM.x.toFixed(2)}, {agreement.hypothesis.offsetM.z.toFixed(2)}) m · held-out support {agreement.hypothesis.heldOut.occupied}/{agreement.checkCells}. Not applied to the ground map.</p>
   <canvas ref={agreementCanvas} width={600} height={300} aria-label="Actual cross-robot overlap cells in the original shared frame, green consistent, red contradictory, grey unconfirmed" style={{width:"100%",maxWidth:600,objectFit:"contain"}}/>
   <p>Original shared frame · green: consistent · red: contradictory · grey: unconfirmed. Blank areas have no retained low-height UAV return.</p>
   <small>Only estimated returns at 0.15–0.55 m height. Spatial holdout is not independent sensor calibration. Export evidence contains the separate layers and contradictions; no fused free-space authorization.</small>
  </section>}
  {summary&&<section style={panel} aria-label="Live mission metrics">
   <h3 role="status" style={{margin:"0 0 8px",color:"#e7d09c"}}>{summary.stage.toUpperCase()} · {summary.reason}</h3>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
    {[
     ["Simulated time",summary.seconds.toFixed(1)+" s"],["UAV route",summary.flightWaypointsReached+" / "+summary.flightWaypointsTotal],["UAV contact",summary.aerialVerified?"Verified model contact":"Not verified"],["Energy",summary.energyWh.toFixed(2)+" Wh"],["UAV cross-track RMSE",summary.flightEvidence.routeCrossTrackRmseM===null?"—":summary.flightEvidence.routeCrossTrackRmseM.toFixed(3)+" m"],["UAV peak tilt",summary.flightEvidence.samples?summary.flightEvidence.peakTiltDeg.toFixed(1)+"°":"—"],
     ["Observed point voxels",String(summary.pointVoxels)],["Adaptive aerial revisits",String(summary.aerialRevisits)],["Facade edges with a return",summary.facadeEdgesObserved+" / "+summary.facadeEdgesTotal],["Roof observed cells",String(summary.roofObservedCells)],["Ground checkpoints",summary.groundCheckpointsReached+" / "+summary.groundCheckpointsTotal],
     ["Ground travel",summary.groundTravelM.toFixed(2)+" m"],["Stop envelope limits / brakes",summary.stoppingLimitedTicks+" / "+summary.stoppingBrakeTicks],["Planner clearance rejects",String(summary.planningClearanceRejects)],["Clearance geometry",summary.clearanceGeometry],["UGV footprint incl. uncertainty",summary.groundFootprintM.toFixed(3)+" m"],["Abandoned frontiers (clearance)",String(summary.frontierClearanceAbandons)],["Frontier settling scans / timeouts",summary.frontierSettlingScans+" / "+summary.frontierSettlementTimeouts],["Frontier approach speed limits",String(summary.frontierApproachLimits)],["Ground phase / frontiers",summary.groundPhase+" / "+summary.explorationGoals+" of "+summary.explorationGoalLimit],["Perimeter evidence revision",summary.perimeterObservedRevision===null?"—":String(summary.perimeterObservedRevision)],["Verified sortie returns",summary.sortieMode?String(summary.sortieReturns.length):"—"],["Additional sortie departures",summary.sortieMode?String(summary.sortieDepartures):"—"],["Sortie return intent",summary.sortieReturnIntent??"—"],["Return recovery reason",summary.sortieRecoveryReason??"—"],["Known return reserve",summary.returnReserveM===null?"—":summary.returnReserveM.toFixed(1)+" m"],["Measured-progress planning rate",summary.planningProgressMps.toFixed(2)+" m/s"],["Last estimated return time",summary.lastEstimatedReturnSeconds===null?"—":summary.lastEstimatedReturnSeconds.toFixed(0)+" s"],["Perimeter home observed",summary.perimeterHomeObserved?"Yes":"Not yet"],["Return recovery attempts",String(summary.homeRecoveryAttempts)],["Dock selection",summary.dockAlternative?"Alternate within home zone":"Nominal"],["Return start / home clearance",summary.returnStartClear===null?"—":String(summary.returnStartClear)+" / "+String(summary.returnNominalClear)],["Ground fixes / keyframe matches",summary.groundFixes+" / "+summary.keyframeMatches],["Independent fixes rejected",summary.groundFixRejected+" / "+summary.groundFixAttempts],["Scan / keyframe rejections",summary.rejectedScanMatches+" / "+summary.rejectedKeyframeMatches],["LiDAR insufficient / weak geometry",summary.lidarObservability.insufficientReturns+" / "+summary.lidarObservability.weakReferenceGeometry],["LiDAR fit unavailable",String(summary.lidarObservability.fitUnavailable)],["Independent speed samples",String(summary.groundSpeedObservationCount)],["Compass accepted / rejected / missing",summary.groundHeadingAccepted+" / "+summary.groundHeadingRejected+" / "+summary.groundHeadingMissing],["Mean NEES (evaluation)",summary.groundMeanNees===null?"—":summary.groundMeanNees.toFixed(2)],["Heading RMSE",summary.groundHeadingRmseRad===null?"—":(summary.groundHeadingRmseRad*180/Math.PI).toFixed(2)+"°"],["Map loop refinement",summary.mapRefinementStatus],["Replayed scans",String(summary.mapRefinementScans)],["Ground RMSE (truth evaluation)",summary.groundRmseM===null?"—":summary.groundRmseM.toFixed(3)+" m"],["Ground uncertainty (modeled)",summary.groundUncertaintyM.toFixed(3)+" m"],["Map revision / scans",String(summary.mapRevision)],["Accepted handoffs",String(summary.handoffs.length)],["Humanoid observation request",summary.observationRequest?"Walking corridor · observation only":"—"],["Request-aware selections",String(summary.taskPrioritizedFrontiers)],["Requested region unknown samples",summary.taskEvidenceAtPerimeter?summary.taskEvidenceAtPerimeter.unknown+" → "+(summary.taskEvidenceAtHandoff?.unknown??"—"):"—"],
     ["Observed free / occupied",summary.groundFreeCells+" / "+summary.groundOccupiedCells],["Scan matches / home matches",summary.scanMatches+" / "+summary.homeMatches],["Ground return",summary.groundReturned?"Estimate accepted":"Not accepted"],["Ground return error (truth)",summary.groundReturnErrorM===null?"—":summary.groundReturnErrorM.toFixed(3)+" m"],
     ["Contacts (UAV / UGV)",summary.flightContacts+" / "+summary.groundContacts],["Actor limits / contacts",summary.actorLimitedTicks+" / "+summary.actorContacts],["Humanoid plan",summary.humanoidDistanceM.toFixed(2)+" m"],["Gait reference samples",String(summary.humanoidSamples)],["Gait steps observed",summary.gaitEvidence.observedStepIndices+" / "+(summary.gaitEvidence.plannedSteps?summary.gaitEvidence.plannedSteps+1:0)],["Reference stance drift",summary.gaitEvidence.maxStanceDriftM===null?"—":summary.gaitEvidence.maxStanceDriftM.toExponential(2)+" m"],["LIPM residual",summary.gaitEvidence.lipmResidualMps2===null?"—":summary.gaitEvidence.lipmResidualMps2.toExponential(2)+" m/s²"],["Rendered sole error",summary.humanoidMaxFootErrorM===null?"—":summary.humanoidMaxFootErrorM.toFixed(5)+" m"]
    ].map(([label,value])=><div key={label}><div style={{color:"#a7bdc8",fontSize:11}}>{label}</div><strong>{value}</strong></div>)}
   </div>
   <p style={{marginBottom:0,color:"#b9ced8"}}>Perimeter checkpoint and observed-edge counts are not full-area coverage. A hold is an explicit incomplete outcome. A rendered gait reference is not proof of contact dynamics.</p>
  </section>}
  {coverage&&<section style={panel} aria-label="Independent coverage snapshot"><h3>Coverage evaluation snapshot</h3><div style={{display:"flex",flexWrap:"wrap",gap:18}}>{[["Reachable ground",coverage.reachableObservedFraction],["Facade",coverage.facadeFraction],["Roof",coverage.roofFraction],["Labeled-cell accuracy",coverage.labeledGroundAccuracy],["Free-label precision",coverage.freeLabelPrecision]].map(([label,fraction])=><div key={String(label)}><span>{label}</span> <strong>{typeof fraction==="number"?(100*fraction).toFixed(1)+"%":"—"}</strong></div>)}</div><p>{coverage.unknownGroundSamples} unknown reachable samples. Evaluation uses the synthetic world at a 1 m resolution; refresh explicitly to sample the latest state.</p></section>}
  {summary&&<ChainedCampusPanel summary={summary}/>}
  <details style={panel}><summary style={{cursor:"pointer",fontWeight:600}}>Synthetic indoor reference laboratory</summary><div style={{marginTop:10}}><CampusIndoorLab/></div></details>
  <p style={{margin:0,fontSize:11}}>Map data © <a href="https://www.openstreetmap.org/way/468190902" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a>. All sensor data are simulated.</p>
 </div>;
}

function ChainedCampusPanel({summary}:{summary:Summary}){
 const source=exteriorIndoorAuthorization(summary);
 return <details style={panel}><summary style={{cursor:"pointer",fontWeight:600}}>Sequential UAV → UGV → humanoid mission</summary><p>Requires accepted cooperative exterior return and gait reference before enabling the separate synthetic indoor mission. No physical entry or spatial transform is modeled.</p>{source?<CampusIndoorMultifloorLab key={source.seed+":"+source.scenario+":"+source.ground.revision+":"+source.exteriorSeconds} authorization={source}/>:<p role="status">Awaiting a completed cooperative exterior mission with valid aerial and ground receipts. Holds do not authorize indoor work.</p>}</details>;
}
