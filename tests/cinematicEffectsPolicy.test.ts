import {describe,it,expect} from "vitest";
import {cinematicEffectsPolicy} from "../lib/cinematicEffectsPolicy";
describe("cinematic display resource lifetime",()=>{
 const normal={accelerated:false,cinematic:true,motion:true,reduced:false,width:900,failed:false,mapping:false};
 it("keeps existing resources during transient mapping but bypasses effects",()=>{
  expect(cinematicEffectsPolicy(normal)).toEqual({retain:true,render:true});
  expect(cinematicEffectsPolicy({...normal,mapping:true})).toEqual({retain:true,render:false});
  expect(cinematicEffectsPolicy(normal)).toEqual({retain:true,render:true});
 });
 it("releases effects for every constrained or unavailable display",()=>{
  for(const overrides of [{accelerated:true},{cinematic:false},{motion:false},{reduced:true},{width:699},{width:NaN},{failed:true}]){
   expect(cinematicEffectsPolicy({...normal,...overrides})).toEqual({retain:false,render:false});
   expect(cinematicEffectsPolicy({...normal,...overrides,mapping:true})).toEqual({retain:false,render:false});
  }
 });
});
