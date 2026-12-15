import {campusWind,type FlightVector} from "./dronePhysics";
export type AerialScenarioId="nominal"|"gust"|"gnss-outage"|"combined";
export const aerialScenarios=[
 {id:"nominal",label:"Nominal sensors and wind"},
 {id:"gust",label:"Wind disturbance"},
 {id:"gnss-outage",label:"GNSS outage"},
 {id:"combined",label:"Wind + GNSS outage"},
] as const;
export type AerialScenario={id:AerialScenarioId;startedAt:number};
export function scenarioElapsed(s:AerialScenario,time:number){return Math.max(0,time-s.startedAt);}
export function scenarioGnssAvailable(s:AerialScenario,time:number){
 const elapsed=scenarioElapsed(s,time);
 return !(s.id==="gnss-outage"||s.id==="combined")||elapsed<2||elapsed>=14;
}
export function scenarioWind(s:AerialScenario,p:FlightVector,time:number):FlightVector{
 const base=campusWind(p,time);
 if(s.id!=="gust"&&s.id!=="combined")return base;
 const t=scenarioElapsed(s,time);
 // Smooth deterministic gust envelope, in m/s; no changes to solver time.
 const envelope=Math.min(1,t/2);
 return {x:base.x+envelope*(2.5+1.5*Math.sin(t*.8)),y:base.y+envelope*.25*Math.sin(t*1.7),z:base.z+envelope*1.3*Math.sin(t*.55)};
}
