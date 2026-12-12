import {expect,it} from "vitest";
import {occupiedEvidence,CELL,NX,NY} from "../lib/portfolioSlam";
function reference(map:Float32Array,x:number,y:number){
 const fx=x/CELL-.5,fy=y/CELL-.5,ix=Math.floor(fx),iy=Math.floor(fy);
 let score=0;
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const X=ix+i,Y=iy+j;
  if(X>=0&&Y>=0&&X<NX&&Y<NY)
   score+=Math.max(0,map[Y*NX+X])*(i?fx-ix:1-fx+ix)*(j?fy-iy:1-fy+iy);
 }
 return score;
}
it("preserves the original interpolation exactly at interior and boundary samples",()=>{
 let seed=47;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const map=Float32Array.from({length:NX*NY},()=>rand()*8-4);
 for(let i=0;i<20000;i++){
  const x=rand()*(NX*CELL+100)-50,y=rand()*(NY*CELL+100)-50;
  expect(occupiedEvidence(map,x,y)).toBe(reference(map,x,y));
 }
 for(const x of [-10,0,CELL/2,NX*CELL-CELL/2,NX*CELL,NX*CELL+10])
  for(const y of [-10,0,CELL/2,NY*CELL-CELL/2,NY*CELL,NY*CELL+10])
   expect(occupiedEvidence(map,x,y)).toBe(reference(map,x,y));
});
