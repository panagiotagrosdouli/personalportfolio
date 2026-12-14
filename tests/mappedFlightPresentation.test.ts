import {describe,it,expect} from "vitest";
import {Object3D} from "three";
import {FixedSurveyClock,SURVEY_CONTROL_STEP} from "../lib/fixedSurveyClock";
import {mappedSurveyRoute,roundSurveyCorners,createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
import {RenderPoseInterpolator} from "../lib/renderPose";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind,totalTilt,SURVEY_GENTLE_CRUISE} from "../lib/dronePhysics";

const bounds={west:-54.8989,east:61.1718,north:-92.0792,south:71.9536};
const launch=(bounds.west+bounds.east)/2;
const route=mappedSurveyRoute(bounds,launch);
describe("mapped survey presentation",()=>{
 it("preserves launch, touchdown and clearance while sampling each quarter-circle",()=>{
  expect(route).toHaveLength(32);
  expect(route[0]).toEqual({x:launch,y:.18,z:bounds.south});
  expect(route[1]).toEqual({x:launch,y:5.8,z:bounds.south});
  expect(route.at(-1)).toEqual(route[0]);
  expect(route.at(-2)).toEqual(route[1]);
  // The mapped building envelope lies 13 m inside each outer lap edge.
  for(let i=1;i<route.length-1;i++){
   const a=route[i],b=route[i+1];
   for(let j=0;j<=20;j++){
    const t=j/20,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
    expect(x<=bounds.west+13||x>=bounds.east-13||z<=bounds.north+13||z>=bounds.south-13).toBe(true);
   }
  }
  for(const [offset,cx,cz] of [[2,bounds.east-7,bounds.south-7],[9,bounds.east-7,bounds.north+7],[16,bounds.west+7,bounds.north+7],[23,bounds.west+7,bounds.south-7]]){
   for(let j=0;j<7;j++)expect(Math.hypot(route[offset+j].x-cx,route[offset+j].z-cz)).toBeCloseTo(7,10);
  }
 });
 it("completes the mapped perimeter under the existing fixed-step physical envelope",()=>{
  const body=createQuadrotorDynamicsState(route[0]),g=createSurveyGuidance();
  let peak=0,maxTilt=0;
  for(let i=0;i<60*150&&g.index<route.length;i++){
   const dt=1/60,u=surveyGuidance(g,route,body.position,body.velocity,body.yaw,SURVEY_GENTLE_CRUISE,dt);
   if(g.index===route.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...u,environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18}},dt);
   peak=Math.max(peak,body.position.y);maxTilt=Math.max(maxTilt,totalTilt(body.roll,body.pitch));
  }
  expect(g.index).toBe(route.length);expect(peak).toBeLessThan(6.5);expect(peak).toBeGreaterThan(5.5);
  expect(maxTilt).toBeLessThanOrEqual(19*Math.PI/180);
  expect(body.position.y).toBeGreaterThanOrEqual(.18);expect(body.position.y).toBeLessThanOrEqual(.1831);
  expect(Math.hypot(body.position.x-launch,body.position.z-bounds.south)).toBeLessThan(.08);
 },30000);
 it("keeps the actual illustrative fallback endpoints and vertical legs exact",()=>{
  const p=(x:number,y:number,z:number)=>({x,y,z});
  const original=[p(0,.18,30),p(0,12,30),p(-15,12,24),p(-30,12,12),p(-29,12,-16),p(-12,12,-30),p(5,12,-16),p(5,12,4),p(0,12,4),p(0,4,4)];
  const rounded=roundSurveyCorners(original,6);
  expect(rounded.slice(0,2)).toEqual(original.slice(0,2));
  expect(rounded.slice(-2)).toEqual(original.slice(-2));
  expect(rounded.length).toBeGreaterThan(original.length);
 });
});
describe("display-only drone pose",()=>{
 it("interpolates evenly on a 120 Hz display and restores each true solver position",()=>{
  const clock=new FixedSurveyClock(),pose=new RenderPoseInterpolator(),drone=new Object3D();
  let last=0;
  for(let frame=0;frame<600;frame++){
   for(let n=clock.advance(1/120);n>0;n--){pose.capture(drone);drone.position.x+=7*SURVEY_CONTROL_STEP;}
   const trueX=drone.position.x;
   pose.apply(drone,clock.remainder/SURVEY_CONTROL_STEP);
   if(frame>=4)expect(drone.position.x-last).toBeCloseTo(7/120,6);
   last=drone.position.x;
   pose.restore(drone);expect(drone.position.x).toBe(trueX);
  }
 });
 it("restores pose and world matrix even after a display failure",()=>{
  const pose=new RenderPoseInterpolator(),drone=new Object3D();
  pose.capture(drone);drone.position.set(1,2,3);drone.rotation.set(.1,.2,.3);
  const q=drone.quaternion.clone();
  try{pose.apply(drone,.5);expect(drone.position.x).toBeCloseTo(.5);throw new Error("display failure");}
  catch(e){expect((e as Error).message).toBe("display failure");}
  finally{pose.restore(drone);}
  expect(drone.position.toArray()).toEqual([1,2,3]);expect(drone.quaternion.equals(q)).toBe(true);
  expect(drone.matrixWorld.elements.slice(12,15)).toEqual([1,2,3]);
  pose.reset();expect(pose.apply(drone,0)).toBe(false);
 });
});
