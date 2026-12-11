import type {AerialEstimator} from "./aerialLocalization";
import type {FlightVector} from "./dronePhysics";
/** Synchronous submission failures become rejected promises, allowing
 * sibling GPU reads to settle before the shared buffers are released. */
export function submitSensorRead<T>(submit:()=>Promise<T>):Promise<T>{
 try{return Promise.resolve(submit());}catch(error){return Promise.reject(error);}
}
/** Snapshot estimated state for reconstruction; truth is evaluation-only. */
export function captureOpticalState(estimate:Pick<AerialEstimator,"position"|"velocity"|"covariance">,truth:FlightVector,capturedAt:number){
 return {capturedAt,pose:{...estimate.position},velocity:{...estimate.velocity},evaluationTruth:{...truth},pose2SigmaM:2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[2][0]))};
}
