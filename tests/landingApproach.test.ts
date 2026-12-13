import {describe,expect,it} from "vitest";
import {campusWind,createQuadrotorDynamicsState,stepQuadrotorDynamics,SURVEY_GENTLE_CRUISE} from "../lib/dronePhysics";
import {createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
import {landingPhase,TOUCHDOWN_SPEED_LIMIT} from "../lib/landingAssessment";

/** Regression supplied by Claude: cooperative missions move to a newly selected
 * site before descending. That short sideways hop must not leave enough
 * lateral speed to fail contact. */
function land(offset:number,azimuth:number,startTime:number,windScale:number){
 const x=-26.46,z=54.36,y=5.8,sx=x-offset*Math.cos(azimuth),sz=z-offset*Math.sin(azimuth);
 const route=[{x:sx,y:.18,z:sz},{x:sx,y,z:sz},{x,y,z},{x,y:.18,z}];
 const body=createQuadrotorDynamicsState(route[0]),guidance=createSurveyGuidance(),dt=1/60;
 body.simulationTime=startTime;
 for(let i=0;i<60*90;i++){
  const phase=guidance.index===3?landingPhase(body,route[3]):"approach";
  if(phase==="rejected")return {done:false,peak:body.contactTelemetry.peakImpactSpeedMps};
  const control=surveyGuidance(guidance,route,body.position,body.velocity,body.yaw,SURVEY_GENTLE_CRUISE,dt,false,phase==="settled");
  if(guidance.index>=route.length)return {done:true,peak:body.contactTelemetry.peakImpactSpeedMps};
  const wind=campusWind(body.position,body.simulationTime);
  stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase!=="approach",environment:{wind:{x:wind.x*windScale,y:wind.y*windScale,z:wind.z*windScale},groundHeight:.18,distributedGear:true}},dt);
 }
 return {done:false,peak:body.contactTelemetry.peakImpactSpeedMps};
}

describe("landing after a lateral site change",()=>{
 it("settles within the unchanged touchdown limit across offsets, headings, timing and wind",()=>{
  for(let n=0;n<48;n++){
   const result=land((n%6)*.5,n*1.3,n*2.3,1+(n%2));
   expect(result.done,`case ${n} peak ${result.peak}`).toBe(true);
   expect(result.peak!).toBeLessThanOrEqual(TOUCHDOWN_SPEED_LIMIT);
  }
 },60000);
});
