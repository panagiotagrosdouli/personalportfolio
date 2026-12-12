import {campusWind,createQuadrotorDynamicsState,stepQuadrotorDynamics,SURVEY_GENTLE_CRUISE,totalTilt,type FlightVector} from "./dronePhysics";
import {createSurveyGuidance,resetSurveyLeg,surveyGuidance} from "./flightTrajectory";
import {createFlightDiagnostics,sampleFlight,summarizeFlight} from "./flightDiagnostics";
import {landingPhase,touchdownEligible} from "./landingAssessment";
export const FLIGHT_CASES=["straight","compact-lap","campus-lap"] as const;
export type FlightCase=typeof FLIGHT_CASES[number];
export type HeadingPolicy="previous-reference"|"rate-limited";
const pt=(x:number,y:number,z:number):FlightVector=>({x,y,z});
const angle=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x));
function routeFor(scenario:FlightCase){
 if(scenario==="straight")return [pt(0,.18,0),pt(0,5.8,0),pt(20,5.8,0),pt(20,.18,0)];
 const [west,east,north,south]=scenario==="compact-lap"?[-20,20,-28,28]:[-54.8989,61.1718,-92.0792,71.9536];
 const launch=(west+east)/2,path=[pt(launch,.18,south),pt(launch,5.8,south)];
 const corner=(x:number,z:number,from:number)=>{for(let i=0;i<=3;i++){const a=from-i*Math.PI/6;path.push(pt(x+7*Math.cos(a),5.8,z+7*Math.sin(a)));}};
 corner(east-7,south-7,Math.PI/2);corner(east-7,north+7,0);corner(west+7,north+7,-Math.PI/2);corner(west+7,south-7,-Math.PI);
 path.push(pt(launch,5.8,south),pt(launch,.18,south));return path;
}
/** Controlled numerical study: identical dynamics, routes, wind, contact gate.
 * The baseline restores the old instantaneous yaw-reference rule, and only
 * that rule changes. No scene obstacles or browser graphics in this study. */
export function runFlightTrial(scenario:FlightCase,windScale:number,policy:HeadingPolicy){
 const route=routeFor(scenario),body=createQuadrotorDynamicsState(route[0]),g=createSurveyGuidance(),d=createFlightDiagnostics(),dt=1/60;
 let lastYaw=body.yaw,peakReferenceYawRate=0,contact=false,iterations=0,peakAltitude=body.position.y;
 const start=performance.now();
 for(;iterations<60*180;iterations++){
  const phase=g.index===route.length-1?landingPhase(body,route[route.length-1]):"approach";
  const u=surveyGuidance(g,route,body.position,body.velocity,body.yaw,SURVEY_GENTLE_CRUISE,dt,false,phase==="settled");
  if(g.index===route.length){
   contact=body.contactTelemetry.supportFeet===4&&touchdownEligible(body.position,body.velocity,totalTilt(body.roll,body.pitch),body.groundNormalForce,route[route.length-1],body.contactTelemetry.peakImpactSpeedMps);
   if(contact)break;
   resetSurveyLeg(g,route.length-1);continue;
  }
  const a=route[g.index-1],b=route[g.index],vertical=Math.abs(b.y-a.y)>1&&Math.hypot(b.x-a.x,b.z-a.z)<.5,v=u.velocityTarget;
  const heading=policy==="previous-reference"?(vertical||Math.hypot(v.x,v.z)<=.15?body.yaw:Math.atan2(-v.x,-v.z)):u.yawTarget;
  peakReferenceYawRate=Math.max(peakReferenceYawRate,Math.abs(angle(heading-lastYaw))/dt);lastYaw=heading;
  const before={position:{...body.position},velocity:{...body.velocity},simulationTime:body.simulationTime,groundContactSteps:body.groundContactSteps,accelerationCommand:{...body.accelerationCommand}};
  const wind=campusWind(body.position,body.simulationTime);
  stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...u,unloadGear:phase==="unloading"||phase==="settled",yawTarget:heading,environment:{wind:{x:wind.x*windScale,y:wind.y*windScale,z:wind.z*windScale},groundHeight:.18,distributedGear:true}},dt);
  sampleFlight(d,before,body,v,a,b,false);peakAltitude=Math.max(peakAltitude,body.position.y);
 }
 const goal=route[route.length-1];
 return {scenario,windScale,policy,outcome:contact?"contact-verified":"timeout",iterations,waypointsReached:Math.min(g.index-1,route.length-1),peakAltitudeM:peakAltitude,peakReferenceYawRateDegS:peakReferenceYawRate*180/Math.PI,endpointErrorM:Math.hypot(body.position.x-goal.x,body.position.y-goal.y,body.position.z-goal.z),...summarizeFlight(d,body.energyUsedWh,contact,body.contactTelemetry),computeMs:performance.now()-start};
}
export function runFlightStudy(){return FLIGHT_CASES.flatMap(c=>[0,1,2].flatMap(w=>(["previous-reference","rate-limited"] as const).map(p=>runFlightTrial(c,w,p))));}
