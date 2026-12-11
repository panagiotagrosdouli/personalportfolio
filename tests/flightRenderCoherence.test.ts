import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {FixedSurveyClock,SURVEY_CONTROL_STEP} from "../lib/fixedSurveyClock";
import {boundFlightCamera,FLIGHT_CAMERA_ANGULAR_SPEED,FLIGHT_CAMERA_LINEAR_SPEED} from "../lib/flightCameraMotion";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind} from "../lib/dronePhysics";
import {createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";

describe("render-independent physical flight and continuous camera",()=>{
 it("produces the same physical trajectory from 30 Hz, 60 Hz, 120 Hz, 144 Hz and irregular render intervals",()=>{
  const route=[{x:0,y:.18,z:0},{x:0,y:5.8,z:0},{x:20,y:5.8,z:0},{x:20,y:.18,z:0}];
  const run=(frames:number[])=>{
   const clock=new FixedSurveyClock(),g=createSurveyGuidance(),body=createQuadrotorDynamicsState(route[0]);
   let ticks=0;
   for(const elapsed of frames)for(let k=0,n=clock.advance(elapsed);k<n;k++){
    const u=surveyGuidance(g,route,body.position,body.velocity,body.yaw,6.7,SURVEY_CONTROL_STEP);
    stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...u,environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18}},SURVEY_CONTROL_STEP);
    ticks++;
   }
   expect(ticks).toBe(600);expect(body.simulationTime).toBeCloseTo(10,9);
   return body;
  };
  const expected=run(Array(600).fill(1/60));
  for(const schedule of [Array(300).fill(1/30),Array(1200).fill(1/120),Array(1440).fill(1/144),Array.from({length:200},()=>[.007,.013,.03]).flat()]){
   const actual=run(schedule);
   expect(actual.position).toEqual(expected.position);expect(actual.velocity).toEqual(expected.velocity);
   expect(actual.roll).toBe(expected.roll);expect(actual.pitch).toBe(expected.pitch);expect(actual.yaw).toBe(expected.yaw);expect(actual.motors).toEqual(expected.motors);
  }
 });
 it("does not accumulate paused time or replay a fractional manual tick",()=>{
  const clock=new FixedSurveyClock();expect(clock.advance(.01)).toBe(0);
  clock.reset();expect(clock.advance(.01)).toBe(0);expect(clock.advance(NaN)).toBe(0);
  expect(clock.advance(.01)).toBe(1);expect(clock.remainder).toBeLessThan(SURVEY_CONTROL_STEP);
 });
 it("constrains recovery translation and orientation, even for an opposite camera proposal",()=>{
  const camera=new THREE.PerspectiveCamera(),eye=new THREE.Vector3(0,2,0),q=new THREE.Quaternion(),target=new THREE.Vector3(10,2,10);
  boundFlightCamera(eye,q,new THREE.Vector3(50,2,50),target,camera,.016,()=>true,new THREE.Vector3());
  expect(camera.position.distanceTo(eye)).toBeLessThanOrEqual(FLIGHT_CAMERA_LINEAR_SPEED*.016+1e-9);
  expect(q.angleTo(camera.quaternion)).toBeLessThanOrEqual(FLIGHT_CAMERA_ANGULAR_SPEED*.016+1e-9);
 });
 it("does not cross an obstacle merely because the proposed recovery eye is clear",()=>{
  const camera=new THREE.PerspectiveCamera(),eye=new THREE.Vector3(0,2,0),q=new THREE.Quaternion();
  boundFlightCamera(eye,q,new THREE.Vector3(4,2,0),new THREE.Vector3(0,2,-1),camera,.2,p=>p.x<.5||p.x>1,new THREE.Vector3());
  expect(camera.position.x).toBeLessThan(.5);expect(camera.position.x).toBeGreaterThan(0);
 });
});
