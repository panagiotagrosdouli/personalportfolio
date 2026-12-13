import {describe,it,expect} from "vitest";
import {ObservedAerialExploration} from "../lib/observedAerialExploration";
const home={x:0,y:5.8,z:0};
function patch(m:ObservedAerialExploration,time=1){
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const p={x:i*1.5,y:0,z:j*1.5};m.observe(p,time);m.observe(p,time+.6);
 }
}
describe("observed aerial exploration",()=>{
 it("does not mistake unobserved space or repeated same-frame points for clearance",()=>{
  const m=new ObservedAerialExploration(home);
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let n=0;n<20;n++)m.observe({x:i*1.5,y:0,z:j*1.5},1);
  expect(m.corridorSafe(home,{x:3,y:5.8,z:0},.2,1.1)).toBe(false);
  expect(m.plan({pose:home,time:1.1,energyWh:0,uncertaintyM:.2})).toMatchObject({kind:"hold"});
 });
 it("selects a known reachable inspection frontier with a known return corridor",()=>{
  const m=new ObservedAerialExploration(home);patch(m);
  const d=m.plan({pose:home,time:2,energyWh:0,uncertaintyM:.2});
  expect(d.kind).toBe("inspect");
  if(d.kind!=="inspect")throw new Error("no inspection");
  expect(d.gain).toBeGreaterThan(0);
  expect(m.corridorSafe(home,d.target,.2,2)).toBe(true);
  expect(m.corridorSafe(d.target,home,.2,2)).toBe(true);
  const r=m.plan({pose:d.target,time:3,energyWh:13,uncertaintyM:.2});
  expect(r).toMatchObject({kind:"return",target:home});
  expect(m.plan({pose:home,time:4,energyWh:13,uncertaintyM:.2})).toMatchObject({kind:"land"});
 });
 it("rejects elevated obstructions, excessive uncertainty and stale observations",()=>{
  const m=new ObservedAerialExploration(home);patch(m);
  const target={x:3,y:5.8,z:0};
  expect(m.corridorSafe(home,target,.2,2)).toBe(true);
  expect(m.corridorSafe(home,target,.7,2)).toBe(false);
  m.observe({x:1.5,y:5,z:0},2.1);
  expect(m.corridorSafe(home,target,.2,2.1)).toBe(false);
  expect(m.corridorSafe(home,{x:-3,y:5.8,z:0},.2,100)).toBe(false);
  expect(m.plan({pose:target,time:100,energyWh:13,uncertaintyM:.2})).toMatchObject({kind:"hold",reason:"no-observed-return-corridor"});
 });
});

it("requires tracking reserve in both directions and rejects negative padding",()=>{
 const m=new ObservedAerialExploration(home);patch(m);
 const edge={x:3.5,y:5.8,z:0};
 expect(m.corridorSafe(home,edge,.2,2)).toBe(true);
 expect(m.corridorSafe(home,edge,.2,2,.5)).toBe(false);
 expect(m.corridorSafe(home,home,.2,2,-1)).toBe(false);
 const decision=m.plan({pose:home,time:2,energyWh:0,uncertaintyM:.2});
 if(decision.kind!=="inspect")throw Error("No robust viewpoint");
 expect(m.corridorSafe(home,decision.target,.2,2,.5)).toBe(true);
 expect(m.corridorSafe(decision.target,home,.2,2,.5)).toBe(true);
});
it("keeps the entire reserved footprint inside the local sortie boundary",()=>{
 const m=new ObservedAerialExploration(home);
 for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
  const p={x:i*1.5,y:0,z:j*1.5};m.observe(p,1);m.observe(p,1.6);
 }
 const pose={...home,x:9};
 const d=m.plan({pose,time:2,energyWh:0,uncertaintyM:.3});
 // Within this patch only the outer fringe offers gain.
 expect(d.kind).toBe("return");
});
