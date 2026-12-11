import {describe,it,expect} from "vitest";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind,thrustAttitude,totalTilt,SURVEY_MAX_TILT,SURVEY_GENTLE_CRUISE} from "../lib/dronePhysics";
import {createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
describe("gentle survey flight attitude",()=>{
 it("limits the combined tilt and preserves horizontal thrust direction at any yaw",()=>{
  for(const yaw of [-3,-1,0,1,3])for(const x of [-10,-1,0,1,10])for(const z of [-10,-1,0,1,10]){
   const a=thrustAttitude(x,9.81,z,yaw,SURVEY_MAX_TILT);
   expect(totalTilt(a.roll,a.pitch)).toBeLessThanOrEqual(SURVEY_MAX_TILT+1e-10);
   const lx=Math.sin(a.roll)*Math.cos(a.pitch),lz=Math.sin(a.pitch),c=Math.cos(yaw),s=Math.sin(yaw);
   const wx=c*lx+s*lz,wz=-s*lx+c*lz;
   expect(wx*z-wz*x).toBeCloseTo(0,10);
   expect(wx*x+wz*z).toBeGreaterThanOrEqual(-1e-10);
  }
 });
 it("separates initial support from a post-clearance impact",()=>{
  const body=createQuadrotorDynamicsState({x:0,y:.18,z:0});
  const controls={forward:0,right:0,climb:0,yaw:0,environment:{groundHeight:.18}};
  stepQuadrotorDynamics(body,controls,1/120);
  expect(body.contactTelemetry.peakNormalForceN).toBeGreaterThan(0);
  expect(body.contactTelemetry.firstTouchdownSpeedMps).toBeNull();
  const descending=createQuadrotorDynamicsState({x:0,y:.28,z:0});descending.velocity.y=-.4;
  for(let i=0;i<60&&descending.contactTelemetry.firstTouchdownSpeedMps===null;i++)stepQuadrotorDynamics(descending,controls,1/120);
  expect(descending.contactTelemetry.clearedGround).toBe(true);
  expect(descending.contactTelemetry.firstTouchdownSpeedMps).toBeGreaterThan(0);
  expect(descending.contactTelemetry.firstTouchdownNormalImpulseNs).toBeCloseTo(1.6*descending.contactTelemetry.firstTouchdownSpeedMps!);
  expect(descending.position.y).toBeGreaterThanOrEqual(.18);
 });
 it("completes a mapped-scale perimeter and touchdown without excessive combined tilt",()=>{
  const pt=(x:number,y:number,z:number)=>({x,y,z});
  const west=-54.8989,east=61.1718,north=-92.0792,south=71.9536,launch=(west+east)/2;
  const path=[pt(launch,.18,south),pt(launch,5.8,south)];
  const corner=(x:number,z:number,from:number)=>{for(let i=0;i<=3;i++){const a=from-i*Math.PI/6;path.push(pt(x+7*Math.cos(a),5.8,z+7*Math.sin(a)));}};
  corner(east-7,south-7,Math.PI/2);corner(east-7,north+7,0);corner(west+7,north+7,-Math.PI/2);corner(west+7,south-7,-Math.PI);
  path.push(pt(launch,5.8,south),pt(launch,.18,south));
  const body=createQuadrotorDynamicsState(path[0]),g=createSurveyGuidance();
  let peak=0,maxTilt=0;
  for(let i=0;i<60*150&&g.index<path.length;i++){
   const dt=1/60,u=surveyGuidance(g,path,body.position,body.velocity,body.yaw,SURVEY_GENTLE_CRUISE,dt);
   if(g.index===path.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...u,environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18}},dt);
   peak=Math.max(peak,body.position.y);maxTilt=Math.max(maxTilt,totalTilt(body.roll,body.pitch));
  }
  expect(g.index).toBe(path.length);expect(peak).toBeLessThan(6.5);expect(peak).toBeGreaterThan(5.5);
  expect(maxTilt).toBeLessThanOrEqual(19*Math.PI/180);
  expect(body.position.y).toBeGreaterThanOrEqual(.18);expect(body.position.y).toBeLessThanOrEqual(.1831);
  expect(Math.hypot(body.position.x-launch,body.position.z-south)).toBeLessThan(.08);
 },30000);
});

it("retains a hard impact even after normal support removes descent velocity",()=>{
 const body=createQuadrotorDynamicsState({x:0,y:.28,z:0});
 body.velocity.y=-2;
 const controls={forward:0,right:0,climb:0,yaw:0,environment:{groundHeight:.18}};
 for(let i=0;i<24;i++)stepQuadrotorDynamics(body,controls,1/120);
 expect(body.position.y).toBeCloseTo(.18);
 expect(body.velocity.y).toBe(0);
 expect(body.groundNormalForce).toBeGreaterThan(0);
 expect(body.contactTelemetry.peakImpactSpeedMps).toBeGreaterThan(1);
});
