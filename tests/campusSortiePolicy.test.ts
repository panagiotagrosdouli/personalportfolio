import {describe,it,expect} from "vitest";
import {mayResumeSortie,sortieFrontierCap} from "../lib/campusSortiePolicy";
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
