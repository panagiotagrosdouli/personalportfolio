import {describe,it,expect} from "vitest";
import {createFlightDiagnostics,sampleFlight,summarizeFlight,segmentDistance} from "../lib/flightDiagnostics";
import {createQuadrotorDynamicsState} from "../lib/dronePhysics";
describe("integrated flight evidence",()=>{
 it("classifies both intervals adjoining a contact without hiding the original peak",()=>{
  const d=createFlightDiagnostics(),v={x:0,y:0,z:0},end={x:10,y:0,z:0},state=createQuadrotorDynamicsState(v);
  for(const [velocity,contact,blocked] of [[1,0,0],[2,0,0],[0,1,0],[1,1,0],[2,1,0],[0,1,1],[1,1,0]]){
   const before={position:{...state.position},velocity:{...state.velocity},simulationTime:state.simulationTime,groundContactSteps:state.groundContactSteps,accelerationCommand:{...state.accelerationCommand}};
   state.velocity.x=velocity;state.groundContactSteps=contact;state.simulationTime+=.1;state.accelerationCommand.x+=.5;
   // Final substep may have no contact force, even after earlier contact.
   state.groundNormalForce=0;
   sampleFlight(d,before,state,v,v,end,!!blocked);
  }
  const e=summarizeFlight(d,0,false);
  expect(e.contactSamples).toBe(1);expect(e.freeFlightJerkSamples).toBe(2);expect(e.contactAdjacentJerkSamples).toBe(2);
  expect(e.peakSampledJerkMps3).toBeCloseTo(300);
  expect(e.peakContactAdjacentSampledJerkMps3).toBeCloseTo(300);
  expect(e.peakFreeFlightSampledJerkMps3).toBeCloseTo(0);
  expect(e.peakCommandSampledJerkMps3).toBeCloseTo(5);
 });
 it("keeps unavailable jerk metrics null",()=>{const e=summarizeFlight(createFlightDiagnostics(),0,false);expect(e.peakFreeFlightSampledJerkMps3).toBeNull();expect(e.peakContactAdjacentSampledJerkMps3).toBeNull();expect(e.peakCommandSampledJerkMps3).toBeNull();});

 it("measures cross-track error and excludes reset steps",()=>{const d=createFlightDiagnostics(),a={x:0,y:0,z:0},b={x:10,y:0,z:0};expect(segmentDistance({x:4,y:3,z:4},a,b)).toBe(5);const state=createQuadrotorDynamicsState({x:1,y:0,z:2});state.simulationTime=.1;state.velocity.x=1;sampleFlight(d,{position:a,velocity:a,simulationTime:0},state,{x:1,y:0,z:0},a,b,false);const e=summarizeFlight(d,0,false);expect(e.routeCrossTrackRmseM).toBeCloseTo(2);expect(e.velocityTargetRmseMps).toBe(0);expect(e.peakSampledAccelerationMps2).toBeCloseTo(10);state.simulationTime=.2;sampleFlight(d,{position:a,velocity:a,simulationTime:.1},state,a,a,b,true);expect(summarizeFlight(d,0,false)).toMatchObject({samples:1,blockedSteps:1,contactVerified:false});});
});

it("reports duration-weighted error separately and excludes rollback intervals",()=>{
 const d=createFlightDiagnostics(),a={x:0,y:0,z:0},b={x:10,y:0,z:0},state=createQuadrotorDynamicsState(a);
 expect(summarizeFlight(d,0,false).timeWeightedCrossTrackRmseM).toBeNull();
 for(const [dt,error,blocked] of [[.1,1,0],[.3,3,0],[.2,100,1]]){
  const before={position:{...state.position},velocity:{...state.velocity},simulationTime:state.simulationTime};
  state.simulationTime+=dt;state.position.z=error;state.velocity.z=error;
  sampleFlight(d,before,state,a,a,b,!!blocked);
 }
 const result=summarizeFlight(d,0,false);
 expect(result.validSampleSeconds).toBeCloseTo(.4);
 expect(result.routeCrossTrackRmseM).toBeCloseTo(Math.sqrt(5));
 expect(result.timeWeightedCrossTrackRmseM).toBeCloseTo(Math.sqrt(7));
 expect(result.timeWeightedVelocityRmseMps).toBeCloseTo(Math.sqrt(7));
});
