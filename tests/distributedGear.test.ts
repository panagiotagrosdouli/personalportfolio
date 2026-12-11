import {expect,it} from "vitest";
import {advanceLandingGear} from "../lib/landingGear";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics} from "../lib/dronePhysics";
import {landingPhase} from "../lib/landingAssessment";
import {AIRFRAME_MASS} from "../lib/rigidBodyMechanics";

function drop(steps:number,tilt=0,lateral=0){
 const body=createQuadrotorDynamicsState({x:0,y:.18+.25*Math.abs(tilt),z:0});
 body.roll=tilt;body.velocity.x=lateral;body.velocity.y=-1;
 let peak=0,load=0,support=0;
 for(let i=0;i<120;i++){
  const result=advanceLandingGear(body,.18,{x:0,y:-9.81,z:0},{x:0,y:0,z:0},1/120,steps);
  peak=Math.max(peak,result.compression);load=result.impulse*120;support=result.support;
 }
 return {body,peak,load,support};
}
it("converges with substep refinement and distributes weight after an oblique strike",()=>{
 for(const tilt of [0,.04,-.04]){
  const a=drop(16,tilt,.25),b=drop(32,tilt,.25);
  expect(Math.abs(a.peak/b.peak-1)).toBeLessThan(.05);
  expect(a.load).toBeCloseTo(AIRFRAME_MASS*9.81,3);
  expect(a.support).toBe(4);
  expect(Math.abs(a.body.roll)).toBeLessThan(.001);
  expect(Math.abs(a.body.velocity.x)).toBeLessThan(.001);
 }
});
it("retains a hard landing through motor shutdown, rest and renewed contact",()=>{
 const body=createQuadrotorDynamicsState({x:0,y:.32,z:0});
 body.velocity.y=-1;
 const controls={forward:0,right:0,climb:0,yaw:0,unloadGear:true,environment:{groundHeight:.18,distributedGear:true}};
 for(let i=0;i<240;i++){
  if(i===120)body.velocity.y=.25;
  stepQuadrotorDynamics(body,controls,1/120);
 }
 expect(body.contactTelemetry.supportFeet).toBe(4);
 expect(body.contactTelemetry.supportSeconds).toBeGreaterThan(.2);
 expect(landingPhase(body,{x:0,z:0})).toBe("rejected");
});
