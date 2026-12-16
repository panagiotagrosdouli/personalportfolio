import type {Pose} from "./portfolioSlam";
import {normalizedSquaredError,type PoseFilter} from "./slamFusion";
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export const CAMPUS_HEADING_SIGMA_RAD=.025;
export type HeadingSensor={rng:number};
export function createCampusHeadingSensor(seed:number):HeadingSensor{return {rng:(seed^0xc153d7b1)>>>0};}
/** Illustrative independent compass-like sensor: heading only, no position.
 * The truth enters only this measurement generator. Dropout and gross
 * magnetic disturbances are explicit; the filter sees no disturbance label.
 * No calibrated magnetometer or bias-estimation claim is made. */
export function sampleCampusHeading(sensor:HeadingSensor,trueHeading:number){
 const random=()=>{sensor.rng=(Math.imul(sensor.rng,1664525)+1013904223)>>>0;return (sensor.rng+.5)/4294967296;};
 if(!Number.isFinite(trueHeading)||random()<.05)return;
 const normal=Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
 const disturbance=random()<.02?(random()<.5?-.6:.6):0;
 return wrap(trueHeading+CAMPUS_HEADING_SIGMA_RAD*normal+disturbance);
}
/** Scalar EKF measurement H=[0,0,1]. Position may change through existing
 * cross-covariance only. Use wrapped innovation, a 1-DOF 99% NIS gate and
 * Joseph covariance update. Reject malformed/non-positive-definite inputs
 * atomically. No absolute position measurement is supplied. */
export function fuseCampusHeading(filter:PoseFilter,prior:Pose,heading:number,sigma=CAMPUS_HEADING_SIGMA_RAD){
 const reject=(nis:number|null=null)=>({pose:{...prior},accepted:false,nis});
 if(![prior.x,prior.y,prior.a,heading,sigma].every(Number.isFinite)||sigma<=0)return reject();
 const p=filter.covariance;
 if(normalizedSquaredError([0,0,0],p)===undefined)return reject();
 const variance=sigma*sigma,innovation=wrap(heading-prior.a),s=p[2][2]+variance,nis=innovation*innovation/s;
 if(!Number.isFinite(nis)||nis>6.634896601)return reject(Number.isFinite(nis)?nis:null);
 const k=p.map(r=>r[2]/s),a=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>Number(i===j)-(j===2?k[i]:0)));
 const ap=a.map(row=>[0,1,2].map(j=>row.reduce((sum,v,l)=>sum+v*p[l][j],0)));
 const raw=ap.map((row,i)=>[0,1,2].map(j=>row.reduce((sum,v,l)=>sum+v*a[j][l],0)+variance*k[i]*k[j]));
 const covariance=raw.map((row,i)=>row.map((v,j)=>(v+raw[j][i])/2));
 const pose={x:prior.x+k[0]*innovation,y:prior.y+k[1]*innovation,a:prior.a+k[2]*innovation};
 if(!Object.values(pose).every(Number.isFinite)||normalizedSquaredError([0,0,0],covariance)===undefined)return reject(nis);
 filter.covariance=covariance;
 return {pose,accepted:true,nis};
}
