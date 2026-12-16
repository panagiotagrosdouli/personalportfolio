import {sampleHumanoidRoute,type HumanoidRoutePlan} from "./humanoidRoute";
import {BALANCE_DT,COM_HEIGHT,GRAVITY} from "./humanoidBalance";
type Sample=ReturnType<typeof sampleHumanoidRoute>;
type Point={x:number;z:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const pointSegment=(p:Point,a:Point,b:Point)=>{
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(1e-12,dx*dx+dz*dz)));
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
};
/** Reduced-order reference diagnostics only, never measured contact forces.
 * In double support the reference ZMP must lie on the segment between
 * the two modeled ankle locations. Single support uses its stance ankle.
 * This is a stricter reference-line diagnostic, not a physical support polygon. */
export class CampusGaitEvidence{
 private last?:Sample;
 private readonly observed=new Set<number>();
 samples=0;
 maxStanceDriftM=0;
 maxReferenceZmpDeviationM=0;
 minHipHeightM=Infinity;
 sample(p:Sample){
  this.samples++;this.observed.add(p.step);this.minHipHeightM=Math.min(this.minHipHeightM,p.hipHeight);
  const a=p.feet[0],b=p.feet[1];
  this.maxReferenceZmpDeviationM=Math.max(this.maxReferenceZmpDeviationM,p.support==="left"?distance(p.zmp,a):p.support==="right"?distance(p.zmp,b):pointSegment(p.zmp,a,b));
  // Consecutive samples sharing the same stance foot within a single
  // swing phase should have an unchanged foot reference.
  const prev=this.last;
  if(prev&&prev.step===p.step&&prev.support===p.support&&p.support!=="double"){
   const i=p.support==="left"?0:1;
   this.maxStanceDriftM=Math.max(this.maxStanceDriftM,distance(prev.feet[i],p.feet[i]));
  }
  this.last=p;
 }
 summary(plan?:HumanoidRoutePlan){
  const final=plan?.final,endpoint=final?{x:(final[0].x+final[1].x)/2,z:(final[0].z+final[1].z)/2}:undefined;
  return {samples:this.samples,observedStepIndices:this.observed.size,plannedSteps:plan?.steps.length??0,endpointErrorM:this.last&&endpoint?distance(this.last.center,endpoint):null,maxStanceDriftM:this.samples?this.maxStanceDriftM:null,maxReferenceZmpDeviationM:this.samples?this.maxReferenceZmpDeviationM:null,minHipHeightM:this.samples?this.minHipHeightM:null};
 }
}
/** Check the discrete LIPM equation on the original knots. The residual
 * is numerical consistency of the planned model, not measured balance. */
export function gaitLipmResidual(plan:HumanoidRoutePlan){
 let max=0;const omega2=GRAVITY/COM_HEIGHT,dt2=BALANCE_DT**2;
 for(let i=1;i<plan.comX.length-1;i++){
  const p=sampleHumanoidRoute(plan,i*BALANCE_DT);
  const rx=(plan.comX[i-1]-2*plan.comX[i]+plan.comX[i+1])/dt2-omega2*(plan.comX[i]-p.zmp.x);
  const rz=(plan.comZ[i-1]-2*plan.comZ[i]+plan.comZ[i+1])/dt2-omega2*(plan.comZ[i]-p.zmp.z);
  max=Math.max(max,Math.hypot(rx,rz));
 }
 return max;
}
