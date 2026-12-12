import {describe,it,expect} from "vitest";
import {AutomaticPreviewLoadGuard} from "../lib/automaticPreviewLoadGuard";
describe("automatic preview load guard",()=>{
 it("interrupts repeated expensive frames at the lowest adaptive quality",()=>{
  const g=new AutomaticPreviewLoadGuard();
  for(let i=1;i<=3;i++)expect(g.observe(i*600,600,"adaptive-essential",true)).toBe(false);
  expect(g.observe(2400,600,"adaptive-essential",true)).toBe(true);
 });
 it("does not interrupt moderate frames, a single long stall or higher-quality rendering",()=>{
  const g=new AutomaticPreviewLoadGuard();
  expect(g.observe(1000,10000,"adaptive-essential",true)).toBe(false);
  for(let i=1;i<=20;i++)expect(g.observe(1000+i*100,100,"adaptive-essential",true)).toBe(false);
  for(let i=1;i<=8;i++)expect(g.observe(3000+i*600,600,"adaptive-low",true)).toBe(false);
 });
 it("forgets stale load and resets on visibility changes",()=>{
  const g=new AutomaticPreviewLoadGuard();
  for(let i=1;i<=3;i++)g.observe(i*600,600,"adaptive-essential",true);
  expect(g.observe(8000,600,"adaptive-essential",true)).toBe(false);
  g.observe(8600,600,"adaptive-essential",true);g.observe(9200,600,"adaptive-essential",true);
  expect(g.observe(9800,600,"adaptive-essential",false)).toBe(false);
  expect(g.observe(10400,600,"adaptive-essential",true)).toBe(false);
 });
 it("ignores invalid and duplicate timestamps",()=>{
  const g=new AutomaticPreviewLoadGuard();
  for(let i=0;i<6;i++)expect(g.observe(1000,1000,"adaptive-essential",true)).toBe(false);
  expect(g.observe(1100,NaN,"adaptive-essential",true)).toBe(false);
  expect(g.observe(900,1000,"adaptive-essential",true)).toBe(false);
 });
});

it("recognizes sustained stalls that span more than one load window",()=>{
 const guard=new AutomaticPreviewLoadGuard();
 for(const ms of [2000,4000,6000])expect(guard.observe(ms,2000,"adaptive-essential",true)).toBe(false);
 expect(guard.observe(8000,2000,"adaptive-essential",true)).toBe(true);
});
it("breaks severe runs across suspension and recovery",()=>{
 const guard=new AutomaticPreviewLoadGuard();
 for(const ms of [2000,4000,6000,18000,20000])expect(guard.observe(ms,2000,"adaptive-essential",true)).toBe(false);
 expect(guard.observe(20020,20,"adaptive-essential",true)).toBe(false);
 expect(guard.observe(23020,3000,"adaptive-essential",true)).toBe(false);
});
