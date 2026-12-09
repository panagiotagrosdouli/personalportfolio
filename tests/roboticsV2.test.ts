import {describe,it,expect} from "vitest";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,ROTOR_MAX_ANGULAR_SPEED} from "../lib/dronePhysics";
import {createSurveyGuidance,minimumJerkProgress,surveyGuidance} from "../lib/flightTrajectory";
import {createAerialVoxelMap,insertVoxelReturn} from "../lib/aerialVoxelMap";
import {refinePointToLine} from "../lib/slamRegistration";
import {optimizePoseGraph,relativePose} from "../lib/slamGraph";
import {createPoseFilter,predictPose,updatePose,uncertaintyEllipse} from "../lib/slamFusion";
import {createCourtyardSimulation,advanceCourtyardSimulation,scan,NX,NY,index} from "../lib/portfolioSlam";
import {followKnownPath,planFrontier,planKnownPath,type FrontierPlan,type Goal} from "../lib/slamNavigation";
import {snapshotSimulation} from "../lib/slamWorkerProtocol";

describe("flight engine V2",()=>{
 it("uses a quintic with stationary endpoints and continuous acceleration",()=>{
  for(const t of [0,5]){
   const q=minimumJerkProgress(t,5);
   expect(q.velocity).toBeCloseTo(0);expect(q.acceleration).toBeCloseTo(0);
  }
  expect(minimumJerkProgress(0,5).position).toBe(0);
  expect(minimumJerkProgress(5,5).position).toBe(1);
  expect(minimumJerkProgress(2.5,5).position).toBeCloseTo(.5);
 });
 it("tracks a rounded perimeter with physical dynamics, climbs and lands",()=>{
  const path=[{x:0,y:.18,z:40},{x:0,y:5.8,z:40}];
  for(const [x,z,from] of [[43,33,Math.PI/2],[43,-33,0],[-43,-33,-Math.PI/2],[-43,33,-Math.PI]])for(let i=0;i<=3;i++){
   const a=from-i*Math.PI/6;path.push({x:x+7*Math.cos(a),y:5.8,z:z+7*Math.sin(a)});
  }
  path.push({x:0,y:5.8,z:40},{x:0,y:.18,z:40});
  const body=createQuadrotorDynamicsState(path[0]),guidance=createSurveyGuidance();
  body.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED*Math.sqrt(1/2.15);
  let peakAltitude=0,peakSpeed=0;
  for(let i=0;i<60*120&&guidance.index<path.length;i++){
   const dt=1/60,control=surveyGuidance(guidance,path,body.position,body.velocity,body.yaw,7.5,dt);
   if(guidance.index===path.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control},dt);
   if(body.position.y<.18){body.position.y=.18;body.velocity.y=Math.max(0,body.velocity.y);}
   peakAltitude=Math.max(peakAltitude,body.position.y);
   peakSpeed=Math.max(peakSpeed,Math.hypot(body.velocity.x,body.velocity.y,body.velocity.z));
   expect(Math.abs(body.position.x)).toBeLessThan(54);
   expect(Math.abs(body.position.z)).toBeLessThan(44);
  }
  expect(guidance.index).toBe(path.length);
  expect(peakAltitude).toBeGreaterThan(5.5);expect(peakAltitude).toBeLessThan(6.5);
  expect(peakSpeed).toBeLessThan(9);
  expect(Math.hypot(body.position.x,body.position.y-.18,body.position.z-40)).toBeLessThan(.35);
 },30000);
});

describe("sensor-driven SLAM V2",()=>{
 it("refines a perturbed scan with robust point-to-line registration",()=>{
  const pose={x:100,y:380,a:-1.2},beams=scan(pose);
  const prior={x:102,y:378,a:-1.19};
  const refined=refinePointToLine(prior,beams,pose,beams);
  expect(refined).toBeDefined();
  expect(Math.hypot(refined!.pose.x-pose.x,refined!.pose.y-pose.y)).toBeLessThan(Math.hypot(2,2));
  expect(refined!.overlap).toBeGreaterThan(.5);
 });
 it("optimizes relative SE(2) constraints while holding the graph anchor",()=>{
  const poses=[{x:0,y:0,a:0},{x:10,y:1,a:.05},{x:21,y:3,a:.1}];
  const edges=[{from:0,to:1,measurement:relativePose(poses[0],poses[1]),weight:1},{from:1,to:2,measurement:relativePose(poses[1],poses[2]),weight:1},{from:0,to:2,measurement:{x:20,y:0,a:0},weight:12}];
  const optimized=optimizePoseGraph(poses,edges);
  expect(optimized[0]).toEqual(poses[0]);
  expect(Math.hypot(optimized[2].x-20,optimized[2].y)).toBeLessThan(Math.hypot(1,3));
  expect(poses[2]).toEqual({x:21,y:3,a:.1});
 });
 it("fuses independent angular increments and maintains finite covariance",()=>{
  const filter=createPoseFilter(42),initial={x:0,y:0,a:0};
  const predicted=predictPose(filter,initial,2,.1,.09,1/60);
  expect(predicted.a).toBeGreaterThan(.09);expect(predicted.a).toBeLessThan(.1);
  const updated=updatePose(filter,predicted,{x:2,y:.08,a:.09},.9,.8);
  expect(Object.values(updated).every(Number.isFinite)).toBe(true);
  const ellipse=uncertaintyEllipse(filter);
  expect(ellipse.major).toBeGreaterThanOrEqual(ellipse.minor);
  expect(Object.values(ellipse).every(Number.isFinite)).toBe(true);
 });
 it("explores reachable unknown space with map-only goals and no contact stops",()=>{
  const sim=createCourtyardSimulation(2026),coverage=()=>sim.map.filter(v=>Math.abs(v)>.2).length/(NX*NY),before=coverage();
  let frontier:FrontierPlan|undefined,lastPlan=-Infinity,lastPosition={...sim.odometry},contacts=0,goals=0;
  const excluded:Goal[]=[];
  for(let i=0;i<60*40;i++){
   const reached=frontier&&Math.hypot(sim.odometry.x-frontier.goal.x,sim.odometry.y-frontier.goal.y)<10;
   if(reached||sim.time-lastPlan>4||sim.blockedSteps>contacts){
    const stalled=frontier&&sim.time-lastPlan>4&&Math.hypot(sim.odometry.x-lastPosition.x,sim.odometry.y-lastPosition.y)<10;
    if(frontier&&(reached||stalled||sim.blockedSteps>contacts)){excluded.push(frontier.goal);frontier=undefined;}
    if(frontier){const path=planKnownPath(sim.map,sim.odometry,frontier.goal);if(path.length)frontier.path=path;else{excluded.push(frontier.goal);frontier=undefined;}}
    if(!frontier){frontier=planFrontier(sim.map,sim.odometry,excluded);if(frontier){goals++;expect(sim.map[index(frontier.goal.x,frontier.goal.y)]).toBeLessThan(-.2);}}
    lastPlan=sim.time;lastPosition={...sim.odometry};contacts=sim.blockedSteps;
   }
   advanceCourtyardSimulation(sim,frontier?followKnownPath(sim.odometry,frontier.path):{speed:0,turn:0});
  }
  expect(goals).toBeGreaterThan(2);expect(coverage()).toBeGreaterThan(before+.25);expect(sim.blockedSteps).toBe(0);
 },30000);
});

describe("bounded reconstruction and worker snapshots",()=>{
 it("averages repeated returns and evicts old voxels at fixed capacity",()=>{
  const map=createAerialVoxelMap(2,.3);
  const a=insertVoxelReturn(map,.1,.1,.1),b=insertVoxelReturn(map,.2,.1,.1);
  expect(a).toBe(b);expect(map.count).toBe(1);expect(map.positions[0]).toBeCloseTo(.15);
  insertVoxelReturn(map,1,1,1);insertVoxelReturn(map,2,2,2);
  expect(map.count).toBe(2);expect(map.indices.size).toBe(2);
  expect(map.indices.has("0,0,0")).toBe(false);
  expect(insertVoxelReturn(map,NaN,0,0)).toBe(-1);
 });
 it("transfers only copied map data on scans and does not detach simulation memory",()=>{
  const sim=createCourtyardSimulation(2026);
  expect(snapshotSimulation(sim,false).map).toBeUndefined();
  const snap=snapshotSimulation(sim,true);
  expect(snap.map).toBeDefined();expect(snap.map).not.toBe(sim.map);
  expect(snap.map).toEqual(sim.map);
  expect(snap.steps).toBe(sim.steps);
 });
});
