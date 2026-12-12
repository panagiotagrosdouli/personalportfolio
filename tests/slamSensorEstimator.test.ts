import {describe,it,expect} from "vitest";
import {match,integrate,scan,NX,NY,createCourtyardSimulation,advanceCourtyardSimulation,occupiedEvidence,angleResidual,type Pose,type Beam} from "../lib/portfolioSlam";
describe("sensor-driven occupancy estimator",()=>{
 it("does not invent a correction without occupied evidence",()=>{
  const pose={x:100,y:380,a:-1.2};
  expect(match(new Float32Array(NX*NY),pose,scan(pose))).toEqual(pose);
 });
 it("updates map evidence from fresh scans, rather than a prefilled map",()=>{
  const sim=createCourtyardSimulation();
  const before=Array.from(sim.map);
  for(let i=0;i<96;i++)advanceCourtyardSimulation(sim);
  expect(sim.scans).toBe(12);
  expect(Array.from(sim.map).some((v,i)=>v!==before[i])).toBe(true);
 });
 it("keeps the estimate finite with biased odometry and real scan input",()=>{
  const pose={x:100,y:380,a:-1.2};
  const map=new Float32Array(NX*NY);
  for(let i=0;i<4;i++)integrate(map,pose,scan(pose));
  const result=match(map,{x:104,y:382,a:-1.18},scan(pose));
  expect(Object.values(result).every(Number.isFinite)).toBe(true);
  expect(Math.hypot(result.x-104,result.y-382)).toBeLessThanOrEqual(10);
 });
});

// Frozen pre-optimization correlative search for exact regression comparison.
function referenceMatch(map:Float32Array,odom:Pose,beams:Beam[]):Pose {
  const allHits=beams.filter(b=>b.hit);
  // Use a bounded angular sample in the expensive registration search.
  const hits=allHits.filter((_,i)=>i%Math.max(1,Math.ceil(allHits.length/90))===0);
  if(hits.length<6)return {...odom};
  const score=(p:Pose)=>{
    let evidence=0;
    for(const b of hits){
      const dx=Math.cos(p.a+b.a),dy=Math.sin(p.a+b.a);
      evidence+=occupiedEvidence(map,p.x+b.r*dx,p.y+b.r*dy);
      // A predicted free ray must not pass through previously occupied cells.
      for(const f of [.35,.65,.85])evidence-=.18*occupiedEvidence(map,p.x+b.r*f*dx,p.y+b.r*f*dy);
    }
    const dx=p.x-odom.x,dy=p.y-odom.y,da=angleResidual(p.a,odom.a);
    return evidence/hits.length-.018*(dx*dx+dy*dy)-120*da*da;
  };
  let best={...odom},bestScore=score(best);
  for(const [translation,rotation] of [[4,.04],[2,.02],[1,.01],[.5,.005]]){
    const center={...best};
    for(const da of [-rotation,0,rotation])for(const dx of [-translation,0,translation])for(const dy of [-translation,0,translation]){
      const p={x:center.x+dx,y:center.y+dy,a:center.a+da};
      const value=score(p);
      if(value>bestScore+1e-8){best=p;bestScore=value;}
    }
  }
  return best;
}

it("preserves the original scan-match pose across sparse, noisy and mapped grids",()=>{
 let seed=4271;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<32;i++){
  const p={x:45+random()*810,y:45+random()*410,a:random()*2*Math.PI-Math.PI};
  const map=new Float32Array(NX*NY),beams=scan(p).filter(()=>random()>.12);
  for(let n=0;n<i%5;n++)integrate(map,p,beams);
  for(let j=0;j<90;j++)map[Math.floor(random()*map.length)]=random()*8-4;
  const odom={x:p.x+(random()-.5)*8,y:p.y+(random()-.5)*8,a:p.a+(random()-.5)*.08};
  expect(match(map,odom,beams)).toEqual(referenceMatch(map,odom,beams));
 }
});
