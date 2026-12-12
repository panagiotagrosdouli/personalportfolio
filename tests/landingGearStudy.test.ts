import { describe, expect, it } from "vitest";
import { landingGearDrop, staticCompressionM } from "../lib/landingGearStudy";
import { AIRFRAME_MASS } from "../lib/rigidBodyMechanics";

describe("four-foot drop rig",()=>{
  it("balances weight at the analytical static deflection",()=>{
    const r=landingGearDrop(.12);
    expect(r.peakMomentNm).toBeCloseTo(0,10);
    expect(r.settledCompressionM).toBeCloseTo(staticCompressionM,8);
    for(const force of r.loads)expect(force).toBeCloseTo(AIRFRAME_MASS*9.81/4,6);
  });
  it("resolves an asymmetric strike and lateral slip",()=>{
    const r=landingGearDrop(.25,.04,.3);
    expect(r.peakMomentNm).toBeGreaterThan(0);
    expect(r.finalTilt).toBeLessThan(1e-4);
    expect(r.finalSpeedMps).toBeLessThan(1e-4);
  });
  it("preserves impact severity and checks step refinement",()=>{
    const gentle=landingGearDrop(.12),hard=landingGearDrop(1),fine=landingGearDrop(1,0,0,1920);
    expect(hard.peakForceN).toBeGreaterThan(gentle.peakForceN);
    expect(hard.peakCompressionM).toBeGreaterThan(gentle.peakCompressionM);
    expect(Math.abs(hard.peakCompressionM/fine.peakCompressionM-1)).toBeLessThan(.05);
    expect(()=>landingGearDrop(NaN)).toThrow(RangeError);
  });
});
