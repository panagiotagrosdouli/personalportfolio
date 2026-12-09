import {describe,it,expect} from "vitest";
import {mixRotorThrust,rotorLoads,createQuadrotorDynamicsState,stepQuadrotorDynamics,ROTOR_MAX_ANGULAR_SPEED,campusWind} from "../lib/dronePhysics";
import {createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
import {acquireLidar,createWheelEncoder,measureWheelEncoder,integrate,NX,NY,RANGE} from "../lib/portfolioSlam";

describe("independent motor dynamics",()=>{
 it("allocates torque without changing collective thrust when unsaturated",()=>{
  const q=mixRotorThrust(.45,3,-2,1.5);
  expect(q.reduce((a,b)=>a+b,0)/4).toBeCloseTo(.45,8);
  expect(new Set(q).size).toBeGreaterThan(1);
  const loads=rotorLoads(q.map(v=>({phase:0,angularVelocity:Math.sqrt(v)*ROTOR_MAX_ANGULAR_SPEED})));
  expect(loads.roll).toBeCloseTo(3,8);expect(loads.pitch).toBeCloseTo(-2,8);expect(loads.yaw).toBeCloseTo(1.5,8);
  expect(mixRotorThrust(.95,100,-200,150).every(v=>v>=0&&v<=1)).toBe(true);
 });
 it("spools up from rest, resists wind and lands close to the support surface",()=>{
  const path=[{x:0,y:.18,z:0},{x:0,y:5.8,z:0},{x:12,y:5.8,z:0},{x:12,y:.18,z:0}];
  const body=createQuadrotorDynamicsState(path[0]),guidance=createSurveyGuidance();
  let maxY=0;
  for(let i=0;i<60*90&&guidance.index<path.length;i++){
   const dt=1/60,control=surveyGuidance(guidance,path,body.position,body.velocity,body.yaw,5,dt);
   if(guidance.index===path.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control,environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18}},dt);
   maxY=Math.max(maxY,body.position.y);
  }
  expect(guidance.index).toBe(path.length);expect(maxY).toBeGreaterThan(5.5);expect(maxY).toBeLessThan(6.5);
  expect(body.position.y).toBeGreaterThanOrEqual(.18);expect(body.position.y).toBeLessThanOrEqual(.1831);
  expect(Math.hypot(body.position.x-12,body.position.z)).toBeLessThan(.08);
  expect(body.motors.every(m=>m.angularVelocity>=0&&m.angularVelocity<=ROTOR_MAX_ANGULAR_SPEED)).toBe(true);
 },30000);
});

describe("flight integration invariants",()=>{
 it("preserves collective thrust under saturated differential torque requests",()=>{
  for(const collective of [0,.05,.25,.5,.75,.95,1])for(const roll of [-300,-15,0,15,300])for(const pitch of [-200,0,200])for(const yaw of [-100,0,100]){
   const q=mixRotorThrust(collective,roll,pitch,yaw);
   expect(q.every(v=>Number.isFinite(v)&&v>=0&&v<=1)).toBe(true);
   expect(q.reduce((a,b)=>a+b,0)/4).toBeCloseTo(collective,10);
   const loads=rotorLoads(q.map(v=>({phase:0,angularVelocity:Math.sqrt(v)*ROTOR_MAX_ANGULAR_SPEED})));
   for(const [requested,actual] of [[roll,loads.roll],[pitch,loads.pitch],[yaw,loads.yaw]]){
    expect(requested*actual).toBeGreaterThanOrEqual(-1e-8);
    expect(Math.abs(actual)).toBeLessThanOrEqual(Math.abs(requested)+1e-8);
   }
  }
 });
 it("is invariant to rendering frame partition for a held control input",()=>{
  const simulate=(dt:number)=>{
   const s=createQuadrotorDynamicsState({x:0,y:.18,z:0});
   for(let k=0;k<Math.round(4/dt);k++)stepQuadrotorDynamics(s,{forward:.3,right:-.2,climb:.2,yaw:.15,environment:{wind:{x:.4,y:0,z:.2},groundHeight:.18}},dt);
   return s;
  };
  const a=simulate(1/120),b=simulate(1/60),c=simulate(1/30);
  for(const other of [b,c]){
   expect(other.simulationTime).toBeCloseTo(a.simulationTime,10);
   for(const axis of ["x","y","z"] as const){
    expect(other.position[axis]).toBeCloseTo(a.position[axis],9);
    expect(other.velocity[axis]).toBeCloseTo(a.velocity[axis],9);
   }
   expect(other.yaw).toBeCloseTo(a.yaw,9);
  }
 });
});

describe("nonideal synthetic sensors",()=>{
 it("does not convert missing returns to free-space observations",()=>{
  const pose={x:100,y:100,a:0},lost=acquireLidar(pose,()=>.5,1.2,1);
  expect(lost).toEqual([]);
  const map=new Float32Array(NX*NY);integrate(map,pose,lost);
  expect(map.every(v=>v===0)).toBe(true);
 });
 it("quantizes measured ranges and retains their physical bounds",()=>{
  const beams=acquireLidar({x:100,y:100,a:0},()=>.5,1.2,0);
  expect(beams).toHaveLength(180);
  expect(beams.every(b=>b.r>=0&&b.r<=RANGE&&Number.isInteger(b.r*4))).toBe(true);
 });
 it("cumulatively quantizes encoders rather than dropping sub-tick travel",()=>{
  const enc=createWheelEncoder();let travelled=0,turned=0;
  for(let i=0;i<1000;i++){const m=measureWheelEncoder(enc,.003,.0001);travelled+=m.distance;turned+=m.turn;}
  expect(Math.abs(travelled-3)).toBeLessThan(.03);
  expect(Math.abs(turned-.1)).toBeLessThan(.001);
  expect(Number.isInteger(enc.leftTicks)&&Number.isInteger(enc.rightTicks)).toBe(true);
 });
});
