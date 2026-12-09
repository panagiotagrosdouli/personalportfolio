import {describe,it,expect} from "vitest";
import {balanceSample,BALANCE_DT,COM_HEIGHT,GRAVITY,DYNAMIC_APPROACH_DURATION} from "../lib/humanoidBalance";
import {androidDynamicApproachPose} from "../lib/androidModel";
describe("LIPM-supported android approach",()=>{
 it("solves the discrete COM/ZMP equation, respects support and keeps the feet at their IK targets",()=>{
  const n=Math.round(DYNAMIC_APPROACH_DURATION/BALANCE_DT);
  for(let i=0;i<=n;i++){
   const t=i*BALANCE_DT,p=androidDynamicApproachPose(t);
   for(const [k,leg] of [p.left,p.right].entries()){
    const down=.40*Math.cos(leg.hip)+.39*Math.cos(leg.hip+leg.knee);
    const x=p.lateral+down*Math.sin(leg.roll),y=p.hipHeight-down*Math.cos(leg.roll);
    const z=p.forward-.40*Math.sin(leg.hip)-.39*Math.sin(leg.hip+leg.knee);
    expect(x).toBeCloseTo(0,6);expect(y).toBeCloseTo(p.lift[k],6);expect(z).toBeCloseTo(p.feet[k],6);
    expect(Math.abs(leg.hip)).toBeLessThanOrEqual(.7);expect(leg.knee).toBeLessThanOrEqual(1.4);
    expect(Math.abs(leg.ankle)).toBeLessThanOrEqual(.65);expect(Math.abs(leg.roll)).toBeLessThanOrEqual(.24);
   }
   if(p.support==="left"||p.support==="right"){
    const k=p.support==="left"?0:1;expect(p.lift[k]).toBe(0);
    expect(p.zmpX).toBeCloseTo(k===0?-.105:.105,9);expect(p.zmpZ).toBeCloseTo(p.feet[k],9);
   }else{
    expect(p.lift.every(v=>v===0)).toBe(true);
    expect(p.zmpX).toBeGreaterThanOrEqual(-.105-1e-9);expect(p.zmpX).toBeLessThanOrEqual(.105+1e-9);
    expect(p.zmpZ).toBeGreaterThanOrEqual(Math.min(...p.feet)-1e-9);expect(p.zmpZ).toBeLessThanOrEqual(Math.max(...p.feet)+1e-9);
   }
   if(i>0&&i<n){
    const a=balanceSample(t-BALANCE_DT),b=balanceSample(t+BALANCE_DT),s=COM_HEIGHT/GRAVITY/BALANCE_DT**2;
    expect(p.lateral-s*(a.lateral-2*p.lateral+b.lateral)).toBeCloseTo(p.zmpX,7);
    expect(p.forward-s*(a.forward-2*p.forward+b.forward)).toBeCloseTo(p.zmpZ,7);
   }
  }
  expect(balanceSample(0).forward).toBe(0);expect(balanceSample(DYNAMIC_APPROACH_DURATION).forward).toBeCloseTo(.54);
 });
});
