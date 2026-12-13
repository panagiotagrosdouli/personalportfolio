import {describe,expect,it,vi} from "vitest";
import type {WebGLRenderer} from "three";
import {campusProgramQueue} from "../lib/campusProgramQueue";
import {previewDisplayRatio,nextDisplayTier} from "../lib/renderBudget";
import {AutomaticPreviewLoadGuard} from "../lib/automaticPreviewLoadGuard";
import {FixedSurveyClock,SurveyPacing} from "../lib/fixedSurveyClock";
import {visibleFlightElapsed} from "../lib/experienceTiming";

describe("presentation and sensor runtime separation",()=>{
 it("tracks lost presentation speed without integrating a catch-up burst",()=>{
  const pace=new SurveyPacing(),clock=new FixedSurveyClock();
  let ticks=0;
  for(const w of [1/60,1,1/60]){
   const admitted=visibleFlightElapsed(w,3);
   pace.record(w,3,admitted);
   const count=clock.advance(admitted);
   expect(count).toBeLessThanOrEqual(8);
   ticks+=count;
  }
  expect(pace.requestedSeconds).toBeCloseTo(3.1);
  expect(pace.slowdownSeconds).toBeCloseTo(2.88);
  expect(ticks/60+clock.remainder).toBeCloseTo(pace.admittedSeconds);
  expect(pace.effectiveScale(ticks/60)).toBeCloseTo(ticks/60/pace.wallSeconds);
  expect(pace.effectiveScale(0)).toBe(0);
 });
 it("preserves the high-DPI clarity floor even under measured pressure",()=>{
  expect(previewDisplayRatio(390,844,3,"normal")).toBe(1.5);
  expect(previewDisplayRatio(390,844,3,"low")).toBe(1.5);
  expect(previewDisplayRatio(390,844,3,"essential")).toBe(1.5);
  expect(previewDisplayRatio(3840,2160,2,"essential")).toBe(1.5);
 });
 it("defers first-use queries until link completion and never waits in a loop",()=>{
  const getUniforms=vi.fn(),stage=vi.fn(),getProgramParameter=vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
  const gl={getExtension:()=>({COMPLETION_STATUS_KHR:1}),getProgramParameter};
  const renderer={getContext:()=>gl,info:{programs:[{program:{},getUniforms}]}} as unknown as WebGLRenderer;
  const prepare=campusProgramQueue(renderer,[stage]);
  expect(prepare(0)).toBe(false);expect(stage).toHaveBeenCalledOnce();
  expect(prepare(16)).toBe(false);expect(getUniforms).not.toHaveBeenCalled();
  expect(prepare(32)).toBe(true);expect(getUniforms).toHaveBeenCalledOnce();
  expect(prepare(48)).toBe(true);expect(getUniforms).toHaveBeenCalledOnce();
 });
});

it("keeps measured preview adaptation and sustained-load interruption in agreement",()=>{
 const guard=new AutomaticPreviewLoadGuard();
 expect(nextDisplayTier("normal",true,2,600)).toBe("normal");
 const tier=nextDisplayTier("normal",true,3,600);
 expect(tier).toBe("essential");
 for(let i=1;i<=3;i++)expect(guard.observe(i*600,600,"adaptive-"+tier,true)).toBe(false);
 expect(guard.observe(2400,600,"adaptive-"+tier,true)).toBe(true);
 expect(nextDisplayTier("essential",true,0,16)).toBe("essential");
});
it("keeps the intermediate tier for explicit research and rejects invalid load measurements",()=>{
 expect(nextDisplayTier("normal",false,3,600)).toBe("low");
 expect(nextDisplayTier("low",false,5,600)).toBe("low");
 expect(nextDisplayTier("low",false,6,180)).toBe("low");
 expect(nextDisplayTier("low",false,6,181)).toBe("essential");
 expect(nextDisplayTier("normal",true,NaN,600)).toBe("normal");
 expect(nextDisplayTier("normal",true,3,Infinity)).toBe("normal");
 expect(nextDisplayTier("normal",true,3,-1)).toBe("normal");
});
