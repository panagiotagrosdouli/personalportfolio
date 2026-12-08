import type {Vector3} from "three";

/** Time budget is aspirational: never exceed the kinematic speed/acceleration envelope. */
export const SURVEY_TARGET_SECONDS=20;
export const SURVEY_MAX_SPEED=18;
export const SURVEY_ACCELERATION=5;
export const SURVEY_MAX_VERTICAL_SPEED=3;
export const SURVEY_LANDING_SPEED=2;
export const SURVEY_CORNER_SPEED=Math.sqrt(SURVEY_ACCELERATION*7);

export function surveyLapLength(route:readonly Vector3[]){
 let length=0;
 for(let i=2;i<route.length-1;i++)length+=route[i].distanceTo(route[i-1]);
 return length;
}
export function timedSurveyCruise(length:number){
 // Reserve six seconds for climb, descent and touchdown, plus acceleration.
 return Math.min(SURVEY_MAX_SPEED,Math.max(7.5,length/14));
}
export function timedSurveySpeed(distance:number,verticalFraction:number,remaining:number,cruise:number,landing:boolean,cornerDistance:number){
 const vertical=Math.min(1,Math.abs(verticalFraction));
 const speed=cruise+(SURVEY_MAX_VERTICAL_SPEED-cruise)*vertical;
 const cornerLimit=Math.sqrt(SURVEY_CORNER_SPEED**2+2*SURVEY_ACCELERATION*Math.max(0,cornerDistance));
 const braking=Math.min(Math.max(0,remaining)*2,Math.sqrt(2*SURVEY_ACCELERATION*Math.max(0,remaining)));
 return Math.min(landing?SURVEY_LANDING_SPEED:speed,cornerLimit,braking,Math.max(0,distance)*2+SURVEY_CORNER_SPEED);
}

/** Bound motion between actual rendered frames, even if GPU rendering stalls.
 * Reserve 0.4 m for the final touchdown correction below the 2.5 m audit limit. */
export const SURVEY_MAX_FRAME_DISTANCE=2.1;
export function boundedSurveyStep(frameSeconds:number, speed:number){
 return Math.min(Math.max(0,frameSeconds),.5,SURVEY_MAX_FRAME_DISTANCE/Math.max(1,speed));
}
