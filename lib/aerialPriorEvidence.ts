import {NX,NY,CELL,SCENE_SCALE} from "./portfolioSlam";
export const AERIAL_PRIOR_EVIDENCE_EVENT="pg-aerial-prior-evidence";
/** Immutable snapshot of the accepted synthetic sender raster, before the
 * ground estimator integrates any measurements. Not an authorization gate. */
export function captureAerialPriorEvidence(prior:Float32Array|undefined,accepted:boolean,expectedCount:number){
 if(!accepted||!prior||prior.length!==NX*NY||!Number.isSafeInteger(expectedCount)||expectedCount<=0)return;
 let count=0;
 for(const v of prior){if(!Number.isFinite(v)||v<-.180001||v>0)return;count+=Number(v<0);}
 if(count!==expectedCount)return;
 return {schema:"pg-aerial-prior-evidence/1",cols:NX,rows:NY,cellSizeUnits:CELL,metersPerUnit:SCENE_SCALE,priorCells:count,values:Array.from(prior)};
}
