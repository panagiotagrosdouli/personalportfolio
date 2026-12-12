import {expect,it} from "vitest";
import {LandingSurvey} from "../lib/landingAssessment";
import {scanLandingFootprint,landingScanDue} from "../lib/landingFootprintScan";
import {createRangeNoise} from "../lib/dronePhysics";
it("reacquires actual cells despite near-ground projection error, without renewing misses",()=>{
 const target={x:0,z:0};
 for(const height of [.18,.26,.4,.7,1.2,3])for(const bias of [-.08,-.04,0,.04,.08])for(const seed of [2031,9217,9239]){
  const survey=new LandingSurvey(target),centers=survey.footprintCenters(target,.2),noise=createRangeNoise(seed,.02),jitter=createRangeNoise(seed^987,.015);
  survey.observeRangeFrame(centers.map(p=>({...p,y:0})),1);
  for(let f=1;f<=24;f++){
   const now=1+f*.5,y=height+.24,estimatedY=y+bias+jitter(),ex=.05,ez=-.03;
   noise(); // independent simulated nadir sample in matched diagnostic stream
   const frame=scanLandingFootprint(centers,aim=>{
    const dx=aim.x-ex,dz=aim.z-ez,len=Math.hypot(dx,estimatedY,dz),range=y*len/estimatedY;
    if(range<.12||range>8)return;
    const r=range+noise();if(r<.12||r>8)return;
    return {x:ex+dx*r/len,y:estimatedY-estimatedY*r/len,z:ez+dz*r/len};
   });
   expect(frame.attempts).toBeLessThanOrEqual(11*centers.length);
   survey.observeRangeFrame(frame.returns,now);
   expect(survey.assess(.2,{now,maxAge:4},target).status,JSON.stringify({height,bias,seed,f})).toBe("candidate");
  }
 }
});
it("records misses and obstacle returns without pretending that the footprint was observed",()=>{
 const s=new LandingSurvey({x:0,z:0}),target={x:0,z:0},centers=s.footprintCenters(target,.2);
 s.observeRangeFrame(centers.map(p=>({...p,y:0})),1);
 const result=scanLandingFootprint(centers,()=>({x:0,y:.8,z:0}));
 expect(result.coveredCenters).toBe(1);
 s.observeRangeFrame(result.returns,6);
 expect(s.footprintFreshness(target,.2,6)).toMatchObject({fresh:1,stale:centers.length-1,unknown:0});
 expect(s.assess(.2,{now:6,maxAge:4},target).status).toBe("hold");
 const empty=scanLandingFootprint(centers,()=>undefined);
 expect(empty.returns).toHaveLength(0);expect(empty.coveredCenters).toBe(0);
});

it("reacquires actual returns beyond the fixed fan within a bounded correction",()=>{
 const target={x:2,z:0},aims:{x:number;z:number}[]=[];
 const scan=scanLandingFootprint([target],aim=>{aims.push(aim);return {x:.7*aim.x,y:0,z:.7*aim.z};});
 expect(scan.coveredCenters).toBe(1);
 expect(scan.correctionAttempts).toBeGreaterThan(0);
 expect(scan.attempts).toBeLessThanOrEqual(11);
 expect(aims.every(a=>Math.hypot(a.x-target.x,a.z-target.z)<=.850000001)).toBe(true);
 expect(scan.returns).toEqual(aims.map(a=>({x:.7*a.x,y:0,z:.7*a.z})));
});
it("never renews a missing return or manufactures coverage after correction",()=>{
 const target={x:2,z:0};
 expect(scanLandingFootprint([target],()=>undefined)).toMatchObject({coveredCenters:0,correctionAttempts:0,attempts:9,returns:[]});
 const blocked=scanLandingFootprint([target],()=>({x:0,y:.8,z:0}));
 expect(blocked.coveredCenters).toBe(0);
 expect(blocked.returns.every(p=>p.x===0&&p.y===.8&&p.z===0)).toBe(true);
 expect(blocked.attempts).toBeLessThanOrEqual(11);
});

it("bounds actual acquisition cadence across periodic and pre-gate requests",()=>{
 expect(landingScanDue(0,-Infinity,"periodic")).toBe(true);
 expect(landingScanDue(10,10,"pre-gate")).toBe(false);
 expect(landingScanDue(10.24,10,"pre-gate")).toBe(false);
 expect(landingScanDue(10.25,10,"pre-gate")).toBe(true);
 expect(landingScanDue(10.25,10,"periodic")).toBe(false);
 expect(landingScanDue(10.5,10,"periodic")).toBe(true);
 expect(landingScanDue(10.5,10.5,"periodic")).toBe(false);
 for(const invalid of [NaN,Infinity,-Infinity,-1])expect(landingScanDue(invalid,0,"pre-gate")).toBe(false);
});
it("requires complete newly reconstructed evidence even after an early scan",()=>{
 const target={x:0,z:0},s=new LandingSurvey(target),cells=s.footprintCenters(target,.2);
 s.observeRangeFrame(cells.map(p=>({...p,y:0})),1);
 expect(s.assess(.2,{now:6,maxAge:4},target).status).toBe("hold");
 s.observeRangeFrame(scanLandingFootprint(cells,()=>undefined).returns,6);
 expect(s.assess(.2,{now:6,maxAge:4},target).status).toBe("hold");
 s.observeRangeFrame(scanLandingFootprint(cells,p=>({...p,y:0})).returns,6.25);
 expect(s.assess(.2,{now:6.25,maxAge:4},target).status).toBe("candidate");
});
