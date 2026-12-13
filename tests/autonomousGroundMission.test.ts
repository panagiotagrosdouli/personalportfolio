import {describe,expect,it} from "vitest";
import {AutonomousGroundMission,EXPLORATION_SECONDS,RETURN_SECONDS,EXPERIMENTAL_RETURN_SECONDS} from "../lib/autonomousGroundMission";
import {CELL,NX,NY} from "../lib/portfolioSlam";
const home={x:250,y:250,a:0};
const known=()=>{const map=new Float32Array(NX*NY);for(let y=15;y<85;y++)for(let x=15;x<120;x++)map[y*NX+x]=-1;return map;};
describe("independent ground mission",()=>{
 it("selects a frontier without route waypoints and returns on its time budget",()=>{
  const map=known(),mission=new AutonomousGroundMission(0,home,0);
  mission.update(0,map,home,0);
  expect(mission.phase).toBe("explore");
  expect(mission.frontier?.informationGain).toBeGreaterThan(0);
  expect(mission.activePath.every(p=>map[Math.floor(p.y/CELL)*NX+Math.floor(p.x/CELL)]<=-.34)).toBe(true);
  const target=mission.frontier?.goal;if(!target)throw Error("Expected eligible frontier");
  mission.update(12,map,{...target,a:Math.PI},0);
  expect(mission.evidence(12,target).frontiersReached).toBe(1);
  const away={x:300,y:250,a:Math.PI};
  mission.update(EXPLORATION_SECONDS,map,away,0);
  expect(mission.phase).toBe("return");expect(mission.activePath.length).toBeGreaterThan(0);
  expect(mission.update(EXPLORATION_SECONDS+2,map,home,0)).toEqual({speed:0,turn:0});
  expect(mission.evidence(EXPLORATION_SECONDS+2,home).returnOutcome).toBe("returned");
 });
 it("holds if the home route becomes unknown",()=>{
  const mission=new AutonomousGroundMission(0,home,0),away={x:300,y:250,a:0};
  mission.update(0,known(),home,0);
  expect(mission.update(EXPLORATION_SECONDS,new Float32Array(NX*NY),away,0)).toEqual({speed:0,turn:0});
  expect(mission.evidence(EXPLORATION_SECONDS,away).returnOutcome).toBe("return-unreachable");
 });
 it("never drives indefinitely when return progress stops",()=>{
  const mission=new AutonomousGroundMission(0,home,0),map=known(),away={x:300,y:250,a:Math.PI};
  mission.update(0,map,home,0);mission.update(EXPLORATION_SECONDS,map,away,0);
  expect(mission.update(EXPLORATION_SECONDS+7,map,away,0)).toEqual({speed:0,turn:0});
  expect(mission.evidence(EXPLORATION_SECONDS+7,away).returnOutcome).toBe("return-stalled");
  expect(mission.update(EXPLORATION_SECONDS+RETURN_SECONDS,map,home,0)).toEqual({speed:0,turn:0});
 });
});

it("does not count a contact at a frontier as an observed exploration success",()=>{
 const map=known(),mission=new AutonomousGroundMission(0,home,0);
 mission.update(0,map,home,0);
 const target=mission.frontier?.goal;
 expect(target).toBeDefined();
 if(!target)throw Error("Expected an eligible frontier");
 const pose={...target,a:0};
 mission.update(1,map,pose,1);
 expect(mission.evidence(1,pose).frontiersReached).toBe(0);
 expect(mission.evidence(1,pose).frontiersRejected).toBeGreaterThan(0);
});

it("does not label a stationary unexplored mission as returned",()=>{
 const mission=new AutonomousGroundMission(0,home,0),map=known();
 mission.update(0,map,home,0);
 expect(mission.update(EXPLORATION_SECONDS,map,home,0)).toEqual({speed:0,turn:0});
 expect(mission.evidence(EXPLORATION_SECONDS,home)).toMatchObject({returnOutcome:"home-unexplored",frontiersReached:0});
});

it("begins return after the first observed frontier only in the explicit offline arm",()=>{
 const map=known(),control=new AutonomousGroundMission(0,home,0),trial=new AutonomousGroundMission(0,home,0,true);
 control.update(0,map,home,0);trial.update(0,map,home,0);
 const target=trial.frontier?.goal;if(!target)throw Error("Expected eligible frontier");
 expect(control.frontier?.goal).toEqual(target);
 const pose={...target,a:Math.PI};
 control.update(10,map,pose,0);trial.update(10,map,pose,0);
 expect(control.phase).toBe("explore");
 expect(trial.evidence(10,pose)).toMatchObject({phase:"return",explorationEnd:"frontier-target",frontiersReached:1});
 expect(trial.activeGoal).toEqual({x:home.x,y:home.y});
 expect(trial.activePath.length).toBeGreaterThan(0);
 trial.update(11,map,home,0);
 expect(trial.evidence(11,home).returnOutcome).toBe("returned");
});
it("does not trigger the experimental early return on a rejected or unreachable frontier",()=>{
 const map=known(),trial=new AutonomousGroundMission(0,home,0,true);
 trial.update(0,map,home,0);
 const target=trial.frontier?.goal;if(!target)throw Error("Expected eligible frontier");
 trial.update(10,map,{...target,a:0},1);
 expect(trial.evidence(10,target).frontiersReached).toBe(0);
 expect(trial.evidence(10,target).explorationEnd).not.toBe("frontier-target");
});

it("isolates the extended return budget while retaining the no-progress stop",()=>{
 const map=known(),control=new AutonomousGroundMission(0,home,0),trial=new AutonomousGroundMission(0,home,0,false,true);
 const away={x:300,y:250,a:Math.PI};
 control.update(0,map,home,0);trial.update(0,map,home,0);
 control.update(EXPLORATION_SECONDS,map,away,0);trial.update(EXPLORATION_SECONDS,map,away,0);
 expect(control.returnBudgetSeconds).toBe(RETURN_SECONDS);
 expect(trial.returnBudgetSeconds).toBe(EXPERIMENTAL_RETURN_SECONDS);
 for(let t=5;t<=EXPERIMENTAL_RETURN_SECONDS;t+=5){
  const pose={...away,x:300+(t/5%2)*10};
  control.update(EXPLORATION_SECONDS+t,map,pose,0);
  trial.update(EXPLORATION_SECONDS+t,map,pose,0);
  if(t===RETURN_SECONDS){
   expect(control.evidence(EXPLORATION_SECONDS+t,pose).returnOutcome).toBe("return-timeout");
   expect(trial.phase).toBe("return");
  }
 }
 expect(trial.evidence(EXPLORATION_SECONDS+EXPERIMENTAL_RETURN_SECONDS,away).returnOutcome).toBe("return-timeout");
 const stalled=new AutonomousGroundMission(0,home,0,false,true);
 stalled.update(0,map,home,0);stalled.update(EXPLORATION_SECONDS,map,away,0);
 expect(stalled.update(EXPLORATION_SECONDS+6,map,away,0)).toEqual({speed:0,turn:0});
 expect(stalled.evidence(EXPLORATION_SECONDS+6,away).returnOutcome).toBe("return-stalled");
});

it("records the same return gate and retries only in the explicit offline arm",()=>{
 const map=known(),control=new AutonomousGroundMission(0,home,0),trial=new AutonomousGroundMission(0,home,0,false,true,true);
 const away={x:300,y:250,a:Math.PI};
 control.update(0,map,home,0);trial.update(0,map,home,0);
 const missing=map.slice();missing[Math.floor(home.y/CELL)*NX+Math.floor(home.x/CELL)]=0;
 expect(control.update(EXPLORATION_SECONDS,missing,away,0)).toEqual({speed:0,turn:0});
 expect(control.evidence(EXPLORATION_SECONDS,away).returnOutcome).toBe("return-unreachable");
 expect(control.returnPlanningDiagnostic().lastFailure).toBe("goal-not-observed-free");
 expect(trial.update(EXPLORATION_SECONDS,missing,away,0)).toEqual({speed:0,turn:0});
 expect(trial.activePath).toEqual([]);
 expect(trial.phase).toBe("return");
 expect(trial.update(EXPLORATION_SECONDS+.5,map,away,0)).toEqual({speed:0,turn:0});
 const command=trial.update(EXPLORATION_SECONDS+1,map,away,0);
 expect(command.speed).toBeGreaterThan(0);
 expect(trial.returnPlanningDiagnostic()).toMatchObject({failures:{"goal-not-observed-free":1},reobservationEpisodes:1,recoveredRoutes:1});
});
it("bounds reobservation, rejects invalid maps and contacts, and never resets the no-progress deadline",()=>{
 const map=known(),away={x:300,y:250,a:Math.PI},missing=map.slice();
 missing[Math.floor(home.y/CELL)*NX+Math.floor(home.x/CELL)]=0;
 const trial=()=>{const m=new AutonomousGroundMission(0,home,0,false,true,true);m.update(0,map,home,0);return m;};
 const bounded=trial();
 for(let t=0;t<=3;t++)expect(bounded.update(EXPLORATION_SECONDS+t,missing,away,0)).toEqual({speed:0,turn:0});
 expect(bounded.evidence(EXPLORATION_SECONDS+3,away).returnOutcome).toBe("return-unreachable");
 const invalid=trial();invalid.update(EXPLORATION_SECONDS,new Float32Array(2),away,0);
 expect(invalid.evidence(EXPLORATION_SECONDS,away).returnOutcome).toBe("return-unreachable");
 const contact=trial();contact.update(EXPLORATION_SECONDS,missing,away,0);
 // Even a newly valid map must not override contact during the wait.
 contact.update(EXPLORATION_SECONDS+.5,map,away,1);
 expect(contact.evidence(EXPLORATION_SECONDS+.5,away).returnOutcome).toBe("return-unreachable");
 const late=trial();late.update(EXPLORATION_SECONDS,missing,away,0);
 late.update(EXPLORATION_SECONDS+3.1,map,away,0);
 expect(late.evidence(EXPLORATION_SECONDS+3.1,away).returnOutcome).toBe("return-unreachable");
 const stalled=trial();stalled.update(EXPLORATION_SECONDS,map,away,0);
 stalled.update(EXPLORATION_SECONDS+5,missing,away,0);
 expect(stalled.phase).toBe("return");
 stalled.update(EXPLORATION_SECONDS+6,map,away,0);
 expect(stalled.evidence(EXPLORATION_SECONDS+6,away).returnOutcome).toBe("return-stalled");
});
