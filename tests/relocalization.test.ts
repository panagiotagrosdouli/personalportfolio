import {describe,it,expect} from "vitest";
import {relocalize} from "../lib/relocalization";
import {CELL,NX,NY,scan,integrate,createCourtyardSimulation,advanceCourtyardSimulation} from "../lib/portfolioSlam";
describe("independent reference relocalization",()=>{
 it("never authorizes motion from an empty or unknown reference",()=>{
  const cells=new Float32Array(NX*NY),reference={cells,width:NX,height:NY,cellSize:CELL};
  const sim=createCourtyardSimulation(7001,1.2,true,undefined,.95,{robust:true,initialReference:reference,initialOffset:{x:12,y:-8,a:.12}});
  expect(sim.initialization?.status).toBe("hold");const p={...sim.truth};for(let i=0;i<60;i++)advanceCourtyardSimulation(sim,{speed:100,turn:0});
  expect(sim.truth).toEqual(p);expect(sim.scans).toBe(0);expect(sim.map.every(x=>x===0)).toBe(true);
 });
 it("evaluates a reference assembled from separate survey stations",()=>{
  const cells=new Float32Array(NX*NY);
  for(const p of [{x:110,y:350,a:0},{x:160,y:260,a:0},{x:160,y:390,a:0}])for(let i=0;i<4;i++)integrate(cells,p,scan(p));
  const truth={x:100,y:380,a:-1.2},initial={x:112,y:372,a:-1.08};
  const r=relocalize({cells,width:NX,height:NY,cellSize:CELL},initial,scan(truth));
  expect(r.status).toBe("accepted");if(r.status==="accepted"){expect(Math.hypot(r.pose.x-truth.x,r.pose.y-truth.y)).toBeLessThan(8);expect(Math.abs(r.pose.a-truth.a)).toBeLessThan(.08);}
 });
 it("rejects too few measurements even with occupied evidence",()=>{const cells=new Float32Array(100).fill(1);expect(relocalize({cells,width:10,height:10,cellSize:5},{x:0,y:0,a:0},[])).toMatchObject({status:"hold",reason:"insufficient-returns"});});
});