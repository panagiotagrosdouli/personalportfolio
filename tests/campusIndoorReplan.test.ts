import {describe,it,expect} from "vitest";
import {IndoorReplanBudget} from "../lib/campusIndoorReplan";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
describe("bounded alternate indoor frontiers",()=>{
 it("requires the current exploration envelope and an actual rejected target",()=>{
  const b=new IndoorReplanBudget();
  expect(b.request(false,true)).toBe(false);expect(b.request(true,false)).toBe(false);expect(b.total).toBe(0);
  for(let i=0;i<3;i++)expect(b.request(true,true)).toBe(true);
  expect(b.request(true,true)).toBe(false);b.completeFrontier();expect(b.request(true,true)).toBe(true);
 });
 it("does not reset the total retry cap on successful frontiers",()=>{
  const b=new IndoorReplanBudget();
  for(let i=0;i<12;i++){expect(b.request(true,true)).toBe(true);b.completeFrontier();}
  expect(b.request(true,true)).toBe(false);
 });
 it("keeps the previous fine-grid mode separate and preserves radii",()=>{
  const a=new CampusIndoorMission(0,"estimated-fine-guarded"),b=new CampusIndoorMission(0,"estimated-fine-replan");
  expect(a.replanning).toBe(false);expect(b.replanning).toBe(true);
  expect(b.map.resolution).toBe(a.map.resolution);expect(b.explorationRadius).toBe(a.explorationRadius);expect(b.planningRadius).toBe(a.planningRadius);
  for(let i=0;i<12&&!b.terminal;i++)b.step();
  expect(b.scans).toBeGreaterThan(0);expect(b.contacts).toBe(0);
 });
});
