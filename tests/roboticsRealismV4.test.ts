import {describe,it,expect} from "vitest";
import {createGroundDrive,stepGroundDrive,createCourtyardSimulation,advanceCourtyardSimulation,courtyardRouteComplete,simulationDiagnostics} from "../lib/portfolioSlam";
import {bodyToWorld,worldToBody,createAerialSensors,createAerialEstimator,sampleAerialSensors,advanceAerialEstimator,estimatedReturn} from "../lib/aerialLocalization";
import {androidApproachPose} from "../lib/androidModel";

describe("motor and tyre dynamics",()=>{
 it("limits acceleration, separates shaft rotation from actual travel and brakes",()=>{
  const drive=createGroundDrive(),dt=1/60;
  const first=stepGroundDrive(drive,140,0,dt);
  expect(first.linear).toBeGreaterThan(0);expect(first.linear).toBeLessThan(140);
  let encoder=0,actual=0;
  for(let i=0;i<120;i++){const m=stepGroundDrive(drive,140,0,dt);encoder+=m.encoderDistance;actual+=m.linear*dt;expect(m.angular).toBeCloseTo(0);}
  expect(encoder).toBeGreaterThan(actual);expect(drive.leftSlip).toBeLessThanOrEqual(.035);
  for(let i=0;i<120;i++)stepGroundDrive(drive,0,0,dt);
  expect(Math.abs(drive.left)+Math.abs(drive.right)).toBeLessThan(.01);
 });
 it("retains safe full-route localization with slip",()=>{
  for(const seed of [1,42,2026,9999,123456]){
   const sim=createCourtyardSimulation(seed);
   for(let i=0;i<1500&&!courtyardRouteComplete(sim);i++)advanceCourtyardSimulation(sim);
   const diag=simulationDiagnostics(sim);
   expect(courtyardRouteComplete(sim)).toBe(true);
   expect(sim.blockedSteps).toBe(0);
   expect(diag.loopClosures).toBeGreaterThan(0);
   expect(diag.positionRmse).toBeLessThan(.08);
   expect(diag.rawOdometryRmse).toBeGreaterThan(diag.positionRmse);
  }
 },30000);
});

describe("aerial sensor boundary",()=>{
 it("inverts body/world rotation and projects returns from the estimated pose",()=>{
  const a={roll:.21,pitch:-.14,yaw:1.2},v={x:1.2,y:-3,z:.5};
  const r=worldToBody(bodyToWorld(v,a),a);
  expect(r.x).toBeCloseTo(v.x,9);expect(r.y).toBeCloseTo(v.y,9);expect(r.z).toBeCloseTo(v.z,9);
  const e=createAerialEstimator({position:{x:1,y:5,z:2},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0});
  expect(estimatedReturn(e,{x:0,y:.24,z:0},{x:0,y:-1,z:0},4).y).toBeCloseTo(1.24);
  e.position.x+=1;
  expect(estimatedReturn(e,{x:0,y:.24,z:0},{x:0,y:-1,z:0},4).x).toBeCloseTo(2);
 });
 it("tracks a noisy sixty-second flight using only sensor observations after initialization",()=>{
  const truth=(t:number)=>({position:{x:12*Math.sin(.2*t),y:4+.5*Math.sin(.5*t),z:12*(1-Math.cos(.2*t))},velocity:{x:2.4*Math.cos(.2*t),y:.25*Math.cos(.5*t),z:2.4*Math.sin(.2*t)},roll:.13*Math.sin(.3*t),pitch:.08*Math.cos(.2*t),yaw:.2*t});
  const initial=truth(0),s=createAerialSensors(initial,2026),e=createAerialEstimator(initial);
  let squared=0;
  for(let i=1;i<=3600;i++){
   const p=truth(i/60),measurement=sampleAerialSensors(s,p,1/60);
   advanceAerialEstimator(e,measurement,1/60);
   squared+=(p.position.x-e.position.x)**2+(p.position.y-e.position.y)**2+(p.position.z-e.position.z)**2;
  }
  expect(Math.sqrt(squared/3600)).toBeLessThan(.22);
  expect(e.gnssUpdates).toBe(300);expect(e.barometerUpdates).toBe(600);
  expect(e.covariance.every(p=>p.every(Number.isFinite)&&p[0]>0&&p[2]>0)).toBe(true);
 });
});

describe("android swing continuity",()=>{
 it("keeps stance foot planted at each transition with negligible swing velocity",()=>{
  const eps=.001;
  for(const t of [.6,1.2,1.8]){
   const a=androidApproachPose(t-eps),b=androidApproachPose(t),c=androidApproachPose(t+eps);
   for(let k=0;k<2;k++){
    expect(Math.abs(a.feet[k]-b.feet[k])/eps).toBeLessThan(.001);
    expect(Math.abs(c.feet[k]-b.feet[k])/eps).toBeLessThan(.001);
    expect(Math.abs(a.lift[k]-c.lift[k])).toBeLessThan(.0001);
   }
  }
 });
});
