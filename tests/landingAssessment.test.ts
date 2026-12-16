import {describe,expect,it} from "vitest";
import {LandingSurvey,touchdownEligible,landingPhase} from "../lib/landingAssessment";
import {createSurveyGuidance,surveyGuidance,selectedLandingWaypoints} from "../lib/flightTrajectory";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind,ROTOR_MAX_ANGULAR_SPEED} from "../lib/dronePhysics";
function plane(s:LandingSurvey,gradient=0,time?:number){for(let z=-6;z<=6;z+=.5)for(let x=-6;x<=6;x+=.5)s.observe(x,gradient*x,z,time);}
describe("landing patch from reconstructed observations",()=>{
 it("selects a flat fully observed patch, accounting for uncertainty",()=>{
  const s=new LandingSurvey({x:0,z:0});plane(s);const a=s.assess(.2);
  expect(a.status).toBe("candidate");if(a.status==="candidate"){expect(a.candidate.x).toBe(0);expect(a.candidate.z).toBe(0);expect(a.candidate.coverage).toBe(1);expect(a.candidate.clearanceM).toBeCloseTo(1.7);}
 });
 it("holds for unknown, steep or uncertain patches",()=>{
  const a=new LandingSurvey({x:0,z:0});expect(a.assess(.1).status).toBe("hold");a.observe(0,0,0);expect(a.assess(.1).status).toBe("hold");
  const b=new LandingSurvey({x:0,z:0});plane(b,.3);expect(b.assess(.1).status).toBe("hold");expect(b.assess(1).status).toBe("hold");
 });
 it("holds after depth dropout and rejects invalid or out-of-order frames",()=>{
  const survey=new LandingSurvey({x:0,z:0});
  plane(survey,0,5);
  const pose={x:0,y:2,z:0}, depth=Float32Array.of(2);
  survey.observeDownDepth(depth,1,1,60,pose,5);
  expect(survey.assess(.1,{now:7,maxAge:4})).toMatchObject({status:"candidate",scanTime:5});
  survey.observeDownDepth(Float32Array.of(NaN),1,1,60,pose,8);
  survey.observeDownDepth(depth,1,1,60,{...pose,x:100},8);
  survey.observeDownDepth(depth,1,1,60,pose,4);
  expect(survey.assess(.1,{now:10,maxAge:4})).toMatchObject({status:"hold",reason:"stale-observations",scanTime:5});
  survey.observeDownDepth(depth,1,1,60,pose,10);
  expect(survey.assess(.1,{now:10,maxAge:4})).toMatchObject({status:"hold",reason:"stale-observations",scanTime:10});
  plane(survey,0,10);
  expect(survey.assess(.1,{now:10,maxAge:4})).toMatchObject({status:"candidate",scanTime:10});
 });
 it("revalidates only the selected site and rejects partial recent coverage",()=>{
  const s=new LandingSurvey({x:0,z:0});plane(s,0,2);s.observeDownDepth(Float32Array.of(2),1,1,60,{x:0,y:2,z:0},2);
  expect(s.assess(.1,{now:3,maxAge:4},{x:0,z:0}).status).toBe("candidate");
  s.observeDownDepth(Float32Array.of(2),1,1,60,{x:0,y:2,z:0},7);
  expect(s.assess(.1,{now:7,maxAge:4},{x:0,z:0}).status).toBe("hold");
  plane(s,0,7);s.observe(0,.8,0,7);
  expect(s.assess(.1,{now:7,maxAge:4},{x:0,z:0}).status).toBe("hold");
 });
 it("rejects elevated returns across the entire candidate region",()=>{
  const a=new LandingSurvey({x:0,z:0});plane(a);for(let z=-4;z<=4;z+=.5)for(let x=-4;x<=4;x+=.5)a.observe(x,.8,z);
  expect(a.assess(.1).status).toBe("hold");
 });
});

it("requires real renewed cells across the entire selected footprint",()=>{
 const s=new LandingSurvey({x:0,z:0}),target={x:0,z:0};const cells=s.footprintCenters(target,.1);
 s.observeRangeFrame(cells.map(p=>({...p,y:0})),1);expect(s.assess(.1,{now:1,maxAge:2},target).status).toBe("candidate");
 s.observeRangeFrame(cells.slice(0,1).map(p=>({...p,y:0})),4);expect(s.assess(.1,{now:4,maxAge:2},target).status).toBe("hold");
 s.observeRangeFrame(cells.map(p=>({...p,y:0})),5);expect(s.assess(.1,{now:5,maxAge:2},target).status).toBe("candidate");
});
it("rejects hovering, moving, tilted and non-contact touchdown",()=>{
 const p={x:0,y:.18,z:0},v={x:0,y:0,z:0},goal={x:0,z:0};
 expect(touchdownEligible(p,v,0,1,goal,.12)).toBe(true);
 expect(touchdownEligible({...p,y:.25},v,0,1,goal,.12)).toBe(false);
 expect(touchdownEligible(p,{...v,x:.3},0,1,goal,.12)).toBe(false);
 expect(touchdownEligible(p,v,.2,1,goal,.12)).toBe(false);
 expect(touchdownEligible(p,v,0,0,goal,.12)).toBe(false);
});

it("never substitutes another patch for a non-finite target",()=>{
 const survey=new LandingSurvey({x:0,z:0});
 plane(survey,0);
 expect(survey.assess(.1,undefined,{x:NaN,z:0}).status).toBe("hold");
});

it("requires a measured, finite pre-impulse speed within the mission budget",()=>{
 const eligible=(speed:number|null)=>touchdownEligible({x:0,y:.18,z:0},{x:0,y:0,z:0},0,16,{x:0,z:0},speed);
 expect(eligible(.25)).toBe(true);
 for(const speed of [null,NaN,Infinity,-1,0,.251,1.5])expect(eligible(speed)).toBe(false);
});

describe("terminal contact-seeking guidance",()=>{
 const route=[{x:0,y:5.8,z:0},{x:0,y:.18,z:0}];
 const velocity={x:0,y:0,z:0};
 function atHeight(y:number,ready:boolean){
  const guidance=createSurveyGuidance();
  guidance.legOrigin={...route[0]};guidance.legDuration=6;guidance.legElapsed=6;
  const control=surveyGuidance(guidance,route,{x:0,y,z:0},velocity,0,2,1/60,false,ready);
  return {guidance,control};
 }
 it("does not hover at the nominal plane while physical contact remains unverified",()=>{
  for(const height of [.18,.1805,.181]){
   const {guidance,control}=atHeight(height,false);
   expect(guidance.index).toBe(1);
   expect(control.velocityTarget.y).toBeCloseTo(-.12);
  }
 });
 it("does not command penetration below the nominal plane",()=>{
  const {guidance,control}=atHeight(.177,false);
  expect(guidance.index).toBe(1);
  expect(control.velocityTarget.y).toBeGreaterThan(0);
 });
 it("advances the terminal waypoint only after external landing readiness",()=>{
  const {guidance}=atHeight(.18,true);
  expect(guidance.index).toBe(route.length);
 });
});

describe("authorized terminal approach and four-foot completion",()=>{
 it("uses the exact selected footprint even for a sub-decimetre offset",()=>{
  const hover={x:4,y:5.8,z:72},site={x:4.04,z:72.02};
  expect(selectedLandingWaypoints(hover,site)).toEqual([{...site,y:5.8},{...site,y:.18}]);
  expect(selectedLandingWaypoints(hover,hover)).toEqual([{x:4,y:.18,z:72}]);
 });
 it("cannot bypass terminal readiness through a nonvertical leg",()=>{
  const route=[{x:-1,y:1,z:0},{x:0,y:.18,z:0}],g=createSurveyGuidance();
  surveyGuidance(g,route,route[1],{x:0,y:0,z:0},0,6.7,1/60,false,false);
  expect(g.index).toBe(1);
 });
 it("requires four currently supporting feet and four finite motor readings",()=>{
  const body=createQuadrotorDynamicsState({x:0,y:.178,z:0});
  body.groundNormalForce=15;body.contactTelemetry.peakImpactSpeedMps=.12;
  body.contactTelemetry.supportFeet=3;body.contactTelemetry.supportSeconds=.3;
  expect(landingPhase(body,{x:0,z:0})).not.toBe("settled");
  body.contactTelemetry.supportFeet=4;
  body.motors[0].angularVelocity=-1;
  expect(landingPhase(body,{x:0,z:0})).not.toBe("settled");
  body.motors[0].angularVelocity=0;
  expect(landingPhase(body,{x:0,z:0})).toBe("settled");
 });
 it("settles a physical descent from eight lateral offsets in deterministic wind",()=>{
  for(const dx of [0,.08,.2,.3])for(const dz of [0,.1]){
   const site={x:4.5,y:.18,z:72.45},route=[{...site,y:5.8},site];
   const body=createQuadrotorDynamicsState({x:site.x+dx,y:5.8,z:site.z+dz},.8);
   body.contactTelemetry.clearedGround=true;body.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED/Math.sqrt(2.15);
   const g=createSurveyGuidance();
   for(let i=0;i<60*35&&g.index<route.length;i++){
    const phase=landingPhase(body,site);
    expect(phase).not.toBe("rejected");
    const control=surveyGuidance(g,route,body.position,body.velocity,body.yaw,6.7,1/60,false,phase==="settled");
    if(g.index===route.length)break;
    stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase==="unloading"||phase==="settled",environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18,distributedGear:true}},1/60);
   }
   expect(g.index).toBe(route.length);expect(landingPhase(body,site)).toBe("settled");
   expect(body.contactTelemetry.supportFeet).toBe(4);
   expect(body.contactTelemetry.peakImpactSpeedMps).toBeLessThanOrEqual(.25);
  }
 },30000);
});

it("settles disturbed terminal descents without loosening the impact envelope",()=>{
 for(const offset of [0,.3,1.39])for(const lateral of [-.6,0,.6])for(const integral of [-1,0,1])for(const start of [0,78]){
  const site={x:4.5,y:.18,z:72.45},hover={...site,y:5.8},route=[hover,site];
  const body=createQuadrotorDynamicsState({x:hover.x+offset,y:hover.y,z:hover.z+.1},.8);
  body.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED/Math.sqrt(2.15);
  body.contactTelemetry.clearedGround=true;body.velocity.x=lateral;body.velocityIntegral.y=integral;body.simulationTime=start;
  const g=createSurveyGuidance();
  for(let i=0;i<60*35&&g.index<route.length;i++){
   const phase=landingPhase(body,site);
   if(phase==="rejected")break;
   const control=surveyGuidance(g,route,body.position,body.velocity,body.yaw,2,1/60,false,phase==="settled");
   if(g.index===route.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase==="unloading"||phase==="settled",environment:{groundHeight:.18,distributedGear:true,wind:campusWind(body.position,body.simulationTime)}},1/60);
  }
  expect(g.index,JSON.stringify({offset,lateral,integral,start})).toBe(route.length);
  expect(landingPhase(body,site)).toBe("settled");
  expect(body.contactTelemetry.supportFeet).toBe(4);
  expect(body.contactTelemetry.peakImpactSpeedMps).toBeLessThanOrEqual(.25);
 }
},30000);

it.each([[20261212,64],[984117,96]])("transfers load safely across residual-velocity and attitude disturbances (seed %i, %i cases)",(initialSeed,count)=>{
 let seed=initialSeed;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),signed=(x:number)=>(2*random()-1)*x;
 for(let i=0;i<count;i++){
  const c={dx:signed(1.4),dz:signed(.4),height:4+2.5*random(),vx:signed(.6),vy:signed(.2),vz:signed(.6),yaw:signed(Math.PI),roll:signed(.04),pitch:signed(.04),iy:signed(1),time:random()*120};
  const site={x:4.5,y:.18,z:72.45},hover={...site,y:c.height},route=[hover,site];
  const body=createQuadrotorDynamicsState({x:hover.x+c.dx,y:hover.y,z:hover.z+c.dz},c.yaw);
  body.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED/Math.sqrt(2.15);
  body.contactTelemetry.clearedGround=true;body.velocity={x:c.vx,y:c.vy,z:c.vz};body.roll=c.roll;body.pitch=c.pitch;body.velocityIntegral.y=c.iy;body.simulationTime=c.time;
  const g=createSurveyGuidance();
  for(let tick=0;tick<60*35&&g.index<route.length;tick++){
   const phase=landingPhase(body,site);if(phase==="rejected")break;
   const control=surveyGuidance(g,route,body.position,body.velocity,body.yaw,2,1/60,false,phase==="settled");
   if(g.index===route.length)break;
   stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:phase==="unloading"||phase==="settled",environment:{groundHeight:.18,distributedGear:true,wind:campusWind(body.position,body.simulationTime)}},1/60);
  }
  expect(g.index,JSON.stringify(c)).toBe(route.length);
  expect(landingPhase(body,site)).toBe("settled");
  expect(body.contactTelemetry.supportFeet).toBe(4);
  expect(body.contactTelemetry.peakImpactSpeedMps).toBeLessThanOrEqual(.25);
 }
},30000);


it("uses the same row-major circular footprint for diagnostics and selected-patch assessment",()=>{
 for(const uncertainty of [0,.001,.1,.25,.5,.65]){
  const survey=new LandingSurvey({x:3,z:-2}),target={x:3,z:-2},radius=1.5+uncertainty+.5/Math.sqrt(2),r=Math.ceil(radius/.5);
  const expected:{x:number;z:number}[]=[];
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)
   if(Math.hypot(dx,dy)*.5<=radius)expected.push({x:target.x+dx*.5,z:target.z+dy*.5});
  expect(survey.footprintCenters(target,uncertainty)).toEqual(expected);
  survey.observeRangeFrame(expected.map(p=>({...p,y:0})),1);
  expect(survey.assess(uncertainty,{now:1,maxAge:2},target)).toMatchObject({status:"candidate",tested:1,candidate:{coverage:1,slopeDeg:0,reliefM:0}});
  expect(survey.footprintFreshness(target,uncertainty,1)).toMatchObject({required:expected.length,fresh:expected.length,unknown:0,stale:0});
 }
 expect(new LandingSurvey({x:NaN,z:0}).observe(0,0,0,1)).toBe(false);
});
