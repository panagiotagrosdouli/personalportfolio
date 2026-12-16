import {describe,it,expect} from "vitest";
import {mayResumeSortie,sortieFrontierCap,SortieReturnIntent,SortieDepartureDwell} from "../lib/campusSortiePolicy";
describe("bounded sorties",()=>{
 it("caps successive sorties and never extends the cumulative goal budget",()=>{
  expect([0,1,2,3].map(sortieFrontierCap)).toEqual([12,24,36,36]);
  expect(mayResumeSortie(1,300,"sortie-frontier-budget",true,true)).toBe(true);
  expect(mayResumeSortie(2,500,"sortie-frontier-budget",true,true)).toBe(true);
  expect(mayResumeSortie(3,500,"sortie-frontier-budget",true,true)).toBe(false);
 });
 it("does not resume after an unverified return, lost departure clearance, early abort or insufficient time",()=>{
  expect(mayResumeSortie(1,500,"sortie-frontier-budget",false,true)).toBe(false);
  expect(mayResumeSortie(1,500,"sortie-frontier-budget",true,false)).toBe(false);
  expect(mayResumeSortie(1,500,"frontier-stop-clearance-lost",true,true)).toBe(false);
  expect(mayResumeSortie(1,299,"sortie-frontier-budget",true,true)).toBe(false);
  expect(mayResumeSortie(1,NaN,"sortie-frontier-budget",true,true)).toBe(false);
 });
});

describe("sortie return intent and continuous departure dwell",()=>{
 it("preserves the original planned cap through a recovered endpoint failure",()=>{
  const intent=new SortieReturnIntent();intent.begin("sortie-frontier-budget");intent.noteRecovery("return-endpoint-not-clear");
  expect(intent.reason).toBe("sortie-frontier-budget");expect(intent.recoveryReason).toBe("return-endpoint-not-clear");
  expect(mayResumeSortie(1,500,intent.reason,true,true)).toBe(true);
  expect(mayResumeSortie(1,500,intent.reason,false,true)).toBe(false);
  intent.reset();intent.begin("frontier-stop-clearance-lost");intent.noteRecovery("return-endpoint-not-clear");
  expect(mayResumeSortie(1,500,intent.reason,true,true)).toBe(false);
 });
 it("requires continuous stationary clearance and a fresh map revision",()=>{
  const dwell=new SortieDepartureDwell();
  expect(dwell.observe(1,10,true)).toBe(false);expect(dwell.observe(3,10,true)).toBe(false);
  expect(dwell.observe(3.1,11,false)).toBe(false);
  expect(dwell.observe(4,12,true)).toBe(false);expect(dwell.observe(5,13,true)).toBe(false);
  expect(dwell.observe(6,14,true)).toBe(true);
  dwell.reset();expect(dwell.observe(10,20,true)).toBe(false);expect(dwell.observe(12,19,true)).toBe(false);
 });
});
