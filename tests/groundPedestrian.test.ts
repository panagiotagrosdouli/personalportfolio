import {recedingStopEnvelope} from "../lib/groundPedestrian";
import {describe,it,expect} from "vitest";
import {interpolatedClearance,segmentClearance} from "../lib/predictionStudy";
import {createGroundPedestrian,observeGroundPedestrian,limitForPedestrian,predictGroundPedestrian,predictExperimentalRecentCv,improvesBrakingMargin,recoveryGoalProgress,pedestrianClearance,pedestrianAt,pedestrianContact,recordPedestrianContact,summarizeGroundPedestrian} from "../lib/groundPedestrian";
import {createCourtyardSimulation,advanceCourtyardSimulation,SCENE_SCALE} from "../lib/portfolioSlam";
import {snapshotSimulation} from "../lib/slamWorkerProtocol";
const pose={x:100,y:300,a:0};
describe("observation-driven ground pedestrian policy",()=>{
 it("uses the estimated coordinate frame and refuses occluded observations",()=>{
  const a=createGroundPedestrian(5),b=createGroundPedestrian(5),c=createGroundPedestrian(5);
  for(let i=0;i<20;i++){const t=i*.25;observeGroundPedestrian(a,t,pose,pose,SCENE_SCALE,()=>true);observeGroundPedestrian(b,t,pose,{...pose,x:pose.x+10},SCENE_SCALE,()=>true);observeGroundPedestrian(c,t,pose,pose,SCENE_SCALE,()=>false);}
  expect(a.observations).toBeGreaterThan(0);expect(a.observations).toBe(b.observations);expect(c.observations).toBe(0);
  expect(b.history[0].x-a.history[0].x).toBeCloseTo(10*SCENE_SCALE,8);
 });
 it("reduces unsafe forward motion but does not stop for every observed target",()=>{
  const s=createGroundPedestrian(7),r={x:100,y:100,a:0},x=r.x*SCENE_SCALE,y=r.y*SCENE_SCALE;
  s.history=[{t:0,x:x+3,y:y+2},{t:.25,x:x+3,y:y+2},{t:.5,x:x+3,y:y+2}];
  const cmd={speed:45,turn:0};
  expect(limitForPedestrian(s,.5,r,0,cmd,.05,SCENE_SCALE,"position")).toEqual(cmd);
  s.history=[{t:0,x:x+.35,y},{t:.25,x:x+.35,y},{t:.5,x:x+.35,y}];
  expect(limitForPedestrian(s,.5,r,0,cmd,.05,SCENE_SCALE,"position").speed).toBe(0);
  expect(s.action).toBe("infeasible");expect(s.limitReason).toBe("insufficient-clearance");expect(s.bestCandidateMarginM).toBeLessThan(0);expect(s.clearanceRejectedTicks).toBe(1);
 });
 it("grows a one-observation uncertainty envelope and holds on stale nearby evidence",()=>{
  const s=createGroundPedestrian(1);s.history=[{t:0,x:1.3,y:3.6}];
  const f=predictGroundPedestrian(s,0)!;
  expect(f.radii.at(-1)).toBeGreaterThan(f.radii[0]);
  expect(predictGroundPedestrian(s,2)).toBeUndefined();
  expect(limitForPedestrian(s,2,pose,0,{speed:40,turn:0},.1,SCENE_SCALE).speed).toBe(0);
  expect(s.limitReason).toBe("stale-nearby");expect(s.staleHoldTicks).toBe(1);
 });
 it("records realized contacts without treating a blocked candidate as successful motion",()=>{
  const p=pedestrianAt(0,SCENE_SCALE),at={x:p.x/SCENE_SCALE,y:p.y/SCENE_SCALE,a:0},s=createGroundPedestrian(1);
  const clearance=pedestrianClearance(at,at,0,1/60,SCENE_SCALE);
  expect(pedestrianContact(clearance)).toBe(true);recordPedestrianContact(s,clearance,true);
  expect(summarizeGroundPedestrian(s)).toMatchObject({blockedTicks:1,conflictTicks:1,minimumSeparationM:0});
 });
 it("exposes actual observations and forecast state through the existing worker snapshot",()=>{
  const sim=createCourtyardSimulation(6107,1.2,true,undefined,undefined,{robust:true,pedestrianPolicy:"uncertainty-cv"});
  for(let i=0;i<120;i++)advanceCourtyardSimulation(sim,{speed:40,turn:0});
  expect(sim.pedestrian!.observations).toBeGreaterThan(0);expect(sim.pedestrian!.minimumSeparationM).not.toBeNull();
  const snapshot=snapshotSimulation(sim,true);expect(snapshot.pedestrian!.observations).toBe(sim.pedestrian!.observations);
  expect(snapshot.pedestrian!.history).toHaveLength(sim.pedestrian!.history.length);
 });
});

it("matches the original two-point clearance exactly across deterministic segments",()=>{
 let seed=20261212;
 const coordinate=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)*20;
 const point=()=>({x:coordinate(),y:coordinate()});
 for(let i=0;i<2048;i++){
  const a0=point(),a1=i%5===0?a0:point(),b0=point(),b1=i%7===0?b0:point();
  expect(segmentClearance(a0,a1,b0,b1)).toBe(interpolatedClearance([a0,a1],[b0,b1]));
 }
 expect(segmentClearance({x:-1,y:0},{x:1,y:0},{x:0,y:-1},{x:0,y:1})).toBe(0);
});

it("never asks for experimental escape when baseline accepts or observations are stale",()=>{
 const s=createGroundPedestrian(77),p={x:100,y:100,a:0},x=p.x*SCENE_SCALE,y=p.y*SCENE_SCALE;
 s.history=[{t:0,x:x+3,y:y+2},{t:.25,x:x+3,y:y+2},{t:.5,x:x+3,y:y+2}];
 let calls=0;const guard=()=>{calls++;return true;};
 const cmd={speed:24,turn:0};
 expect(limitForPedestrian(s,.5,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"arc")).toEqual(cmd);
 expect(calls).toBe(0);
 s.history=[{t:0,x:x+.35,y}];
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"arc")).toEqual({speed:0,turn:0});
 expect(calls).toBe(0);
});

it("keeps the existing radius floor and stale-observation fallback in the offline short-window forecast",()=>{
 const s=createGroundPedestrian(10);
 s.history=Array.from({length:9},(_,i)=>({t:i*.25,x:1+.15*(i*.25)**2,y:2}));
 const before=JSON.stringify(s),base=predictGroundPedestrian(s,2)!,next=predictExperimentalRecentCv(s,2)!;
 expect(next.points).not.toEqual(base.points);
 expect(next.radii.every((r,i)=>r>=base.radii[i])).toBe(true);
 expect(JSON.stringify(s)).toBe(before);
 expect(predictExperimentalRecentCv(s,2.75)).toEqual(predictGroundPedestrian(s,2.75));
 expect(predictExperimentalRecentCv(s,4)).toBeUndefined();
});

it("tests the complete modeled stop plus refresh only in the explicit offline windowed comparator",()=>{
 const s=createGroundPedestrian(5),p={x:100,y:100,a:0},x=p.x*SCENE_SCALE,y=p.y*SCENE_SCALE;
 s.history=Array.from({length:9},(_,i)=>({t:i*.25,x,y:y+1.9}));
 const cmd={speed:24,turn:0};
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE)).toEqual({speed:0,turn:0});
 let checks=0;
 const guard=(candidate:{speed:number;turn:number})=>{checks++;return candidate.speed===24&&candidate.turn===0;};
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"stopping-window")).toEqual(cmd);
 expect(checks).toBeGreaterThan(0);
 expect(s.experimentalRecoveryTicks).toBe(1);
 checks=0;
 expect(limitForPedestrian(s,2.5,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"stopping-window")).toEqual({speed:0,turn:0});
 expect(checks).toBe(0);
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",()=>false,"stopping-window")).toEqual({speed:0,turn:0});
});

it("allows only finite pointwise improvement over braking in the offline relative-risk criterion",()=>{
 expect(improvesBrakingMargin([.2,-.1,-.4],[.2,-.2,-.5])).toBe(true);
 expect(improvesBrakingMargin([.2,-.21,-.4],[.2,-.2,-.5])).toBe(false);
 expect(improvesBrakingMargin([-.01,-.1,-.4],[-.02,-.2,-.5])).toBe(false);
 expect(improvesBrakingMargin([.2,-.1,-.495],[.2,-.2,-.5])).toBe(false);
 expect(improvesBrakingMargin([.2,NaN],[.2,-.5])).toBe(false);
 expect(improvesBrakingMargin([.2],[.2,-.5])).toBe(false);
 expect(improvesBrakingMargin([],[])).toBe(false);
});

it("ranks forward and retreat motions against the same estimated goal without changing the risk filter",()=>{
 const start={x:0,y:0},goal={x:2,y:0};
 const forward=[start,{x:.1,y:0},{x:.5,y:0}],back=[start,{x:-.1,y:0},{x:-.5,y:0}];
 expect(recoveryGoalProgress(forward,goal)).toBeCloseTo(.3,10);
 expect(recoveryGoalProgress(back,goal)).toBeCloseTo(-.3,10);
 expect(recoveryGoalProgress(forward,{x:-2,y:0})).toBeLessThan(recoveryGoalProgress(back,{x:-2,y:0}));
 expect(recoveryGoalProgress([start],goal)).toBe(-Infinity);
 expect(recoveryGoalProgress(forward,{x:NaN,y:0})).toBe(-Infinity);
 expect(recoveryGoalProgress([start,{x:Infinity,y:0}],goal)).toBe(-Infinity);
 expect(improvesBrakingMargin([.1,-.3],[.2,-.2])).toBe(false);
});

it("permits only explicit near-rest rotation in the offline stale-hold comparator with an observed footprint",()=>{
 const s=createGroundPedestrian(10),p={x:100,y:100,a:0},x=p.x*SCENE_SCALE,y=p.y*SCENE_SCALE;
 s.history=[{t:0,x:x+2,y}];
 const cmd={speed:0,turn:1.6},guard=(candidate:{speed:number;turn:number})=>candidate.speed===0;
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE)).toEqual({speed:0,turn:0});
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"goal-relative-turn",false,undefined,true)).toEqual({speed:0,turn:.8});
 expect(limitForPedestrian(s,2,p,3,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"goal-relative-turn",false,undefined,true)).toEqual({speed:0,turn:0});
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",()=>false,"goal-relative-turn",false,undefined,true)).toEqual({speed:0,turn:0});
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",guard,"goal-relative-turn",false,undefined,false)).toEqual({speed:0,turn:0});
 expect(limitForPedestrian(s,2,p,0,{speed:24,turn:1.6},.05,SCENE_SCALE,"uncertainty-cv",guard,"goal-relative-turn",false,undefined,true)).toEqual({speed:0,turn:0});
});

it("extends only the experimental sensor range, without bypassing occlusion",()=>{
 const base=createGroundPedestrian(5),extended=createGroundPedestrian(5),occluded=createGroundPedestrian(5);
 const far={x:430,y:302,a:0};
 for(let i=0;i<4;i++){
  const t=i*.25;
  observeGroundPedestrian(base,t,far,far,SCENE_SCALE,()=>true);
  observeGroundPedestrian(extended,t,far,far,SCENE_SCALE,()=>true,true);
  observeGroundPedestrian(occluded,t,far,far,SCENE_SCALE,()=>false,true);
 }
 expect(base.observations).toBe(0);
 expect(extended.observations).toBeGreaterThan(0);
 expect(occluded.observations).toBe(0);
 expect(extended.history.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))).toBe(true);
});

it("tests the planned command against a complete stopping tail and fresh reach envelope in the cooperative candidate",()=>{
 const s=createGroundPedestrian(5),p={x:100,y:100,a:0},x=p.x*SCENE_SCALE,y=p.y*SCENE_SCALE;
 s.history=Array.from({length:9},(_,i)=>({t:i*.25,x,y:y+1.9}));
 const cmd={speed:24,turn:0};
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE)).toEqual({speed:0,turn:0});
 let checks=0;
 const guard=(candidate:{speed:number;turn:number},points:readonly {x:number;y:number}[],radius:number)=>{
  checks++;expect(candidate.speed).toBeLessThanOrEqual(cmd.speed);expect(points).toEqual([{x,y}]);
  expect(radius).toBeCloseTo(.338+recedingStopEnvelope(0,candidate.speed,SCENE_SCALE)!.travelM);
  return true;
 };
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",undefined,"reverse",false,undefined,false,guard)).toEqual(cmd);
 expect(checks).toBeGreaterThan(0);expect(s.recedingClearanceTicks).toBe(1);
 expect(limitForPedestrian(s,2,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",undefined,"reverse",false,undefined,false,()=>false)).toEqual({speed:0,turn:0});
 checks=0;
 expect(limitForPedestrian(s,2.5,p,0,cmd,.05,SCENE_SCALE,"uncertainty-cv",undefined,"reverse",false,undefined,false,guard)).toEqual({speed:0,turn:0});
 expect(checks).toBe(0);
});

it("bounds translation during latency and braking for either direction without shortening the assumed braking distance",()=>{
 const stopped=recedingStopEnvelope(0,0,.012)!;
 expect(stopped.speedMps).toBeCloseTo(.072);
 const a=recedingStopEnvelope(0,24,.012)!;
 expect(a.stopSeconds).toBeCloseTo(.125+1/60+.288/.96,10);
 expect(a.travelM).toBeCloseTo(.288*(.125+1/60)+.288**2/(2*.96),10);
 expect(recedingStopEnvelope(0,-24,.012)).toEqual(a);
 expect(recedingStopEnvelope(48,0,.012)!.travelM).toBeGreaterThan(a.travelM);
 expect(recedingStopEnvelope(NaN,0,.012)).toBeUndefined();
 expect(recedingStopEnvelope(500,500,.012)).toBeUndefined();
});


it("holds on corrupted, duplicate or future pedestrian observations rather than interpreting them as clear space",()=>{
 const p={x:100,y:100,a:0},cmd={speed:24,turn:0};
 for(const history of [[{t:0,x:NaN,y:2}],[{t:2,x:30,y:30}],[{t:.5,x:1,y:2},{t:.5,x:1,y:2}],[{t:.75,x:1,y:2},{t:.25,x:1,y:2}]]){
  const s=createGroundPedestrian(10);s.history=history;
  expect(predictGroundPedestrian(s,1)).toBeUndefined();
  expect(limitForPedestrian(s,1,p,0,cmd,.05,SCENE_SCALE)).toEqual({speed:0,turn:0});
  expect(s.limitReason).toBe("invalid-input");
 }
});
