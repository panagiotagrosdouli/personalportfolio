import {describe,it,expect} from "vitest";
import {accumulateRegisteredGroundReturn,createCampusEvidence,recordCampusReturn,campusCell,aerialGroundPrior,rebuildScanHistory,simulationDiagnostics,sceneToMap,routeIntersectsFootprint,safeVelocity,occupancyProbability,angleResidual,mapToScene,route,createCourtyardSimulation,advanceCourtyardSimulation,courtyardRouteComplete,SLAM_DT,advancePose,wheelTravel,noisyScan,ray,scan,integrate,match,index,canMove,cameraFrame,scanSupport,scanObservability,NX,NY,SLAM_BEAM_COUNT,CELL,SCENE_SCALE,RANGE,W} from "./portfolioSlam";
describe("portfolio simulator",()=>{
 it("returns nearest wall intersection",()=>{const b=ray({x:100,y:100,a:Math.PI},0);expect(b.hit).toBe(true);expect(b.r).toBeCloseTo(60);});
 it("updates free space and occupied endpoints",()=>{const map=new Float32Array(NX*NY);integrate(map,{x:100,y:100,a:Math.PI},[{a:0,r:60,hit:true}]);expect(map[index(80,100)]).toBeLessThan(0);expect(map[index(40,100)]).toBeGreaterThan(0);});
 it("keeps the initial pose when matching an empty grid",()=>{const p={x:100,y:100,a:0};expect(match(new Float32Array(NX*NY),p,scan(p))).toEqual(p);});
 it("rejects collisions and computes camera pixel gradients",()=>{expect(canMove({x:40,y:100,a:0})).toBe(false);const f=cameraFrame({x:100,y:100,a:Math.PI});expect(f.rgb.length).toBe(160*80*4);expect(f.edges.length).toBe(f.rgb.length);expect(f.features).toBeGreaterThan(0);});
});

describe("differential motion and range noise",()=>{
 it("integrates straight and curved motion",()=>{expect(advancePose({x:0,y:0,a:0},10,0)).toEqual({x:10,y:0,a:0});const p=advancePose({x:0,y:0,a:0},Math.PI/2,Math.PI/2);expect(p.x).toBeCloseTo(1);expect(p.y).toBeCloseTo(1);});
 it("uses opposite wheel motion for a stationary turn",()=>{const w=wheelTravel(0,1,.17,.72);expect(w.left).toBeCloseTo(-w.right);expect(w.left).toBeGreaterThan(0);});
 it("keeps noisy ranges bounded and reproducible",()=>{const p={x:100,y:100,a:0};const a=noisyScan(p,()=>.5);expect(a).toEqual(noisyScan(p,()=>.5));expect(a.every(b=>b.r>=0&&b.r<=230)).toBe(true);expect(a.some((b,k)=>b.r!==scan(p)[k].r)).toBe(true);});
});

it("maps shared geometry to the centered scene frame",()=>{expect(mapToScene(450,250)).toEqual({x:0,z:0});expect(mapToScene(860,460).x).toBeCloseTo(4.92);expect(mapToScene(40,40).z).toBeCloseTo(-2.52);});

describe("range-based braking and probability",()=>{
 it("stops for close frontal returns and ignores returns behind forward motion",()=>{expect(safeVelocity([{a:0,r:25,hit:true}],100)).toBe(0);expect(safeVelocity([{a:Math.PI,r:25,hit:true}],100)).toBe(100);});
 it("limits reverse motion and stops without a scan; valid max-range beams permit motion",()=>{expect(safeVelocity([{a:Math.PI,r:25,hit:true}],-100)).toBe(0);expect(safeVelocity([],100)).toBe(0);expect(safeVelocity([{a:0,r:RANGE,hit:false}],100)).toBe(100);});
 it("maps log odds to probabilities and wraps heading error",()=>{expect(occupancyProbability(0)).toBe(.5);expect(occupancyProbability(4)).toBeGreaterThan(.98);expect(angleResidual(-Math.PI+.1,Math.PI-.1)).toBeCloseTo(.2);});
});

it("keeps the planned courtyard loop clear of modeled obstacles",()=>{for(let k=1;k<route.length;k++){const a=route[k-1],b=route[k];for(let j=0;j<=20;j++){const u=j/20;expect(canMove({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,a:0})).toBe(true);}}});

describe("complete autonomous courtyard simulation",()=>{
 it("completes every waypoint without collisions using five independent noise seeds",()=>{
  for(const seed of [1,42,2026,9999,123456]){
   const sim=createCourtyardSimulation(seed);
   for(let n=0;n<Math.ceil(25/SLAM_DT)&&!courtyardRouteComplete(sim);n++)advanceCourtyardSimulation(sim);
   expect(courtyardRouteComplete(sim),`seed ${seed}`).toBe(true);
   expect(sim.blockedSteps).toBe(0);
   expect(Math.sqrt(sim.squaredError/sim.scans)).toBeLessThan(20);
   expect(Math.hypot(sim.truth.x-route[0].x,sim.truth.y-route[0].y)).toBeLessThan(35);
  }
 });
});

describe("scan support and recovery",()=>{
 it("distinguishes known occupied endpoints from an empty prior map",()=>{
  const pose={x:102.5,y:102.5,a:0};
  const beams=[{a:0,r:50,hit:true},{a:1,r:230,hit:false}];
  const map=new Float32Array(NX*NY);
  expect(scanSupport(map,pose,beams)).toEqual({hits:1,support:0});
  map[index(152.5,102.5)]=4;
  expect(scanSupport(map,pose,beams)).toEqual({hits:1,support:1});
  expect(scanSupport(map,pose,[])).toEqual({hits:0,support:0});
 });
 it("starts a stationary range-driven recovery after persistent forward blockage",()=>{
  const sim=createCourtyardSimulation(42);
  sim.odometry={...sim.odometry,a:Math.atan2(route[1].y-route[0].y,route[1].x-route[0].x)};
  sim.beams=[{a:0,r:20,hit:true},{a:Math.PI/2,r:180,hit:false},{a:-Math.PI/2,r:30,hit:true}];
  sim.stalledTicks=89;
  advanceCourtyardSimulation(sim);
  expect(sim.recoveryAttempts).toBe(1);
  expect(sim.recoveryTicks).toBe(59);
  expect(sim.recoveryTurn).toBe(1);
  expect(sim.linearVelocity).toBe(0);
  expect(sim.angularVelocity).toBeGreaterThan(0);
  expect(sim.blockedSteps).toBe(0);
  expect(courtyardRouteComplete(sim)).toBe(false);
  advanceCourtyardSimulation(sim,{speed:0,turn:0});
  expect(sim.recoveryTicks).toBe(0);
 });
});

it("rejects poses inside solid lawn or outside the courtyard",()=>{
 expect(canMove({x:450,y:250,a:0})).toBe(false);
 expect(canMove({x:-100,y:100,a:0})).toBe(false);
 expect(canMove({x:100,y:100,a:0})).toBe(true);
});
it("reports zero translational observability on an empty prior map",()=>{
 const p={x:100,y:100,a:0};
 expect(scanObservability(new Float32Array(NX*NY),p,scan(p))).toBe(0);
 const map=new Float32Array(NX*NY); integrate(map,p,scan(p));
 const value=scanObservability(map,p,scan(p));
 expect(value).toBeGreaterThanOrEqual(0);expect(value).toBeLessThanOrEqual(1);
});

it("treats the narrow side lawn as solid and returns its curb in the lidar scan",()=>{
 expect(canMove({x:828,y:250,a:0})).toBe(false);
 expect(ray({x:758,y:250,a:0},0).r).toBeCloseTo(60);
});

it("round-trips local coordinates and detects a mapped obstruction on the route",()=>{
 const p=mapToScene(100,380);const q=sceneToMap(p.x,p.z);
 expect(q.x).toBeCloseTo(100);expect(q.y).toBeCloseTo(380);
 expect(routeIntersectsFootprint([[90,370],[110,370],[110,390],[90,390]])).toBe(true);
 expect(routeIntersectsFootprint([[400,200],[500,200],[500,300],[400,300]])).toBe(false);
});

it("reports reproducible finite metrics in the shared simulation frame",()=>{
 const run=()=>{const sim=createCourtyardSimulation(2026);for(let n=0;n<600;n++)advanceCourtyardSimulation(sim);return simulationDiagnostics(sim);};
 const a=run();expect(a).toEqual(run());expect(a.samples).toBeGreaterThan(0);expect(a.positionRmse).toBeGreaterThanOrEqual(0);expect(Object.values(a).every(Number.isFinite)).toBe(true);
});


describe("aerial-to-ground evidence transfer",()=>{
 it("rejects rooftops, invalid returns and points beyond the local grid",()=>{
  const a=mapToScene(105,105),b=mapToScene(205,105),c=mapToScene(305,105);
  const prior=aerialGroundPrior([a.x,0,a.z,a.x,.01,a.z,b.x,5,b.z,c.x,NaN,c.z,70,0,70],5);
  expect(prior[index(105,105)]).toBeCloseTo(-.18);
  expect(prior[index(205,105)]).toBe(0);
  expect(prior[index(305,105)]).toBe(0);
  expect(Array.from(prior).filter(v=>v!==0)).toHaveLength(1);
 });
 it("preserves the weak prior through scan history reconstruction without mutating input",()=>{
  const p=mapToScene(705,105),prior=aerialGroundPrior([p.x,0,p.z],1);
  const sim=createCourtyardSimulation(2026,1.2,true,prior);
  expect(sim.prefixMap).not.toBe(prior);
  expect(sim.prefixMap[index(705,105)]).toBeCloseTo(-.18);
  for(let i=0;i<240;i++)advanceCourtyardSimulation(sim);
  const rebuilt=new Float32Array(NX*NY);
  rebuildScanHistory(rebuilt,sim.prefixMap,sim.scanHistory);
  expect(Array.from(rebuilt)).toEqual(Array.from(sim.map));
  expect(prior[index(705,105)]).toBeCloseTo(-.18);
 });
 it("keeps an independent ground mission when the aerial footprint has no overlap",()=>{
  const prior=aerialGroundPrior([60,0,60,-60,0,-60],2);
  expect(prior.every(v=>v===0)).toBe(true);
  const standalone=createCourtyardSimulation(2026);
  const handoff=createCourtyardSimulation(2026,1.2,true,prior);
  expect(Array.from(handoff.map)).toEqual(Array.from(standalone.map));
 });
});

it("retains campus returns outside the local SLAM grid and separates height classes",()=>{
 const evidence=createCampusEvidence();recordCampusReturn(evidence,30,0,50);recordCampusReturn(evidence,30,8,50);recordCampusReturn(evidence,500,0,0);
 const k=campusCell(30,50);expect(evidence.ground[k]).toBe(1);expect(evidence.elevated[k]).toBe(1);expect(evidence.ground.reduce((a,b)=>a+b,0)).toBe(1);
});


describe("high-resolution LiDAR regression",()=>{
 it("uses a 180-beam full-circle scan and a six-centimetre illustrative grid",()=>{
  const beams=scan({x:100,y:100,a:0});
  expect(beams).toHaveLength(SLAM_BEAM_COUNT);
  expect(SLAM_BEAM_COUNT).toBe(180);
  expect(CELL*SCENE_SCALE).toBeCloseTo(.06);
 });
 it("does not multiply evidence when the same beam is repeated in one scan",()=>{
  const pose={x:100,y:100,a:Math.PI},beam={a:0,r:60,hit:true};
  const once=new Float32Array(NX*NY),repeated=new Float32Array(NX*NY);
  integrate(once,pose,[beam]);integrate(repeated,pose,[beam,beam,beam]);
  expect(Array.from(repeated)).toEqual(Array.from(once));
 });
 it("outperforms matched raw odometry on the complete five-seed route",()=>{
  for(const seed of [1,42,2026,9999,123456]){
   const sim=createCourtyardSimulation(seed);
   for(let n=0;n<1500&&!courtyardRouteComplete(sim);n++)advanceCourtyardSimulation(sim);
   const diagnostics=simulationDiagnostics(sim);
   expect(courtyardRouteComplete(sim)).toBe(true);
   expect(sim.blockedSteps).toBe(0);
   expect(diagnostics.positionRmse).toBeLessThan(.10);
   expect(diagnostics.loopClosures).toBeGreaterThan(0);
   expect(diagnostics.positionRmse).toBeLessThan(diagnostics.rawOdometryRmse);
  }
 },30000);
});

import {surveyReplayScan,visibleSurveyCell} from "./campusSurvey";
it("replays only retained simulated campus observations in acquisition order",()=>{const e=createCampusEvidence(),k=campusCell(12,30);recordCampusReturn(e,12,0,30,3);recordCampusReturn(e,12,5,30,8);recordCampusReturn(e,12,0,30,10);expect(e.firstGroundScan[k]).toBe(3);expect(e.firstElevatedScan[k]).toBe(8);expect(visibleSurveyCell(e,k,2)).toBe("unknown");expect(visibleSurveyCell(e,k,3)).toBe("ground");expect(visibleSurveyCell(e,k,8)).toBe("elevated");expect(surveyReplayScan(e.scanCount,2)).toBe(5);expect(surveyReplayScan(e.scanCount,0,true)).toBe(10);});

it("retains measured local prior independently of the display voxel cache and uses only registered near-ground returns",()=>{
 const registration={x:30,z:65},p=mapToScene(105,105),prior=new Float32Array(NX*NY);
 expect(accumulateRegisteredGroundReturn(prior,registration.x+p.x,.08,registration.z+p.z,registration)).toBe(true);
 expect(accumulateRegisteredGroundReturn(prior,registration.x+p.x,.08,registration.z+p.z,registration)).toBe(false);
 expect(accumulateRegisteredGroundReturn(prior,registration.x+p.x,4,registration.z+p.z,registration)).toBe(false);
 expect(accumulateRegisteredGroundReturn(prior,0,0,0,registration)).toBe(false);
 expect(accumulateRegisteredGroundReturn(prior,NaN,0,0,registration)).toBe(false);
 expect(Array.from(prior).filter(v=>v!==0)).toHaveLength(1);
 expect(prior[index(105,105)]).toBeCloseTo(-.18);
 const s=createCourtyardSimulation(2026,1.2,true,prior);expect(s.prefixMap[index(105,105)]).toBeCloseTo(-.18);
});

it("keeps registered cell boundaries stable without rounding distinct returns or accepting outside cells",()=>{
 for(const registration of [{x:30,z:65},{x:-65,z:-30},{x:0,z:0}]){
  const prior=new Float32Array(NX*NY);
  const put=(x:number,y:number)=>{const p=mapToScene(x,y);return accumulateRegisteredGroundReturn(prior,registration.x+p.x,0,registration.z+p.z,registration);};
  expect(put(105,105)).toBe(true);
  expect(put(104.999,105)).toBe(true);
  expect(put(105.001,105)).toBe(false);
  expect(put(W,105)).toBe(false);
  expect(put(-.001,105)).toBe(false);
  expect(prior[index(105,105)]).toBeCloseTo(-.18);
  expect(prior[index(104.999,105)]).toBeCloseTo(-.18);
  expect(prior.filter(v=>v!==0)).toHaveLength(2);
 }
});
