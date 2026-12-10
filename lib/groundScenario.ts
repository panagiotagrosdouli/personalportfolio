import {DEFAULT_FRICTION} from "./groundMechanics";
export type GroundScenarioId="nominal"|"noisy-lidar"|"low-traction";
export type GroundScenario={id:GroundScenarioId;seed:number;rangeSigmaUnits:number;friction:number;label:string};
export const GROUND_SCENARIOS:Readonly<Record<GroundScenarioId,GroundScenario>>={
 nominal:{id:"nominal",seed:2026,rangeSigmaUnits:1.2,friction:DEFAULT_FRICTION,label:"Nominal"},
 "noisy-lidar":{id:"noisy-lidar",seed:4017,rangeSigmaUnits:4.8,friction:DEFAULT_FRICTION,label:"Increased LiDAR noise"},
 "low-traction":{id:"low-traction",seed:8041,rangeSigmaUnits:1.2,friction:.15,label:"Low wheel traction"},
};
