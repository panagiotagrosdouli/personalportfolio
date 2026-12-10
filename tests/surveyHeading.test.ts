import {describe,it,expect} from "vitest";
import {createSurveyGuidance,surveyHeading,SURVEY_YAW_RATE} from "../lib/flightTrajectory";
describe("continuous survey yaw reference",()=>{
 it("takes the short arc across the angle branch cut",()=>{const s=createSurveyGuidance();const yaw=Math.PI-.01,desired=-Math.PI+.2;const a=surveyHeading(s,yaw,{x:-Math.sin(desired),y:0,z:-Math.cos(desired)},2,1/60);expect(a-yaw).toBeCloseTo(SURVEY_YAW_RATE/60,10);});
 it("does not spin while correcting low-speed position error",()=>{const s=createSurveyGuidance();for(let i=0;i<120;i++)expect(surveyHeading(s,.7,{x:i%2?.1:-.1,y:0,z:.1},.2,1/60)).toBeCloseTo(.7);});
 it("limits abrupt reference changes at corners",()=>{const s=createSurveyGuidance();let a=0;for(let i=0;i<180;i++){const b=surveyHeading(s,0,{x:i<90?1:-1,y:0,z:0},4,1/60);expect(Math.abs(b-a)).toBeLessThanOrEqual(SURVEY_YAW_RATE/60+1e-12);a=b;}});
});